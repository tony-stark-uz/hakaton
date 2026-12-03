// Voqea joyi suratlari ustiga chiziladigan dalil-predmetlar (SVG).
// Suratda mos predmet bo'lmasa, dalil shu yerda "sahnalashtiriladi".
import React from 'react';
import type { PropKind, SceneProp as ScenePropData } from './stage2Data';

const VIEW: Record<PropKind, { vb: string; ratio: number }> = {
  knife: { vb: '0 0 120 26', ratio: 26 / 120 },
  phone: { vb: '0 0 52 100', ratio: 100 / 52 },
  jewelryBox: { vb: '0 0 100 80', ratio: 80 / 100 },
  drawer: { vb: '0 0 140 70', ratio: 70 / 140 },
  mug: { vb: '0 0 60 60', ratio: 1 },
  bloodPool: { vb: '0 0 120 70', ratio: 70 / 120 },
  smear: { vb: '0 0 40 40', ratio: 1 },
  rag: { vb: '0 0 120 70', ratio: 70 / 120 },
  glove: { vb: '0 0 80 100', ratio: 100 / 80 },
  pryMarks: { vb: '0 0 40 60', ratio: 60 / 40 },
  safe: { vb: '0 0 100 100', ratio: 1 },
};

function Shape({ kind, id }: { kind: PropKind; id: string }) {
  const g = (n: string) => `${id}-${n}`;
  switch (kind) {
    case 'knife':
      return (
        <>
          <defs>
            <linearGradient id={g('blade')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#F1F5F9" />
              <stop offset="0.5" stopColor="#A8B3C2" />
              <stop offset="1" stopColor="#5B6573" />
            </linearGradient>
          </defs>
          <rect x="2" y="7" width="40" height="13" rx="5" fill="#1C1917" />
          <circle cx="12" cy="13.5" r="1.6" fill="#A8A29E" />
          <circle cx="30" cy="13.5" r="1.6" fill="#A8A29E" />
          <rect x="41" y="6" width="5" height="15" rx="1.5" fill="#78716C" />
          <path d="M46 8 L112 11 Q118 12.5 113 15 L46 20 Z" fill={`url(#${g('blade')})`} />
          <path d="M70 12 Q84 10.5 96 14.5 Q86 18.5 72 17 Z" fill="#7F1D1D" opacity="0.85" />
          <path d="M58 15 q6 -2 9 1" stroke="#991B1B" strokeWidth="2" fill="none" opacity="0.7" />
        </>
      );
    case 'phone':
      return (
        <>
          <rect x="2" y="2" width="48" height="96" rx="9" fill="#0B0F14" stroke="#334155" strokeWidth="1.5" />
          <rect x="6" y="9" width="40" height="80" rx="4" fill="#111827" />
          <path d="M8 12 L30 12 L10 60 Z" fill="#FFFFFF" opacity="0.08" />
          <path d="M14 30 L40 70" stroke="#94A3B8" strokeWidth="0.8" opacity="0.5" />
          <path d="M40 30 L22 52" stroke="#94A3B8" strokeWidth="0.6" opacity="0.4" />
          <rect x="20" y="4.5" width="12" height="2" rx="1" fill="#1F2937" />
        </>
      );
    case 'jewelryBox':
      return (
        <>
          <path d="M10 6 L90 6 L94 36 L6 36 Z" fill="#7C2D12" />
          <path d="M16 11 L84 11 L87 33 L13 33 Z" fill="#9F1239" opacity="0.9" />
          <path d="M6 36 L94 36 L94 72 Q50 78 6 72 Z" fill="#5C1F0E" />
          <path d="M10 38 L90 38 L88 50 L12 50 Z" fill="#881337" />
          <path d="M20 44 q8 -4 16 0 M50 43 q8 -4 16 0" stroke="#4C0519" strokeWidth="2" fill="none" />
          <rect x="46" y="54" width="8" height="6" rx="1.5" fill="#D4A017" />
          <path d="M6 36 L94 36" stroke="#D4A017" strokeWidth="1.5" />
        </>
      );
    case 'drawer':
      return (
        <>
          <path d="M14 4 L126 4 L136 22 L4 22 Z" fill="#B08454" />
          <path d="M22 8 L118 8 L124 19 L16 19 Z" fill="#5B3A1E" />
          <path d="M30 11 l20 -2 l6 6 l-22 2 Z" fill="#E7E5E4" opacity="0.85" />
          <path d="M70 12 l18 1 l-2 5 l-18 -1 Z" fill="#60A5FA" opacity="0.7" />
          <rect x="4" y="22" width="132" height="44" rx="3" fill="#8B5E34" />
          <rect x="10" y="28" width="120" height="32" rx="2" fill="none" stroke="#6B4423" strokeWidth="2" />
          <rect x="58" y="40" width="24" height="7" rx="3.5" fill="#D6D3D1" />
        </>
      );
    case 'mug':
      return (
        <>
          <path d="M40 22 q14 0 14 12 q0 12 -14 12" stroke="#E2E8F0" strokeWidth="6" fill="none" />
          <path d="M8 14 L42 14 L39 54 Q25 58 11 54 Z" fill="#F8FAFC" />
          <path d="M8 14 L16 14 L18 54 L11 54 Z" fill="#CBD5E1" opacity="0.7" />
          <ellipse cx="25" cy="14" rx="17" ry="5" fill="#E2E8F0" />
          <ellipse cx="25" cy="15" rx="14" ry="3.5" fill="#78350F" />
          <rect x="20" y="28" width="12" height="10" rx="2" fill="#2563EB" opacity="0.8" />
        </>
      );
    case 'bloodPool':
      return (
        <>
          <defs>
            <radialGradient id={g('pool')} cx="0.45" cy="0.45" r="0.6">
              <stop offset="0" stopColor="#6B0F14" />
              <stop offset="0.65" stopColor="#991B1B" />
              <stop offset="1" stopColor="#B91C1C" />
            </radialGradient>
          </defs>
          <path d="M20 30 Q24 10 52 12 Q72 4 92 16 Q114 22 108 40 Q104 58 76 56 Q58 66 38 58 Q12 54 20 30 Z" fill={`url(#${g('pool')})`} />
          <circle cx="112" cy="54" r="4" fill="#7F1D1D" />
          <circle cx="10" cy="20" r="3" fill="#7F1D1D" />
          <circle cx="100" cy="64" r="2.5" fill="#7F1D1D" />
          <path d="M38 24 q12 -7 26 -2" stroke="#FECACA" strokeWidth="2.5" fill="none" opacity="0.55" />
          <path d="M70 40 q10 -3 18 2" stroke="#FECACA" strokeWidth="1.5" fill="none" opacity="0.4" />
        </>
      );
    case 'smear':
      return (
        <>
          <path d="M8 10 q14 2 24 -2 q-2 8 -20 10 Z" fill="#7F1D1D" opacity="0.9" />
          <path d="M10 22 q10 0 18 -4 q-1 6 -16 9 Z" fill="#991B1B" opacity="0.8" />
          <circle cx="20" cy="32" r="2.5" fill="#7F1D1D" />
        </>
      );
    case 'rag':
      return (
        <>
          <path d="M8 34 Q14 16 38 18 Q56 6 80 14 Q104 12 112 30 Q118 46 100 54 Q82 66 56 60 Q30 66 14 54 Q2 46 8 34 Z" fill="#D6D3D1" />
          <path d="M20 30 Q40 22 60 30 M66 24 Q84 20 100 30 M26 48 Q50 40 82 48" stroke="#A8A29E" strokeWidth="2.5" fill="none" opacity="0.8" />
          <path d="M44 28 Q60 20 76 30 Q82 44 62 46 Q44 46 44 28 Z" fill="#7F1D1D" opacity="0.9" />
          <path d="M84 38 q10 -2 14 6 q-6 8 -16 2 Z" fill="#991B1B" opacity="0.75" />
          <circle cx="28" cy="42" r="3.5" fill="#7F1D1D" opacity="0.7" />
        </>
      );
    case 'glove':
      return (
        <>
          <path d="M20 96 L18 58 Q10 44 8 30 Q8 24 14 26 L22 46 L22 14 Q22 8 28 8 Q33 8 33 14 L34 40 L36 8 Q36 2 42 2 Q48 2 47 8 L46 40 L50 12 Q51 6 56 7 Q61 8 60 14 L57 44 L62 22 Q64 17 68 18 Q72 20 70 26 L64 62 Q62 76 56 84 L56 96 Z" fill="#18181B" />
          <path d="M28 14 L29 40 M42 8 L41 40 M55 14 L53 44" stroke="#3F3F46" strokeWidth="2" fill="none" />
          <rect x="18" y="84" width="40" height="12" rx="3" fill="#27272A" />
          <path d="M30 60 q10 -4 18 2 q-2 8 -12 8 q-8 -2 -6 -10 Z" fill="#7F1D1D" opacity="0.9" />
        </>
      );
    case 'pryMarks':
      return (
        <>
          <path d="M8 6 L14 6 L12 22 L6 22 Z" fill="#E7E5E4" opacity="0.9" />
          <path d="M9 9 L13 9 M8 14 L12 14 M8 19 L12 19" stroke="#57534E" strokeWidth="1.6" />
          <path d="M22 30 L34 28 L34 36 L22 38 Z" fill="#A8A29E" />
          <path d="M26 31 L30 30 M25 35 L31 34" stroke="#44403C" strokeWidth="1.5" />
          <path d="M18 44 l8 -2 l-1 10 l-6 2 Z" fill="#D6D3D1" stroke="#78716C" strokeWidth="1" />
          <path d="M20 46 l4 -1 M20 50 l3 -1" stroke="#57534E" strokeWidth="1.2" />
        </>
      );
    case 'safe':
      return (
        <>
          <rect x="8" y="12" width="74" height="80" rx="4" fill="#3F4652" />
          <rect x="14" y="18" width="62" height="68" rx="2" fill="#1F242C" />
          <rect x="14" y="50" width="62" height="3" fill="#4B5563" />
          <path d="M14 18 L76 18 L76 22 L14 22 Z" fill="#0F1318" opacity="0.7" />
          {/* ochiq eshikcha */}
          <path d="M82 14 L96 6 L96 98 L82 90 Z" fill="#59616E" />
          <circle cx="90" cy="50" r="4" fill="#9CA3AF" />
          <rect x="18" y="72" width="20" height="10" rx="1" fill="#78716C" opacity="0.6" />
        </>
      );
  }
}

export const SceneProp: React.FC<{ id: string; x: number; y: number; prop: ScenePropData }> = ({ id, x, y, prop }) => {
  const v = VIEW[prop.kind];
  const flat = prop.flat ? ' scaleY(0.55)' : '';
  return (
    <svg
      aria-hidden="true"
      viewBox={v.vb}
      className="absolute"
      style={{
        left: `${x}%`,
        top: `${y}%`,
        width: `${prop.w}%`,
        height: 'auto',
        aspectRatio: `${1 / v.ratio}`,
        transform: `translate(-50%, -50%)${flat} rotate(${prop.rot ?? 0}deg)`,
        filter: prop.kind === 'bloodPool' || prop.kind === 'smear' ? 'drop-shadow(0 0 1px rgba(0,0,0,0.6))' : 'drop-shadow(0 3px 3px rgba(0,0,0,0.45))',
        opacity: prop.opacity ?? 0.95,
      }}
    >
      <Shape kind={prop.kind} id={`sp-${id}`} />
    </svg>
  );
};
