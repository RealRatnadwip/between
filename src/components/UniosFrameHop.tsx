import { useEffect, useState } from 'react';

const FRAMES = [
  '/images/bird-hop/frame-1.jpg', // alert perched
  '/images/bird-hop/frame-2.jpg', // deep crouch (knees bent back)
  '/images/bird-hop/frame-3.jpg', // mid-air apex (wings flared, feet tucked)
  '/images/bird-hop/frame-4.jpg', // landing absorb
];

// Classical animation timing on a 24fps-inspired timeline (~1.8s per hop cycle).
const TIMELINE: Array<{ frame: number; ms: number; ty: number; tx: number }> = [
  { frame: 0, ms: 520, ty: 0, tx: 0 },   // alert perched pause
  { frame: 1, ms: 160, ty: 2, tx: 0 },   // anticipation crouch
  { frame: 2, ms: 130, ty: -6, tx: 3 },  // takeoff climb
  { frame: 2, ms: 160, ty: -10, tx: 6 }, // mid-air apex
  { frame: 2, ms: 110, ty: -4, tx: 8 },  // descending
  { frame: 3, ms: 150, ty: 2, tx: 9 },   // landing absorb
  { frame: 0, ms: 420, ty: 0, tx: 9 },   // pause perched
  { frame: 1, ms: 140, ty: 2, tx: 7 },   // crouch back
  { frame: 2, ms: 140, ty: -8, tx: 3 },  // hop back arc
  { frame: 3, ms: 140, ty: 2, tx: 0 },   // landing back
];

interface UniosFrameHopProps {
  size?: number;
  className?: string;
}

/**
 * Hand-drawn 4-keyframe Nano Banana bird hop animation blended seamlessly into paper.
 * Preloads all frames eagerly and plays a smooth classic storybook hop loop.
 */
export function UniosFrameHop({ size = 180, className = '' }: UniosFrameHopProps) {
  const [stepIdx, setStepIdx] = useState(0);

  // Preload all 4 keyframes so frame swaps never flicker.
  useEffect(() => {
    for (const src of FRAMES) {
      const img = new Image();
      img.src = src;
    }
  }, []);

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const current = TIMELINE[stepIdx];
    const timer = window.setTimeout(() => {
      setStepIdx((i) => (i + 1) % TIMELINE.length);
    }, current.ms);
    return () => window.clearTimeout(timer);
  }, [stepIdx]);

  const active = TIMELINE[stepIdx];

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden select-none ${className}`}
      style={{ width: size, height: Math.round(size * 0.85) }}
      aria-label="Animated hand-drawn bird hopping"
    >
      {FRAMES.map((src, idx) => {
        const visible = idx === active.frame;
        return (
          <img
            key={src}
            src={src}
            alt=""
            draggable={false}
            className="absolute inset-0 w-full h-full object-contain mix-blend-multiply pointer-events-none"
            style={{
              opacity: visible ? 1 : 0,
              transform: `translate3d(${active.tx}px, ${active.ty}px, 0) scale(1.28)`,
              transition: 'transform 120ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          />
        );
      })}
    </div>
  );
}
