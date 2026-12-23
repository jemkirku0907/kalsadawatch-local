import React, { useEffect, useRef } from 'react';
import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import type { HazardType, LatLng, LocalHazard, RouteInfo } from '../types';

maplibregl.setWorkerUrl(maplibreWorkerUrl);

export const HAZARD_META: Record<
  HazardType,
  { label: string; shortLabel: string; bg: string; glyph: string }
> = {
  lubak: { label: 'Pothole (Lubak)', shortLabel: 'Lubak', bg: '#FF9500', glyph: 'L' },
  slippery: { label: 'Slippery (Madulas)', shortLabel: 'Madulas', bg: '#007AFF', glyph: 'S' },
  traffic: { label: 'Heavy Traffic', shortLabel: 'Traffic', bg: '#FF3B30', glyph: 'T' },
  flood: { label: 'Flood (Baha)', shortLabel: 'Baha', bg: '#5856D6', glyph: 'B' },
};

const LIGHT_STYLE = 'https://tiles.openfreemap.org/styles/liberty';
const DARK_STYLE = 'https://tiles.openfreemap.org/styles/dark';

// GeoJSON uses [lng, lat]
const TRAFFIC_CORRIDORS: { name: string; baseLevel: 'smooth' | 'moderate' | 'heavy'; coords: [number, number][] }[] = [
  {
    name: 'EDSA (Quezon Ave to Makati)',
    baseLevel: 'heavy',
    coords: [
      [121.0384, 14.6421],
      [121.0528, 14.6215],
      [121.0566, 14.5882],
      [121.0456, 14.5675],
      [121.0281, 14.5504],
    ],
  },
  {
    name: 'C-5 Corridor (Katipunan to BGC)',
    baseLevel: 'moderate',
    coords: [
      [121.0744, 14.6358],
      [121.0785, 14.6022],
      [121.0695, 14.5658],
      [121.0571, 14.5442],
    ],
  },
  {
    name: 'España Blvd',
    baseLevel: 'moderate',
    coords: [
      [120.9866, 14.6041],
      [120.9905, 14.6114],
      [121.0005, 14.6184],
    ],
  },
  {
    name: 'Ortigas Ave',
    baseLevel: 'heavy',
    coords: [
      [121.0327, 14.6016],
      [121.0572, 14.5896],
      [121.0802, 14.5879],
    ],
  },
  {
    name: 'Commonwealth Ave',
    baseLevel: 'smooth',
    coords: [
      [121.0498, 14.6512],
      [121.0734, 14.6712],
      [121.0858, 14.6962],
    ],
  },
  {
    name: 'Roxas Blvd',
    baseLevel: 'smooth',
    coords: [
      [120.9781, 14.5832],
      [120.9886, 14.5546],
      [120.9912, 14.5349],
    ],
  },
];

function buildTrafficGeoJSON(rainMm: number): GeoJSON.FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: TRAFFIC_CORRIDORS.map((c) => {
      let level = c.baseLevel;
      if (rainMm >= 8) level = 'heavy';
      else if (rainMm >= 2 && level === 'smooth') level = 'moderate';
      const color = level === 'heavy' ? '#FF3B30' : level === 'moderate' ? '#FF9500' : '#34C759';
      return {
        type: 'Feature',
        properties: { name: c.name, color },
        geometry: {
          type: 'LineString',
          coordinates: c.coords,
        },
      };
    }),
  };
}

function buildRouteGeoJSON(route: RouteInfo | null): GeoJSON.FeatureCollection {
  if (!route || route.coordinates.length < 2) {
    return { type: 'FeatureCollection', features: [] };
  }
  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'LineString',
          // route.coordinates is [lat, lng] -> GeoJSON needs [lng, lat]
          coordinates: route.coordinates.map(([lat, lng]) => [lng, lat]),
        },
      },
    ],
  };
}

interface LeafletRoadMapProps {
  center: LatLng;
  hazards: LocalHazard[];
  selectedId: string | null;
  pickMode: boolean;
  showTraffic: boolean;
  darkMap: boolean;
  is3D: boolean;
  rainMm: number;
  route: RouteInfo | null;
  onSelectHazard: (h: LocalHazard) => void;
  onMapClick: (pos: LatLng) => void;
}

