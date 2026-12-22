import type { CoachingTone } from '@/types/between';

interface UniosBirdProps {
  size?: number;
  variant?: 'idle' | 'thinking' | 'hop' | 'pair';
  tone?: CoachingTone;
  className?: string;
}

/**
 * Sample A — minimal single-stroke stick-figure black-ink bird mascot for unios.
 * Each coaching tone dresses the bird in its own hand-drawn outfit:
 * - warm:     cozy knitted scarf
 * - balanced: neat scholar bow tie / collar
 * - direct:   crisp folded cape / cloak
 */
function BirdOutfit({ tone }: { tone: CoachingTone }) {
  if (tone === 'warm') {
    // Cozy knitted scarf wrapped around the neck with two trailing ends.
    return (
      <g>
        <path
          d="M31.5 27.2 C35.5 29.8 41.5 29.8 45.8 27.6"
          stroke="var(--unios-accent, #9e4738)"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        <path
          d="M34.5 29 L31.5 37.5 M37.5 29.5 L35.2 38.8"
          stroke="var(--unios-accent, #9e4738)"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path
          d="M30.8 36.2 L32.2 36.8 M34.5 37.6 L36 38.1"
          stroke="var(--unios-bg, #faf9f6)"
          strokeWidth="0.9"
          strokeLinecap="round"
        />
      </g>
    );
  }

  if (tone === 'direct') {
    // Crisp minimalist folded cloak / cape draped across the back.
    return (
      <g>
        <path
          d="M23.5 30 C28.5 28 36.5 27.8 44.5 27.8 C42.8 33.8 37.5 37.2 30.8 36.8 C25.5 36.5 21.8 34.5 18 33.2 Z"
          fill="var(--unios-accent, #394b38)"
          fillOpacity="0.22"
          stroke="var(--unios-accent, #394b38)"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        {/* Tiny clasp dot at the collar */}
        <circle cx="43.2" cy="28.2" r="1.4" fill="var(--unios-accent, #394b38)" />
      </g>
    );
  }

  // balanced: neat little scholar bow tie / collar.
  return (
    <g>
      <path
        d="M39.5 29.2 L43.2 27.4 L43.2 31.4 Z M47.2 29.2 L43.6 27.4 L43.6 31.4 Z"
        fill="var(--unios-accent, #1f1e1c)"
      />
      <circle cx="43.4" cy="29.4" r="1.1" fill="var(--unios-bg, #faf9f6)" />
    </g>
  );
}

function SingleBird({
  size,
  animClass,
  tone,
  flip = false,
}: {
  size: number;
  animClass: string;
  tone: CoachingTone;
  flip?: boolean;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={animClass}
      style={flip ? { transform: 'scaleX(-1)' } : undefined}
      aria-hidden="true"
    >
      {/* Subtle ground line */}
      <path
        d="M19 52 L45 52"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        opacity="0.28"
      />
      {/* Thin stick legs */}
      <path
        d="M30 39 L29 51 M26.5 51 L31 51 M36 39 L37.5 51 M35 51 L40 51"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Continuous single-stroke curved body, head, and tail */}
      <path
        d="M12 31 C16 32.5 21 31.5 24 29 C25.5 22 30.5 16.5 37.5 17 C43 17.4 46.5 21.5 46.2 27.5 C46 35 40 40.5 32.5 40.5 C25.5 40.5 20.5 36.5 12 31 Z"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Tiny beak */}
      <path
        d="M46 22.5 L52 24.5 L46.2 26.8"
        stroke="currentColor"
        strokeWidth="2.0"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Simple wing line */}
      <path
        d="M25.5 31.5 C29.5 27.5 35.5 28.5 37.5 32.5 C34 34 29 34 25.5 31.5 Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Tiny dot eye */}
      <circle cx="41" cy="22.8" r="1.9" fill="currentColor" />
      {/* Tone-reactive outfit */}
      <BirdOutfit tone={tone} />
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
        <SingleBird size={size} animClass="unios-bird-idle" tone="warm" />
        <SingleBird size={Math.round(size * 0.94)} animClass="unios-bird-idle-delay" tone="direct" flip />
      </div>
    );
  }

  const animClass =
    variant === 'hop'
      ? 'unios-bird-hop'
      : variant === 'thinking'
      ? 'unios-bird-think'
      : 'unios-bird-idle';

  return (
    <span className={`inline-flex items-center justify-center ${className}`}>
      <SingleBird size={size} animClass={animClass} tone={tone} />
    </span>
  );
}
