import type { ReliabilityStats, TableListing } from '../types/openseat';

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
