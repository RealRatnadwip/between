import type {
  CapsuleItem,
  MemoryItem,
  MomentItem,
  MomentKind,
  SameMomentPromptOption,
  SameMomentSession,
  SharedObjectItem,
  SpaceSummary,
  UserSummary,
  WorldObjectKey,
} from '@/types/between';

const STORAGE_KEY = 'between_demo_state_v1';

export interface DemoRawResponse {
  authorId: string;
  authorName: string;
  body: string;
  createdAt: string;
}

export interface DemoRawSession {
  id: string;
  spaceId: string;
  promptText: string;
  status: 'open' | 'ready' | 'revealed';
  responses: DemoRawResponse[];
  revealedAt?: string | null;
  savedAsMemory: boolean;
  isSeeded?: boolean;
  createdAt: string;
}

export interface DemoRawCapsule {
  id: string;
  spaceId: string;
  authorId: string;
  authorName: string;
  title: string;
  body: string;
  openAt: string;
  openedAt?: string | null;
  isSeeded?: boolean;
  createdAt: string;
}

export interface DemoState {
  activePartnerId: 'demo-alex' | 'demo-sam';
  space: SpaceSummary;
  moments: MomentItem[];
  prompts: SameMomentPromptOption[];
  sameMomentSessions: DemoRawSession[];
  memories: MemoryItem[];
  capsules: DemoRawCapsule[];
  sharedObjects: SharedObjectItem[];
}

export const DEMO_PARTNERS: Record<'demo-alex' | 'demo-sam', UserSummary> = {
  'demo-alex': {
    id: 'demo-alex',
    displayName: 'Alex',
    timezone: 'Europe/London',
  },
  'demo-sam': {
    id: 'demo-sam',
    displayName: 'Sam',
    timezone: 'America/New_York',
  },
};

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 3600_000).toISOString();
}

function daysAgo(days: number): string {
  return new Date(Date.now() - days * 86400_000).toISOString();
}

function daysFromNow(days: number): string {
  return new Date(Date.now() + days * 86400_000).toISOString();
}

