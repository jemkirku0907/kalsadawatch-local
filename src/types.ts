export type HazardType = 'lubak' | 'slippery' | 'traffic' | 'flood';
export type HazardSeverity = 'moderate' | 'severe';

export interface LatLng {
  lat: number;
  lng: number;
}

export interface LocalHazard {
  id: string;
  type: HazardType;
  severity: HazardSeverity;
  roadName: string;
  description: string;
  lat: number;
  lng: number;
  confirmations: number;
  confirmedByMe: boolean;
  reportedBy: string;
  createdAt: string;
}

export interface WeatherSlot {
  label: string;
  hourOffset: number;
  conditionText: string;
  tempC: number;
  rainProbPct: number;
  rainMm: number;
  windKph: number;
  slipperyLevel: 'Low' | 'Moderate' | 'High';
  floodLevel: 'Low' | 'Moderate' | 'High';
  safetyScore: number;
  advisory: string;
  mascotQuote: string;
}

export interface RouteInfo {
  distanceKm: number;
  durationMin: number;
  coordinates: [number, number][];
  nearbyHazards: number;
  travelMode: 'car' | 'motorcycle';
}
