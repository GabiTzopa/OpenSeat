import type {
  GeoCoords,
  LocationStatus,
  NearbyVenue,
  TableCategory,
  TableIntent,
  TableListing,
  TableVibe,
  UserLocationState,
} from '../types/openseat';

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

const SEED_CENTER: GeoCoords = { lat: 37.7749, lng: -122.4194 };
const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';
const VENUE_CACHE_TTL_MS = 30 * 60 * 1000;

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

export function isFarFromSeedArea(coords: GeoCoords): boolean {
  return getDistanceKm(coords, SEED_CENTER) > 25;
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
  if (location.manualArea && NEIGHBORHOOD_COORDS[location.manualArea]) {
    return NEIGHBORHOOD_COORDS[location.manualArea];
  }
  if (location.manualArea) {
    const match = Object.entries(NEIGHBORHOOD_COORDS).find(
      ([name]) => name.toLowerCase() === location.manualArea!.trim().toLowerCase(),
    );
    if (match) return match[1];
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
  errorMessage?: string;
}> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return {
      status: 'unavailable',
      coords: null,
      errorMessage: 'Geolocation is not supported in this browser.',
    };
  }

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          status: 'granted',
          coords: {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            updatedAt: new Date().toISOString(),
          },
        });
      },
      (err) => {
        if (err && err.code === 1) {
          resolve({
            status: 'denied',
            coords: null,
            errorMessage:
              'Location permission declined. Enter a neighborhood or city below instead.',
          });
        } else if (err && err.code === 2) {
          resolve({
            status: 'unavailable',
            coords: null,
            errorMessage:
              'Location signal unavailable right now. Enter a neighborhood or city below.',
          });
        } else {
          resolve({
            status: 'error',
            coords: null,
            errorMessage:
              'Location check timed out. Try again or enter your neighborhood manually.',
          });
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60_000,
      },
    );
  });
}

interface CachedVenuesPayload {
  cachedAt: number;
  venues: NearbyVenue[];
}

function getVenueCacheKey(lat: number, lng: number, radiusMeters: number): string {
  return `openseat_osm_venues_${lat.toFixed(2)}_${lng.toFixed(2)}_${radiusMeters}`;
}

function mapOverpassElementToVenue(el: {
  id: number | string;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}): NearbyVenue | null {
  const name = el.tags?.name?.trim();
  const lat = el.lat ?? el.center?.lat;
  const lng = el.lon ?? el.center?.lon;
  if (!name || typeof lat !== 'number' || typeof lng !== 'number') {
    return null;
  }

  const amenity = el.tags?.amenity;
  const leisure = el.tags?.leisure;
  let kind: NearbyVenue['kind'] | null = null;
  if (amenity === 'cafe') kind = 'cafe';
  else if (amenity === 'bar') kind = 'bar';
  else if (amenity === 'pub') kind = 'pub';
  else if (leisure === 'bowling_alley') kind = 'bowling_alley';
  else if (leisure === 'park') kind = 'park';

  if (!kind) return null;

  const area =
    el.tags?.['addr:neighbourhood'] ||
    el.tags?.['addr:suburb'] ||
    el.tags?.['addr:city'] ||
    undefined;

  return {
    id: `osm-${el.id}`,
    name,
    kind,
    lat,
    lng,
    area,
  };
}

export async function fetchNearbyVenues(
  lat: number,
  lng: number,
  radiusMeters = 5000,
): Promise<NearbyVenue[]> {
  const cacheKey = getVenueCacheKey(lat, lng, radiusMeters);

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(cacheKey);
      if (raw) {
        const parsed = JSON.parse(raw) as CachedVenuesPayload;
        if (
          parsed &&
          typeof parsed.cachedAt === 'number' &&
          Array.isArray(parsed.venues) &&
          Date.now() - parsed.cachedAt < VENUE_CACHE_TTL_MS
        ) {
          return parsed.venues;
        }
      }
    } catch {
      // Ignore corrupt cache entries
    }
  }

  if (typeof fetch !== 'function') {
    return [];
  }

  const query = `[out:json][timeout:8];(
    node["amenity"~"^(cafe|bar|pub)$"]["name"](around:${radiusMeters},${lat},${lng});
    way["amenity"~"^(cafe|bar|pub)$"]["name"](around:${radiusMeters},${lat},${lng});
    node["leisure"~"^(bowling_alley|park)$"]["name"](around:${radiusMeters},${lat},${lng});
    way["leisure"~"^(bowling_alley|park)$"]["name"](around:${radiusMeters},${lat},${lng});
  );out center 25;`;

  const controller =
    typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeoutId = controller
    ? globalThis.setTimeout(() => controller.abort(), 8500)
    : null;

  try {
    const response = await fetch(OVERPASS_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
      },
      body: `data=${encodeURIComponent(query)}`,
      signal: controller?.signal,
    });

    if (!response.ok) {
      return [];
    }

    const payload = (await response.json()) as {
      elements?: Array<{
        id: number | string;
        lat?: number;
        lon?: number;
        center?: { lat: number; lon: number };
        tags?: Record<string, string>;
      }>;
    };

    const seenNames = new Set<string>();
    const venues: NearbyVenue[] = [];
    for (const el of payload.elements ?? []) {
      const venue = mapOverpassElementToVenue(el);
      if (!venue) continue;
      const key = venue.name.toLowerCase();
      if (seenNames.has(key)) continue;
      seenNames.add(key);
      venues.push(venue);
      if (venues.length >= 12) break;
    }

    if (typeof window !== 'undefined' && window.localStorage && venues.length > 0) {
      try {
        const toSave: CachedVenuesPayload = {
          cachedAt: Date.now(),
          venues,
        };
        window.localStorage.setItem(cacheKey, JSON.stringify(toSave));
      } catch {
        // Ignore storage errors
      }
    }

    return venues;
  } catch {
    return [];
  } finally {
    if (timeoutId !== null) {
      globalThis.clearTimeout(timeoutId);
    }
  }
}

