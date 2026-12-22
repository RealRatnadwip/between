export type MomentKind = 'text' | 'photo' | 'song' | 'note';

export type SameMomentStatus = 'open' | 'ready' | 'revealed';

export type MemorySourceType = 'moment' | 'same_moment' | 'capsule' | 'manual';

export interface UserSummary {
  id: string;
  email?: string;
  displayName: string;
  timezone: string;
}

export interface SpaceSummary {
  id: string;
  name: string;
  inviteCode: string;
  memberCount: number;
  members: Array<{
    id: string;
    displayName: string;
    /** Nickname given TO this member BY their partner (null if unset). */
    nickname?: string | null;
    role: 'creator' | 'partner';
    timezone?: string;
    joinedAt: string;
  }>;
  createdAt: string;
}

export interface SpaceInvitePreview {
  inviteCode: string;
  spaceName: string;
  creatorName: string;
  memberCount: number;
  isFull: boolean;
}

export interface MomentItem {
  id: string;
  spaceId: string;
  authorId: string;
  authorName: string;
  kind: MomentKind;
  body: string;
  mediaUrl?: string | null;
  songTitle?: string | null;
  songArtist?: string | null;
  songUrl?: string | null;
  moodLabel?: string | null;
  savedAsMemory: boolean;
  isSeeded?: boolean;
  createdAt: string;
}

export interface SameMomentPromptOption {
  id: string;
  promptText: string;
  category: string;
}

export interface SameMomentResponseView {
  authorId: string;
  authorName: string;
  submitted: true;
  /** Only populated when status === 'revealed', or when it belongs to the viewing user. */
  body: string | null;
  createdAt: string;
}

export interface SameMomentSession {
  id: string;
  spaceId: string;
  promptText: string;
  status: SameMomentStatus;
  responses: SameMomentResponseView[];
  revealedAt?: string | null;
  savedAsMemory: boolean;
  isSeeded?: boolean;
  createdAt: string;
}

export interface MemoryItem {
  id: string;
  spaceId: string;
  sourceType: MemorySourceType;
  sourceId?: string | null;
  title: string;
  body: string;
  partnerBody?: string | null;
  authorLabel?: string | null;
  partnerLabel?: string | null;
  mediaUrl?: string | null;
  memoryDate: string;
  isSeeded?: boolean;
  createdAt: string;
}

export interface CapsuleItem {
  id: string;
  spaceId: string;
  authorId: string;
  authorName: string;
  title: string;
  /** Strictly null on server when locked and viewer is not allowed to see it yet. */
  body: string | null;
  openAt: string;
  openedAt?: string | null;
  isLocked: boolean;
  canOpen: boolean;
  isAuthor: boolean;
  isSeeded?: boolean;
  createdAt: string;
}

export type WorldObjectKey = 'mug' | 'postcard' | 'record' | 'lamp' | 'plant' | 'book';

export interface SharedObjectItem {
  id: string;
  spaceId: string;
  objectKey: WorldObjectKey;
  title: string;
  note: string;
  linkedMemoryId?: string | null;
  linkedMomentId?: string | null;
  addedByName?: string | null;
  isSeeded?: boolean;
  createdAt: string;
}

export interface SpaceOverviewPayload {
  user: UserSummary;
  space: SpaceSummary | null;
  moments: MomentItem[];
  sameMomentPrompts: SameMomentPromptOption[];
  sameMomentSessions: SameMomentSession[];
  memories: MemoryItem[];
  capsules: CapsuleItem[];
  sharedObjects: SharedObjectItem[];
}

export interface PartnerListeningState {
  userId: string;
  name: string;
  connected: boolean;
  displayName: string | null;
  isPlaying: boolean;
  title: string | null;
  artist: string | null;
  album: string | null;
  albumArtUrl: string | null;
  trackUrl: string | null;
  playedAt: string | null;
  progressMs: number | null;
  durationMs: number | null;
  isSample?: boolean;
}

export interface SpotifyListeningPayload {
  configured: boolean;
  self: PartnerListeningState;
  partner: PartnerListeningState | null;
}

export interface SpotifyStatusPayload {
  configured: boolean;
  redirectUri: string;
  selfConnected: boolean;
  partnerConnected: boolean;
}

export type CoachingTone = 'warm' | 'balanced' | 'direct';
export type MemoryMode = 'off' | 'standard' | 'infinity';

export interface CoachPreferences {
  defaultSaveMemory: boolean;
  memoryMode: MemoryMode;
  coachingTone: CoachingTone;
  readMoments: boolean;
  readSameMoment: boolean;
  walkthroughSeen: boolean;
  dailyTurnsUsed: number;
  dailyTurnsLimit: number;
  compactedSummary?: string | null;
}

export interface CoachMemoryItem {
  id: string;
  content: string;
  sourceTag: string;
  createdAt: string;
}

export interface CoachStatusPayload {
  configured: boolean;
  preferences: CoachPreferences;
  memoryCount: number;
}

export interface CoachChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  savedMemoryNote?: string | null;
  createdAt: string;
}
