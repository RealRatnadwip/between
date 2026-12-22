import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowUp,
  Bookmark,
  BookmarkCheck,
  Check,
  ChevronRight,
  Copy,
  Lock,
  Plus,
  RotateCcw,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '@/lib/api';
import type {
  CoachChatMessage,
  CoachMemoryItem,
  CoachPreferences,
  CoachingTone,
  UserSummary,
} from '@/types/between';

interface UniosPanelProps {
  open: boolean;
  onClose: () => void;
  user: UserSummary;
  isDemo?: boolean;
}

const DEFAULT_PREFS: CoachPreferences = {
  defaultSaveMemory: true,
  coachingTone: 'balanced',
  readMoments: false,
  readSameMoment: false,
  walkthroughSeen: false,
  dailyTurnsUsed: 0,
  dailyTurnsLimit: 100,
};

const STARTERS = [
  'Help me reply calmly after a tense text',
  'I feel a bit distant lately — what should I say?',
  'Plan a thoughtful check-in for tonight',
];

const TONE_OPTIONS: Array<{ key: CoachingTone; label: string; hint: string }> = [
  { key: 'warm', label: 'warm', hint: 'gentle & reassuring' },
  { key: 'balanced', label: 'balanced', hint: 'calm & clear' },
  { key: 'direct', label: 'direct', hint: 'honest & concise' },
];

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
    `**What might be happening:** Distance or friction often comes from unspoken expectations rather than a lack of care — especially when you both are tired.`,
    '',
    `**One next step:** Instead of trying to solve everything at once, pick one concrete moment to reconnect (a 10-minute voice note or call tonight).`,
    '',
    `**Try saying:** *"Hey, I care about us and I noticed things felt a little tense about ${prompt
      .toLowerCase()
      .slice(0, 38)}. Can we talk calmly for ten minutes later?"*`,
  ].join('\n');
}

function renderQuietMarkdown(text: string) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 text-[13.5px] leading-[1.6]">
      {lines.map((line, i) => {
        if (!line.trim()) return <div key={i} className="h-1" />;
        const isBullet = line.trim().startsWith('- ');
        const content = isBullet ? line.trim().slice(2) : line;
        const parts = content.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
        const rendered = parts.map((part, idx) => {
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
          return <span key={idx}>{part}</span>;
        });
        if (isBullet) {
          return (
            <p key={i} className="pl-3 relative">
              <span className="absolute left-0 text-ink-faint">·</span>
              {rendered}
            </p>
          );
        }
        return <p key={i}>{rendered}</p>;
      })}
    </div>
  );
}

