// "Ish maydoni" — talaba-tergovchining 102 xabaridan sud hukmigacha bo'lgan yagona marshruti (JK 164 bo'yicha ish).
import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { ArrowRight, FolderOpen, Lock, RotateCcw, Timer, Volume2, VolumeX, Zap } from 'lucide-react';
import { DEMO_LOGIN, useCurrentUser } from '../../auth/authStore';
import { demoCompleteStage } from './demoAutopass';
import { AnimatedScore, StageErrors, StageTransition, ViolationToaster } from './RouteFx';
import { isMuted, playTap, setMuted } from './sfx';
import { VoiceToggle } from '../voice/VoiceUi';
import { stopSpeaking } from '../voice/voice';
import { READY_STAGES as READY, ROUTE_STAGES, stageDone as isStageDone, useRouteStore } from './routeStore';

export { ROUTE_STAGES };

// Bosqichlar alohida yuklanadi: marshrut ochilganda faqat joriy bosqich kodi olinadi
const Stage1Call = lazy(() => import('./Stage1Call').then((m) => ({ default: m.Stage1Call })));
const Stage2Scene = lazy(() => import('./Stage2Scene').then((m) => ({ default: m.Stage2Scene })));
const Stage3Experts = lazy(() => import('./Stage3Experts').then((m) => ({ default: m.Stage3Experts })));
const Stage4Opening = lazy(() => import('./Stage4Opening').then((m) => ({ default: m.Stage4Opening })));
const Stage5Interrogations = lazy(() => import('./Stage5Interrogations').then((m) => ({ default: m.Stage5Interrogations })));
const Stage6Indictment = lazy(() => import('./Stage6Indictment').then((m) => ({ default: m.Stage6Indictment })));
import { CASE_164 } from './stage1Data';
import { CasePicker, caseById } from './CasePicker';
import { SaidaMentor } from '../mentor/SaidaMentor';
import { CaseFolder } from './CaseFolder';
import { InboxBell } from './InboxBell';
import { arrivals, saidaSay, useNow } from './expertiseClock';
import { playBell } from './sfx';
import type { ExpertiseId, Stage6State } from './routeStore';

/** 6-bosqich hujjatlari soni (CaseFolder bilan bir xil qoida) */
const s6Docs = (s6: Stage6State) => (s6.jalb.accepted || s6.announced ? 1 : 0) + (s6.announced ? 1 : 0) + (s6.ajratish.accepted ? 1 : 0) + (s6.familiarized ? 1 : 0) + (s6.done ? 1 : 0);


