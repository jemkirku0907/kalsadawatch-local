import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { HazardType, LatLng, LocalHazard, RouteInfo } from '../types';

export const HAZARD_META: Record<
  HazardType,
  { label: string; shortLabel: string; bg: string; glyph: string }
> = {
  lubak: { label: 'Pothole (Lubak)', shortLabel: 'Lubak', bg: '#ea580c', glyph: 'L' },
  slippery: { label: 'Slippery (Madulas)', shortLabel: 'Madulas', bg: '#0284c7', glyph: 'S' },
  traffic: { label: 'Heavy Traffic', shortLabel: 'Traffic', bg: '#dc2626', glyph: 'T' },
  flood: { label: 'Flood (Baha)', shortLabel: 'Baha', bg: '#1d4ed8', glyph: 'B' },
};

interface LeafletRoadMapProps {
  center: LatLng;
  hazards: LocalHazard[];
  selectedId: string | null;
  pickMode: boolean;
  route: RouteInfo | null;
  onSelectHazard: (h: LocalHazard) => void;
  onMapClick: (pos: LatLng) => void;
}

export function LeafletRoadMap({
  center,
  hazards,
  selectedId,
  pickMode,
  route,
  onSelectHazard,
  onMapClick,
}: LeafletRoadMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.Polyline | null>(null);
  const onMapClickRef = useRef(onMapClick);
  onMapClickRef.current = onMapClick;

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: [center.lat, center.lng],
      zoom: 12,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
      maxZoom: 19,
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      onMapClickRef.current({ lat: e.latlng.lat, lng: e.latlng.lng });
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Pan when center updates
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.flyTo([center.lat, center.lng], Math.max(map.getZoom(), 13), { duration: 0.6 });
  }, [center.lat, center.lng]);

  // Render hazard markers
  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    hazards.forEach((h) => {
      const meta = HAZARD_META[h.type];
      const isSelected = h.id === selectedId;
      const size = isSelected ? 34 : h.severity === 'severe' ? 30 : 26;

      const icon = L.divIcon({
        className: '',
        html: `<div style="
          width:${size}px;height:${size}px;border-radius:9999px;
          background:${meta.bg};color:#fff;font-weight:800;font-size:12px;
          display:flex;align-items:center;justify-content:center;
          border:${isSelected ? '3px solid #fff' : '2px solid rgba(255,255,255,0.85)'};
          box-shadow:0 4px 12px rgba(0,0,0,0.45);cursor:pointer;
        ">${meta.glyph}</div>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      });

      const marker = L.marker([h.lat, h.lng], { icon, title: `${meta.label} — ${h.roadName}` });
      marker.on('click', () => onSelectHazard(h));
      marker.addTo(layer);
    });
  }, [hazards, selectedId, onSelectHazard]);

  // Render OSRM route polyline
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (routeLayerRef.current) {
      routeLayerRef.current.remove();
      routeLayerRef.current = null;
    }
    if (route && route.coordinates.length > 1) {
      const poly = L.polyline(route.coordinates, {
        color: '#0ea5e9',
        weight: 6,
        opacity: 0.92,
      }).addTo(map);
      routeLayerRef.current = poly;
      map.fitBounds(poly.getBounds(), { padding: [45, 45] });
    }
  }, [route]);

  return (
    <div
      className={`relative w-full h-full min-h-[380px] rounded-2xl overflow-hidden border transition-shadow ${
        pickMode ? 'border-sky-400 ring-2 ring-sky-400/50' : 'border-slate-800'
      }`}
    >
      {pickMode && (
        <div
          role="status"
          aria-live="polite"
          className="absolute top-3 left-1/2 -translate-x-1/2 z-[500] px-4 py-1.5 rounded-full bg-slate-950/95 border border-sky-400 text-sky-200 text-xs font-bold shadow-xl whitespace-nowrap"
        >
          Tap anywhere on the map to pin a road hazard
        </div>
      )}
      <div ref={containerRef} className="w-full h-full min-h-[380px]" />
    </div>
  );
}
