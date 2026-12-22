import { useState, type FormEvent } from 'react';
import { Sparkles, Lock, Eye, BookmarkCheck, Bookmark, Plus } from 'lucide-react';
import { formatShortDate } from '@/lib/format';
import type {
  SameMomentPromptOption,
  SameMomentSession,
  SpaceSummary,
  UserSummary,
} from '@/types/between';

interface SameMomentViewProps {
  user: UserSummary;
  space: SpaceSummary;
  prompts: SameMomentPromptOption[];
  sessions: SameMomentSession[];
  isDemo?: boolean;
  onSwitchDemoPartner?: (id: 'demo-alex' | 'demo-sam') => void;
  onStartSession: (promptId?: string, promptText?: string) => Promise<void> | void;
  onRespond: (sessionId: string, body: string) => Promise<void> | void;
  onReveal: (sessionId: string) => Promise<void> | void;
  onSaveMemory: (sessionId: string) => Promise<void> | void;
}

export function SameMomentView({
  user,
  space,
  prompts,
  sessions,
  isDemo = false,
  onSwitchDemoPartner,
  onStartSession,
  onRespond,
  onReveal,
  onSaveMemory,
}: SameMomentViewProps) {
  const partner = space.members.find((m) => m.id !== user.id);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(
    sessions[0]?.id || null
  );
  const [draft, setDraft] = useState('');
  const [showNewPrompt, setShowNewPrompt] = useState(false);
  const [customPrompt, setCustomPrompt] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeSession =
    sessions.find((s) => s.id === selectedSessionId) || sessions[0] || null;

  const myResponse = activeSession?.responses.find((r) => r.authorId === user.id);
  const partnerResponse = activeSession?.responses.find((r) => r.authorId !== user.id);

  async function handleRespondSubmit(e: FormEvent) {
    e.preventDefault();
    if (!activeSession || !draft.trim()) {
      setError('write your answer before sealing it.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await onRespond(activeSession.id, draft.trim());
      setDraft('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'could not seal response.');
    } finally {
      setBusy(false);
    }
  }

  async function handleRevealClick() {
    if (!activeSession) return;
    setError(null);
    setBusy(true);
    try {
      await onReveal(activeSession.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'could not reveal responses.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveMemoryClick() {
    if (!activeSession) return;
    setBusy(true);
    try {
      await onSaveMemory(activeSession.id);
    } finally {
      setBusy(false);
    }
  }

  async function handleStartPrompt(promptId?: string, promptText?: string) {
    setBusy(true);
    setError(null);
    try {
      await onStartSession(promptId, promptText);
      setSelectedSessionId(null);
      setShowNewPrompt(false);
      setCustomPrompt('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'could not start prompt.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8 animate-settle">
      <header className="pb-6 border-b border-line flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="stamp-label text-terracotta mb-2 inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            same moment
          </p>
          <h1 className="editorial-heading text-[38px] sm:text-[48px] text-ink lowercase">
            answer apart. reveal <span className="italic text-terracotta">together.</span>
          </h1>
          <p className="mt-2 text-sm text-ink-soft max-w-xl leading-relaxed">
            both of you write independently to the same quiet prompt. neither answer appears until
            both are sealed.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowNewPrompt((v) => !v)}
          className="inline-flex items-center gap-1.5 border border-line-strong bg-paper-warm px-3.5 py-2 text-xs text-ink hover:border-terracotta transition-colors cursor-pointer self-start sm:self-end shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          new prompt
        </button>
      </header>

      {/* Pick or write a new prompt */}
      {showNewPrompt && (
        <section className="paper-card p-5 space-y-4 animate-settle">
          <p className="stamp-label">pick a prompt for both of you</p>
          <div className="grid sm:grid-cols-2 gap-2.5">
            {prompts.map((p) => (
              <button
                key={p.id}
                type="button"
                disabled={busy}
                onClick={() => handleStartPrompt(p.id, p.promptText)}
                className="text-left p-3.5 border border-line bg-paper hover:border-terracotta/60 transition-colors cursor-pointer"
              >
                <span className="stamp-label text-[10px] text-sage">{p.category}</span>
                <p className="mt-1 font-serif text-[20px] leading-snug text-ink">{p.promptText}</p>
              </button>
            ))}
          </div>
          <div className="pt-3 border-t border-line flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              maxLength={240}
              placeholder="or write your own quiet question..."
              className="flex-1 px-3 py-2 text-sm bg-paper border border-line-strong outline-none focus:border-terracotta"
            />
            <button
              type="button"
              disabled={busy || customPrompt.trim().length < 3}
              onClick={() => handleStartPrompt(undefined, customPrompt.trim())}
              className="bg-ink text-paper px-4 py-2 text-xs font-medium hover:bg-terracotta transition-colors cursor-pointer disabled:opacity-50"
            >
              start prompt
            </button>
          </div>
        </section>
      )}

      {/* Main Same Moment stage */}
      {activeSession ? (
        <section className="tracing-sheet p-6 sm:p-8 space-y-7">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-line">
            <span className="stamp-label">
              {activeSession.status === 'revealed'
                ? 'revealed together'
                : activeSession.status === 'ready'
                ? 'both responses sealed'
                : 'collecting responses'}
            </span>
            <span className="stamp-label">
              {formatShortDate(activeSession.createdAt)}
              {activeSession.isSeeded ? ' · sample' : ''}
            </span>
          </div>

          <h2 className="font-serif text-[32px] sm:text-[40px] leading-[1.12] text-ink">
            &ldquo;{activeSession.promptText}&rdquo;
          </h2>

          {/* Demo helper cue so judges immediately see how to experience sealing + reveal */}
          {isDemo && activeSession.status !== 'revealed' && onSwitchDemoPartner && (
            <div className="p-3.5 border border-terracotta/30 bg-[#f5eee6] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <p className="text-ink-soft leading-relaxed">
                <strong className="text-ink font-medium">demo tip:</strong>{' '}
                {!myResponse
                  ? `seal ${user.displayName.toLowerCase()}’s answer below.`
                  : !partnerResponse
                  ? `now switch to ${partner?.displayName.toLowerCase() || 'the other partner'} to seal the second reply — ${user.displayName.toLowerCase()}’s text stays hidden.`
                  : 'both replies are sealed. press reveal to open them side by side.'}
              </p>
              {myResponse && !partnerResponse && partner && (
                <button
                  type="button"
                  onClick={() =>
                    onSwitchDemoPartner(
                      partner.id === 'demo-sam' ? 'demo-sam' : 'demo-alex'
                    )
                  }
                  className="bg-ink text-paper px-3 py-1.5 text-[11px] font-medium hover:bg-terracotta transition-colors cursor-pointer shrink-0"
                >
                  switch to {partner.displayName.toLowerCase()} →
                </button>
              )}
            </div>
          )}

          {/* Side-by-side response panels */}
          <div className="grid md:grid-cols-2 gap-5">
            {/* Viewing partner panel */}
            <div className="p-5 border border-sage/35 bg-paper-warm space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="stamp-label text-sage">
                  {user.displayName.toLowerCase()} (you)
                </span>
                {myResponse ? (
                  <span className="stamp-label text-[10px] text-sage">
                    {activeSession.status === 'revealed' ? 'revealed' : 'sealed'}
                  </span>
                ) : (
                  <span className="stamp-label text-[10px]">your turn</span>
                )}
              </div>

              {activeSession.status === 'revealed' && myResponse ? (
                <p className="font-serif text-[24px] leading-snug text-ink animate-settle">
                  {myResponse.body}
                </p>
              ) : myResponse ? (
                <div className="space-y-2">
                  <p className="text-sm text-ink leading-relaxed">{myResponse.body}</p>
                  <p className="text-[11px] text-ink-muted italic">
                    sealed privately — hidden from {partner?.displayName.toLowerCase() || 'your partner'} until reveal.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleRespondSubmit} className="space-y-3">
                  <textarea
                    rows={4}
                    maxLength={800}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="write what comes to mind without overthinking it..."
                    className="w-full p-3 bg-paper border border-line-strong text-sm text-ink placeholder:text-ink-faint focus:border-terracotta outline-none resize-y leading-relaxed"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex items-center gap-1.5 bg-ink text-paper px-4 py-2 text-xs font-medium hover:bg-terracotta transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>{busy ? 'sealing...' : 'seal my answer'}</span>
                  </button>
                </form>
              )}
            </div>

            {/* Other partner panel — NEVER reveals text before status === 'revealed' */}
            <div
              className={`p-5 border space-y-3 ${
                activeSession.status === 'revealed'
                  ? 'border-terracotta/40 bg-paper-warm'
                  : 'border-dashed border-line-strong bg-paper-soft/65'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="stamp-label text-terracotta">
                  {partner ? partner.displayName.toLowerCase() : 'your partner'}
                </span>
                <span className="stamp-label text-[10px]">
                  {activeSession.status === 'revealed'
                    ? 'revealed'
                    : partnerResponse
                    ? 'sealed'
                    : 'waiting'}
                </span>
              </div>

              {activeSession.status === 'revealed' && partnerResponse ? (
                <p className="font-serif text-[24px] leading-snug text-ink animate-settle">
                  {partnerResponse.body}
                </p>
              ) : partnerResponse ? (
                <div className="py-5 flex flex-col items-center text-center gap-2">
                  <Lock className="w-5 h-5 text-terracotta stroke-[1.5]" />
                  <p className="text-sm font-medium text-ink">
                    {partner?.displayName.toLowerCase() || 'partner'} sealed their answer.
                  </p>
                  <p className="text-xs text-ink-muted max-w-[240px] leading-relaxed">
                    kept hidden until both of you are sealed and reveal together.
                  </p>
                </div>
              ) : (
                <div className="py-5 flex flex-col items-center text-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-line-strong" aria-hidden="true" />
                  <p className="text-sm text-ink-soft">
                    waiting for {partner?.displayName.toLowerCase() || 'your partner'} to stop by.
                  </p>
                  <p className="text-xs text-ink-muted">no reminders, no rush.</p>
                </div>
              )}
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs text-terracotta">
              {error}
            </p>
          )}

          {/* Action footer: Reveal or Save as Memory */}
          <div className="pt-4 border-t border-line flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-ink-muted">
              {activeSession.status === 'revealed'
                ? 'you were both here, in your own little ways.'
                : activeSession.status === 'ready'
                ? 'both sealed envelopes are ready to open together.'
                : 'responses remain strictly sealed until both partners answer.'}
            </p>

            {activeSession.status === 'ready' && (
              <button
                type="button"
                disabled={busy}
                onClick={handleRevealClick}
                className="inline-flex items-center gap-2 bg-terracotta text-paper px-5 py-2.5 text-sm font-medium hover:bg-ink transition-colors cursor-pointer disabled:opacity-60"
              >
                <Eye className="w-4 h-4" />
                <span>{busy ? 'revealing...' : 'reveal both answers'}</span>
              </button>
            )}

            {activeSession.status === 'revealed' && (
              <button
                type="button"
                disabled={busy || activeSession.savedAsMemory}
                onClick={handleSaveMemoryClick}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border transition-colors cursor-pointer disabled:cursor-default ${
                  activeSession.savedAsMemory
                    ? 'border-sage/40 bg-sage-wash text-sage'
                    : 'border-ink bg-ink text-paper hover:bg-terracotta hover:border-terracotta'
                }`}
              >
                {activeSession.savedAsMemory ? (
                  <>
                    <BookmarkCheck className="w-3.5 h-3.5" />
                    <span>saved to memory lane</span>
                  </>
                ) : (
                  <>
                    <Bookmark className="w-3.5 h-3.5" />
                    <span>{busy ? 'saving...' : 'save this as a memory'}</span>
                  </>
                )}
              </button>
            )}
          </div>
        </section>
      ) : (
        <div className="paper-card p-10 text-center">
          <p className="font-serif text-[26px] text-ink">no Same Moment prompt open yet.</p>
          <p className="mt-1 text-sm text-ink-muted">pick a quiet prompt to start one.</p>
        </div>
      )}

      {/* Session history selector */}
      {sessions.length > 1 && (
        <section className="space-y-3">
          <p className="stamp-label">earlier &amp; active prompts</p>
          <div className="grid sm:grid-cols-2 gap-3">
            {sessions.map((s) => {
              const selected = activeSession?.id === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setSelectedSessionId(s.id);
                    setError(null);
                  }}
                  className={`text-left p-4 border transition-colors cursor-pointer ${
                    selected
                      ? 'border-terracotta bg-paper-warm'
                      : 'border-line bg-paper-warm/50 hover:border-line-strong'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="stamp-label text-[10px]">
                      {s.status === 'revealed'
                        ? 'revealed'
                        : s.status === 'ready'
                        ? 'ready to reveal'
                        : `${s.responses.length}/2 sealed`}
                    </span>
                    <span className="stamp-label text-[10px]">{formatShortDate(s.createdAt)}</span>
                  </div>
                  <p className="font-serif text-[20px] leading-snug text-ink line-clamp-2">
                    {s.promptText}
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