export function LeafletRoadMap({
  center,
  hazards,
  selectedId,
  pickMode,
  showTraffic,
  darkMap,
  is3D,
  rainMm,
  route,
  onSelectHazard,
  onMapClick,
}: LeafletRoadMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const styleLoadedRef = useRef(false);
  const currentStyleRef = useRef(darkMap ? DARK_STYLE : LIGHT_STYLE);

  const onMapClickRef = useRef(onMapClick);
  onMapClickRef.current = onMapClick;
  const latestPropsRef = useRef({ showTraffic, rainMm, route });
  latestPropsRef.current = { showTraffic, rainMm, route };

  const syncVectorLayers = (map: maplibregl.Map) => {
    const { showTraffic: trafficOn, rainMm: rain, route: activeRoute } = latestPropsRef.current;

    // Traffic source + layer
    const trafficData = trafficOn ? buildTrafficGeoJSON(rain) : ({ type: 'FeatureCollection', features: [] } as GeoJSON.FeatureCollection);
    const existingTraffic = map.getSource('kw-traffic') as maplibregl.GeoJSONSource | undefined;
    if (existingTraffic) {
      existingTraffic.setData(trafficData);
    } else {
      map.addSource('kw-traffic', { type: 'geojson', data: trafficData });
      map.addLayer({
        id: 'kw-traffic-line',
        type: 'line',
        source: 'kw-traffic',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': ['get', 'color'],
          'line-width': 5,
          'line-opacity': 0.85,
        },
      });
    }

    // Route source + casing + main line
    const routeData = buildRouteGeoJSON(activeRoute);
    const existingRoute = map.getSource('kw-route') as maplibregl.GeoJSONSource | undefined;
    if (existingRoute) {
      existingRoute.setData(routeData);
    } else {
      map.addSource('kw-route', { type: 'geojson', data: routeData });
      map.addLayer({
        id: 'kw-route-casing',
        type: 'line',
        source: 'kw-route',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': '#ffffff',
          'line-width': 9,
          'line-opacity': 0.9,
        },
      });
      map.addLayer({
        id: 'kw-route-line',
        type: 'line',
        source: 'kw-route',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': '#007AFF',
          'line-width': 5.5,
          'line-opacity': 0.96,
        },
      });
    }
  };

  // Initialize MapLibre GL map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const initialStyle = darkMap ? DARK_STYLE : LIGHT_STYLE;
    currentStyleRef.current = initialStyle;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: initialStyle,
      center: [center.lng, center.lat],
      zoom: 12.6,
      pitch: is3D ? 45 : 0,
      bearing: 0,
      attributionControl: { compact: true },
    });

    map.on('style.load', () => {
      styleLoadedRef.current = true;
      syncVectorLayers(map);
    });

    map.on('click', (e: maplibregl.MapMouseEvent) => {
      onMapClickRef.current({ lat: e.lngLat.lat, lng: e.lngLat.lng });
    });

    mapRef.current = map;

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
      styleLoadedRef.current = false;
    };
  }, []);

  // Switch Day (Liberty 3D) / Night (Dark) vector style
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const nextStyle = darkMap ? DARK_STYLE : LIGHT_STYLE;
    if (currentStyleRef.current !== nextStyle) {
      currentStyleRef.current = nextStyle;
      styleLoadedRef.current = false;
      map.setStyle(nextStyle);
    }
  }, [darkMap]);

  // Smoothly toggle 3D tilt vs 2D top-down
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.easeTo({ pitch: is3D ? 45 : 0, duration: 450 });
  }, [is3D]);

  // Fly to center when updated
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.flyTo({
      center: [center.lng, center.lat],
      zoom: Math.max(map.getZoom(), 13.4),
      duration: 650,
    });
  }, [center.lat, center.lng]);

  // Sync traffic & route GeoJSON layers
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !styleLoadedRef.current) return;
    syncVectorLayers(map);

    if (route && route.coordinates.length > 1) {
      const bounds = new maplibregl.LngLatBounds();
      route.coordinates.forEach(([lat, lng]) => bounds.extend([lng, lat]));
      map.fitBounds(bounds, { padding: 54, duration: 700 });
    }
  }, [showTraffic, rainMm, route]);

  // Render crisp Apple-style hazard markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    hazards.forEach((h) => {
      const meta = HAZARD_META[h.type];
      const isSelected = h.id === selectedId;
      const size = isSelected ? 34 : 28;

      const el = document.createElement('button');
      el.type = 'button';
      el.title = `${meta.label} — ${h.roadName}`;
      el.setAttribute('aria-label', `${meta.label} at ${h.roadName}`);
      el.style.width = `${size}px`;
      el.style.height = `${size}px`;
      el.style.borderRadius = '9999px';
      el.style.background = meta.bg;
      el.style.color = '#ffffff';
      el.style.fontWeight = '700';
      el.style.fontSize = '12px';
      el.style.display = 'flex';
      el.style.alignItems = 'center';
      el.style.justifyContent = 'center';
      el.style.border = '2.5px solid #ffffff';
      el.style.boxShadow = isSelected
        ? '0 6px 18px rgba(0,0,0,0.32)'
        : '0 3px 10px rgba(0,0,0,0.22)';
      el.style.cursor = 'pointer';
      el.textContent = meta.glyph;

      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        onSelectHazard(h);
      });

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([h.lng, h.lat])
        .addTo(map);
      markersRef.current.push(marker);
    });
  }, [hazards, selectedId, onSelectHazard]);

  return (
    <div className="relative w-full h-full">
      {pickMode && (
        <div
          role="status"
          aria-live="polite"
          className="absolute top-28 left-1/2 -translate-x-1/2 z-[500] px-4 py-2 rounded-full bg-[#1D1D1F]/90 backdrop-blur-md text-white text-xs font-medium shadow-lg whitespace-nowrap"
        >
          Tap anywhere on the map to drop a pin
        </div>
      )}
      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
}
