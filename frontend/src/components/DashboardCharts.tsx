import React from 'react';
import type { PropertyTypeAnalysisRecord, ZonePropertyTypeRecord } from '../types/api';

// ─── Segment Rate Comparison Chart ───────────────────────────────────────────

type SegmentRateChartProps = {
  propertyTypeRows: PropertyTypeAnalysisRecord[];
};

export function SegmentRateComparisonChart({ propertyTypeRows }: SegmentRateChartProps) {
  const [tooltip, setTooltip] = React.useState<{ x: number; y: number; text: string } | null>(null);

  const land = propertyTypeRows.find((r) => r.group_name === 'Land');
  const flat = propertyTypeRows.find((r) => r.group_name === 'Flat');

  const segments = [
    { label: 'Land – AI Predicted', value: land?.mean_predicted_value_per_area ?? 0, color: 'url(#gradLandPred)', stroke: '#f59e0b' },
    { label: 'Land – Actual Registered', value: land?.mean_actual_value_per_area ?? 0, color: 'url(#gradLandActual)', stroke: '#d97706' },
    { label: 'Flat – AI Predicted', value: flat?.mean_predicted_value_per_area ?? 0, color: 'url(#gradFlatPred)', stroke: '#6366f1' },
    { label: 'Flat – Actual Registered', value: flat?.mean_actual_value_per_area ?? 0, color: 'url(#gradFlatActual)', stroke: '#4f46e5' },
  ];

  const maxVal = Math.max(...segments.map((s) => s.value), 1);
  const chartW = 640;
  const chartH = 260;
  const paddingL = 20;
  const paddingR = 20;
  const paddingTop = 30;
  const paddingBottom = 50;
  const barAreaW = chartW - paddingL - paddingR;
  const barAreaH = chartH - paddingTop - paddingBottom;
  const barGroupGap = 30;
  const barGap = 6;
  const totalGroupGap = barGroupGap * (segments.length - 1);
  const barW = (barAreaW - totalGroupGap) / segments.length;

  function barH(value: number) {
    return (value / maxVal) * barAreaH;
  }

  function fmt(v: number) {
    if (v >= 1_00_000) return `₹${(v / 1_00_000).toFixed(1)}L`;
    if (v >= 1_000) return `₹${(v / 1_000).toFixed(1)}K`;
    return `₹${v.toFixed(0)}`;
  }

  return (
    <div className="relative w-full" style={{ maxWidth: '100%' }}>
      <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full" aria-label="Segment Rate Comparison Chart">
        <defs>
          <linearGradient id="gradLandPred" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fbbf24" stopOpacity="1" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.5" />
          </linearGradient>
          <linearGradient id="gradLandActual" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#d97706" stopOpacity="1" />
            <stop offset="100%" stopColor="#b45309" stopOpacity="0.5" />
          </linearGradient>
          <linearGradient id="gradFlatPred" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#818cf8" stopOpacity="1" />
            <stop offset="100%" stopColor="#6366f1" stopOpacity="0.5" />
          </linearGradient>
          <linearGradient id="gradFlatActual" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6366f1" stopOpacity="1" />
            <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.5" />
          </linearGradient>
          <filter id="barShadow">
            <feDropShadow dx="0" dy="2" stdDeviation="3" floodOpacity="0.15" />
          </filter>
        </defs>

        {/* Y-axis grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((t, i) => {
          const y = paddingTop + barAreaH - t * barAreaH;
          return (
            <g key={i}>
              <line
                x1={paddingL} y1={y} x2={chartW - paddingR} y2={y}
                stroke="currentColor" strokeOpacity={t === 0 ? 0.2 : 0.08} strokeWidth={t === 0 ? 1.5 : 1}
                strokeDasharray={t === 0 ? '' : '4 4'}
              />
              <text
                x={paddingL - 4} y={y + 4}
                fontSize="9" textAnchor="end" fill="currentColor" fillOpacity="0.5"
              >
                {fmt(maxVal * t)}
              </text>
            </g>
          );
        })}

        {/* Bars */}
        {segments.map((seg, i) => {
          const bH = barH(seg.value);
          const x = paddingL + i * (barW + barGroupGap);
          const y = paddingTop + barAreaH - bH;
          return (
            <g key={seg.label} filter="url(#barShadow)">
              <rect
                x={x} y={y} width={barW} height={bH}
                fill={seg.color}
                rx={6}
                className="transition-all duration-300 cursor-pointer"
                onMouseEnter={(e) => {
                  const rect = (e.target as SVGRectElement).getBoundingClientRect();
                  setTooltip({ x: rect.left + rect.width / 2, y: rect.top - 8, text: `${seg.label}\n${fmt(seg.value)} per sqft` });
                }}
                onMouseLeave={() => setTooltip(null)}
              />
              {/* Value label on top */}
              <text
                x={x + barW / 2} y={y - 5}
                fontSize="10" textAnchor="middle"
                fill="currentColor" fillOpacity="0.85" fontWeight="600"
              >
                {fmt(seg.value)}
              </text>
              {/* X-axis label */}
              <foreignObject x={x - barGap} y={paddingTop + barAreaH + 6} width={barW + barGap * 2} height={44}>
                <div
                  style={{
                    fontSize: '9px',
                    textAlign: 'center',
                    lineHeight: '1.3',
                    color: 'currentColor',
                    opacity: 0.7,
                    wordBreak: 'break-word',
                  }}
                >
                  {seg.label}
                </div>
              </foreignObject>
            </g>
          );
        })}
      </svg>

      {/* Tooltip */}
      {tooltip && (
        <div
          className="fixed z-50 pointer-events-none bg-slate-900 text-white text-xs rounded-xl px-3 py-2 shadow-xl border border-white/10 whitespace-pre"
          style={{ left: tooltip.x, top: tooltip.y, transform: 'translate(-50%, -100%)' }}
        >
          {tooltip.text}
        </div>
      )}

      {/* Legend */}
      <div className="flex flex-wrap gap-4 justify-center mt-2">
        {[
          { color: '#fbbf24', label: 'Land – AI Predicted Rate' },
          { color: '#b45309', label: 'Land – Actual Registered Rate' },
          { color: '#818cf8', label: 'Flat – AI Predicted Rate' },
          { color: '#4f46e5', label: 'Flat – Actual Registered Rate' },
        ].map((item) => (
          <div key={item.label} className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="inline-block w-3 h-3 rounded-sm" style={{ backgroundColor: item.color }} />
            {item.label}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Zonal Accuracy (MAPE) Chart ─────────────────────────────────────────────

type ZonalAccuracyChartProps = {
  zoneRows: ZonePropertyTypeRecord[];
  propertyType: 'Land' | 'Flat';
};

function mapeColor(mape: number): string {
  if (mape < 10) return '#10b981'; // green – excellent
  if (mape < 20) return '#f59e0b'; // amber – moderate
  return '#ef4444';                 // red – high deviation
}

export function ZonalAccuracyChart({ zoneRows, propertyType }: ZonalAccuracyChartProps) {
  const [tooltip, setTooltip] = React.useState<{ x: number; y: number; text: string } | null>(null);

  const rows = zoneRows.filter((r) => r.property_type === propertyType).slice(0, 10);
  const maxMape = Math.max(...rows.map((r) => r.mape), 1);

  const rowH = 38;
  const paddingL = 150;
  const paddingR = 70;
  const paddingTop = 10;
  const paddingBottom = 10;
  const barAreaW = 440;
  const chartW = paddingL + barAreaW + paddingR;
  const chartH = paddingTop + rows.length * rowH + paddingBottom;

  return (
    <div className="relative w-full" style={{ maxWidth: '100%' }}>
      <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full" aria-label={`${propertyType} Zonal Accuracy Chart`}>
        <defs>
          <filter id="zoneShadow">
            <feDropShadow dx="0" dy="1" stdDeviation="2" floodOpacity="0.12" />
          </filter>
        </defs>

        {/* X-axis grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((t, i) => {
          const x = paddingL + t * barAreaW;
          return (
            <g key={i}>
              <line
                x1={x} y1={paddingTop} x2={x} y2={chartH - paddingBottom}
                stroke="currentColor"
                strokeOpacity={t === 0 ? 0.2 : 0.07}
                strokeWidth={t === 0 ? 1.5 : 1}
                strokeDasharray={t === 0 ? '' : '3 4'}
              />
              <text
                x={x} y={chartH - paddingBottom + 12}
                fontSize="9" textAnchor="middle" fill="currentColor" fillOpacity="0.5"
              >
                {(maxMape * t).toFixed(0)}%
              </text>
            </g>
          );
        })}

        {rows.map((row, i) => {
          const bW = (row.mape / maxMape) * barAreaW;
          const y = paddingTop + i * rowH;
          const color = mapeColor(row.mape);

          return (
            <g key={`${row.zone_id}-${row.property_type}`}>
              {/* Zone label */}
              <foreignObject x={0} y={y + 4} width={paddingL - 8} height={rowH - 8}>
                <div
                  style={{
                    fontSize: '10px',
                    lineHeight: '1.3',
                    textAlign: 'right',
                    color: 'currentColor',
                    opacity: 0.75,
                    paddingRight: '6px',
                    wordBreak: 'break-word',
                  }}
                >
                  {row.zone_name}
                </div>
              </foreignObject>

              {/* Background track */}
              <rect x={paddingL} y={y + 10} width={barAreaW} height={rowH - 20} rx={6} fill="currentColor" fillOpacity="0.04" />

              {/* Filled bar */}
              <rect
                x={paddingL} y={y + 10} width={bW} height={rowH - 20} rx={6}
                fill={color} fillOpacity="0.85"
                filter="url(#zoneShadow)"
                className="transition-all duration-500 cursor-pointer"
                onMouseEnter={(e) => {
                  const rect = (e.target as SVGRectElement).getBoundingClientRect();
                  setTooltip({
                    x: rect.left + bW / 2,
                    y: rect.top - 8,
                    text: `${row.zone_name} (${propertyType})\nAvg. Prediction Error: ${row.mape.toFixed(2)}%\nSample Count: ${row.count} records`,
                  });
                }}
                onMouseLeave={() => setTooltip(null)}
              />

              {/* MAPE label */}
              <text
                x={paddingL + bW + 6}
                y={y + rowH / 2 + 1}
                fontSize="10" fontWeight="700"
                fill={color} textAnchor="start" dominantBaseline="middle"
              >
                {row.mape.toFixed(1)}%
              </text>
            </g>
          );
        })}
      </svg>

      {tooltip && (
        <div
          className="fixed z-50 pointer-events-none bg-slate-900 text-white text-xs rounded-xl px-3 py-2 shadow-xl border border-white/10 whitespace-pre"
          style={{ left: tooltip.x, top: tooltip.y, transform: 'translate(-50%, -100%)' }}
        >
          {tooltip.text}
        </div>
      )}

      {/* Legend */}
      <div className="flex flex-wrap gap-4 justify-center mt-3">
        {[
          { color: '#10b981', label: 'Error < 10% (Excellent Accuracy)' },
          { color: '#f59e0b', label: 'Error 10–20% (Moderate Deviation)' },
          { color: '#ef4444', label: 'Error > 20% (High Deviation)' },
        ].map((item) => (
          <div key={item.label} className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="inline-block w-3 h-3 rounded-sm" style={{ backgroundColor: item.color }} />
            {item.label}
          </div>
        ))}
      </div>
    </div>
  );
}
