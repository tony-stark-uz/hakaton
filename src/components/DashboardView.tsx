import React from 'react';
import { ArrowRight, CheckCircle2, Clock3, FileWarning, Lock, MapPin, Search, ShieldCheck } from 'lucide-react';
import { ComputedMetrics, NavView, SimulationState } from '../types/simulation';
import { READY_STAGES, ROUTE_STAGES, useRouteStore } from './route/routeStore';
import { CASE_164 } from './route/stage1Data';
import { SCENE_ZONES } from './route/stage2Data';

interface DashboardViewProps {
  state: SimulationState;
  metrics: ComputedMetrics;
  onStartInvestigation: (step?: number) => void;
  onNavigate: (view: NavView) => void;
  onActivateCase: (caseId: string, navigateToInvestigation?: boolean) => void;
}

const TOTAL_EVIDENCE = SCENE_ZONES.flatMap((z) => z.evidence).filter((e) => !e.distractor).length;

/** Silliq egri chiziq (Catmull-Rom → Bezier) */
function smoothPath(pts: Array<[number, number]>) {
  if (pts.length < 2) return '';
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C ${c1[0]} ${c1[1]}, ${c2[0]} ${c2[1]}, ${p2[0]} ${p2[1]}`;
  }
  return d;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ state, onNavigate }) => {
  const { route } = useRouteStore();
  const firstName = state.studentName.split(' ')[1] ?? state.studentName;
  const penalty = route.violations.reduce((s, v) => s + v.cost, 0);
  const score = Math.max(0, 100 - penalty);
  const completed = [route.maxStage > 1, route.stage2Done && route.s2p.accepted, route.s3.done, route.s4?.done, route.s5?.done].filter(Boolean).length;
  const started = route.registered || route.priority.length > 0 || route.maxStage > 1;

  // Ball dinamikasi: har yakunlangan bosqichdan keyingi ball
  const scoreAfter = (k: number) =>
    Math.max(0, 100 - route.violations.filter((v) => v.stage <= k).reduce((s, v) => s + v.cost, 0));
  const W = 720;
  const H = 200;
  const pad = { l: 36, r: 20, t: 24, b: 30 };
  const x = (i: number) => pad.l + (i * (W - pad.l - pad.r)) / 8;
  const y = (v: number) => pad.t + ((100 - v) * (H - pad.t - pad.b)) / 100;
  const donePts: Array<[number, number]> = [[x(0), y(100)]];
  for (let k = 1; k <= completed; k++) donePts.push([x(k), y(scoreAfter(k))]);
  const last = donePts[donePts.length - 1];
  const futurePts: Array<[number, number]> = [last];
  for (let k = completed + 1; k <= 8; k++) futurePts.push([x(k), last[1]]);

  const stageStatus = (n: number) => {
    if ((n === 1 && route.maxStage > 1) || (n === 2 && route.stage2Done && route.s2p.accepted) || (n === 3 && route.s3.done) || (n === 4 && route.s4?.done) || (n === 5 && route.s5?.done)) return 'done';
    if (n === route.stage) return 'current';
    return READY_STAGES.includes(n) && n <= route.maxStage ? 'open' : 'locked';
  };

  return (
    <div className="space-y-6">
      {/* Salomlashish */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 ds-rise">
        <div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-ds-fg">Xayrli kun, {firstName}</h1>
          <p className="text-ds-muted mt-1">
            Haqiqiy ishni xavfsiz poligonda yuriting: bitta jinoyat ishi — 102 xabaridan sud hukmigacha.
          </p>
        </div>
        <span className="inline-flex items-center gap-2 text-xs font-semibold text-ds-success">
          <ShieldCheck className="w-4 h-4" /> Har bir xato JPK moddasi bilan ko‘rsatiladi
        </span>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-5">
        {/* 1. Asosiy ko'k karta */}
        <section className="xl:col-span-4 relative overflow-hidden rounded-[28px] p-6 text-white bg-[linear-gradient(160deg,#3B82F6_0%,#2563EB_45%,#1E3A8A_100%)] shadow-[0_30px_60px_-30px_rgba(37,99,235,0.9)] ds-rise">
          <div className="absolute -right-16 -top-16 w-56 h-56 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute right-6 top-6 w-24 h-24 rounded-full border border-white/20" />
          <div className="relative flex items-center justify-between text-sm">
            <span className="font-semibold">Ish maydoni</span>
            {route.regNo && <span className="font-mono text-blue-100">№ {route.regNo}</span>}
          </div>
          <div className="relative mt-6 flex items-end gap-3">
            <span className="text-7xl font-extrabold tracking-tight tabular-nums leading-none">{score}</span>
            <span className="text-blue-100 mb-2">ball</span>
          </div>
          <div className="relative mt-2 text-blue-50 font-medium">{CASE_164.article}</div>
          <div className="relative text-sm text-blue-100/90">
            {started ? `${route.stage}-bosqich: ${ROUTE_STAGES[route.stage - 1].short}` : 'Hali boshlanmagan'}
          </div>

          <div className="relative grid grid-cols-3 gap-2 mt-6 text-center">
            {[
              { icon: CheckCircle2, v: `${completed}/8`, l: 'bosqich' },
              { icon: Search, v: `${route.stage2Found}/${TOTAL_EVIDENCE}`, l: 'dalil' },
              { icon: FileWarning, v: `${route.violations.length}`, l: 'xato' },
            ].map((m) => (
              <div key={m.l} className="rounded-2xl bg-white/10 backdrop-blur py-2.5">
                <m.icon className="w-4 h-4 mx-auto text-blue-100" />
                <div className="text-sm font-bold tabular-nums mt-1">{m.v}</div>
                <div className="text-[11px] text-blue-100">{m.l}</div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('route')}
            className="ep-cta group relative mt-6 w-full inline-flex items-center justify-center gap-3 py-5 rounded-2xl bg-white text-[#1E3A8A] font-extrabold text-xl tracking-tight overflow-hidden hover:bg-blue-50 active:scale-[0.99] transition-[background-color] cursor-pointer"
          >
            <span aria-hidden="true" className="ep-cta-sheen" />
            <span className="relative">{started ? 'Davom ettirish' : 'Tergovni boshlash'}</span>
            <ArrowRight className="ep-cta-arrow relative w-6 h-6" />
          </button>
        </section>

        {/* 2. Bosqichlar ro'yxati */}
        <section className="xl:col-span-5 rounded-[28px] bg-ds-surface p-6 ds-rise" style={{ animationDelay: '60ms' }}>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-bold text-ds-fg">Ish bosqichlari</h2>
            <span className="text-xs text-ds-muted">{completed} / 8 yakunlandi</span>
          </div>
          <ol className="space-y-1">
            {ROUTE_STAGES.map((s) => {
              const st = stageStatus(s.n);
              const current = st === 'current';
              return (
                <li
                  key={s.n}
                  className={`flex items-center gap-3 px-3 py-2 rounded-2xl ${current ? 'bg-gradient-to-r from-ds-primary to-[#3B82F6] text-white' : ''}`}
                >
                  <span className={`w-7 h-7 rounded-xl text-xs font-mono font-bold flex items-center justify-center shrink-0 ${current ? 'bg-white/20' : st === 'done' ? 'bg-ds-success/15 text-ds-success' : 'bg-ds-bg text-ds-muted'}`}>
                    {st === 'done' ? '✓' : s.n}
                  </span>
                  <span className={`flex-1 min-w-0 truncate text-sm ${current ? 'font-semibold' : st === 'locked' ? 'text-ds-muted' : 'text-ds-fg'}`}>
                    {s.title}
                  </span>
                  <span className={`text-[11px] shrink-0 ${current ? 'text-blue-100' : 'text-ds-muted'}`}>
                    {st === 'done' ? 'bajarildi' : current ? 'hozir' : st === 'locked' ? <Lock className="w-3.5 h-3.5" /> : 'ochiq'}
                  </span>
                </li>
              );
            })}
          </ol>
        </section>

        {/* 3. Voqea joyi */}
        <button
          type="button"
          onClick={() => onNavigate('route')}
          className="md:col-span-2 xl:col-span-3 group relative overflow-hidden rounded-[28px] bg-ds-surface text-left min-h-[280px] cursor-pointer ds-rise"
          style={{ animationDelay: '120ms' }}
        >
          <img src={SCENE_ZONES[1].img} alt="" className="absolute inset-0 w-full h-full object-cover opacity-45 group-hover:opacity-60 group-hover:scale-105 transition-all duration-700" />
          <div className="absolute inset-0 bg-gradient-to-t from-ds-surface via-ds-surface/60 to-transparent" />
          <span className="absolute left-1/2 top-[38%] -translate-x-1/2 -translate-y-1/2 flex items-center justify-center">
            <span className="absolute w-12 h-12 rounded-full bg-ds-danger/30 animate-ping" />
            <span className="relative w-4 h-4 rounded-full bg-ds-danger ring-4 ring-ds-danger/30" />
          </span>
          <div className="relative h-full flex flex-col justify-end p-5">
            <div className="flex items-center gap-1.5 text-xs text-ds-muted">
              <MapPin className="w-3.5 h-3.5" /> Voqea joyi
            </div>
            <div className="text-base font-bold text-ds-fg mt-1 leading-snug">{CASE_164.address}</div>
            <div className="flex items-center gap-1.5 text-xs text-ds-muted mt-2">
              <Clock3 className="w-3.5 h-3.5" /> 102 xabari {CASE_164.time}
              {route.departedAt ? ` · yetib kelindi +${route.minutes} daq` : ''}
            </div>
          </div>
        </button>

        {/* 4. Katta raqamli kichik kartalar */}
        <div className="xl:col-span-4 grid grid-cols-2 xl:grid-cols-1 gap-5">
          <section className="rounded-[28px] bg-ds-surface p-5 flex items-center justify-between ds-rise" style={{ animationDelay: '160ms' }}>
            <div>
              <div className="text-xs text-ds-muted">Protsessual xatolar</div>
              <div className="text-sm text-ds-fg/85 mt-1">{penalty > 0 ? `−${penalty} ball` : 'hozircha yo‘q'}</div>
            </div>
            <span className={`text-5xl font-extrabold tabular-nums ${route.violations.length ? 'text-ds-danger' : 'text-ds-fg'}`}>{route.violations.length}</span>
          </section>
          <section className="rounded-[28px] bg-ds-surface p-5 flex items-center justify-between ds-rise" style={{ animationDelay: '200ms' }}>
            <div>
              <div className="text-xs text-ds-muted">Topilgan dalillar</div>
              <div className="text-sm text-ds-fg/85 mt-1">voqea joyida</div>
            </div>
            <span className="text-5xl font-extrabold tabular-nums text-ds-fg">
              {route.stage2Found}
              <span className="text-2xl text-ds-muted">/{TOTAL_EVIDENCE}</span>
            </span>
          </section>
        </div>

        {/* 5. Ball dinamikasi */}
        <section className="md:col-span-2 xl:col-span-8 rounded-[28px] bg-ds-surface p-6 ds-rise" style={{ animationDelay: '240ms' }}>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-ds-fg">Ball dinamikasi</h2>
            <span className="text-xs text-ds-muted">bosqichlar bo‘yicha</span>
          </div>
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto mt-2" role="img" aria-label={`Joriy ball ${score}`}>
            <defs>
              <linearGradient id="ds-line" x1="0" x2="1">
                <stop offset="0" stopColor="#00C2FF" />
                <stop offset="1" stopColor="#3B82F6" />
              </linearGradient>
              <linearGradient id="ds-area" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="#2563EB" stopOpacity="0.35" />
                <stop offset="1" stopColor="#2563EB" stopOpacity="0" />
              </linearGradient>
              <filter id="ds-glow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="4" result="b" />
                <feMerge>
                  <feMergeNode in="b" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            {[100, 75, 50, 25].map((v) => (
              <g key={v}>
                <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} stroke="rgba(148,163,184,0.12)" strokeDasharray="4 6" />
                <text x={pad.l - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#94A3B8">{v}</text>
              </g>
            ))}
            {ROUTE_STAGES.map((s, i) => (
              <text key={s.n} x={x(i + 1)} y={H - 8} textAnchor="middle" fontSize="11" fill={s.n === route.stage ? 'var(--ds-fg)' : '#94A3B8'}>
                {s.n}
              </text>
            ))}
            {donePts.length > 1 && <path d={`${smoothPath(donePts)} L ${last[0]} ${y(0)} L ${x(0)} ${y(0)} Z`} fill="url(#ds-area)" />}
            <path d={smoothPath(futurePts)} fill="none" stroke="rgba(148,163,184,0.35)" strokeWidth="2" strokeDasharray="5 7" />
            {donePts.length > 1 && <path d={smoothPath(donePts)} fill="none" stroke="url(#ds-line)" strokeWidth="3" strokeLinecap="round" filter="url(#ds-glow)" />}
            <circle cx={last[0]} cy={last[1]} r="7" fill="#2563EB" stroke="var(--ds-surface)" strokeWidth="3" filter="url(#ds-glow)" />
            <g transform={`translate(${Math.min(Math.max(last[0], 40), W - 60)}, ${last[1] < 56 ? last[1] + 32 : last[1] - 30})`}>
              <rect x="-26" y="-14" width="52" height="24" rx="12" fill="#2563EB" />
              <text x="0" y="3" textAnchor="middle" fontSize="12" fontWeight="700" fill="#fff">{score}</text>
            </g>
          </svg>
        </section>
      </div>
    </div>
  );
};
