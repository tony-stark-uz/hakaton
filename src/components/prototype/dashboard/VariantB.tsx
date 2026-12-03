// PROTOTYPE — Variant B: «Jinoyat ishi papkasi».
// G'oya: sahifa rasmiy ish jildiga o'xshaydi — muqova, muhr, bosqichlar jild yorliqlari sifatida. Yorug', tantanali, "akademik".
import React from 'react';
import { ArrowRight, Stamp, CheckCircle2, Box, FileSignature, Presentation } from 'lucide-react';
import { STEP_DEFINITIONS, resolveActiveCaseMeta } from '../../../data/caseData';
import { DashboardVariantProps, countDone, primaryLabel, stepDone } from './shared';

export const VARIANT_B_NAME = 'Ish papkasi';

export const VariantB: React.FC<DashboardVariantProps> = ({ state, metrics, onStartInvestigation, onNavigate, onActivateCase }) => {
  const c = resolveActiveCaseMeta(state.activeCaseId, state.customCases);
  const done = countDone(state);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-6">
      {/* JILD */}
      <div className="relative">
        {/* yorliqlar */}
        <div className="flex gap-1 pl-6 overflow-x-auto">
          {STEP_DEFINITIONS.map((s) => {
            const isCur = s.id === state.currentStep;
            const isDone = stepDone(state, s.id);
            return (
              <button key={s.id} onClick={() => onStartInvestigation(s.id)} className={`shrink-0 px-4 pt-2.5 pb-2 rounded-t-xl text-xs font-semibold border border-b-0 transition-colors cursor-pointer ${isCur ? 'bg-[#F7F1E3] border-[#D9CBA8] text-[#5B3A12]' : 'bg-[#E9DFC6] border-[#D9CBA8] text-[#8A6A3C] hover:bg-[#F1E7CF]'}`}>
                <span className="font-mono mr-1.5">{isDone ? '✓' : s.id}</span>{s.shortLabel}
              </button>
            );
          })}
        </div>

        <section className="relative rounded-2xl rounded-tl-none bg-[#F7F1E3] border border-[#D9CBA8] shadow-[0_30px_60px_-30px_rgba(91,58,18,0.45)] p-8 sm:p-12 overflow-hidden">
          <div className="absolute inset-0 opacity-[0.35] bg-[repeating-linear-gradient(0deg,transparent,transparent_31px,rgba(139,105,60,0.12)_32px)]" />
          <div className="absolute right-6 bottom-8 -rotate-6 border-4 border-red-700/50 text-red-700/60 rounded-xl px-4 py-1.5 font-mono font-bold tracking-[0.25em] text-base pointer-events-none">O‘QUV · MAXFIY</div>

          <div className="relative space-y-8">
            <header className="space-y-2">
              <div className="text-xs font-mono uppercase tracking-[0.25em] text-[#8A6A3C]">O‘zbekiston Respublikasi · Huquqni muhofaza qilish akademiyasi</div>
              <div className="font-mono text-sm text-[#5B3A12]">JINOYAT ISHI № {c.caseNumber}</div>
              <h1 className="font-editorial text-4xl sm:text-5xl font-bold text-[#2B1A06] leading-[1.05] max-w-2xl">{c.title}</h1>
            </header>

            <div className="grid sm:grid-cols-3 gap-6 border-y border-[#D9CBA8] py-5 text-sm">
              <div><div className="text-[11px] uppercase tracking-wider text-[#8A6A3C]">Jabrlanuvchi</div><div className="font-semibold text-[#2B1A06] mt-1">{c.victimName}</div></div>
              <div><div className="text-[11px] uppercase tracking-wider text-[#8A6A3C]">Zarar</div><div className="font-semibold font-mono text-red-800 mt-1">{c.damageAmount}</div></div>
              <div><div className="text-[11px] uppercase tracking-wider text-[#8A6A3C]">Qabul qilindi</div><div className="font-semibold text-[#2B1A06] mt-1">{c.receivedDate}, {c.receivedTime}</div></div>
            </div>

            <blockquote className="font-editorial italic text-xl text-[#3D2708] leading-relaxed border-l-4 border-[#B08A4A] pl-5 max-w-3xl">
              {c.victimStatement}
            </blockquote>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button onClick={() => onStartInvestigation(state.currentStep)} className="inline-flex items-center gap-2 px-7 py-4 rounded-xl bg-[#2B1A06] text-[#F7F1E3] font-bold text-sm hover:bg-[#4A2E0C] transition-colors cursor-pointer">
                <Stamp className="w-4 h-4" /> {primaryLabel(state)} <ArrowRight className="w-4 h-4" />
              </button>
              <span className="text-sm text-[#8A6A3C]">Ish yuritish: <b className="text-[#2B1A06] font-mono">{done}/6</b> bosqich · Sudda qaytmaydi: <b className="text-[#2B1A06] font-mono">{metrics.cleanCourtRate}%</b></span>
            </div>
          </div>
        </section>
      </div>

      {/* O'NG USTUN */}
      <aside className="space-y-4 xl:pt-10">
        <div className="rounded-2xl bg-white/70 border border-[#D9CBA8] p-5 space-y-3">
          <div className="text-xs font-semibold text-[#8A6A3C] uppercase tracking-wider">Tergovchi daftari</div>
          {STEP_DEFINITIONS.map((s) => (
            <div key={s.id} className="flex items-center gap-3 text-sm">
              {stepDone(state, s.id) ? <CheckCircle2 className="w-4 h-4 text-emerald-700" /> : <span className={`w-4 h-4 rounded-full border-2 ${s.id === state.currentStep ? 'border-[#2B1A06]' : 'border-[#D9CBA8]'}`} />}
              <span className={s.id === state.currentStep ? 'font-bold text-[#2B1A06]' : 'text-[#5B3A12]'}>{s.fullTitle}</span>
            </div>
          ))}
        </div>

        <button onClick={() => onNavigate('crime_scene_3d')} className="w-full text-left rounded-2xl bg-[#2B1A06] text-[#F7F1E3] p-5 hover:bg-[#3D2708] transition-colors cursor-pointer">
          <Box className="w-5 h-5 text-[#E2C27D]" />
          <div className="font-editorial text-xl font-bold mt-2">Hodisa joyiga borish</div>
          <div className="text-xs text-[#E9DFC6]/80 mt-1">3D xona, UV-fonar, 5 ta dalil</div>
        </button>
        <button onClick={() => onNavigate('practice')} className="w-full text-left rounded-2xl bg-white/70 border border-[#D9CBA8] p-5 hover:bg-white transition-colors cursor-pointer">
          <FileSignature className="w-5 h-5 text-[#8A6A3C]" />
          <div className="font-editorial text-xl font-bold text-[#2B1A06] mt-2">Hujjat yozish amaliyoti</div>
          <div className="text-xs text-[#8A6A3C] mt-1">16 ta tergov harakati, rekvizit tekshiruvi</div>
        </button>

        <div className="rounded-2xl bg-white/70 border border-[#D9CBA8] p-5">
          <div className="text-xs font-semibold text-[#8A6A3C] uppercase tracking-wider mb-2">Boshqa ishlar</div>
          {state.customCases.slice(0, 3).map((cc) => (
            <button key={cc.id} onClick={() => onActivateCase(cc.id, true)} className="w-full text-left py-2 border-t border-[#E9DFC6] first:border-0 text-sm text-[#2B1A06] hover:text-[#8A6A3C] cursor-pointer">
              <span className="font-mono text-xs text-[#8A6A3C] mr-2">{cc.caseNumber}</span>{cc.title}
            </button>
          ))}
        </div>

        <button onClick={() => onNavigate('presentation')} className="w-full inline-flex items-center justify-center gap-2 text-sm font-semibold text-[#5B3A12] py-2 hover:underline cursor-pointer">
          <Presentation className="w-4 h-4" /> Qisqa taqdimot
        </button>
      </aside>
    </div>
  );
};
