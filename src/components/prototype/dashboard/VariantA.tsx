// PROTOTYPE — Variant A: «Kino-ekran» qo'mondonlik markazi.
// G'oya: hakamlar 5 soniyada tushunsin — bitta katta da'vo, jonli raqamlar, 102→Sud yo'li, modullar bento-to'ri.
import React from 'react';
import { ArrowRight, Box, BrainCircuit, Gavel, Network, FileSignature, Presentation, Radio } from 'lucide-react';
import { STEP_DEFINITIONS, resolveActiveCaseMeta } from '../../../data/caseData';
import { VISUAL_ASSETS } from '../../../assets/visuals';
import { EPoligonLogo } from '../../EPoligonLogo';
import { DashboardVariantProps, countDone, primaryLabel, stepDone } from './shared';

export const VARIANT_A_NAME = 'Kino-ekran';

export const VariantA: React.FC<DashboardVariantProps> = ({ state, onStartInvestigation, onNavigate }) => {
  const activeCase = resolveActiveCaseMeta(state.activeCaseId, state.customCases);
  const done = countDone(state);

  const stats = [
    { value: '6', label: 'bosqich: 102 dan sudgacha' },
    { value: '16', label: 'JPK tergov harakati' },
    { value: '3D', label: 'hodisa joyi, WASD bilan' },
    { value: 'AI', label: 'so‘roq va virtual sud' },
  ];

  const modules = [
    { id: 'crime_scene_3d' as const, title: '3D hodisa joyi', text: 'Xonani aylanib, 5 ta dalilni UV-fonar bilan toping.', icon: Box, img: VISUAL_ASSETS.crimeSceneLab, span: 'md:col-span-2 md:row-span-2' },
    { id: 'investigation' as const, title: 'AI-so‘roq', text: 'Gumonlanuvchi javob beradi, stress-poligraf kuzatadi.', icon: BrainCircuit, img: VISUAL_ASSETS.aiPolygraph, span: '' },
    { id: 'investigation' as const, title: 'Kiber-iz xaritasi', text: 'IP, bot va karta zanjirini ochib bering.', icon: Network, img: VISUAL_ASSETS.cyberTrace, span: '' },
    { id: 'practice' as const, title: 'Virtual amaliyot', text: 'Prokuror → tergovchi: hujjatlarni o‘zingiz yozasiz.', icon: FileSignature, img: VISUAL_ASSETS.prosecutorDesk, span: '' },
    { id: 'investigation' as const, title: 'Virtual sud', text: 'Himoya e’tirozi, hukm va «xatolar xaritasi».', icon: Gavel, img: VISUAL_ASSETS.courtroomGavel, span: '' },
  ];

  return (
    <div className="space-y-6 -mt-2">
      {/* HERO */}
      <section className="relative overflow-hidden rounded-[28px] bg-[#050A14] text-white min-h-[460px] flex items-end">
        <img src={VISUAL_ASSETS.forensicCommand} alt="" className="absolute inset-0 w-full h-full object-cover opacity-40 scale-105" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(16,185,129,0.25),transparent_55%),linear-gradient(to_top,#050A14_15%,rgba(5,10,20,0.55)_60%,rgba(5,10,20,0.2))]" />
        <div className="absolute inset-0 opacity-[0.07] bg-[linear-gradient(rgba(255,255,255,1)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,1)_1px,transparent_1px)] bg-[size:48px_48px]" />

        <div className="relative z-10 w-full p-7 sm:p-10 lg:p-12 space-y-8">
          <div className="flex items-center gap-3 text-xs">
            <EPoligonLogo size="xs" className="rounded-lg" />
            <span className="font-medium text-slate-300">E-Poligon · Huquqni muhofaza qilish akademiyasi</span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-500/15 border border-red-400/30 text-red-200 font-mono">
              <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse" /> {activeCase.caseNumber}
            </span>
          </div>

          <div className="max-w-3xl space-y-4">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.02]">
              Haqiqiy ishni xavfsiz <span className="bg-gradient-to-r from-emerald-300 to-teal-200 bg-clip-text text-transparent">poligonda</span> yuriting.
            </h1>
            <p className="text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
              Bo‘lajak tergovchi bitta jinoyat ishini 102 xabaridan sud hukmigacha o‘zi olib boradi. Har bir xato JPK moddasi bilan darhol ko‘rsatiladi.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button onClick={() => onStartInvestigation(state.currentStep)} className="group inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-emerald-400 text-[#04130D] font-bold text-sm hover:bg-emerald-300 transition-all shadow-[0_0_40px_-8px_rgba(52,211,153,0.7)] cursor-pointer">
              {primaryLabel(state)} <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
            <button onClick={() => onNavigate('presentation')} className="inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-white/5 border border-white/15 text-white font-semibold text-sm hover:bg-white/10 backdrop-blur cursor-pointer">
              <Presentation className="w-4 h-4" /> 1 daqiqalik taqdimot
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-px rounded-2xl overflow-hidden border border-white/10 bg-white/10">
            {stats.map((s) => (
              <div key={s.label} className="bg-[#050A14]/80 backdrop-blur px-5 py-4">
                <div className="text-3xl font-extrabold font-mono tabular-nums text-white">{s.value}</div>
                <div className="text-xs text-slate-400 mt-1">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* JOURNEY */}
      <section className="rounded-[24px] bg-[#0B1221] text-white p-6 sm:p-8">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <div className="text-xs font-mono text-emerald-300 flex items-center gap-2"><Radio className="w-3.5 h-3.5" /> ISH YO‘LI</div>
            <h2 className="text-2xl font-bold mt-1">102 xabaridan sud hukmigacha</h2>
          </div>
          <div className="text-sm font-mono text-slate-400 tabular-nums">{done} / 6 bajarildi</div>
        </div>
        <ol className="relative grid grid-cols-2 md:grid-cols-6 gap-4">
          <div className="hidden md:block absolute top-5 left-[8%] right-[8%] h-px bg-gradient-to-r from-emerald-400/60 via-slate-600 to-slate-700" />
          {STEP_DEFINITIONS.map((s) => {
            const isDone = stepDone(state, s.id);
            const isCur = s.id === state.currentStep;
            return (
              <li key={s.id}>
                <button onClick={() => onStartInvestigation(s.id)} className="relative w-full text-left md:text-center group cursor-pointer">
                  <span className={`relative z-10 mx-0 md:mx-auto w-10 h-10 rounded-full flex items-center justify-center font-mono font-bold text-sm transition-all ${isDone ? 'bg-emerald-400 text-[#04130D]' : isCur ? 'bg-white text-[#0B1221] ring-4 ring-emerald-400/40' : 'bg-slate-800 text-slate-300 border border-slate-600 group-hover:border-emerald-400'}`}>{s.id}</span>
                  <div className="mt-3 text-sm font-semibold">{s.shortLabel}</div>
                  <div className="text-[11px] text-slate-400 leading-snug mt-0.5 line-clamp-2">{s.fullTitle}</div>
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      {/* BENTO MODULES */}
      <section className="grid grid-cols-1 md:grid-cols-4 md:auto-rows-[190px] gap-4">
        {modules.map((m) => (
          <button key={m.title} onClick={() => onNavigate(m.id)} className={`group relative overflow-hidden rounded-[22px] text-left text-white bg-[#0B1221] min-h-[190px] cursor-pointer ${m.span}`}>
            <img src={m.img} alt="" className="absolute inset-0 w-full h-full object-cover opacity-60 group-hover:opacity-80 group-hover:scale-105 transition-all duration-500" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#050A14] via-[#050A14]/60 to-transparent" />
            <div className="relative z-10 h-full p-5 flex flex-col justify-end">
              <m.icon className="w-5 h-5 text-emerald-300 mb-2" />
              <div className="font-bold text-lg leading-tight">{m.title}</div>
              <div className="text-xs text-slate-300 mt-1 max-w-xs">{m.text}</div>
            </div>
            <ArrowRight className="absolute top-5 right-5 w-5 h-5 text-white/50 group-hover:text-emerald-300 group-hover:translate-x-1 transition-all" />
          </button>
        ))}
      </section>
    </div>
  );
};
