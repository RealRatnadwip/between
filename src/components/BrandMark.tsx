interface BrandMarkProps {
  size?: number;
  withWordmark?: boolean;
  className?: string;
}

export function BrandMark({ size = 24, withWordmark = true, className = '' }: BrandMarkProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <circle
          cx="12.5"
          cy="16"
          r="8.2"
          stroke="#242522"
          strokeWidth="1.25"
          strokeOpacity="0.72"
          fill="#FCFBF8"
          fillOpacity="0.55"
        />
        <circle
          cx="19.5"
          cy="16"
          r="8.2"
          stroke="#A65D4B"
          strokeWidth="1.25"
          strokeOpacity="0.82"
          fill="#A65D4B"
          fillOpacity="0.08"
        />
      </svg>
      {withWordmark && (
        <span className="text-[14px] font-medium tracking-[0.02em] lowercase text-ink">
          between
        </span>
      )}
    </span>
  );
}