export function createSeedDemoState(): DemoState {
  const spaceId = 'demo-space-alex-sam';
  return {
    activePartnerId: 'demo-alex',
    space: {
      id: spaceId,
      name: 'alex & sam · sample space',
      inviteCode: 'DEMO-2026',
      memberCount: 2,
      members: [
        {
          id: 'demo-alex',
          displayName: 'Alex',
          role: 'creator',
          timezone: 'Europe/London',
          joinedAt: daysAgo(48),
        },
        {
          id: 'demo-sam',
          displayName: 'Sam',
          role: 'partner',
          timezone: 'America/New_York',
          joinedAt: daysAgo(48),
        },
      ],
      createdAt: daysAgo(48),
    },
    prompts: [
      {
        id: 'p-sky',
        promptText: 'what did the sky look like where you were today?',
        category: 'ordinary',
      },
      {
        id: 'p-smile',
        promptText: 'what is one tiny thing that made you smile?',
        category: 'small',
      },
      {
        id: 'p-reminded',
        promptText: 'what reminded you of me today?',
        category: 'quiet',
      },
      {
        id: 'p-three-words',
        promptText: 'describe your day using three words.',
        category: 'ordinary',
      },
      {
        id: 'p-together',
        promptText: 'if we were together right now, what would we be doing?',
        category: 'distance',
      },
    ],
    moments: [
      {
        id: 'dm-1',
        spaceId,
        authorId: 'demo-sam',
        authorName: 'Sam',
        kind: 'photo',
        body: 'saw a little dog sleeping outside the bookstore. thought you would like him.',
        mediaUrl: '/images/bookstore-corner.jpg',
        moodLabel: 'afternoon walk',
        savedAsMemory: true,
        isSeeded: true,
        createdAt: hoursAgo(3),
      },
      {
        id: 'dm-2',
        spaceId,
        authorId: 'demo-alex',
        authorName: 'Alex',
        kind: 'note',
        body: 'the tea was terrible today but the weather was nice.',
        moodLabel: 'kitchen window',
        savedAsMemory: false,
        isSeeded: true,
        createdAt: hoursAgo(6),
      },
      {
        id: 'dm-3',
        spaceId,
        authorId: 'demo-sam',
        authorName: 'Sam',
        kind: 'song',
        body: 'this song sounds like the kind of evening we would enjoy together.',
        songTitle: 'Slow Afternoon',
        songArtist: 'Harbor Tapes',
        songUrl: 'https://open.spotify.com/search/slow%20afternoon',
        moodLabel: 'walk home',
        savedAsMemory: false,
        isSeeded: true,
        createdAt: daysAgo(1),
      },
      {
        id: 'dm-4',
        spaceId,
        authorId: 'demo-alex',
        authorName: 'Alex',
        kind: 'photo',
        body: 'quiet morning light hit the notebook just right before the meeting started.',
        mediaUrl: '/images/tea-window.jpg',
        moodLabel: '09:15',
        savedAsMemory: true,
        isSeeded: true,
        createdAt: daysAgo(2),
      },
    ],
    sameMomentSessions: [
      {
        id: 'dsm-active',
        spaceId,
        promptText: 'what did the sky look like where you were today?',
        status: 'open',
        responses: [],
        revealedAt: null,
        savedAsMemory: false,
        isSeeded: true,
        createdAt: hoursAgo(1),
      },
      {
        id: 'dsm-ready-example',
        spaceId,
        promptText: 'if we were together right now, what would we be doing?',
        status: 'revealed',
        responses: [
          {
            authorId: 'demo-alex',
            authorName: 'Alex',
            body: 'sitting by the open window splitting a loaf of sourdough and pretending to read.',
            createdAt: daysAgo(3),
          },
          {
            authorId: 'demo-sam',
            authorName: 'Sam',
            body: 'slow walk with no destination, stealing the warm side of your coat.',
            createdAt: daysAgo(3),
          },
        ],
        revealedAt: daysAgo(3),
        savedAsMemory: true,
        isSeeded: true,
        createdAt: daysAgo(3),
      },
    ],
    memories: [
      {
        id: 'dmem-1',
        spaceId,
        sourceType: 'same_moment',
        sourceId: 'dsm-ready-example',
        title: 'if we were together right now, what would we be doing?',
        body: 'sitting by the open window splitting a loaf of sourdough and pretending to read.',
        partnerBody: 'slow walk with no destination, stealing the warm side of your coat.',
        authorLabel: 'Alex',
        partnerLabel: 'Sam',
        memoryDate: daysAgo(3).slice(0, 10),
        isSeeded: true,
        createdAt: daysAgo(3),
      },
      {
        id: 'dmem-2',
        spaceId,
        sourceType: 'moment',
        sourceId: 'dm-1',
        title: 'the sleepy bookstore dog',
        body: 'saw a little dog sleeping outside the bookstore. thought you would like him.',
        authorLabel: 'Sam',
        mediaUrl: '/images/bookstore-corner.jpg',
        memoryDate: daysAgo(1).slice(0, 10),
        isSeeded: true,
        createdAt: daysAgo(1),
      },
      {
        id: 'dmem-3',
        spaceId,
        sourceType: 'moment',
        sourceId: 'dm-4',
        title: 'slow tea before nine',
        body: 'quiet morning light hit the notebook just right before the meeting started.',
        authorLabel: 'Alex',
        mediaUrl: '/images/tea-window.jpg',
        memoryDate: daysAgo(2).slice(0, 10),
        isSeeded: true,
        createdAt: daysAgo(2),
      },
      {
        id: 'dmem-4',
        spaceId,
        sourceType: 'manual',
        title: 'train window dusk',
        body: 'the sky turned pale grey-pink between stations and we both watched it from different cities.',
        authorLabel: 'Alex',
        partnerLabel: 'Sam',
        mediaUrl: '/images/sky-window.jpg',
        memoryDate: daysAgo(9).slice(0, 10),
        isSeeded: true,
        createdAt: daysAgo(9),
      },
    ],
    capsules: [
      {
        id: 'dcap-locked',
        spaceId,
        authorId: 'demo-sam',
        authorName: 'Sam',
        title: 'open on our next rainy Sunday',
        body: 'Make two cups of the good tea, put on the quiet record, and read the folded postcard in my coat pocket.',
        openAt: daysFromNow(12),
        openedAt: null,
        isSeeded: true,
        createdAt: daysAgo(4),
      },
      {
        id: 'dcap-ready',
        spaceId,
        authorId: 'demo-alex',
        authorName: 'Alex',
        title: 'a note for when the week feels long',
        body: 'Even on the loud days when we only trade three lines, I still picture telling you the ridiculous part first.',
        openAt: daysAgo(1),
        openedAt: null,
        isSeeded: true,
        createdAt: daysAgo(10),
      },
    ],
    sharedObjects: [
      {
        id: 'dobj-1',
        spaceId,
        objectKey: 'mug',
        title: 'morning mugs',
        note: 'the chipped ceramic one stays on the left side of the sill until you are back.',
        linkedMemoryId: 'dmem-3',
        addedByName: 'Alex',
        isSeeded: true,
        createdAt: daysAgo(20),
      },
      {
        id: 'dobj-2',
        spaceId,
        objectKey: 'postcard',
        title: 'train ticket & postcard',
        note: 'pale grey-pink dusk between stations, kept for the day we share the same skyline.',
        linkedMemoryId: 'dmem-4',
        addedByName: 'Sam',
        isSeeded: true,
        createdAt: daysAgo(14),
      },
      {
        id: 'dobj-3',
        spaceId,
        objectKey: 'record',
        title: 'slow afternoon vinyl',
        note: 'the soundtrack for dishes, rain, and quiet Sunday kitchens.',
        linkedMomentId: 'dm-3',
        addedByName: 'Sam',
        isSeeded: true,
        createdAt: daysAgo(6),
      },
      {
        id: 'dobj-4',
        spaceId,
        objectKey: 'book',
        title: 'bookstore corner',
        note: 'where the sleepy dog guards the paperback shelf.',
        linkedMemoryId: 'dmem-2',
        addedByName: 'Alex',
        isSeeded: true,
        createdAt: daysAgo(2),
      },
    ],
  };
}

