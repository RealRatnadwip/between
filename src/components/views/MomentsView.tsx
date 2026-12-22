import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Camera, Music2, StickyNote, Feather, Upload, X } from 'lucide-react';
import { MomentCard } from '@/components/MomentCard';
import { api } from '@/lib/api';
import { prepareImageForUpload } from '@/lib/imagePrep';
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
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadNote, setUploadNote] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  async function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploadNote(null);
    setUploadingPhoto(true);
    try {
      const prepared = await prepareImageForUpload(file);
      if (isDemo) {
        // In demo mode keep preview strictly local (never hits Neon).
        setMediaUrl(`data:${prepared.mimeType};base64,${prepared.dataBase64}`);
        setUploadNote('added locally for this sample room.');
      } else {
        const uploaded = await api.uploadMedia({
          dataBase64: prepared.dataBase64,
          mimeType: prepared.mimeType,
        });
        setMediaUrl(uploaded.url);
        const kb = Math.max(1, Math.round(uploaded.sizeBytes / 1024));
        setUploadNote(`stored privately in Neon (${kb} KB).`);
      }
      URL.revokeObjectURL(prepared.previewUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'could not upload photo.');
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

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
      setUploadNote(null);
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
      <header className="space-y-1.5">
        <h1 className="editorial-heading text-[40px] sm:text-[46px] text-ink">
          Moments
        </h1>
        <p className="text-sm text-ink-muted">
          Leave a note, a photograph, or a song from today.
        </p>
      </header>

      {/* Plain flat composer */}
      <form onSubmit={handleSubmit} className="border-y border-line py-6 space-y-4">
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
          <div className="space-y-3 p-4 border border-line bg-paper-soft/45">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleFileSelect}
                  className="sr-only"
                  id="moment-photo-file"
                />
                <label
                  htmlFor="moment-photo-file"
                  className={`btn-soft !py-1.5 !px-3.5 !text-xs ${
                    uploadingPhoto ? 'opacity-60 pointer-events-none' : ''
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingPhoto ? 'uploading...' : 'Upload photo'}</span>
                </label>
                <span className="text-xs text-ink-faint">
                  {isDemo
                    ? 'sample mode (stored in browser)'
                    : 'resized & stored privately in Neon (max 2 MB)'}
                </span>
              </div>
              {uploadNote && <span className="text-xs text-sage">{uploadNote}</span>}
            </div>

            {mediaUrl && (
              <div className="relative inline-block">
                <img
                  src={mediaUrl}
                  alt="Selected preview"
                  className="w-40 h-28 object-cover border border-line bg-paper-warm"
                />
                <button
                  type="button"
                  onClick={() => {
                    setMediaUrl('');
                    setUploadNote(null);
                  }}
                  aria-label="Remove photo"
                  className="absolute -top-2 -right-2 w-6 h-6 bg-ink text-paper flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="space-y-2 pt-1">
              <label className="block text-[11px] text-ink-faint" htmlFor="moment-photo-url">
                or paste an image URL / choose a sample film photo
              </label>
              <input
                id="moment-photo-url"
                type="text"
                value={mediaUrl.startsWith('data:') ? '' : mediaUrl}
                onChange={(e) => {
                  setMediaUrl(e.target.value);
                  setUploadNote(null);
                }}
                placeholder="https://..."
                className="field-quiet !py-1.5 !text-xs"
              />
              <div className="flex flex-wrap gap-2">
                {SAMPLE_PLATES.map((plate) => (
                  <button
                    key={plate.url}
                    type="button"
                    onClick={() => {
                      setMediaUrl(plate.url);
                      setUploadNote(null);
                    }}
                    className={`px-2.5 py-1 text-[11px] border cursor-pointer transition-colors ${
                      mediaUrl === plate.url
                        ? 'border-ink bg-paper-warm text-ink'
                        : 'border-line bg-paper-warm/70 text-ink-soft hover:text-ink'
                    }`}
                  >
                    {plate.label}
                  </button>
                ))}
              </div>
            </div>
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
