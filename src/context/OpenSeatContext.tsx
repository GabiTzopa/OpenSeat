import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  fetchNearbyVenues,
  generateLocalTablesFromVenues,
  isFarFromSeedArea,
  requestBrowserLocation,
  resolveUserCoords,
} from '../services/locationService';
import { createTableService, type TableService } from '../services/tableService';
import type {
  AttendanceOutcome,
  CreateTableInput,
  DiscoverPreferences,
  GeoCoords,
  NearbyVenue,
  OpenSeatSnapshot,
  RequestSeatInput,
  TableListing,
  UserLocationState,
  UserProfile,
} from '../types/openseat';
import {
  applyDiscoverFiltersAndSort,
  countActivePreferences,
  DEFAULT_DISCOVER_PREFERENCES,
} from '../utils/tableHelpers';

export type NavTab = 'discover' | 'host' | 'tables' | 'profile';
export type DiscoverFilter = 'All' | 'Tonight' | 'Group-first' | '+1 Welcome';
export type DiscoverMode = 'deck' | 'list';

export interface ToastMessage {
  id: string;
  title: string;
  subtitle?: string;
  tone: 'seated' | 'terracotta' | 'neutral';
}

interface OpenSeatContextValue {
  snapshot: OpenSeatSnapshot | null;
  loading: boolean;
  hasEnteredApp: boolean;
  activeTab: NavTab;
  discoverFilter: DiscoverFilter;
  discoverMode: DiscoverMode;
  skippedTableIds: string[];
  activeChatTableId: string | null;
  toasts: ToastMessage[];
  discoverTables: TableListing[];
  preferences: DiscoverPreferences;
  activePreferenceCount: number;
  location: UserLocationState;
  userCoords: GeoCoords | null;
  nearbyVenues: NearbyVenue[];
  loadingVenues: boolean;
  pendingIncomingCount: number;
  enterApp: (initialTab?: NavTab) => void;
  setActiveTab: (tab: NavTab) => void;
  setDiscoverFilter: (filter: DiscoverFilter) => void;
  setDiscoverMode: (mode: DiscoverMode) => void;
  skipTable: (tableId: string) => void;
  resetSkipped: () => void;
  createTable: (input: CreateTableInput) => Promise<TableListing>;
  requestSeat: (input: RequestSeatInput) => Promise<void>;
  respondToRequest: (
    requestId: string,
    decision: 'Seated' | 'Declined',
  ) => Promise<void>;
  sendMessage: (tableId: string, text: string) => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  updatePreferences: (patch: Partial<DiscoverPreferences>) => Promise<void>;
  resetPreferences: () => Promise<void>;
  requestGeolocation: () => Promise<void>;
  setManualArea: (area: string | null) => Promise<void>;
  clearLocation: () => Promise<void>;
  dismissLocationPrompt: () => Promise<void>;
  markAttendance: (
    tableId: string,
    guestId: string,
    outcome: AttendanceOutcome,
  ) => Promise<void>;
  submitNextRoundPicks: (
    tableId: string,
    attendeeIds: string[],
  ) => Promise<TableListing[]>;
  resetDemo: () => Promise<void>;
  openTableChat: (tableId: string) => void;
  closeTableChat: () => void;
  dismissToast: (id: string) => void;
}

const OpenSeatContext = createContext<OpenSeatContextValue | null>(null);

const DEFAULT_LOCATION: UserLocationState = {
  status: 'idle',
  coords: null,
  manualArea: null,
  dismissedPrompt: false,
  errorMessage: null,
};

