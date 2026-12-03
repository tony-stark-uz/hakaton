// PROTOTYPE — Variant D: A + C birlashmasi.
// Tuzilish: A'dagi kino-hero va raqamlar → C'dagi missiya paneli + 6 bosqich kartalari → A'dagi modullar bento-to'ri.
// Ranglar yagona: to'q ko'k (#050A14/#0B1221) + zumrad (emerald/teal).
// JPK havolalari caseData.ts dagi jpkRef/jpkNote dan olingan — yakuniy versiyada huquqshunos tekshirsin.
import React from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Box,
  BrainCircuit,
  FileSignature,
  Gavel,
  Network,
  Presentation,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { STEP_DEFINITIONS, resolveActiveCaseMeta } from '../../../data/caseData';
import { VISUAL_ASSETS } from '../../../assets/visuals';
import { EPoligonLogo } from '../../EPoligonLogo';
import { DashboardVariantProps, countDone, primaryLabel, stepDone } from './shared';

export const VARIANT_D_NAME = 'A + C';

const STEP_STORY: Record<number, { skill: string; law: string; img: string }> = {
  1: { skill: 'Xabarni to‘g‘ri ro‘yxatga olish va dastlabki qaror', law: 'JPK 322, 329', img: VISUAL_ASSETS.dispatch102 },
  2: { skill: 'Raqamli dalilni xesh bilan qayd etish va doskaga yig‘ish', law: 'JPK 81, 204²', img: VISUAL_ASSETS.cyberTrace },
  3: { skill: 'Idoralarga so‘rov yuborish va ish qo‘zg‘atish', law: 'JPK 329, 333', img: VISUAL_ASSETS.forensicCommand },
  4: { skill: 'Qonuniy so‘roq: bosim yo‘q, savol aniq', law: 'JPK 95¹', img: VISUAL_ASSETS.aiPolygraph },
  5: { skill: 'Ayblov xulosasini prokurorga topshirish', law: 'JPK 384', img: VISUAL_ASSETS.prosecutorDesk },
  6: { skill: 'Dalillarni sudda himoya qilish', law: 'JPK 95¹', img: VISUAL_ASSETS.courtroomGavel },
};

