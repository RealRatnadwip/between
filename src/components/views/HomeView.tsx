import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy, Lock } from 'lucide-react';
import { MomentCard } from '@/components/MomentCard';
import { ListeningStrip } from '@/components/ListeningStrip';
import {
  daysUntil,
  formatLocalTimeForZone,
  formatShortDate,
  getMemberLabel,
  getShortCityFromTimezone,
} from '@/lib/format';
import type {
  CapsuleItem,
  MemoryItem,
  MomentItem,
  PartnerListeningState,
  SameMomentSession,
  SpaceSummary,
  UserSummary,
} from '@/types/between';

interface HomeViewProps {
  basePath: '/app' | '/app/demo';
  user: UserSummary;
  space: SpaceSummary;
  moments: MomentItem[];
  sameMomentSessions: SameMomentSession[];
  memories: MemoryItem[];
  capsules: CapsuleItem[];
  partnerListening?: PartnerListeningState | null;
  selfListening?: PartnerListeningState | null;
  isDemo?: boolean;
  onSaveMomentToMemory: (momentId: string) => void;
}

export function HomeView({
  basePath,
  user,
  space,
  moments,
  sameMomentSessions,
  memories,
  capsules,
  partnerListening = null,
  selfListening = null,
  isDemo = false,
  onSaveMomentToMemory,
}: HomeViewProps) {
  const [, setTick] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => setTick((t) => t + 1), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const partner = space.members.find((m) => m.id !== user.id);
  const myMember = space.members.find((m) => m.id === user.id);
  const selfLabel = myMember ? getMemberLabel(myMember) : user.displayName;
  const partnerLabel = partner ? getMemberLabel(partner) : '';
  const myTz = myMember?.timezone || user.timezone;
  const partnerTz = partner?.timezone;

  const recentMoments = moments.slice(0, 4);
  const activeSession =
    sameMomentSessions.find((s) => s.status !== 'revealed') || sameMomentSessions[0];
  const nextCapsule = capsules.find((c) => !c.openedAt);
  const highlightMemory = memories[0];

  const myResponse = activeSession?.responses.find((r) => r.authorId === user.id);
  const partnerResponse = activeSession?.responses.find((r) => r.authorId !== user.id);

  const inviteUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/join/${space.inviteCode}`
      : `/join/${space.inviteCode}`;

  function handleCopyInvite() {
    navigator.clipboard?.writeText(inviteUrl).then(() => {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    });
  }

  return (
    <div className="space-y-12 animate-settle">
      <header className="space-y-2">
        <h1 className="editorial-heading text-[40px] sm:text-[48px] text-ink">
          {partner
            ? `${selfLabel} & ${partnerLabel}`
            : space.name}
        </h1>
        {partner ? (
          <p className="text-sm text-ink-muted font-mono">
            {getShortCityFromTimezone(myTz)} {formatLocalTimeForZone(myTz)}
            <span className="mx-3 text-line-strong">/</span>
            {getShortCityFromTimezone(partnerTz)} {formatLocalTimeForZone(partnerTz)}
          </p>
        ) : (
          <p className="text-sm text-ink-soft">
            Waiting for your partner to open the invite link.
          </p>
        )}
      </header>

      <ListeningStrip
        partner={partnerListening}
        self={selfListening}
        settingsPath="/app/settings"
        isDemo={isDemo}
      />

      {!partner && !isDemo && (
        <section className="paper-panel p-5 space-y-3">
          <p className="text-sm text-ink font-medium">Invite your partner</p>
          <p className="text-xs text-ink-soft leading-relaxed">
            Share this link. Once they sign up or log in, both of you land straight inside this
            room every time.
          </p>
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 pt-1">
            <code className="flex-1 text-xs bg-paper border border-line px-3 py-2 text-ink break-all">
              {inviteUrl}
            </code>
            <button type="button" onClick={handleCopyInvite} className="btn-warm !py-2 !text-xs shrink-0">
              {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedLink ? 'Copied' : 'Copy link'}
            </button>
          </div>
        </section>
      )}

      {activeSession && (
        <section className="pb-10 border-b border-line grid md:grid-cols-12 gap-5 items-end">
          <div className="md:col-span-8 space-y-2.5">
            <p className="text-xs text-ink-muted">
              Same moment
              {activeSession.status === 'ready' && (
                <span className="text-rust"> · ready to reveal</span>
              )}
              {activeSession.status === 'open' && myResponse && (
                <span> · waiting on {partnerLabel.toLowerCase() || 'partner'}</span>
              )}
            </p>
            <h2 className="font-serif text-[30px] sm:text-[34px] leading-[1.16] text-ink">
              {activeSession.promptText}
            </h2>
            {partner && (
              <p className="text-xs text-ink-faint">
                {selfLabel}: {myResponse ? 'sealed' : 'not yet'}
                {' · '}
                {partnerLabel}: {partnerResponse ? 'sealed' : 'not yet'}
              </p>
            )}
          </div>
          <div className="md:col-span-4 flex md:justify-end">
            <Link to={`${basePath}/same-moment`} className="btn-soft">
              {activeSession.status === 'ready'
                ? 'Reveal both'
                : myResponse
                ? 'Open prompt'
                : 'Write answer'}
            </Link>
          </div>
        </section>
      )}

      <section className="space-y-6">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-sm text-ink-muted">Left lately</h2>
          <Link
            to={`${basePath}/moments`}
            className="text-sm text-ink underline underline-offset-4 decoration-line-strong hover:decoration-ink"
          >
            Leave a moment
          </Link>
        </div>

        {recentMoments.length === 0 ? (
          <div className="py-10 border-t border-line text-sm text-ink-muted space-y-3">
            <p>Nothing left here yet.</p>
            <Link to={`${basePath}/moments`} className="btn-soft">
              Leave the first note
            </Link>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-8 items-start">
            {recentMoments.map((m) => (
              <MomentCard
                key={m.id}
                moment={m}
                isSelf={m.authorId === user.id}
                onSaveToMemory={onSaveMomentToMemory}
                subtleTilt
              />
            ))}
          </div>
        )}
      </section>

      {(nextCapsule || highlightMemory) && (
        <section className="pt-8 border-t border-line grid sm:grid-cols-2 gap-8 text-sm">
          {nextCapsule && (
            <Link to={`${basePath}/capsules`} className="group block space-y-1.5">
              <p className="text-xs text-ink-faint inline-flex items-center gap-1.5">
                <Lock className="w-3 h-3" />
                {nextCapsule.canOpen ? 'Letter ready to open' : 'Sealed letter'}
              </p>
              <p className="font-serif text-[24px] text-ink group-hover:text-rust transition-colors leading-tight">
                {nextCapsule.title}
              </p>
              <p className="text-xs text-ink-muted">
                {nextCapsule.canOpen
                  ? `From ${nextCapsule.authorName}`
                  : `Opens ${formatShortDate(nextCapsule.openAt)} (${daysUntil(nextCapsule.openAt)} days)`}
              </p>
            </Link>
          )}

          {highlightMemory && (
            <Link to={`${basePath}/memories`} className="group block space-y-1.5">
              <p className="text-xs text-ink-faint">From the diary</p>
              <p className="font-serif text-[24px] text-ink group-hover:text-rust transition-colors leading-tight">
                {highlightMemory.title}
              </p>
              <p className="text-xs text-ink-muted line-clamp-2 leading-relaxed">
                {highlightMemory.body}
              </p>
            </Link>
          )}
        </section>
      )}
    </div>
  );
}