export function loadDemoState(): DemoState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedDemoState();
    const parsed = JSON.parse(raw) as DemoState;
    if (!parsed || !parsed.space || !Array.isArray(parsed.moments)) {
      return createSeedDemoState();
    }
    return parsed;
  } catch {
    return createSeedDemoState();
  }
}

export function saveDemoState(state: DemoState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted browsing contexts.
  }
}

export function resetDemoState(): DemoState {
  const fresh = createSeedDemoState();
  saveDemoState(fresh);
  return fresh;
}

export function projectDemoSessions(
  sessions: DemoRawSession[],
  viewerId: string
): SameMomentSession[] {
  return sessions.map((s) => ({
    id: s.id,
    spaceId: s.spaceId,
    promptText: s.promptText,
    status: s.status,
    revealedAt: s.revealedAt,
    savedAsMemory: s.savedAsMemory,
    isSeeded: s.isSeeded,
    createdAt: s.createdAt,
    // Mirror the exact server privacy rule: never expose partner text before reveal.
    responses: s.responses.map((r) => ({
      authorId: r.authorId,
      authorName: r.authorName,
      submitted: true,
      body: s.status === 'revealed' || r.authorId === viewerId ? r.body : null,
      createdAt: r.createdAt,
    })),
  }));
}

export function projectDemoCapsules(
  capsules: DemoRawCapsule[],
  viewerId: string
): CapsuleItem[] {
  const now = Date.now();
  return capsules.map((c) => {
    const eligible = new Date(c.openAt).getTime() <= now;
    const isAuthor = c.authorId === viewerId;
    const isLocked = !c.openedAt && !eligible;
    return {
      id: c.id,
      spaceId: c.spaceId,
      authorId: c.authorId,
      authorName: c.authorName,
      title: c.title,
      body: c.openedAt || isAuthor ? c.body : null,
      openAt: c.openAt,
      openedAt: c.openedAt,
      isLocked,
      canOpen: eligible && !c.openedAt,
      isAuthor,
      isSeeded: c.isSeeded,
      createdAt: c.createdAt,
    };
  });
}

export function createDemoMoment(
  state: DemoState,
  payload: {
    kind: MomentKind;
    body: string;
    mediaUrl?: string;
    songTitle?: string;
    songArtist?: string;
    songUrl?: string;
    moodLabel?: string;
  }
): DemoState {
  const author = DEMO_PARTNERS[state.activePartnerId];
  const item: MomentItem = {
    id: `dm-${Date.now()}`,
    spaceId: state.space.id,
    authorId: author.id,
    authorName: author.displayName,
    kind: payload.kind,
    body: payload.body.trim(),
    mediaUrl: payload.mediaUrl || null,
    songTitle: payload.songTitle || null,
    songArtist: payload.songArtist || null,
    songUrl: payload.songUrl || null,
    moodLabel: payload.moodLabel || 'just left',
    savedAsMemory: false,
    isSeeded: false,
    createdAt: new Date().toISOString(),
  };
  return { ...state, moments: [item, ...state.moments] };
}

export function createDemoObject(
  state: DemoState,
  payload: {
    objectKey: WorldObjectKey;
    title: string;
    note: string;
    linkedMemoryId?: string;
    linkedMomentId?: string;
  }
): DemoState {
  const author = DEMO_PARTNERS[state.activePartnerId];
  const next: SharedObjectItem = {
    id: `dobj-${Date.now()}`,
    spaceId: state.space.id,
    objectKey: payload.objectKey,
    title: payload.title.trim(),
    note: payload.note.trim(),
    linkedMemoryId: payload.linkedMemoryId || null,
    linkedMomentId: payload.linkedMomentId || null,
    addedByName: author.displayName,
    isSeeded: false,
    createdAt: new Date().toISOString(),
  };
  return { ...state, sharedObjects: [...state.sharedObjects, next] };
}
