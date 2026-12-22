import { Link } from 'react-router-dom';
import { ArrowUpRight, Disc3 } from 'lucide-react';
import { formatRelativeQuiet, isSafeExternalUrl } from '@/lib/format';
import type { PartnerListeningState } from '@/types/between';

interface ListeningStripProps {
  partner: PartnerListeningState | null;
  self: PartnerListeningState | null;
  settingsPath?: string;
  isDemo?: boolean;
}

function TrackLine({
  entry,
  labelPrefix,
}: {
  entry: PartnerListeningState;
  labelPrefix: string;
}) {
  const safeUrl = isSafeExternalUrl(entry.trackUrl) ? entry.trackUrl! : null;
  const safeArt = isSafeExternalUrl(entry.albumArtUrl) ? entry.albumArtUrl! : null;

  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="flex items-center gap-3.5 min-w-0">
        {safeArt ? (
          <img
            src={safeArt}
            alt={entry.album || entry.title || 'Album art'}
            className="w-11 h-11 object-cover shrink-0 border border-ink/10"
          />
        ) : (
          <div className="w-11 h-11 bg-paper-soft flex items-center justify-center shrink-0 text-ink-muted border border-line">
            <Disc3
              className={`w-5 h-5 stroke-[1.35] ${
                entry.isPlaying ? 'animate-spin [animation-duration:8s] text-rust' : ''
              }`}
            />
          </div>
        )}

        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-ink-muted">
            <span className="text-ink-soft">
              {labelPrefix}{' '}
              {entry.isPlaying ? 'is listening now' : 'last listened'}
            </span>
            {entry.isPlaying && (
              <span className="inline-flex items-end gap-[2px] h-2.5" aria-label="Playing">
                <span className="w-[2px] h-2 bg-rust animate-pulse" />
                <span className="w-[2px] h-2.5 bg-rust animate-pulse [animation-delay:160ms]" />
                <span className="w-[2px] h-1.5 bg-rust animate-pulse [animation-delay:320ms]" />
              </span>
            )}
            {!entry.isPlaying && entry.playedAt && (
              <span className="text-ink-faint">· {formatRelativeQuiet(entry.playedAt)}</span>
            )}
            {entry.isSample && (
              <span className="text-[11px] text-ink-faint">(sample)</span>
            )}
          </div>

          <p className="text-[15px] text-ink truncate leading-snug mt-0.5">
            {entry.title ? (
              <>
                <span className="font-medium">{entry.title}</span>
                {entry.artist && (
                  <span className="text-ink-soft"> — {entry.artist}</span>
                )}
              </>
            ) : (
              <span className="text-ink-muted">nothing played recently</span>
            )}
          </p>
        </div>
      </div>

      {safeUrl && (
        <a
          href={safeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs text-ink-muted hover:text-ink transition-colors shrink-0"
        >
          <span className="hidden sm:inline">spotify</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </a>
      )}
    </div>
  );
}

export function ListeningStrip({
  partner,
  self,
  settingsPath = '/app/settings',
  isDemo = false,
}: ListeningStripProps) {
  const showPartner = Boolean(partner && partner.connected && partner.title);
  const showSelf = Boolean(self && self.connected && self.title);

  if (!showPartner && !showSelf) {
    if (isDemo) return null;
    return (
      <div className="py-3.5 border-y border-line flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
        <span className="inline-flex items-center gap-2">
          <Disc3 className="w-4 h-4 stroke-[1.4]" />
          <span>connect spotify to see what your partner is listening to right now.</span>
        </span>
        <Link
          to={settingsPath}
          className="text-ink underline underline-offset-4 hover:text-rust transition-colors"
        >
          connect spotify
        </Link>
      </div>
    );
  }

  return (
    <section
      aria-label="Spotify listening presence"
      className="border-y border-line divide-y divide-line/60"
    >
      {showPartner && partner && (
        <TrackLine entry={partner} labelPrefix={partner.name.toLowerCase()} />
      )}
      {showSelf && self && !showPartner && (
        <TrackLine entry={self} labelPrefix="you" />
      )}
      {!showPartner && partner && !isDemo && (
        <div className="py-2.5 text-xs text-ink-faint flex items-center justify-between">
          <span>{partner.name.toLowerCase()} hasn&apos;t connected spotify yet.</span>
          <Link to={settingsPath} className="hover:text-ink underline underline-offset-4">
            manage
          </Link>
        </div>
      )}
    </section>
  );
}