export const RouteView: React.FC = () => {
  const store = useRouteStore();
  const { route, goStage, reset, patch } = store;
  const [confirmReset, setConfirmReset] = useState(false);
  const [folderOpen, setFolderOpen] = useState(false);
  const closeFolder = useCallback(() => setFolderOpen(false), []);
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
  // Faqat demo-hisob: joriy bosqichni bir bosishda o'tkazish (taqdimot uchun)
  const user = useCurrentUser();
  const isDemo = user?.login === DEMO_LOGIN;
  const stageDone = route.stage > 1 && isStageDone(route, route.stage);
  const demoPass = () => {
    const student = user ? `${user.lastName} ${user.firstName} ${user.middleName}`.trim() : 'Talaba';
    const step = demoCompleteStage(route, student, READY);
    if (!step) return;
    patch(step.patch);
    if (step.next) goStage(step.next);
  };
  const chosen = caseById(route.caseId);

  // Ekspertiza xulosalari o'yin vaqtida keladi (1 kun = 20 s); kelganda — qo'ng'iroqcha, konvert animatsiyasi va Saida xabari
  const sentAt = route.s3.sentAt;
  const pre = sentAt ? arrivals(route, Date.now()) : [];
  const now = useNow(!!sentAt && pre.some((a) => !a.arrived));
  const inbox = sentAt ? arrivals(route, now) : [];
  const [ringKey, setRingKey] = useState(0);
  const newlyArrived = inbox.filter((a) => a.arrived && !route.s3.announced.includes(a.type));
  useEffect(() => {
    if (!newlyArrived.length) return;
    const types = newlyArrived.map((a) => a.type);
    patch((r) => ({ s3: { ...r.s3, announced: [...new Set([...(r.s3.announced ?? []), ...types])] } }));
    setRingKey((k) => k + 1);
    playBell();
    saidaSay(
      `${newlyArrived.map((a) => a.title).join(', ')} ekspertizasi xulosasi keldi (${newlyArrived[0].days} kun). Qo‘ng‘iroqchani bosing va natijani o‘qing: unda keyingi tergov harakatlari uchun muhim belgilar bor.`,
      'news'
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [newlyArrived.map((a) => a.type).join()]);
  const markRead = (types: ExpertiseId[]) => patch((r) => ({ s3: { ...r.s3, read: [...new Set([...(r.s3.read ?? []), ...types])] } }));
  const openResult = (t: ExpertiseId) => {
    markRead([t]);
    if (route.stage !== 3) goStage(3);
    window.setTimeout(() => document.getElementById(`exp-${t}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 350);
  };
  // Ish papkasidagi hujjatlar soni (CaseFolder bilan bir xil qoida)
  const docCount = (route.registered ? 1 : 0) + (route.s2p.accepted ? 2 : 0) + (route.s3.dec.accepted ? 1 : 0) + (route.s3.sentAt ? 1 : 0) + (route.s4.done ? 1 : 0) + (['guvoh', 'jabrlanuvchi', 'gumon'] as const).filter((k) => route.s5.persons[k].doc.accepted).length + s6Docs(route.s6);
  // Tugmalar bosilganda yengil "tik" (portal orqali ochilgan oynalar ham React daraxti bo'yicha shu yerga keladi)
  const tapSound = (e: React.MouseEvent) => {
    const el = (e.target as HTMLElement).closest('button, [role="tab"], [role="button"]') as HTMLButtonElement | null;
    if (el && !el.disabled) playTap();
  };

  // AI Prokuror Saida — bir marta o'rnatiladi (jinoyat tanlashdan bosqichlarga o'tganda suhbat saqlanadi)
  const mentor = (
    <SaidaMentor
      stage={chosen ? route.stage : 0}
      stageTitle={chosen ? current.title : 'Jinoyatni tanlash'}
      violations={route.violations}
      facts={[`Ish: ${CASE_164.article}`, `Manzil: ${CASE_164.address}`, `102 xabari: ${CASE_164.time}${route.regNo ? `, ro‘yxat № ${route.regNo}` : ''}`]}
    />
  );

  if (!chosen) {
    return (
      <>
      {mentor}
      <MotionConfig reducedMotion="user">
        <CasePicker
          onPick={(id) => {
            patch({ caseId: id });
            setTransition(1);
          }}
        />
      </MotionConfig>
      </>
    );
  }

  return (
    <>
    {mentor}
    <MotionConfig reducedMotion="user">
    <div className="space-y-5 pb-20" onClickCapture={tapSound}>
      <ViolationToaster violations={route.violations} />
      <CaseFolder store={store} open={folderOpen} onClose={closeFolder} />
      <StageTransition
        show={Boolean(tr)}
        n={tr?.n ?? 0}
        title={tr?.title ?? ''}
        note={tr?.n === 2 ? `Tergov-tezkor guruh yo‘lda · 102 dan +${route.minutes} daqiqa` : tr?.n === 1 ? `${chosen.article} — ${chosen.title}` : undefined}
        drive={tr?.n === 2}
        onDone={endTransition}
      />
      {/* Sarlavha va shkala — ixcham: nom, ball/vaqt, ikonkali tugmalar, ingichka bosqichlar chizig'i */}
      <section className="relative z-20 rounded-[28px] bg-ds-surface px-5 py-4 space-y-3 ds-rise">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <div className="min-w-0 flex items-baseline gap-3">
            <span className="text-xs text-ds-muted whitespace-nowrap">
              {chosen.article.replace('-modda', '')} · {chosen.title}
            </span>
            <h1 className="text-xl font-extrabold text-ds-fg tracking-tight truncate" title={`${route.stage}. ${current.title}`}>
              {route.stage} · {current.short}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <AnimatedScore value={score} />
            {route.departedAt && (
              <span title={`102 dan +${route.minutes} daqiqa`} className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-ds-bg border border-ds-border text-ds-fg font-mono whitespace-nowrap">
                <Timer className="w-3.5 h-3.5 text-ds-accent" /> +{route.minutes} daq
              </span>
            )}
            {isDemo && READY.includes(route.stage) && !stageDone && (
              <button
                type="button"
                onClick={demoPass}
                title="Demo: bosqichni xatosiz o‘tish (faqat demo-hisobda)"
                className="inline-flex items-center gap-1 h-9 px-2.5 rounded-lg border border-ds-warning/50 bg-ds-warning/10 text-ds-warning font-semibold hover:bg-ds-warning/20 cursor-pointer transition-colors"
              >
                <Zap className="w-3.5 h-3.5" /> Demo
              </button>
            )}
            {sentAt && <InboxBell items={inbox} read={route.s3.read ?? []} ringKey={ringKey} onOpenItem={openResult} onReadAll={() => markRead(inbox.filter((a) => a.arrived).map((a) => a.type))} />}
            <button
              type="button"
              onClick={() => setFolderOpen(true)}
              aria-label="Ish papkasi"
              title="Ish papkasi — tuzilgan hujjatlar"
              className="relative inline-flex items-center justify-center gap-1.5 h-9 px-2.5 rounded-lg border border-ds-border text-ds-muted hover:text-ds-fg hover:border-amber-400/60 cursor-pointer transition-colors"
            >
              <FolderOpen className="w-4 h-4 text-amber-500" />
              <span className="hidden sm:inline text-xs font-semibold">Papka</span>
              {docCount > 0 && (
                <span className="min-w-4 h-4 px-1 rounded-full bg-amber-500 text-white text-[10px] font-bold flex items-center justify-center">{docCount}</span>
              )}
            </button>
            <VoiceToggle />
            <button
              type="button"
              onClick={() => {
                if (!muted) stopSpeaking();
                setMuted(!muted);
                setMutedState(!muted);
              }}
              aria-label={muted ? 'Ovozni yoqish' : 'Ovozni o‘chirish'}
              title={muted ? 'Ovozni yoqish' : 'Ovozni o‘chirish'}
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-ds-border text-ds-muted hover:text-ds-fg cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              aria-label="Boshqa jinoyat / boshidan"
              title="Boshqa jinoyat / boshidan"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-ds-border text-ds-muted hover:text-ds-fg cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        <ol className="flex gap-1" aria-label="Marshrut bosqichlari">
          {ROUTE_STAGES.map((s) => {
            const ready = READY.includes(s.n);
            const reachable = ready && s.n <= route.maxStage;
            const active = s.n === route.stage;
            const done = s.n < route.maxStage || (s.n > 1 && isStageDone(route, s.n));
            const label = `${s.n}. ${s.short}${ready ? '' : ' — tez orada'}`;
            return (
              <li key={s.n} className="flex-1 min-w-0">
                <button
                  type="button"
                  disabled={!reachable}
                  onClick={() => goStage(s.n)}
                  aria-label={label}
                  title={label}
                  aria-current={active ? 'step' : undefined}
                  className={`group w-full h-5 flex items-center ${reachable ? 'cursor-pointer' : 'cursor-not-allowed'}`}
                >
                  <span
                    className={`w-full rounded-full transition-[height,background-color] duration-200 ${active ? 'h-2' : 'h-1.5 group-hover:h-2'} ${
                      done ? 'bg-ds-success' : active ? 'bg-ds-accent' : reachable ? 'bg-ds-border-strong' : 'bg-ds-border opacity-60'
                    }`}
                  />
                </button>
              </li>
            );
          })}
        </ol>

        {/* Bosqichga xos ixcham qator (masalan, 2-bosqich: manzil, 102, qo'riqlash, REC) shu yerga portal orqali chiqadi */}
        <div id="route-header-slot" className="empty:hidden border-t border-ds-border pt-3" />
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
          <Suspense fallback={<div className="min-h-[40vh] rounded-[28px] bg-ds-surface animate-pulse" role="status" aria-label="Yuklanmoqda" />}>
            {route.stage === 1 && <Stage1Call store={store} />}
            {route.stage === 2 && <Stage2Scene store={store} />}
            {route.stage === 3 && <Stage3Experts store={store} />}
            {route.stage === 4 && <Stage4Opening store={store} />}
            {route.stage === 5 && <Stage5Interrogations store={store} />}
            {route.stage === 6 && <Stage6Indictment store={store} />}
          </Suspense>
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

      {route.stage === 2 && route.stage2Done && route.s2p.accepted && (
        <section className="rounded-[28px] bg-[linear-gradient(120deg,var(--ds-surface),rgba(37,99,235,0.22))] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-sm text-ds-fg/85">Voqea joyi ko‘zdan kechirildi, bayonnoma qabul qilindi. Endi olib qo‘yilgan dalillarga ekspertiza tayinlang.</div>
          <button type="button" onClick={() => goStage(3)} className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-ds-primary hover:bg-ds-primary-hover text-white font-bold text-sm cursor-pointer">
            3-bosqich: Ekspertizalar <ArrowRight className="w-4 h-4" />
          </button>
        </section>
      )}

      {route.stage === 3 && route.s3.done && (
        <section className="rounded-[28px] bg-[linear-gradient(120deg,var(--ds-surface),rgba(37,99,235,0.22))] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-sm text-ds-fg/85">Obyektlar ekspertizaga yuborildi. Xulosalarni kutmasdan, material bo‘yicha qaror qabul qiling — xulosalar o‘yin vaqtida kelaveradi.</div>
          <button type="button" onClick={() => goStage(4)} className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-ds-primary hover:bg-ds-primary-hover text-white font-bold text-sm cursor-pointer">
            4-bosqich: Ish qo‘zg‘atish <ArrowRight className="w-4 h-4" />
          </button>
        </section>
      )}

      {route.stage === 4 && route.s4.done && (
        <section className="rounded-[28px] bg-[linear-gradient(120deg,var(--ds-surface),rgba(37,99,235,0.22))] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-sm text-ds-fg/85">Jinoyat ishi qo‘zg‘atildi. Endi guvoh, jabrlanuvchi va gumon qilinuvchini so‘roq qiling.</div>
          <button type="button" onClick={() => goStage(5)} className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-ds-primary hover:bg-ds-primary-hover text-white font-bold text-sm cursor-pointer">
            5-bosqich: So‘roqlar <ArrowRight className="w-4 h-4" />
          </button>
        </section>
      )}

      {route.stage === 5 && route.s5.done && (
        <section className="rounded-[28px] bg-[linear-gradient(120deg,var(--ds-surface),rgba(37,99,235,0.22))] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-sm text-ds-fg/85">So‘roqlar yakunlandi. Endi Karimovga ayblov e’lon qiling va ayblov xulosasini tuzing.</div>
          <button type="button" onClick={() => goStage(6)} className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-ds-primary hover:bg-ds-primary-hover text-white font-bold text-sm cursor-pointer">
            6-bosqich: Ayblov <ArrowRight className="w-4 h-4" />
          </button>
        </section>
      )}

      {route.stage === 6 && route.s6.done && (
        <section className="rounded-[28px] bg-ds-surface p-5 flex items-center justify-between gap-4">
          <div className="text-sm text-ds-muted">7-bosqich «Sud muhokamasi» keyingi navbatda ishlab chiqiladi.</div>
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
    </>
  );
};
