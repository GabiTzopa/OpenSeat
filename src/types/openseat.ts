export type TableVibe =
  | 'Games & Drinks'
  | 'Food & Late Night'
  | 'Coffee & Walk'
  | 'Live & Local'
  | 'Active & Casual';

export type SeatStatus = 'Pending' | 'Claimed' | 'Seated' | 'Declined';

export type AttendanceOutcome = 'showed_up' | 'no_show';

export interface ReliabilityStats {
  attendedCount: number;
  totalCount: number;
}

export interface PlusOneCompanion {
  name: string;
  relation: string;
}

export interface UserProfile {
  id: string;
  name: string;
  age: number;
  neighborhood: string;
  vibeBio: string;
  avatarInitials: string;
  avatarColor: string;
  plusOneDefault: PlusOneCompanion | null;
  reliability: ReliabilityStats;
}

export interface TableParticipant {
  id: string;
  name: string;
  avatarInitials: string;
  avatarColor: string;
  role: 'host' | 'guest';
  plusOne?: string;
}

export interface TableHost {
  id: string;
  name: string;
  age: number;
  vibeBio: string;
  avatarInitials: string;
  avatarColor: string;
  reliability?: ReliabilityStats;
  friendJoining?: {
    name: string;
    note: string;
  } | null;
}

export interface TableListing {
  id: string;
  title: string;
  vibe: TableVibe;
  dateTimeLabel: string;
  startsAt: string;
  isTonight: boolean;
  isEnded?: boolean;
  neighborhood: string;
  venueHint: string;
  publicVenue: boolean;
  icebreakerPrompt?: string;
  openSeatsTotal: number;
  openSeatsRemaining: number;
  isGroupFirst: boolean;
  plusOneWelcome: boolean;
  instantClaim?: boolean;
  isPrivateOneOnOne?: boolean;
  attendanceByGuest?: Record<string, AttendanceOutcome>;
  host: TableHost;
  participants: TableParticipant[];
  createdAt: string;
}

export interface SeatRequest {
  id: string;
  tableId: string;
  requesterId: string;
  requesterName: string;
  requesterAge: number;
  requesterVibe: string;
  avatarInitials: string;
  avatarColor: string;
  requesterReliability?: ReliabilityStats;
  icebreakerPrompt?: string;
  note?: string;
  friendVouch?: string;
  bringingPlusOne?: string | null;
  seatsRequested: 1 | 2;
  status: SeatStatus;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  tableId: string;
  senderId: string;
  senderName: string;
  avatarInitials: string;
  text: string;
  timestampLabel: string;
  isSystem?: boolean;
}

export interface OpenSeatSnapshot {
  profile: UserProfile;
  tables: TableListing[];
  requests: SeatRequest[];
  messagesByTable: Record<string, ChatMessage[]>;
  nextRoundPicksByTable: Record<string, string[]>;
  mutualNextRoundByTable: Record<string, string[]>;
}

export interface CreateTableInput {
  title: string;
  vibe: TableVibe;
  dateTimeLabel: string;
  startsAt?: string;
  isTonight: boolean;
  neighborhood: string;
  venueHint?: string;
  publicVenue?: boolean;
  icebreakerPrompt?: string;
  openSeatsTotal: number;
  plusOneWelcome: boolean;
  hostFriendName?: string;
  instantClaim?: boolean;
}

export interface RequestSeatInput {
  tableId: string;
  note?: string;
  friendVouch?: string;
  bringingPlusOne?: string | null;
}
