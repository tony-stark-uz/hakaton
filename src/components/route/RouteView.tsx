// "Ish yo'li" — kursant-tergovchining 102 xabaridan sud hukmigacha bo'lgan yagona marshruti (JK 164 bo'yicha ish).
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { ArrowRight, Lock, RotateCcw, Timer, Volume2, VolumeX } from 'lucide-react';
import { AnimatedScore, StageErrors, StageTransition, ViolationToaster } from './RouteFx';
import { isMuted, setMuted } from './sfx';
import { useRouteStore } from './routeStore';
import { Stage1Call } from './Stage1Call';
import { Stage2Scene } from './Stage2Scene';
import { Stage3Experts } from './Stage3Experts';
import { CASE_164 } from './stage1Data';
import { CasePicker, caseById } from './CasePicker';

export const ROUTE_STAGES = [
  { n: 1, short: '102 xabari', title: 'Xabarni qabul qilish va guruhni yig‘ish' },
  { n: 2, short: 'Voqea joyi', title: 'Voqea joyini ko‘zdan kechirish va dalillarni olib qo‘yish' },
  { n: 3, short: 'Dalillar', title: 'Dalillarni tekshirish va ekspertizalar' },
  { n: 4, short: 'Ish qo‘zg‘atish', title: 'Jinoyat ishini qo‘zg‘atish' },
  { n: 5, short: 'So‘roq', title: 'Jabrlanuvchi, guvoh va gumonlanuvchini so‘roq qilish' },
  { n: 6, short: 'Ayblov', title: 'Ayblov xulosasi va prokuror tekshiruvi' },
  { n: 7, short: 'Sud', title: 'Sud muhokamasi' },
  { n: 8, short: 'Natija', title: 'Natija, xatolar xaritasi va reyting' },
];

const READY = [1, 2, 3];

