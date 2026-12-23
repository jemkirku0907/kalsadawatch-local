import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Car,
  CheckCircle2,
  CloudRain,
  Droplets,
  HelpCircle,
  MapPin,
  Maximize2,
  Moon,
  Navigation,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Thermometer,
  ThumbsUp,
  Trash2,
  Waves,
  Wind,
} from 'lucide-react';
import type { HazardSeverity, HazardType, LatLng, LocalHazard, RouteInfo, WeatherSlot } from '../types';
import {
  DEFAULT_CENTER,
  fetchLocalRoute,
  fetchOpenMeteoForecast,
  haversineMeters,
  loadLocalHazards,
  reverseGeocodeNominatim,
  saveLocalHazards,
  searchPlaceNominatim,
} from '../utils/localData';
import { HAZARD_META, LeafletRoadMap } from './LeafletRoadMap';
import { ReportModal } from './ReportModal';

interface InteractiveAppProps {
  compact?: boolean;
  onExpandFullscreen?: () => void;
  onWeatherChange?: (slot: WeatherSlot | null, area: string) => void;
}

type DrawerTab = 'reports' | 'route' | 'guide';

export function InteractiveApp({ compact = false, onExpandFullscreen, onWeatherChange }: InteractiveAppProps) {
  const [center, setCenter] = useState<LatLng>(DEFAULT_CENTER);
  const [areaLabel, setAreaLabel] = useState('Metro Manila');
  const [hazards, setHazards] = useState<LocalHazard[]>(() => loadLocalHazards());
  const [filterType, setFilterType] = useState<'all' | HazardType>('all');
  const [selectedHazard, setSelectedHazard] = useState<LocalHazard | null>(null);
  const [activeTab, setActiveTab] = useState<DrawerTab>('reports');
  const [showTraffic, setShowTraffic] = useState(true);
  const [darkMap, setDarkMap] = useState(false);

  // Weather
  const [weatherSlots, setWeatherSlots] = useState<WeatherSlot[]>([]);
  const [weatherIdx, setWeatherIdx] = useState(0);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Search
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<{ name: string; pos: LatLng }[]>([]);
  const [searching, setSearching] = useState(false);

  // Route
  const [routeOrigin, setRouteOrigin] = useState('Quezon Memorial Circle, Quezon City');
  const [routeDest, setRouteDest] = useState('Makati CBD');
  const [travelMode, setTravelMode] = useState<'car' | 'motorcycle'>('motorcycle');
  const [routeInfo, setRouteInfo] = useState<RouteInfo | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);

  // Pinning modal
  const [pickMode, setPickMode] = useState(false);
  const [pickedPos, setPickedPos] = useState<LatLng | null>(null);
  const [pickedRoad, setPickedRoad] = useState('Pinned Road');
  const [reportOpen, setReportOpen] = useState(false);

  useEffect(() => {
    saveLocalHazards(hazards);
  }, [hazards]);

  useEffect(() => {
    let active = true;
    setWeatherLoading(true);
    fetchOpenMeteoForecast(center)
      .then((slots) => {
        if (!active) return;
        setWeatherSlots(slots);
        setWeatherIdx(0);
        setNotice(null);
      })
      .catch(() => {
        if (active) setNotice('Live weather is temporarily unavailable — interactive map & reports remain active.');
      })
      .finally(() => {
        if (active) setWeatherLoading(false);
      });
    return () => {
      active = false;
    };
  }, [center]);

  const currentSlot = weatherSlots[weatherIdx] ?? null;

  useEffect(() => {
    onWeatherChange?.(currentSlot, areaLabel);
  }, [currentSlot, areaLabel, onWeatherChange]);

  const filteredHazards = useMemo(() => {
    if (filterType === 'all') return hazards;
    return hazards.filter((h) => h.type === filterType);
  }, [hazards, filterType]);

  const nearbyCount = useMemo(() => {
    return hazards.filter((h) => haversineMeters(center, { lat: h.lat, lng: h.lng }) <= 5000).length;
  }, [hazards, center]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearching(true);
    try {
      const results = await searchPlaceNominatim(searchQuery.trim());
      setSearchResults(results);
      if (results.length === 1) {
        setCenter(results[0].pos);
        setAreaLabel(results[0].name);
        setSearchResults([]);
      } else if (results.length === 0) {
        setNotice('No matching Philippine road or area found.');
      }
    } finally {
      setSearching(false);
    }
  };

  const handleCheckRoute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!routeOrigin.trim() || !routeDest.trim()) return;
    setRouteLoading(true);
    setNotice(null);
    try {
      const info = await fetchLocalRoute(routeOrigin.trim(), routeDest.trim(), travelMode, hazards);
      setRouteInfo(info);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Could not compute route.');
    } finally {
      setRouteLoading(false);
    }
  };

  const handleMapClick = useCallback(
    async (pos: LatLng) => {
      if (!pickMode) return;
      setPickMode(false);
      setPickedPos(pos);
      setPickedRoad('Pinned Road');
      setReportOpen(true);
      try {
        const name = await reverseGeocodeNominatim(pos);
        setPickedRoad(name);
      } catch {
        // Keep fallback
      }
    },
    [pickMode],
  );

  const handleCreateHazard = (data: {
    type: HazardType;
    severity: HazardSeverity;
    roadName: string;
    description: string;
    lat: number;
    lng: number;
  }) => {
    const newItem: LocalHazard = {
      id: `local-${Date.now()}`,
      ...data,
      confirmations: 1,
      confirmedByMe: true,
      reportedBy: 'You',
      createdAt: new Date().toISOString(),
    };
    setHazards((prev) => [newItem, ...prev]);
    setSelectedHazard(newItem);
    setReportOpen(false);
    setPickedPos(null);
    setActiveTab('reports');
  };

  const handleConfirm = (id: string) => {
    setHazards((prev) =>
      prev.map((h) => {
        if (h.id !== id) return h;
        const nextConfirmed = !h.confirmedByMe;
        const updated = {
          ...h,
          confirmedByMe: nextConfirmed,
          confirmations: Math.max(0, h.confirmations + (nextConfirmed ? 1 : -1)),
        };
        if (selectedHazard?.id === id) setSelectedHazard(updated);
        return updated;
      }),
    );
  };

  const handleResolve = (id: string) => {
    setHazards((prev) => prev.filter((h) => h.id !== id));
    if (selectedHazard?.id === id) setSelectedHazard(null);
  };

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      setNotice('Geolocation is not supported in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCenter({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setAreaLabel('Your Location');
      },
      () => setNotice('Could not read GPS location. Try searching an area instead.'),
    );
  };

  return (
    <div className="space-y-3.5 min-w-0">
      {notice && (
        <div
          role="alert"
          className="px-3.5 py-2.5 rounded-xl bg-amber-950/60 border border-amber-500/40 text-amber-200 text-xs flex items-center justify-between gap-2"
        >
          <span className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span className="truncate">{notice}</span>
          </span>
          <button type="button" onClick={() => setNotice(null)} className="underline cursor-pointer shrink-0">
            Dismiss
          </button>
        </div>
      )}

      {/* Bantay Live Weather & Risk Strip */}
      <div className="rounded-2xl bg-slate-900/95 border border-slate-800 p-3.5 sm:p-4 space-y-3 min-w-0">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="./mascot.jpg"
              alt="Bantay, the KalsadaWatch mascot"
              className="w-12 h-12 rounded-xl object-cover border border-slate-700 shrink-0"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-white truncate">{areaLabel}</span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-800 text-sky-300 font-semibold">
                  {weatherLoading ? 'Loading weather...' : currentSlot?.conditionText ?? 'Ready'}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                <strong className="text-amber-300">Bantay:</strong>{' '}
                {currentSlot?.mascotQuote ?? 'Tap any road to check or pin lubak, madulas, or baha!'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap shrink-0">
            {weatherSlots.map((slot, idx) => (
              <button
                key={slot.label}
                type="button"
                onClick={() => setWeatherIdx(idx)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition ${
                  idx === weatherIdx
                    ? 'bg-sky-500 text-slate-950 border-sky-400'
                    : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-600'
                }`}
              >
                {slot.label}
              </button>
            ))}
            {compact && onExpandFullscreen && (
              <button
                type="button"
                onClick={onExpandFullscreen}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5 text-sky-400" />
                Full App
              </button>
            )}
          </div>
        </div>

        {currentSlot && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
            <div className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2.5 flex items-center justify-between gap-2">
              <span className="text-slate-400 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" /> Safety
              </span>
              <span
                className={`font-bold font-mono-num ${
                  currentSlot.safetyScore >= 75
                    ? 'text-emerald-400'
                    : currentSlot.safetyScore >= 50
                      ? 'text-amber-400'
                      : 'text-red-400'
                }`}
              >
                {currentSlot.safetyScore}/100
              </span>
            </div>

            <div className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2.5 flex items-center justify-between gap-2">
              <span className="text-slate-400 flex items-center gap-1.5">
                <Droplets className="w-3.5 h-3.5 text-sky-400 shrink-0" /> Madulas
              </span>
              <span
                className={`font-bold ${
                  currentSlot.slipperyLevel === 'High'
                    ? 'text-red-400'
                    : currentSlot.slipperyLevel === 'Moderate'
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                }`}
              >
                {currentSlot.slipperyLevel}
              </span>
            </div>

            <div className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2.5 flex items-center justify-between gap-2">
              <span className="text-slate-400 flex items-center gap-1.5">
                <Waves className="w-3.5 h-3.5 text-blue-400 shrink-0" /> Baha
              </span>
              <span
                className={`font-bold ${
                  currentSlot.floodLevel === 'High'
                    ? 'text-red-400'
                    : currentSlot.floodLevel === 'Moderate'
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                }`}
              >
                {currentSlot.floodLevel}
              </span>
            </div>

            <div className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2.5 flex items-center justify-between gap-2 font-mono-num text-slate-300">
              <span className="inline-flex items-center gap-1">
                <Thermometer className="w-3.5 h-3.5 text-amber-400" />
                {currentSlot.tempC}°C
              </span>
              <span className="inline-flex items-center gap-1">
                <CloudRain className="w-3.5 h-3.5 text-sky-400" />
                {currentSlot.rainProbPct}%
              </span>
              <span className="inline-flex items-center gap-1">
                <Wind className="w-3.5 h-3.5 text-slate-400" />
                {currentSlot.windKph}kph
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Map + 3-Tab Utility Drawer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 min-w-0">
        <div className="lg:col-span-8 flex flex-col gap-2.5 min-w-0">
          {/* Search + Controls Row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <form onSubmit={handleSearch} className="relative flex gap-1.5 flex-1 min-w-[200px]">
              <div className="relative flex-1 min-w-0">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search PH road or city (e.g. EDSA, Cebu)..."
                  className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500"
                />
              </div>
              <button
                type="submit"
                disabled={searching}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white cursor-pointer shrink-0"
              >
                {searching ? '...' : 'Go'}
              </button>
              {searchResults.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1 z-[600] rounded-xl bg-slate-900 border border-slate-700 shadow-2xl p-1 space-y-1">
                  {searchResults.map((r, i) => (
                    <button
                      key={`${r.name}-${i}`}
                      type="button"
                      onClick={() => {
                        setCenter(r.pos);
                        setAreaLabel(r.name);
                        setSearchResults([]);
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-800 text-xs text-slate-100 cursor-pointer"
                    >
                      {r.name}
                    </button>
                  ))}
                </div>
              )}
            </form>

            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={handleLocateMe}
                className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-slate-500 text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5 text-sky-400" />
                GPS
              </button>
              <button
                type="button"
                onClick={() => setDarkMap((v) => !v)}
                title="Toggle Dark / Light Map"
                className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-slate-500 text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer"
              >
                {darkMap ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-sky-400" />}
                {darkMap ? 'Day Map' : 'Night Map'}
              </button>
              <button
                type="button"
                onClick={() => setPickMode((v) => !v)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                  pickMode ? 'bg-amber-400 text-slate-950' : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                {pickMode ? 'Tap Map...' : 'Pin Hazard'}
              </button>
            </div>
          </div>

          {/* Filter Chips + Live Traffic Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['all', 'All'],
                  ['lubak', 'Lubak'],
                  ['slippery', 'Madulas'],
                  ['flood', 'Baha'],
                  ['traffic', 'Traffic'],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setFilterType(k)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition ${
                    filterType === k
                      ? 'bg-sky-500 text-slate-950 border-sky-400'
                      : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowTraffic((v) => !v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition ${
                showTraffic
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/50'
                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:border-slate-600'
              }`}
            >
              Traffic Overlay: {showTraffic ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className={compact ? 'h-[420px]' : 'h-[540px]'}>
            <LeafletRoadMap
              center={center}
              hazards={filteredHazards}
              selectedId={selectedHazard?.id ?? null}
              pickMode={pickMode}
              showTraffic={showTraffic}
              darkMap={darkMap}
              rainMm={currentSlot?.rainMm ?? 0}
              route={routeInfo}
              onSelectHazard={(h) => {
                setSelectedHazard(h);
                setActiveTab('reports');
              }}
              onMapClick={handleMapClick}
            />
          </div>
        </div>

        {/* Right 3-Tab Utility Panel */}
        <div className="lg:col-span-4 rounded-2xl bg-slate-900/95 border border-slate-800 flex flex-col overflow-hidden min-w-0">
          <div className="grid grid-cols-3 border-b border-slate-800 bg-slate-950/60 p-1.5 gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('reports')}
              className={`py-2 px-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1 cursor-pointer ${
                activeTab === 'reports' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>Reports</span>
              <span className="font-mono-num text-[10px] px-1.5 rounded-full bg-slate-900 text-slate-300">
                {filteredHazards.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('route')}
              className={`py-2 px-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1 cursor-pointer ${
                activeTab === 'route' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Navigation className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span>Route</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('guide')}
              className={`py-2 px-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1 cursor-pointer ${
                activeTab === 'guide' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Guide</span>
            </button>
          </div>

          <div className="p-3.5 flex-1 flex flex-col gap-3 min-w-0">
            {activeTab === 'reports' && (
              <>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">
                    Within 5 km: <strong className="text-white font-mono-num">{nearbyCount}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setPickMode(true)}
                    className="text-sky-400 hover:text-sky-300 font-semibold cursor-pointer"
                  >
                    + Pin hazard
                  </button>
                </div>

                {selectedHazard && (
                  <div className="p-3 rounded-xl bg-slate-950 border border-sky-500/40 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="px-2 py-0.5 rounded-full text-[11px] font-bold text-white"
                        style={{ backgroundColor: HAZARD_META[selectedHazard.type].bg }}
                      >
                        {HAZARD_META[selectedHazard.type].label}
                      </span>
                      <span className="text-[11px] text-slate-400 uppercase font-semibold">
                        {selectedHazard.severity}
                      </span>
                    </div>
                    <div className="font-bold text-white text-sm">{selectedHazard.roadName}</div>
                    {selectedHazard.description && (
                      <p className="text-slate-300 leading-relaxed">{selectedHazard.description}</p>
                    )}
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleConfirm(selectedHazard.id)}
                        className={`flex-1 py-1.5 px-2.5 rounded-lg font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                          selectedHazard.confirmedByMe
                            ? 'bg-sky-500 text-slate-950'
                            : 'bg-slate-800 text-white hover:bg-slate-700'
                        }`}
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                        {selectedHazard.confirmedByMe ? 'Confirmed' : 'Confirm'} ({selectedHazard.confirmations})
                      </button>
                      <button
                        type="button"
                        onClick={() => handleResolve(selectedHazard.id)}
                        title="Mark resolved and remove"
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-emerald-600 text-slate-200 hover:text-white cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-2 max-h-[340px] overflow-y-auto panel-scroll pr-1">
                  {filteredHazards.length === 0 ? (
                    <div className="p-5 rounded-xl bg-slate-950 border border-slate-800 text-center text-xs text-slate-400 space-y-1.5">
                      <CheckCircle2 className="w-6 h-6 text-emerald-400 mx-auto" />
                      <p>No hazards in this category.</p>
                    </div>
                  ) : (
                    filteredHazards.map((h) => {
                      const meta = HAZARD_META[h.type];
                      return (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => {
                            setSelectedHazard(h);
                            setCenter({ lat: h.lat, lng: h.lng });
                          }}
                          className={`w-full text-left p-2.5 rounded-xl border transition cursor-pointer space-y-1 ${
                            selectedHazard?.id === h.id
                              ? 'bg-slate-800/90 border-sky-500/60'
                              : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-white truncate">{h.roadName}</span>
                            <span
                              className="text-[10px] px-2 py-0.5 rounded-full font-bold text-white shrink-0"
                              style={{ backgroundColor: meta.bg }}
                            >
                              {meta.shortLabel}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-slate-400">
                            <span className={h.severity === 'severe' ? 'text-red-400 font-semibold' : ''}>
                              {h.severity === 'severe' ? 'Severe Risk' : 'Moderate'}
                            </span>
                            <span className="font-mono-num">{h.confirmations} confirms</span>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </>
            )}

            {activeTab === 'route' && (
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-300">Vehicle Mode</span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => setTravelMode('car')}
                      className={`px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1 cursor-pointer ${
                        travelMode === 'car' ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      <Car className="w-3.5 h-3.5" /> Car
                    </button>
                    <button
                      type="button"
                      onClick={() => setTravelMode('motorcycle')}
                      className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                        travelMode === 'motorcycle' ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      Motorcycle
                    </button>
                  </div>
                </div>

                <form onSubmit={handleCheckRoute} className="space-y-2">
                  <input
                    type="text"
                    value={routeOrigin}
                    onChange={(e) => setRouteOrigin(e.target.value)}
                    placeholder="Start (e.g. Quezon Memorial Circle)"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100"
                  />
                  <input
                    type="text"
                    value={routeDest}
                    onChange={(e) => setRouteDest(e.target.value)}
                    placeholder="Destination (e.g. Makati CBD)"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100"
                  />
                  <button
                    type="submit"
                    disabled={routeLoading}
                    className="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold cursor-pointer"
                  >
                    {routeLoading ? 'Calculating Route...' : 'Check Route & Hazards'}
                  </button>
                </form>

                {routeInfo && (
                  <div className="p-3 rounded-xl bg-slate-950 border border-sky-500/40 space-y-1.5">
                    <div className="flex items-baseline justify-between">
                      <span className="text-lg font-extrabold text-white font-mono-num">
                        ~{routeInfo.durationMin} min
                      </span>
                      <span className="text-slate-400 font-mono-num">{routeInfo.distanceKm} km</span>
                    </div>
                    <p className="text-slate-300 leading-relaxed">
                      {routeInfo.nearbyHazards > 0
                        ? `${routeInfo.nearbyHazards} reported road hazard(s) near this route — ride with extra caution.`
                        : 'No reported hazards along this route right now.'}
                    </p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'guide' && (
              <div className="space-y-2.5 text-xs text-slate-300 leading-relaxed">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Road Safety &amp; Scoring Guide
                </h3>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                  <div className="font-bold text-white">Slippery (Madulas) Index</div>
                  <p className="text-slate-400">
                    Computed from hourly rainfall intensity (mm), precipitation probability, and storm risk. The first 15 minutes of rain lift road oil and make painted lanes and steel joints extra slick.
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                  <div className="font-bold text-white">Hidden Potholes (Lubak) &amp; Baha</div>
                  <p className="text-slate-400">
                    Standing water hides deep potholes from motorcycles and sedans. Scrub Now → +12h before leaving to beat heavy downpours.
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                  <div className="font-bold text-white">Traffic Overlay Legend</div>
                  <p className="text-slate-400">
                    Green = Smooth flow • Amber = Moderate congestion • Red = Heavy traffic (automatically adjusts when heavy rain is forecasted).
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <ReportModal
        isOpen={reportOpen}
        coords={pickedPos ?? center}
        initialRoadName={pickedRoad}
        onClose={() => {
          setReportOpen(false);
          setPickedPos(null);
        }}
        onSubmit={handleCreateHazard}
      />
    </div>
  );
}
