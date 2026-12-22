import type { CoachingTone } from '@/types/between';

interface UniosBirdProps {
  size?: number;
  variant?: 'idle' | 'thinking' | 'hop' | 'fly' | 'pair';
  tone?: CoachingTone;
  className?: string;
}

const TONE_ACCENTS: Record<CoachingTone, string> = {
  warm: '#9e4738',
  balanced: '#1f1e1c',
  direct: '#394b38',
};

/**
 * Sample A — minimal single-stroke stick-figure black-ink bird mascot for unios,
 * with articulated parts so it genuinely bends its legs, flaps its wings, blinks,
 * flicks its tail, sways its scarf, and casts a dynamic ground shadow.
 */
function BirdOutfit({ tone, accent }: { tone: CoachingTone; accent: string }) {
  if (tone === 'warm') {
    return (
      <g className="unios-scarf">
        {/* Neck wrap */}
        <path
          d="M31.2 27.2 C35.5 29.8 41.5 29.8 45.8 27.6"
          stroke={accent}
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        {/* Trailing scarf tails that sway in the wind during hops & flight */}
        <g className="unios-scarf-tails">
          <path
            d="M34.2 29 C32.8 32.5 31.2 35.2 29.8 37.8"
            stroke={accent}
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d="M37.2 29.6 C36.2 33.4 34.8 36.2 33.8 39.2"
            stroke={accent}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M29.4 36.8 L30.8 37.4 M33.3 38.2 L34.8 38.7"
            stroke="var(--unios-bg, #faf9f6)"
            strokeWidth="0.9"
            strokeLinecap="round"
          />
        </g>
      </g>
    );
  }

  if (tone === 'direct') {
    return (
      <g className="unios-cloak">
        <path
          d="M23.5 30 C28.5 28 36.5 27.8 44.5 27.8 C42.8 33.8 37.5 37.2 30.8 36.8 C25.5 36.5 21.8 34.5 18 33.2 Z"
          fill={accent}
          fillOpacity="0.24"
          stroke={accent}
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <circle cx="43.2" cy="28.2" r="1.4" fill={accent} />
      </g>
    );
  }

  // balanced: neat scholar bow tie
  return (
    <g>
      <path
        d="M39.5 29.2 L43.2 27.4 L43.2 31.4 Z M47.2 29.2 L43.6 27.4 L43.6 31.4 Z"
        fill={accent}
      />
      <circle cx="43.4" cy="29.4" r="1.1" fill="var(--unios-bg, #faf9f6)" />
    </g>
  );
}

function ArticulatedBird({
  size,
  mode,
  tone,
  flip = false,
  delay = false,
}: {
  size: number;
  mode: 'idle' | 'thinking' | 'hop' | 'fly';
  tone: CoachingTone;
  flip?: boolean;
  delay?: boolean;
}) {
  const accent = TONE_ACCENTS[tone];
  const rootClass = `unios-b unios-b-${mode}${delay ? ' unios-b-delay' : ''}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={rootClass}
      style={flip ? { transform: 'scaleX(-1)' } : undefined}
      aria-hidden="true"
    >
      {/* Dynamic ground shadow that shrinks & fades while airborne */}
      <ellipse
        cx="32"
        cy="53"
        rx="13"
        ry="2"
        fill="currentColor"
        className="unios-b-shadow"
      />

      {/* Subtle resting perch line */}
      <path
        d="M16 53 L48 53"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
        opacity="0.18"
      />

      {/* Back leg (upper thigh + lower shin articulated via bend) */}
      <g className="unios-b-leg unios-b-leg-back">
        <path
          d="M36 39 L37.2 45.2 L36.6 52 M34.2 52 L39.5 52"
          stroke="currentColor"
          strokeWidth="1.85"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      {/* Front leg */}
      <g className="unios-b-leg unios-b-leg-front">
        <path
          d="M29.8 39 L28.4 45.4 L29.4 52 M26.5 52 L31.6 52"
          stroke="currentColor"
          strokeWidth="1.85"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      {/* Upper body assembly (crouches, leaps, tilts, and glides independently of the feet) */}
      <g className="unios-b-body">
        {/* Articulated tail flick */}
        <path
          d="M23.5 31.5 C19.5 32.8 15.8 32.4 11.5 29.8 C15 34.4 19.6 36.4 24.5 35.8"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="unios-b-tail"
        />

        {/* Continuous curved torso & head */}
        <path
          d="M22.5 30.5 C24.5 22.5 30 16.5 37.5 17 C43.2 17.4 46.6 21.6 46.2 27.6 C46 35 40 40.5 32.5 40.5 C26.8 40.5 22.8 37.4 21.2 33.4"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="var(--unios-surface, #ffffff)"
        />

        {/* Tiny beak */}
        <path
          d="M46 22.5 L52.5 24.6 L46.2 26.9"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Blinking eye */}
        <circle cx="41" cy="22.8" r="1.95" fill="currentColor" className="unios-b-eye" />

        {/* Tone-reactive clothing */}
        <BirdOutfit tone={tone} accent={accent} />

        {/* Articulated wing pivoted at the shoulder joint */}
        <g className="unios-b-wing">
          <path
            d="M25.5 31.2 C29.5 26.6 35.5 27.6 37.8 32.2 C34.2 34.4 28.8 34.2 25.5 31.2 Z"
            fill="var(--unios-surface, #ffffff)"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M28.2 31.6 C31 30.2 33.8 30.5 35.8 31.8"
            stroke="currentColor"
            strokeWidth="1.15"
            strokeLinecap="round"
            opacity="0.55"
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
        <ArticulatedBird size={size} mode="idle" tone="warm" />
        <ArticulatedBird size={Math.round(size * 0.94)} mode="hop" tone="direct" flip delay />
      </div>
    );
  }

  return (
    <span className={`inline-flex items-center justify-center ${className}`}>
      <ArticulatedBird size={size} mode={variant} tone={tone} />
    </span>
  );
}
