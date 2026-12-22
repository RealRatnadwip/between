import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowUp,
  Bookmark,
  BookmarkCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Infinity as InfinityIcon,
  Lock,
  Plus,
  RotateCcw,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { UniosBird } from '@/components/UniosBird';
import { api } from '@/lib/api';
import type {
  CoachChatMessage,
  CoachMemoryItem,
  CoachPreferences,
  CoachingTone,
  MemoryMode,
  UserSummary,
} from '@/types/between';

interface UniosPanelProps {
  open: boolean;
  onClose: () => void;
  user: UserSummary;
  isDemo?: boolean;
  externalPrefs?: CoachPreferences;
  onExternalPrefsChange?: (next: CoachPreferences) => void;
  onReplayStory?: () => void;
  onIntroComplete?: () => void;
}

const DEFAULT_PREFS: CoachPreferences = {
  defaultSaveMemory: true,
  memoryMode: 'standard',
  coachingTone: 'balanced',
  readMoments: false,
  readSameMoment: false,
  walkthroughSeen: false,
  dailyTurnsUsed: 0,
  dailyTurnsLimit: 100,
  compactedSummary: null,
};

const STARTERS = [
  'Help me reply calmly after a tense text',
  'I feel a bit distant lately — what should I say?',
  'Plan a thoughtful check-in for tonight',
];

const TONE_OPTIONS: Array<{ key: CoachingTone; label: string; hint: string }> = [
  { key: 'warm', label: 'warm', hint: 'soft & reassuring' },
  { key: 'balanced', label: 'balanced', hint: 'calm & grounded' },
  { key: 'direct', label: 'direct', hint: 'clear & honest' },
];

const MEMORY_MODES: Array<{ key: MemoryMode; label: string; hint: string }> = [
  { key: 'off', label: 'off', hint: 'Forget after this chat closes.' },
  {
    key: 'standard',
    label: 'standard',
    hint: 'Keep your latest 40 short notes privately.',
  },
  {
    key: 'infinity',
    label: 'till infinity',
    hint: 'Save every detail forever — unios compacts older notes automatically so replies stay fast.',
  },
];

// Each tone transforms the entire unios panel into that user's own bird & paper theme.
const TONE_THEME_VARS: Record<
  CoachingTone,
  { bg: string; surface: string; border: string; accent: string; accentWash: string; ink: string }
> = {
  warm: {
    bg: '#fbf5f3',
    surface: '#fffcfb',
    border: '#e7d4ce',
    accent: '#9e4738',
    accentWash: '#f5e4de',
    ink: '#311f1b',
  },
  balanced: {
    bg: '#faf9f6',
    surface: '#ffffff',
    border: '#e4dfd5',
    accent: '#1f1e1c',
    accentWash: '#f1efe9',
    ink: '#1f1e1c',
  },
  direct: {
    bg: '#f3f6f2',
    surface: '#fbfdfb',
    border: '#d2dcd1',
    accent: '#394b38',
    accentWash: '#e4ece3',
    ink: '#1d261d',
  },
};

function getChatStorageKey(userId: string) {
  return `between:unios:chat:${userId}`;
}
function getDemoPrefsKey(userId: string) {
  return `between:unios:demo-prefs:${userId}`;
}
function getDemoMemoriesKey(userId: string) {
  return `between:unios:demo-memories:${userId}`;
}

function loadLocalMessages(userId: string): CoachChatMessage[] {
  try {
    const raw = window.localStorage.getItem(getChatStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(-40) : [];
  } catch {
    return [];
  }
}

function saveLocalMessages(userId: string, messages: CoachChatMessage[]) {
  try {
    window.localStorage.setItem(getChatStorageKey(userId), JSON.stringify(messages.slice(-40)));
  } catch {
    // Ignore storage quota errors cleanly.
  }
}

function buildDemoReply(prompt: string, tone: CoachingTone): string {
  const opener =
    tone === 'warm'
      ? 'It makes total sense that you paused to think this through before replying.'
      : tone === 'direct'
      ? 'Here is the clearest way to look at this without overthinking it.'
      : 'Let us slow this down for a moment and look at both sides calmly.';

  return [
    opener,
    '',
    '**What might be happening:** Distance or friction often comes from unspoken expectations rather than a lack of care — especially when you both are tired.',
    '',
    '**One next step:** Pick one concrete moment to reconnect (a 10-minute voice note or call tonight) instead of trying to solve everything over text.',
    '',
    `**Try saying:** *"Hey, I care about us and I noticed things felt a little tense about ${prompt
      .toLowerCase()
      .slice(0, 38)}. Can we talk calmly for ten minutes later?"*`,
  ].join('\n');
}

function renderInlineMarkdown(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-medium text-ink">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return (
        <em key={idx} className="italic text-ink-soft">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={idx} className="font-mono text-[12px] bg-paper-soft px-1 py-0.5 rounded-[2px]">
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function renderQuietMarkdown(text: string) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 text-[13.5px] leading-[1.6]">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1" />;

        // Headings: #, ##, ###
        const headingMatch = trimmed.match(/^#{1,4}\s+(.+)$/);
        if (headingMatch) {
          return (
            <p key={i} className="pt-1 font-serif text-[16.5px] leading-snug text-ink">
              {renderInlineMarkdown(headingMatch[1])}
            </p>
          );
        }

        // Blockquotes: > quote text
        if (trimmed.startsWith('> ')) {
          return (
            <blockquote
              key={i}
              className="pl-3 pr-2 py-1.5 border-l-2 border-ink/20 bg-paper-warm/70 italic text-ink rounded-r-[3px]"
            >
              {renderInlineMarkdown(trimmed.slice(2))}
            </blockquote>
          );
        }

        // Unordered bullets: - item or * item
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          return (
            <p key={i} className="pl-3 relative">
              <span className="absolute left-0 text-ink-faint">·</span>
              {renderInlineMarkdown(trimmed.slice(2))}
            </p>
          );
        }

        return <p key={i}>{renderInlineMarkdown(line)}</p>;
      })}
    </div>
  );
}

function SpringSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="unios-btn-tactile relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border cursor-pointer"
      style={{
        backgroundColor: checked ? 'var(--unios-accent)' : 'transparent',
        borderColor: checked ? 'var(--unios-accent)' : 'var(--unios-border)',
      }}
    >
      <span
        className="inline-block h-4 w-4 rounded-full transition-transform duration-300 ease-out"
        style={{
          backgroundColor: checked ? '#faf9f6' : 'var(--unios-ink)',
          transform: checked ? 'translateX(22px)' : 'translateX(3px)',
          opacity: checked ? 1 : 0.45,
        }}
      />
    </button>
  );
}

export function UniosPanel({
  open,
  onClose,
  user,
  isDemo = false,
  externalPrefs,
  onExternalPrefsChange,
  onReplayStory,
  onIntroComplete,
}: UniosPanelProps) {
  const [view, setView] = useState<'chat' | 'memories' | 'walkthrough'>('chat');
  const [walkthroughStep, setWalkthroughStep] = useState(0);
  const [prefs, setPrefs] = useState<CoachPreferences>(DEFAULT_PREFS);
  const [configured, setConfigured] = useState(true);
  const [memories, setMemories] = useState<CoachMemoryItem[]>([]);
  const [messages, setMessages] = useState<CoachChatMessage[]>(() => loadLocalMessages(user.id));
  const [input, setInput] = useState('');
  const [manualMemory, setManualMemory] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showContextBar, setShowContextBar] = useState(false);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const theme = TONE_THEME_VARS[prefs.coachingTone];
  const saveMemoryOn = prefs.memoryMode !== 'off';

  useEffect(() => {
    setMessages(loadLocalMessages(user.id));
  }, [user.id]);

  useEffect(() => {
    saveLocalMessages(user.id, messages);
  }, [user.id, messages]);

  useEffect(() => {
    if (externalPrefs) {
      setPrefs(externalPrefs);
    }
  }, [externalPrefs]);

  useEffect(() => {
    if (!open) return;
    let active = true;

    if (isDemo) {
      try {
        const storedPrefs = window.localStorage.getItem(getDemoPrefsKey(user.id));
        const nextPrefs: CoachPreferences = storedPrefs
          ? { ...DEFAULT_PREFS, ...JSON.parse(storedPrefs) }
          : { ...DEFAULT_PREFS };
        setPrefs(nextPrefs);
        onExternalPrefsChange?.(nextPrefs);
        const storedMem = window.localStorage.getItem(getDemoMemoriesKey(user.id));
        setMemories(storedMem ? JSON.parse(storedMem) : []);
      } catch {
        setPrefs(DEFAULT_PREFS);
      }
      setConfigured(true);
      return;
    }

    Promise.all([api.coachStatus(), api.coachMemories()])
      .then(([status, memRes]) => {
        if (!active) return;
        setConfigured(status.configured);
        setPrefs(status.preferences);
        onExternalPrefsChange?.(status.preferences);
        setMemories(memRes.memories || []);
      })
      .catch(() => {
        // Keep panel usable even if status call fails momentarily.
      });

    return () => {
      active = false;
    };
  }, [open, isDemo, user.id]);

  useEffect(() => {
    if (view === 'chat' && open) {
      scrollEndRef.current?.scrollIntoView({ behavior: streaming ? 'auto' : 'smooth' });
    }
  }, [messages, streaming, view, open]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  }, [input]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  function handleCopyMessage(id: string, content: string) {
    navigator.clipboard?.writeText(content).then(() => {
      setCopiedMsgId(id);
      window.setTimeout(() => {
        setCopiedMsgId((curr) => (curr === id ? null : curr));
      }, 1600);
    });
  }

  async function updatePrefs(patch: Partial<CoachPreferences>) {
    const nextMemoryMode: MemoryMode = patch.memoryMode
      ? patch.memoryMode
      : typeof patch.defaultSaveMemory === 'boolean'
      ? patch.defaultSaveMemory
        ? prefs.memoryMode === 'off'
          ? 'standard'
          : prefs.memoryMode
        : 'off'
      : prefs.memoryMode;

    const next: CoachPreferences = {
      ...prefs,
      ...patch,
      memoryMode: nextMemoryMode,
      defaultSaveMemory: nextMemoryMode !== 'off',
    };
    setPrefs(next);
    onExternalPrefsChange?.(next);

    if (isDemo) {
      try {
        window.localStorage.setItem(getDemoPrefsKey(user.id), JSON.stringify(next));
      } catch {
        // ignore
      }
      return;
    }

    try {
      const res = await api.coachUpdatePreferences({
        defaultSaveMemory: next.defaultSaveMemory,
        memoryMode: next.memoryMode,
        coachingTone: next.coachingTone,
        readMoments: next.readMoments,
        readSameMoment: next.readSameMoment,
        walkthroughSeen: patch.walkthroughSeen,
      });
      setPrefs(res.preferences);
    } catch {
      // Keep local choice visible without breaking flow.
    }
  }

  function finishWalkthrough() {
    updatePrefs({ walkthroughSeen: true });
    onIntroComplete?.();
    setView('chat');
    window.setTimeout(() => textareaRef.current?.focus(), 220);
  }

  function handleNewChat() {
    abortRef.current?.abort();
    setStreaming(false);
    setMessages([]);
    setError(null);
    try {
      window.localStorage.removeItem(getChatStorageKey(user.id));
    } catch {
      // ignore
    }
  }

  async function handleAddManualMemory(e: FormEvent) {
    e.preventDefault();
    const text = manualMemory.trim();
    if (!text) return;
    setManualMemory('');

    if (isDemo) {
      const item: CoachMemoryItem = {
        id: `dmem-${Date.now()}`,
        content: text.slice(0, 240),
        sourceTag: 'manual',
        createdAt: new Date().toISOString(),
      };
      const cap = prefs.memoryMode === 'infinity' ? 500 : 40;
      const next = [item, ...memories].slice(0, cap);
      setMemories(next);
      window.localStorage.setItem(getDemoMemoriesKey(user.id), JSON.stringify(next));
      return;
    }

    try {
      const res = await api.coachAddMemory(text);
      setMemories((prev) => [res.memory, ...prev]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save memory.');
    }
  }

  async function handleDeleteMemory(id: string) {
    const next = memories.filter((m) => m.id !== id);
    setMemories(next);
    if (isDemo) {
      window.localStorage.setItem(getDemoMemoriesKey(user.id), JSON.stringify(next));
      return;
    }
    try {
      await api.coachDeleteMemory(id);
    } catch {
      // ignore
    }
  }

  async function handleClearMemories() {
    setMemories([]);
    if (isDemo) {
      window.localStorage.removeItem(getDemoMemoriesKey(user.id));
      return;
    }
    try {
      await api.coachClearMemories();
    } catch {
      // ignore
    }
  }

  async function sendMessage(textOverride?: string) {
    const prompt = (textOverride ?? input).trim();
    if (!prompt || streaming) return;
    setInput('');
    setError(null);

    const userMsg: CoachChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: prompt,
      createdAt: new Date().toISOString(),
    };
    const assistantId = `a-${Date.now() + 1}`;
    const placeholder: CoachChatMessage = {
      id: assistantId,
      role: 'assistant',
      content: '',
      createdAt: new Date().toISOString(),
    };

    const historyForRequest = messages.slice(-10).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setMessages((prev) => [...prev, userMsg, placeholder]);
    setStreaming(true);

    if (isDemo) {
      const full = buildDemoReply(prompt, prefs.coachingTone);
      const words = full.split(' ');
      let built = '';
      for (let i = 0; i < words.length; i += 1) {
        await new Promise((r) => window.setTimeout(r, 24));
        built += (i === 0 ? '' : ' ') + words[i];
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, content: built } : m))
        );
      }
      if (saveMemoryOn && prompt.length >= 24) {
        const note = `Asked unios about: ${prompt.slice(0, 80)}`;
        const item: CoachMemoryItem = {
          id: `dmem-${Date.now()}`,
          content: note,
          sourceTag: prefs.memoryMode === 'infinity' ? 'infinity' : 'sample',
          createdAt: new Date().toISOString(),
        };
        const cap = prefs.memoryMode === 'infinity' ? 500 : 40;
        const nextMems = [item, ...memories].slice(0, cap);
        setMemories(nextMems);
        window.localStorage.setItem(getDemoMemoriesKey(user.id), JSON.stringify(nextMems));
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, savedMemoryNote: note } : m))
        );
      }
      setPrefs((p) => ({ ...p, dailyTurnsUsed: p.dailyTurnsUsed + 1 }));
      setStreaming(false);
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch('/api/coach/chat', {
        method: 'POST',
        credentials: 'include',
        headers: { 'content-type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          message: prompt,
          history: historyForRequest,
          saveMemory: saveMemoryOn,
          tone: prefs.coachingTone,
          readMoments: prefs.readMoments,
          readSameMoment: prefs.readSameMoment,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData?.error || 'Could not reach unios right now.');
      }
      if (!res.body) throw new Error('Streaming unavailable.');

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const events = buffer.split('\n\n');
        buffer = events.pop() || '';

        for (const rawEvent of events) {
          const line = rawEvent.trim();
          if (!line.startsWith('data:')) continue;
          const payload = JSON.parse(line.slice(5).trim()) as {
            type?: string;
            text?: string;
            error?: string;
            dailyTurnsUsed?: number;
            dailyTurnsLimit?: number;
            savedMemory?: CoachMemoryItem | null;
          };

          if (payload.type === 'meta' && typeof payload.dailyTurnsUsed === 'number') {
            setPrefs((prev) => ({
              ...prev,
              dailyTurnsUsed: payload.dailyTurnsUsed!,
              dailyTurnsLimit: payload.dailyTurnsLimit ?? prev.dailyTurnsLimit,
            }));
          } else if (payload.type === 'delta' && payload.text) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, content: m.content + payload.text } : m
              )
            );
          } else if (payload.type === 'done' && payload.savedMemory) {
            const mem = payload.savedMemory;
            setMemories((prev) => [mem, ...prev.filter((x) => x.id !== mem.id)]);
            setMessages((prev) =>
              prev.map((m) => (m.id === assistantId ? { ...m, savedMemoryNote: mem.content } : m))
            );
          } else if (payload.type === 'error') {
            setError(payload.error || 'Something went wrong while unios was replying.');
            setMessages((prev) => prev.filter((m) => m.id !== assistantId || m.content.length > 0));
          }
        }
      }
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        const msg = err instanceof Error ? err.message : 'Could not reach unios right now.';
        setError(msg);
        setMessages((prev) => prev.filter((m) => m.id !== assistantId || m.content.length > 0));
      }
    } finally {
      abortRef.current = null;
      setStreaming(false);
    }
  }

  function handleStop() {
    abortRef.current?.abort();
    setStreaming(false);
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end items-end md:items-stretch">
      <button
        type="button"
        aria-label="Close unios"
        onClick={onClose}
        className="unios-backdrop fixed inset-0 bg-ink/20 backdrop-blur-[1.5px] cursor-default"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="unios relationship coach"
        style={
          {
            '--unios-bg': theme.bg,
            '--unios-surface': theme.surface,
            '--unios-border': theme.border,
            '--unios-accent': theme.accent,
            '--unios-wash': theme.accentWash,
            '--unios-ink': theme.ink,
            backgroundColor: theme.bg,
            borderColor: theme.border,
          } as React.CSSProperties
        }
        className="unios-panel relative z-10 w-full md:w-[420px] h-[88dvh] md:h-dvh border-t md:border-t-0 md:border-l rounded-t-2xl md:rounded-none flex flex-col overflow-hidden shadow-2xl"
      >
        <div className="md:hidden flex justify-center pt-2 pb-1">
          <span className="w-9 h-1 rounded-full bg-line-strong" />
        </div>

        {/* Header */}
        <header
          className="px-5 py-3 border-b flex items-center justify-between gap-3 shrink-0 transition-colors duration-300"
          style={{ borderColor: theme.border, backgroundColor: theme.surface }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span style={{ color: theme.accent }}>
              <UniosBird
                size={32}
                variant={streaming ? 'thinking' : 'idle'}
                tone={prefs.coachingTone}
              />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="font-serif text-[23px] leading-none" style={{ color: theme.ink }}>
                  unios
                </h2>
                <span
                  className="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 border"
                  style={{
                    color: theme.accent,
                    backgroundColor: theme.accentWash,
                    borderColor: theme.border,
                  }}
                >
                  <Lock className="w-2.5 h-2.5" />
                  only you
                </span>
                {isDemo && (
                  <span className="text-[10px] font-mono text-ink-faint border border-line px-1.5 py-0.5">
                    sample
                  </span>
                )}
              </div>
              <p className="text-[11px] text-ink-faint mt-1 truncate">
                {prefs.memoryMode === 'infinity' ? '∞ memory' : prefs.memoryMode === 'off' ? 'ephemeral' : 'memory on'} ·{' '}
                {prefs.dailyTurnsUsed}/{prefs.dailyTurnsLimit} today
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setView((v) => (v === 'memories' ? 'chat' : 'memories'))}
              className="unios-btn-tactile px-2 py-1.5 text-[11px] border rounded-[3px] cursor-pointer"
              style={
                view === 'memories'
                  ? { backgroundColor: theme.accent, borderColor: theme.accent, color: '#faf9f6' }
                  : { borderColor: theme.border, color: theme.ink }
              }
              title="Saved memories"
            >
              memories{memories.length > 0 ? ` (${memories.length})` : ''}
            </button>
            <button
              type="button"
              onClick={handleNewChat}
              className="unios-btn-tactile p-1.5 text-ink-muted hover:text-ink cursor-pointer"
              title="New conversation"
              aria-label="New conversation"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="unios-btn-tactile p-1.5 text-ink-muted hover:text-ink cursor-pointer"
              title="Close unios"
              aria-label="Close unios"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Body */}
        {view === 'walkthrough' ? (
          <div className="flex-1 overflow-y-auto px-6 py-7 flex flex-col justify-between">
            <div key={walkthroughStep} className="unios-step space-y-5">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-mono text-ink-faint">
                  story · {walkthroughStep + 1} / 4
                </p>
                <span className="text-[11px] font-mono" style={{ color: theme.accent }}>
                  {prefs.coachingTone}
                </span>
              </div>

              {walkthroughStep === 0 && (
                <>
                  <div
                    className="py-5 flex justify-center border rounded-[4px]"
                    style={{
                      backgroundColor: theme.surface,
                      borderColor: theme.border,
                      color: theme.ink,
                    }}
                  >
                    <UniosBird size={82} variant="pair" />
                  </div>
                  <h3
                    className="editorial-heading text-[34px] leading-[1.1]"
                    style={{ color: theme.ink }}
                  >
                    Two little birds arrived in your room.
                  </h3>
                  <p className="text-sm text-ink-soft leading-relaxed">
                    One perched by your window. One perched by theirs. Each bird listens{' '}
                    <strong>only</strong> to its own person — never repeating a word, never keeping
                    a chat log on the server.
                  </p>
                  <p className="text-xs text-ink-muted leading-relaxed border-l-2 pl-3" style={{ borderColor: theme.accent }}>
                    Whenever you want help finding the right words, your bird is here.
                  </p>
                </>
              )}

              {walkthroughStep === 1 && (
                <>
                  <div className="flex justify-center py-2" style={{ color: theme.accent }}>
                    <UniosBird size={78} variant="hop" />
                  </div>
                  <h3
                    className="editorial-heading text-[32px] leading-[1.12]"
                    style={{ color: theme.ink }}
                  >
                    Give your bird a voice.
                  </h3>
                  <p className="text-sm text-ink-soft leading-relaxed">
                    Tap a tone below — watch your unios and its paper theme shift live to match.
                  </p>
                  <div className="grid grid-cols-3 gap-2.5 pt-1">
                    {TONE_OPTIONS.map((t) => {
                      const active = prefs.coachingTone === t.key;
                      const swatch = TONE_THEME_VARS[t.key];
                      return (
                        <button
                          key={t.key}
                          type="button"
                          onClick={() => updatePrefs({ coachingTone: t.key })}
                          className="unios-btn-tactile p-3 text-left border rounded-[4px] cursor-pointer space-y-2"
                          style={{
                            backgroundColor: swatch.bg,
                            borderColor: active ? swatch.accent : swatch.border,
                            boxShadow: active ? `0 0 0 1px ${swatch.accent}` : 'none',
                          }}
                        >
                          <span
                            className="block w-4 h-4 rounded-full"
                            style={{ backgroundColor: swatch.accent }}
                          />
                          <span className="text-xs font-medium block" style={{ color: swatch.ink }}>
                            {t.label}
                          </span>
                          <span className="text-[10px] text-ink-faint block">{t.hint}</span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              {walkthroughStep === 2 && (
                <>
                  <h3
                    className="editorial-heading text-[32px] leading-[1.12]"
                    style={{ color: theme.ink }}
                  >
                    How long should it remember?
                  </h3>
                  <p className="text-sm text-ink-soft leading-relaxed">
                    Raw conversations are <strong>never</strong> stored on our servers. Only short
                    personal notes are saved — you choose the memory window:
                  </p>

                  <div className="space-y-2.5">
                    {MEMORY_MODES.map((m) => {
                      const active = prefs.memoryMode === m.key;
                      return (
                        <button
                          key={m.key}
                          type="button"
                          onClick={() => updatePrefs({ memoryMode: m.key })}
                          className="unios-btn-tactile w-full p-3.5 text-left border rounded-[4px] cursor-pointer flex items-start justify-between gap-3"
                          style={{
                            backgroundColor: active ? theme.accentWash : theme.surface,
                            borderColor: active ? theme.accent : theme.border,
                          }}
                        >
                          <div>
                            <p
                              className="text-xs font-medium inline-flex items-center gap-1.5"
                              style={{ color: theme.ink }}
                            >
                              {m.key === 'infinity' && (
                                <InfinityIcon className="w-3.5 h-3.5" style={{ color: theme.accent }} />
                              )}
                              {m.label}
                            </p>
                            <p className="text-[11px] text-ink-muted mt-0.5 leading-relaxed">
                              {m.hint}
                            </p>
                          </div>
                          {active && (
                            <Check className="w-4 h-4 shrink-0 mt-0.5" style={{ color: theme.accent }} />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              {walkthroughStep === 3 && (
                <>
                  <div className="flex justify-center py-2" style={{ color: theme.accent }}>
                    <UniosBird size={68} variant="hop" />
                  </div>
                  <h3
                    className="editorial-heading text-[32px] leading-[1.12]"
                    style={{ color: theme.ink }}
                  >
                    Optional room context.
                  </h3>
                  <p className="text-sm text-ink-soft leading-relaxed">
                    Let your bird glance at shared pieces of your room when you want deeper context.
                    Unrevealed Same Moment answers and locked letters are <strong>never</strong>{' '}
                    read.
                  </p>

                  <div
                    className="border rounded-[4px] divide-y text-xs"
                    style={{ backgroundColor: theme.surface, borderColor: theme.border }}
                  >
                    <div className="flex items-center justify-between gap-3 p-3.5">
                      <div>
                        <p className="font-medium" style={{ color: theme.ink }}>
                          Read recent Moments
                        </p>
                        <p className="text-ink-faint">Last 6 shared notes &amp; songs</p>
                      </div>
                      <SpringSwitch
                        checked={prefs.readMoments}
                        onChange={(v) => updatePrefs({ readMoments: v })}
                        label="Read recent Moments"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-3 p-3.5">
                      <div>
                        <p className="font-medium" style={{ color: theme.ink }}>
                          Read revealed Same Moments
                        </p>
                        <p className="text-ink-faint">Only pairs both of you revealed</p>
                      </div>
                      <SpringSwitch
                        checked={prefs.readSameMoment}
                        onChange={(v) => updatePrefs({ readSameMoment: v })}
                        label="Read revealed Same Moments"
                      />
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="pt-6 flex items-center justify-between gap-3">
              {walkthroughStep > 0 ? (
                <button
                  type="button"
                  onClick={() => setWalkthroughStep((s) => s - 1)}
                  className="unios-btn-tactile inline-flex items-center gap-1 text-xs text-ink-muted hover:text-ink cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  back
                </button>
              ) : (
                <button
                  type="button"
                  onClick={finishWalkthrough}
                  className="text-xs text-ink-faint hover:text-ink cursor-pointer"
                >
                  skip
                </button>
              )}

              <div className="flex items-center gap-1.5">
                {[0, 1, 2, 3].map((i) => (
                  <span
                    key={i}
                    className="h-1.5 rounded-full transition-all duration-500"
                    style={{
                      width: walkthroughStep === i ? 20 : 6,
                      backgroundColor: walkthroughStep === i ? theme.accent : theme.border,
                    }}
                  />
                ))}
              </div>

              {walkthroughStep < 3 ? (
                <button
                  type="button"
                  onClick={() => setWalkthroughStep((s) => s + 1)}
                  className="unios-btn-tactile py-2 px-4 text-xs rounded-[3px] inline-flex items-center gap-1 text-paper cursor-pointer"
                  style={{ backgroundColor: theme.accent }}
                >
                  next
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={finishWalkthrough}
                  className="unios-btn-tactile py-2 px-4 text-xs rounded-[3px] inline-flex items-center gap-1.5 text-paper cursor-pointer"
                  style={{ backgroundColor: theme.accent }}
                >
                  <Check className="w-3.5 h-3.5" />
                  meet my unios
                </button>
              )}
            </div>
          </div>
        ) : view === 'memories' ? (
          <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5 unios-step">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium" style={{ color: theme.ink }}>
                  Your private memories
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    if (onReplayStory) {
                      onReplayStory();
                    } else {
                      setWalkthroughStep(0);
                      setView('walkthrough');
                    }
                  }}
                  className="text-[11px] text-ink-muted underline underline-offset-4 hover:text-ink cursor-pointer"
                >
                  replay story
                </button>
              </div>
              <p className="text-xs text-ink-muted leading-relaxed">
                Only you can see or delete these notes. Raw conversations are never stored.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 text-[11px]">
              {MEMORY_MODES.map((m) => {
                const active = prefs.memoryMode === m.key;
                return (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => updatePrefs({ memoryMode: m.key })}
                    className="unios-btn-tactile py-2 px-2 border rounded-[3px] cursor-pointer text-center"
                    style={
                      active
                        ? {
                            backgroundColor: theme.accent,
                            borderColor: theme.accent,
                            color: '#faf9f6',
                          }
                        : { borderColor: theme.border, color: theme.ink }
                    }
                  >
                    {m.key === 'infinity' ? '∞ infinity' : m.label}
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleAddManualMemory} className="flex gap-2">
              <input
                type="text"
                maxLength={240}
                value={manualMemory}
                onChange={(e) => setManualMemory(e.target.value)}
                placeholder="Add a note for unios to remember..."
                className="field-quiet flex-1 !py-2 !text-xs"
              />
              <button
                type="submit"
                disabled={!manualMemory.trim()}
                className="unios-btn-tactile btn-soft !py-2 !px-3 !text-xs shrink-0"
                aria-label="Add memory"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </form>

            {memories.length === 0 ? (
              <p className="text-xs text-ink-faint py-8 text-center border-y" style={{ borderColor: theme.border }}>
                No saved memories yet.
              </p>
            ) : (
              <ul className="divide-y border-y" style={{ borderColor: theme.border }}>
                {memories.map((mem) => (
                  <li key={mem.id} className="py-3 flex items-start justify-between gap-3 text-xs">
                    <div className="space-y-0.5 min-w-0">
                      <p className="leading-relaxed" style={{ color: theme.ink }}>
                        {mem.content}
                      </p>
                      <p className="text-[10px] font-mono text-ink-faint">{mem.sourceTag}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteMemory(mem.id)}
                      className="text-ink-faint hover:text-rust p-1 cursor-pointer shrink-0"
                      aria-label="Delete memory"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {memories.length > 0 && (
              <button
                type="button"
                onClick={handleClearMemories}
                className="text-xs text-rust underline underline-offset-4 hover:text-ink cursor-pointer"
              >
                Clear all memories
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Message stream */}
            <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
              {!configured && !isDemo && (
                <p className="text-xs text-rust bg-rust-wash px-3 py-2.5 border border-rust/20 leading-relaxed">
                  Add <code>GEMINI_API_KEY</code> to your server environment to activate live
                  coaching with unios.
                </p>
              )}

              {messages.length === 0 ? (
                <div className="py-5 space-y-5 unios-step">
                  <div className="space-y-2">
                    <div style={{ color: theme.accent }}>
                      <UniosBird size={52} variant="idle" tone={prefs.coachingTone} />
                    </div>
                    <p
                      className="font-serif text-[28px] leading-[1.15]"
                      style={{ color: theme.ink }}
                    >
                      What&apos;s on your mind, {user.displayName.toLowerCase()}?
                    </p>
                    <p className="text-xs text-ink-muted leading-relaxed">
                      Share a moment, paste a tricky message, or ask for a calm way to say what you
                      mean.
                    </p>
                  </div>

                  <div className="space-y-2">
                    {STARTERS.map((starter) => (
                      <button
                        key={starter}
                        type="button"
                        onClick={() => sendMessage(starter)}
                        className="unios-btn-tactile w-full text-left px-3.5 py-2.5 text-xs text-ink-soft border rounded-[3px] cursor-pointer hover:text-ink"
                        style={{ backgroundColor: theme.surface, borderColor: theme.border }}
                      >
                        {starter}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                  >
                    {msg.role === 'user' ? (
                      <div
                        className="max-w-[85%] border px-3.5 py-2.5 rounded-[4px] text-[13.5px] leading-relaxed whitespace-pre-wrap"
                        style={{
                          backgroundColor: theme.accentWash,
                          borderColor: theme.border,
                          color: theme.ink,
                        }}
                      >
                        {msg.content}
                      </div>
                    ) : (
                      <div
                        className="w-full pl-3.5 border-l-2 text-ink-soft space-y-2"
                        style={{ borderColor: theme.accent }}
                      >
                        {msg.content ? (
                          renderQuietMarkdown(msg.content)
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs text-ink-faint py-1">
                            <span
                              className="w-1.5 h-1.5 rounded-full animate-pulse"
                              style={{ backgroundColor: theme.accent }}
                            />
                            thinking quietly...
                          </span>
                        )}
                        <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                          {msg.content && !streaming && (
                            <button
                              type="button"
                              onClick={() => handleCopyMessage(msg.id, msg.content)}
                              className="unios-btn-tactile inline-flex items-center gap-1 text-[10px] text-ink-faint hover:text-ink cursor-pointer"
                              aria-label="Copy reply"
                            >
                              {copiedMsgId === msg.id ? (
                                <>
                                  <Check className="w-3 h-3 text-sage" />
                                  <span className="text-sage">copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  <span>copy</span>
                                </>
                              )}
                            </button>
                          )}
                          {msg.savedMemoryNote && (
                            <span
                              className="inline-flex items-center gap-1.5 text-[10px] font-mono px-2 py-0.5 border"
                              style={{
                                color: theme.accent,
                                backgroundColor: theme.accentWash,
                                borderColor: theme.border,
                              }}
                            >
                              <BookmarkCheck className="w-3 h-3" />
                              {prefs.memoryMode === 'infinity' ? 'saved ∞' : 'memory saved'}
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}

              {error && (
                <p role="alert" className="text-xs text-rust bg-rust-wash px-3 py-2 border border-rust/20">
                  {error}
                </p>
              )}

              <div ref={scrollEndRef} />
            </div>

            {/* Composer + Toggles */}
            <div
              className="px-4 py-3 border-t space-y-2.5 pb-safe shrink-0 transition-colors duration-300"
              style={{ borderColor: theme.border, backgroundColor: theme.surface }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() =>
                    updatePrefs({
                      memoryMode: saveMemoryOn ? 'off' : 'standard',
                    })
                  }
                  className="unios-btn-tactile inline-flex items-center gap-1.5 cursor-pointer text-ink-soft hover:text-ink"
                >
                  {saveMemoryOn ? (
                    <BookmarkCheck className="w-3.5 h-3.5" style={{ color: theme.accent }} />
                  ) : (
                    <Bookmark className="w-3.5 h-3.5 text-ink-faint" />
                  )}
                  <span>
                    allow save memory:{' '}
                    {prefs.memoryMode === 'infinity' ? '∞' : saveMemoryOn ? 'on' : 'off'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowContextBar((o) => !o)}
                  className="text-ink-faint hover:text-ink underline underline-offset-4 cursor-pointer"
                >
                  {showContextBar ? 'hide options' : `tone: ${prefs.coachingTone} · context`}
                </button>
              </div>

              {showContextBar && (
                <div
                  className="pt-2 pb-1.5 border-t space-y-2.5 text-[11px] unios-step"
                  style={{ borderColor: theme.border }}
                >
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-ink-faint mr-1">tone:</span>
                    {TONE_OPTIONS.map((t) => (
                      <button
                        key={t.key}
                        type="button"
                        onClick={() => updatePrefs({ coachingTone: t.key })}
                        className="unios-btn-tactile px-2 py-0.5 border rounded-[2px] cursor-pointer"
                        style={
                          prefs.coachingTone === t.key
                            ? {
                                backgroundColor: theme.accent,
                                borderColor: theme.accent,
                                color: '#faf9f6',
                              }
                            : { borderColor: theme.border, color: theme.ink }
                        }
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-3 text-ink-soft">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={prefs.readMoments}
                        onChange={(e) => updatePrefs({ readMoments: e.target.checked })}
                        className="w-3.5 h-3.5"
                        style={{ accentColor: theme.accent }}
                      />
                      <span>read moments</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={prefs.readSameMoment}
                        onChange={(e) => updatePrefs({ readSameMoment: e.target.checked })}
                        className="w-3.5 h-3.5"
                        style={{ accentColor: theme.accent }}
                      />
                      <span>read revealed same moments</span>
                    </label>
                  </div>
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage();
                }}
                className="flex items-end gap-2"
              >
                <textarea
                  ref={textareaRef}
                  rows={1}
                  maxLength={2500}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      sendMessage();
                    }
                  }}
                  placeholder="Write to unios..."
                  className="field-quiet flex-1 !py-2 !px-3 resize-none max-h-32 text-[14px]"
                />
                {streaming ? (
                  <button
                    type="button"
                    onClick={handleStop}
                    className="unios-btn-tactile btn-soft !p-2.5 shrink-0"
                    aria-label="Stop response"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!input.trim()}
                    className="unios-btn-tactile !p-2.5 rounded-[3px] shrink-0 text-paper cursor-pointer disabled:opacity-40"
                    style={{ backgroundColor: theme.accent }}
                    aria-label="Send to unios"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                )}
              </form>

              <p className="text-[10px] text-ink-faint text-center">
                private reflection companion · not therapy · no convos stored on server
              </p>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
