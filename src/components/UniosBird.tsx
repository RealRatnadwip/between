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
  cx = 62,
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
 */
function solveAvianLeg(
  hipX: number,
  hipY: number,
  footX: number,
  footY: number,
  l1 = 8.6,
  l2 = 8.6
) {
  const dx = footX - hipX;
  const dy = footY - hipY;
  const maxReach = l1 + l2 - 0.15;
  const dist = Math.min(maxReach, Math.max(2.2, Math.hypot(dx, dy)));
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

function evaluatePose(
  mode: 'idle' | 'thinking' | 'hop' | 'fly' | 'sleepy',
  tSec: number,
  tone: CoachingTone = 'balanced'
) {
  if (mode === 'sleepy') {
    const breath = Math.sin(tSec * 1.15) * 1.1;
    return {
      x: 0,
      y: 3.4 + breath,
      rot: 5.2 + Math.sin(tSec * 0.9) * 0.8,
      footX: 0,
      footY: 0,
      wing: 3,
      tail: 7,
      airborne: false,
      eyesClosed: true,
    };
  }

  if (mode === 'idle') {
    if (tone === 'warm') {
      const sway = Math.sin(tSec * 1.8) * 1.4;
      return {
        x: 0,
        y: Math.sin(tSec * 1.8) * 1.6,
        rot: sway * 1.1,
        footX: 0,
        footY: 0,
        wing: -Math.abs(Math.sin(tSec * 1.2)) * 3.5,
        tail: Math.sin(tSec * 1.8) * 3,
        airborne: false,
        eyesClosed: false,
      };
    }
    if (tone === 'direct') {
      const cycle = tSec % 3.2;
      const glance =
        cycle > 2.1 && cycle < 2.6 ? -4.2 * Math.sin(((cycle - 2.1) / 0.5) * Math.PI) : 0;
      const tail =
        cycle > 2.2 && cycle < 2.5 ? -11 * Math.sin(((cycle - 2.2) / 0.3) * Math.PI) : 0;
      return {
        x: 0,
        y: Math.sin(tSec * 2.6) * 0.7,
        rot: glance,
        footX: 0,
        footY: 0,
        wing: 0,
        tail,
        airborne: false,
        eyesClosed: false,
      };
    }
    const breath = Math.sin(tSec * 2.1) * 1.3;
    const rot = Math.sin(tSec * 1.4) * 1.0;
    const tailCycle = tSec % 4.0;
    const tail =
      tailCycle > 3.2 && tailCycle < 3.7
        ? -Math.sin(((tailCycle - 3.2) / 0.5) * Math.PI) * 8
        : 0;
    const wingCycle = tSec % 4.8;
    const wing =
      wingCycle > 4.0 && wingCycle < 4.5
        ? -Math.sin(((wingCycle - 4.0) / 0.5) * Math.PI) * 7
        : 0;
    return { x: 0, y: breath, rot, footX: 0, footY: 0, wing, tail, airborne: false, eyesClosed: false };
  }

  if (mode === 'thinking') {
    const rot = Math.sin(tSec * 2.4) * 5.2;
    const y = Math.sin(tSec * 2.4) * 1.1;
    const wing = -Math.abs(Math.sin(tSec * 2.4)) * 6.5;
    const tail = Math.sin(tSec * 3.1) * 4.5;
    return { x: 0, y, rot, footX: 0, footY: 0, wing, tail, airborne: false, eyesClosed: false };
  }

  if (mode === 'fly') {
    const p = (tSec % 3.2) / 3.2;
    const x = Math.sin(p * Math.PI * 2) * 10;
    const y = -15 + Math.sin(p * Math.PI * 4) * 4.2;
    const rot = Math.cos(p * Math.PI * 2) * 4.5 - 3;
    const wing = -26 + Math.sin(tSec * 18) * 30;
    const tail = Math.sin(tSec * 9) * 8;
    return { x, y, rot, footX: x - 2, footY: y + 5, wing, tail, airborne: true, eyesClosed: false };
  }

  // HOP: smooth 60fps 5.0-second realistic sparrow choreography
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
    y = Math.sin((t / 0.9) * Math.PI * 2) * 1.0;
    rot = Math.sin((t / 0.9) * Math.PI) * -1.8;
  } else if (t < 1.18) {
    const k = smooth((t - 0.9) / 0.28);
    y = 4.6 * k;
    rot = 8 * k;
    tail = 8 * k;
  } else if (t < 1.62) {
    airborne = true;
    const k = (t - 1.18) / 0.44;
    const arc = Math.sin(k * Math.PI);
    x = lerp(0, 11, k);
    footX = x;
    y = lerp(4.6, 0, Math.min(1, k * 2.2)) - arc * 15;
    footY = -arc * 11;
    rot = lerp(8, -6.5, arc) * (1 - k * 0.4);
    wing = -arc * 22 - Math.sin(k * Math.PI * 2) * 7;
    tail = -arc * 12;
  } else if (t < 1.85) {
    const k = Math.sin(((t - 1.62) / 0.23) * Math.PI);
    x = 11;
    footX = 11;
    y = 3.8 * k;
    rot = 5.5 * k;
    tail = 8 * k;
  } else if (t < 2.55) {
    x = 11;
    footX = 11;
    const k = (t - 1.85) / 0.7;
    rot = -3.2 * Math.sin(k * Math.PI * 2);
    tail = -5.5 * Math.sin(k * Math.PI);
  } else if (t < 2.8) {
    const k = smooth((t - 2.55) / 0.25);
    x = 11;
    footX = 11;
    y = 5.2 * k;
    rot = 8.5 * k;
    tail = 9.5 * k;
  } else if (t < 3.42) {
    airborne = true;
    const k = (t - 2.8) / 0.62;
    const arc = Math.sin(k * Math.PI);
    x = lerp(11, 0, k);
    footX = x;
    y = lerp(5.2, 0, Math.min(1, k * 2.1)) - arc * 20;
    footY = -arc * 15;
    rot = -6 * arc + 2.5 * k;
    wing = -20 - Math.sin(k * Math.PI * 4) * 24;
    tail = -15 * arc;
  } else if (t < 3.68) {
    const k = Math.sin(((t - 3.42) / 0.26) * Math.PI);
    y = 4.0 * k;
    rot = 6 * k;
    wing = -7 * k;
    tail = 9 * k;
  } else {
    const k = (t - 3.68) / 1.32;
    y = Math.sin(k * Math.PI * 2) * 1.1;
    wing = -8 * Math.sin(k * Math.PI * 2) * (1 - k);
    tail = -4.5 * Math.sin(k * Math.PI);
  }

  return { x, y, rot, footX, footY, wing, tail, airborne, eyesClosed: false };
}

