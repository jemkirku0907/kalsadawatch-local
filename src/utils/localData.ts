import type { LatLng, LocalHazard, RouteInfo, WeatherSlot } from '../types';

const STORAGE_KEY = 'kalsadawatch_local_hazards_v1';

export const DEFAULT_CENTER: LatLng = { lat: 14.5995, lng: 120.9842 }; // Metro Manila

export const SEED_HAZARDS: LocalHazard[] = [
  {
    id: 'seed-espana',
    type: 'flood',
    severity: 'severe',
    roadName: 'España Blvd near Lacson Ave',
    description: 'Low-lying corridor — water pools fast during heavy downpours. Watch for hidden potholes on outer lane.',
    lat: 14.6114,
    lng: 120.9905,
    confirmations: 14,
    confirmedByMe: false,
    reportedBy: 'Bantay Seed',
    createdAt: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
  },
  {
    id: 'seed-c5-lubak',
    type: 'lubak',
    severity: 'severe',
    roadName: 'C-5 Southbound near Bagong Ilog',
    description: 'Deep lubak along the truck lane. Motorcycles keep left and avoid sudden swerving.',
    lat: 14.5658,
    lng: 121.0695,
    confirmations: 19,
    confirmedByMe: false,
    reportedBy: 'Bantay Seed',
    createdAt: new Date(Date.now() - 1000 * 60 * 50).toISOString(),
  },
  {
    id: 'seed-edsa-guadalupe',
    type: 'slippery',
    severity: 'moderate',
    roadName: 'EDSA Guadalupe Bridge',
    description: 'Steel expansion joints get very slippery (madulas) when damp or drizzling.',
    lat: 14.5675,
    lng: 121.0456,
    confirmations: 11,
    confirmedByMe: false,
    reportedBy: 'Bantay Seed',
    createdAt: new Date(Date.now() - 1000 * 60 * 20).toISOString(),
  },
  {
    id: 'seed-ortigas-traffic',
    type: 'traffic',
    severity: 'severe',
    roadName: 'Ortigas Ave approaching EDSA',
    description: 'Heavy stop-and-go bottleneck during rush hour. Consider alternate inner roads.',
    lat: 14.5896,
    lng: 121.0572,
    confirmations: 23,
    confirmedByMe: false,
    reportedBy: 'Bantay Seed',
    createdAt: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
  },
  {
    id: 'seed-commonwealth-lubak',
    type: 'lubak',
    severity: 'moderate',
    roadName: 'Commonwealth Ave near Tandang Sora',
    description: 'Uneven asphalt patches near U-turn slot. Slow down at night.',
    lat: 14.6712,
    lng: 121.0734,
    confirmations: 8,
    confirmedByMe: false,
    reportedBy: 'Bantay Seed',
    createdAt: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
  },
];

export function loadLocalHazards(): LocalHazard[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_HAZARDS));
      return SEED_HAZARDS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : SEED_HAZARDS;
  } catch {
    return SEED_HAZARDS;
  }
}

export function saveLocalHazards(hazards: LocalHazard[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(hazards));
  } catch {
    // Ignore storage quota errors
  }
}

function wmoToText(code: number): string {
  if (code === 0) return 'Clear Sky';
  if (code <= 3) return 'Partly Cloudy';
  if (code <= 48) return 'Fog / Low Visibility';
  if (code <= 57) return 'Light Drizzle';
  if (code <= 65) return 'Rain Showers';
  if (code <= 82) return 'Heavy Rain';
  if (code >= 95) return 'Thunderstorm';
  return 'Cloudy';
}

function buildSlot(
  label: string,
  hourOffset: number,
  tempC: number,
  rainProbPct: number,
  rainMm: number,
  windKph: number,
  wmoCode: number,
): WeatherSlot {
  const conditionText = wmoToText(wmoCode);
  const isStorm = wmoCode >= 95;
  const isRainy = wmoCode >= 51;

  let slipperyLevel: 'Low' | 'Moderate' | 'High' = 'Low';
  if (rainMm >= 6 || isStorm || (isRainy && rainProbPct >= 75)) slipperyLevel = 'High';
  else if (rainMm >= 0.8 || rainProbPct >= 40 || isRainy) slipperyLevel = 'Moderate';

  let floodLevel: 'Low' | 'Moderate' | 'High' = 'Low';
  if (rainMm >= 12 || (isStorm && rainMm >= 6)) floodLevel = 'High';
  else if (rainMm >= 4 || (rainProbPct >= 70 && isRainy)) floodLevel = 'Moderate';

  let penalty = 0;
  if (slipperyLevel === 'High') penalty += 32;
  else if (slipperyLevel === 'Moderate') penalty += 16;
  if (floodLevel === 'High') penalty += 30;
  else if (floodLevel === 'Moderate') penalty += 14;
  if (windKph >= 35) penalty += 14;
  else if (windKph >= 22) penalty += 6;

  const safetyScore = Math.max(15, 100 - penalty);

  let advisory = 'Dry pavement expected. Normal braking distance; still watch for reported lubak.';
  let mascotQuote = 'Smooth ride ahead! Still keep an eye out for lubak pins along your route.';

  if (floodLevel === 'High') {
    advisory = 'Heavy rain & flood risk (baha). Avoid low-lying roads; puddles hide deep potholes (lubak).';
    mascotQuote = 'Ingat! High baha risk — avoid low-lying streets and watch out for hidden lubak!';
  } else if (slipperyLevel === 'High') {
    advisory = 'Very slippery roads (madulas). Double your braking distance, especially on motorcycles.';
    mascotQuote = 'Madulas ang kalsada! Slow down on painted lanes and steel bridge joints.';
  } else if (slipperyLevel === 'Moderate') {
    advisory = 'Light rain or damp roads expected. Road oil lifts in the first 15 minutes of rain.';
    mascotQuote = 'Heads up — light rain may make roads slick. Bring your kapote just in case!';
  }

  return {
    label,
    hourOffset,
    conditionText,
    tempC: Math.round(tempC),
    rainProbPct: Math.round(rainProbPct),
    rainMm: Number(rainMm.toFixed(1)),
    windKph: Math.round(windKph),
    slipperyLevel,
    floodLevel,
    safetyScore,
    advisory,
    mascotQuote,
  };
}

