import type {
  DiscoverPreferences,
  GeoCoords,
  ReliabilityStats,
  TableCategory,
  TableListing,
  TableVibe,
} from '../types/openseat';
import { getDistanceKm } from '../services/locationService';

export const DEFAULT_DISCOVER_PREFERENCES: DiscoverPreferences = {
  distanceRadius: 'Any',
  intent: 'All',
  categories: [],
  groupFormat: 'Any',
  timing: 'Any time',
  sortBy: 'Soonest',
};

export function vibeToCategory(vibe: TableVibe): TableCategory {
  switch (vibe) {
    case 'Coffee & Walk':
      return 'Coffee & Café';
    case 'Games & Drinks':
      return 'Games & Trivia';
    case 'Food & Late Night':
      return 'Food & Drinks';
    case 'Live & Local':
      return 'Music & Events';
    case 'Active & Casual':
      return 'Active / Sports';
  }
}

export function formatReliabilityLabel(
  reliability?: ReliabilityStats | null,
): string {
  if (!reliability || reliability.totalCount === 0) {
    return 'New to OpenSeat';
  }
  const { attendedCount, totalCount } = reliability;
  if (attendedCount === totalCount && totalCount >= 2) {
    return `Reliable regular · ${attendedCount}/${totalCount} showed up`;
  }
  return `${attendedCount}/${totalCount} showed up`;
}

export function isTableExpired(
  table: Pick<TableListing, 'startsAt' | 'isEnded'>,
  now = Date.now(),
): boolean {
  if (table.isEnded) return true;
  if (!table.startsAt) return false;
  const ms = new Date(table.startsAt).getTime();
  if (Number.isNaN(ms)) return false;
  return ms <= now;
}

export function formatCountdownLabel(
  table: Pick<TableListing, 'startsAt' | 'isEnded'>,
  now = Date.now(),
): string {
  if (isTableExpired(table, now)) {
    return 'Ended';
  }
  if (!table.startsAt) {
    return 'Upcoming';
  }
  const startMs = new Date(table.startsAt).getTime();
  if (Number.isNaN(startMs)) {
    return 'Upcoming';
  }
  const diffMs = startMs - now;
  const diffMins = Math.round(diffMs / 60_000);
  if (diffMins <= 90) {
    return 'Closing soon';
  }
  const diffHours = Math.round(diffMs / 3_600_000);
  if (diffHours < 24) {
    return `Starts in ${diffHours}h`;
  }
  const diffDays = Math.round(diffMs / 86_400_000);
  if (diffDays <= 1) {
    return 'Starts tomorrow';
  }
  return `Starts in ${diffDays}d`;
}

export function countActivePreferences(prefs: DiscoverPreferences): number {
  let count = 0;
  if (prefs.distanceRadius !== 'Any') count += 1;
  if (prefs.intent !== 'All') count += 1;
  if (prefs.categories.length > 0) count += 1;
  if (prefs.groupFormat !== 'Any') count += 1;
  if (prefs.timing !== 'Any time') count += 1;
  return count;
}

function getDistanceLimitKm(
  radius: DiscoverPreferences['distanceRadius'],
): number | null {
  switch (radius) {
    case '2 km':
      return 2;
    case '5 km':
      return 5;
    case '10 km':
      return 10;
    case '25 km+':
      return 50;
    case 'Any':
      return null;
  }
}

function getTableTotalCapacity(table: TableListing): number {
  const filled = table.participants.reduce(
    (acc, p) => acc + 1 + (p.plusOne ? 1 : 0),
    0,
  );
  return filled + table.openSeatsRemaining;
}

export function applyDiscoverFiltersAndSort(
  tables: TableListing[],
  options: {
    quickFilter: 'All' | 'Tonight' | 'Group-first' | '+1 Welcome';
    preferences: DiscoverPreferences;
    userCoords: GeoCoords | null;
    skippedTableIds: string[];
    activeRequestedTableIds: Set<string>;
  },
): TableListing[] {
  const {
    quickFilter,
    preferences,
    userCoords,
    skippedTableIds,
    activeRequestedTableIds,
  } = options;
  const maxKm = getDistanceLimitKm(preferences.distanceRadius);

  const filtered = tables.filter((table) => {
    if (table.isPrivateOneOnOne) return false;
    if (isTableExpired(table)) return false;
    if (table.openSeatsRemaining <= 0) return false;
    if (skippedTableIds.includes(table.id)) return false;
    if (activeRequestedTableIds.has(table.id)) return false;

    if (quickFilter === 'Tonight' && !table.isTonight) return false;
    if (quickFilter === 'Group-first' && !table.isGroupFirst) return false;
    if (quickFilter === '+1 Welcome' && !table.plusOneWelcome) return false;

    if (preferences.intent !== 'All' && table.intent !== preferences.intent) {
      return false;
    }

    if (
      preferences.categories.length > 0 &&
      !preferences.categories.includes(table.category)
    ) {
      return false;
    }

    if (preferences.groupFormat === '1-on-1') {
      if (table.openSeatsTotal !== 1 || Boolean(table.host.friendJoining)) {
        return false;
      }
    } else if (preferences.groupFormat === 'Small group (3–4)') {
      const cap = getTableTotalCapacity(table);
      if (cap < 3 || cap > 4) return false;
    } else if (preferences.groupFormat === 'Larger group (5+)') {
      const cap = getTableTotalCapacity(table);
      if (cap < 5) return false;
    } else if (preferences.groupFormat === '+1 Welcome only') {
      if (!table.plusOneWelcome) return false;
    }

    if (preferences.timing === 'Tonight' && !table.isTonight) {
      return false;
    } else if (preferences.timing === 'Tomorrow') {
      if (!table.dateTimeLabel.toLowerCase().includes('tomorrow')) return false;
    } else if (preferences.timing === 'This weekend') {
      const label = table.dateTimeLabel.toLowerCase();
      if (
        !label.includes('fri') &&
        !label.includes('sat') &&
        !label.includes('sun')
      ) {
        return false;
      }
    }

    if (maxKm !== null && userCoords) {
      const km = getDistanceKm(userCoords, { lat: table.lat, lng: table.lng });
      if (km > maxKm) return false;
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    if (preferences.sortBy === 'Nearest' && userCoords) {
      const distA = getDistanceKm(userCoords, { lat: a.lat, lng: a.lng });
      const distB = getDistanceKm(userCoords, { lat: b.lat, lng: b.lng });
      return distA - distB;
    }
    if (preferences.sortBy === 'Most open seats') {
      return b.openSeatsRemaining - a.openSeatsRemaining;
    }
    return new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime();
  });
}
