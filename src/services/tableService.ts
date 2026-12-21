import { createSeedSnapshot } from '../data/seedData';
import type {
  ChatMessage,
  CreateTableInput,
  OpenSeatSnapshot,
  RequestSeatInput,
  SeatRequest,
  TableListing,
  UserProfile,
} from '../types/openseat';

export const STORAGE_KEY = 'openseat_mvp_state_v1';

export interface TableService {
  getSnapshot(): Promise<OpenSeatSnapshot>;
  createTable(input: CreateTableInput): Promise<TableListing>;
  requestSeat(input: RequestSeatInput): Promise<SeatRequest>;
  respondToRequest(
    requestId: string,
    decision: 'Seated' | 'Declined',
  ): Promise<SeatRequest>;
  sendMessage(tableId: string, text: string): Promise<ChatMessage>;
  updateProfile(patch: Partial<UserProfile>): Promise<UserProfile>;
  resetDemo(): Promise<OpenSeatSnapshot>;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'OS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatNowLabel(): string {
  return new Date().toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export class MockTableService implements TableService {
  private readState(): OpenSeatSnapshot {
    if (typeof window === 'undefined' || !window.localStorage) {
      return createSeedSnapshot();
    }
    let raw: string | null = null;
    try {
      raw = window.localStorage.getItem(STORAGE_KEY);
    } catch {
      return createSeedSnapshot();
    }
    if (!raw) {
      const seed = createSeedSnapshot();
      this.writeState(seed);
      return seed;
    }
    try {
      const parsed = JSON.parse(raw) as OpenSeatSnapshot;
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        Array.isArray(parsed) ||
        !parsed.profile ||
        typeof parsed.profile !== 'object' ||
        Array.isArray(parsed.profile) ||
        typeof parsed.profile.id !== 'string' ||
        !Array.isArray(parsed.tables) ||
        !Array.isArray(parsed.requests) ||
        !parsed.messagesByTable ||
        typeof parsed.messagesByTable !== 'object' ||
        Array.isArray(parsed.messagesByTable)
      ) {
        throw new Error('Invalid stored OpenSeat snapshot');
      }
      return parsed;
    } catch {
      const seed = createSeedSnapshot();
      this.writeState(seed);
      return seed;
    }
  }