export async function fetchOpenMeteoForecast(loc: LatLng): Promise<WeatherSlot[]> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${loc.lat.toFixed(4)}&longitude=${loc.lng.toFixed(4)}` +
    `&current=temperature_2m,precipitation,weather_code,wind_speed_10m` +
    `&hourly=temperature_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m` +
    `&forecast_days=2&timezone=auto`;

  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`Weather request failed (${resp.status})`);
  const data = await resp.json();

  const slots: WeatherSlot[] = [];
  const curr = data.current;
  if (curr) {
    slots.push(
      buildSlot(
        'Now',
        0,
        Number(curr.temperature_2m ?? 28),
        Number(data.hourly?.precipitation_probability?.[0] ?? 15),
        Number(curr.precipitation ?? 0),
        Number(curr.wind_speed_10m ?? 10),
        Number(curr.weather_code ?? 1),
      ),
    );
  }

  const times: string[] = data.hourly?.time ?? [];
  const nowMs = Date.now();
  let startIdx = times.findIndex((t) => new Date(t).getTime() >= nowMs);
  if (startIdx < 0) startIdx = 0;

  const offsets = [
    { label: '+1h', h: 1 },
    { label: '+3h', h: 3 },
    { label: '+6h', h: 6 },
    { label: '+12h', h: 12 },
  ];

  for (const o of offsets) {
    const i = Math.min(startIdx + o.h, Math.max(0, times.length - 1));
    if (times[i]) {
      slots.push(
        buildSlot(
          o.label,
          o.h,
          Number(data.hourly.temperature_2m?.[i] ?? 27),
          Number(data.hourly.precipitation_probability?.[i] ?? 20),
          Number(data.hourly.precipitation?.[i] ?? 0),
          Number(data.hourly.wind_speed_10m?.[i] ?? 12),
          Number(data.hourly.weather_code?.[i] ?? 1),
        ),
      );
    }
  }

  return slots;
}

export async function searchPlaceNominatim(query: string): Promise<{ name: string; pos: LatLng }[]> {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&countrycodes=ph&q=${encodeURIComponent(query)}`;
  const resp = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!resp.ok) return [];
  const rows = await resp.json();
  return (Array.isArray(rows) ? rows : []).map((r: { display_name?: string; lat?: string; lon?: string }) => ({
    name: String(r.display_name ?? query).split(',').slice(0, 2).join(',').trim(),
    pos: { lat: Number(r.lat), lng: Number(r.lon) },
  }));
}

export async function reverseGeocodeNominatim(pos: LatLng): Promise<string> {
  const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${pos.lat}&lon=${pos.lng}`;
  const resp = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!resp.ok) return 'Pinned Road';
  const data = await resp.json();
  const road = data?.address?.road || data?.address?.suburb || data?.display_name?.split(',')[0];
  const city = data?.address?.city || data?.address?.town || data?.address?.municipality;
  return road && city ? `${road}, ${city}` : road || 'Pinned Road';
}

export function haversineMeters(a: LatLng, b: LatLng): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export async function fetchLocalRoute(
  originText: string,
  destText: string,
  travelMode: 'car' | 'motorcycle',
  hazards: LocalHazard[],
): Promise<RouteInfo> {
  const [origRes, destRes] = await Promise.all([
    searchPlaceNominatim(originText),
    searchPlaceNominatim(destText),
  ]);
  const orig = origRes[0]?.pos;
  const dest = destRes[0]?.pos;
  if (!orig || !dest) {
    throw new Error('Could not find one of those locations in the Philippines. Try adding a city name.');
  }

  const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${orig.lng},${orig.lat};${dest.lng},${dest.lat}?overview=full&geometries=geojson`;
  const resp = await fetch(osrmUrl);
  if (!resp.ok) throw new Error('Route calculation service unavailable.');
  const data = await resp.json();
  const route = data?.routes?.[0];
  if (!route?.geometry?.coordinates) throw new Error('No drivable route found.');

  const coords: [number, number][] = route.geometry.coordinates.map(([lng, lat]: [number, number]) => [lat, lng]);
  const distanceKm = Number((route.distance / 1000).toFixed(1));
  const rawMin = Math.max(2, Math.round(route.duration / 60));
  const durationMin = travelMode === 'motorcycle' ? Math.max(2, Math.round(rawMin * 0.82)) : rawMin;

  // Count hazards within 350m of route points
  const sampleStep = Math.max(1, Math.floor(coords.length / 40));
  const nearbyHazards = hazards.filter((h) => {
    for (let i = 0; i < coords.length; i += sampleStep) {
      if (haversineMeters({ lat: coords[i][0], lng: coords[i][1] }, { lat: h.lat, lng: h.lng }) <= 350) {
        return true;
      }
    }
    return false;
  }).length;

  return { distanceKm, durationMin, coordinates: coords, nearbyHazards, travelMode };
}
