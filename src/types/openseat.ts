export type TableVibe =
  | 'Games & Drinks'
  | 'Food & Late Night'
  | 'Coffee & Walk'
  | 'Live & Local'
  | 'Active & Casual';

export type TableIntent =
  | 'Dating / 1-on-1'
  | 'Friends & Group Hangouts'
  | 'Either — Open to vibe';

export type TableCategory =
  | 'Coffee & Café'
  | 'Active / Sports'
  | 'Food & Drinks'
  | 'Games & Trivia'
  | 'Music & Events'
  | 'Chill Walk';

export type LocationStatus =
  | 'idle'
  | 'requesting'
  | 'granted'
  | 'denied'
  | 'unavailable'
  | 'error';

export interface GeoCoords {
  lat: number;
  lng: number;
  updatedAt?: string;
}

export interface NearbyVenue {
  id: string;
  name: string;
  kind: 'cafe' | 'bar' | 'pub' | 'bowling_alley' | 'park';
  lat: number;
  lng: number;
  area?: string;
}

export interface UserLocationState {
  status: LocationStatus;
  coords: GeoCoords | null;
  manualArea: string | null;
  dismissedPrompt?: boolean;
  errorMessage?: string | null;
}

export type FilterDistanceRadius = '2 km' | '5 km' | '10 km' | '25 km+' | 'Any';
export type FilterIntent = 'All' | TableIntent;
export type FilterGroupFormat =
  | 'Any'
  | '1-on-1'
  | 'Small group (3–4)'
  | 'Larger group (5+)'
  | '+1 Welcome only';
export type FilterTiming =
  | 'Any time'
  | 'Tonight'
  | 'Tomorrow'
  | 'This weekend';
export type DiscoverSortBy = 'Nearest' | 'Soonest' | 'Most open seats';

export interface DiscoverPreferences {
  distanceRadius: FilterDistanceRadius;
  intent: FilterIntent;
  categories: TableCategory[];
  groupFormat: FilterGroupFormat;
  timing: FilterTiming;
  sortBy: DiscoverSortBy;
}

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
  category: TableCategory;
  intent: TableIntent;
  lat: number;
  lng: number;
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
  isGeneratedLocal?: boolean;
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
  preferences: DiscoverPreferences;
  location: UserLocationState;
}

export interface CreateTableInput {
  title: string;
  vibe: TableVibe;
  category?: TableCategory;
  intent?: TableIntent;
  lat?: number;
  lng?: number;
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
