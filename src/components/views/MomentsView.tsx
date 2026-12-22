import { useState, type FormEvent } from 'react';
import { Camera, Music2, StickyNote, Feather } from 'lucide-react';
import { MomentCard } from '@/components/MomentCard';
import type { MomentItem, MomentKind, UserSummary } from '@/types/between';

const SAMPLE_PLATES = [
  { label: 'sky window', url: '/images/sky-window.jpg' },
  { label: 'tea & notebook', url: '/images/tea-window.jpg' },
  { label: 'bookstore dog', url: '/images/bookstore-corner.jpg' },
  { label: 'two mugs', url: '/images/two-mugs.jpg' },
];

interface MomentsViewProps {
  user: UserSummary;
  moments: MomentItem[];
  isDemo?: boolean;
  onCreateMoment: (payload: {
    kind: MomentKind;
    body: string;
    mediaUrl?: string;
    songTitle?: string;
    songArtist?: string;
    songUrl?: string;
    moodLabel?: string;
  }) => Promise<void> | void;
  onSaveToMemory: (momentId: string) => Promise<void> | void;
}

export function MomentsView({
  user,
  moments,
  isDemo = false,
  onCreateMoment,
  onSaveToMemory,
}: MomentsViewProps) {
  const [kind, setKind] = useState<MomentKind>('text');
  const [body, setBody] = useState('');
  const [moodLabel, setMoodLabel] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [songTitle, setSongTitle] = useState('');
  const [songArtist, setSongArtist] = useState('');
  const [songUrl, setSongUrl] = useState('');
  const [filter, setFilter] = useState<'all' | MomentKind>('all');
  const [submitting, setSubmitting] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const visible = filter === 'all' ? moments : moments.filter((m) => m.kind === filter);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!body.trim()) {
      setError('write a little something first.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await onCreateMoment({
        kind,
        body: body.trim(),
        moodLabel: moodLabel.trim() || undefined,
        mediaUrl: kind === 'photo' ? mediaUrl.trim() || undefined : undefined,
        songTitle: kind === 'song' ? songTitle.trim() || undefined : undefined,
        songArtist: kind === 'song' ? songArtist.trim() || undefined : undefined,
        songUrl: kind === 'song' ? songUrl.trim() || undefined : undefined,
      });
      setBody('');
      setMoodLabel('');
      setMediaUrl('');
      setSongTitle('');
      setSongArtist('');
      setSongUrl('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'could not leave this moment.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSave(id: string) {
    setSavingId(id);
    try {
      await onSaveToMemory(id);
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="space-y-9 animate-settle">
      <header className="text-center space-y-2">
        <p className="font-serif italic text-[19px] text-sage">moments, not messages</p>
        <h1 className="editorial-heading text-[40px] sm:text-[50px] text-ink lowercase">
          leave a little something
        </h1>
        <p className="text-sm text-ink-soft max-w-md mx-auto leading-relaxed">
          not a chat thread. just a quiet table where you both set down small pieces of your day.
        </p>
      </header>

      {/* Quiet composer */}
      <form onSubmit={handleSubmit} className="tracing-sheet p-5 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'text', label: 'moment', icon: Feather },
                { id: 'note', label: 'tiny note', icon: StickyNote },
                { id: 'photo', label: 'photo', icon: Camera },
                { id: 'song', label: 'song', icon: Music2 },
              ] as const
            ).map(({ id, label, icon: Icon }) => {
              const active = kind === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setKind(id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs border transition-colors cursor-pointer ${
                    active
                      ? 'bg-terracotta text-paper border-terracotta'
                      : 'bg-paper text-ink-soft border-line hover:text-ink'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 stroke-[1.5]" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
          <span className="stamp-label">leaving as {user.displayName.toLowerCase()}</span>
        </div>

        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={3}
          maxLength={1200}
          placeholder={
            kind === 'song'
              ? 'why this song reminded you of them...'
              : kind === 'note'
              ? 'a tiny handwritten thought...'
              : kind === 'photo'
              ? 'what was happening when you took this...'
              : 'what did your afternoon look like?'
          }
          className="field-quiet resize-y leading-relaxed"
        />

        {kind === 'photo' && (
          <div className="space-y-3 p-4 rounded-2xl bg-paper-soft/55 border border-line">
            <label className="block text-xs text-ink-muted" htmlFor="moment-photo-url">
              photo link (https url) or pick a film photo
            </label>
            <input
              id="moment-photo-url"
              type="text"
              value={mediaUrl}
              onChange={(e) => setMediaUrl(e.target.value)}
              placeholder="https://... or choose below"
              className="field-quiet !py-2 !text-xs"
            />
            <div className="flex flex-wrap gap-2">
              {SAMPLE_PLATES.map((plate) => (
                <button
                  key={plate.url}
                  type="button"
                  onClick={() => setMediaUrl(plate.url)}
                  className={`px-3 py-1 rounded-full text-[11px] border cursor-pointer transition-colors ${
                    mediaUrl === plate.url
                      ? 'border-terracotta bg-terracotta-wash text-terracotta'
                      : 'border-line bg-paper-warm text-ink-soft hover:text-ink'
                  }`}
                >
                  {plate.label}
                </button>
              ))}
            </div>
            {!isDemo && (
              <p className="text-[11px] text-ink-muted">
                Tip: images are referenced by URL rather than stored inside PostgreSQL.
              </p>
            )}
          </div>
        )}

        {kind === 'song' && (
          <div className="grid sm:grid-cols-3 gap-3 p-3.5 bg-paper-soft/65 border border-line">
            <input
              type="text"
              value={songTitle}
              onChange={(e) => setSongTitle(e.target.value)}
              placeholder="song title"
              className="px-3 py-2 text-xs bg-paper-warm border border-line-strong outline-none focus:border-terracotta"
            />
            <input
              type="text"
              value={songArtist}
              onChange={(e) => setSongArtist(e.target.value)}
              placeholder="artist"
              className="px-3 py-2 text-xs bg-paper-warm border border-line-strong outline-none focus:border-terracotta"
            />
            <input
              type="url"
              value={songUrl}
              onChange={(e) => setSongUrl(e.target.value)}
              placeholder="listen link (optional)"
              className="px-3 py-2 text-xs bg-paper-warm border border-line-strong outline-none focus:border-terracotta"
            />
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <input
            type="text"
            maxLength={40}
            value={moodLabel}
            onChange={(e) => setMoodLabel(e.target.value)}
            placeholder="optional stamp (e.g. rain, bus home)"
            className="px-3 py-1.5 text-xs bg-paper border border-line text-ink placeholder:text-ink-faint focus:border-terracotta outline-none w-full sm:w-64"
          />

          <button
            type="submit"
            disabled={submitting}
            className="btn-warm !py-2 !px-5 !text-xs"
          >
            {submitting ? 'leaving...' : 'leave this moment'}
          </button>
        </div>

        {error && (
          <p role="alert" className="text-xs text-terracotta">
            {error}
          </p>
        )}
      </form>

      {/* Subtle filter row */}
      <div className="flex flex-wrap items-center gap-2">
        {(['all', 'text', 'note', 'photo', 'song'] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`px-3 py-1 text-xs border transition-colors cursor-pointer ${
              filter === f
                ? 'border-ink bg-paper-soft text-ink font-medium'
                : 'border-transparent text-ink-muted hover:text-ink'
            }`}
          >
            {f === 'all' ? `all (${moments.length})` : f}
          </button>
        ))}
      </div>

      {/* Moments grid */}
      {visible.length === 0 ? (
        <div className="p-10 text-center border border-dashed border-line-strong bg-paper-warm/50">
          <p className="font-serif text-[24px] text-ink">no moments in this view yet.</p>
          <p className="mt-1 text-xs text-ink-muted">leave the first one above.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5 items-start">
          {visible.map((m) => (
            <MomentCard
              key={m.id}
              moment={m}
              isSelf={m.authorId === user.id}
              onSaveToMemory={handleSave}
              saving={savingId === m.id}
              subtleTilt
            />
          ))}
        </div>
      )}
    </div>
  );
}
