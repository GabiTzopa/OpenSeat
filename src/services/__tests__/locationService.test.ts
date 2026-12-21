import {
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
    expect(unavailable).toEqual({ status: 'unavailable', coords: null });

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
    expect(denied).toEqual({ status: 'denied', coords: null });

    // Granted
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: (success: PositionCallback) => {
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
    expect(granted).toEqual({
      status: 'granted',
      coords: { lat: 37.7749, lng: -122.4194 },
    });

    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: originalGeo,
    });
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