export const RouteView: React.FC = () => {
  const store = useRouteStore();
  const { route, goStage, reset, patch } = store;
  const [confirmReset, setConfirmReset] = useState(false);
  const [muted, setMutedState] = useState(isMuted);
  // Bosqich oshganda — o'tish ekrani
  const prevStage = useRef(route.stage);
  const [transition, setTransition] = useState<number | null>(null);
  useEffect(() => {
    if (route.stage > prevStage.current) setTransition(route.stage);
    prevStage.current = route.stage;
  }, [route.stage]);
  const endTransition = useCallback(() => setTransition(null), []);
  const penalty = route.violations.reduce((s, v) => s + v.cost, 0);
  const score = Math.max(0, 100 - penalty);
  const current = ROUTE_STAGES.find((s) => s.n === route.stage)!;

  const tr = transition ? ROUTE_STAGES.find((x) => x.n === transition) : null;
  const chosen = caseById(route.caseId);

  if (!chosen) {
    return (
      <MotionConfig reducedMotion="user">
        <CasePicker
          onPick={(id) => {
            patch({ caseId: id });
            setTransition(1);
          }}
        />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
    <div className="space-y-5">
      <ViolationToaster violations={route.violations} />
      <StageTransition
        show={Boolean(tr)}
        n={tr?.n ?? 0}
        title={tr?.title ?? ''}
        note={tr?.n === 2 ? `Tergov-tezkor guruh yo‘lda · 102 dan +${route.minutes} daqiqa` : tr?.n === 1 ? `${chosen.article} — ${chosen.title} · № ${CASE_164.caseNumber}` : undefined}
        drive={tr?.n === 2}
        onDone={endTransition}
      />
      {/* Sarlavha va shkala */}
      <section className="rounded-[28px] bg-ds-surface p-5 space-y-4 ds-rise">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div>
            <div className="text-xs font-mono text-ds-accent">Ish yo‘li · {CASE_164.article} · № {CASE_164.caseNumber}</div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-ds-fg tracking-tight mt-1">
              {route.stage}. {current.title}
            </h1>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <AnimatedScore value={score} />
            <button
              type="button"
              onClick={() => {
                setMuted(!muted);
                setMutedState(!muted);
              }}
              aria-label={muted ? 'Ovozni yoqish' : 'Ovozni o‘chirish'}
              title={muted ? 'Ovozni yoqish' : 'Ovozni o‘chirish'}
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-ds-border text-ds-muted hover:text-ds-fg cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            {route.departedAt && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ds-bg border border-ds-border text-ds-fg font-mono">
                <Timer className="w-3.5 h-3.5 text-ds-accent" /> 102 dan +{route.minutes} daq
              </span>
            )}
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-ds-border text-ds-muted hover:text-ds-fg cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Boshqa jinoyat / boshidan
            </button>
          </div>
        </div>

        <ol className="grid grid-cols-4 md:grid-cols-8 gap-1.5" aria-label="Marshrut bosqichlari">
          {ROUTE_STAGES.map((s) => {
            const ready = READY.includes(s.n);
            const reachable = ready && s.n <= route.maxStage;
            const active = s.n === route.stage;
            const done = s.n < route.maxStage || (s.n === 2 && route.stage2Done) || (s.n === 3 && route.s3.done);
            return (
              <li key={s.n}>
                <button
                  type="button"
                  disabled={!reachable}
                  onClick={() => goStage(s.n)}
                  className={`w-full text-left rounded-xl px-2.5 py-2 border transition-colors ${active ? 'border-ds-accent bg-ds-accent/10' : 'border-ds-border'} ${reachable ? 'cursor-pointer hover:bg-ds-surface-2' : 'cursor-not-allowed opacity-50'}`}
                  aria-current={active ? 'step' : undefined}
                >
                  <div className="flex items-center gap-1.5">
                    <span className={`w-5 h-5 rounded-md text-[11px] font-mono font-bold flex items-center justify-center ${done ? 'bg-ds-success text-white' : active ? 'bg-ds-accent text-[#04121A]' : 'bg-ds-bg text-ds-muted'}`}>
                      {done ? '✓' : s.n}
                    </span>
                    {!ready && <Lock className="w-3 h-3 text-ds-muted" />}
                  </div>
                  <div className={`text-[12px] font-semibold mt-1 truncate ${active ? 'text-ds-fg' : 'text-ds-muted'}`}>{s.short}</div>
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      <AnimatePresence mode="wait">
        <motion.div
          key={route.stage}
          initial={{ opacity: 0, y: 28, filter: 'blur(8px)' }}
          animate={{ opacity: 1, y: 0, filter: 'none' }}
          exit={{ opacity: 0, y: -16, filter: 'blur(6px)' }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-5"
        >
          {route.stage === 1 && <Stage1Call store={store} />}
          {route.stage === 2 && <Stage2Scene store={store} />}
          {route.stage === 3 && <Stage3Experts store={store} />}
          {/* 2-bosqich xatolari voqea joyining o'ng panelida ko'rsatiladi */}
          <StageErrors
            violations={route.stage === 2 ? [] : route.violations.filter((v) => v.stage === route.stage)}
            title={`${route.stage}-bosqichdagi protsessual xatolar`}
          />
        </motion.div>
      </AnimatePresence>

      {route.stage === 2 && route.violations.some((v) => v.stage === 1) && (
        <details className="rounded-[28px] bg-ds-surface p-4">
          <summary className="cursor-pointer text-sm font-semibold text-ds-fg">
            1-bosqichdagi xatolar ({route.violations.filter((v) => v.stage === 1).length}) — ular voqea joyidagi imkoniyatlaringizga ta’sir qildi
          </summary>
          <div className="mt-3">
            <StageErrors violations={route.violations.filter((v) => v.stage === 1)} title="1-bosqich xatolari" />
          </div>
        </details>
      )}

      {route.stage === 2 && route.stage2Done && (
        <section className="rounded-[28px] bg-[linear-gradient(120deg,var(--ds-surface),rgba(37,99,235,0.22))] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-sm text-ds-fg/85">Voqea joyi ko‘zdan kechirildi. Endi olib qo‘yilgan dalillarga ekspertiza tayinlang.</div>
          <button type="button" onClick={() => goStage(3)} className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-ds-primary hover:bg-ds-primary-hover text-white font-bold text-sm cursor-pointer">
            3-bosqich: Ekspertizalar <ArrowRight className="w-4 h-4" />
          </button>
        </section>
      )}

      {route.stage === 3 && route.s3.done && (
        <section className="rounded-[28px] bg-ds-surface p-5 flex items-center justify-between gap-4">
          <div className="text-sm text-ds-muted">4-bosqich «Jinoyat ishini qo‘zg‘atish» keyingi navbatda ishlab chiqiladi.</div>
          <span className="inline-flex items-center gap-1.5 text-xs text-ds-muted"><Lock className="w-3.5 h-3.5" /> Tez orada</span>
        </section>
      )}

      {confirmReset && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overscroll-contain" role="dialog" aria-modal="true" aria-label="Jinoyat tanlash ekraniga qaytish">
          <div className="w-full max-w-sm rounded-[28px] bg-ds-surface p-5 space-y-4">
            <div className="font-bold text-ds-fg">Jinoyat tanlash ekraniga qaytasizmi?</div>
            <p className="text-sm text-ds-muted">Shu jinoyat bo‘yicha barcha tanlovlar, topilgan dalillar va xatolar o‘chiriladi. Keyin istalgan jinoyatni qaytadan ko‘rib chiqishingiz mumkin.</p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmReset(false)} className="px-4 py-2 rounded-xl border border-ds-border text-ds-fg text-sm cursor-pointer">Bekor qilish</button>
              <button type="button" onClick={() => { reset(); setConfirmReset(false); }} className="px-4 py-2 rounded-xl bg-ds-danger text-white text-sm font-semibold cursor-pointer">Ha, qaytish</button>
            </div>
          </div>
        </div>
      )}
    </div>
    </MotionConfig>
  );
};
