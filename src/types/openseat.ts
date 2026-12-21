export type TableVibe =
  | 'Games & Drinks'
  | 'Food & Late Night'
  | 'Coffee & Walk'
  | 'Live & Local'
  | 'Active & Casual';

export type SeatStatus = 'Pending' | 'Claimed' | 'Seated' | 'Declined';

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
  isTonight: boolean;
  neighborhood: string;
  venueHint: string;
  openSeatsTotal: number;
  openSeatsRemaining: number;
  isGroupFirst: boolean;
  plusOneWelcome: boolean;
  instantClaim?: boolean;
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
  note?: string;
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
}

export interface CreateTableInput {
  title: string;
  vibe: TableVibe;
  dateTimeLabel: string;
  isTonight: boolean;
  neighborhood: string;
  venueHint?: string;
  openSeatsTotal: number;
  plusOneWelcome: boolean;
  hostFriendName?: string;
  instantClaim?: boolean;
}

export interface RequestSeatInput {
  tableId: string;
  note?: string;
  bringingPlusOne?: string | null;
}
