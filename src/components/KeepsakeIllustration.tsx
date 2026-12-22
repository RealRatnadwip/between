import type { WorldObjectKey } from '@/types/between';

interface KeepsakeIllustrationProps {
  objectKey: WorldObjectKey;
  className?: string;
}

export function KeepsakeIllustration({ objectKey, className = 'w-12 h-12' }: KeepsakeIllustrationProps) {
  switch (objectKey) {
    case 'mug':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <ellipse cx="30" cy="52" rx="18" ry="4" fill="#242522" fillOpacity="0.07" />
          <path
            d="M44 26c6 0 9 3.5 9 8s-3 8-9 8"
            stroke="#5E6D5A"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <rect
            x="16"
            y="20"
            width="28"
            height="30"
            rx="5"
            fill="#FCFBF8"
            stroke="#242522"
            strokeWidth="1.4"
          />
          <ellipse cx="30" cy="21" rx="13.5" ry="3.4" fill="#E8DFCE" stroke="#242522" strokeWidth="1.2" />
          <path d="M25 14c-1-3 2-5 1-8M34 15c1-3 3-4 2-7" stroke="#A65D4B" strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.65" />
        </svg>
      );
    case 'postcard':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <g transform="rotate(-4 32 32)">
            <rect x="10" y="18" width="44" height="30" rx="1.5" fill="#FCFBF8" stroke="#242522" strokeWidth="1.4" />
            <line x1="33" y1="23" x2="33" y2="43" stroke="#C8C1B3" strokeWidth="1" strokeDasharray="2 2" />
            <rect x="40" y="22" width="9" height="11" fill="#F2E8E4" stroke="#A65D4B" strokeWidth="1" />
            <line x1="15" y1="27" x2="28" y2="27" stroke="#6F7068" strokeWidth="1.1" />
            <line x1="15" y1="33" x2="26" y2="33" stroke="#6F7068" strokeWidth="1.1" />
            <line x1="15" y1="39" x2="23" y2="39" stroke="#6F7068" strokeWidth="1.1" />
          </g>
        </svg>
      );
    case 'record':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="9" y="14" width="28" height="36" rx="2" fill="#E8ECE6" stroke="#242522" strokeWidth="1.3" />
          <circle cx="38" cy="32" r="18" fill="#2F302C" stroke="#242522" strokeWidth="1.3" />
          <circle cx="38" cy="32" r="12" stroke="#5A5B55" strokeWidth="0.8" />
          <circle cx="38" cy="32" r="6" fill="#A65D4B" fillOpacity="0.85" />
          <circle cx="38" cy="32" r="1.8" fill="#FCFBF8" />
        </svg>
      );
    case 'lamp':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <ellipse cx="32" cy="52" rx="14" ry="3.5" fill="#242522" fillOpacity="0.08" />
          <path d="M18 28l6-14h16l6 14H18z" fill="#F2E8E4" stroke="#242522" strokeWidth="1.4" strokeLinejoin="round" />
          <line x1="32" y1="28" x2="32" y2="48" stroke="#242522" strokeWidth="1.5" />
          <path d="M23 48h18" stroke="#242522" strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="32" cy="31" rx="10" ry="3" fill="#E9CFA8" fillOpacity="0.45" />
        </svg>
      );
    case 'plant':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M22 36h20l-3 16H25l-3-16z" fill="#C99684" fillOpacity="0.42" stroke="#242522" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M20 33h24v3H20z" fill="#FCFBF8" stroke="#242522" strokeWidth="1.2" />
          <path d="M32 33c0-8-2-14-6-19M32 33c0-9 3-15 7-20" stroke="#5E6D5A" strokeWidth="1.5" strokeLinecap="round" />
          <ellipse cx="22" cy="20" rx="6" ry="3.5" transform="rotate(-24 22 20)" fill="#758470" fillOpacity="0.72" />
          <ellipse cx="41" cy="18" rx="6" ry="3.5" transform="rotate(24 41 18)" fill="#5E6D5A" fillOpacity="0.78" />
          <ellipse cx="33" cy="14" rx="4.5" ry="3" transform="rotate(-8 33 14)" fill="#8B9986" fillOpacity="0.82" />
        </svg>
      );
    case 'book':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="14" y="34" width="36" height="10" rx="2" fill="#E8ECE6" stroke="#242522" strokeWidth="1.3" />
          <rect x="18" y="23" width="30" height="11" rx="2" fill="#F2E8E4" stroke="#242522" strokeWidth="1.3" />
          <line x1="22" y1="39" x2="46" y2="39" stroke="#85857E" strokeWidth="1" strokeOpacity="0.6" />
          <line x1="26" y1="28.5" x2="44" y2="28.5" stroke="#A65D4B" strokeWidth="1" strokeOpacity="0.6" />
          <path d="M36 23v8l2.5-1.8L41 31v-8" fill="#A65D4B" fillOpacity="0.78" />
        </svg>
      );
  }
}
