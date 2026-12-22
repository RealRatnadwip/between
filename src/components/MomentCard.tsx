import { Bookmark, BookmarkCheck, Music2, ArrowUpRight, Camera, StickyNote } from 'lucide-react';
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
      className={`group relative transition-transform duration-300 ${
        hasImage
          ? 'photo-print'
          : moment.kind === 'note'
          ? 'bg-[#fbf7ef] border border-[#e3dac6] shadow-xs p-5'
          : 'paper-card p-5'
      } ${subtleTilt ? 'md:odd:-rotate-[0.45deg] md:even:rotate-[0.45deg] md:hover:rotate-0' : ''}`}
    >
      {hasImage && (
        <div className="mb-3 overflow-hidden bg-paper-soft border border-line/70 aspect-[4/3]">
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
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                isSelf ? 'bg-sage' : 'bg-terracotta'
              }`}
              aria-hidden="true"
            />
            <span className="text-xs font-medium text-ink truncate">
              {moment.authorName.toLowerCase()}
            </span>
            {moment.isSeeded && (
              <span className="stamp-label text-[10px] px-1.5 py-0.5 border border-line bg-paper-soft/80 text-ink-muted shrink-0">
                sample
              </span>
            )}
          </div>
          <span className="stamp-label shrink-0" title={formatTimeStamp(moment.createdAt)}>
            {formatRelativeQuiet(moment.createdAt)}
          </span>
        </div>

        <p
          className={`text-[15px] leading-relaxed text-ink whitespace-pre-wrap ${
            moment.kind === 'note' ? 'font-serif text-[21px] leading-[1.35]' : ''
          }`}
        >
          {moment.body}
        </p>

        {hasSong && (
          <div className="mt-3.5 p-3 bg-paper-soft/75 border border-line flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 border border-line bg-paper-warm flex items-center justify-center shrink-0 text-terracotta">
                <Music2 className="w-4 h-4 stroke-[1.5]" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink truncate">
                  {moment.songTitle || 'shared song'}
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
                className="inline-flex items-center gap-1 text-xs text-ink-soft hover:text-terracotta transition-colors shrink-0"
              >
                listen
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        )}

        <div className="mt-4 pt-3 border-t border-line/70 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-ink-muted text-[11px]">
            {moment.kind === 'photo' && <Camera className="w-3.5 h-3.5 stroke-[1.5]" />}
            {moment.kind === 'note' && <StickyNote className="w-3.5 h-3.5 stroke-[1.5]" />}
            {moment.kind === 'song' && <Music2 className="w-3.5 h-3.5 stroke-[1.5]" />}
            <span className="font-mono uppercase tracking-[0.06em]">
              {moment.moodLabel || moment.kind}
            </span>
          </div>

          {onSaveToMemory && (
            <button
              type="button"
              disabled={moment.savedAsMemory || saving}
              onClick={() => onSaveToMemory(moment.id)}
              className={`inline-flex items-center gap-1.5 text-xs transition-colors cursor-pointer disabled:cursor-default ${
                moment.savedAsMemory
                  ? 'text-sage'
                  : 'text-ink-muted hover:text-terracotta'
              }`}
            >
              {moment.savedAsMemory ? (
                <>
                  <BookmarkCheck className="w-3.5 h-3.5 stroke-[1.6]" />
                  <span>saved to memories</span>
                </>
              ) : (
                <>
                  <Bookmark className="w-3.5 h-3.5 stroke-[1.5]" />
                  <span>{saving ? 'saving...' : 'keep as memory'}</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
