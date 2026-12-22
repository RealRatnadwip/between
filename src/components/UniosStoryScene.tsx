import { useEffect, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Infinity as InfinityIcon,
  Lock,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { UniosBird } from '@/components/UniosBird';
import { uniosAudio } from '@/lib/uniosAudio';
import type { CoachPreferences, CoachingTone, MemoryMode } from '@/types/between';

interface UniosStorySceneProps {
  open: boolean;
  prefs: CoachPreferences;
  userName: string;
  onUpdatePrefs: (patch: Partial<CoachPreferences>) => void;
  onComplete: () => void;
  onClose: () => void;
}

const TONE_SCENE_THEMES: Record<
  CoachingTone,
  {
    label: string;
    outfit: string;
    hint: string;
    bg: string;
    surface: string;
    border: string;
    accent: string;
    wash: string;
    ink: string;
  }
> = {
  warm: {
    label: 'warm',
    outfit: 'knitted scarf',
    hint: 'gentle & reassuring',
    bg: '#fbf5f3',
    surface: '#fffcfb',
    border: '#e7d4ce',
    accent: '#9e4738',
    wash: '#f5e4de',
    ink: '#311f1b',
  },
  balanced: {
    label: 'balanced',
    outfit: 'scholar bow tie',
    hint: 'calm & grounded',
    bg: '#faf9f6',
    surface: '#ffffff',
    border: '#e4dfd5',
    accent: '#1f1e1c',
    wash: '#f1efe9',
    ink: '#1f1e1c',
  },
  direct: {
    label: 'direct',
    outfit: 'folded cloak',
    hint: 'clear & honest',
    bg: '#f3f6f2',
    surface: '#fbfdfb',
    border: '#d2dcd1',
    accent: '#394b38',
    wash: '#e4ece3',
    ink: '#1d261d',
  },
};

const MEMORY_OPTIONS: Array<{ key: MemoryMode; label: string; hint: string }> = [
  { key: 'off', label: 'off', hint: 'Ephemeral — forgets when this session ends.' },
  { key: 'standard', label: 'standard', hint: 'Keeps your latest 40 short private notes.' },
  {
    key: 'infinity',
    label: 'till infinity',
    hint: 'Keeps every detail forever and auto-compacts older notes so replies stay fast.',
  },
];

function SceneSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => {
        uniosAudio.playBirdChirp();
        onChange(!checked);
      }}
      className="unios-btn-tactile relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border cursor-pointer"
      style={{
        backgroundColor: checked ? 'var(--unios-accent)' : 'transparent',
        borderColor: checked ? 'var(--unios-accent)' : 'var(--unios-border)',
      }}
    >
      <span
        className="inline-block h-4 w-4 rounded-full transition-transform duration-300 ease-out"
        style={{
          backgroundColor: checked ? '#faf9f6' : 'var(--unios-ink)',
          transform: checked ? 'translateX(22px)' : 'translateX(3px)',
          opacity: checked ? 1 : 0.45,
        }}
      />
    </button>
  );
}

