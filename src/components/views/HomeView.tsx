import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, Lock, Feather } from 'lucide-react';
import { MomentCard } from '@/components/MomentCard';
import { daysUntil, formatShortDate } from '@/lib/format';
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
  const partner = space.members.find((m) => m.id !== user.id);
  const recentMoments = moments.slice(0, 3);
  const activeSession =
    sameMomentSessions.find((s) => s.status !== 'revealed') || sameMomentSessions[0];
  const nextCapsule = capsules.find((c) => !c.openedAt);
  const highlightMemory = memories[0];

  const myResponse = activeSession?.responses.find((r) => r.authorId === user.id);
  const partnerResponse = activeSession?.responses.find((r) => r.authorId !== user.id);

  return (
    <div className="space-y-10 animate-settle">
      {/* Shared space welcome header */}
      <header className="relative pb-7 border-b border-line flex flex-col sm:flex-row sm:items-end justify-between gap-6">
        <div>
          <p className="stamp-label mb-2.5 flex items-center gap-2">
            {isDemo ? 'sample shared space · fictional data' : 'your shared space'}
          </p>
          <h1 className="editorial-heading text-[40px] sm:text-[52px] text-ink lowercase">
            there&apos;s a little space here
            <br />
            for <span className="italic text-terracotta">both of you.</span>
          </h1>
          <p className="mt-3 text-sm text-ink-soft">
            {partner
              ? `quiet notes between ${user.displayName.toLowerCase()} and ${partner.displayName.toLowerCase()}.`
              : `invite your partner with code ${space.inviteCode} to share this room.`}
          </p>
        </div>

        {/* Subtle two-lives visual emblem */}
        <div className="flex items-center gap-4 shrink-0 self-start sm:self-end">
          <div className="flex items-center -space-x-3" aria-label="Both partners">
            <div className="w-12 h-12 rounded-full border border-sage/70 bg-paper-warm/90 flex items-center justify-center text-sm font-serif text-ink shadow-xs">
              {user.displayName.slice(0, 1).toLowerCase()}
            </div>
            <div className="w-12 h-12 rounded-full border border-terracotta/70 bg-terracotta-wash/70 flex items-center justify-center text-sm font-serif text-ink shadow-xs">
              {partner ? partner.displayName.slice(0, 1).toLowerCase() : '?'}
            </div>
          </div>
          <div className="text-xs leading-snug">
            <p className="font-medium text-ink lowercase">
              {user.displayName} {partner ? `& ${partner.displayName}` : ''}
            </p>
            <p className="text-ink-muted">
              {partner ? 'present today' : 'room for one more'}
            </p>
          </div>
        </div>
      </header>

      {/* Primary gentle actions: Leave a moment + Same Moment */}
      <section className="grid md:grid-cols-12 gap-5">
        {/* Same Moment featured invitation */}
        <div className="md:col-span-7 tracing-sheet p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="stamp-label text-terracotta inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                same moment
              </span>
              <span className="stamp-label">
                {activeSession?.status === 'revealed'
                  ? 'revealed'
                  : activeSession?.status === 'ready'
                  ? 'both sealed · ready'
                  : myResponse
                  ? 'waiting on partner'
                  : 'open prompt'}
              </span>
            </div>

            <h2 className="font-serif text-[28px] sm:text-[32px] leading-[1.15] text-ink">
              &ldquo;{activeSession?.promptText || 'what did the sky look like where you were today?'}&rdquo;
            </h2>

            {activeSession && (
              <div className="mt-4 flex flex-wrap gap-2 text-xs">
                <span
                  className={`px-2.5 py-1 border ${
                    myResponse
                      ? 'border-sage/45 bg-sage-wash/60 text-sage'
                      : 'border-dashed border-line-strong text-ink-muted'
                  }`}
                >
                  {user.displayName.toLowerCase()}: {myResponse ? 'sealed' : 'not answered yet'}
                </span>
                {partner && (
                  <span
                    className={`px-2.5 py-1 border ${
                      partnerResponse
                        ? 'border-terracotta/45 bg-terracotta-wash/60 text-terracotta'
                        : 'border-dashed border-line-strong text-ink-muted'
                    }`}
                  >
                    {partner.displayName.toLowerCase()}: {partnerResponse ? 'sealed' : 'not answered yet'}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-line/70">
            <p className="text-xs text-ink-muted">
              neither reply is visible until both of you seal one.
            </p>
            <Link
              to={`${basePath}/same-moment`}
              className="inline-flex items-center gap-1.5 bg-ink text-paper px-4 py-2 text-xs font-medium hover:bg-terracotta transition-colors"
            >
              <span>
                {activeSession?.status === 'ready'
                  ? 'reveal together'
                  : myResponse
                  ? 'open same moment'
                  : 'answer this prompt'}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Leave a little something quick entry + capsule preview */}
        <div className="md:col-span-5 flex flex-col gap-4">
          <Link
            to={`${basePath}/moments`}
            className="paper-card p-5 hover:border-terracotta/45 transition-colors flex flex-col justify-between flex-1 group"
          >
            <div>
              <span className="stamp-label inline-flex items-center gap-1.5 text-sage">
                <Feather className="w-3.5 h-3.5" />
                parallel presence
              </span>
              <p className="mt-2 font-serif text-[25px] text-ink leading-tight lowercase">
                leave a little something here.
              </p>
              <p className="mt-1.5 text-xs text-ink-muted leading-relaxed">
                a quiet note, a photo from your afternoon, or a song stuck in your head.
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-ink group-hover:text-terracotta transition-colors">
              open moments <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </Link>

          {nextCapsule && (
            <Link
              to={`${basePath}/capsules`}
              className="p-4 border border-dashed border-line-strong bg-paper-soft/75 hover:border-terracotta/50 transition-colors flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <span className="stamp-label text-[10px] text-terracotta">
                  {nextCapsule.canOpen ? 'ready to open' : 'sealed capsule'}
                </span>
                <p className="font-serif text-[19px] text-ink truncate leading-tight mt-0.5">
                  {nextCapsule.title}
                </p>
                <p className="text-[11px] text-ink-muted mt-0.5">
                  {nextCapsule.canOpen
                    ? `from ${nextCapsule.authorName.toLowerCase()} · unlocked now`
                    : `opens in ${daysUntil(nextCapsule.openAt)} days · ${formatShortDate(nextCapsule.openAt)}`}
                </p>
              </div>
              <Lock
                className={`w-4 h-4 shrink-0 stroke-[1.5] ${
                  nextCapsule.canOpen ? 'text-sage' : 'text-terracotta'
                }`}
              />
            </Link>
          )}
        </div>
      </section>

      {/* Recent moments stream */}
      <section>
        <div className="flex items-baseline justify-between gap-4 mb-5">
          <div>
            <p className="stamp-label mb-1">lately</p>
            <h2 className="editorial-heading text-[30px] text-ink lowercase">
              recent moments
            </h2>
          </div>
          <Link
            to={`${basePath}/moments`}
            className="text-xs text-ink-soft hover:text-terracotta underline underline-offset-4 transition-colors"
          >
            see all ({moments.length})
          </Link>
        </div>

        {recentMoments.length === 0 ? (
          <div className="paper-card p-8 text-center">
            <p className="font-serif text-[24px] text-ink">nothing left on the table yet.</p>
            <p className="mt-1 text-sm text-ink-muted">
              leave the first little note or photograph from your day.
            </p>
            <Link
              to={`${basePath}/moments`}
              className="mt-4 inline-flex items-center gap-1.5 bg-ink text-paper px-4 py-2 text-xs hover:bg-terracotta transition-colors"
            >
              leave a moment
            </Link>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 items-start">
            {recentMoments.map((m) => (
              <MomentCard
                key={m.id}
                moment={m}
                isSelf={m.authorId === user.id}
                onSaveToMemory={onSaveMomentToMemory}
              />
            ))}
          </div>
        )}
      </section>

      {/* Quiet memory highlight */}
      {highlightMemory && (
        <section className="pt-2">
          <div className="airmail-rule pt-8">
            <div className="flex flex-wrap items-baseline justify-between gap-4 mb-4">
              <p className="stamp-label text-sage">kept in memory lane</p>
              <div className="flex items-center gap-4 text-xs text-ink-soft">
                <Link
                  to={`${basePath}/our-world`}
                  className="hover:text-terracotta underline underline-offset-4"
                >
                  our little world
                </Link>
                <Link
                  to={`${basePath}/memories`}
                  className="hover:text-terracotta underline underline-offset-4"
                >
                  open timeline →
                </Link>
              </div>
            </div>
            <div className="paper-card p-5 sm:p-6 flex flex-col sm:flex-row gap-5 items-start">
              {highlightMemory.mediaUrl && (
                <div className="w-full sm:w-44 shrink-0 photo-print">
                  <img
                    src={highlightMemory.mediaUrl}
                    alt={highlightMemory.title}
                    className="w-full aspect-[4/3] object-cover"
                  />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <span className="stamp-label">{formatShortDate(highlightMemory.memoryDate)}</span>
                <h3 className="mt-1 font-serif text-[26px] text-ink leading-tight">
                  {highlightMemory.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                  {highlightMemory.body}
                </p>
                {highlightMemory.partnerBody && (
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft border-l border-terracotta/40 pl-3 italic">
                    {highlightMemory.partnerBody}
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