export const VariantD: React.FC<DashboardVariantProps> = ({ state, metrics, onStartInvestigation, onNavigate }) => {
  const c = resolveActiveCaseMeta(state.activeCaseId, state.customCases);
  const done = countDone(state);
  const pct = Math.round((done / 6) * 100);
  const R = 52;
  const CIRC = 2 * Math.PI * R;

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
    <div className="space-y-8 -mt-2">
      {/* 1. HERO (A) */}
      <section className="relative overflow-hidden rounded-[28px] bg-[#050A14] text-white min-h-[440px] flex items-end">
        <img src={VISUAL_ASSETS.forensicCommand} alt="" className="absolute inset-0 w-full h-full object-cover opacity-40 scale-105" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(16,185,129,0.25),transparent_55%),linear-gradient(to_top,#050A14_15%,rgba(5,10,20,0.55)_60%,rgba(5,10,20,0.2))]" />
        <div className="absolute inset-0 opacity-[0.07] bg-[linear-gradient(rgba(255,255,255,1)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,1)_1px,transparent_1px)] bg-[size:48px_48px]" />

        <div className="relative z-10 w-full p-7 sm:p-10 lg:p-12 space-y-8">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <EPoligonLogo size="xs" className="rounded-lg" />
            <span className="font-medium text-slate-300">E-Poligon · Huquqni muhofaza qilish akademiyasi</span>
          </div>

          <div className="max-w-3xl space-y-4">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.02]">
              Haqiqiy ishni xavfsiz{' '}
              <span className="bg-gradient-to-r from-emerald-300 to-teal-200 bg-clip-text text-transparent">poligonda</span> yuriting.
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

      {/* 2. MISSIYA + BOSQICHLAR (C) */}
      <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-6 items-start">
        <aside className="lg:sticky lg:top-24 rounded-[28px] bg-gradient-to-br from-[#0B1221] via-[#0F1F33] to-[#064E3B] text-white p-7 space-y-6 shadow-[0_30px_60px_-25px_rgba(6,78,59,0.55)]">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white/10 border border-white/15">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" /> Bugungi missiya
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-mono text-red-200">
              <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse" /> 102 xabari · {c.caseNumber}
            </div>
            <h2 className="text-xl font-extrabold leading-snug mt-1.5">{c.title}</h2>
            <div className="text-xs text-slate-400 mt-1">{c.district}</div>
          </div>

          <div className="flex items-center gap-5">
            <svg width="120" height="120" viewBox="0 0 128 128" className="shrink-0 -rotate-90" aria-hidden="true">
              <circle cx="64" cy="64" r={R} stroke="rgba(255,255,255,0.12)" strokeWidth="12" fill="none" />
              <circle cx="64" cy="64" r={R} stroke="#34D399" strokeWidth="12" fill="none" strokeLinecap="round" strokeDasharray={CIRC} strokeDashoffset={CIRC - (CIRC * Math.max(pct, 3)) / 100} className="transition-all duration-700" />
            </svg>
            <div>
              <div className="text-4xl font-extrabold font-mono tabular-nums">{done}<span className="text-white/40 text-2xl">/6</span></div>
              <div className="text-xs text-slate-400">bosqich yakunlandi</div>
            </div>
          </div>

          <button onClick={() => onStartInvestigation(state.currentStep)} className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-white text-[#0B1221] font-bold text-sm hover:bg-emerald-50 transition-colors cursor-pointer">
            {primaryLabel(state)} <ArrowRight className="w-4 h-4" />
          </button>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-white/[0.07] p-3"><div className="text-slate-400">Qonuniylik</div><div className="text-lg font-bold font-mono">{metrics.proceduralAccuracy}%</div></div>
            <div className="rounded-xl bg-white/[0.07] p-3"><div className="text-slate-400">Sudda qaytmaydi</div><div className="text-lg font-bold font-mono">{metrics.cleanCourtRate}%</div></div>
          </div>
        </aside>

        <section className="space-y-3.5">
          <div className="flex items-end justify-between gap-4 pb-1">
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] tracking-tight">Tergovchi 6 qadamda nimani o‘rganadi</h2>
              <p className="text-sm text-slate-500 mt-1">Har bir qadam — alohida ko‘nikma va unga mos JPK moddasi.</p>
            </div>
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 whitespace-nowrap"><ShieldCheck className="w-4 h-4" /> Xato narxi tizimi faol</span>
          </div>

          {STEP_DEFINITIONS.map((s) => {
            const st = STEP_STORY[s.id];
            const isDone = stepDone(state, s.id);
            const isCur = s.id === state.currentStep;
            return (
              <button key={s.id} onClick={() => onStartInvestigation(s.id)} className={`group w-full text-left grid grid-cols-[84px_1fr_auto] sm:grid-cols-[132px_1fr_auto] items-center gap-5 rounded-3xl bg-white/85 backdrop-blur border p-3 pr-6 transition-all hover:-translate-y-0.5 hover:shadow-xl cursor-pointer ${isCur ? 'border-emerald-400 ring-4 ring-emerald-100' : 'border-slate-200'}`}>
                <div className="relative h-20 sm:h-[88px] rounded-2xl overflow-hidden bg-[#0B1221]">
                  <img src={st.img} alt="" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                  <span className={`absolute top-2 left-2 w-7 h-7 rounded-lg text-xs font-mono font-bold flex items-center justify-center ${isDone ? 'bg-emerald-500 text-white' : 'bg-white text-slate-900'}`}>{isDone ? '✓' : s.id}</span>
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-[11px] font-mono">
                    <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800">{st.law}</span>
                    {isCur && <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800">hozir shu yerda</span>}
                  </div>
                  <div className="text-lg font-bold text-[#0F172A] mt-1 truncate">{s.shortLabel}</div>
                  <div className="text-sm text-slate-500 truncate">{st.skill}</div>
                </div>
                <ArrowUpRight className="w-5 h-5 text-slate-300 group-hover:text-emerald-600 transition-colors" />
              </button>
            );
          })}
        </section>
      </div>

      {/* 3. MODULLAR (A) */}
      <section className="space-y-4">
        <h2 className="text-2xl font-extrabold text-[#0F172A] tracking-tight">Poligon modullari</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 md:auto-rows-[190px] gap-4">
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
        </div>
      </section>
    </div>
  );
};
