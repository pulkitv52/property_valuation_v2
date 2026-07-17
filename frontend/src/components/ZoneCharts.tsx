import React from 'react';
import type { ZoneSummaryRecord } from '../types/api';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { cleanText } from '../utils/format';

const zonePalette = [
  '#0b6e4f', // AI_ZONE_01 - deep teal
  '#2563eb', // AI_ZONE_02 - blue
  '#2563eb', // AI_ZONE_03 - placeholder or map color
  '#7c3aed', // AI_ZONE_04 - violet
  '#16a34a', // AI_ZONE_05 - green
  '#db2777', // AI_ZONE_06 - pink
  '#dc2626', // AI_ZONE_07 - red
];

function formatNumber(value: unknown) {
  if (typeof value !== 'number') return '0';
  return value.toLocaleString(undefined, { maximumFractionDigits: 0 });
}

function formatPercent(value: unknown) {
  if (typeof value !== 'number') return '0%';
  return `${value.toFixed(1)}%`;
}

function getZoneColor(aiZone: string): string {
  const zoneIndex = Number(String(aiZone ?? '0').replace(/\D/g, '')) - 1;
  return zonePalette[(zoneIndex + zonePalette.length) % zonePalette.length] || '#6b7280';
}

// ─── Zone Stat Cards ──────────────────────────────────────────────────────────

type ZoneChartsProps = {
  zones: ZoneSummaryRecord[];
};

