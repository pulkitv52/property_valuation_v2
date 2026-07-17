import React, { useEffect, useRef, useState } from 'react';
import { NavLink, Route, Routes } from 'react-router-dom';
import BatchInference from './pages/BatchInference';
import Explainability from './pages/Explainability';
import MVDBComparison from './pages/MVDBComparison';
import Overview from './pages/Overview';
import PropertyLookup from './pages/PropertyLookup';
import Zones from './pages/Zones';
import GovBackground from './components/GovBackground';
import Login from './pages/Login';
import { api } from './services/api';
import type {
  DashboardSummary,
  FeatureImportanceRecord,
  GeoJsonFeatureCollection,
  PropertyExplanation,
  PropertyRecordResponse,
  PropertySearchRecord,
  ZoneSummaryRecord,
} from './types/api';
import { cn } from './lib/utils';

const navItems = [
  ['/', 'Executive Summary'],
  ['/zones', 'AI Market Zones'],
  ['/properties', 'Property Search & Valuation'],
  ['/batch-inference', 'Bulk Valuation (Excel/CSV)'],
  ['/explainability', 'AI Valuation Drivers'],
  ['/mvdb', 'Circle Rate Alignment'],
] as const;

export default function App() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [zones, setZones] = useState<ZoneSummaryRecord[]>([]);
  const [zoneGeoJson, setZoneGeoJson] = useState<GeoJsonFeatureCollection | null>(null);
  const [featureImportance, setFeatureImportance] = useState<FeatureImportanceRecord[]>([]);
  const [properties, setProperties] = useState<PropertySearchRecord[]>([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>('');
  const [propertyRecord, setPropertyRecord] = useState<PropertyRecordResponse | null>(null);
  const [propertyExplanation, setPropertyExplanation] = useState<PropertyExplanation | null>(null);
  const [sampleExplanations, setSampleExplanations] = useState<PropertyExplanation[]>([]);
  const [mvdbStatus, setMvdbStatus] = useState<Record<string, unknown> | null>(null);
  const [districtFilter, setDistrictFilter] = useState<string>('');
  const [mouzaFilter, setMouzaFilter] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [currentDate, setCurrentDate] = useState<string>('');
  const latestPropertiesRequestRef = useRef(0);
  const [token, setToken] = useState<string | null>(localStorage.getItem('valuation_auth_token'));

  useEffect(() => {
    const handleUnauthorized = () => {
      setToken(null);
    };
    window.addEventListener('valuation_unauthorized', handleUnauthorized);
    return () => {
      window.removeEventListener('valuation_unauthorized', handleUnauthorized);
    };
  }, []);

  useEffect(() => {
    if (!token) return;
    const formatted = new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    setCurrentDate(formatted);
  }, [token]);

  const handleLoginSuccess = (newToken: string) => {
    localStorage.setItem('valuation_auth_token', newToken);
    setToken(newToken);
  };

  const handleLogout = () => {
    localStorage.removeItem('valuation_auth_token');
    setToken(null);
  };

  async function loadProperties(district?: string, mouza?: string) {
    if (!token) return;
    const requestId = latestPropertiesRequestRef.current + 1;
    latestPropertiesRequestRef.current = requestId;
    const propertyRows = await api.getProperties(district, mouza, 75);
    if (latestPropertiesRequestRef.current != requestId) {
      return;
    }

    const districtFilterNormalized = district?.trim().toLowerCase();
    const mouzaFilterNormalized = mouza?.trim().toLowerCase();
    const strictlyFilteredRows = propertyRows.filter((row) => {
      const districtMatches =
        !districtFilterNormalized ||
        String(row.property_district_Name ?? '')
          .trim()
          .toLowerCase() === districtFilterNormalized;
      const mouzaMatches =
        !mouzaFilterNormalized ||
        String(row.Mouza_Name ?? '')
          .trim()
          .toLowerCase() === mouzaFilterNormalized;
      return districtMatches && mouzaMatches;
    });

    setProperties(strictlyFilteredRows);
    setSelectedPropertyId((current) => {
      if (strictlyFilteredRows.some((item) => item.property_id === current)) return current;
      return strictlyFilteredRows[0]?.property_id ?? '';
    });
  }

  useEffect(() => {
    async function loadDashboard() {
      if (!token) return;
      try {
        const [summaryPayload, zoneRows, featureRows, sampleRows, mvdbPayload] = await Promise.all([
          api.getSummary(),
          api.getZones(),
          api.getGlobalFeatureImportance(),
          api.getSampleExplanations(),
          api.getMvdbStatus(),
        ]);
        let zoneGeoJsonPayload: GeoJsonFeatureCollection | null = null;
        try {
          zoneGeoJsonPayload = await api.getZonesGeoJson();
        } catch (zoneGeoJsonError) {
          console.warn('Failed to load zone geojson. Continuing without map polygons.', zoneGeoJsonError);
        }
        setSummary(summaryPayload);
        setZones(zoneRows);
        setZoneGeoJson(zoneGeoJsonPayload);
        setFeatureImportance(featureRows);
        setSampleExplanations(sampleRows);
        setMvdbStatus(mvdbPayload);
        await loadProperties();
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : 'Unknown dashboard loading error');
      }
    }
    void loadDashboard();
  }, [token]);

  useEffect(() => {
    async function loadPropertyState() {
      if (!selectedPropertyId || !token) return;
      try {
        const [record, explanation] = await Promise.all([
          api.getProperty(selectedPropertyId),
          api.getPropertyExplanation(selectedPropertyId),
        ]);
        setPropertyRecord(record);
        setPropertyExplanation(explanation);
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : 'Unknown property loading error');
      }
    }
    void loadPropertyState();
  }, [selectedPropertyId, token]);

  async function handleApplyPropertyFilters() {
    try {
      setError('');
      // Clear previously displayed rows/selection immediately to avoid stale list carryover.
      setProperties([]);
      setSelectedPropertyId('');
      setPropertyRecord(null);
      setPropertyExplanation(null);
      await loadProperties(districtFilter || undefined, mouzaFilter || undefined);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unknown property filtering error');
    }
  }

  if (!token) {
    return (
      <>
        <GovBackground />
        <Login onLoginSuccess={handleLoginSuccess} />
      </>
    );
  }

  return (
    <>
      <GovBackground />
      <div className="app-shell">
        <aside className="app-sidebar overflow-hidden pt-0 px-0">
          <div className="flex flex-col">
            <div className="gov-tricolor-bar"></div>
            <div className="px-6 pt-6 pb-2">
              <div className="flex items-center gap-3">
                <img src="/wb_logo.png" alt="Government of West Bengal Logo" className="h-12 w-auto object-contain" />
                <div>
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200 leading-tight">
                    Department of Finance
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    Government of West Bengal
                  </div>
                </div>
              </div>
              <div className="h-px bg-slate-200 dark:bg-slate-800 my-4"></div>
              <div className="text-[10px] font-bold tracking-[0.15em] uppercase text-primary dark:text-teal-400">
                AI Property Valuation System
              </div>
            </div>
          </div>
          <nav className="flex flex-col gap-1.5 flex-1 px-6">
            {navItems.map(([path, label]) => (
              <NavLink 
                key={path} 
                to={path} 
                className={({ isActive }) => cn(
                  "nav-link-item px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 border border-transparent hover:translate-x-2",
                  isActive 
                    ? "nav-link-item-active bg-primary text-primary-foreground shadow-md shadow-primary/25 border-primary/30" 
                    : "text-muted-foreground hover:text-foreground hover:bg-white/50 dark:hover:bg-slate-900/50 hover:border-border/50"
                )}
              >
                {label}
              </NavLink>
            ))}
          </nav>
          <button
            onClick={handleLogout}
            className="mx-6 px-4 py-2.5 mt-2 rounded-xl text-sm font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 dark:hover:bg-rose-500/5 hover:text-rose-700 hover:translate-x-1 transition-all duration-200 border border-transparent text-left flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
            </svg>
            Sign Out
          </button>
          <div className="mt-auto mx-6 mb-6 rounded-xl border border-white/10 bg-white/20 dark:bg-slate-900/20 px-3 py-3 shadow-sm">
            <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500/80 dark:text-slate-400/80 mb-2">
              Technical Partner
            </div>
            <div className="rounded-lg border border-white/20 bg-white/50 dark:bg-slate-900/50 px-2 py-2 mb-2">
              <img src="/kpmg_logo.png" alt="KPMG Technical Partner" className="h-8 w-auto object-contain" />
            </div>
            <div className="text-[9px] text-slate-500 dark:text-slate-400 leading-tight">
              © Site developed and maintained by KPMG Advisory Services Pvt. Ltd.
            </div>
          </div>
        </aside>
        <main className="app-main">
          <div className="max-w-[1400px] mx-auto">
            {/* Global running ticker marquee (Looping Right to Left) */}
            <div className="w-full flex items-center gap-3 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent border border-primary/15 rounded-2xl py-3 px-4 shadow-sm mb-4">
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary shrink-0 bg-primary/10 px-2.5 py-1 rounded-lg border border-primary/20">
                Valuation Ticker
              </span>
              <div className="flex-1 overflow-hidden relative h-5 flex items-center">
                <style dangerouslySetInnerHTML={{__html: `
                  @keyframes marqueeScroll {
                    0% { transform: translateX(100%); }
                    100% { transform: translateX(-100%); }
                  }
                  .animate-marquee-scroll {
                    display: inline-block;
                    white-space: nowrap;
                    animation: marqueeScroll 20s linear infinite;
                  }
                `}} />
                <span className="animate-marquee-scroll font-medium text-sm text-primary/95">
                  This portal utilizes machine learning to predict property value per square foot, group geographically similar locations into algorithmically derived market zones, and identify the key administrative and structural drivers behind pricing.
                </span>
              </div>
            </div>

            <header className="mb-6 rounded-xl border border-white/20 bg-white/40 dark:bg-slate-900/40 backdrop-blur-md px-5 py-4 shadow-sm">
              <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                <div>
                  <h1 className="text-lg font-semibold text-slate-900 dark:text-white">AI-Powered Property Valuation & Decision Support Portal</h1>
                  <p className="text-sm text-slate-600 dark:text-slate-400">Explainable machine learning estimates compared with registration records for policy formulation and audit.</p>
                </div>
                <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-400">
                    <span className="rounded-full bg-teal-500/10 text-teal-800 dark:text-teal-300 border border-teal-500/20 px-3 py-1 font-semibold uppercase tracking-wider text-[10px]">Official</span>
                  <span>Date: {currentDate}</span>
                </div>
              </div>
            </header>
            {error ? (
              <div className="mb-6 p-4 rounded-xl bg-destructive/10 border border-destructive text-destructive shadow-sm">
                {error}
              </div>
            ) : null}
            <Routes>
              <Route path="/" element={<Overview summary={summary} />} />
              <Route path="/zones" element={<Zones zones={zones} zoneGeoJson={zoneGeoJson} />} />
              <Route
                path="/properties"
                element={
                  <PropertyLookup
                    properties={properties}
                    selectedPropertyId={selectedPropertyId}
                    onSelect={setSelectedPropertyId}
                    propertyRecord={propertyRecord}
                    explanation={propertyExplanation}
                    districtFilter={districtFilter}
                    mouzaFilter={mouzaFilter}
                    onDistrictChange={setDistrictFilter}
                    onMouzaChange={setMouzaFilter}
                    onApplyFilters={handleApplyPropertyFilters}
                  />
                }
              />
              <Route path="/batch-inference" element={<BatchInference />} />
              <Route path="/explainability" element={<Explainability featureImportance={featureImportance} sampleExplanations={sampleExplanations} />} />
              <Route path="/mvdb" element={<MVDBComparison mvdbStatus={mvdbStatus} />} />
            </Routes>
            <footer className="mt-8 rounded-xl border border-amber-500/20 bg-amber-500/10 dark:bg-amber-500/5 px-4 py-3 text-xs text-amber-900 dark:text-amber-300">
              AI-assisted estimate for decision support. Not a final legal valuation. Model outputs should be reviewed with official records and field verification.
            </footer>
          </div>
        </main>
      </div>
    </>
  );
}
