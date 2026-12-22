interface UniosBirdProps {
  size?: number;
  variant?: 'idle' | 'thinking' | 'hop' | 'pair';
  className?: string;
}

/**
 * Sample A — minimal single-stroke stick-figure black-ink bird mascot for unios.
 * Thin fountain-pen stroke, stick legs, tiny dot eye, and subtle wing curve.
 * Uses `currentColor` so it smoothly shifts with the user's chosen coaching tone theme.
 */
function SingleBird({
  size,
  animClass,
  flip = false,
}: {
  size: number;
  animClass: string;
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
    </svg>
  );
}

export function UniosBird({ size = 24, variant = 'idle', className = '' }: UniosBirdProps) {
  if (variant === 'pair') {
    return (
      <div className={`inline-flex items-end justify-center gap-1 ${className}`}>
        <SingleBird size={size} animClass="unios-bird-idle" />
        <SingleBird size={Math.round(size * 0.92)} animClass="unios-bird-idle-delay" flip />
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
      <SingleBird size={size} animClass={animClass} />
    </span>
  );
}
