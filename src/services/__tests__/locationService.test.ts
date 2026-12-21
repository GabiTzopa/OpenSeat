import {
  fetchNearbyVenues,
  generateLocalTablesFromVenues,
  getDistanceKm,
  requestBrowserLocation,
  resolveUserCoords,
} from '../locationService';
import { createSeedSnapshot } from '../../data/seedData';
import {
  applyDiscoverFiltersAndSort,
  DEFAULT_DISCOVER_PREFERENCES,
} from '../../utils/tableHelpers';

describe('locationService and Discover filtering/sorting', () => {
  it('computes accurate Haversine distance in km', () => {
    const mission = { lat: 37.7599, lng: -122.4148 };
    const japantown = { lat: 37.7854, lng: -122.4294 };

    expect(getDistanceKm(mission, mission)).toBe(0);
    const km = getDistanceKm(mission, japantown);
    expect(km).toBeGreaterThan(2.5);
    expect(km).toBeLessThan(3.8);
  });

  it('handles unavailable, denied, and granted geolocation gracefully', async () => {
    const originalGeo = navigator.geolocation;

    // Unavailable
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: undefined,
    });
    const unavailable = await requestBrowserLocation();
    expect(unavailable).toMatchObject({ status: 'unavailable', coords: null });

    // Denied
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: (
          _success: PositionCallback,
          error: PositionErrorCallback,
        ) => {
          error({
            code: 1,
            message: 'User denied Geolocation',
            PERMISSION_DENIED: 1,
            POSITION_UNAVAILABLE: 2,
            TIMEOUT: 3,
          } as GeolocationPositionError);
        },
      },
    });
    const denied = await requestBrowserLocation();
    expect(denied.status).toBe('denied');
    expect(denied.coords).toBeNull();

    // Timeout -> error status
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: (
          _success: PositionCallback,
          error: PositionErrorCallback,
        ) => {
          error({
            code: 3,
            message: 'Timeout',
            PERMISSION_DENIED: 1,
            POSITION_UNAVAILABLE: 2,
            TIMEOUT: 3,
          } as GeolocationPositionError);
        },
      },
    });
    const timedOut = await requestBrowserLocation();
    expect(timedOut.status).toBe('error');
    expect(timedOut.coords).toBeNull();

    // Granted with enableHighAccuracy: true & timeout: 10000
    let receivedOptions: PositionOptions | undefined;
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: (
          success: PositionCallback,
          _error?: PositionErrorCallback,
          options?: PositionOptions,
        ) => {
          receivedOptions = options;
          success({
            coords: {
              latitude: 37.7749,
              longitude: -122.4194,
            },
          } as GeolocationPosition);
        },
      },
    });
    const granted = await requestBrowserLocation();
    expect(receivedOptions?.enableHighAccuracy).toBe(true);
    expect(receivedOptions?.timeout).toBe(10000);
    expect(granted.status).toBe('granted');
    expect(granted.coords?.lat).toBe(37.7749);
    expect(granted.coords?.lng).toBe(-122.4194);
    expect(typeof granted.coords?.updatedAt).toBe('string');

    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: originalGeo,
    });
  });

  it('fetches nearby Overpass venues, caches them for 30+ minutes, and falls back gracefully on failure', async () => {
    const originalFetch = globalThis.fetch;
    let fetchCalls = 0;

    globalThis.fetch = (async () => {
      fetchCalls += 1;
      return {
        ok: true,
        json: async () => ({
          elements: [
            {
              id: 101,
              lat: 52.5208,
              lon: 13.4095,
              tags: {
                name: 'Bonanza Coffee',
                amenity: 'cafe',
                'addr:suburb': 'Mitte',
              },
            },
            {
              id: 102,
              center: { lat: 52.5215, lon: 13.412 },
              tags: {
                name: 'Strike Lounge Berlin',
                leisure: 'bowling_alley',
              },
            },
          ],
        }),
      } as Response;
    }) as typeof fetch;

    const first = await fetchNearbyVenues(52.52, 13.405, 5000);
    expect(fetchCalls).toBe(1);
    expect(first).toHaveLength(2);
    expect(first[0].name).toBe('Bonanza Coffee');
    expect(first[1].kind).toBe('bowling_alley');

    // Second call hits localStorage cache without calling fetch
    const second = await fetchNearbyVenues(52.52, 13.405, 5000);
    expect(fetchCalls).toBe(1);
    expect(second).toHaveLength(2);

    // Network failure on uncached coordinates returns [] gracefully
    globalThis.fetch = (async () => {
      throw new Error('Overpass rate limit');
    }) as typeof fetch;
    const failed = await fetchNearbyVenues(48.8566, 2.3522, 5000);
    expect(failed).toEqual([]);

    globalThis.fetch = originalFetch;
  });

  it('generates realistic local Tables from nearby venues when user is outside default seed area', () => {
    const tables = generateLocalTablesFromVenues([
      {
        id: 'osm-101',
        name: 'Bonanza Coffee',
        kind: 'cafe',
        lat: 52.5208,
        lng: 13.4095,
        area: 'Mitte',
      },
      {
        id: 'osm-102',
        name: 'Strike Lounge Berlin',
        kind: 'bowling_alley',
        lat: 52.5215,
        lng: 13.412,
      },
    ]);

    expect(tables).toHaveLength(2);
    expect(tables[0].title).toBe('Coffee & catch-up at Bonanza Coffee');
    expect(tables[0].neighborhood).toBe('Mitte');
    expect(tables[0].isGeneratedLocal).toBe(true);
    expect(tables[1].title).toBe('Bowling tonight at Strike Lounge Berlin');
  });

  it('sorts by Nearest and filters by intent, category, and distance radius', () => {
    const seed = createSeedSnapshot();
    const userCoords = resolveUserCoords({
      status: 'idle',
      coords: null,
      manualArea: 'Hayes Valley',
    });
    expect(userCoords).not.toBeNull();

    // Sort Nearest from Hayes Valley -> Sunday pour-over (Hayes Valley) should come first
    const nearest = applyDiscoverFiltersAndSort(seed.tables, {
      quickFilter: 'All',
      preferences: { ...DEFAULT_DISCOVER_PREFERENCES, sortBy: 'Nearest' },
      userCoords,
      skippedTableIds: [],
      activeRequestedTableIds: new Set(),
    });
    expect(nearest[0].id).toBe('table-coffee');

    // Filter by 2 km radius from Hayes Valley -> excludes distant tables (e.g. SoMa / North Beach > 2 km)
    const within2Km = applyDiscoverFiltersAndSort(seed.tables, {
      quickFilter: 'All',
      preferences: {
        ...DEFAULT_DISCOVER_PREFERENCES,
        distanceRadius: '2 km',
      },
      userCoords,
      skippedTableIds: [],
      activeRequestedTableIds: new Set(),
    });
    expect(within2Km.some((t) => t.id === 'table-coffee')).toBe(true);
    expect(within2Km.every((t) => getDistanceKm(userCoords!, t) <= 2)).toBe(
      true,
    );

    // Filter by intent + category
    const datingGames = applyDiscoverFiltersAndSort(seed.tables, {
      quickFilter: 'All',
      preferences: {
        ...DEFAULT_DISCOVER_PREFERENCES,
        intent: 'Dating / 1-on-1',
        categories: ['Food & Drinks'],
      },
      userCoords,
      skippedTableIds: [],
      activeRequestedTableIds: new Set(),
    });
    expect(datingGames.length).toBeGreaterThan(0);
    expect(
      datingGames.every(
        (t) =>
          t.intent === 'Dating / 1-on-1' && t.category === 'Food & Drinks',
      ),
    ).toBe(true);
  });
});
