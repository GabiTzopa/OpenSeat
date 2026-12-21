import type { GeoCoords, LocationStatus, UserLocationState } from '../types/openseat';

export const NEIGHBORHOOD_COORDS: Record<string, GeoCoords> = {
  'Mission District': { lat: 37.7599, lng: -122.4148 },
  'Lower Haight': { lat: 37.772, lng: -122.4307 },
  Japantown: { lat: 37.7854, lng: -122.4294 },
  'Hayes Valley': { lat: 37.7764, lng: -122.4242 },
  'North Beach': { lat: 37.8005, lng: -122.4091 },
  SoMa: { lat: 37.7785, lng: -122.395 },
  'Inner Sunset': { lat: 37.7634, lng: -122.4663 },
  'Noe Valley': { lat: 37.7516, lng: -122.4316 },
  Dogpatch: { lat: 37.7575, lng: -122.3878 },
};

export const MANUAL_AREA_OPTIONS = Object.keys(NEIGHBORHOOD_COORDS);

export function getDistanceKm(a: GeoCoords, b: GeoCoords): number {
  if (a.lat === b.lat && a.lng === b.lng) return 0;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function resolveNeighborhoodCoords(area?: string | null): GeoCoords {
  if (area) {
    const exact = NEIGHBORHOOD_COORDS[area];
    if (exact) return exact;
    const match = Object.entries(NEIGHBORHOOD_COORDS).find(
      ([name]) => name.toLowerCase() === area.trim().toLowerCase(),
    );
    if (match) return match[1];
  }
  return NEIGHBORHOOD_COORDS['Mission District'];
}

export function resolveUserCoords(
  location?: UserLocationState | null,
): GeoCoords | null {
  if (!location) return null;
  if (location.status === 'granted' && location.coords) {
    return location.coords;
  }
  if (location.manualArea) {
    return resolveNeighborhoodCoords(location.manualArea);
  }
  return null;
}

export function formatApproximateDistance(
  distanceKm: number | null,
  tableNeighborhood: string,
  location?: UserLocationState | null,
): string | null {
  if (distanceKm === null || Number.isNaN(distanceKm)) return null;
  if (
    location?.manualArea &&
    tableNeighborhood.toLowerCase() === location.manualArea.toLowerCase()
  ) {
    return 'Same neighborhood';
  }
  if (distanceKm < 0.5) {
    return 'Same neighborhood';
  }
  const prefix = location?.status === 'granted' ? '' : '~';
  return `${prefix}${distanceKm.toFixed(1)} km away`;
}

export async function requestBrowserLocation(): Promise<{
  status: LocationStatus;
  coords: GeoCoords | null;
}> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return { status: 'unavailable', coords: null };
  }

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          status: 'granted',
          coords: {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          },
        });
      },
      (err) => {
        if (err && err.code === 1) {
          resolve({ status: 'denied', coords: null });
        } else {
          resolve({ status: 'unavailable', coords: null });
        }
      },
      {
        enableHighAccuracy: false,
        timeout: 8000,
        maximumAge: 300_000,
      },
    );
  });
}