/**
 * Hand-drawn outfit directly inspired by the Chapter 1 windowsill arrival birds.
 */
function BirdOutfit({ tone, accent }: { tone: CoachingTone; accent: string }) {
  if (tone === 'warm') {
    // Cozy two-layer terracotta knitted scarf with two fringed tassel ends over the chest.
    return (
      <g stroke="currentColor" strokeLinejoin="round" strokeLinecap="round">
        {/* Back wrap fold */}
        <path
          d="M54 36.2 C60 40.2 70.5 40.8 78.5 37.8 C79.5 40.2 78.8 42.4 77 43.2 C68.5 45.2 58.2 44.2 52.8 40.5 C51.6 38.8 52.2 37.2 54 36.2 Z"
          fill={accent}
          strokeWidth="1.35"
        />
        {/* Inner scarf fold crease */}
        <path
          d="M55.2 39.2 C62 42.5 70.5 42.8 76.8 40.4"
          stroke="currentColor"
          strokeWidth="0.95"
          opacity="0.55"
          fill="none"
        />
        {/* Hanging fringed tails (sway gently!) */}
        <g className="unios-scarf-tails">
          {/* Shorter left tail */}
          <path
            d="M68.2 42.2 L66.6 54.6 L72.4 55.2 L73.4 42.8 Z"
            fill={accent}
            strokeWidth="1.3"
          />
          {/* Longer right tail */}
          <path
            d="M72.6 42 L74.2 56.8 L80.2 55.8 L77.6 41.6 Z"
            fill={accent}
            strokeWidth="1.3"
          />
          {/* Tiny tassel fringe */}
          <path
            d="M67.2 55 L66.8 57.5 M69.6 55.3 L69.2 57.8 M71.8 55.4 L71.4 57.9 M74.8 57 L75 59.5 M77.2 56.5 L77.6 59 M79.5 56 L80.1 58.4"
            stroke={accent}
            strokeWidth="1.15"
            fill="none"
          />
        </g>
      </g>
    );
  }

  if (tone === 'direct') {
    // Soft hooded sage cloak draped over shoulders with a tiny clasp button (right Ch.1 bird).
    return (
      <g>
        <path
          d="M46 46 C49.5 38.2 58 35.5 71 37.8 C74.5 41.2 76.2 47.8 75.5 54.5 C68.5 56.2 58.5 56.5 48.2 52.8 C45 51.2 44.5 48.5 46 46 Z"
          fill={accent}
          fillOpacity="0.62"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M52.5 39.2 C60 40.8 66.5 40.6 72.4 39.2"
          stroke="currentColor"
          strokeWidth="1.1"
          fill="none"
          opacity="0.65"
        />
        <circle cx="71.2" cy="41.8" r="1.7" fill="var(--unios-surface, #ffffff)" stroke="currentColor" strokeWidth="1" />
      </g>
    );
  }

  // balanced: neat graphite scholar bow tie nestled cleanly at the neck.
  return (
    <g stroke="currentColor" strokeWidth="1.15" strokeLinejoin="round">
      <path d="M67.5 40.8 L72.6 38.2 L72.6 43.8 Z M77.8 40.8 L72.8 38.2 L72.8 43.8 Z" fill={accent} />
      <circle cx="72.7" cy="41" r="1.4" fill="var(--unios-surface, #ffffff)" />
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
        `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${rot.toFixed(2)} 62 48)`
      );
      wingRef.current?.setAttribute('transform', `rotate(${wing.toFixed(2)} 57 44)`);
      tailRef.current?.setAttribute('transform', `rotate(${tail.toFixed(2)} 42 54)`);

      const blink = (tSec + 1.1) % 4.4;
      const eyeScale = eyesClosed ? 0.16 : blink > 4.18 && blink < 4.32 ? 0.14 : 1;
      eyeRef.current?.setAttribute(
        'transform',
        `translate(70.5 31.2) scale(1 ${eyeScale}) translate(-70.5 -31.2)`
      );

      // Mathematically LOCK each leg to its exact hip socket on the belly!
      const hipFront = transformPoint(56.5, 59.5, x, y, rot);
      const hipBack = transformPoint(64.5, 59.2, x, y, rot);

      const fFootX = 58.2 + footX;
      const fFootY = 74.5 + footY;
      const kf = solveAvianLeg(hipFront.x, hipFront.y, fFootX, fFootY);
      legFrontRef.current?.setAttribute(
        'points',
        `${hipFront.x.toFixed(1)},${hipFront.y.toFixed(1)} ${kf.kx.toFixed(1)},${kf.ky.toFixed(
          1
        )} ${fFootX.toFixed(1)},${fFootY.toFixed(1)}`
      );
      // Delicate 3-toed sparrow foot
      toeFrontRef.current?.setAttribute(
        'd',
        airborne
          ? `M${(fFootX - 2.2).toFixed(1)} ${(fFootY + 1.4).toFixed(1)} L${(fFootX + 2.8).toFixed(
              1
            )} ${(fFootY - 0.6).toFixed(1)}`
          : `M${(fFootX - 4.2).toFixed(1)} ${(fFootY + 0.4).toFixed(1)} L${fFootX.toFixed(
              1
            )} ${fFootY.toFixed(1)} L${(fFootX + 4.8).toFixed(1)} ${(fFootY + 0.2).toFixed(
              1
            )} M${fFootX.toFixed(1)} ${fFootY.toFixed(1)} L${(fFootX + 3.2).toFixed(1)} ${(
              fFootY + 2.2
            ).toFixed(1)}`
      );

      const bFootX = 66.2 + footX;
      const bFootY = 72.5 + footY;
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
          ? `M${(bFootX - 2.0).toFixed(1)} ${(bFootY + 1.4).toFixed(1)} L${(bFootX + 2.6).toFixed(
              1
            )} ${(bFootY - 0.6).toFixed(1)}`
          : `M${(bFootX - 3.8).toFixed(1)} ${(bFootY + 0.3).toFixed(1)} L${bFootX.toFixed(
              1
            )} ${bFootY.toFixed(1)} L${(bFootX + 4.6).toFixed(1)} ${(bFootY + 0.2).toFixed(
              1
            )} M${bFootX.toFixed(1)} ${bFootY.toFixed(1)} L${(bFootX + 3.0).toFixed(1)} ${(
              bFootY + 2.0
            ).toFixed(1)}`
      );

      const height = Math.max(0, -footY);
      shadowRef.current?.setAttribute('cx', (58 + x).toFixed(1));
      shadowRef.current?.setAttribute('rx', Math.max(6, 15 - height * 0.4).toFixed(1));
      shadowRef.current?.setAttribute('opacity', Math.max(0.04, 0.14 - height * 0.005).toFixed(3));

      if (scarfRef.current) {
        const tails = scarfRef.current.querySelector('.unios-scarf-tails');
        if (tails) {
          const sway = Math.sin(tSec * 3.8) * 5.2 + rot * 0.65;
          tails.setAttribute('transform', `rotate(${sway.toFixed(1)} 72 42)`);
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
      viewBox="0 0 112 88"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={flip ? { transform: 'scaleX(-1)', overflow: 'visible' } : { overflow: 'visible' }}
      aria-hidden="true"
    >
      {/* Subtle sketchy windowsill line */}
      <line
        x1="12"
        y1="74.5"
        x2="100"
        y2="74.5"
        stroke="currentColor"
        strokeWidth="1.15"
        opacity="0.2"
        strokeLinecap="round"
      />
      {/* Soft ground shadow */}
      <ellipse ref={shadowRef} cx="58" cy="74.5" rx="15" ry="2" fill="currentColor" opacity="0.14" />

      {/* Back leg (slender sparrow tarsus + 3 toes) */}
      <g stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <polyline ref={legBackRef} points="64.5,59.2 62.8,66 66.2,72.5" />
        <path ref={toeBackRef} d="M62.4 72.8 L66.2 72.5 L70.8 72.7 M66.2 72.5 L69.2 74.5" />
      </g>

      {/* Front leg */}
      <g stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <polyline ref={legFrontRef} points="56.5,59.5 54.6,67 58.2,74.5" />
        <path ref={toeFrontRef} d="M54 74.9 L58.2 74.5 L63 74.7 M58.2 74.5 L61.4 76.7" />
      </g>

      {/* Upper body assembly — exact open-line minimalist silhouette from Chapter 1! */}
      <g ref={bodyRef}>
        {/* Long tapered tail extending down-left */}
        <path
          ref={tailRef}
          d="M41.5 54.2 L23.5 64.2 C22.5 64.8 23.2 66.4 25 66 L44.5 59.2"
          fill="var(--unios-surface, #ffffff)"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Soft body fill (keeps background seamless behind open linework) */}
        <path
          d="M36 53.5 C40 44.5 47 38.5 55.5 36.2 C56 28 62 21.8 69.8 22.6 C76.5 23.2 79.8 28.5 79.2 35.5 C79.5 46.5 73.5 59.5 58.5 60.2 C48.5 60.6 41 58.5 36 53.5 Z"
          fill="var(--unios-surface, #ffffff)"
        />

        {/* Open-line dome head contour */}
        <path
          d="M55.8 36.2 C57.2 27.6 62.8 22.2 70.2 22.8 C75.2 23.2 78.2 26.8 78.8 30.8"
          stroke="currentColor"
          strokeWidth="1.85"
          strokeLinecap="round"
          fill="none"
        />

        {/* Open-line belly arc (classic breathing gap near tail & chest) */}
        <path
          d="M41.8 55.8 C48.5 60.4 61 61.5 70.2 55.5 C74 53 76.2 49.5 77.5 44.8"
          stroke="currentColor"
          strokeWidth="1.85"
          strokeLinecap="round"
          fill="none"
        />

        {/* Tiny sharp triangular beak */}
        <path
          d="M78.5 30 L85.5 31.2 L78.8 34.4"
          fill="var(--unios-surface, #ffffff)"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Small round ink dot eye */}
        <circle ref={eyeRef} cx="70.5" cy="31.2" r="2.2" fill="currentColor" />

        {/* Graceful open curved wing */}
        <g ref={wingRef}>
          <path
            d="M36 53.2 C40.5 46.5 46.5 41.2 53.8 38.8"
            stroke="currentColor"
            strokeWidth="1.85"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M40.5 52.8 C47 52.2 55.5 49.5 60.5 43.2"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M44.5 51.2 C46.8 49.8 49.2 48.8 51.2 48.2"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.55"
            fill="none"
          />
        </g>

        {/* Tone-reactive clothing */}
        <g ref={scarfRef}>
          <BirdOutfit tone={tone} accent={accent} />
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
        <ArticulatedBird
          size={Math.round(size * 0.94)}
          mode="hop"
          tone="direct"
          flip
          timeOffset={1.2}
        />
      </div>
    );
  }

  return (
    <span className={`inline-flex items-center justify-center ${className}`}>
      <ArticulatedBird size={size} mode={variant} tone={tone} />
    </span>
  );
}
