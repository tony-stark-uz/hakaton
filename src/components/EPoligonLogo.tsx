import React, { useId } from 'react';

interface EPoligonLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  /** Jonli logotip: orbita-skaner aylanadi, shisha yaltirashi o'tadi, AI nuqtasi pulslanadi. */
  animated?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<EPoligonLogoProps['size']>, string> = {
  xs: 'w-7 h-7',
  sm: 'w-10 h-10',
  md: 'w-12 h-12',
  lg: 'w-16 h-16',
  xl: 'w-24 h-24 sm:w-28 sm:h-28',
};

/**
 * E-Poligon "skaner-linza" logotipi (Virtual Investigator dizayn tizimi).
 * Harakat: 1) orbita E harfi atrofida sekin aylanadi — 360° tergov ko'rigi;
 * 2) har bir necha soniyada shisha bo'ylab yaltirash o'tadi;
 * 3) AI nuqtasi yurak urishidek pulslanadi; 4) plitka atrofida yumshoq siyan nur.
 * `prefers-reduced-motion` yoqilgan bo'lsa, hammasi to'xtaydi (index.css).
 */
export const EPoligonLogo: React.FC<EPoligonLogoProps> = ({ size = 'sm', className = '', animated = true }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const id = (name: string) => `ep-${name}-${uid}`;

  return (
    <span
      role="img"
      aria-label="E-Poligon logotipi"
      className={`ep-logo inline-flex shrink-0 ${animated ? 'ep-logo--live' : ''} ${SIZE_CLASSES[size]} ${className}`}
    >
      <svg viewBox="0 0 200 200" className="w-full h-full overflow-visible" aria-hidden="true">
        <defs>
          <linearGradient id={id('bg')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#2563EB" />
            <stop offset=".55" stopColor="#1E3A8A" />
            <stop offset="1" stopColor="#090E18" />
          </linearGradient>
          <linearGradient id={id('orb')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#7DE3FF" />
            <stop offset=".55" stopColor="#00C2FF" />
            <stop offset="1" stopColor="#7C3AED" />
          </linearGradient>
          <linearGradient id={id('hdl')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#00C2FF" />
            <stop offset="1" stopColor="#7C3AED" />
          </linearGradient>
          <radialGradient id={id('hl')} cx=".3" cy=".2" r=".7">
            <stop offset="0" stopColor="#fff" stopOpacity=".2" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={id('sheen')} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset=".5" stopColor="#fff" stopOpacity=".38" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <clipPath id={id('tile')}>
            <rect x="8" y="8" width="184" height="184" rx="46" />
          </clipPath>
        </defs>

        <rect x="8" y="8" width="184" height="184" rx="46" fill={`url(#${id('bg')})`} />
        <rect x="8" y="8" width="184" height="184" rx="46" fill={`url(#${id('hl')})`} />

        {/* shisha yaltirashi */}
        <g clipPath={`url(#${id('tile')})`}>
          <g transform="rotate(20 100 100)">
            <rect className="ep-sheen" x="-120" y="-60" width="70" height="320" fill={`url(#${id('sheen')})`} />
          </g>
        </g>

        <rect x="9.5" y="9.5" width="181" height="181" rx="44.5" fill="none" stroke="#00C2FF" strokeOpacity=".45" strokeWidth="3" />

        {/* orbita-skaner */}
        <g className="ep-orbit">
          <path d="M148 94 A52 52 0 1 1 131 55" fill="none" stroke={`url(#${id('orb')})`} strokeWidth="10" strokeLinecap="round" />
          <path d="M120 40 L144 56 L118 66 Z" fill="#00C2FF" stroke="#00C2FF" strokeWidth="3" strokeLinejoin="round" />
        </g>

        <path d="M134 134 L162 162" stroke={`url(#${id('hdl')})`} strokeWidth="17" strokeLinecap="round" />
        <path d="M80 72 H116 M80 96 H108 M80 120 H116 M80 72 V120" stroke="#FFFFFF" strokeWidth="10.5" strokeLinecap="round" strokeLinejoin="round" />

        {/* AI nuqtasi */}
        <circle className="ep-spark-halo" cx="124" cy="96" r="6.5" fill="#00C2FF" />
        <circle cx="124" cy="96" r="6.5" fill="#00C2FF" />
      </svg>
    </span>
  );
};
