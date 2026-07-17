import React from 'react';
import * as XLSX from 'xlsx';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { api } from '../services/api';
import { formatNumber } from '../utils/format';
import { 
  Download, 
  FileSpreadsheet, 
  Printer, 
  History, 
  FileDown, 
  Loader2 
} from 'lucide-react';

type BatchPredictionRow = Record<string, any>;

interface HistorySummary {
  id: string;
  filename: string;
  timestamp: string;
  row_count: number;
}

function toWorksheetRows(file: File, data: ArrayBuffer): BatchPredictionRow[] {
  const workbook = XLSX.read(data, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) return [];
  const worksheet = workbook.Sheets[firstSheetName];
  return XLSX.utils.sheet_to_json<BatchPredictionRow>(worksheet, { defval: null });
}

export default function BatchInference() {
  const [fileName, setFileName] = React.useState('');
  const [inputRows, setInputRows] = React.useState<BatchPredictionRow[]>([]);
  const [results, setResults] = React.useState<BatchPredictionRow[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');
  const [summary, setSummary] = React.useState<Record<string, any> | null>(null);

  // History states
  const [historyList, setHistoryList] = React.useState<HistorySummary[]>([]);
  const [loadingHistory, setLoadingHistory] = React.useState(false);

  const fetchHistory = React.useCallback(async () => {
    try {
      setLoadingHistory(true);
      const data = await api.getHistory();
      setHistoryList(data);
    } catch (err) {
      console.error('Failed to load upload history:', err);
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  React.useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const lowerName = file.name.toLowerCase();
    if (!lowerName.endsWith('.csv') && !lowerName.endsWith('.xlsx') && !lowerName.endsWith('.xls')) {
      setError('Please upload only CSV or Excel (.xlsx/.xls) files.');
      setInputRows([]);
      setResults([]);
      setSummary(null);
      return;
    }
    try {
      setError('');
      setFileName(file.name);
      const data = await file.arrayBuffer();
      const rows = toWorksheetRows(file, data);
      setInputRows(rows);
      setResults([]);
      setSummary(null);
      if (!rows.length) setError('No rows detected in uploaded file.');
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'Failed to parse uploaded file.');
      setInputRows([]);
      setResults([]);
      setSummary(null);
    }
  }

  async function runBatchInference() {
    if (!inputRows.length) {
      setError('Upload a CSV/Excel file with at least one row.');
      return;
    }
    try {
      setLoading(true);
      setError('');
      const response = await api.predict({ 
        records: inputRows,
        filename: fileName 
      });
      setResults(response.results);
      setSummary(response.summary);
      await fetchHistory(); // reload history after new successful predict
    } catch (predictError) {
      setError(predictError instanceof Error ? predictError.message : 'Batch inference failed.');
      setResults([]);
      setSummary(null);
    } finally {
      setLoading(false);
    }
  }

  async function loadHistoryDetail(id: string) {
    try {
      setLoading(true);
      setError('');
      const detail = await api.getHistoryDetail(id);
      setResults(detail.results);
      setSummary(detail.summary);
      // Find history metadata for displaying filename
      const meta = historyList.find(h => h.id === id);
      setFileName(meta ? `Cached: ${meta.filename}` : 'Past Upload');
      setInputRows([]); // clear inputRows as we are viewing past cached results
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Failed to load past upload detail.');
    } finally {
      setLoading(false);
    }
  }

  // Export functions
  function downloadExcel() {
    if (!results.length) return;
    const worksheet = XLSX.utils.json_to_sheet(results);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Valuation Results');
    XLSX.writeFile(workbook, `${fileName.replace('Cached: ', '')}_valuation_results.xlsx`);
  }

  function downloadCSV() {
    if (!results.length) return;
    const worksheet = XLSX.utils.json_to_sheet(results);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Valuation Results');
    XLSX.writeFile(workbook, `${fileName.replace('Cached: ', '')}_valuation_results.csv`, { bookType: 'csv' });
  }

  function printPDF() {
    if (!results.length) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const summaryHtml = summary ? `
      <div style="margin-bottom: 24px; padding: 16px; border: 1px solid #e2e8f0; border-radius: 8px; background-color: #f8fafc; font-size: 14px;">
        <h3 style="margin-top: 0; margin-bottom: 12px; color: #0f172a; border-bottom: 1px solid #cbd5e1; padding-bottom: 6px;">Valuation Performance Summary</h3>
        <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px;">
          <div><div style="color: #64748b; font-size: 10px; uppercase">Total Input Records</div><div style="font-weight: bold; font-size: 16px; margin-top: 4px;">${formatNumber(summary.input_row_count)}</div></div>
          <div><div style="color: #64748b; font-size: 10px; uppercase">Valued Records</div><div style="font-weight: bold; font-size: 16px; margin-top: 4px;">${formatNumber(summary.output_row_count)}</div></div>
          <div><div style="color: #64748b; font-size: 10px; uppercase">AI Zones Assigned</div><div style="font-weight: bold; font-size: 16px; margin-top: 4px;">${formatNumber(summary.rows_with_zone_assignment)}</div></div>
          <div><div style="color: #64748b; font-size: 10px; uppercase">Processing Mode</div><div style="font-weight: bold; font-size: 14px; margin-top: 4px;">${summary.zone_assignment_mode}</div></div>
        </div>
      </div>
    ` : '';

    const rowsHtml = results.map((row, index) => `
      <tr style="border-bottom: 1px solid #e2e8f0;">
        <td style="padding: 8px; text-align: left;">${index + 1}</td>
        <td style="padding: 8px; text-align: left; font-weight: bold; color: #0f172a;">${row.property_id || row.query_no || 'N/A'}</td>
        <td style="padding: 8px; text-align: left;">${row.property_district_Name || 'N/A'} / ${row.Mouza_Name || 'N/A'}</td>
        <td style="padding: 8px; text-align: left;">${row.Flat_or_Land || 'N/A'}</td>
        <td style="padding: 8px; text-align: right; font-family: monospace;">₹${Number(row.predicted_value_per_area || 0).toLocaleString('en-IN', {maximumFractionDigits: 2})}</td>
        <td style="padding: 8px; text-align: right; font-family: monospace; font-weight: bold; color: #1e3a8a;">₹${Number(row.predicted_market_value || 0).toLocaleString('en-IN', {maximumFractionDigits: 0})}</td>
        <td style="padding: 8px; text-align: left; color: #0d9488; font-weight: 500;">${row.ai_zone_name || 'N/A'}</td>
      </tr>
    `).join('');

    printWindow.document.write(`
      <html>
        <head>
          <title>AI Bulk Property Valuation Report</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #334155; margin: 40px; }
            h1 { font-size: 22px; font-weight: bold; color: #1e293b; margin-bottom: 4px; }
            p { font-size: 11px; color: #64748b; margin-top: 0; margin-bottom: 24px; }
            table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 11px; }
            th { border-bottom: 2px solid #cbd5e1; padding: 10px 8px; font-weight: bold; color: #475569; background-color: #f1f5f9; }
            td { padding: 10px 8px; }
          </style>
        </head>
        <body>
          <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #0f766e; padding-bottom: 12px; margin-bottom: 20px;">
            <div>
              <h1>AI Bulk Property Valuation Report</h1>
              <p>Government Valuation Decision Support Portal | Generated: ${new Date().toLocaleString('en-IN')} | File: ${fileName}</p>
            </div>
            <img src="/wb_logo.png" style="height: 60px; width: auto;" />
          </div>
          ${summaryHtml}
          <table>
            <thead>
              <tr>
                <th style="text-align: left; width: 60px;">S. No.</th>
                <th style="text-align: left; width: 180px;">Property ID / Query</th>
                <th style="text-align: left;">Location (District/Mouza)</th>
                <th style="text-align: left; width: 80px;">Segment</th>
                <th style="text-align: right; width: 120px;">Predicted Rate (/sqft)</th>
                <th style="text-align: right; width: 150px;">Est. Market Value</th>
                <th style="text-align: left; width: 180px;">AI Assigned Zone</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>
          <footer style="margin-top: 40px; border-top: 1px solid #e2e8f0; padding-top: 16px; font-size: 9px; color: #94a3b8; text-align: center;">
            CONFIDENTIAL - Internal decision support estimates. Not a final legal valuation. All model outputs must be reviewed with official registry books.
          </footer>
          <script>
            window.onload = function() {
              window.print();
            }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  }

  return (
    <div className="space-y-6">
      <Card className="glass-panel border-primary/20">
        <CardHeader className="bg-primary/5 border-b border-primary/10">
          <CardTitle className="text-xl">Bulk Property Valuation (Upload Excel/CSV Spreadsheet)</CardTitle>
        </CardHeader>
        <CardContent className="p-6 space-y-4">
          <p className="text-sm text-muted-foreground">
            Upload multiple property records in CSV or Excel format to calculate predicted value per square foot, estimated market value, and assign AI zones instantly.
          </p>
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <input 
              type="file" 
              accept=".csv,.xlsx,.xls" 
              onChange={handleFileChange} 
              className="block w-full text-sm text-slate-500
                file:mr-4 file:py-2 file:px-4
                file:rounded-xl file:border-0
                file:text-sm file:font-semibold
                file:bg-primary/10 file:text-primary
                hover:file:bg-primary/20"
            />
            {fileName ? (
              <p className="text-sm shrink-0">
                Loaded file: <strong>{fileName}</strong> {inputRows.length > 0 ? `(${inputRows.length.toLocaleString()} rows)` : ''}
              </p>
            ) : null}
          </div>
          
          <Button onClick={runBatchInference} disabled={loading || inputRows.length === 0} className="rounded-xl">
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Executing Bulk Valuation Engine...
              </>
            ) : 'Execute Bulk Valuation Engine'}
          </Button>
          {error ? <p className="text-sm text-destructive font-semibold">{error}</p> : null}
          {summary ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-4 rounded-xl border border-border bg-muted/20">
              <div><div className="text-xs text-muted-foreground">Total Input Records</div><div className="font-semibold">{formatNumber(summary.input_row_count)}</div></div>
              <div><div className="text-xs text-muted-foreground">Successfully Valued Records</div><div className="font-semibold">{formatNumber(summary.output_row_count)}</div></div>
              <div><div className="text-xs text-muted-foreground">AI Market Zones Assigned</div><div className="font-semibold">{formatNumber(summary.rows_with_zone_assignment)}</div></div>
              <div><div className="text-xs text-muted-foreground">Processing Mode</div><div className="font-semibold">{String(summary.zone_assignment_mode ?? 'NA')}</div></div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {results.length > 0 && (
        <Card className="glass-panel">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <CardTitle className="text-xl">AI Valuation Results (Sample Preview)</CardTitle>
            <div className="flex flex-wrap gap-2">
              <Button onClick={downloadExcel} variant="outline" size="sm" className="flex items-center gap-1.5 rounded-xl border-blue-500/30 hover:bg-blue-500/10 text-blue-600 dark:text-blue-400">
                <FileSpreadsheet className="w-4 h-4" />
                Export Excel
              </Button>
              <Button onClick={downloadCSV} variant="outline" size="sm" className="flex items-center gap-1.5 rounded-xl border-emerald-500/30 hover:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <FileDown className="w-4 h-4" />
                Export CSV
              </Button>
              <Button onClick={printPDF} variant="outline" size="sm" className="flex items-center gap-1.5 rounded-xl border-amber-500/30 hover:bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <Printer className="w-4 h-4" />
                Print / PDF Report
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/40 border-b border-border">
                  <th className="text-left p-3">S. No.</th>
                  <th className="text-left p-3">AI Predicted Rate (₹/sqft)</th>
                  <th className="text-left p-3">AI Estimated Market Value (₹)</th>
                  <th className="text-left p-3">AI Assigned Market Zone</th>
                </tr>
              </thead>
              <tbody>
                {results.slice(0, 100).map((row, index) => (
                  <tr key={index} className="border-b border-border/50 hover:bg-muted/5 transition-colors">
                    <td className="p-3 text-muted-foreground">{index + 1}</td>
                    <td className="p-3 font-semibold">{formatNumber(row.predicted_value_per_area)}</td>
                    <td className="p-3 font-semibold">{formatNumber(row.predicted_market_value)}</td>
                    <td className="p-3">
                      {row.ai_zone_name ? (
                        <span className="inline-flex items-center rounded-md bg-teal-500/10 px-2 py-1 text-xs font-semibold text-teal-800 dark:text-teal-300 border border-teal-500/20">
                          {row.ai_zone_name}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">NA</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {/* Uploads History Section */}
      <Card className="glass-panel">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-xl flex items-center gap-2">
            <History className="w-5 h-5 text-primary" />
            Past Uploads History
          </CardTitle>
          <Button variant="outline" size="sm" onClick={fetchHistory} disabled={loadingHistory} className="rounded-xl">
            {loadingHistory ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Refresh'}
          </Button>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          {loadingHistory ? (
            <div className="p-6 text-center text-muted-foreground">Loading history...</div>
          ) : historyList.length === 0 ? (
            <div className="p-6 text-center text-muted-foreground">No past uploads found.</div>
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="bg-muted/40 border-b border-border">
                <tr>
                  <th className="p-3">Uploaded File</th>
                  <th className="p-3">Date & Time</th>
                  <th className="p-3">Total Rows</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {historyList.map((item) => (
                  <tr key={item.id} className="border-b border-border/50 hover:bg-muted/10 transition-colors">
                    <td className="p-3 font-semibold text-foreground">{item.filename}</td>
                    <td className="p-3 text-muted-foreground">
                      {new Date(item.timestamp).toLocaleString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="p-3 text-muted-foreground">{item.row_count} records</td>
                    <td className="p-3 text-right flex justify-end gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => loadHistoryDetail(item.id)}
                        className="h-8 rounded-xl"
                      >
                        View Preview
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
