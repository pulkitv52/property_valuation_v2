import React from 'react';
import DataTable from '../components/DataTable';
import HorizontalBarList from '../components/HorizontalBarList';
import ZoneMap from '../components/ZoneMap';
import { ZoneStatCards, UrbanRuralChart, ProximityChart } from '../components/ZoneCharts';
import type { GeoJsonFeatureCollection, ZoneSummaryRecord } from '../types/api';
import { formatNumber, formatPercent } from '../utils/format';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Download } from 'lucide-react';
import * as XLSX from 'xlsx';

type ZonesProps = {
  zones: ZoneSummaryRecord[];
  zoneGeoJson: GeoJsonFeatureCollection | null;
};

export default function Zones({ zones, zoneGeoJson }: ZonesProps) {
  const topZoneItems = zones.map((zone) => ({
    label: zone.ai_zone_name,
    value: (zone.median_value_per_sqft ?? zone.median_value_per_area) as number,
    subtitle: `Land ${formatPercent((1 - zone.flat_share) * 100)} | Flat ${formatPercent(zone.flat_share * 100)}`,
  }));

  const handleExportSpreadsheet = () => {
    const dataToExport = zones.map(zone => ({
      'AI Zone ID': zone.ai_zone,
      'AI Zone Name': zone.ai_zone_name,
      'AI Zone Description': zone.ai_zone_description || 'N/A',
      'Property Count': zone.property_count,
      'Median Price (₹/sqft)': zone.median_value_per_sqft ?? zone.median_value_per_area,
      'Avg Distance to Road (meters)': zone.avg_distance_to_nearest_road,
      'Avg Distance to Facility (meters)': zone.avg_distance_to_nearest_facility,
      'Urban Share': `${(zone.urban_share * 100).toFixed(1)}%`,
      'Rural Share': `${(zone.rural_share * 100).toFixed(1)}%`,
      'Flat Share': `${(zone.flat_share * 100).toFixed(1)}%`,
      'Dominant District': zone.dominant_district || 'N/A',
      'Dominant Mouza': zone.dominant_mouza || 'N/A'
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Market Zones Summary');
    XLSX.writeFile(workbook, 'AI_Market_Zones_Summary.xlsx');
  };

  return (
    <div className="flex flex-col gap-8">
      {/* Zone Summary Profile Cards */}
      <div className="flex flex-col gap-4">
        <h2 className="text-2xl font-bold tracking-tight text-foreground/90">Market Zone Profiles</h2>
        <ZoneStatCards zones={zones} />
      </div>

      {/* Zonal Map Viewer */}
      <div className="rounded-2xl overflow-hidden border border-border/50 shadow-xl">
        <ZoneMap zoneGeoJson={zoneGeoJson} />
      </div>

      {/* Comparison Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="glass-panel">
          <CardHeader>
            <CardTitle className="text-xl">Typical Price Level by AI Zone (Median Estimated Rate per Sq Ft)</CardTitle>
          </CardHeader>
          <CardContent>
            <HorizontalBarList items={topZoneItems} color="hsl(var(--primary))" valueFormatter={(value) => `${formatNumber(value)} ₹/sqft`} />
          </CardContent>
        </Card>

        <Card className="glass-panel">
          <CardHeader>
            <CardTitle className="text-xl">Urban vs. Rural Composition (Percentage Area Split)</CardTitle>
          </CardHeader>
          <CardContent>
            <UrbanRuralChart zones={zones} />
          </CardContent>
        </Card>

        <Card className="glass-panel lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-xl">Infrastructure Accessibility (Average Proximity in Kilometers)</CardTitle>
          </CardHeader>
          <CardContent>
            <ProximityChart zones={zones} />
          </CardContent>
        </Card>
      </div>

      {/* Detailed Data Table with Excel Export */}
      <div className="mt-4 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <h3 className="text-xl font-bold text-foreground/90">Zonal Attributes & Composition Table (Statistical Profile per Market Zone)</h3>
          <Button onClick={handleExportSpreadsheet} variant="outline" size="sm" className="flex items-center gap-1.5 rounded-xl border-primary/30 hover:bg-primary/10 text-primary">
            <Download className="w-4 h-4" />
            Export Zone Data
          </Button>
        </div>
        <DataTable
          columns={[
            'property_count',
            'ai_zone_name',
            'median_value_per_sqft',
            'dominant_district',
            'dominant_mouza',
            'urban_share',
            'rural_share',
            'flat_share',
          ]}
          rows={zones.map((zone) => ({
            ...zone,
            urban_share: formatPercent(zone.urban_share * 100),
            rural_share: formatPercent(zone.rural_share * 100),
            flat_share: formatPercent(zone.flat_share * 100),
          }))}
        />
      </div>
    </div>
  );
}