  private writeState(snapshot: OpenSeatSnapshot): void {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
      } catch {
        // Ignore storage quota or private-mode errors in mock adapter
      }
    }
  }

  async getSnapshot(): Promise<OpenSeatSnapshot> {
    return structuredClone(this.readState());
  }

  async createTable(input: CreateTableInput): Promise<TableListing> {
    const title = input.title.trim();
    const neighborhood = input.neighborhood.trim();
    if (!title) {
      throw new Error('Plan title is required.');
    }
    if (!neighborhood) {
      throw new Error('Neighborhood is required.');
    }

    const seats = Math.min(4, Math.max(1, Math.round(input.openSeatsTotal)));
    const state = this.readState();
    const { profile } = state;
    const friendName = input.hostFriendName?.trim() || '';
    const tableId = makeId('table');

    const newTable: TableListing = {
      id: tableId,
      title,
      vibe: input.vibe,
      dateTimeLabel: input.dateTimeLabel.trim() || 'Tonight · 8:00 PM',
      isTonight: input.isTonight,
      neighborhood,
      venueHint: input.venueHint?.trim() || neighborhood,
      openSeatsTotal: seats,
      openSeatsRemaining: seats,
      isGroupFirst: seats >= 2 || Boolean(friendName),
      plusOneWelcome: input.plusOneWelcome,
      instantClaim: Boolean(input.instantClaim),
      createdAt: new Date().toISOString(),
      host: {
        id: profile.id,
        name: profile.name,
        age: profile.age,
        vibeBio: profile.vibeBio,
        avatarInitials: profile.avatarInitials,
        avatarColor: profile.avatarColor,
        friendJoining: friendName
          ? { name: friendName, note: `Joined by ${friendName} (friend)` }
          : null,
      },
      participants: [
        {
          id: profile.id,
          name: profile.name,
          avatarInitials: profile.avatarInitials,
          avatarColor: profile.avatarColor,
          role: 'host',
          plusOne: friendName || undefined,
        },
      ],
    };

    state.tables.unshift(newTable);
    state.messagesByTable[tableId] = [
      {
        id: makeId('msg'),
        tableId,
        senderId: 'system',
        senderName: 'OpenSeat',
        avatarInitials: 'OS',
        text: `Table opened by ${profile.name}. Once guests are Seated, coordinate meet-up details here.`,
        timestampLabel: formatNowLabel(),
        isSystem: true,
      },
    ];

    this.writeState(state);
    return structuredClone(newTable);
  }

  async requestSeat(input: RequestSeatInput): Promise<SeatRequest> {
    const state = this.readState();
    const table = state.tables.find((t) => t.id === input.tableId);
    if (!table) {
      throw new Error('Table not found.');
    }
    if (table.host.id === state.profile.id) {
      throw new Error('You cannot request a seat at your own table.');
    }
    if (table.openSeatsRemaining <= 0) {
      throw new Error('This table has no open seats left.');
    }

    const existingActive = state.requests.find(
      (r) =>
        r.tableId === input.tableId &&
        r.requesterId === state.profile.id &&
        r.status !== 'Declined',
    );
    if (existingActive) {
      throw new Error('You already have an active request for this table.');
    }

    const plusOneName = input.bringingPlusOne?.trim() || null;
    if (plusOneName && !table.plusOneWelcome) {
      throw new Error('This table is solo-only.');
    }
    const seatsRequested: 1 | 2 = plusOneName ? 2 : 1;
    if (seatsRequested > table.openSeatsRemaining) {
      throw new Error('Only 1 open seat remains — solo requests only.');
    }

    const status = table.instantClaim ? 'Claimed' : 'Pending';
    if (status === 'Claimed') {
      table.openSeatsRemaining = Math.max(
        0,
        table.openSeatsRemaining - seatsRequested,
      );
    }

    const req: SeatRequest = {
      id: makeId('req'),
      tableId: table.id,
      requesterId: state.profile.id,
      requesterName: state.profile.name,
      requesterAge: state.profile.age,
      requesterVibe: state.profile.vibeBio,
      avatarInitials: state.profile.avatarInitials,
      avatarColor: state.profile.avatarColor,
      note: input.note?.trim() || undefined,
      bringingPlusOne: plusOneName,
      seatsRequested,
      status,
      createdAt: new Date().toISOString(),
    };

    state.requests.unshift(req);
    this.writeState(state);
    return structuredClone(req);
  }

  async respondToRequest(
    requestId: string,
    decision: 'Seated' | 'Declined',
  ): Promise<SeatRequest> {
    const state = this.readState();
    const request = state.requests.find((r) => r.id === requestId);
    if (!request) {
      throw new Error('Seat request not found.');
    }
    const table = state.tables.find((t) => t.id === request.tableId);
    if (!table) {
      throw new Error('Table not found.');
    }

    const prevStatus = request.status;
    if (prevStatus === decision) {
      return structuredClone(request);
    }

    if (decision === 'Seated') {
      if (prevStatus !== 'Claimed') {
        if (table.openSeatsRemaining < request.seatsRequested) {
          throw new Error('Not enough open seats left to seat this request.');
        }
        table.openSeatsRemaining = Math.max(
          0,
          table.openSeatsRemaining - request.seatsRequested,
        );
      }
      request.status = 'Seated';

      const alreadyParticipant = table.participants.some(
        (p) => p.id === request.requesterId,
      );
      if (!alreadyParticipant) {
        table.participants.push({
          id: request.requesterId,
          name: request.requesterName,
          avatarInitials: request.avatarInitials,
          avatarColor: request.avatarColor,
          role: 'guest',
          plusOne: request.bringingPlusOne || undefined,
        });
      }

      const existingMessages = state.messagesByTable[table.id] ?? [];
      const plusLabel = request.bringingPlusOne
        ? ` (+ ${request.bringingPlusOne})`
        : '';
      existingMessages.push({
        id: makeId('msg'),
        tableId: table.id,
        senderId: 'system',
        senderName: 'OpenSeat',
        avatarInitials: 'OS',
        text: `${request.requesterName}${plusLabel} is Seated! Pull up a chair.`,
        timestampLabel: formatNowLabel(),
        isSystem: true,
      });
      state.messagesByTable[table.id] = existingMessages;
    } else {
      if (prevStatus === 'Claimed' || prevStatus === 'Seated') {
        table.openSeatsRemaining = Math.min(
          table.openSeatsTotal,
          table.openSeatsRemaining + request.seatsRequested,
        );
      }
      if (prevStatus === 'Seated') {
        table.participants = table.participants.filter(
          (p) => p.id !== request.requesterId,
        );
      }
      request.status = 'Declined';
    }

    this.writeState(state);
    return structuredClone(request);
  }

  async sendMessage(tableId: string, text: string): Promise<ChatMessage> {
    const trimmed = text.trim();
    if (!trimmed) {
      throw new Error('Message cannot be empty.');
    }

    const state = this.readState();
    const table = state.tables.find((t) => t.id === tableId);
    if (!table) {
      throw new Error('Table not found.');
    }

    const isHost = table.host.id === state.profile.id;
    const isSeatedGuest = state.requests.some(
      (r) =>
        r.tableId === tableId &&
        r.requesterId === state.profile.id &&
        r.status === 'Seated',
    );
    if (!isHost && !isSeatedGuest) {
      throw new Error('Only Seated members can message this table.');
    }

    const message: ChatMessage = {
      id: makeId('msg'),
      tableId,
      senderId: state.profile.id,
      senderName: state.profile.name,
      avatarInitials: state.profile.avatarInitials,
      text: trimmed,
      timestampLabel: formatNowLabel(),
    };

    const thread = state.messagesByTable[tableId] ?? [];
    thread.push(message);
    state.messagesByTable[tableId] = thread;
    this.writeState(state);
    return structuredClone(message);
  }

  async updateProfile(patch: Partial<UserProfile>): Promise<UserProfile> {
    const state = this.readState();
    const nextName = patch.name?.trim() || state.profile.name;
    const nextProfile: UserProfile = {
      ...state.profile,
      ...patch,
      name: nextName,
      neighborhood:
        patch.neighborhood !== undefined
          ? patch.neighborhood.trim() || state.profile.neighborhood
          : state.profile.neighborhood,
      vibeBio:
        patch.vibeBio !== undefined
          ? patch.vibeBio.trim() || state.profile.vibeBio
          : state.profile.vibeBio,
      avatarInitials: getInitials(nextName),
    };
    state.profile = nextProfile;

    // Keep user's hosted tables and active requests synchronized with profile identity
    for (const table of state.tables) {
      if (table.host.id === nextProfile.id) {
        table.host.name = nextProfile.name;
        table.host.age = nextProfile.age;
        table.host.vibeBio = nextProfile.vibeBio;
        table.host.avatarInitials = nextProfile.avatarInitials;
      }
      for (const participant of table.participants) {
        if (participant.id === nextProfile.id) {
          participant.name = nextProfile.name;
          participant.avatarInitials = nextProfile.avatarInitials;
        }
      }
    }
    for (const req of state.requests) {
      if (req.requesterId === nextProfile.id) {
        req.requesterName = nextProfile.name;
        req.requesterAge = nextProfile.age;
        req.requesterVibe = nextProfile.vibeBio;
        req.avatarInitials = nextProfile.avatarInitials;
      }
    }

    this.writeState(state);
    return structuredClone(nextProfile);
  }

  async resetDemo(): Promise<OpenSeatSnapshot> {
    const seed = createSeedSnapshot();
    this.writeState(seed);
    return structuredClone(seed);
  }
}

export function createTableService(): TableService {
  // Swap MockTableService for SupabaseTableService here when connecting backend.
  return new MockTableService();
}