export function ZoneStatCards({ zones }: ZoneChartsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
      {zones.map((zone) => {
        const color = getZoneColor(zone.ai_zone);
        const landShare = 1 - zone.flat_share;
        const flatShare = zone.flat_share;
        const medianRate = zone.median_value_per_sqft ?? zone.median_value_per_area;

        return (
          <Card key={zone.ai_zone} className="overflow-hidden glass-panel border-l-4 transition-all duration-200 hover:shadow-lg" style={{ borderLeftColor: color }}>
            <CardHeader className="pb-2">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[11px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-full bg-muted text-muted-foreground border border-border/60">
                    {cleanText(zone.ai_zone)}
                  </span>
                  <CardTitle className="text-base font-bold mt-1.5 leading-tight">
                    {zone.ai_zone_name}
                  </CardTitle>
                </div>
                <div className="text-right">
                  <div className="text-sm font-semibold text-muted-foreground">Properties</div>
                  <div className="text-lg font-extrabold">{formatNumber(zone.property_count)}</div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-2 flex flex-col gap-4">
              {/* Typical Value */}
              <div className="bg-primary/5 rounded-xl p-3 border border-primary/10">
                <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">Typical Market Rate</span>
                <div className="text-2xl font-black text-primary mt-0.5">
                  ₹{formatNumber(medianRate)} <span className="text-xs font-normal text-muted-foreground">per sqft</span>
                </div>
              </div>

              {/* Area Profile */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-muted-foreground font-medium block">Dominant District</span>
                  <span className="font-semibold block truncate">{zone.dominant_district || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-muted-foreground font-medium block">Dominant Mouza</span>
                  <span className="font-semibold block truncate">{zone.dominant_mouza || 'N/A'}</span>
                </div>
              </div>

              {/* Composition Progress split (Land vs Flat) */}
              <div className="flex flex-col gap-1.5 mt-1">
                <div className="flex justify-between text-[11px] font-medium text-muted-foreground">
                  <span>Land ({formatPercent(landShare * 100)})</span>
                  <span>Flat ({formatPercent(flatShare * 100)})</span>
                </div>
                <div className="w-full h-2 rounded-full bg-muted overflow-hidden flex">
                  <div 
                    className="h-full transition-all duration-500" 
                    style={{ 
                      width: `${landShare * 100}%`, 
                      backgroundColor: '#f59e0b', // Amber for Land
                    }} 
                  />
                  <div 
                    className="h-full transition-all duration-500" 
                    style={{ 
                      width: `${flatShare * 100}%`, 
                      backgroundColor: '#6366f1', // Violet for Flat
                    }} 
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

// ─── Urban vs. Rural Composition Chart (Stacked Bar) ──────────────────────────

export function UrbanRuralChart({ zones }: ZoneChartsProps) {
  const [tooltip, setTooltip] = React.useState<{ x: number; y: number; text: string } | null>(null);

  const chartW = 700;
  const rowH = 34;
  const paddingL = 160;
  const paddingR = 40;
  const paddingTop = 10;
  const paddingBottom = 10;
  const barAreaW = chartW - paddingL - paddingR;
  const chartH = paddingTop + zones.length * rowH + paddingBottom;

  return (
    <div className="relative w-full" style={{ maxWidth: '100%' }}>
      <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full" aria-label="Urban vs Rural Share Chart">
        <defs>
          <filter id="barShadow">
            <feDropShadow dx="0" dy="1" stdDeviation="2" floodOpacity="0.1" />
          </filter>
        </defs>

        {/* X-axis lines (0%, 25%, 50%, 75%, 100%) */}
        {[0, 0.25, 0.5, 0.75, 1].map((t, i) => {
          const x = paddingL + t * barAreaW;
          return (
            <g key={i}>
              <line
                x1={x} y1={paddingTop} x2={x} y2={chartH - paddingBottom}
                stroke="currentColor" strokeOpacity={t === 0 ? 0.2 : 0.08} strokeWidth={t === 0 ? 1.5 : 1}
                strokeDasharray={t === 0 ? '' : '3 3'}
              />
              <text
                x={x} y={chartH - paddingBottom + 12}
                fontSize="9" textAnchor="middle" fill="currentColor" fillOpacity="0.5"
              >
                {t * 100}%
              </text>
            </g>
          );
        })}

        {zones.map((zone, i) => {
          const y = paddingTop + i * rowH;
          const urbanW = zone.urban_share * barAreaW;
          const ruralW = zone.rural_share * barAreaW;
          
          return (
            <g key={zone.ai_zone}>
              {/* Zone Label */}
              <foreignObject x={0} y={y + 4} width={paddingL - 8} height={rowH - 8}>
                <div
                  style={{
                    fontSize: '10px',
                    fontWeight: '600',
                    lineHeight: '1.3',
                    textAlign: 'right',
                    color: 'currentColor',
                    opacity: 0.85,
                    paddingRight: '6px',
                    wordBreak: 'break-word',
                  }}
                >
                  {zone.ai_zone_name}
                </div>
              </foreignObject>

              {/* Stacked Bar container background */}
              <rect x={paddingL} y={y + 8} width={barAreaW} height={rowH - 16} rx={4} fill="currentColor" fillOpacity="0.04" />

              {/* Urban Portion */}
              {zone.urban_share > 0 && (
                <rect
                  x={paddingL}
                  y={y + 8}
                  width={urbanW}
                  height={rowH - 16}
                  rx={zone.rural_share === 0 ? 4 : 0}
                  fill="#0d9488" // Teal for Urban
                  fillOpacity="0.85"
                  className="transition-all duration-300 cursor-pointer hover:fill-opacity-100"
                  onMouseEnter={(e) => {
                    const rect = (e.target as SVGRectElement).getBoundingClientRect();
                    setTooltip({
                      x: rect.left + urbanW / 2,
                      y: rect.top - 8,
                      text: `${zone.ai_zone_name}\nUrban Share: ${formatPercent(zone.urban_share * 100)}`,
                    });
                  }}
                  onMouseLeave={() => setTooltip(null)}
                />
              )}

              {/* Rural Portion */}
              {zone.rural_share > 0 && (
                <rect
                  x={paddingL + urbanW}
                  y={y + 8}
                  width={ruralW}
                  height={rowH - 16}
                  rx={zone.urban_share === 0 ? 4 : 0}
                  fill="#d97706" // Amber for Rural
                  fillOpacity="0.85"
                  className="transition-all duration-300 cursor-pointer hover:fill-opacity-100"
                  onMouseEnter={(e) => {
                    const rect = (e.target as SVGRectElement).getBoundingClientRect();
                    setTooltip({
                      x: rect.left + ruralW / 2,
                      y: rect.top - 8,
                      text: `${zone.ai_zone_name}\nRural Share: ${formatPercent(zone.rural_share * 100)}`,
                    });
                  }}
                  onMouseLeave={() => setTooltip(null)}
                />
              )}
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
      <div className="flex justify-center gap-4 mt-3">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="inline-block w-3 h-3 rounded bg-[#0d9488]" />
          Urban Area Share
        </div>
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="inline-block w-3 h-3 rounded bg-[#d97706]" />
          Rural Area Share
        </div>
      </div>
    </div>
  );
}

// ─── Road & Facility Proximity Chart (Grouped Bars, in km) ──────────────────────

export function ProximityChart({ zones }: ZoneChartsProps) {
  const [tooltip, setTooltip] = React.useState<{ x: number; y: number; text: string } | null>(null);

  // Distances in API are in meters; convert to km for the display as requested
  const data = zones.map((z) => ({
    name: z.ai_zone_name,
    roadKm: z.avg_distance_to_nearest_road / 1000,
    facilityKm: z.avg_distance_to_nearest_facility / 1000,
  }));

  const maxVal = Math.max(...data.flatMap((d) => [d.roadKm, d.facilityKm]), 0.1);

  const chartW = 700;
  const rowH = 46; // taller to accommodate two bars per zone
  const paddingL = 160;
  const paddingR = 40;
  const paddingTop = 10;
  const paddingBottom = 10;
  const barAreaW = chartW - paddingL - paddingR;
  const chartH = paddingTop + zones.length * rowH + paddingBottom;

  return (
    <div className="relative w-full" style={{ maxWidth: '100%' }}>
      <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full" aria-label="Connectivity and Proximity Chart">
        {/* X-axis lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((t, i) => {
          const x = paddingL + t * barAreaW;
          return (
            <g key={i}>
              <line
                x1={x} y1={paddingTop} x2={x} y2={chartH - paddingBottom}
                stroke="currentColor" strokeOpacity={t === 0 ? 0.2 : 0.08} strokeWidth={t === 0 ? 1.5 : 1}
                strokeDasharray={t === 0 ? '' : '3 3'}
              />
              <text
                x={x} y={chartH - paddingBottom + 12}
                fontSize="9" textAnchor="middle" fill="currentColor" fillOpacity="0.5"
              >
                {(maxVal * t).toFixed(2)} km
              </text>
            </g>
          );
        })}

        {data.map((d, i) => {
          const y = paddingTop + i * rowH;
          const roadW = (d.roadKm / maxVal) * barAreaW;
          const facilityW = (d.facilityKm / maxVal) * barAreaW;

          return (
            <g key={d.name}>
              {/* Zone Label */}
              <foreignObject x={0} y={y + 6} width={paddingL - 8} height={rowH - 12}>
                <div
                  style={{
                    fontSize: '10px',
                    fontWeight: '600',
                    lineHeight: '1.3',
                    textAlign: 'right',
                    color: 'currentColor',
                    opacity: 0.85,
                    paddingRight: '6px',
                    wordBreak: 'break-word',
                  }}
                >
                  {d.name}
                </div>
              </foreignObject>

              {/* Bar 1: Nearest Road */}
              <rect
                x={paddingL}
                y={y + 6}
                width={Math.max(roadW, 2)}
                height={12}
                rx={2}
                fill="#2563eb" // Blue for Roads
                fillOpacity="0.8"
                className="transition-all duration-300 cursor-pointer hover:fill-opacity-100"
                onMouseEnter={(e) => {
                  const rect = (e.target as SVGRectElement).getBoundingClientRect();
                  setTooltip({
                    x: rect.left + roadW / 2,
                    y: rect.top - 8,
                    text: `${d.name}\nNearest Road: ${d.roadKm.toFixed(2)} km`,
                  });
                }}
                onMouseLeave={() => setTooltip(null)}
              />

              {/* Bar 2: Nearest Facility */}
              <rect
                x={paddingL}
                y={y + 20}
                width={Math.max(facilityW, 2)}
                height={12}
                rx={2}
                fill="#ec4899" // Pink for Facilities
                fillOpacity="0.8"
                className="transition-all duration-300 cursor-pointer hover:fill-opacity-100"
                onMouseEnter={(e) => {
                  const rect = (e.target as SVGRectElement).getBoundingClientRect();
                  setTooltip({
                    x: rect.left + facilityW / 2,
                    y: rect.top - 8,
                    text: `${d.name}\nNearest Facility: ${d.facilityKm.toFixed(2)} km`,
                  });
                }}
                onMouseLeave={() => setTooltip(null)}
              />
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
      <div className="flex justify-center gap-4 mt-3">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="inline-block w-3.5 h-2.5 rounded bg-[#2563eb]" />
          Avg Distance to Road
        </div>
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="inline-block w-3.5 h-2.5 rounded bg-[#ec4899]" />
          Avg Distance to Facility
        </div>
      </div>
    </div>
  );
}
