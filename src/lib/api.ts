import type {
  CoachMemoryItem,
  CoachPreferences,
  CoachStatusPayload,
  CoachingTone,
  MemoryMode,
  MomentKind,
  SpaceInvitePreview,
  SpaceOverviewPayload,
  SpaceSummary,
  SpotifyListeningPayload,
  SpotifyStatusPayload,
  UserSummary,
  WorldObjectKey,
} from '@/types/between';

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function requestJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`/api${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      'content-type': 'application/json',
      ...(init.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      data?.error || 'Something went wrong. Please try again.',
      res.status,
      data?.code
    );
  }
  return data as T;
}

export const api = {
  health() {
    return requestJson<{ ok: boolean; databaseConfigured: boolean; demoAvailable: boolean }>(
      '/health'
    );
  },

  signup(payload: {
    email: string;
    displayName: string;
    password: string;
    timezone?: string;
    inviteCode?: string;
  }) {
    return requestJson<{ user: UserSummary; joinedSpace?: boolean }>('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload: { email: string; password: string; inviteCode?: string }) {
    return requestJson<{ user: UserSummary; joinedSpace?: boolean }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  logout() {
    return requestJson<{ ok: boolean }>('/auth/logout', { method: 'POST' });
  },

  me() {
    return requestJson<{ user: UserSummary; space: SpaceSummary | null }>('/auth/me');
  },

  previewInvite(code: string) {
    return requestJson<{ invite: SpaceInvitePreview }>(
      `/spaces/invite/${encodeURIComponent(code)}`
    );
  },

  getOverview() {
    return requestJson<SpaceOverviewPayload>('/space/overview');
  },

  createSpace(name: string) {
    return requestJson<SpaceOverviewPayload>('/spaces', {
      method: 'POST',
      body: JSON.stringify({ name }),
    });
  },

  renameSpace(name: string) {
    return requestJson<SpaceOverviewPayload>('/spaces', {
      method: 'PATCH',
      body: JSON.stringify({ name }),
    });
  },

  setPartnerNickname(nickname: string | null) {
    return requestJson<SpaceOverviewPayload>('/spaces/partner-nickname', {
      method: 'PATCH',
      body: JSON.stringify({ nickname }),
    });
  },

  joinSpace(inviteCode: string) {
    return requestJson<SpaceOverviewPayload>('/spaces/join', {
      method: 'POST',
      body: JSON.stringify({ inviteCode }),
    });
  },

  createMoment(payload: {
    kind: MomentKind;
    body: string;
    mediaUrl?: string;
    songTitle?: string;
    songArtist?: string;
    songUrl?: string;
    moodLabel?: string;
  }) {
    return requestJson<{ moment: unknown }>('/moments', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  saveMomentAsMemory(momentId: string, title?: string) {
    return requestJson<SpaceOverviewPayload>(`/moments/${momentId}/save-memory`, {
      method: 'POST',
      body: JSON.stringify({ title }),
    });
  },

  createSameMomentSession(payload: { promptId?: string; promptText?: string }) {
    return requestJson<SpaceOverviewPayload>('/same-moment/sessions', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  respondToSameMoment(sessionId: string, body: string) {
    return requestJson<SpaceOverviewPayload>(`/same-moment/sessions/${sessionId}/respond`, {
      method: 'POST',
      body: JSON.stringify({ body }),
    });
  },

  revealSameMoment(sessionId: string) {
    return requestJson<SpaceOverviewPayload>(`/same-moment/sessions/${sessionId}/reveal`, {
      method: 'POST',
    });
  },

  saveSameMomentAsMemory(sessionId: string) {
    return requestJson<SpaceOverviewPayload>(`/same-moment/sessions/${sessionId}/save-memory`, {
      method: 'POST',
    });
  },

  createCapsule(payload: { title: string; body: string; openAt: string }) {
    return requestJson<SpaceOverviewPayload>('/capsules', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  openCapsule(capsuleId: string) {
    return requestJson<SpaceOverviewPayload>(`/capsules/${capsuleId}/open`, {
      method: 'POST',
    });
  },

  addSharedObject(payload: {
    objectKey: WorldObjectKey;
    title: string;
    note: string;
    linkedMemoryId?: string;
    linkedMomentId?: string;
  }) {
    return requestJson<SpaceOverviewPayload>('/shared-objects', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  deleteSharedObject(objectId: string) {
    return requestJson<SpaceOverviewPayload>(`/shared-objects/${objectId}`, {
      method: 'DELETE',
    });
  },

  spotifyStatus() {
    return requestJson<SpotifyStatusPayload>('/spotify/status');
  },

  spotifyListening() {
    return requestJson<SpotifyListeningPayload>('/spotify/listening');
  },

  spotifyDisconnect() {
    return requestJson<{ ok: boolean }>('/spotify/disconnect', { method: 'POST' });
  },

  uploadMedia(payload: { dataBase64: string; mimeType: string }) {
    return requestJson<{ id: string; url: string; mimeType: string; sizeBytes: number }>(
      '/media',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
  },

  leaveSpace() {
    return requestJson<SpaceOverviewPayload>('/spaces/leave', { method: 'POST' });
  },

  deleteSpace() {
    return requestJson<SpaceOverviewPayload>('/spaces', { method: 'DELETE' });
  },

  updateTimezone(timezone: string) {
    return requestJson<SpaceOverviewPayload>('/account/timezone', {
      method: 'PATCH',
      body: JSON.stringify({ timezone }),
    });
  },

  deleteAccount(password: string) {
    return requestJson<{ ok: boolean }>('/account', {
      method: 'DELETE',
      body: JSON.stringify({ password }),
    });
  },

  coachStatus() {
    return requestJson<CoachStatusPayload>('/coach/status');
  },

  coachUpdatePreferences(payload: {
    defaultSaveMemory?: boolean;
    memoryMode?: MemoryMode;
    coachingTone?: CoachingTone;
    readMoments?: boolean;
    readSameMoment?: boolean;
    walkthroughSeen?: boolean;
  }) {
    return requestJson<{ ok: boolean; preferences: CoachPreferences }>('/coach/preferences', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  coachMemories() {
    return requestJson<{ memories: CoachMemoryItem[] }>('/coach/memories');
  },

  coachAddMemory(content: string) {
    return requestJson<{ memory: CoachMemoryItem }>('/coach/memories', {
      method: 'POST',
      body: JSON.stringify({ content }),
    });
  },

  coachDeleteMemory(memoryId: string) {
    return requestJson<{ ok: boolean }>(`/coach/memories/${memoryId}`, {
      method: 'DELETE',
    });
  },

  coachClearMemories() {
    return requestJson<{ ok: boolean }>('/coach/memories', {
      method: 'DELETE',
    });
  },
};
