import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CloudRain,
  Compass,
  Layers,
  Map as MapIcon,
  Maximize2,
  Moon,
  Navigation,
  Plus,
  Search,
  ShieldAlert,
  Sun,
  ThumbsUp,
  Trash2,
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

type MobileTab = 'map' | 'hazards' | 'route' | 'forecast';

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
  const [is3D, setIs3D] = useState(true);

  const [weatherSlots, setWeatherSlots] = useState<WeatherSlot[]>([]);
  const [weatherIdx, setWeatherIdx] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<{ name: string; pos: LatLng }[]>([]);
  const [searching, setSearching] = useState(false);

  const [routeOrigin, setRouteOrigin] = useState('Quezon Memorial Circle, Quezon City');
  const [routeDest, setRouteDest] = useState('Makati CBD');
  const [travelMode, setTravelMode] = useState<'car' | 'motorcycle'>('motorcycle');
  const [routeInfo, setRouteInfo] = useState<RouteInfo | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);

  const [pickMode, setPickMode] = useState(false);
  const [pickedPos, setPickedPos] = useState<LatLng | null>(null);
  const [pickedRoad, setPickedRoad] = useState('Pinned Road');
  const [reportOpen, setReportOpen] = useState(false);

  useEffect(() => {
    saveLocalHazards(hazards);
  }, [hazards]);

  useEffect(() => {
    let active = true;
    fetchOpenMeteoForecast(center)
      .then((slots) => {
        if (!active) return;
        setWeatherSlots(slots);
        setWeatherIdx(0);
        setNotice(null);
      })
      .catch(() => {
        if (active) setNotice('Weather temporarily unavailable.');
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
        setNotice('No matching location found.');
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
      setNotice('Location services unavailable.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCenter({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setAreaLabel('Current Location');
        setActiveTab('map');
      },
      () => setNotice('Could not read GPS location.'),
    );
  };

  return (
    <div
      className={`flex flex-col bg-[#F2F2F7] text-[#1D1D1F] overflow-hidden ${
        embeddedPhone
          ? 'h-[690px] rounded-[42px]'
          : 'h-[100dvh] w-full max-w-[430px] mx-auto sm:shadow-2xl sm:border-x sm:border-black/[0.08]'
      }`}
    >
      {/* iOS Status Bar (when in phone showcase) */}
      {embeddedPhone && (
        <div className="px-6 pt-3 pb-1 bg-white/90 backdrop-blur-xl flex items-center justify-between text-[11px] font-semibold text-[#1D1D1F] shrink-0">
          <span className="tabular-num">9:41</span>
          <div className="w-24 h-5 rounded-full bg-[#1D1D1F]" />
          <div className="flex items-center gap-1.5 text-[10px]">
            <span>5G</span>
            <div className="w-5 h-2.5 rounded-[3px] border border-black/35 p-[1px]">
              <div className="w-full h-full bg-[#1D1D1F] rounded-[1px]" />
            </div>
          </div>
        </div>
      )}

      {/* Optional Top Navigation Bar for non-map tabs or fullscreen back */}
      {(onBackToLanding || activeTab !== 'map') && (
        <header className="px-4 py-2.5 bg-white/85 backdrop-blur-xl border-b border-black/[0.06] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1 min-w-0">
            {onBackToLanding && (
              <button
                type="button"
                onClick={onBackToLanding}
                className="flex items-center gap-0.5 text-[15px] font-medium text-[#007AFF] cursor-pointer pr-2"
              >
                <ChevronLeft className="w-5 h-5 -ml-1" />
                Back
              </button>
            )}
            <span className="text-[15px] font-semibold tracking-tight text-[#1D1D1F] truncate">
              {activeTab === 'map'
                ? areaLabel
                : activeTab === 'hazards'
                  ? 'Road Hazards'
                  : activeTab === 'route'
                    ? 'Route Check'
                    : 'Weather & Safety'}
            </span>
          </div>
          {embeddedPhone && onExpandFullscreen && (
            <button
              type="button"
              onClick={onExpandFullscreen}
              aria-label="Open fullscreen"
              className="p-1.5 rounded-full bg-black/[0.05] text-[#1D1D1F] hover:bg-black/[0.1] cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}
        </header>
      )}

      {notice && (
        <div
          role="alert"
          className="px-4 py-2 bg-[#FFF8EB] border-b border-[#FF9500]/25 text-[#9A5B00] text-xs flex items-center justify-between gap-2 shrink-0"
        >
          <span className="truncate">{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="cursor-pointer shrink-0">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 relative overflow-hidden flex flex-col">
        {/* TAB 1: APPLE MAPS STYLE FULL-BLEED MAP */}
        {activeTab === 'map' && (
          <div className="relative flex-1 flex flex-col">
            {/* Floating Frosted Search & Filter Pills */}
            <div className="absolute top-3 left-3 right-3 z-[500] space-y-2 pointer-events-none">
              <form
                onSubmit={handleSearch}
                className="relative flex items-center gap-2 bg-white/88 backdrop-blur-xl border border-black/[0.08] rounded-full px-3.5 py-2 shadow-[0_4px_20px_rgba(0,0,0,0.08)] pointer-events-auto"
              >
                <Search className="w-4 h-4 text-[#8E8E93] shrink-0" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search roads or cities"
                  className="flex-1 min-w-0 bg-transparent text-[14px] text-[#1D1D1F] placeholder:text-[#8E8E93] focus:outline-none"
                />
                {searching ? (
                  <span className="text-[11px] text-[#8E8E93]">...</span>
                ) : embeddedPhone && onExpandFullscreen ? (
                  <button
                    type="button"
                    onClick={onExpandFullscreen}
                    aria-label="Open fullscreen app"
                    className="w-7 h-7 rounded-full bg-black/[0.06] flex items-center justify-center text-[#1D1D1F] cursor-pointer shrink-0"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                ) : null}

                {searchResults.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-2 rounded-2xl bg-white/95 backdrop-blur-xl border border-black/[0.08] shadow-xl p-1.5 divide-y divide-black/[0.05]">
                    {searchResults.map((r, i) => (
                      <button
                        key={`${r.name}-${i}`}
                        type="button"
                        onClick={() => {
                          setCenter(r.pos);
                          setAreaLabel(r.name);
                          setSearchResults([]);
                        }}
                        className="w-full text-left px-3 py-2.5 text-[13px] text-[#1D1D1F] hover:bg-black/[0.04] rounded-xl cursor-pointer"
                      >
                        {r.name}
                      </button>
                    ))}
                  </div>
                )}
              </form>

              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pointer-events-auto pb-0.5">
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
                    className={`px-3 py-1.5 rounded-full text-[12px] font-medium shadow-sm transition cursor-pointer shrink-0 ${
                      filterType === k
                        ? 'bg-[#1D1D1F] text-white'
                        : 'bg-white/88 backdrop-blur-md text-[#1D1D1F] border border-black/[0.06]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Apple Maps Floating Right-Side Controls */}
            <div className="absolute right-3 top-28 z-[500] flex flex-col bg-white/88 backdrop-blur-xl border border-black/[0.08] rounded-2xl shadow-[0_4px_18px_rgba(0,0,0,0.09)] divide-y divide-black/[0.06] overflow-hidden">
              <button
                type="button"
                onClick={handleLocateMe}
                aria-label="Center on my location"
                className="w-10 h-10 flex items-center justify-center text-[#007AFF] hover:bg-black/[0.04] cursor-pointer"
              >
                <Compass className="w-[18px] h-[18px]" />
              </button>
              <button
                type="button"
                onClick={() => setShowTraffic((v) => !v)}
                aria-label="Toggle traffic overlay"
                className={`w-10 h-10 flex items-center justify-center hover:bg-black/[0.04] cursor-pointer ${
                  showTraffic ? 'text-[#34C759]' : 'text-[#8E8E93]'
                }`}
              >
                <Layers className="w-[18px] h-[18px]" />
              </button>
              <button
                type="button"
                onClick={() => setDarkMap((v) => !v)}
                aria-label="Toggle map appearance"
                className="w-10 h-10 flex items-center justify-center text-[#1D1D1F] hover:bg-black/[0.04] cursor-pointer"
              >
                {darkMap ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
              </button>
              <button
                type="button"
                onClick={() => setIs3D((v) => !v)}
                aria-label="Toggle 3D buildings and tilt"
                className={`w-10 h-10 flex items-center justify-center text-[11px] font-bold hover:bg-black/[0.04] cursor-pointer ${
                  is3D ? 'text-[#007AFF]' : 'text-[#8E8E93]'
                }`}
              >
                {is3D ? '3D' : '2D'}
              </button>
            </div>

            {/* Full-bleed Map */}
            <div className="flex-1 w-full h-full">
              <LeafletRoadMap
                center={center}
                hazards={filteredHazards}
                selectedId={selectedHazard?.id ?? null}
                pickMode={pickMode}
                showTraffic={showTraffic}
                darkMap={darkMap}
                is3D={is3D}
                rainMm={currentSlot?.rainMm ?? 0}
                route={routeInfo}
                onSelectHazard={(h) => setSelectedHazard(h)}
                onMapClick={handleMapClick}
              />
            </div>

            {/* Bottom Floating Weather Pill + Pin Button (when no card open) */}
            {!selectedHazard && !routeInfo && (
              <div className="absolute bottom-3 left-3 right-3 z-[500] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('forecast')}
                  className="flex items-center gap-2.5 pl-1.5 pr-3.5 py-1.5 rounded-full bg-white/90 backdrop-blur-xl border border-black/[0.08] shadow-[0_6px_24px_rgba(0,0,0,0.1)] cursor-pointer min-w-0"
                >
                  <img
                    src="./mascot.jpg"
                    alt="Bantay"
                    className="w-8 h-8 rounded-full object-cover shrink-0"
                  />
                  <div className="text-left min-w-0">
                    <div className="text-[12px] font-semibold text-[#1D1D1F] truncate tabular-num">
                      {currentSlot ? `${currentSlot.tempC}° · Safety ${currentSlot.safetyScore}` : areaLabel}
                    </div>
                    <div className="text-[10px] text-[#6E6E73] truncate">
                      {currentSlot ? `Madulas: ${currentSlot.slipperyLevel}` : 'View forecast'}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setPickMode((v) => !v)}
                  className={`px-4 py-2.5 rounded-full text-[13px] font-semibold shadow-[0_6px_20px_rgba(0,122,255,0.3)] flex items-center gap-1.5 cursor-pointer shrink-0 transition ${
                    pickMode ? 'bg-[#1D1D1F] text-white' : 'bg-[#007AFF] text-white'
                  }`}
                >
                  <Plus className="w-4 h-4" />
                  {pickMode ? 'Tap Map' : 'Report'}
                </button>
              </div>
            )}

            {/* Selected Hazard iOS Floating Sheet */}
            {selectedHazard && (
              <div className="absolute bottom-3 left-3 right-3 z-[500] rounded-[24px] bg-white/95 backdrop-blur-2xl border border-black/[0.08] p-4 shadow-[0_12px_36px_rgba(0,0,0,0.14)] space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: HAZARD_META[selectedHazard.type].bg }}
                      />
                      <span className="text-[12px] font-semibold text-[#6E6E73]">
                        {HAZARD_META[selectedHazard.type].label} ·{' '}
                        {selectedHazard.severity === 'severe' ? 'Severe' : 'Moderate'}
                      </span>
                    </div>
                    <h3 className="text-[16px] font-semibold text-[#1D1D1F] tracking-tight truncate mt-0.5">
                      {selectedHazard.roadName}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedHazard(null)}
                    aria-label="Close card"
                    className="w-7 h-7 rounded-full bg-black/[0.06] flex items-center justify-center text-[#6E6E73] cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                {selectedHazard.description && (
                  <p className="text-[13px] text-[#6E6E73] leading-snug line-clamp-2">
                    {selectedHazard.description}
                  </p>
                )}
                <div className="flex items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => handleConfirm(selectedHazard.id)}
                    className={`flex-1 py-2.5 rounded-xl text-[13px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                      selectedHazard.confirmedByMe
                        ? 'bg-[#007AFF] text-white'
                        : 'bg-[#F2F2F7] text-[#1D1D1F]'
                    }`}
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                    {selectedHazard.confirmedByMe ? 'Confirmed' : 'Confirm'} ({selectedHazard.confirmations})
                  </button>
                  <button
                    type="button"
                    onClick={() => handleResolve(selectedHazard.id)}
                    aria-label="Remove hazard"
                    className="w-10 h-10 rounded-xl bg-[#F2F2F7] text-[#FF3B30] flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Route Summary iOS Floating Card */}
            {!selectedHazard && routeInfo && (
              <div className="absolute bottom-3 left-3 right-3 z-[500] rounded-[24px] bg-white/95 backdrop-blur-2xl border border-black/[0.08] p-4 shadow-[0_12px_36px_rgba(0,0,0,0.14)] flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-[20px] font-bold text-[#1D1D1F] tabular-num">
                      {routeInfo.durationMin} min
                    </span>
                    <span className="text-[13px] text-[#6E6E73] tabular-num">{routeInfo.distanceKm} km</span>
                  </div>
                  <div className="text-[12px] text-[#6E6E73]">
                    {routeInfo.nearbyHazards} hazard(s) along {routeInfo.travelMode} route
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setRouteInfo(null)}
                  className="px-3.5 py-2 rounded-full bg-[#F2F2F7] text-[13px] font-semibold text-[#1D1D1F] cursor-pointer"
                >
                  End
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: iOS GROUPED HAZARDS LIST */}
        {activeTab === 'hazards' && (
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            <div className="flex items-center justify-between px-1">
              <span className="text-[13px] text-[#6E6E73]">
                {nearbyCount} nearby · {filteredHazards.length} active
              </span>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('map');
                  setPickMode(true);
                }}
                className="text-[14px] font-semibold text-[#007AFF] cursor-pointer"
              >
                + New Pin
              </button>
            </div>

            <div className="rounded-2xl bg-white border border-black/[0.06] overflow-hidden divide-y divide-black/[0.06]">
              {filteredHazards.length === 0 ? (
                <div className="p-8 text-center text-[13px] text-[#86868B]">
                  No reported hazards in this category.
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
                        setActiveTab('map');
                      }}
                      className="w-full text-left px-4 py-3.5 hover:bg-black/[0.02] flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="w-8 h-8 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0"
                          style={{ backgroundColor: meta.bg }}
                        >
                          {meta.glyph}
                        </span>
                        <div className="min-w-0">
                          <div className="text-[14px] font-semibold text-[#1D1D1F] truncate">{h.roadName}</div>
                          <div className="text-[12px] text-[#6E6E73] truncate">
                            {meta.shortLabel} · {h.severity === 'severe' ? 'Severe' : 'Moderate'} ·{' '}
                            {h.confirmations} confirms
                          </div>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#C7C7CC] shrink-0" />
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* TAB 3: iOS ROUTE CHECK */}
        {activeTab === 'route' && (
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            <div className="grid grid-cols-2 p-1 rounded-xl bg-black/[0.06]">
              <button
                type="button"
                onClick={() => setTravelMode('motorcycle')}
                className={`py-2 rounded-lg text-[13px] font-semibold transition cursor-pointer ${
                  travelMode === 'motorcycle' ? 'bg-white text-[#1D1D1F] shadow-xs' : 'text-[#6E6E73]'
                }`}
              >
                Motorcycle
              </button>
              <button
                type="button"
                onClick={() => setTravelMode('car')}
                className={`py-2 rounded-lg text-[13px] font-semibold transition cursor-pointer ${
                  travelMode === 'car' ? 'bg-white text-[#1D1D1F] shadow-xs' : 'text-[#6E6E73]'
                }`}
              >
                Car
              </button>
            </div>

            <form onSubmit={handleCheckRoute} className="space-y-4">
              <div className="rounded-2xl bg-white border border-black/[0.06] overflow-hidden divide-y divide-black/[0.06]">
                <div className="px-4 py-3">
                  <label className="block text-[11px] font-medium text-[#86868B] mb-0.5">Start</label>
                  <input
                    type="text"
                    value={routeOrigin}
                    onChange={(e) => setRouteOrigin(e.target.value)}
                    className="w-full text-[15px] text-[#1D1D1F] bg-transparent focus:outline-none"
                  />
                </div>
                <div className="px-4 py-3">
                  <label className="block text-[11px] font-medium text-[#86868B] mb-0.5">Destination</label>
                  <input
                    type="text"
                    value={routeDest}
                    onChange={(e) => setRouteDest(e.target.value)}
                    className="w-full text-[15px] text-[#1D1D1F] bg-transparent focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={routeLoading}
                className="w-full min-h-[48px] rounded-2xl bg-[#007AFF] hover:bg-[#0066D6] text-white text-[15px] font-semibold cursor-pointer transition"
              >
                {routeLoading ? 'Calculating...' : 'Get Route & Hazards'}
              </button>
            </form>
          </div>
        )}

        {/* TAB 4: APPLE WEATHER STYLE FORECAST + BANTAY */}
        {activeTab === 'forecast' && (
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* Hero Temperature & Safety Header */}
            <div className="rounded-3xl bg-white border border-black/[0.06] p-5 text-center space-y-1">
              <div className="text-[14px] font-semibold text-[#6E6E73]">{areaLabel}</div>
              <div className="text-[48px] font-light tracking-tight text-[#1D1D1F] leading-none tabular-num py-1">
                {currentSlot ? `${currentSlot.tempC}°` : '--°'}
              </div>
              <div className="text-[14px] font-medium text-[#1D1D1F]">
                {currentSlot?.conditionText ?? 'Loading forecast'}
              </div>
              {currentSlot && (
                <div className="text-[12px] text-[#6E6E73] tabular-num">
                  Rain {currentSlot.rainProbPct}% · {currentSlot.rainMm} mm · Wind {currentSlot.windKph} km/h
                </div>
              )}
            </div>

            {/* Hourly Scrubber */}
            <div className="grid grid-cols-5 p-1 rounded-xl bg-black/[0.06]">
              {weatherSlots.map((slot, idx) => (
                <button
                  key={slot.label}
                  type="button"
                  onClick={() => setWeatherIdx(idx)}
                  className={`py-2 rounded-lg text-[12px] font-semibold transition cursor-pointer ${
                    idx === weatherIdx ? 'bg-white text-[#1D1D1F] shadow-xs' : 'text-[#6E6E73]'
                  }`}
                >
                  {slot.label}
                </button>
              ))}
            </div>

            {/* Road Risk Grouped Rows */}
            {currentSlot && (
              <div className="rounded-2xl bg-white border border-black/[0.06] overflow-hidden divide-y divide-black/[0.06] text-[14px]">
                <div className="px-4 py-3 flex items-center justify-between">
                  <span className="text-[#6E6E73]">Road Safety Score</span>
                  <span
                    className={`font-semibold tabular-num ${
                      currentSlot.safetyScore >= 75
                        ? 'text-[#34C759]'
                        : currentSlot.safetyScore >= 50
                          ? 'text-[#FF9500]'
                          : 'text-[#FF3B30]'
                    }`}
                  >
                    {currentSlot.safetyScore} / 100
                  </span>
                </div>
                <div className="px-4 py-3 flex items-center justify-between">
                  <span className="text-[#6E6E73]">Slippery (Madulas)</span>
                  <span className="font-semibold text-[#1D1D1F]">{currentSlot.slipperyLevel}</span>
                </div>
                <div className="px-4 py-3 flex items-center justify-between">
                  <span className="text-[#6E6E73]">Flood Risk (Baha)</span>
                  <span className="font-semibold text-[#1D1D1F]">{currentSlot.floodLevel}</span>
                </div>
              </div>
            )}

            {/* Bantay Companion Note */}
            <div className="rounded-2xl bg-white border border-black/[0.06] p-4 flex items-center gap-3.5">
              <img
                src="./mascot.jpg"
                alt="Bantay companion"
                className="w-12 h-12 rounded-full object-cover shrink-0"
              />
              <div className="space-y-0.5">
                <div className="text-[12px] font-semibold text-[#1D1D1F]">Bantay Advisory</div>
                <p className="text-[13px] text-[#6E6E73] leading-snug">
                  {currentSlot?.advisory ?? 'Dry roads expected. Watch for reported potholes.'}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Authentic iOS Translucent Bottom Tab Bar */}
      <nav
        aria-label="App navigation"
        className="grid grid-cols-4 border-t border-black/[0.08] bg-white/88 backdrop-blur-2xl px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shrink-0"
      >
        {(
          [
            ['map', 'Map', MapIcon],
            ['hazards', 'Hazards', ShieldAlert],
            ['route', 'Route', Navigation],
            ['forecast', 'Forecast', CloudRain],
          ] as const
        ).map(([id, label, Icon]) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`min-h-[46px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer transition ${
                active ? 'text-[#007AFF]' : 'text-[#8E8E93]'
              }`}
            >
              <Icon className="w-[21px] h-[21px]" strokeWidth={active ? 2.2 : 1.75} />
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
