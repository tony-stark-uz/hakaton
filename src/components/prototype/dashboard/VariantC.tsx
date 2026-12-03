// PROTOTYPE — Variant C: «Missiya paneli» (ikki ustun).
// JPK havolalari caseData.ts dagi jpkRef/jpkNote dan olingan — yakuniy versiyada huquqshunos tekshirsin.
// G'oya: chapda yopishqoq panel — progress halqa va bitta asosiy tugma; o'ngda 6 bosqich katta "hikoya" kartalari:
// har biri qaysi ko'nikmani o'rgatishini va JPK moddasini ko'rsatadi. Zamonaviy, yorug', SaaS uslubida.
import React from 'react';
import { ArrowRight, ArrowUpRight, ShieldCheck, Sparkles, Box, FileSignature } from 'lucide-react';
import { STEP_DEFINITIONS, resolveActiveCaseMeta } from '../../../data/caseData';
import { VISUAL_ASSETS } from '../../../assets/visuals';
import { DashboardVariantProps, countDone, primaryLabel, stepDone } from './shared';

export const VARIANT_C_NAME = 'Missiya paneli';

const STEP_STORY: Record<number, { skill: string; law: string; img: string }> = {
  1: { skill: 'Xabarni to‘g‘ri ro‘yxatga olish va dastlabki qaror', law: 'JPK 322, 329', img: VISUAL_ASSETS.dispatch102 },
  2: { skill: 'Raqamli dalilni xesh bilan qayd etish va doskaga yig‘ish', law: 'JPK 81, 204²', img: VISUAL_ASSETS.cyberTrace },
  3: { skill: 'Idoralarga so‘rov yuborish va ish qo‘zg‘atish', law: 'JPK 329, 333', img: VISUAL_ASSETS.forensicCommand },
  4: { skill: 'Qonuniy so‘roq: bosim yo‘q, savol aniq', law: 'JPK 95¹', img: VISUAL_ASSETS.aiPolygraph },
  5: { skill: 'Ayblov xulosasini prokurorga topshirish', law: 'JPK 384', img: VISUAL_ASSETS.prosecutorDesk },
  6: { skill: 'Dalillarni sudda himoya qilish', law: 'JPK 95¹', img: VISUAL_ASSETS.courtroomGavel },
};

export const VariantC: React.FC<DashboardVariantProps> = ({ state, metrics, onStartInvestigation, onNavigate }) => {
  const c = resolveActiveCaseMeta(state.activeCaseId, state.customCases);
  const done = countDone(state);
  const pct = Math.round((done / 6) * 100);
  const R = 52;
  const C = 2 * Math.PI * R;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-8 items-start">
      {/* CHAP: missiya */}
      <aside className="lg:sticky lg:top-24 rounded-[28px] bg-gradient-to-br from-[#1E1B4B] via-[#312E81] to-[#0F766E] text-white p-7 space-y-6 shadow-[0_30px_60px_-25px_rgba(49,46,129,0.6)]">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white/10 border border-white/15">
          <Sparkles className="w-3.5 h-3.5 text-amber-300" /> Bugungi missiya
        </div>
        <div>
          <div className="text-xs font-mono text-indigo-200">{c.caseNumber} · {c.district}</div>
          <h1 className="text-2xl font-extrabold leading-tight mt-1">{c.title}</h1>
        </div>

        <div className="flex items-center gap-5">
          <svg width="128" height="128" viewBox="0 0 128 128" className="shrink-0 -rotate-90">
            <circle cx="64" cy="64" r={R} stroke="rgba(255,255,255,0.15)" strokeWidth="12" fill="none" />
            <circle cx="64" cy="64" r={R} stroke="#5EEAD4" strokeWidth="12" fill="none" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C - (C * Math.max(pct, 3)) / 100} className="transition-all duration-700" />
          </svg>
          <div>
            <div className="text-4xl font-extrabold font-mono tabular-nums">{done}<span className="text-white/40 text-2xl">/6</span></div>
            <div className="text-xs text-indigo-200">bosqich yakunlandi</div>
          </div>
        </div>

        <button onClick={() => onStartInvestigation(state.currentStep)} className="w-full inline-flex items-center justify-center gap-2 py-4 rounded-2xl bg-white text-[#1E1B4B] font-bold text-sm hover:bg-teal-50 transition-colors cursor-pointer">
          {primaryLabel(state)} <ArrowRight className="w-4 h-4" />
        </button>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl bg-white/10 p-3"><div className="text-indigo-200">Qonuniylik</div><div className="text-lg font-bold font-mono">{metrics.proceduralAccuracy}%</div></div>
          <div className="rounded-xl bg-white/10 p-3"><div className="text-indigo-200">Sudda qaytmaydi</div><div className="text-lg font-bold font-mono">{metrics.cleanCourtRate}%</div></div>
        </div>

        <div className="flex gap-2">
          <button onClick={() => onNavigate('crime_scene_3d')} className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"><Box className="w-4 h-4" /> 3D joy</button>
          <button onClick={() => onNavigate('practice')} className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"><FileSignature className="w-4 h-4" /> Amaliyot</button>
        </div>
      </aside>

      {/* O'NG: 6 bosqich hikoyasi */}
      <section className="space-y-4">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-3xl font-extrabold text-[#0F172A] tracking-tight">Tergovchi 6 qadamda nimani o‘rganadi</h2>
            <p className="text-sm text-slate-500 mt-1">Har bir qadam — alohida ko‘nikma va unga mos JPK moddasi.</p>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700"><ShieldCheck className="w-4 h-4" /> Xato narxi tizimi faol</span>
        </div>

        {STEP_DEFINITIONS.map((s) => {
          const st = STEP_STORY[s.id];
          const isDone = stepDone(state, s.id);
          const isCur = s.id === state.currentStep;
          return (
            <button key={s.id} onClick={() => onStartInvestigation(s.id)} className={`group w-full text-left grid grid-cols-[88px_1fr_auto] sm:grid-cols-[140px_1fr_auto] items-center gap-5 rounded-3xl bg-white/80 backdrop-blur border p-3 pr-6 transition-all hover:-translate-y-0.5 hover:shadow-xl cursor-pointer ${isCur ? 'border-indigo-400 ring-4 ring-indigo-100' : 'border-slate-200'}`}>
              <div className="relative h-20 sm:h-24 rounded-2xl overflow-hidden">
                <img src={st.img} alt="" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                <span className={`absolute top-2 left-2 w-7 h-7 rounded-lg text-xs font-mono font-bold flex items-center justify-center ${isDone ? 'bg-emerald-500 text-white' : 'bg-white text-slate-900'}`}>{isDone ? '✓' : s.id}</span>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[11px] font-mono">
                  <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700">{st.law}</span>
                  {isCur && <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800">hozir shu yerda</span>}
                </div>
                <div className="text-lg font-bold text-[#0F172A] mt-1 truncate">{s.shortLabel}</div>
                <div className="text-sm text-slate-500 truncate">{st.skill}</div>
              </div>
              <ArrowUpRight className="w-5 h-5 text-slate-300 group-hover:text-indigo-600 transition-colors" />
            </button>
          );
        })}
      </section>
    </div>
  );
};
