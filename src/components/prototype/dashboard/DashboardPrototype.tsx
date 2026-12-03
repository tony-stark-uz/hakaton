// PROTOTYPE — bosh sahifa: 3 ta variant + joriy versiya, ?variant= orqali almashtiriladi.
// Reja: "Bosh sahifaning 3 ta tubdan farqli varianti, ?variant=A|B|C, mavjud 'dashboard' ko'rinishida".
// Tanlov qilingach: g'olib DashboardView'ga to'g'ri yoziladi, bu papka va App.tsx dagi ulanish o'chiriladi.
import React, { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { DashboardView } from '../../DashboardView';
import { DashboardVariantProps } from './shared';
import { VariantA, VARIANT_A_NAME } from './VariantA';
import { VariantB, VARIANT_B_NAME } from './VariantB';
import { VariantC, VARIANT_C_NAME } from './VariantC';
import { VariantD, VARIANT_D_NAME } from './VariantD';

const VARIANTS = [
  { key: '0', name: 'Joriy versiya', C: DashboardView },
  { key: 'A', name: VARIANT_A_NAME, C: VariantA },
  { key: 'B', name: VARIANT_B_NAME, C: VariantB },
  { key: 'C', name: VARIANT_C_NAME, C: VariantC },
  { key: 'D', name: VARIANT_D_NAME, C: VariantD },
] as const;

function readVariant(): string {
  try {
    const v = new URLSearchParams(window.location.search).get('variant');
    return VARIANTS.some((x) => x.key === v) ? (v as string) : 'D';
  } catch {
    return 'D';
  }
}

export const DashboardPrototype: React.FC<DashboardVariantProps> = (props) => {
  const [key, setKey] = useState(readVariant);
  const idx = VARIANTS.findIndex((v) => v.key === key);
  const current = VARIANTS[idx];

  const go = useCallback(
    (dir: 1 | -1) => {
      const next = VARIANTS[(idx + dir + VARIANTS.length) % VARIANTS.length].key;
      const url = new URL(window.location.href);
      url.searchParams.set('variant', next);
      window.history.replaceState(null, '', url);
      setKey(next);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [idx]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (e.key === 'ArrowLeft') go(-1);
      if (e.key === 'ArrowRight') go(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  const Comp = current.C;
  return (
    <>
      <Comp {...props} />
      {import.meta.env.DEV && (
        <div className="no-print fixed bottom-5 left-1/2 -translate-x-1/2 z-[100] flex items-center gap-1 rounded-full bg-[#FF2E88] text-white shadow-2xl px-1.5 py-1.5 text-sm font-semibold">
          <button onClick={() => go(-1)} className="w-9 h-9 rounded-full hover:bg-white/20 flex items-center justify-center cursor-pointer" aria-label="Oldingi variant"><ChevronLeft className="w-5 h-5" /></button>
          <span className="px-3 whitespace-nowrap">PROTOTIP · {current.key} — {current.name}</span>
          <button onClick={() => go(1)} className="w-9 h-9 rounded-full hover:bg-white/20 flex items-center justify-center cursor-pointer" aria-label="Keyingi variant"><ChevronRight className="w-5 h-5" /></button>
        </div>
      )}
    </>
  );
};
