import { useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Plus, X, ArrowRight } from 'lucide-react';
import { KeepsakeIllustration } from '@/components/KeepsakeIllustration';
import type {
  MemoryItem,
  MomentItem,
  SharedObjectItem,
  WorldObjectKey,
} from '@/types/between';

const OBJECT_OPTIONS: Array<{ key: WorldObjectKey; label: string }> = [
  { key: 'mug', label: 'mug' },
  { key: 'postcard', label: 'postcard' },
  { key: 'record', label: 'record' },
  { key: 'lamp', label: 'lamp' },
  { key: 'plant', label: 'plant' },
  { key: 'book', label: 'book' },
];

interface OurWorldViewProps {
  basePath: '/app' | '/app/demo';
  objects: SharedObjectItem[];
  memories: MemoryItem[];
  moments: MomentItem[];
  onAddObject: (payload: {
    objectKey: WorldObjectKey;
    title: string;
    note: string;
    linkedMemoryId?: string;
    linkedMomentId?: string;
  }) => Promise<void> | void;
  onDeleteObject?: (objectId: string) => Promise<void> | void;
}

export function OurWorldView({
  basePath,
  objects,
  memories,
  moments,
  onAddObject,
  onDeleteObject,
}: OurWorldViewProps) {
  const [selectedId, setSelectedId] = useState<string | null>(objects[0]?.id || null);
  const [showAdd, setShowAdd] = useState(false);
  const detailRef = useRef<HTMLElement | null>(null);

  function handleSelect(id: string) {
    setSelectedId(id);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      window.requestAnimationFrame(() => {
        detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }
  const [objectKey, setObjectKey] = useState<WorldObjectKey>('plant');
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [linkedMemoryId, setLinkedMemoryId] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const selected = objects.find((o) => o.id === selectedId) || null;
  const linkedMemory = selected?.linkedMemoryId
    ? memories.find((m) => m.id === selected.linkedMemoryId)
    : undefined;
  const linkedMoment = selected?.linkedMomentId
    ? moments.find((m) => m.id === selected.linkedMomentId)
    : undefined;

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    if (!title.trim() || !note.trim()) return;
    setBusy(true);
    try {
      await onAddObject({
        objectKey,
        title: title.trim(),
        note: note.trim(),
        linkedMemoryId: linkedMemoryId || undefined,
      });
      setTitle('');
      setNote('');
      setLinkedMemoryId('');
      setShowAdd(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8 animate-settle">
      <header className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-line">
        <div className="space-y-1">
          <h1 className="editorial-heading text-[40px] sm:text-[46px] text-ink">
            Shelf
          </h1>
          <p className="text-sm text-ink-muted">
            Small objects linked to saved memories and inside jokes.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="btn-soft !py-1.5 !px-3.5 !text-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          Place object
        </button>
      </header>

      {showAdd && (
        <form onSubmit={handleAdd} className="paper-card p-5 space-y-4 animate-settle">
          <div className="flex flex-wrap gap-2">
            {OBJECT_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setObjectKey(opt.key)}
                className={`p-2.5 border flex flex-col items-center gap-1 w-20 cursor-pointer transition-colors ${
                  objectKey === opt.key
                    ? 'border-terracotta bg-terracotta-wash/45'
                    : 'border-line bg-paper hover:border-line-strong'
                }`}
              >
                <KeepsakeIllustration objectKey={opt.key} className="w-9 h-9" />
                <span className="text-[11px] text-ink-soft">{opt.label}</span>
              </button>
            ))}
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              maxLength={80}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="name this keepsake"
              className="px-3 py-2 text-sm bg-paper border border-line-strong outline-none focus:border-terracotta"
            />
            <select
              value={linkedMemoryId}
              onChange={(e) => setLinkedMemoryId(e.target.value)}
              className="px-3 py-2 text-sm bg-paper border border-line-strong outline-none focus:border-terracotta text-ink-soft"
            >
              <option value="">link a saved memory (optional)</option>
              {memories.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>
          </div>
          <textarea
            rows={2}
            required
            maxLength={400}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="why does this belong on your shelf?"
            className="w-full p-3 text-sm bg-paper border border-line-strong outline-none focus:border-terracotta"
          />
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="text-xs text-ink-muted hover:text-ink cursor-pointer"
            >
              cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="btn-warm !py-2 !px-4 !text-xs"
            >
              {busy ? 'placing...' : 'add to shelf'}
            </button>
          </div>
        </form>
      )}

      {/* Windowsill scene banner */}
      <div className="photo-print">
        <div className="aspect-[16/6] overflow-hidden bg-paper-soft border border-line/60">
          <img
            src="/images/two-mugs.jpg"
            alt="Two ceramic mugs and a folded postcard on a pale wooden windowsill"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="mt-2 px-1 flex items-center justify-between gap-2 text-xs text-ink-muted">
          <span className="font-serif text-[17px] text-ink">the shared windowsill</span>
          <span className="stamp-label">{objects.length} keepsakes placed</span>
        </div>
      </div>

      {/* Interactive keepsake shelf + selected detail card */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-4">
          {objects.map((obj) => {
            const active = selectedId === obj.id;
            return (
              <button
                key={obj.id}
                type="button"
                onClick={() => handleSelect(obj.id)}
                className={`p-5 rounded-2xl border text-center flex flex-col items-center gap-3 transition-all cursor-pointer ${
                  active
                    ? 'border-terracotta/55 bg-paper-warm shadow-sm -translate-y-0.5'
                    : 'border-line/75 bg-paper-warm/70 hover:border-line-strong hover:-translate-y-0.5'
                }`}
              >
                <KeepsakeIllustration objectKey={obj.objectKey} className="w-16 h-16" />
                <div>
                  <p className="font-serif text-[19px] text-ink leading-tight">{obj.title}</p>
                  {obj.isSeeded && (
                    <span className="stamp-label text-[9px] text-ink-faint">sample</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <aside ref={detailRef} className="lg:col-span-5 tracing-sheet p-5 sm:p-6 scroll-mt-20">
          {selected ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <KeepsakeIllustration objectKey={selected.objectKey} className="w-12 h-12 shrink-0" />
                  <div>
                    <p className="stamp-label text-[10px]">
                      placed by {selected.addedByName?.toLowerCase() || 'you'}
                    </p>
                    <h2 className="font-serif text-[26px] text-ink leading-tight">
                      {selected.title}
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  className="text-ink-muted hover:text-ink lg:hidden cursor-pointer"
                  aria-label="Close detail"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-sm leading-relaxed text-ink-soft">{selected.note}</p>

              {linkedMemory && (
                <div className="p-3.5 border border-line bg-paper-warm space-y-1.5">
                  <span className="stamp-label text-[10px] text-sage">linked memory</span>
                  <p className="font-serif text-[19px] text-ink leading-snug">
                    {linkedMemory.title}
                  </p>
                  <p className="text-xs text-ink-muted line-clamp-2">{linkedMemory.body}</p>
                  <Link
                    to={`${basePath}/memories`}
                    className="inline-flex items-center gap-1 text-xs text-terracotta pt-1 hover:underline underline-offset-4"
                  >
                    revisit in memory lane <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              )}

              {linkedMoment && (
                <div className="p-3.5 border border-line bg-paper-warm space-y-1.5">
                  <span className="stamp-label text-[10px] text-terracotta">linked moment</span>
                  <p className="text-xs text-ink leading-relaxed">{linkedMoment.body}</p>
                  <Link
                    to={`${basePath}/moments`}
                    className="inline-flex items-center gap-1 text-xs text-terracotta pt-1 hover:underline underline-offset-4"
                  >
                    open in moments <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              )}

              {onDeleteObject && (
                <div className="pt-3 border-t border-line/70">
                  {confirmRemoveId === selected.id ? (
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        disabled={removingId === selected.id}
                        onClick={async () => {
                          setRemovingId(selected.id);
                          try {
                            await onDeleteObject(selected.id);
                            setConfirmRemoveId(null);
                            setSelectedId(null);
                          } finally {
                            setRemovingId(null);
                          }
                        }}
                        className="bg-rust text-paper text-xs px-3 py-1 rounded-[3px] hover:bg-ink transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {removingId === selected.id ? 'Removing...' : 'Yes, remove'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmRemoveId(null)}
                        className="text-xs text-ink-muted hover:text-ink cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmRemoveId(selected.id)}
                      className="text-xs text-ink-faint hover:text-rust underline underline-offset-4 cursor-pointer"
                    >
                      Remove from shelf
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-ink-muted py-6 text-center">
              choose any object on the shelf to read the note tucked beneath it.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
