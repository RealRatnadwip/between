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

  return (
    <article
      className={`group relative transition-transform duration-500 ${
        hasImage
          ? 'photo-print tape-strip'
          : moment.kind === 'note'
          ? 'letter-sheet p-5 sm:p-6'
          : 'paper-card p-5 sm:p-6'
      } ${subtleTilt ? 'md:odd:-rotate-[0.6deg] md:even:rotate-[0.6deg] md:hover:rotate-0' : ''}`}
    >
      {hasImage && (
        <div className="mb-3 overflow-hidden rounded-[2px] bg-paper-soft aspect-[4/3]">
          <img
            src={moment.mediaUrl!}
            alt={moment.body.slice(0, 80)}
            loading="lazy"
            className="w-full h-full object-cover"
          />
        </div>
      )}

      <div className={hasImage ? 'px-1' : ''}>
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                isSelf ? 'bg-sage/85' : 'bg-terracotta/85'
              }`}
              aria-hidden="true"
            />
            <span className="text-[13px] font-medium text-ink truncate">
              {moment.authorName.toLowerCase()}
            </span>
            {moment.isSeeded && (
              <span className="text-[11px] text-ink-faint italic">sample</span>
            )}
          </div>
          <span
            className="text-[11px] text-ink-muted shrink-0"
            title={formatTimeStamp(moment.createdAt)}
          >
            {formatRelativeQuiet(moment.createdAt)}
          </span>
        </div>

        <p
          className={`leading-relaxed text-ink whitespace-pre-wrap ${
            moment.kind === 'note' || hasImage
              ? 'font-serif text-[22px] sm:text-[24px] leading-[1.3]'
              : 'text-[15px]'
          }`}
        >
          {moment.body}
        </p>

        {hasSong && (
          <div className="mt-4 px-3.5 py-3 rounded-2xl bg-paper-soft/75 border border-line/70 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-full bg-paper-warm border border-line flex items-center justify-center shrink-0 text-terracotta">
                <Music2 className="w-4 h-4 stroke-[1.5]" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink truncate">
                  {moment.songTitle || 'a song for you'}
                </p>
                {moment.songArtist && (
                  <p className="text-xs text-ink-muted truncate">{moment.songArtist}</p>
                )}
              </div>
            </div>
            {safeSongUrl && (
              <a
                href={safeSongUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-terracotta hover:underline underline-offset-4 shrink-0"
              >
                listen
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        )}

        <div className="mt-4 pt-3 border-t border-line/55 flex items-center justify-between gap-2 text-xs">
          <span className="font-serif italic text-[15px] text-ink-muted">
            {moment.moodLabel || (moment.kind === 'photo' ? 'snapshot' : moment.kind)}
          </span>

          {onSaveToMemory && (
            <button
              type="button"
              disabled={moment.savedAsMemory || saving}
              onClick={() => onSaveToMemory(moment.id)}
              className={`inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:cursor-default ${
                moment.savedAsMemory
                  ? 'text-sage'
                  : 'text-ink-muted hover:text-terracotta'
              }`}
            >
              {moment.savedAsMemory ? (
                <>
                  <BookmarkCheck className="w-3.5 h-3.5 stroke-[1.6]" />
                  <span>kept</span>
                </>
              ) : (
                <>
                  <Bookmark className="w-3.5 h-3.5 stroke-[1.5]" />
                  <span>{saving ? 'keeping...' : 'keep this'}</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
