import { useState } from 'react';
import { formatLongDate } from '@/lib/format';
import type { MemoryItem, MemorySourceType } from '@/types/between';

interface MemoriesViewProps {
  memories: MemoryItem[];
}

export function MemoriesView({ memories }: MemoriesViewProps) {
  const [filter, setFilter] = useState<'all' | MemorySourceType>('all');

  const visible =
    filter === 'all' ? memories : memories.filter((m) => m.sourceType === filter);

  return (
    <div className="space-y-8 animate-settle">
      <header className="text-center space-y-2">
        <p className="font-serif italic text-[19px] text-sage">memory lane</p>
        <h1 className="editorial-heading text-[40px] sm:text-[50px] text-ink lowercase">
          some things are worth <span className="italic text-sage">keeping.</span>
        </h1>
        <p className="text-sm text-ink-soft max-w-md mx-auto leading-relaxed">
          a quiet diary of saved moments, revealed Same Moment pairs, and kept days.
        </p>
      </header>

      <div className="flex flex-wrap justify-center gap-2">
        {(
          [
            { id: 'all', label: `all (${memories.length})` },
            { id: 'same_moment', label: 'same moment' },
            { id: 'moment', label: 'moments' },
            { id: 'capsule', label: 'capsules' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs border transition-colors cursor-pointer ${
              filter === tab.id
                ? 'border-sage/35 bg-sage-wash text-ink font-medium'
                : 'border-transparent text-ink-muted hover:text-ink'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="p-10 text-center border border-dashed border-line-strong bg-paper-warm/55">
          <p className="font-serif text-[25px] text-ink">your timeline is still quiet here.</p>
          <p className="mt-1 text-xs text-ink-muted">
            click &ldquo;keep as memory&rdquo; on any moment or revealed Same Moment pair.
          </p>
        </div>
      ) : (
        <ol className="relative border-l border-line-strong/80 ml-2.5 sm:ml-4 space-y-8 pl-6 sm:pl-9">
          {visible.map((mem) => (
            <li key={mem.id} className="relative">
              <span
                className="absolute -left-[30px] sm:-left-[42px] top-1.5 w-2.5 h-2.5 rounded-full bg-paper border border-terracotta"
                aria-hidden="true"
              />
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <time className="stamp-label">{formatLongDate(mem.memoryDate)}</time>
                <span className="stamp-label text-[10px] px-1.5 py-0.5 border border-line bg-paper-soft/80">
                  {mem.sourceType.replace('_', ' ')}
                </span>
                {mem.isSeeded && (
                  <span className="stamp-label text-[10px] text-ink-faint">sample</span>
                )}
              </div>

              <article className="paper-card p-5 sm:p-6">
                <div className="flex flex-col sm:flex-row gap-5 items-start">
                  {mem.mediaUrl && (
                    <div className="w-full sm:w-48 shrink-0 photo-print">
                      <img
                        src={mem.mediaUrl}
                        alt={mem.title}
                        loading="lazy"
                        className="w-full aspect-[4/3] object-cover"
                      />
                    </div>
                  )}

                  <div className="min-w-0 flex-1 space-y-3">
                    <h2 className="font-serif text-[26px] leading-snug text-ink">{mem.title}</h2>

                    {mem.partnerBody ? (
                      <div className="grid sm:grid-cols-2 gap-4 pt-1">
                        <div className="p-3.5 bg-sage-wash/45 border border-sage/25">
                          <span className="stamp-label text-[10px] text-sage">
                            {mem.authorLabel || 'first'}
                          </span>
                          <p className="mt-1.5 text-sm leading-relaxed text-ink">{mem.body}</p>
                        </div>
                        <div className="p-3.5 bg-terracotta-wash/45 border border-terracotta/25">
                          <span className="stamp-label text-[10px] text-terracotta">
                            {mem.partnerLabel || 'second'}
                          </span>
                          <p className="mt-1.5 text-sm leading-relaxed text-ink">
                            {mem.partnerBody}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <p className="text-[15px] leading-relaxed text-ink-soft">{mem.body}</p>
                        {mem.authorLabel && (
                          <p className="stamp-label text-[10px]">
                            — {mem.authorLabel.toLowerCase()}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
