import { Bookmark, BookmarkCheck, Music2, ArrowUpRight } from 'lucide-react';
import type { MomentItem } from '@/types/between';
import { formatRelativeQuiet, formatTimeStamp, isSafeExternalUrl } from '@/lib/format';

interface MomentCardProps {
  moment: MomentItem;
  isSelf?: boolean;
  onSaveToMemory?: (momentId: string) => void;
  saving?: boolean;
  subtleTilt?: boolean;
}

export function MomentCard({
  moment,
  isSelf = false,
  onSaveToMemory,
  saving = false,
  subtleTilt = false,
}: MomentCardProps) {
  const hasImage = Boolean(moment.mediaUrl && isSafeExternalUrl(moment.mediaUrl));
  const hasSong = moment.kind === 'song' && (moment.songTitle || moment.songUrl);
  const safeSongUrl = isSafeExternalUrl(moment.songUrl) ? moment.songUrl! : null;

  if (hasImage) {
    return (
      <figure
        className={`photo-print transition-transform duration-300 ${
          subtleTilt ? 'md:odd:-rotate-[0.6deg] md:even:rotate-[0.6deg] md:hover:rotate-0' : ''
        }`}
      >
        <img
          src={moment.mediaUrl!}
          alt={moment.body.slice(0, 80)}
          loading="lazy"
          className="w-full aspect-[4/3] object-cover"
        />
        <figcaption className="mt-3 px-0.5 space-y-2">
          <p className="text-[15px] leading-snug text-ink">{moment.body}</p>
          <div className="flex items-center justify-between gap-2 text-xs text-ink-faint">
            <span>
              <span className={isSelf ? 'text-ink-soft' : 'text-rust'}>
                {moment.authorName.toLowerCase()}
              </span>{' '}
              · {formatRelativeQuiet(moment.createdAt)}
              {moment.isSeeded ? ' · sample' : ''}
            </span>
            {onSaveToMemory && (
              <button
                type="button"
                disabled={moment.savedAsMemory || saving}
                onClick={() => onSaveToMemory(moment.id)}
                className="hover:text-ink transition-colors cursor-pointer disabled:text-sage disabled:cursor-default inline-flex items-center gap-1 py-1 -my-1"
              >
                {moment.savedAsMemory ? (
                  <>
                    <BookmarkCheck className="w-3.5 h-3.5" />
                    saved
                  </>
                ) : (
                  <>
                    <Bookmark className="w-3.5 h-3.5" />
                    {saving ? '...' : 'keep'}
                  </>
                )}
              </button>
            )}
          </div>
        </figcaption>
      </figure>
    );
  }

  return (
    <article
      className={`border-t border-line pt-4 pb-2 space-y-3 ${
        moment.kind === 'note' ? 'border-l-2 border-l-rust/45 pl-4 border-t-0 py-1' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2 text-xs text-ink-faint">
        <span>
          <span className={isSelf ? 'text-ink-soft font-medium' : 'text-rust font-medium'}>
            {moment.authorName.toLowerCase()}
          </span>
          {moment.moodLabel && <span> — {moment.moodLabel}</span>}
          {moment.isSeeded && <span> · sample</span>}
        </span>
        <span title={formatTimeStamp(moment.createdAt)}>
          {formatRelativeQuiet(moment.createdAt)}
        </span>
      </div>

      <p
        className={`leading-relaxed text-ink whitespace-pre-wrap ${
          moment.kind === 'note'
            ? 'font-serif text-[25px] leading-[1.28]'
            : 'text-[15px]'
        }`}
      >
        {moment.body}
      </p>

      {hasSong && (
        <div className="flex items-center justify-between gap-3 py-2.5 border-y border-line/70 text-sm">
          <div className="flex items-center gap-2.5 min-w-0">
            <Music2 className="w-4 h-4 text-rust shrink-0 stroke-[1.5]" />
            <span className="truncate text-ink">
              {moment.songTitle || 'shared song'}
              {moment.songArtist && (
                <span className="text-ink-muted"> — {moment.songArtist}</span>
              )}
            </span>
          </div>
          {safeSongUrl && (
            <a
              href={safeSongUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 text-xs text-ink-muted hover:text-ink shrink-0"
            >
              open <ArrowUpRight className="w-3 h-3" />
            </a>
          )}
        </div>
      )}

      {onSaveToMemory && (
        <div className="pt-0.5">
          <button
            type="button"
            disabled={moment.savedAsMemory || saving}
            onClick={() => onSaveToMemory(moment.id)}
            className="text-xs text-ink-faint hover:text-ink transition-colors cursor-pointer disabled:text-sage disabled:cursor-default inline-flex items-center gap-1 py-2 -my-2"
          >
            {moment.savedAsMemory ? (
              <>
                <BookmarkCheck className="w-3.5 h-3.5" />
                saved to diary
              </>
            ) : (
              <>
                <Bookmark className="w-3.5 h-3.5" />
                {saving ? 'saving...' : 'keep in diary'}
              </>
            )}
          </button>
        </div>
      )}
    </article>
  );
}
