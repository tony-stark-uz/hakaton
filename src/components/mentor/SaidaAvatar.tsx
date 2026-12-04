// AI Prokuror Saida — ustoz va nazoratchi obrazi (vektor, taqdimotdagi ko'rinish asosida).
// Ko'zlari vaqti-vaqti bilan yumiladi; `prefers-reduced-motion`da animatsiya o'chadi.
import React, { useId } from 'react';

export const SaidaAvatar: React.FC<{ size?: number; className?: string; ring?: boolean }> = ({ size = 56, className = '', ring = true }) => {
  const uid = useId().replace(/:/g, '');
  const clip = `sa-clip-${uid}`;
  const bg = `sa-bg-${uid}`;
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" className={className} role="img" aria-label="AI Prokuror Saida">
      <style>{`
        .sa-eyes-${uid}{transform-origin:60px 55px;animation:sa-blink-${uid} 5.5s infinite}
        @keyframes sa-blink-${uid}{0%,94%,100%{transform:scaleY(1)}96%{transform:scaleY(.1)}}
        @media (prefers-reduced-motion: reduce){.sa-eyes-${uid}{animation:none}}
      `}</style>
      <defs>
        <radialGradient id={bg} cx="50%" cy="38%" r="70%">
          <stop offset="0%" stopColor="#1D4B44" />
          <stop offset="100%" stopColor="#0B2622" />
        </radialGradient>
        <clipPath id={clip}>
          <circle cx="60" cy="60" r="58" />
        </clipPath>
      </defs>
      <circle cx="60" cy="60" r="58" fill={`url(#${bg})`} />
      <g clipPath={`url(#${clip})`}>
        {/* soch (orqa) va turmak */}
        <ellipse cx="60" cy="47" rx="27" ry="29" fill="#4A2A1E" />
        <circle cx="60" cy="17" r="9.5" fill="#4A2A1E" />
        <ellipse cx="57" cy="14" rx="3.5" ry="2" fill="#6B3E2C" opacity=".6" />
        {/* bo'yin */}
        <rect x="53.5" y="72" width="13" height="16" rx="5" fill="#EFC09A" />
        {/* forma (yelka) */}
        <path d="M18 122 Q20 95 42 88 L60 95 L78 88 Q100 95 102 122 Z" fill="#1E3A7B" />
        {/* yoqa */}
        <path d="M45 87 L60 106 L75 87 L68 84.5 L60 95 L52 84.5 Z" fill="#F4F1EC" />
        {/* galstuk */}
        <path d="M57.2 96 L62.8 96 L64 113 L60 119 L56 113 Z" fill="#14234E" />
        {/* pogonlar */}
        <g transform="rotate(-16 33 93)">
          <rect x="22" y="89.5" width="22" height="7.5" rx="2.5" fill="#E2A93B" />
          <circle cx="28" cy="93.2" r="1.3" fill="#7A4E12" />
          <circle cx="34" cy="93.2" r="1.3" fill="#7A4E12" />
        </g>
        <g transform="rotate(16 87 93)">
          <rect x="76" y="89.5" width="22" height="7.5" rx="2.5" fill="#E2A93B" />
          <circle cx="86" cy="93.2" r="1.3" fill="#7A4E12" />
          <circle cx="92" cy="93.2" r="1.3" fill="#7A4E12" />
        </g>
        {/* ko'krak nishoni */}
        <circle cx="79" cy="105" r="5" fill="#E2A93B" />
        <path d="M79 101.8 L80 104.1 L82.4 104.2 L80.5 105.7 L81.2 108 L79 106.7 L76.8 108 L77.5 105.7 L75.6 104.2 L78 104.1 Z" fill="#8A5A14" />
        {/* quloqlar */}
        <ellipse cx="37.5" cy="56" rx="4.2" ry="5.2" fill="#EFC09A" />
        <ellipse cx="82.5" cy="56" rx="4.2" ry="5.2" fill="#EFC09A" />
        {/* yuz */}
        <ellipse cx="60" cy="54" rx="22" ry="24" fill="#F6CDA8" />
        {/* soch (old qism, yon tomonga taralgan) */}
        <path d="M37 54 Q35 27 60 26 Q86 26 83 54 Q80 40 71 35 Q60 40 46 39 Q40 45 37 54 Z" fill="#4A2A1E" />
        <path d="M60 28 Q52 31 47 38" stroke="#6B3E2C" strokeWidth="1.4" fill="none" opacity=".55" strokeLinecap="round" />
        {/* qoshlar */}
        <path d="M45.5 46.5 Q51 43.5 56 46" stroke="#3B2117" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <path d="M64 46 Q69 43.5 74.5 46.5" stroke="#3B2117" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        {/* ko'zlar */}
        <g className={`sa-eyes-${uid}`}>
          <circle cx="51" cy="54.5" r="3.4" fill="#1B1210" />
          <circle cx="69" cy="54.5" r="3.4" fill="#1B1210" />
          <circle cx="52.2" cy="53.3" r="1.1" fill="#fff" />
          <circle cx="70.2" cy="53.3" r="1.1" fill="#fff" />
        </g>
        {/* burun, yonoqlar, lab */}
        <path d="M60 58 Q58.6 62.5 60.6 63.6" stroke="#C98E6A" strokeWidth="1.5" fill="none" strokeLinecap="round" />
        <ellipse cx="45.5" cy="63" rx="4" ry="2.4" fill="#F09A8A" opacity=".45" />
        <ellipse cx="74.5" cy="63" rx="4" ry="2.4" fill="#F09A8A" opacity=".45" />
        <path d="M53.5 68.5 Q60 73.5 66.5 68.5" stroke="#B5444A" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      </g>
      {ring && <circle cx="60" cy="60" r="58" fill="none" stroke="#C9A24A" strokeOpacity=".75" strokeWidth="2.5" />}
    </svg>
  );
};

export default SaidaAvatar;
