// So'roq qilinayotgan shaxsning surati: o'qituvchi o'z suratini yuklashi mumkin (brauzerda saqlanadi),
// aks holda — loyihadagi standart portret (AI yordamida yaratilgan, o'ylab topilgan shaxslar: public/assets/persons),
// u ham yuklanmasa — chizma portret. Gapirayotganda surat atrofida «nutq» halqasi yonadi.
import React, { useRef, useState, useSyncExternalStore } from 'react';
import { Camera, Trash2 } from 'lucide-react';
import type { PersonId } from './routeStore';

/** So'roq ishtirokchilari: shaxslar va gumon qilinuvchining himoyachisi */
export type PortraitId = PersonId | 'advokat';
const DEFAULT_SRC = (pid: PortraitId) => `${import.meta.env.BASE_URL}assets/persons/${pid}.jpg`;

const KEY = (pid: PortraitId) => `epoligon-photo-${pid}`;
const listeners = new Set<() => void>();
const read = (pid: PortraitId) => {
  try {
    return localStorage.getItem(KEY(pid)) || '';
  } catch {
    return '';
  }
};

export function usePersonPhoto(pid: PortraitId) {
  const photo = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => read(pid)
  );
  const save = (dataUrl: string) => {
    try {
      if (dataUrl) localStorage.setItem(KEY(pid), dataUrl);
      else localStorage.removeItem(KEY(pid));
    } catch {
      /* joy yetmasa — saqlanmaydi */
    }
    listeners.forEach((l) => l());
  };
  return { photo, save };
}