const LOCAL_HOSTS = [
  {
    id: 'local-host-1',
    name: 'Clara Becker',
    age: 27,
    initials: 'CB',
    color: '#3E6B52',
    vibeBio: 'Easygoing plans, good playlists, and zero interview energy.',
    reliability: { attendedCount: 3, totalCount: 3 },
  },
  {
    id: 'local-host-2',
    name: 'Lukas Meyer',
    age: 29,
    initials: 'LM',
    color: '#D96B43',
    vibeBio: 'Always down to test a neighborhood spot with 1–3 new faces.',
    reliability: { attendedCount: 4, totalCount: 4 },
  },
  {
    id: 'local-host-3',
    name: 'Nina Alvarez',
    age: 26,
    initials: 'NA',
    color: '#9B6A24',
    vibeBio: 'Friendly conversation, warm lighting, and bringing my friend along.',
    reliability: { attendedCount: 2, totalCount: 2 },
  },
  {
    id: 'local-host-4',
    name: 'Theo Sato',
    age: 30,
    initials: 'TS',
    color: '#2C2724',
    vibeBio: 'Spontaneous evening hangout—pull up a chair solo or with a +1.',
    reliability: { attendedCount: 3, totalCount: 3 },
  },
];

export function generateLocalTablesFromVenues(
  venues: NearbyVenue[],
  fallbackArea = 'Nearby',
): TableListing[] {
  const picked = venues.slice(0, 5);
  return picked.map((venue, idx) => {
    const host = LOCAL_HOSTS[idx % LOCAL_HOSTS.length];
    const area = venue.area || fallbackArea;

    let title = `Hangout at ${venue.name}`;
    let vibe: TableVibe = 'Coffee & Walk';
    let category: TableCategory = 'Coffee & Café';
    let intent: TableIntent = 'Either — Open to vibe';
    let icebreakerPrompt = 'Favorite local spot right now?';
    let openSeatsTotal = 2;
    let isGroupFirst = true;
    let plusOneWelcome = true;

    if (venue.kind === 'cafe') {
      title = `Coffee & catch-up at ${venue.name}`;
      vibe = 'Coffee & Walk';
      category = 'Coffee & Café';
      intent = idx % 2 === 0 ? 'Dating / 1-on-1' : 'Either — Open to vibe';
      icebreakerPrompt = 'Your go-to coffee order?';
      openSeatsTotal = idx % 2 === 0 ? 1 : 2;
      isGroupFirst = openSeatsTotal > 1;
    } else if (venue.kind === 'bowling_alley') {
      title = `Bowling tonight at ${venue.name}`;
      vibe = 'Games & Drinks';
      category = 'Games & Trivia';
      intent = 'Friends & Group Hangouts';
      icebreakerPrompt = 'Your go-to bowling team name?';
      openSeatsTotal = 3;
      isGroupFirst = true;
    } else if (venue.kind === 'bar' || venue.kind === 'pub') {
      title = `Casual drinks & trivia at ${venue.name}`;
      vibe = 'Games & Drinks';
      category = 'Food & Drinks';
      intent = 'Either — Open to vibe';
      icebreakerPrompt = 'Strongest trivia category?';
      openSeatsTotal = 2;
      isGroupFirst = true;
    } else if (venue.kind === 'park') {
      title = `Golden hour walk at ${venue.name}`;
      vibe = 'Coffee & Walk';
      category = 'Chill Walk';
      intent = 'Dating / 1-on-1';
      icebreakerPrompt = 'Best album or podcast lately?';
      openSeatsTotal = 2;
      isGroupFirst = false;
    }

    const offsetHours = 1.4 + idx * 2.5;
    const isTonight = offsetHours < 10;
    const dateTimeLabel = isTonight
      ? `Tonight · ${idx === 0 ? '7:30 PM' : '8:30 PM'}`
      : 'Tomorrow · 6:30 PM';

    return {
      id: `local-${venue.id}`,
      title,
      vibe,
      category,
      intent,
      lat: venue.lat,
      lng: venue.lng,
      dateTimeLabel,
      startsAt: new Date(Date.now() + offsetHours * 3_600_000).toISOString(),
      isTonight,
      neighborhood: area,
      venueHint: venue.name,
      publicVenue: true,
      icebreakerPrompt,
      openSeatsTotal,
      openSeatsRemaining: openSeatsTotal,
      isGroupFirst,
      plusOneWelcome,
      instantClaim: idx % 2 === 1,
      isGeneratedLocal: true,
      createdAt: new Date().toISOString(),
      host: {
        id: host.id,
        name: host.name,
        age: host.age,
        vibeBio: host.vibeBio,
        avatarInitials: host.initials,
        avatarColor: host.color,
        reliability: host.reliability,
        friendJoining:
          isGroupFirst && idx === 2
            ? { name: 'Mia', note: 'Joined by Mia (friend)' }
            : null,
      },
      participants: [
        {
          id: host.id,
          name: host.name,
          avatarInitials: host.initials,
          avatarColor: host.color,
          role: 'host',
        },
      ],
    };
  });
}
