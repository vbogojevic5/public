import Constants from 'expo-constants';

const BASE = 'https://maps.googleapis.com/maps/api';

function getKey(): string | null {
  const fromExtra = (Constants.expoConfig as { extra?: { googleMapsApiKey?: string } })?.extra?.googleMapsApiKey;
  const fromEnv = (process.env as Record<string, string>).EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;
  const raw = (typeof fromExtra === 'string' ? fromExtra : fromEnv) || '';
  const key = raw.trim();
  return key || null;
}

export function decodePolyline(encoded: string): { latitude: number; longitude: number }[] {
  const points: { latitude: number; longitude: number }[] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;
  while (index < encoded.length) {
    let b: number;
    let shift = 0;
    let result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlat = (result & 1) ? ~(result >> 1) : result >> 1;
    lat += dlat;
    shift = 0;
    result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlng = (result & 1) ? ~(result >> 1) : result >> 1;
    lng += dlng;
    points.push({
      latitude: lat / 1e5,
      longitude: lng / 1e5,
    });
  }
  return points;
}

export interface PlaceSuggestion {
  placeId: string;
  description: string;
}

export async function fetchPlaceAutocomplete(
  input: string,
  lat?: number,
  lng?: number
): Promise<PlaceSuggestion[]> {
  const key = getKey();
  if (!key || !input.trim()) {
    if (input.trim() && !key) {
      console.warn('[GoogleMaps] Autocomplete skipped: EXPO_PUBLIC_GOOGLE_MAPS_API_KEY is missing. Add it to mobile/.env and restart the dev server.');
    }
    return [];
  }
  const params = new URLSearchParams({
    input: input.trim(),
    key,
    types: 'geocode',
  });
  if (lat != null && lng != null) {
    params.set('location', `${lat},${lng}`);
    params.set('radius', '50000');
  }
  const url = `${BASE}/place/autocomplete/json?${params.toString()}`;
  try {
    const res = await fetch(url);
    const data = await res.json();
    if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
      console.warn('[GoogleMaps] Autocomplete response:', data.status, data.error_message || '');
      return [];
    }
    const predictions = (data.predictions || []).slice(0, 3);
    return predictions.map((p: { place_id: string; description: string }) => ({
      placeId: p.place_id,
      description: p.description,
    }));
  } catch (err) {
    console.warn('[GoogleMaps] Autocomplete fetch failed:', err);
    return [];
  }
}

export async function fetchPlaceDetails(placeId: string): Promise<{ lat: number; lng: number } | null> {
  const key = getKey();
  if (!key) return null;
  const params = new URLSearchParams({ place_id: placeId, key, fields: 'geometry' });
  const res = await fetch(`${BASE}/place/details/json?${params.toString()}`);
  const data = await res.json();
  if (data.status !== 'OK' || !data.result?.geometry?.location) return null;
  const loc = data.result.geometry.location;
  return { lat: loc.lat, lng: loc.lng };
}

export async function fetchDirections(
  originLat: number,
  originLng: number,
  destLat: number,
  destLng: number
): Promise<{ latitude: number; longitude: number }[]> {
  const key = getKey();
  if (!key) return [];
  const params = new URLSearchParams({
    origin: `${originLat},${originLng}`,
    destination: `${destLat},${destLng}`,
    key,
  });
  const res = await fetch(`${BASE}/directions/json?${params.toString()}`);
  const data = await res.json();
  if (data.status !== 'OK' || !data.routes?.[0]?.overview_polyline?.points) return [];
  return decodePolyline(data.routes[0].overview_polyline.points);
}