export function UniosPanel({ open, onClose, user, isDemo = false }: UniosPanelProps) {
  const [view, setView] = useState<'chat' | 'memories' | 'walkthrough'>('chat');
  const [walkthroughStep, setWalkthroughStep] = useState(0);
  const [prefs, setPrefs] = useState<CoachPreferences>(DEFAULT_PREFS);
  const [configured, setConfigured] = useState(true);
  const [memories, setMemories] = useState<CoachMemoryItem[]>([]);
  const [messages, setMessages] = useState<CoachChatMessage[]>(() => loadLocalMessages(user.id));
  const [saveMemory, setSaveMemory] = useState(true);
  const [input, setInput] = useState('');
  const [manualMemory, setManualMemory] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showContextBar, setShowContextBar] = useState(false);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Switch local history cleanly when user changes (e.g., Alex <-> Sam in demo).
  useEffect(() => {
    setMessages(loadLocalMessages(user.id));
  }, [user.id]);

  useEffect(() => {
    saveLocalMessages(user.id, messages);
  }, [user.id, messages]);

  // Load preferences & memories when panel opens.
  useEffect(() => {
    if (!open) return;
    let active = true;

    if (isDemo) {
      try {
        const storedPrefs = window.localStorage.getItem(getDemoPrefsKey(user.id));
        const nextPrefs = storedPrefs
          ? { ...DEFAULT_PREFS, ...JSON.parse(storedPrefs) }
          : { ...DEFAULT_PREFS };
        setPrefs(nextPrefs);
        setSaveMemory(nextPrefs.defaultSaveMemory);
        if (!nextPrefs.walkthroughSeen) {
          setView('walkthrough');
          setWalkthroughStep(0);
        }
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
        setSaveMemory(status.preferences.defaultSaveMemory);
        setMemories(memRes.memories || []);
        if (!status.preferences.walkthroughSeen) {
          setView('walkthrough');
          setWalkthroughStep(0);
        }
      })
      .catch(() => {
        // Keep panel usable even if status call fails momentarily.
      });

    return () => {
      active = false;
    };
  }, [open, isDemo, user.id]);

  // Scroll smoothly to latest message while streaming.
  useEffect(() => {
    if (view === 'chat' && open) {
      scrollEndRef.current?.scrollIntoView({ behavior: streaming ? 'auto' : 'smooth' });
    }
  }, [messages, streaming, view, open]);

  // Smoothly auto-resize composer textarea as user types.
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  }, [input]);

  function handleCopyMessage(id: string, content: string) {
    navigator.clipboard?.writeText(content).then(() => {
      setCopiedMsgId(id);
      window.setTimeout(() => {
        setCopiedMsgId((curr) => (curr === id ? null : curr));
      }, 1600);
    });
  }

  // Close on Escape.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  async function updatePrefs(patch: Partial<CoachPreferences>) {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    if (typeof patch.defaultSaveMemory === 'boolean') {
      setSaveMemory(patch.defaultSaveMemory);
    }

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
        defaultSaveMemory: patch.defaultSaveMemory,
        coachingTone: patch.coachingTone,
        readMoments: patch.readMoments,
        readSameMoment: patch.readSameMoment,
        walkthroughSeen: patch.walkthroughSeen,
      });
      setPrefs(res.preferences);
    } catch {
      // Keep local choice visible without breaking flow.
    }
  }

  function finishWalkthrough() {
    updatePrefs({ walkthroughSeen: true });
    setView('chat');
    window.setTimeout(() => textareaRef.current?.focus(), 180);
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
      const next = [item, ...memories].slice(0, 40);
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

    // Offline realistic streaming simulation for /app/demo (never calls Gemini).
    if (isDemo) {
      const full = buildDemoReply(prompt, prefs.coachingTone);
      const words = full.split(' ');
      let built = '';
      for (let i = 0; i < words.length; i += 1) {
        await new Promise((r) => window.setTimeout(r, 22));
        built += (i === 0 ? '' : ' ') + words[i];
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, content: built } : m))
        );
      }
      if (saveMemory && prompt.length >= 24) {
        const note = `Asked unios about: ${prompt.slice(0, 80)}`;
        const item: CoachMemoryItem = {
          id: `dmem-${Date.now()}`,
          content: note,
          sourceTag: 'sample',
          createdAt: new Date().toISOString(),
        };
        const nextMems = [item, ...memories].slice(0, 40);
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
          saveMemory,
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
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close unios"
        onClick={onClose}
        className="unios-backdrop fixed inset-0 bg-ink/18 backdrop-blur-[1px] cursor-default"
      />

      {/* Panel: Bottom sheet on mobile, slide-over drawer on desktop */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="unios relationship coach"
        className="unios-panel relative z-10 w-full md:w-[410px] h-[88dvh] md:h-dvh bg-paper border-t md:border-t-0 md:border-l border-line rounded-t-2xl md:rounded-none flex flex-col overflow-hidden shadow-2xl"
      >
        {/* Mobile drag handle */}
        <div className="md:hidden flex justify-center pt-2 pb-1">
          <span className="w-9 h-1 rounded-full bg-line-strong" />
        </div>

        {/* Header */}
        <header className="px-5 py-3.5 border-b border-line flex items-center justify-between gap-3 shrink-0 bg-paper-warm/70">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="font-serif text-[23px] leading-none text-ink">unios</h2>
              <span className="inline-flex items-center gap-1 text-[10px] font-mono text-sage bg-sage-wash px-1.5 py-0.5 border border-sage/20">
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
              no convos stored on server · {prefs.dailyTurnsUsed}/{prefs.dailyTurnsLimit} today
            </p>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setView((v) => (v === 'memories' ? 'chat' : 'memories'))}
              className={`px-2 py-1.5 text-[11px] border rounded-[3px] cursor-pointer transition-colors ${
                view === 'memories'
                  ? 'border-ink bg-ink text-paper'
                  : 'border-line text-ink-muted hover:text-ink hover:border-line-strong'
              }`}
              title="Saved memories"
            >
              memories{memories.length > 0 ? ` (${memories.length})` : ''}
            </button>
            <button
              type="button"
              onClick={handleNewChat}
              className="p-1.5 text-ink-muted hover:text-ink cursor-pointer"
              title="New conversation"
              aria-label="New conversation"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-ink-muted hover:text-ink cursor-pointer"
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
              <p className="text-[11px] font-mono text-ink-faint">
                welcome · {walkthroughStep + 1} / 3
              </p>

              {walkthroughStep === 0 && (
                <>
                  <h3 className="editorial-heading text-[34px] text-ink leading-[1.12]">
                    A quiet corner just for you.
                  </h3>
                  <p className="text-sm text-ink-soft leading-relaxed">
                    <strong>unios</strong> is your private relationship coach inside between. Your
                    partner never sees this panel, your questions, or what unios suggests.
                  </p>
                  <div className="paper-panel p-4 space-y-1.5 text-xs text-ink-muted leading-relaxed">
                    <p className="text-ink font-medium inline-flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-sage" />
                      No conversations are stored on our servers
                    </p>
                    <p>
                      Chat history stays only in this browser until you tap{' '}
                      <span className="text-ink">new chat</span>. Every Gemini call runs with{' '}
                      <code className="font-mono text-[11px]">store: false</code>.
                    </p>
                  </div>
                </>
              )}

              {walkthroughStep === 1 && (
                <>
                  <h3 className="editorial-heading text-[34px] text-ink leading-[1.12]">
                    Choose how unios remembers &amp; speaks.
                  </h3>
                  <p className="text-sm text-ink-soft leading-relaxed">
                    With <strong>Allow save memory</strong> on, unios keeps only short personal
                    notes (like your preferences) so it understands you better next time. You can
                    edit or delete them anytime.
                  </p>

                  <label className="paper-panel p-3.5 flex items-center justify-between gap-3 cursor-pointer text-xs">
                    <span>
                      <span className="text-ink font-medium block">Allow save memory</span>
                      <span className="text-ink-faint">
                        Toggle per chat or keep on for continuity
                      </span>
                    </span>
                    <input
                      type="checkbox"
                      checked={prefs.defaultSaveMemory}
                      onChange={(e) => updatePrefs({ defaultSaveMemory: e.target.checked })}
                      className="accent-rust w-4 h-4"
                    />
                  </label>

                  <div className="space-y-2">
                    <p className="text-xs text-ink-muted">Pick your coaching tone</p>
                    <div className="grid grid-cols-3 gap-2">
                      {TONE_OPTIONS.map((t) => {
                        const active = prefs.coachingTone === t.key;
                        return (
                          <button
                            key={t.key}
                            type="button"
                            onClick={() => updatePrefs({ coachingTone: t.key })}
                            className={`p-2.5 text-left border rounded-[3px] cursor-pointer transition-colors ${
                              active
                                ? 'border-ink bg-paper-warm text-ink'
                                : 'border-line bg-transparent text-ink-muted hover:border-line-strong'
                            }`}
                          >
                            <span className="text-xs font-medium block">{t.label}</span>
                            <span className="text-[10px] text-ink-faint block mt-0.5">
                              {t.hint}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              {walkthroughStep === 2 && (
                <>
                  <h3 className="editorial-heading text-[34px] text-ink leading-[1.12]">
                    Optional room context.
                  </h3>
                  <p className="text-sm text-ink-soft leading-relaxed">
                    You can paste any conversation directly — or let unios quietly read shared
                    pieces of your room. Unrevealed Same Moment replies and locked letters are{' '}
                    <strong>never</strong> read.
                  </p>

                  <div className="paper-panel divide-y divide-line/70 text-xs">
                    <label className="flex items-center justify-between gap-3 p-3.5 cursor-pointer">
                      <span>
                        <span className="text-ink font-medium block">Read recent Moments</span>
                        <span className="text-ink-faint">Last 6 shared notes &amp; songs</span>
                      </span>
                      <input
                        type="checkbox"
                        checked={prefs.readMoments}
                        onChange={(e) => updatePrefs({ readMoments: e.target.checked })}
                        className="accent-rust w-4 h-4"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-3 p-3.5 cursor-pointer">
                      <span>
                        <span className="text-ink font-medium block">
                          Read revealed Same Moments
                        </span>
                        <span className="text-ink-faint">Only pairs both of you revealed</span>
                      </span>
                      <input
                        type="checkbox"
                        checked={prefs.readSameMoment}
                        onChange={(e) => updatePrefs({ readSameMoment: e.target.checked })}
                        className="accent-rust w-4 h-4"
                      />
                    </label>
                  </div>

                  <p className="text-[11px] text-ink-faint leading-relaxed">
                    Supportive reflection tool — not a licensed therapist. {prefs.dailyTurnsLimit}{' '}
                    messages per day.
                  </p>
                </>
              )}
            </div>

            <div className="pt-6 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={finishWalkthrough}
                className="text-xs text-ink-faint hover:text-ink cursor-pointer"
              >
                skip
              </button>
              <div className="flex items-center gap-1.5">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className={`h-1.5 rounded-full transition-all ${
                      walkthroughStep === i ? 'w-5 bg-ink' : 'w-1.5 bg-line-strong'
                    }`}
                  />
                ))}
              </div>
              {walkthroughStep < 2 ? (
                <button
                  type="button"
                  onClick={() => setWalkthroughStep((s) => s + 1)}
                  className="btn-warm !py-2 !px-4 !text-xs inline-flex items-center gap-1"
                >
                  next
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={finishWalkthrough}
                  className="btn-warm !py-2 !px-4 !text-xs inline-flex items-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" />
                  start with unios
                </button>
              )}
            </div>
          </div>
        ) : view === 'memories' ? (
          <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium text-ink">Your private memories</h3>
                <button
                  type="button"
                  onClick={() => {
                    setWalkthroughStep(0);
                    setView('walkthrough');
                  }}
                  className="text-[11px] text-ink-muted underline underline-offset-4 hover:text-ink cursor-pointer"
                >
                  replay guide
                </button>
              </div>
              <p className="text-xs text-ink-muted leading-relaxed">
                Only you can see or delete these short notes. Raw conversations are never stored.
              </p>
            </div>

            <form onSubmit={handleAddManualMemory} className="flex gap-2">
              <input
                type="text"
                maxLength={240}
                value={manualMemory}
                onChange={(e) => setManualMemory(e.target.value)}
                placeholder="Add a preference (e.g. I prefer calm check-ins)"
                className="field-quiet flex-1 !py-2 !text-xs"
              />
              <button
                type="submit"
                disabled={!manualMemory.trim()}
                className="btn-soft !py-2 !px-3 !text-xs shrink-0"
                aria-label="Add memory"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </form>

            {memories.length === 0 ? (
              <p className="text-xs text-ink-faint py-8 text-center border-y border-line">
                No saved memories yet. Turn on &ldquo;Allow save memory&rdquo; while chatting or add
                one above.
              </p>
            ) : (
              <ul className="divide-y divide-line border-y border-line">
                {memories.map((mem) => (
                  <li key={mem.id} className="py-3 flex items-start justify-between gap-3 text-xs">
                    <div className="space-y-0.5 min-w-0">
                      <p className="text-ink leading-relaxed">{mem.content}</p>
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

            <div className="pt-3 border-t border-line space-y-2.5">
              <p className="text-xs font-medium text-ink">Coaching tone</p>
              <div className="grid grid-cols-3 gap-2">
                {TONE_OPTIONS.map((t) => {
                  const active = prefs.coachingTone === t.key;
                  return (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => updatePrefs({ coachingTone: t.key })}
                      className={`py-2 px-2 text-center border rounded-[3px] text-xs cursor-pointer transition-colors ${
                        active
                          ? 'border-ink bg-ink text-paper'
                          : 'border-line text-ink-muted hover:border-line-strong'
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>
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
                <div className="py-6 space-y-5 unios-step">
                  <div className="space-y-2">
                    <p className="font-serif text-[28px] leading-[1.15] text-ink">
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
                        className="w-full text-left px-3.5 py-2.5 text-xs text-ink-soft border border-line bg-paper-warm hover:border-ink/40 hover:text-ink transition-colors rounded-[3px] cursor-pointer"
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
                    className={`flex flex-col ${
                      msg.role === 'user' ? 'items-end' : 'items-start'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <div className="max-w-[85%] bg-paper-soft border border-line px-3.5 py-2.5 rounded-[4px] text-[13.5px] leading-relaxed text-ink whitespace-pre-wrap">
                        {msg.content}
                      </div>
                    ) : (
                      <div className="w-full pl-3.5 border-l-2 border-rust/35 text-ink-soft space-y-2">
                        {msg.content ? (
                          renderQuietMarkdown(msg.content)
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs text-ink-faint py-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-rust animate-pulse" />
                            thinking quietly...
                          </span>
                        )}
                        <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                          {msg.content && !streaming && (
                            <button
                              type="button"
                              onClick={() => handleCopyMessage(msg.id, msg.content)}
                              className="inline-flex items-center gap-1 text-[10px] text-ink-faint hover:text-ink cursor-pointer transition-colors"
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
                            <span className="inline-flex items-center gap-1.5 text-[10px] font-mono text-sage bg-sage-wash px-2 py-0.5 border border-sage/20">
                              <BookmarkCheck className="w-3 h-3" />
                              memory saved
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
            <div className="px-4 py-3 border-t border-line bg-paper-warm space-y-2.5 pb-safe shrink-0">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <label className="inline-flex items-center gap-1.5 cursor-pointer text-ink-soft hover:text-ink">
                  {saveMemory ? (
                    <BookmarkCheck className="w-3.5 h-3.5 text-sage" />
                  ) : (
                    <Bookmark className="w-3.5 h-3.5 text-ink-faint" />
                  )}
                  <input
                    type="checkbox"
                    checked={saveMemory}
                    onChange={(e) => {
                      const nextVal = e.target.checked;
                      setSaveMemory(nextVal);
                      updatePrefs({ defaultSaveMemory: nextVal });
                    }}
                    className="sr-only"
                  />
                  <span>allow save memory: {saveMemory ? 'on' : 'off'}</span>
                </label>

                <button
                  type="button"
                  onClick={() => setShowContextBar((o) => !o)}
                  className="text-ink-faint hover:text-ink underline underline-offset-4 cursor-pointer"
                >
                  {showContextBar ? 'hide options' : `tone: ${prefs.coachingTone} · context`}
                </button>
              </div>

              {showContextBar && (
                <div className="pt-1 pb-1.5 border-t border-line/60 space-y-2 text-[11px] unios-step">
                  <div className="flex items-center gap-1.5">
                    <span className="text-ink-faint mr-1">tone:</span>
                    {TONE_OPTIONS.map((t) => (
                      <button
                        key={t.key}
                        type="button"
                        onClick={() => updatePrefs({ coachingTone: t.key })}
                        className={`px-2 py-0.5 border rounded-[2px] cursor-pointer ${
                          prefs.coachingTone === t.key
                            ? 'border-ink bg-ink text-paper'
                            : 'border-line text-ink-muted hover:border-line-strong'
                        }`}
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
                        className="accent-rust w-3.5 h-3.5"
                      />
                      <span>read moments</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={prefs.readSameMoment}
                        onChange={(e) => updatePrefs({ readSameMoment: e.target.checked })}
                        className="accent-rust w-3.5 h-3.5"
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
                  className="field-quiet flex-1 !py-2 !px-3 resize-none max-h-28 text-[14px]"
                />
                {streaming ? (
                  <button
                    type="button"
                    onClick={handleStop}
                    className="btn-soft !p-2.5 shrink-0"
                    aria-label="Stop response"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!input.trim()}
                    className="btn-warm !p-2.5 shrink-0 disabled:opacity-40"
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
