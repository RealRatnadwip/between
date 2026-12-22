import { useState, type FormEvent } from 'react';
import { Lock, MailOpen, Plus, Hourglass } from 'lucide-react';
import { daysUntil, formatLongDate, todayIsoDate } from '@/lib/format';
import type { CapsuleItem } from '@/types/between';

interface CapsulesViewProps {
  capsules: CapsuleItem[];
  onCreateCapsule: (payload: {
    title: string;
    body: string;
    openAt: string;
  }) => Promise<void> | void;
  onOpenCapsule: (capsuleId: string) => Promise<void> | void;
}

export function CapsulesView({
  capsules,
  onCreateCapsule,
  onOpenCapsule,
}: CapsulesViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [openDate, setOpenDate] = useState(() => {
    const nextWeek = new Date(Date.now() + 7 * 86400_000);
    return nextWeek.toISOString().slice(0, 10);
  });
  const [busy, setBusy] = useState(false);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim() || !body.trim() || !openDate) {
      setError('add a title, a message, and an opening date.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const openAtIso = new Date(`${openDate}T09:00:00Z`).toISOString();
      await onCreateCapsule({
        title: title.trim(),
        body: body.trim(),
        openAt: openAtIso,
      });
      setTitle('');
      setBody('');
      setShowForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'could not seal this capsule.');
    } finally {
      setBusy(false);
    }
  }

  async function handleOpen(id: string) {
    setError(null);
    setOpeningId(id);
    try {
      await onOpenCapsule(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'this capsule is still sealed.');
    } finally {
      setOpeningId(null);
    }
  }

  return (
    <div className="space-y-8 animate-settle">
      <header className="text-center space-y-2">
        <p className="font-serif italic text-[19px] text-terracotta inline-flex items-center gap-1.5">
          <Hourglass className="w-3.5 h-3.5" />
          time capsules
        </p>
        <h1 className="editorial-heading text-[40px] sm:text-[50px] text-ink lowercase">
          open when the time feels <span className="italic text-terracotta">right.</span>
        </h1>
        <p className="text-sm text-ink-soft max-w-md mx-auto leading-relaxed">
          seal a letter for a future date. contents stay locked until the day arrives.
        </p>
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="btn-warm !py-2 !px-4 !text-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            seal a letter
          </button>
        </div>
      </header>

      {showForm && (
        <form onSubmit={handleSubmit} className="paper-card p-5 sm:p-6 space-y-4 animate-settle">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="cap-title" className="block stamp-label mb-1.5">
                envelope label
              </label>
              <input
                id="cap-title"
                type="text"
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="open on your birthday..."
                className="w-full px-3 py-2 text-sm bg-paper border border-line-strong outline-none focus:border-terracotta"
              />
            </div>
            <div>
              <label htmlFor="cap-date" className="block stamp-label mb-1.5">
                opening date
              </label>
              <input
                id="cap-date"
                type="date"
                min={todayIsoDate()}
                value={openDate}
                onChange={(e) => setOpenDate(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-paper border border-line-strong outline-none focus:border-terracotta"
              />
            </div>
          </div>

          <div>
            <label htmlFor="cap-body" className="block stamp-label mb-1.5">
              letter inside
            </label>
            <textarea
              id="cap-body"
              rows={4}
              maxLength={2400}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="write something your person will love finding later..."
              className="w-full p-3.5 text-sm bg-paper border border-line-strong outline-none focus:border-terracotta resize-y leading-relaxed"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs text-terracotta">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs text-ink-muted hover:text-ink cursor-pointer"
            >
              cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="btn-warm !py-2 !px-5 !text-xs"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{busy ? 'sealing...' : 'seal capsule'}</span>
            </button>
          </div>
        </form>
      )}

      {error && !showForm && (
        <p role="alert" className="text-xs text-terracotta">
          {error}
        </p>
      )}

      {capsules.length === 0 ? (
        <div className="p-10 text-center border border-dashed border-line-strong bg-paper-warm/55">
          <p className="font-serif text-[25px] text-ink">no sealed letters yet.</p>
          <p className="mt-1 text-xs text-ink-muted">leave one for a future morning.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {capsules.map((cap) => {
            const isOpened = Boolean(cap.openedAt);
            const daysLeft = daysUntil(cap.openAt);
            return (
              <article
                key={cap.id}
                className={`p-6 rounded-2xl border flex flex-col justify-between gap-5 ${
                  isOpened
                    ? 'paper-card'
                    : cap.canOpen
                    ? 'letter-sheet border-terracotta/45'
                    : 'bg-paper-soft/65 border-dashed border-line-strong'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`stamp-label text-[10px] ${
                        isOpened ? 'text-sage' : cap.canOpen ? 'text-terracotta' : ''
                      }`}
                    >
                      {isOpened
                        ? `opened · ${formatLongDate(cap.openedAt!)}`
                        : cap.canOpen
                        ? 'eligible to open now'
                        : `sealed · ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left`}
                    </span>
                    {isOpened ? (
                      <MailOpen className="w-4 h-4 text-sage stroke-[1.5]" />
                    ) : (
                      <Lock
                        className={`w-4 h-4 stroke-[1.5] ${
                          cap.canOpen ? 'text-terracotta' : 'text-ink-muted'
                        }`}
                      />
                    )}
                  </div>

                  <h2 className="font-serif text-[26px] leading-tight text-ink">{cap.title}</h2>
                  <p className="text-xs text-ink-muted">
                    sealed by {cap.authorName.toLowerCase()} · opens {formatLongDate(cap.openAt)}
                    {cap.isSeeded ? ' · sample' : ''}
                  </p>

                  {isOpened && cap.body ? (
                    <div className="pt-3 border-t border-line/80">
                      <p className="text-[15px] leading-relaxed text-ink whitespace-pre-wrap">
                        {cap.body}
                      </p>
                    </div>
                  ) : cap.isAuthor && !isOpened && cap.body ? (
                    <div className="pt-3 border-t border-dashed border-line-strong">
                      <p className="stamp-label text-[10px] mb-1">your sealed note (author view)</p>
                      <p className="text-sm text-ink-soft italic leading-relaxed">{cap.body}</p>
                    </div>
                  ) : (
                    <div className="pt-3 border-t border-dashed border-line-strong">
                      <p className="text-xs text-ink-muted italic leading-relaxed">
                        {cap.canOpen
                          ? 'the date has arrived — break the seal to read this note.'
                          : 'contents are withheld by the server until the opening date.'}
                      </p>
                    </div>
                  )}
                </div>

                {!isOpened && cap.canOpen && (
                  <button
                    type="button"
                    disabled={openingId === cap.id}
                    onClick={() => handleOpen(cap.id)}
                    className="self-start btn-warm !py-2 !px-4 !text-xs"
                  >
                    <MailOpen className="w-3.5 h-3.5" />
                    <span>{openingId === cap.id ? 'opening...' : 'open capsule'}</span>
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
