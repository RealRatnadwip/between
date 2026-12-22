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
function BirdOutfit({
  tone,
  accent,
  uid,
}: {
  tone: CoachingTone;
  accent: string;
  uid: string;
}) {
  if (tone === 'warm') {
    // Cozy two-layer knitted terracotta scarf with yarn rib hatching, shading & tassel fringe.
    return (
      <g stroke="currentColor" strokeLinejoin="round" strokeLinecap="round">
        {/* Back wrap fold with warm gradient */}
        <path
          d="M54 36.2 C60 40.2 70.5 40.8 78.5 37.8 C79.5 40.2 78.8 42.4 77 43.2 C68.5 45.2 58.2 44.2 52.8 40.5 C51.6 38.8 52.2 37.2 54 36.2 Z"
          fill={`url(#${uid}-scarf)`}
          strokeWidth="1.3"
        />
        {/* Subtle knitted rib stitches */}
        <path
          d="M57.5 38.2 L56.8 41.2 M61.2 39.4 L60.6 42.6 M65.2 40.1 L64.8 43.2 M69.4 40.3 L69.2 43.2 M73.5 39.8 L73.8 42.7"
          stroke="#4b1e16"
          strokeWidth="0.7"
          opacity="0.35"
          fill="none"
        />
        {/* Inner scarf fold crease */}
        <path
          d="M55.2 39.2 C62 42.5 70.5 42.8 76.8 40.4"
          stroke="currentColor"
          strokeWidth="0.95"
          opacity="0.5"
          fill="none"
        />
        {/* Hanging fringed tails (sway gently!) */}
        <g className="unios-scarf-tails">
          {/* Shorter left tail */}
          <path
            d="M68.2 42.2 L66.6 54.6 L72.4 55.2 L73.4 42.8 Z"
            fill={`url(#${uid}-scarf)`}
            strokeWidth="1.25"
          />
          {/* Longer right tail */}
          <path
            d="M72.6 42 L74.2 56.8 L80.2 55.8 L77.6 41.6 Z"
            fill={`url(#${uid}-scarf)`}
            strokeWidth="1.25"
          />
          {/* Knit rib texture on hanging tails */}
          <path
            d="M68 46.2 L72.4 46.6 M67.4 50.4 L72 50.8 M73.6 46.4 L78.1 45.8 M74.1 51.2 L78.8 50.4"
            stroke="#4b1e16"
            strokeWidth="0.7"
            opacity="0.32"
            fill="none"
          />
          {/* Soft fabric highlight edge */}
          <path
            d="M69.2 43.2 L67.8 53.5 M76.5 42.6 L78.8 54.5"
            stroke="#fff7f4"
            strokeWidth="0.8"
            opacity="0.35"
            fill="none"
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
    // Soft draped sage-slate hooded cloak with fabric fold shading & weave hatching.
    return (
      <g>
        <path
          d="M46 46 C49.5 38.2 58 35.5 71 37.8 C74.5 41.2 76.2 47.8 75.5 54.5 C68.5 56.2 58.5 56.5 48.2 52.8 C45 51.2 44.5 48.5 46 46 Z"
          fill={`url(#${uid}-cloak)`}
          stroke="currentColor"
          strokeWidth="1.45"
          strokeLinejoin="round"
        />
        {/* Draped fold lines */}
        <path
          d="M52.5 39.2 C60 40.8 66.5 40.6 72.4 39.2"
          stroke="currentColor"
          strokeWidth="1.05"
          fill="none"
          opacity="0.6"
        />
        <path
          d="M56 41.5 C53.8 46.2 51.8 50 50.5 53 M63 41.8 C62.2 46.8 61.5 51 61 54.8 M69.2 41.5 C69.8 46.2 70 50.5 69.8 54"
          stroke="#1f2d1e"
          strokeWidth="0.8"
          fill="none"
          opacity="0.3"
        />
        {/* Subtle crosshatch shading along lower cloak hem */}
        <path
          d="M48 50.5 L51.5 52.2 M53 52.2 L56.5 53.6 M58 53.4 L61.5 54.5 M63.5 53.8 L67 54.5 M69 53.5 L72.5 54"
          stroke="#1f2d1e"
          strokeWidth="0.65"
          opacity="0.28"
          fill="none"
        />
        <circle
          cx="71.2"
          cy="41.8"
          r="1.9"
          fill="#f4efe4"
          stroke="currentColor"
          strokeWidth="1.05"
        />
        <circle cx="70.8" cy="41.4" r="0.6" fill="#ffffff" opacity="0.8" />
      </g>
    );
  }

  // balanced: softly shaded graphite velvet scholar bow tie.
  return (
    <g stroke="currentColor" strokeWidth="1.15" strokeLinejoin="round">
      <path d="M67.5 40.8 L72.6 38.2 L72.6 43.8 Z M77.8 40.8 L72.8 38.2 L72.8 43.8 Z" fill={accent} />
      <path d="M69 40.8 L71.4 39.8 M76.4 40.8 L74 39.8" stroke="#ffffff" strokeWidth="0.7" opacity="0.32" />
      <circle cx="72.7" cy="41" r="1.45" fill="var(--unios-surface, #ffffff)" />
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
  const uid = `ub-${tone}-${flip ? 'r' : 'l'}`;
  const bodyRef = useRef<SVGGElement | null>(null);
  const wingRef = useRef<SVGGElement | null>(null);
  const tailRef = useRef<SVGPathElement | null>(null);
  const eyeRef = useRef<SVGGElement | null>(null);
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
      <defs>
        {/* Warm sunlit paper-wash shading for the bird's body */}
        <radialGradient id={`${uid}-body`} cx="62%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#fffef9" />
          <stop offset="68%" stopColor="#f8f3ea" />
          <stop offset="100%" stopColor="#e8dfd2" />
        </radialGradient>
        {/* Soft shaded wing feather wash */}
        <linearGradient id={`${uid}-wing`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#faf6ef" />
          <stop offset="100%" stopColor="#e5dcd0" />
        </linearGradient>
        {/* Knitted terracotta scarf watercolor gradient */}
        <linearGradient id={`${uid}-scarf`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#b85b49" />
          <stop offset="55%" stopColor="#9e4738" />
          <stop offset="100%" stopColor="#7a3226" />
        </linearGradient>
        {/* Sage-slate draped cloak watercolor gradient */}
        <linearGradient id={`${uid}-cloak`} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#70846d" stopOpacity="0.82" />
          <stop offset="100%" stopColor="#3c4d3b" stopOpacity="0.88" />
        </linearGradient>
        {/* Gentle organic fountain-pen grain */}
        <filter id={`${uid}-ink`} x="-6%" y="-6%" width="112%" height="112%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="3" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="0.45" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>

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

      {/* Upper body assembly — rendered watercolor & fine-liner texture matching Ch.1! */}
      <g ref={bodyRef} filter={`url(#${uid}-ink)`}>
        {/* Long tapered tail extending down-left */}
        <path
          ref={tailRef}
          d="M41.5 54.2 L23.5 64.2 C22.5 64.8 23.2 66.4 25 66 L44.5 59.2"
          fill={`url(#${uid}-wing)`}
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Delicate tail feather rib lines */}
        <path
          d="M36 58.2 L28.5 62.6 M39 59.2 L32 62.8"
          stroke="currentColor"
          strokeWidth="0.7"
          opacity="0.28"
          strokeLinecap="round"
        />

        {/* Soft watercolor-washed body fill */}
        <path
          d="M36 53.5 C40 44.5 47 38.5 55.5 36.2 C56 28 62 21.8 69.8 22.6 C76.5 23.2 79.8 28.5 79.2 35.5 C79.5 46.5 73.5 59.5 58.5 60.2 C48.5 60.6 41 58.5 36 53.5 Z"
          fill={`url(#${uid}-body)`}
        />

        {/* Delicate fine-liner belly hatching for sketchbook depth */}
        <g stroke="currentColor" strokeWidth="0.65" opacity="0.22" strokeLinecap="round">
          <path d="M47 56.2 L49.2 58.6" />
          <path d="M51 57.2 L53.2 59.6" />
          <path d="M55.2 57.6 L57.2 60" />
          <path d="M59.4 57.2 L61.2 59.6" />
          <path d="M63.5 56.2 L65.2 58.4" />
          <path d="M67.4 54.4 L69 56.4" />
          <path d="M70.8 52 L72.2 53.8" />
        </g>

        {/* Soft subtle storybook cheek blush */}
        <ellipse cx="73.5" cy="35.2" rx="2.8" ry="1.4" fill="#c87d6b" opacity="0.26" />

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

        {/* Tiny sharp triangular beak with warm shaded underside */}
        <path
          d="M78.5 30 L85.5 31.2 L78.8 34.4"
          fill="#d9c8b4"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M78.8 32.1 L84.6 31.3" stroke="currentColor" strokeWidth="0.65" opacity="0.4" />

        {/* Small round ink dot eye with tiny specular sparkle */}
        <g ref={eyeRef}>
          <circle cx="70.5" cy="31.2" r="2.3" fill="currentColor" />
          <circle cx="71.2" cy="30.4" r="0.68" fill="#ffffff" opacity="0.88" />
        </g>

        {/* Graceful open curved wing with soft feather wash & texture lines */}
        <g ref={wingRef}>
          <path
            d="M36 53.2 C40.5 46.5 46.5 41.2 53.8 38.8 C56.2 38.2 59.5 40.5 60.5 43.2 C55.5 49.5 47 52.2 40.5 52.8 Z"
            fill={`url(#${uid}-wing)`}
          />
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
            d="M44.5 51.2 C46.8 49.8 49.2 48.8 51.2 48.2 M41 49.5 C43.5 47.6 46 46.2 48.2 45.2 M47 46 C49.5 44.2 52 43 54.2 42.2"
            stroke="currentColor"
            strokeWidth="0.9"
            strokeLinecap="round"
            opacity="0.34"
            fill="none"
          />
        </g>

        {/* Tone-reactive clothing */}
        <g ref={scarfRef}>
          <BirdOutfit tone={tone} accent={accent} uid={uid} />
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
