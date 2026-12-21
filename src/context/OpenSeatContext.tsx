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
import { createTableService, type TableService } from '../services/tableService';
import type {
  AttendanceOutcome,
  CreateTableInput,
  OpenSeatSnapshot,
  RequestSeatInput,
  TableListing,
  UserProfile,
} from '../types/openseat';
import { isTableExpired } from '../utils/tableHelpers';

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

  const refresh = useCallback(async () => {
    try {
      const data = await serviceRef.current.getSnapshot();
      setSnapshot(data);
    } catch (err) {
      pushToast({
        title: 'Could not load tables',
        subtitle: err instanceof Error ? err.message : 'Please try refreshing.',
        tone: 'neutral',
      });
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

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

    return snapshot.tables.filter((table) => {
      if (table.isPrivateOneOnOne) return false;
      if (isTableExpired(table)) return false;
      if (table.openSeatsRemaining <= 0) return false;
      if (skippedTableIds.includes(table.id)) return false;
      if (activeRequestedTableIds.has(table.id)) return false;

      if (discoverFilter === 'Tonight') return table.isTonight;
      if (discoverFilter === 'Group-first') return table.isGroupFirst;
      if (discoverFilter === '+1 Welcome') return table.plusOneWelcome;
      return true;
    });
  }, [discoverFilter, skippedTableIds, snapshot]);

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
      markAttendance,
      submitNextRoundPicks,
      resetDemo,
      openTableChat,
      closeTableChat,
      dismissToast,
    }),
    [
      activeChatTableId,
      activeTab,
      closeTableChat,
      createTable,
      discoverFilter,
      discoverMode,
      discoverTables,
      dismissToast,
      enterApp,
      hasEnteredApp,
      loading,
      markAttendance,
      openTableChat,
      pendingIncomingCount,
      requestSeat,
      resetDemo,
      resetSkipped,
      respondToRequest,
      sendMessage,
      skipTable,
      skippedTableIds,
      snapshot,
      submitNextRoundPicks,
      toasts,
      updateProfile,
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
