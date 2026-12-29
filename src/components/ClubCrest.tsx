import { CrestPattern } from '../types/game';

interface ClubCrestProps {
  colors: [string, string];
  shortCode: string;
  pattern?: CrestPattern;
  size?: number;
  className?: string;
}

function getContrastText(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#FFFFFF';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.62 ? '#0F172A' : '#FFFFFF';
}

export function ClubCrest({ colors, shortCode, pattern = 'solid', size = 40, className = '' }: ClubCrestProps) {
  const [c1, c2] = colors;
  const clipId = `crest_${shortCode}_${c1.replace('#', '')}_${c2.replace('#', '')}_${pattern}`;
  const label = shortCode.slice(0, 3);
  const textColor = pattern === 'solid' ? getContrastText(c1) : '#FFFFFF';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 72"
      className={`shrink-0 select-none ${className}`}
      aria-label={shortCode}
    >
      <defs>
        <clipPath id={clipId}>
          <path d="M32 3 L58 12 V34 C58 51 46 62 32 69 C18 62 6 51 6 34 V12 Z" />
        </clipPath>
      </defs>

      {/* Outer shield border */}
      <path
        d="M32 2 L60 11 V34 C60 52 47 64 32 71 C17 64 4 52 4 34 V11 Z"
        fill="#0F172A"
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="2.2"
      />

      {/* Pattern inside shield */}
      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y="0" width="64" height="72" fill={c1} />

        {pattern === 'stripes' && (
          <>
            <rect x="14" y="0" width="9" height="72" fill={c2} />
            <rect x="31" y="0" width="9" height="72" fill={c2} />
            <rect x="48" y="0" width="9" height="72" fill={c2} />
          </>
        )}

        {pattern === 'halves' && <rect x="32" y="0" width="32" height="72" fill={c2} />}

        {pattern === 'sash' && (
          <polygon points="0,56 54,0 64,12 10,72" fill={c2} opacity="0.92" />
        )}

        {pattern === 'chevron' && (
          <polygon points="4,28 32,48 60,28 60,42 32,62 4,42" fill={c2} />
        )}

        {pattern === 'hoops' && (
          <>
            <rect x="0" y="18" width="64" height="10" fill={c2} />
            <rect x="0" y="38" width="64" height="10" fill={c2} />
          </>
        )}

        {/* Subtle glossy sheen */}
        <polygon points="0,0 40,0 16,72 0,72" fill="rgba(255,255,255,0.08)" />
      </g>

      {/* Center band for legibility on patterned crests */}
      {pattern !== 'solid' && (
        <rect
          x="10"
          y="25"
          width="44"
          height="19"
          rx="3"
          fill="rgba(11,15,20,0.82)"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="1"
        />
      )}

      <text
        x="32"
        y="38.5"
        textAnchor="middle"
        fill={textColor}
        fontSize={label.length >= 3 ? '12.5' : '15'}
        fontWeight="800"
        fontFamily="JetBrains Mono, monospace"
        letterSpacing="0.5"
      >
        {label}
      </text>
    </svg>
  );
}
