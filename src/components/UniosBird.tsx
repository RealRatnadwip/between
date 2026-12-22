import { useEffect, useRef } from 'react';
import type { CoachingTone } from '@/types/between';

interface UniosBirdProps {
  size?: number;
  variant?: 'idle' | 'thinking' | 'hop' | 'fly' | 'sleepy' | 'pair';
  tone?: CoachingTone;
  className?: string;
}

const TONE_ACCENTS: Record<CoachingTone, string> = {
  warm: '#9e4738',
  balanced: '#1f1e1c',
  direct: '#394b38',
};

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function smooth(t: number) {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

/**
 * Computes the EXACT hip point after applying `translate(x, y) rotate(rot around 60, 48)`
 * so the top of each leg is mathematically LOCKED to the bird's body on every frame —
 * zero separation between body and legs is ever possible.
 */
function transformPoint(
  px: number,
  py: number,
  tx: number,
  ty: number,
  rotDeg: number,
  cx = 60,
  cy = 48
) {
  const rad = (rotDeg * Math.PI) / 180;
  const dx = px - cx;
  const dy = py - cy;
  const rx = dx * Math.cos(rad) - dy * Math.sin(rad);
  const ry = dx * Math.sin(rad) + dy * Math.cos(rad);
  return { x: cx + rx + tx, y: cy + ry + ty };
}

/**
 * Solves a 2-segment avian leg (hip -> backward knee -> foot).
 * Ensures natural sparrow knee bend pointing toward the tail.
 */
function solveAvianLeg(
  hipX: number,
  hipY: number,
  footX: number,
  footY: number,
  l1 = 10.6,
  l2 = 10.6
) {
  const dx = footX - hipX;
  const dy = footY - hipY;
  const maxReach = l1 + l2 - 0.15;
  const dist = Math.min(maxReach, Math.max(2.5, Math.hypot(dx, dy)));
  const baseAngle = Math.atan2(dy, dx);
  const cosA = (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist);
  const bend = Math.acos(Math.max(-1, Math.min(1, cosA)));
  // +bend angles the knee backward (-x) like a real bird tarsus joint.
  const kneeAngle = baseAngle + bend;
  return {
    kx: hipX + Math.cos(kneeAngle) * l1,
    ky: hipY + Math.sin(kneeAngle) * l1,
  };
}

/**
 * Evaluates a rich, 60fps 5.0-second choreography loop for the bird.
 */
function evaluatePose(
  mode: 'idle' | 'thinking' | 'hop' | 'fly' | 'sleepy',
  tSec: number,
  tone: CoachingTone = 'balanced'
) {
  if (mode === 'sleepy') {
    // Drowsy tucked perch for "off" (ephemeral) memory mode: low crouch, slow breath, gentle droop.
    const breath = Math.sin(tSec * 1.15) * 1.1;
    return {
      x: 0,
      y: 3.6 + breath,
      rot: 5.5 + Math.sin(tSec * 0.9) * 0.8,
      footX: 0,
      footY: 0,
      wing: 3.5,
      tail: 8,
      airborne: false,
      eyesClosed: true,
    };
  }

  if (mode === 'idle') {
    // Subtle tone-specific idle personality!
    if (tone === 'warm') {
      const sway = Math.sin(tSec * 1.8) * 1.6;
      return {
        x: 0,
        y: Math.sin(tSec * 1.8) * 1.8,
        rot: sway * 1.1,
        footX: 0,
        footY: 0,
        wing: -Math.abs(Math.sin(tSec * 1.2)) * 4,
        tail: Math.sin(tSec * 1.8) * 3,
        airborne: false,
        eyesClosed: false,
      };
    }
    if (tone === 'direct') {
      // Crisp alert perch with quick little head-glance & sharp tail flick.
      const cycle = tSec % 3.2;
      const glance = cycle > 2.1 && cycle < 2.6 ? -4.5 * Math.sin(((cycle - 2.1) / 0.5) * Math.PI) : 0;
      const tail = cycle > 2.2 && cycle < 2.5 ? -12 * Math.sin(((cycle - 2.2) / 0.3) * Math.PI) : 0;
      return {
        x: 0,
        y: Math.sin(tSec * 2.6) * 0.8,
        rot: glance,
        footX: 0,
        footY: 0,
        wing: 0,
        tail,
        airborne: false,
        eyesClosed: false,
      };
    }
    const breath = Math.sin(tSec * 2.1) * 1.4;
    const rot = Math.sin(tSec * 1.4) * 1.1;
    const tailCycle = tSec % 4.0;
    const tail = tailCycle > 3.2 && tailCycle < 3.7 ? -Math.sin(((tailCycle - 3.2) / 0.5) * Math.PI) * 9 : 0;
    const wingCycle = tSec % 4.8;
    const wing = wingCycle > 4.0 && wingCycle < 4.5 ? -Math.sin(((wingCycle - 4.0) / 0.5) * Math.PI) * 8 : 0;
    return { x: 0, y: breath, rot, footX: 0, footY: 0, wing, tail, airborne: false, eyesClosed: false };
  }

  if (mode === 'thinking') {
    const rot = Math.sin(tSec * 2.4) * 5.5;
    const y = Math.sin(tSec * 2.4) * 1.2;
    const wing = -Math.abs(Math.sin(tSec * 2.4)) * 7;
    const tail = Math.sin(tSec * 3.1) * 5;
    return { x: 0, y, rot, footX: 0, footY: 0, wing, tail, airborne: false, eyesClosed: false };
  }

  if (mode === 'fly') {
    const p = (tSec % 3.2) / 3.2;
    const x = Math.sin(p * Math.PI * 2) * 11;
    const y = -16 + Math.sin(p * Math.PI * 4) * 4.5;
    const rot = Math.cos(p * Math.PI * 2) * 5 - 3;
    const wing = -28 + Math.sin(tSec * 18) * 32;
    const tail = Math.sin(tSec * 9) * 8;
    return { x, y, rot, footX: x - 2, footY: y + 5, wing, tail, airborne: true, eyesClosed: false };
  }

  // HOP: full 5.0-second realistic sparrow sequence (60fps smooth!)
  // 0.0-0.9s: calm alert perch + subtle look
  // 0.9-1.85s: planted crouch -> snappy Hop 1 forward -> cushioned landing
  // 1.85-2.55s: pause & curious head bob
  // 2.55-3.65s: planted crouch -> Hop 2 playful flutter-hop back -> soft landing
  // 3.65-5.0s: happy settle flutter & blink
  const t = tSec % 5.0;
  let x = 0;
  let y = 0;
  let rot = 0;
  let footX = 0;
  let footY = 0;
  let wing = 0;
  let tail = 0;
  let airborne = false;

  if (t < 0.9) {
    y = Math.sin((t / 0.9) * Math.PI * 2) * 1.1;
    rot = Math.sin((t / 0.9) * Math.PI) * -2;
  } else if (t < 1.18) {
    // Deep planted crouch (feet stay at 0, chest leans forward)
    const k = smooth((t - 0.9) / 0.28);
    y = 5.5 * k;
    rot = 9 * k;
    tail = 10 * k;
  } else if (t < 1.62) {
    // Hop 1 forward arc
    airborne = true;
    const k = (t - 1.18) / 0.44;
    const arc = Math.sin(k * Math.PI);
    x = lerp(0, 12, k);
    footX = x;
    y = lerp(5.5, 0, Math.min(1, k * 2.2)) - arc * 16;
    footY = -arc * 12;
    rot = lerp(9, -7, arc) * (1 - k * 0.4);
    wing = -arc * 24 - Math.sin(k * Math.PI * 2) * 8;
    tail = -arc * 13;
  } else if (t < 1.85) {
    // Cushioned landing absorb
    const k = Math.sin(((t - 1.62) / 0.23) * Math.PI);
    x = 12;
    footX = 12;
    y = 4.2 * k;
    rot = 6 * k;
    tail = 9 * k;
  } else if (t < 2.55) {
    // Alert pause & sparrow look-around bob
    x = 12;
    footX = 12;
    const k = (t - 1.85) / 0.7;
    rot = -3.5 * Math.sin(k * Math.PI * 2);
    tail = -6 * Math.sin(k * Math.PI);
  } else if (t < 2.8) {
    // Crouch for Hop 2
    const k = smooth((t - 2.55) / 0.25);
    x = 12;
    footX = 12;
    y = 6.2 * k;
    rot = 9.5 * k;
    tail = 11 * k;
  } else if (t < 3.42) {
    // Hop 2 playful flutter-hop back with crisp two-beat wing flap!
    airborne = true;
    const k = (t - 2.8) / 0.62;
    const arc = Math.sin(k * Math.PI);
    x = lerp(12, 0, k);
    footX = x;
    y = lerp(6.2, 0, Math.min(1, k * 2.1)) - arc * 22;
    footY = -arc * 16;
    rot = -6.5 * arc + 3 * k;
    wing = -22 - Math.sin(k * Math.PI * 4) * 26;
    tail = -16 * arc;
  } else if (t < 3.68) {
    // Soft landing cushion
    const k = Math.sin(((t - 3.42) / 0.26) * Math.PI);
    y = 4.6 * k;
    rot = 6.5 * k;
    wing = -8 * k;
    tail = 10 * k;
  } else {
    // Calm settle flutter & idle breathing
    const k = (t - 3.68) / 1.32;
    y = Math.sin(k * Math.PI * 2) * 1.2;
    wing = -9 * Math.sin(k * Math.PI * 2) * (1 - k);
    tail = -5 * Math.sin(k * Math.PI);
  }

  return { x, y, rot, footX, footY, wing, tail, airborne, eyesClosed: false };
}

function BirdOutfit({ tone, accent }: { tone: CoachingTone; accent: string }) {
  if (tone === 'warm') {
    return (
      <g>
        <path
          d="M57 40.2 C63 43.8 71.5 43.8 77.6 40.8"
          stroke={accent}
          strokeWidth="4.4"
          strokeLinecap="round"
          fill="none"
        />
        <g className="unios-scarf-tails">
          <path
            d="M61 42.5 C59 47.5 57 51.5 55 55"
            stroke={accent}
            strokeWidth="3.6"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M65 43.5 C63.5 48.5 61.8 52.8 60.2 57"
            stroke={accent}
            strokeWidth="3.2"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      </g>
    );
  }

  if (tone === 'direct') {
    return (
      <g>
        <path
          d="M46.5 44 C53.5 41.2 64.5 41 75.8 41 C73.5 49.5 66 54.2 56.8 53.6 C49.5 53.2 44 50.4 39 48.5 Z"
          fill={accent}
          fillOpacity="0.22"
          stroke={accent}
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <circle cx="74" cy="41.5" r="1.8" fill={accent} />
      </g>
    );
  }

  return (
    <g>
      <path
        d="M69 43 L74 40.5 L74 45.8 Z M79 43 L74.4 40.5 L74.4 45.8 Z"
        fill={accent}
      />
      <circle cx="74.2" cy="43.2" r="1.3" fill="var(--unios-bg, #faf9f6)" />
    </g>
  );
}

function ArticulatedBird({
  size,
  mode,
  tone,
  flip = false,
  timeOffset = 0,
}: {
  size: number;
  mode: 'idle' | 'thinking' | 'hop' | 'fly' | 'sleepy';
  tone: CoachingTone;
  flip?: boolean;
  timeOffset?: number;
}) {
  const accent = TONE_ACCENTS[tone];
  const bodyRef = useRef<SVGGElement | null>(null);
  const wingRef = useRef<SVGGElement | null>(null);
  const tailRef = useRef<SVGPathElement | null>(null);
  const eyeRef = useRef<SVGCircleElement | null>(null);
  const legFrontRef = useRef<SVGPolylineElement | null>(null);
  const toeFrontRef = useRef<SVGPathElement | null>(null);
  const legBackRef = useRef<SVGPolylineElement | null>(null);
  const toeBackRef = useRef<SVGPathElement | null>(null);
  const shadowRef = useRef<SVGEllipseElement | null>(null);
  const scarfRef = useRef<SVGGElement | null>(null);

  useEffect(() => {
    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    const start = performance.now();

    function tick(now: number) {
      const tSec = reduceMotion ? 0 : (now - start) / 1000 + timeOffset;
      const { x, y, rot, footX, footY, wing, tail, airborne, eyesClosed } = evaluatePose(
        mode,
        tSec,
        tone
      );

      bodyRef.current?.setAttribute(
        'transform',
        `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${rot.toFixed(2)} 60 48)`
      );
      wingRef.current?.setAttribute('transform', `rotate(${wing.toFixed(2)} 62 44)`);
      tailRef.current?.setAttribute('transform', `rotate(${tail.toFixed(2)} 47 47)`);

      // Blink cleanly every ~4.4s (or stay drowsily closed in sleepy mode)
      const blink = (tSec + 1.1) % 4.4;
      const eyeScale = eyesClosed ? 0.16 : blink > 4.18 && blink < 4.32 ? 0.14 : 1;
      eyeRef.current?.setAttribute(
        'transform',
        `translate(71.2 34.8) scale(1 ${eyeScale}) translate(-71.2 -34.8)`
      );

      // Mathematically LOCK each leg's top joint to the exact rotated/translated hip on the body!
      const hipFront = transformPoint(56, 56.5, x, y, rot);
      const hipBack = transformPoint(63, 56.5, x, y, rot);

      const fFootX = 56 + footX;
      const fFootY = 74 + footY;
      const kf = solveAvianLeg(hipFront.x, hipFront.y, fFootX, fFootY);
      legFrontRef.current?.setAttribute(
        'points',
        `${hipFront.x.toFixed(1)},${hipFront.y.toFixed(1)} ${kf.kx.toFixed(1)},${kf.ky.toFixed(
          1
        )} ${fFootX.toFixed(1)},${fFootY.toFixed(1)}`
      );
      toeFrontRef.current?.setAttribute(
        'd',
        airborne
          ? `M${(fFootX - 2.2).toFixed(1)} ${(fFootY + 1.5).toFixed(1)} L${(fFootX + 2.6).toFixed(
              1
            )} ${(fFootY - 0.5).toFixed(1)}`
          : `M${(fFootX - 3.6).toFixed(1)} ${fFootY.toFixed(1)} L${(fFootX + 4.4).toFixed(
              1
            )} ${fFootY.toFixed(1)}`
      );

      const bFootX = 63 + footX;
      const bFootY = 74 + footY;
      const kb = solveAvianLeg(hipBack.x, hipBack.y, bFootX, bFootY);
      legBackRef.current?.setAttribute(
        'points',
        `${hipBack.x.toFixed(1)},${hipBack.y.toFixed(1)} ${kb.kx.toFixed(1)},${kb.ky.toFixed(
          1
        )} ${bFootX.toFixed(1)},${bFootY.toFixed(1)}`
      );
      toeBackRef.current?.setAttribute(
        'd',
        airborne
          ? `M${(bFootX - 2.0).toFixed(1)} ${(bFootY + 1.5).toFixed(1)} L${(bFootX + 2.6).toFixed(
              1
            )} ${(bFootY - 0.5).toFixed(1)}`
          : `M${(bFootX - 3.4).toFixed(1)} ${bFootY.toFixed(1)} L${(bFootX + 4.2).toFixed(
              1
            )} ${bFootY.toFixed(1)}`
      );

      // Shadow tracks bird X and shrinks smoothly with height
      const height = Math.max(0, -footY);
      shadowRef.current?.setAttribute('cx', (60 + x).toFixed(1));
      shadowRef.current?.setAttribute('rx', Math.max(6, 14 - height * 0.38).toFixed(1));
      shadowRef.current?.setAttribute('opacity', Math.max(0.05, 0.16 - height * 0.005).toFixed(3));

      // Gentle wind sway on warm scarf tails
      if (scarfRef.current) {
        const scarfEl = scarfRef.current.querySelector('.unios-scarf-tails');
        if (scarfEl) {
          const sway = Math.sin(tSec * 4.2) * 5.5 + rot * 0.7;
          scarfEl.setAttribute('transform', `rotate(${sway.toFixed(1)} 62 43)`);
        }
      }

      if (!reduceMotion) {
        rafId = window.requestAnimationFrame(tick);
      }
    }

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [mode, timeOffset, tone]);

  return (
    <svg
      width={size}
      height={Math.round(size * 0.78)}
      viewBox="0 0 120 90"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={flip ? { transform: 'scaleX(-1)', overflow: 'visible' } : { overflow: 'visible' }}
      aria-hidden="true"
    >
      {/* Subtle ground line */}
      <line
        x1="16"
        y1="74"
        x2="104"
        y2="74"
        stroke="currentColor"
        strokeWidth="1.2"
        opacity="0.18"
        strokeLinecap="round"
      />
      {/* Dynamic ground shadow */}
      <ellipse ref={shadowRef} cx="60" cy="74" rx="14" ry="2.1" fill="currentColor" opacity="0.16" />

      {/* Back leg (locked to hip socket) */}
      <g stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <polyline ref={legBackRef} points="63,56.5 60,65 63,74" />
        <path ref={toeBackRef} d="M59.6 74 L67.2 74" />
      </g>

      {/* Front leg (locked to hip socket) */}
      <g stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <polyline ref={legFrontRef} points="56,56.5 53,65 56,74" />
        <path ref={toeFrontRef} d="M52.4 74 L60.4 74" />
      </g>

      {/* Upper body assembly */}
      <g ref={bodyRef}>
        <path
          ref={tailRef}
          d="M47 46 C40 48 34 47.5 28 43.5 C33.5 50.5 40.5 53.5 48.5 52.5"
          stroke="currentColor"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <path
          d="M45 46 C47.5 34.5 55.5 26 66 26.8 C74 27.4 79 33.4 78.4 41.6 C78 52 69.5 59.5 58.8 59.5 C50.8 59.5 45.2 55 43.2 49.5"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="var(--unios-surface, #ffffff)"
        />
        <path
          d="M78 34.5 L87 37.5 L78.4 40.8"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <circle ref={eyeRef} cx="71.2" cy="34.8" r="2.5" fill="currentColor" />
        <g ref={scarfRef}>
          <BirdOutfit tone={tone} accent={accent} />
        </g>
        <g ref={wingRef}>
          <path
            d="M49.5 45.8 C55 39.2 63.5 40.5 66.8 47.2 C61.5 50.4 54 50 49.5 45.8 Z"
            fill="var(--unios-surface, #ffffff)"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M53.5 46.2 C57.2 44.2 61.2 44.6 64 46.4"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.55"
            fill="none"
          />
        </g>
      </g>
    </svg>
  );
}

export function UniosBird({
  size = 24,
  variant = 'idle',
  tone = 'balanced',
  className = '',
}: UniosBirdProps) {
  if (variant === 'pair') {
    return (
      <div className={`inline-flex items-end justify-center gap-2 ${className}`}>
        <ArticulatedBird size={size} mode="idle" tone="warm" timeOffset={0} />
        <ArticulatedBird size={Math.round(size * 0.94)} mode="hop" tone="direct" flip timeOffset={1.2} />
      </div>
    );
  }

  return (
    <span className={`inline-flex items-center justify-center ${className}`}>
      <ArticulatedBird size={size} mode={variant} tone={tone} />
    </span>
  );
}