export function OpenSeatProvider({
  children,
  service: injectedService,
}: {
  children: ReactNode;
  service?: TableService;
}) {
  const serviceRef = useRef<TableService>(
    injectedService ?? createTableService(),
  );
  const [snapshot, setSnapshot] = useState<OpenSeatSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasEnteredApp, setHasEnteredApp] = useState(false);
  const [activeTab, setActiveTab] = useState<NavTab>('discover');
  const [discoverFilter, setDiscoverFilter] = useState<DiscoverFilter>('All');
  const [discoverMode, setDiscoverMode] = useState<DiscoverMode>('deck');
  const [skippedTableIds, setSkippedTableIds] = useState<string[]>([]);
  const [activeChatTableId, setActiveChatTableId] = useState<string | null>(
    null,
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [nearbyVenues, setNearbyVenues] = useState<NearbyVenue[]>([]);
  const [loadingVenues, setLoadingVenues] = useState(false);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { ...toast, id }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    [],
  );

  const hydrateNearbyVenues = useCallback(async (coords: GeoCoords) => {
    setLoadingVenues(true);
    try {
      const venues = await fetchNearbyVenues(coords.lat, coords.lng, 5000);
      setNearbyVenues(venues);
      if (venues.length > 0 && isFarFromSeedArea(coords)) {
        const localTables = generateLocalTablesFromVenues(venues);
        const synced = await serviceRef.current.syncLocalTables(localTables);
        setSnapshot(synced);
      }
      return venues;
    } catch {
      return [];
    } finally {
      setLoadingVenues(false);
    }
  }, []);

  const refresh = useCallback(async () => {
    try {
      const data = await serviceRef.current.getSnapshot();
      setSnapshot(data);
      if (data.location.status === 'granted' && data.location.coords) {
        void hydrateNearbyVenues(data.location.coords);
      }
    } catch (err) {
      pushToast({
        title: 'Could not load tables',
        subtitle: err instanceof Error ? err.message : 'Please try refreshing.',
        tone: 'neutral',
      });
    } finally {
      setLoading(false);
    }
  }, [hydrateNearbyVenues, pushToast]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const enterApp = useCallback((initialTab: NavTab = 'discover') => {
    setActiveTab(initialTab);
    setHasEnteredApp(true);
  }, []);

  const skipTable = useCallback((tableId: string) => {
    setSkippedTableIds((prev) =>
      prev.includes(tableId) ? prev : [...prev, tableId],
    );
  }, []);

  const resetSkipped = useCallback(() => {
    setSkippedTableIds([]);
  }, []);

  const createTable = useCallback(
    async (input: CreateTableInput) => {
      const created = await serviceRef.current.createTable(input);
      await refresh();
      pushToast({
        title: 'Table is open!',
        subtitle: `"${created.title}" is now live in Discover and My Tables.`,
        tone: 'terracotta',
      });
      return created;
    },
    [pushToast, refresh],
  );

  const requestSeat = useCallback(
    async (input: RequestSeatInput) => {
      const req = await serviceRef.current.requestSeat(input);
      const next = await serviceRef.current.getSnapshot();
      setSnapshot(next);
      const table = next.tables.find((t) => t.id === input.tableId);
      if (req.status === 'Claimed') {
        pushToast({
          title: "You're in! Seat claimed",
          subtitle: table
            ? `Your seat at "${table.title}" is held in My Tables.`
            : 'Seat held in My Tables.',
          tone: 'seated',
        });
      } else {
        pushToast({
          title: 'Seat requested',
          subtitle: table
            ? `Sent to ${table.host.name} for "${table.title}".`
            : 'Request sent to the host.',
          tone: 'terracotta',
        });
      }
    },
    [pushToast],
  );

  const respondToRequest = useCallback(
    async (requestId: string, decision: 'Seated' | 'Declined') => {
      const updated = await serviceRef.current.respondToRequest(
        requestId,
        decision,
      );
      const next = await serviceRef.current.getSnapshot();
      setSnapshot(next);
      const table = next.tables.find((t) => t.id === updated.tableId);
      if (decision === 'Seated') {
        pushToast({
          title: "You're in! Seated at the table",
          subtitle: table
            ? `${updated.requesterName} joined "${table.title}". Group chat is open.`
            : `${updated.requesterName} is now Seated.`,
          tone: 'seated',
        });
      } else {
        pushToast({
          title: 'Request declined',
          subtitle: `Passed on ${updated.requesterName}'s request.`,
          tone: 'neutral',
        });
      }
    },
    [pushToast],
  );

  const sendMessage = useCallback(
    async (tableId: string, text: string) => {
      await serviceRef.current.sendMessage(tableId, text);
      await refresh();
    },
    [refresh],
  );

  const updateProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      await serviceRef.current.updateProfile(patch);
      await refresh();
      pushToast({
        title: 'Profile updated',
        subtitle: 'Your table card and +1 details are saved.',
        tone: 'neutral',
      });
    },
    [pushToast, refresh],
  );

  const updatePreferences = useCallback(
    async (patch: Partial<DiscoverPreferences>) => {
      const next = await serviceRef.current.updatePreferences(patch);
      setSnapshot((prev) => (prev ? { ...prev, preferences: next } : prev));
    },
    [],
  );

  const resetPreferences = useCallback(async () => {
    const next = await serviceRef.current.updatePreferences({
      ...DEFAULT_DISCOVER_PREFERENCES,
    });
    setDiscoverFilter('All');
    setSnapshot((prev) => (prev ? { ...prev, preferences: next } : prev));
  }, []);

  const requestGeolocation = useCallback(async () => {
    setSnapshot((prev) =>
      prev
        ? {
            ...prev,
            location: {
              ...prev.location,
              status: 'requesting',
              errorMessage: null,
            },
          }
        : prev,
    );

    const result = await requestBrowserLocation();
    const nextLoc: UserLocationState = {
      status: result.status,
      coords: result.coords,
      manualArea:
        result.status === 'granted'
          ? null
          : (snapshot?.location.manualArea ?? null),
      dismissedPrompt: result.status === 'granted',
      errorMessage: result.errorMessage ?? null,
    };
    const saved = await serviceRef.current.updateLocation(nextLoc);
    setSnapshot((prev) => (prev ? { ...prev, location: saved } : prev));

    if (result.status === 'granted' && result.coords) {
      const sortedPrefs = await serviceRef.current.updatePreferences({
        sortBy: 'Nearest',
      });
      setSnapshot((prev) =>
        prev ? { ...prev, preferences: sortedPrefs } : prev,
      );
      const venues = await hydrateNearbyVenues(result.coords);
      pushToast({
        title: 'Location enabled',
        subtitle:
          venues.length > 0
            ? `Sorted nearest-first with ${venues.length} local spots from OpenStreetMap.`
            : 'Sorted nearest-first with approximate distances.',
        tone: 'seated',
      });
    } else {
      pushToast({
        title:
          result.status === 'denied'
            ? 'Location permission declined'
            : result.status === 'error'
              ? 'Location timed out'
              : 'Location unavailable',
        subtitle:
          result.errorMessage ??
          'Pick a rough neighborhood instead—no exact coordinates needed.',
        tone: 'neutral',
      });
    }
  }, [hydrateNearbyVenues, pushToast, snapshot?.location.manualArea]);

  const setManualArea = useCallback(
    async (area: string | null) => {
      const nextLoc: UserLocationState = {
        status: snapshot?.location.status === 'denied' ? 'denied' : 'idle',
        coords: null,
        manualArea: area,
        dismissedPrompt: true,
        errorMessage: null,
      };
      const saved = await serviceRef.current.updateLocation(nextLoc);
      setSnapshot((prev) => (prev ? { ...prev, location: saved } : prev));
      if (area) {
        pushToast({
          title: `Area set to ${area}`,
          subtitle: 'Showing approximate distances from your neighborhood.',
          tone: 'neutral',
        });
      }
    },
    [pushToast, snapshot?.location.status],
  );

  const clearLocation = useCallback(async () => {
    const saved = await serviceRef.current.updateLocation({
      ...DEFAULT_LOCATION,
    });
    setNearbyVenues([]);
    setSnapshot((prev) => (prev ? { ...prev, location: saved } : prev));
  }, []);

  const dismissLocationPrompt = useCallback(async () => {
    const nextLoc: UserLocationState = {
      ...(snapshot?.location ?? DEFAULT_LOCATION),
      dismissedPrompt: true,
    };
    const saved = await serviceRef.current.updateLocation(nextLoc);
    setSnapshot((prev) => (prev ? { ...prev, location: saved } : prev));
  }, [snapshot?.location]);

  const markAttendance = useCallback(
    async (tableId: string, guestId: string, outcome: AttendanceOutcome) => {
      const next = await serviceRef.current.markAttendance(
        tableId,
        guestId,
        outcome,
      );
      setSnapshot(next);
      pushToast({
        title: outcome === 'showed_up' ? 'Marked showed up' : 'Marked no-show',
        subtitle: 'Reliability updated quietly.',
        tone: 'neutral',
      });
    },
    [pushToast],
  );

  const submitNextRoundPicks = useCallback(
    async (tableId: string, attendeeIds: string[]) => {
      const { unlockedTables } =
        await serviceRef.current.submitNextRoundPicks(tableId, attendeeIds);
      await refresh();
      if (unlockedTables.length > 0) {
        pushToast({
          title: "You're in — Mutual 1-on-1 Table unlocked!",
          subtitle: `Check Attending to open your 1-on-1 chat with ${unlockedTables[0].host.name}.`,
          tone: 'seated',
        });
      } else {
        pushToast({
          title: 'Next Round picks saved',
          subtitle: "We'll quietly unlock a 1-on-1 Table if it's mutual.",
          tone: 'neutral',
        });
      }
      return unlockedTables;
    },
    [pushToast, refresh],
  );

  const resetDemo = useCallback(async () => {
    const seed = await serviceRef.current.resetDemo();
    setSnapshot(seed);
    setSkippedTableIds([]);
    setActiveChatTableId(null);
    setNearbyVenues([]);
    setDiscoverFilter('All');
    pushToast({
      title: 'Demo tables refreshed',
      subtitle: 'All mock tables, requests, and chats are back to defaults.',
      tone: 'neutral',
    });
  }, [pushToast]);

  const openTableChat = useCallback((tableId: string) => {
    setActiveChatTableId(tableId);
  }, []);

  const closeTableChat = useCallback(() => {
    setActiveChatTableId(null);
  }, []);

  const preferences = snapshot?.preferences ?? DEFAULT_DISCOVER_PREFERENCES;
  const location = snapshot?.location ?? DEFAULT_LOCATION;
  const userCoords = useMemo(() => resolveUserCoords(location), [location]);

  const discoverTables = useMemo(() => {
    if (!snapshot) return [];
    const activeRequestedTableIds = new Set(
      snapshot.requests
        .filter(
          (r) =>
            r.requesterId === snapshot.profile.id && r.status !== 'Declined',
        )
        .map((r) => r.tableId),
    );

    return applyDiscoverFiltersAndSort(snapshot.tables, {
      quickFilter: discoverFilter,
      preferences,
      userCoords,
      skippedTableIds,
      activeRequestedTableIds,
    });
  }, [discoverFilter, preferences, skippedTableIds, snapshot, userCoords]);

  const activePreferenceCount = useMemo(
    () => countActivePreferences(preferences),
    [preferences],
  );

  const pendingIncomingCount = useMemo(() => {
    if (!snapshot) return 0;
    const myHostedIds = new Set(
      snapshot.tables
        .filter((t) => t.host.id === snapshot.profile.id)
        .map((t) => t.id),
    );
    return snapshot.requests.filter(
      (r) =>
        myHostedIds.has(r.tableId) &&
        (r.status === 'Pending' || r.status === 'Claimed'),
    ).length;
  }, [snapshot]);

  const value = useMemo<OpenSeatContextValue>(
    () => ({
      snapshot,
      loading,
      hasEnteredApp,
      activeTab,
      discoverFilter,
      discoverMode,
      skippedTableIds,
      activeChatTableId,
      toasts,
      discoverTables,
      preferences,
      activePreferenceCount,
      location,
      userCoords,
      nearbyVenues,
      loadingVenues,
      pendingIncomingCount,
      enterApp,
      setActiveTab,
      setDiscoverFilter,
      setDiscoverMode,
      skipTable,
      resetSkipped,
      createTable,
      requestSeat,
      respondToRequest,
      sendMessage,
      updateProfile,
      updatePreferences,
      resetPreferences,
      requestGeolocation,
      setManualArea,
      clearLocation,
      dismissLocationPrompt,
      markAttendance,
      submitNextRoundPicks,
      resetDemo,
      openTableChat,
      closeTableChat,
      dismissToast,
    }),
    [
      activeChatTableId,
      activePreferenceCount,
      activeTab,
      clearLocation,
      closeTableChat,
      createTable,
      discoverFilter,
      discoverMode,
      discoverTables,
      dismissLocationPrompt,
      dismissToast,
      enterApp,
      hasEnteredApp,
      loading,
      loadingVenues,
      location,
      markAttendance,
      nearbyVenues,
      openTableChat,
      pendingIncomingCount,
      preferences,
      requestGeolocation,
      requestSeat,
      resetDemo,
      resetPreferences,
      resetSkipped,
      respondToRequest,
      sendMessage,
      setManualArea,
      skipTable,
      skippedTableIds,
      snapshot,
      submitNextRoundPicks,
      toasts,
      updatePreferences,
      updateProfile,
      userCoords,
    ],
  );

  return (
    <OpenSeatContext.Provider value={value}>
      {children}
    </OpenSeatContext.Provider>
  );
}

export function useOpenSeat(): OpenSeatContextValue {
  const ctx = useContext(OpenSeatContext);
  if (!ctx) {
    throw new Error('useOpenSeat must be used inside OpenSeatProvider');
  }
  return ctx;
}