export function UniosStoryScene({
  open,
  prefs,
  userName,
  onUpdatePrefs,
  onComplete,
  onClose,
}: UniosStorySceneProps) {
  const [step, setStep] = useState(0);
  const [muted, setMuted] = useState(() => uniosAudio.isMuted());

  const theme = TONE_SCENE_THEMES[prefs.coachingTone];

  // Start gentle ambient audio when the fullscreen scene opens, stop cleanly when it closes.
  useEffect(() => {
    if (!open) return;
    setStep(0);
    uniosAudio.startAmbient();
    return () => {
      uniosAudio.stopAmbient();
    };
  }, [open]);

  // Escape closes the scene cleanly.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  function toggleMute() {
    const next = !muted;
    setMuted(next);
    uniosAudio.setMuted(next);
    if (!next) {
      uniosAudio.startAmbient();
      uniosAudio.playBirdChirp();
    }
  }

  function goToStep(nextStep: number) {
    uniosAudio.playPageChime();
    setStep(nextStep);
  }

  function handleSelectTone(tone: CoachingTone) {
    uniosAudio.playBirdChirp();
    onUpdatePrefs({ coachingTone: tone });
  }

  function handleFinish() {
    uniosAudio.playFinishChord();
    onUpdatePrefs({ walkthroughSeen: true });
    onComplete();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="unios arrival story"
      style={
        {
          '--unios-bg': theme.bg,
          '--unios-surface': theme.surface,
          '--unios-border': theme.border,
          '--unios-accent': theme.accent,
          '--unios-wash': theme.wash,
          '--unios-ink': theme.ink,
          backgroundColor: theme.bg,
          color: theme.ink,
        } as React.CSSProperties
      }
      className="fixed inset-0 z-[60] flex flex-col overflow-y-auto transition-colors duration-500 unios-backdrop"
    >
      {/* Top bar aligned across phone & desktop */}
      <header className="w-full max-w-4xl mx-auto px-5 sm:px-8 pt-safe py-5 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-2.5 text-xs font-mono text-ink-muted">
          <span style={{ color: theme.accent }}>unios</span>
          <span>·</span>
          <span>chapter {step + 1} of 4</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleMute}
            className="unios-btn-tactile inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] border rounded-full cursor-pointer"
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.border,
              color: theme.ink,
            }}
            aria-label={muted ? 'Unmute story audio' : 'Mute story audio'}
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{muted ? 'sound off' : 'sound on'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="unios-btn-tactile p-1.5 border rounded-full cursor-pointer"
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.border,
              color: theme.ink,
            }}
            aria-label="Close story scene"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main centered scene stage */}
      <main className="flex-1 w-full max-w-2xl mx-auto px-5 sm:px-8 py-4 sm:py-8 flex flex-col justify-center">
        <div key={step} className="unios-step space-y-6 sm:space-y-8 text-center">
          {step === 0 && (
            <>
              <div className="mx-auto w-full max-w-xl overflow-hidden rounded-xl">
                <img
                  src="/images/unios-arrival.jpg"
                  alt="Two little birds perched on a sunlit windowsill — one in a terracotta scarf and one in a sage cloak"
                  className="w-full h-auto object-cover mix-blend-multiply select-none"
                />
              </div>

              <div className="space-y-3 max-w-lg mx-auto">
                <p className="text-xs font-mono uppercase tracking-[0.14em] text-ink-faint">
                  how unios arrived
                </p>
                <h1 className="editorial-heading text-[38px] sm:text-[50px] leading-[1.08]">
                  Two little birds found your window, {userName.toLowerCase()}.
                </h1>
                <p className="text-sm sm:text-[15px] text-ink-soft leading-relaxed">
                  One stayed by your side. One stayed by theirs. Each bird listens{' '}
                  <strong>only</strong> to its own person — never repeating a word, never storing a
                  conversation on the server.
                </p>
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <div
                className="mx-auto w-full max-w-xs py-6 sm:py-8 px-6 border rounded-xl flex flex-col items-center gap-2 transition-colors duration-500"
                style={{
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                  color: theme.accent,
                }}
              >
                <UniosBird size={142} variant="hop" tone={prefs.coachingTone} />
                <span className="text-[11px] font-mono text-ink-faint">
                  wearing: {theme.outfit}
                </span>
              </div>

              <div className="space-y-2 max-w-md mx-auto">
                <h1 className="editorial-heading text-[36px] sm:text-[46px] leading-[1.08]">
                  Dress your bird &amp; pick its voice.
                </h1>
                <p className="text-sm text-ink-soft">
                  Each tone gives your bird a different outfit and sets your panel theme.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-xl mx-auto text-left">
                {(['warm', 'balanced', 'direct'] as const).map((key) => {
                  const opt = TONE_SCENE_THEMES[key];
                  const active = prefs.coachingTone === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleSelectTone(key)}
                      className="unios-btn-tactile p-4 border rounded-lg cursor-pointer flex sm:flex-col items-center sm:items-start justify-between gap-3"
                      style={{
                        backgroundColor: opt.bg,
                        borderColor: active ? opt.accent : opt.border,
                        boxShadow: active ? `0 0 0 1.5px ${opt.accent}` : 'none',
                      }}
                    >
                      <div style={{ color: opt.accent }}>
                        <UniosBird size={48} variant={active ? 'hop' : 'idle'} tone={key} />
                      </div>
                      <div className="flex-1 sm:w-full">
                        <p className="text-sm font-medium" style={{ color: opt.ink }}>
                          {opt.label}
                        </p>
                        <p className="text-[11px] text-ink-muted">{opt.outfit}</p>
                        <p className="text-[10px] text-ink-faint mt-0.5">{opt.hint}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="flex flex-col items-center gap-1" style={{ color: theme.accent }}>
                <UniosBird
                  size={104}
                  variant={
                    prefs.memoryMode === 'off'
                      ? 'sleepy'
                      : prefs.memoryMode === 'infinity'
                      ? 'fly'
                      : 'thinking'
                  }
                  tone={prefs.coachingTone}
                />
                <span className="text-[11px] font-mono text-ink-faint">
                  {prefs.memoryMode === 'off'
                    ? 'resting — forgets after this chat'
                    : prefs.memoryMode === 'infinity'
                    ? 'soaring — remembers everything forever'
                    : 'curious — keeps your latest 40 notes'}
                </span>
              </div>

              <div className="space-y-2 max-w-md mx-auto">
                <h1 className="editorial-heading text-[36px] sm:text-[46px] leading-[1.08]">
                  How long should it remember?
                </h1>
                <p className="text-sm text-ink-soft leading-relaxed">
                  No raw conversations are ever saved on the server. Choose how your private memory
                  notes are kept:
                </p>
              </div>

              <div className="space-y-2.5 max-w-lg mx-auto text-left">
                {MEMORY_OPTIONS.map((m) => {
                  const active = prefs.memoryMode === m.key;
                  return (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => {
                        uniosAudio.playBirdChirp();
                        onUpdatePrefs({
                          memoryMode: m.key,
                          defaultSaveMemory: m.key !== 'off',
                        });
                      }}
                      className="unios-btn-tactile w-full p-4 border rounded-lg cursor-pointer flex items-start justify-between gap-3"
                      style={{
                        backgroundColor: active ? theme.wash : theme.surface,
                        borderColor: active ? theme.accent : theme.border,
                      }}
                    >
                      <div>
                        <p
                          className="text-sm font-medium inline-flex items-center gap-1.5"
                          style={{ color: theme.ink }}
                        >
                          {m.key === 'infinity' && (
                            <InfinityIcon className="w-4 h-4" style={{ color: theme.accent }} />
                          )}
                          {m.label}
                        </p>
                        <p className="text-xs text-ink-muted mt-0.5 leading-relaxed">{m.hint}</p>
                      </div>
                      {active && (
                        <Check
                          className="w-4 h-4 shrink-0 mt-1"
                          style={{ color: theme.accent }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div className="flex justify-center" style={{ color: theme.accent }}>
                <UniosBird size={92} variant="fly" tone={prefs.coachingTone} />
              </div>

              <div className="space-y-2 max-w-md mx-auto">
                <h1 className="editorial-heading text-[36px] sm:text-[46px] leading-[1.08]">
                  Optional room context.
                </h1>
                <p className="text-sm text-ink-soft leading-relaxed">
                  Unrevealed Same Moment answers and locked letters are <strong>never</strong> read.
                </p>
              </div>

              <div
                className="max-w-lg mx-auto w-full border rounded-lg divide-y text-left text-sm"
                style={{
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                }}
              >
                <div className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-medium" style={{ color: theme.ink }}>
                      Read recent Moments
                    </p>
                    <p className="text-xs text-ink-faint">Last 6 shared notes &amp; songs</p>
                  </div>
                  <SceneSwitch
                    checked={prefs.readMoments}
                    onChange={(v) => onUpdatePrefs({ readMoments: v })}
                    label="Read recent Moments"
                  />
                </div>

                <div className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-medium" style={{ color: theme.ink }}>
                      Read revealed Same Moments
                    </p>
                    <p className="text-xs text-ink-faint">Only pairs both of you revealed</p>
                  </div>
                  <SceneSwitch
                    checked={prefs.readSameMoment}
                    onChange={(v) => onUpdatePrefs({ readSameMoment: v })}
                    label="Read revealed Same Moments"
                  />
                </div>
              </div>

              <p className="text-xs text-ink-faint inline-flex items-center justify-center gap-1.5">
                <Lock className="w-3 h-3" />
                Private to {userName.toLowerCase()} alone · 100 messages/day · not therapy
              </p>
            </>
          )}
        </div>
      </main>

      {/* Bottom navigation aligned across phone & desktop */}
      <footer className="w-full max-w-2xl mx-auto px-5 sm:px-8 pb-safe py-6 flex items-center justify-between gap-4 shrink-0">
        {step > 0 ? (
          <button
            type="button"
            onClick={() => goToStep(step - 1)}
            className="unios-btn-tactile inline-flex items-center gap-1 text-xs sm:text-sm text-ink-muted hover:text-ink cursor-pointer px-2 py-2"
          >
            <ChevronLeft className="w-4 h-4" />
            back
          </button>
        ) : (
          <button
            type="button"
            onClick={handleFinish}
            className="text-xs sm:text-sm text-ink-faint hover:text-ink cursor-pointer px-2 py-2"
          >
            skip story
          </button>
        )}

        <div className="flex items-center gap-2">
          {[0, 1, 2, 3].map((i) => (
            <button
              key={i}
              type="button"
              onClick={() => goToStep(i)}
              aria-label={`Go to chapter ${i + 1}`}
              className="h-2 rounded-full transition-all duration-500 cursor-pointer"
              style={{
                width: step === i ? 24 : 8,
                backgroundColor: step === i ? theme.accent : theme.border,
              }}
            />
          ))}
        </div>

        {step < 3 ? (
          <button
            type="button"
            onClick={() => goToStep(step + 1)}
            className="unios-btn-tactile py-2.5 px-5 text-xs sm:text-sm rounded-full inline-flex items-center gap-1 text-paper cursor-pointer"
            style={{ backgroundColor: theme.accent }}
          >
            continue
            <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleFinish}
            className="unios-btn-tactile py-2.5 px-5 text-xs sm:text-sm rounded-full inline-flex items-center gap-1.5 text-paper cursor-pointer"
            style={{ backgroundColor: theme.accent }}
          >
            <Check className="w-4 h-4" />
            meet my unios
          </button>
        )}
      </footer>
    </div>
  );
}
