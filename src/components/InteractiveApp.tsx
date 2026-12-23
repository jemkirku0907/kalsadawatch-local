import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Car,
  CheckCircle2,
  CloudRain,
  Droplets,
  Map as MapIcon,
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
  X,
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
  embeddedPhone?: boolean;
  onExpandFullscreen?: () => void;
  onBackToLanding?: () => void;
  onWeatherChange?: (slot: WeatherSlot | null, area: string) => void;
}

type MobileTab = 'map' | 'hazards' | 'route' | 'bantay';

export function InteractiveApp({
  embeddedPhone = false,
  onExpandFullscreen,
  onBackToLanding,
  onWeatherChange,
}: InteractiveAppProps) {
  const [center, setCenter] = useState<LatLng>(DEFAULT_CENTER);
  const [areaLabel, setAreaLabel] = useState('Metro Manila');
  const [hazards, setHazards] = useState<LocalHazard[]>(() => loadLocalHazards());
  const [filterType, setFilterType] = useState<'all' | HazardType>('all');
  const [selectedHazard, setSelectedHazard] = useState<LocalHazard | null>(null);
  const [activeTab, setActiveTab] = useState<MobileTab>('map');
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
        if (active) setNotice('Weather offline — map & saved hazards still work.');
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
      setActiveTab('map');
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
        // Fallback name remains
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
    setActiveTab('map');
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
        setActiveTab('map');
      },
      () => setNotice('Could not read GPS location. Search an area instead.'),
    );
  };

  return (
    <div
      className={`flex flex-col bg-[#0b1120] text-slate-100 overflow-hidden ${
        embeddedPhone ? 'h-[680px] rounded-[28px]' : 'h-[100dvh] w-full max-w-md mx-auto sm:border-x sm:border-slate-800'
      }`}
    >
      {/* Mobile App Top Bar */}
      <header className="px-3.5 pt-3 pb-2.5 bg-slate-950/95 border-b border-slate-800/90 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          {onBackToLanding && (
            <button
              type="button"
              onClick={onBackToLanding}
              aria-label="Back to showcase"
              className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 hover:bg-slate-800 cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <img
            src="./mascot.jpg"
            alt="Bantay mascot"
            className="w-9 h-9 rounded-xl object-cover border border-slate-700 shrink-0"
          />
          <div className="min-w-0">
            <div className="text-xs font-extrabold text-white truncate">{areaLabel}</div>
            <div className="text-[11px] text-sky-300 truncate">
              {weatherLoading
                ? 'Updating weather...'
                : currentSlot
                  ? `${currentSlot.tempC}°C • ${currentSlot.conditionText} • ${currentSlot.safetyScore}/100`
                  : 'KalsadaWatch Mobile'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setDarkMap((v) => !v)}
            aria-label="Toggle night map"
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 cursor-pointer"
          >
            {darkMap ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-sky-400" />}
          </button>
          <button
            type="button"
            onClick={handleLocateMe}
            aria-label="My GPS location"
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-sky-400 cursor-pointer"
          >
            <MapPin className="w-4 h-4" />
          </button>
          {embeddedPhone && onExpandFullscreen && (
            <button
              type="button"
              onClick={onExpandFullscreen}
              aria-label="Open fullscreen mobile app"
              className="p-2 rounded-xl bg-sky-500 text-slate-950 cursor-pointer"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      {/* Notice Banner */}
      {notice && (
        <div
          role="alert"
          className="px-3 py-2 bg-amber-950/90 border-b border-amber-500/40 text-amber-200 text-xs flex items-center justify-between gap-2 shrink-0"
        >
          <span className="flex items-center gap-1.5 truncate">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{notice}</span>
          </span>
          <button type="button" onClick={() => setNotice(null)} className="shrink-0 cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Mobile Content Area */}
      <div className="flex-1 relative overflow-hidden flex flex-col">
        {/* TAB 1: FULL-BLEED MAP */}
        {activeTab === 'map' && (
          <div className="relative flex-1 flex flex-col">
            {/* Floating Search + Filter Chips */}
            <div className="absolute top-2.5 left-2.5 right-2.5 z-[500] space-y-2 pointer-events-none">
              <form
                onSubmit={handleSearch}
                className="relative flex gap-1.5 bg-slate-950/90 backdrop-blur border border-slate-700/90 rounded-2xl p-1.5 shadow-xl pointer-events-auto"
              >
                <div className="relative flex-1 min-w-0">
                  <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search PH road or city..."
                    className="w-full pl-8 pr-2 py-1.5 bg-transparent text-xs text-white placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={searching}
                  className="px-3 py-1.5 rounded-xl bg-sky-500 text-slate-950 text-xs font-bold cursor-pointer shrink-0"
                >
                  {searching ? '...' : 'Go'}
                </button>

                {searchResults.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl p-1.5 space-y-1">
                    {searchResults.map((r, i) => (
                      <button
                        key={`${r.name}-${i}`}
                        type="button"
                        onClick={() => {
                          setCenter(r.pos);
                          setAreaLabel(r.name);
                          setSearchResults([]);
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-800 text-xs text-slate-100 cursor-pointer"
                      >
                        {r.name}
                      </button>
                    ))}
                  </div>
                )}
              </form>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 pointer-events-auto no-scrollbar">
                <button
                  type="button"
                  onClick={() => setShowTraffic((v) => !v)}
                  className={`px-2.5 py-1.5 rounded-full text-[11px] font-bold border shadow cursor-pointer shrink-0 ${
                    showTraffic
                      ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                      : 'bg-slate-950/90 text-slate-300 border-slate-700'
                  }`}
                >
                  Traffic {showTraffic ? 'ON' : 'OFF'}
                </button>
                {(
                  [
                    ['all', 'All'],
                    ['lubak', 'Lubak'],
                    ['slippery', 'Madulas'],
                    ['flood', 'Baha'],
                    ['traffic', 'Jam'],
                  ] as const
                ).map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setFilterType(k)}
                    className={`px-2.5 py-1.5 rounded-full text-[11px] font-bold border shadow cursor-pointer shrink-0 ${
                      filterType === k
                        ? 'bg-sky-500 text-slate-950 border-sky-400'
                        : 'bg-slate-950/90 text-slate-200 border-slate-700'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Interactive Leaflet Map */}
            <div className="flex-1 w-full h-full">
              <LeafletRoadMap
                center={center}
                hazards={filteredHazards}
                selectedId={selectedHazard?.id ?? null}
                pickMode={pickMode}
                showTraffic={showTraffic}
                darkMap={darkMap}
                rainMm={currentSlot?.rainMm ?? 0}
                route={routeInfo}
                onSelectHazard={(h) => setSelectedHazard(h)}
                onMapClick={handleMapClick}
              />
            </div>

            {/* Floating Action Button: Pin Hazard */}
            <button
              type="button"
              onClick={() => setPickMode((v) => !v)}
              className={`absolute right-3.5 z-[500] px-4 py-3 rounded-2xl shadow-2xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition ${
                selectedHazard || routeInfo ? 'bottom-[150px]' : 'bottom-4'
              } ${pickMode ? 'bg-amber-400 text-slate-950' : 'bg-sky-500 text-slate-950'}`}
            >
              <Plus className="w-4 h-4" />
              {pickMode ? 'Tap Map...' : 'Pin Hazard'}
            </button>

            {/* Bottom Floating Card: Selected Hazard OR Route Summary */}
            {selectedHazard ? (
              <div className="absolute bottom-3 left-3 right-3 z-[500] rounded-2xl bg-slate-950/95 backdrop-blur border border-slate-700 p-3.5 shadow-2xl space-y-2 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="px-2 py-0.5 rounded-full text-[10px] font-bold text-white"
                        style={{ backgroundColor: HAZARD_META[selectedHazard.type].bg }}
                      >
                        {HAZARD_META[selectedHazard.type].label}
                      </span>
                      <span className="text-[10px] uppercase font-bold text-amber-300">
                        {selectedHazard.severity}
                      </span>
                    </div>
                    <div className="font-bold text-white text-sm truncate mt-1">{selectedHazard.roadName}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedHazard(null)}
                    className="p-1 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                {selectedHazard.description && (
                  <p className="text-[11px] text-slate-300 line-clamp-2">{selectedHazard.description}</p>
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleConfirm(selectedHazard.id)}
                    className={`flex-1 py-2 rounded-xl font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      selectedHazard.confirmedByMe
                        ? 'bg-sky-500 text-slate-950'
                        : 'bg-slate-800 text-white'
                    }`}
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                    {selectedHazard.confirmedByMe ? 'Confirmed' : 'Still There'} ({selectedHazard.confirmations})
                  </button>
                  <button
                    type="button"
                    onClick={() => handleResolve(selectedHazard.id)}
                    className="px-3 py-2 rounded-xl bg-slate-800 text-slate-200 hover:bg-emerald-600 cursor-pointer"
                    aria-label="Resolve hazard"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : routeInfo ? (
              <div className="absolute bottom-3 left-3 right-3 z-[500] rounded-2xl bg-slate-950/95 backdrop-blur border border-sky-500/40 p-3.5 shadow-2xl flex items-center justify-between gap-3 text-xs">
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-base font-extrabold text-white font-mono-num">
                      ~{routeInfo.durationMin} min
                    </span>
                    <span className="text-slate-400 font-mono-num">{routeInfo.distanceKm} km</span>
                  </div>
                  <div className="text-[11px] text-sky-300">
                    {routeInfo.nearbyHazards} hazard(s) near your {routeInfo.travelMode} route
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setRouteInfo(null)}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-800 text-slate-300 cursor-pointer"
                >
                  Clear
                </button>
              </div>
            ) : null}
          </div>
        )}

        {/* TAB 2: HAZARDS FEED */}
        {activeTab === 'hazards' && (
          <div className="flex-1 overflow-y-auto panel-scroll p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-extrabold text-white">Active Road Hazards</h2>
                <p className="text-[11px] text-slate-400">
                  {nearbyCount} reported within 5 km of {areaLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('map');
                  setPickMode(true);
                }}
                className="px-3 py-2 rounded-xl bg-sky-500 text-slate-950 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Pin
              </button>
            </div>

            {filteredHazards.length === 0 ? (
              <div className="p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-2 text-xs text-slate-400">
                <CheckCircle2 className="w-7 h-7 text-emerald-400 mx-auto" />
                <p>No active hazards in this filter.</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredHazards.map((h) => {
                  const meta = HAZARD_META[h.type];
                  return (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => {
                        setSelectedHazard(h);
                        setCenter({ lat: h.lat, lng: h.lng });
                        setActiveTab('map');
                      }}
                      className="w-full text-left p-3.5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-sky-500/50 space-y-1.5 cursor-pointer"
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
                      {h.description && (
                        <p className="text-[11px] text-slate-400 line-clamp-2">{h.description}</p>
                      )}
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span className={h.severity === 'severe' ? 'text-red-400 font-semibold' : ''}>
                          {h.severity === 'severe' ? 'Severe Risk' : 'Moderate'}
                        </span>
                        <span className="font-mono-num">{h.confirmations} confirmations</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: ROUTE CHECKER */}
        {activeTab === 'route' && (
          <div className="flex-1 overflow-y-auto panel-scroll p-3.5 space-y-4 text-xs">
            <div>
              <h2 className="text-sm font-extrabold text-white">Route Safety Check</h2>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Check ETA, distance, and active road hazards along your trip.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTravelMode('motorcycle')}
                className={`min-h-[44px] rounded-xl font-bold border cursor-pointer ${
                  travelMode === 'motorcycle'
                    ? 'bg-sky-500 text-slate-950 border-sky-400'
                    : 'bg-slate-900 text-slate-300 border-slate-800'
                }`}
              >
                Motorcycle
              </button>
              <button
                type="button"
                onClick={() => setTravelMode('car')}
                className={`min-h-[44px] rounded-xl font-bold border flex items-center justify-center gap-1.5 cursor-pointer ${
                  travelMode === 'car'
                    ? 'bg-sky-500 text-slate-950 border-sky-400'
                    : 'bg-slate-900 text-slate-300 border-slate-800'
                }`}
              >
                <Car className="w-4 h-4" /> Car
              </button>
            </div>

            <form onSubmit={handleCheckRoute} className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">From</label>
                <input
                  type="text"
                  value={routeOrigin}
                  onChange={(e) => setRouteOrigin(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">To</label>
                <input
                  type="text"
                  value={routeDest}
                  onChange={(e) => setRouteDest(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={routeLoading}
                className="w-full min-h-[46px] rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-sm cursor-pointer"
              >
                {routeLoading ? 'Calculating Route...' : 'Show Route on Map'}
              </button>
            </form>
          </div>
        )}

        {/* TAB 4: BANTAY WEATHER & ROAD SAFETY */}
        {activeTab === 'bantay' && (
          <div className="flex-1 overflow-y-auto panel-scroll p-3.5 space-y-3.5 text-xs">
            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 flex items-center gap-3.5">
              <img
                src="./mascot.jpg"
                alt="Bantay mascot"
                className="w-16 h-16 rounded-2xl object-cover border border-slate-700 shrink-0"
              />
              <div className="space-y-1">
                <div className="text-xs font-extrabold text-amber-400">Bantay Road Advisory</div>
                <p className="text-xs text-slate-200 leading-relaxed">
                  “{currentSlot?.mascotQuote ?? 'Ingat sa biyahe! Scrub the forecast hours below.'}”
                </p>
              </div>
            </div>

            {/* Hourly Scrubber */}
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Forecast Timeline ({areaLabel})
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {weatherSlots.map((slot, idx) => (
                  <button
                    key={slot.label}
                    type="button"
                    onClick={() => setWeatherIdx(idx)}
                    className={`min-h-[42px] rounded-xl font-bold border cursor-pointer ${
                      idx === weatherIdx
                        ? 'bg-sky-500 text-slate-950 border-sky-400'
                        : 'bg-slate-900 text-slate-300 border-slate-800'
                    }`}
                  >
                    {slot.label}
                  </button>
                ))}
              </div>
            </div>

            {currentSlot && (
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
                  <div className="text-slate-400 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" /> Safety Score
                  </div>
                  <div
                    className={`text-xl font-extrabold font-mono-num ${
                      currentSlot.safetyScore >= 75
                        ? 'text-emerald-400'
                        : currentSlot.safetyScore >= 50
                          ? 'text-amber-400'
                          : 'text-red-400'
                    }`}
                  >
                    {currentSlot.safetyScore}/100
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
                  <div className="text-slate-400 flex items-center gap-1">
                    <Thermometer className="w-3.5 h-3.5 text-amber-400" /> Weather
                  </div>
                  <div className="text-base font-extrabold text-white font-mono-num">
                    {currentSlot.tempC}°C
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">{currentSlot.conditionText}</div>
                </div>
                <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
                  <div className="text-slate-400 flex items-center gap-1">
                    <Droplets className="w-3.5 h-3.5 text-sky-400" /> Madulas Risk
                  </div>
                  <div
                    className={`text-base font-extrabold ${
                      currentSlot.slipperyLevel === 'High'
                        ? 'text-red-400'
                        : currentSlot.slipperyLevel === 'Moderate'
                          ? 'text-amber-400'
                          : 'text-emerald-400'
                    }`}
                  >
                    {currentSlot.slipperyLevel}
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
                  <div className="text-slate-400 flex items-center gap-1">
                    <Waves className="w-3.5 h-3.5 text-blue-400" /> Baha Risk
                  </div>
                  <div
                    className={`text-base font-extrabold ${
                      currentSlot.floodLevel === 'High'
                        ? 'text-red-400'
                        : currentSlot.floodLevel === 'Moderate'
                          ? 'text-amber-400'
                          : 'text-emerald-400'
                    }`}
                  >
                    {currentSlot.floodLevel}
                  </div>
                </div>
              </div>
            )}

            {currentSlot && (
              <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-around font-mono-num text-slate-300">
                <span className="flex items-center gap-1">
                  <CloudRain className="w-4 h-4 text-sky-400" /> {currentSlot.rainProbPct}% ({currentSlot.rainMm}mm)
                </span>
                <span className="flex items-center gap-1">
                  <Wind className="w-4 h-4 text-slate-400" /> {currentSlot.windKph} km/h
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Native Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile app navigation"
        className="grid grid-cols-4 border-t border-slate-800 bg-slate-950/95 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shrink-0"
      >
        {(
          [
            ['map', 'Map', MapIcon],
            ['hazards', `Hazards`, ShieldAlert],
            ['route', 'Route', Navigation],
            ['bantay', 'Bantay', CloudRain],
          ] as const
        ).map(([id, label, Icon]) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold cursor-pointer transition ${
                active ? 'text-sky-400 bg-sky-500/10' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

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
