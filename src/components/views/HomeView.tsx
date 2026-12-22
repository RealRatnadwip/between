import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Copy, Lock } from 'lucide-react';
import { MomentCard } from '@/components/MomentCard';
import {
  daysUntil,
  formatLocalTimeForZone,
  formatShortDate,
  getDayPeriodForZone,
  getShortCityFromTimezone,
} from '@/lib/format';
import type {
  CapsuleItem,
  MemoryItem,
  MomentItem,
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
      {/* Emotional centerpiece: Two people, two clocks, one soft quiet room */}
      <section className="text-center space-y-6 pt-2">
        <div className="inline-flex items-center justify-center -space-x-3" aria-hidden="true">
          <div className="w-14 h-14 rounded-full bg-sage-wash/90 border border-sage/35 flex items-center justify-center font-serif text-[26px] text-ink shadow-xs">
            {user.displayName.slice(0, 1).toLowerCase()}
          </div>
          <div className="w-14 h-14 rounded-full bg-terracotta-wash/90 border border-terracotta/35 flex items-center justify-center font-serif text-[26px] text-ink shadow-xs">
            {partner ? partner.displayName.slice(0, 1).toLowerCase() : '·'}
          </div>
        </div>

        <div className="space-y-2.5">
          <h1 className="editorial-heading text-[42px] sm:text-[56px] text-ink lowercase">
            {partner
              ? `${user.displayName.toLowerCase()} & ${partner.displayName.toLowerCase()}`
              : 'leaving the door open for your person.'}
          </h1>

          {partner ? (
            <p className="text-sm sm:text-[15px] text-ink-soft">
              <span>
                {formatLocalTimeForZone(myTz)} {getDayPeriodForZone(myTz)} in{' '}
                {getShortCityFromTimezone(myTz)}
              </span>
              <span className="mx-2.5 text-terracotta">·</span>
              <span>
                {formatLocalTimeForZone(partnerTz)} {getDayPeriodForZone(partnerTz)} in{' '}
                {getShortCityFromTimezone(partnerTz)}
              </span>
            </p>
          ) : (
            <p className="text-sm sm:text-[15px] text-ink-soft max-w-md mx-auto leading-relaxed">
              send this link to your partner. once they open it and sign in, both of you land
              straight inside this same room.
            </p>
          )}
        </div>

        {/* Unmistakable warm invite card whenever the creator is waiting for their person */}
        {!partner && !isDemo && (
          <div className="max-w-lg mx-auto letter-sheet p-5 sm:p-6 space-y-4">
            <div className="text-left">
              <p className="font-serif italic text-[18px] text-terracotta">your private room link</p>
              <p className="mt-1 text-xs sm:text-sm font-mono text-ink break-all bg-paper-warm rounded-xl border border-line px-3.5 py-2.5">
                {inviteUrl}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-ink-muted">
                code: <strong className="font-mono text-ink">{space.inviteCode}</strong>
              </span>
              <button type="button" onClick={handleCopyInvite} className="btn-warm !py-2 !px-4 !text-xs">
                {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedLink ? 'link copied' : 'copy invite link'}</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Today's Same Moment — resting like a folded cream letter */}
      {activeSession && (
        <section className="tracing-sheet p-6 sm:p-9 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-serif italic text-[19px] text-terracotta">
              same moment
            </span>
            <span className="text-xs text-ink-muted">
              {activeSession.status === 'revealed'
                ? 'both answers opened'
                : activeSession.status === 'ready'
                ? 'both sealed · ready to open'
                : myResponse
                ? 'your answer is tucked inside'
                : 'waiting for both of you'}
            </span>
          </div>

          <h2 className="editorial-heading text-[30px] sm:text-[38px] text-ink leading-[1.15]">
            &ldquo;{activeSession.promptText}&rdquo;
          </h2>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span
                className={`px-3 py-1 rounded-full ${
                  myResponse
                    ? 'bg-sage-wash text-sage'
                    : 'bg-paper-soft text-ink-muted'
                }`}
              >
                {user.displayName.toLowerCase()}: {myResponse ? 'sealed' : 'not yet'}
              </span>
              {partner && (
                <span
                  className={`px-3 py-1 rounded-full ${
                    partnerResponse
                      ? 'bg-terracotta-wash text-terracotta'
                      : 'bg-paper-soft text-ink-muted'
                  }`}
                >
                  {partner.displayName.toLowerCase()}: {partnerResponse ? 'sealed' : 'not yet'}
                </span>
              )}
            </div>

            <Link to={`${basePath}/same-moment`} className="btn-warm !py-2 !px-4 !text-xs">
              <span>
                {activeSession.status === 'ready'
                  ? 'open together'
                  : myResponse
                  ? 'view same moment'
                  : 'write my answer'}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>
      )}

      {/* Left on the table — asymmetric calm feed */}
      <section className="space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="font-serif italic text-[18px] text-sage">lately</p>
            <h2 className="editorial-heading text-[34px] text-ink lowercase">
              left on the table
            </h2>
          </div>
          <Link to={`${basePath}/moments`} className="btn-soft !py-1.5 !px-4 !text-xs">
            leave a little note
          </Link>
        </div>

        {recentMoments.length === 0 ? (
          <div className="letter-sheet p-10 text-center space-y-3">
            <p className="font-serif text-[28px] text-ink">
              the table is still clear.
            </p>
            <p className="text-sm text-ink-soft max-w-sm mx-auto leading-relaxed">
              leave the first little piece of your day — a photo of the sky, a quiet thought, or a
              song.
            </p>
            <div className="pt-2">
              <Link to={`${basePath}/moments`} className="btn-warm">
                leave the first moment
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-6 items-start">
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

      {/* Quiet whispers: Sealed letter + Memory Lane + Keepsakes */}
      <section className="airmail-rule pt-8 grid sm:grid-cols-2 gap-5">
        {nextCapsule && (
          <Link
            to={`${basePath}/capsules`}
            className="letter-sheet p-5 sm:p-6 flex items-center justify-between gap-4 hover:-translate-y-0.5 transition-transform"
          >
            <div className="min-w-0">
              <p className="font-serif italic text-[16px] text-terracotta">
                {nextCapsule.canOpen ? 'ready to open now' : 'a sealed letter'}
              </p>
              <p className="font-serif text-[23px] text-ink leading-tight truncate mt-0.5">
                {nextCapsule.title}
              </p>
              <p className="text-xs text-ink-muted mt-1">
                {nextCapsule.canOpen
                  ? `from ${nextCapsule.authorName.toLowerCase()}`
                  : `opens ${formatShortDate(nextCapsule.openAt)} · ${daysUntil(nextCapsule.openAt)} days`}
              </p>
            </div>
            <div className="w-10 h-10 rounded-full bg-terracotta-wash/80 flex items-center justify-center shrink-0 text-terracotta">
              <Lock className="w-4 h-4 stroke-[1.5]" />
            </div>
          </Link>
        )}

        {highlightMemory && (
          <Link
            to={`${basePath}/memories`}
            className="paper-card p-5 sm:p-6 flex flex-col justify-between hover:-translate-y-0.5 transition-transform"
          >
            <div>
              <p className="font-serif italic text-[16px] text-sage">from your memory lane</p>
              <p className="font-serif text-[23px] text-ink leading-tight mt-0.5">
                {highlightMemory.title}
              </p>
              <p className="text-xs text-ink-soft mt-1.5 line-clamp-2 leading-relaxed">
                {highlightMemory.body}
              </p>
            </div>
            <span className="mt-3 text-xs text-terracotta inline-flex items-center gap-1">
              revisit memories <ArrowRight className="w-3 h-3" />
            </span>
          </Link>
        )}
      </section>
    </div>
  );
}