/** Rasmni 360×450 (3:4) ga qirqib, JPEG qilib qaytaradi */
function resize(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const W = 360;
      const H = 450;
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const g = c.getContext('2d')!;
      const k = Math.max(W / img.width, H / img.height);
      const w = img.width * k;
      const h = img.height * k;
      g.drawImage(img, (W - w) / 2, (H - h) / 2.4, w, h);
      URL.revokeObjectURL(img.src);
      resolve(c.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

// ------------------------------------------------------------------ chizma portretlar

const SKIN = '#C99A7A';
const SKIN_D = '#A9785A';

function Drawn({ pid }: { pid: PortraitId }) {
  if (pid === 'gumon')
    return (
      <svg viewBox="0 0 120 150" className="w-full h-full" aria-hidden="true">
        {/* bo'y o'lchagich fon (tergov surati) */}
        <rect width="120" height="150" fill="#1B2433" />
        {Array.from({ length: 9 }, (_, i) => (
          <g key={i}>
            <line x1="0" x2="120" y1={14 + i * 15} y2={14 + i * 15} stroke="#2E3B50" strokeWidth="1" />
            <text x="4" y={12 + i * 15} fontSize="5" fill="#4B5D78" fontFamily="monospace">{190 - i * 10}</text>
          </g>
        ))}
        <path d="M18 150 C20 112 40 104 60 104 C80 104 100 112 102 150 Z" fill="#111827" />
        <path d="M30 150 C32 118 44 108 60 108 C76 108 88 118 90 150 Z" fill="#1F2937" />
        <path d="M28 76 C24 40 40 22 60 22 C80 22 96 40 92 76 L88 104 L32 104 Z" fill="#111827" />
        <rect x="50" y="86" width="20" height="18" fill={SKIN_D} />
        <ellipse cx="60" cy="68" rx="20" ry="25" fill={SKIN} />
        <path d="M41 58 C44 44 76 44 79 58 C76 52 44 52 41 58 Z" fill="#1A1410" />
        <path d="M49 64 h7 M64 64 h7" stroke="#2A1D15" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="52.5" cy="69" r="1.6" fill="#1C1C1C" />
        <circle cx="67.5" cy="69" r="1.6" fill="#1C1C1C" />
        <path d="M60 70 l-2 8 h4" stroke={SKIN_D} strokeWidth="1.2" fill="none" />
        <path d="M53 84 q7 2 14 0" stroke="#7A4B3A" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <path d="M44 80 q16 14 32 0 v6 q-16 10 -32 0z" fill="#2A1D15" opacity="0.35" />
        {/* raqam taxtachasi */}
        <rect x="34" y="122" width="52" height="20" rx="2" fill="#E5E7EB" />
        <text x="60" y="131" fontSize="6" textAnchor="middle" fill="#111" fontFamily="monospace" fontWeight="bold">IIB YUNUSOBOD</text>
        <text x="60" y="139" fontSize="6" textAnchor="middle" fill="#111" fontFamily="monospace">№ 164-0417</text>
      </svg>
    );
  if (pid === 'jabrlanuvchi')
    return (
      <svg viewBox="0 0 120 150" className="w-full h-full" aria-hidden="true">
        <defs>
          <linearGradient id="pp-bg-j" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#E0ECF7" />
            <stop offset="1" stopColor="#B9CCE0" />
          </linearGradient>
        </defs>
        <rect width="120" height="150" fill="url(#pp-bg-j)" />
        <path d="M14 150 C16 110 38 100 60 100 C82 100 104 110 106 150 Z" fill="#334155" />
        <path d="M50 100 L60 122 L70 100 Z" fill="#F1F5F9" />
        <path d="M57 104 L60 130 L63 104 Z" fill="#7F1D1D" />
        <rect x="50" y="84" width="20" height="18" fill={SKIN_D} />
        <ellipse cx="60" cy="64" rx="21" ry="26" fill={SKIN} />
        <path d="M39 58 C38 36 82 36 81 58 C78 46 42 46 39 58 Z" fill="#3B2F2A" />
        <path d="M40 54 C42 42 52 40 60 40 C70 40 78 42 80 54" stroke="#6B7280" strokeWidth="2" fill="none" opacity="0.6" />
        <path d="M48 61 q4 -3 8 0 M64 61 q4 -3 8 0" stroke="#2A1D15" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        <circle cx="52" cy="66" r="1.6" fill="#1C1C1C" />
        <circle cx="68" cy="66" r="1.6" fill="#1C1C1C" />
        <path d="M60 67 l-2 8 h4" stroke={SKIN_D} strokeWidth="1.2" fill="none" />
        <path d="M50 79 q10 6 20 0 q-10 4 -20 0z" fill="#2A1D15" />
        <path d="M53 83 q7 -2 14 0" stroke="#7A4B3A" strokeWidth="1.4" fill="none" strokeLinecap="round" />
        {/* peshonadagi yara bog'ichi */}
        <rect x="64" y="45" width="12" height="7" rx="1.5" fill="#F8FAFC" transform="rotate(-12 70 48)" />
        <path d="M66 47 l8 -2 M66 50 l8 -2" stroke="#CBD5E1" strokeWidth="0.8" transform="rotate(-12 70 48)" />
      </svg>
    );
  return (
    <svg viewBox="0 0 120 150" className="w-full h-full" aria-hidden="true">
      <defs>
        <linearGradient id="pp-bg-g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F3EBDD" />
          <stop offset="1" stopColor="#D9C7A9" />
        </linearGradient>
      </defs>
      <rect width="120" height="150" fill="url(#pp-bg-g)" />
      <path d="M14 150 C16 110 38 100 60 100 C82 100 104 110 106 150 Z" fill="#5B6B4E" />
      <path d="M48 100 L60 116 L72 100" stroke="#3F4A36" strokeWidth="3" fill="none" />
      <rect x="50" y="84" width="20" height="18" fill={SKIN_D} />
      <ellipse cx="60" cy="66" rx="21" ry="25" fill={SKIN} />
      {/* do'ppi */}
      <path d="M38 52 C40 34 80 34 82 52 Z" fill="#111827" />
      <path d="M44 46 l6 -6 M54 44 l6 -6 M64 44 l6 -6 M72 46 l4 -4" stroke="#F8FAFC" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M40 60 q-2 6 2 10 M80 60 q2 6 -2 10" stroke="#9CA3AF" strokeWidth="3" fill="none" />
      <path d="M48 62 h8 M64 62 h8" stroke="#6B7280" strokeWidth="2" strokeLinecap="round" />
      <circle cx="52" cy="67" r="1.6" fill="#1C1C1C" />
      <circle cx="68" cy="67" r="1.6" fill="#1C1C1C" />
      <path d="M60 68 l-2 8 h4" stroke={SKIN_D} strokeWidth="1.2" fill="none" />
      <path d="M47 79 q13 10 26 0 q-2 12 -13 13 q-11 -1 -13 -13z" fill="#9CA3AF" />
      <path d="M53 81 q7 3 14 0" stroke="#7A4B3A" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      <path d="M44 56 q16 -6 32 0" stroke="#A9785A" strokeWidth="0.8" fill="none" opacity="0.6" />
    </svg>
  );
}

/**
 * Shaxs surati. size: 'lg' — dosye kartochkasi, 'sm' — sarlavha/doska.
 * editable — surat yuklash/o'chirish tugmalari (o'qituvchi uchun).
 */
export const PersonPortrait: React.FC<{
  pid: PortraitId;
  size?: 'sm' | 'md' | 'lg';
  speaking?: boolean;
  editable?: boolean;
  /** Shaxs hali aniqlanmagan — surat xiralashtiriladi */
  concealed?: boolean;
  className?: string;
}> = ({ pid, size = 'md', speaking = false, editable = false, concealed = false, className = '' }) => {
  const { photo, save } = usePersonPhoto(pid);
  const input = useRef<HTMLInputElement>(null);
  const [defaultFailed, setDefaultFailed] = useState(false);
  const src = photo || (defaultFailed ? '' : DEFAULT_SRC(pid));
  const dims = size === 'lg' ? 'w-full aspect-[4/5] rounded-2xl' : size === 'md' ? 'w-14 h-[70px] rounded-xl' : 'w-10 h-12 rounded-lg';
  return (
    <div className={`relative ${className}`}>
      <div
        className={`relative overflow-hidden ${dims} bg-slate-800 transition-shadow duration-300 ${speaking ? 'ring-2 ring-cyan-300 shadow-[0_0_24px_rgba(34,211,238,0.55)]' : 'ring-1 ring-black/10'}`}
      >
        {src ? <img src={src} alt="" className={`w-full h-full object-cover object-top ${concealed ? 'blur-[6px] grayscale brightness-75 scale-110' : ''}`} onError={() => !photo && setDefaultFailed(true)} /> : <Drawn pid={pid} />}
        {speaking && (
          <span className="absolute bottom-1.5 left-1/2 -translate-x-1/2 flex items-end gap-0.5 h-3" aria-hidden="true">
            {[0, 1, 2, 3].map((k) => (
              <span key={k} className="w-1 rounded-full bg-cyan-300 animate-eq-bar" style={{ animationDelay: `${k * 0.12}s`, height: '100%' }} />
            ))}
          </span>
        )}
        {size === 'lg' && !src && (
          <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-black/45 text-white/80 text-[9px] font-semibold tracking-wide whitespace-nowrap">chizma</span>
        )}
      </div>
      {editable && (
        <div className="absolute top-1.5 right-1.5 flex gap-1">
          <button
            type="button"
            onClick={() => input.current?.click()}
            title="Surat yuklash (faqat shu brauzerda saqlanadi)"
            aria-label="Surat yuklash"
            className="w-7 h-7 rounded-full bg-black/55 hover:bg-black/75 text-white flex items-center justify-center cursor-pointer backdrop-blur"
          >
            <Camera className="w-3.5 h-3.5" />
          </button>
          {photo && (
            <button
              type="button"
              onClick={() => save('')}
              title="Suratni olib tashlash"
              aria-label="Suratni olib tashlash"
              className="w-7 h-7 rounded-full bg-black/55 hover:bg-black/75 text-white flex items-center justify-center cursor-pointer backdrop-blur"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
          <input
            ref={input}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) save(await resize(f).catch(() => ''));
            }}
          />
        </div>
      )}
    </div>
  );
};
