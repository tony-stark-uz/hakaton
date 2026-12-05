/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';
import { STORAGE_ERROR_EVENT } from './storage/storage';
import { Layout } from './components/Layout';
import { DashboardView } from './components/DashboardView';
import { AuthScreen } from './components/auth/AuthScreen';
import { displayName, loginDemo, useCurrentUser } from './auth/authStore';

// Og'ir bo'limlar faqat ochilganda yuklanadi (three.js, hujjatlar, taqdimot) —
// kirish sahifasi va bosh sahifa tezroq ochiladi. (vercel-react-best-practices: bundle-dynamic-imports)
const LeaderboardView = lazy(() => import('./components/LeaderboardView').then((m) => ({ default: m.LeaderboardView })));
const InstructorAnalyticsView = lazy(() => import('./components/InstructorAnalyticsView').then((m) => ({ default: m.InstructorAnalyticsView })));
const PresentationTabletView = lazy(() => import('./components/PresentationTabletView').then((m) => ({ default: m.PresentationTabletView })));
const ThreeDSceneViewer = lazy(() => import('./components/ThreeDSceneViewer').then((m) => ({ default: m.ThreeDSceneViewer })));
const PracticeView = lazy(() => import('./components/practice/PracticeView').then((m) => ({ default: m.PracticeView })));
const RouteView = lazy(() => import('./components/route/RouteView').then((m) => ({ default: m.RouteView })));
const ProfileView = lazy(() => import('./components/auth/ProfileView').then((m) => ({ default: m.ProfileView })));

const ViewFallback: React.FC = () => (
  <div className="min-h-[50vh] flex items-center justify-center gap-2 text-sm text-ds-muted" role="status" aria-live="polite">
    <Loader2 className="w-4 h-4 animate-spin" /> Yuklanmoqda…
  </div>
);

// «Tergov ishi» (eski 6 bosqichli simulyatsiya) olib tashlandi — uning o'rnini «Ish maydoni» egallaydi
const VIEWS: SimulationState['activeView'][] = ['dashboard', 'route', 'profile', 'practice', 'crime_scene_3d', 'leaderboard', 'presentation', 'analytics'];
import { computeMetrics, formatSimTime } from './utils/scoring';
import { createInitialState } from './data/caseData';
import { resetRouteProgress } from './components/route/routeStore';
import type { CustomCase, SimulationState } from './types/simulation';

const STORAGE_KEY = 'e_poligon_sim_state_v2';

export default function App() {
  const [state, setState] = useState<SimulationState>(() => {
    // Taqdimotdan ochilganda: ?view=practice kabi to'g'ridan-to'g'ri bo'limga o'tish
    const linkedView = (() => {
      try {
        const v = new URLSearchParams(window.location.search).get('view');
        const allowed: string[] = VIEWS;
        return v && allowed.includes(v) ? (v as SimulationState['activeView']) : null;
      } catch {
        return null;
      }
    })();
    let base = createInitialState();
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<SimulationState>;
        base = { ...createInitialState(), ...parsed, maxUnlockedStep: 6 };
        if ((base.activeView as string) === 'investigation') base = { ...base, activeView: 'route' };
      }
    } catch (e) {
      console.error('Failed to load state from localStorage', e);
    }
    const linkedStep = (() => {
      try {
        const n = Number(new URLSearchParams(window.location.search).get('step'));
        return n >= 1 && n <= 6 ? n : null;
      } catch {
        return null;
      }
    })();
    if (!linkedView) return base;
    return linkedStep ? { ...base, activeView: linkedView, currentStep: linkedStep } : { ...base, activeView: linkedView };
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error('Failed to save state to localStorage', e);
    }
  }, [state]);

  const metrics = computeMetrics(state);

  // Talaba hisobi: ismi va guruhi render paytida hisoblanadi — effekt orqali sinxronlash shart emas
  // (vercel-react-best-practices: rerender-derived-state-no-effect)
  const user = useCurrentUser();
  const view = useMemo<SimulationState>(
    () => (user ? { ...state, studentName: displayName(user), studentGroup: user.group } : state),
    [state, user]
  );
  const [notice, setNotice] = useState<string | null>(null);
  // Brauzer xotirasiga yozib bo'lmasa — ogohlantirish (natija yo'qolmasligi uchun)
  const [storageError, setStorageError] = useState(false);
  useEffect(() => {
    const on = () => setStorageError(true);
    window.addEventListener(STORAGE_ERROR_EVENT, on);
    return () => window.removeEventListener(STORAGE_ERROR_EVENT, on);
  }, []);
  useEffect(() => {
    if (!storageError) return;
    const t = window.setTimeout(() => setStorageError(false), 8000);
    return () => window.clearTimeout(t);
  }, [storageError]);
  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), 2800);
    return () => window.clearTimeout(t);
  }, [notice]);

  // URL joriy bo'limni aks ettiradi: yangilanganda o'sha joyda qoladi, «Orqaga» tugmasi ishlaydi
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get('view') === state.activeView) return;
    const first = !url.searchParams.has('view');
    url.searchParams.set('view', state.activeView);
    if (state.activeView !== 'investigation') url.searchParams.delete('step');
    // Birinchi ochilishda tarixga ortiqcha yozuv qo'shilmaydi
    window.history[first ? 'replaceState' : 'pushState']({ view: state.activeView }, '', url);
  }, [state.activeView]);
  useEffect(() => {
    const onPop = () => {
      const v = new URLSearchParams(window.location.search).get('view');
      if (v && (VIEWS as string[]).includes(v)) setState((prev) => ({ ...prev, activeView: v as SimulationState['activeView'] }));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  // Taqdimot ichida (iframe) — login so'ralmaydi, demo-hisob bilan kiriladi
  useEffect(() => {
    if (!user && window.parent !== window) void loginDemo();
  }, [user]);

  const handleResetDemo = () => {
    const fresh = createInitialState();
    setState(fresh);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* e'tiborsiz */
    }
    window.dispatchEvent(new Event('epoligon-practice-reset'));
  };

  // Taqdimot ichida ochilganda: tezkor bo'lim almashtirish va Esc bilan taqdimotga qaytish
  useEffect(() => {
    const w = window as unknown as { __epoligonNavigate?: (v: SimulationState['activeView'], step?: number) => void };
    w.__epoligonNavigate = (v, step) =>
      setState((prev) => ({
        ...prev,
        activeView: v,
        ...(step ? { currentStep: step, maxUnlockedStep: Math.max(prev.maxUnlockedStep, step) } : {}),
      }));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && window.parent !== window) {
        const t = e.target as HTMLElement | null;
        if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
        if (document.pointerLockElement) return;
        window.parent.postMessage('epoligon-close', '*');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      delete w.__epoligonNavigate;
    };
  }, []);

  const handleNavigate = (view: SimulationState['activeView']) => {
    setState((prev) => ({ ...prev, activeView: view }));
  };

  const handleSetAiEngine = (engine: 'gemini' | 'claude') => {
    setState((prev) => ({ ...prev, aiEngine: engine }));
  };

  const handleStartInvestigation = (step = 1) => {
    setState((prev) => ({
      ...prev,
      activeView: 'route',
      currentStep: step,
      maxUnlockedStep: Math.max(prev.maxUnlockedStep, step),
    }));
  };

  const handleActivateCase = (caseId: string, navigateToInvestigation = true) => {
    setState((prev) => {
      const fresh = createInitialState(caseId, prev.customCases);
      return {
        ...fresh,
        studentName: prev.studentName,
        studentGroup: prev.studentGroup,
        aiEngine: prev.aiEngine,
        duelJoined: prev.duelJoined,
        activeView: navigateToInvestigation ? 'route' : 'dashboard',
        currentStep: 1,
        maxUnlockedStep: 6,
      };
    });
  };

  // 3D xona: dalilni belgilash
  const handleToggleEvidenceClue = (clueId: string) => {
    setState((prev) => {
      const pinned = prev.pinnedClueIds.includes(clueId);
      const updated = pinned
        ? prev.pinnedClueIds.filter((id) => id !== clueId)
        : [...prev.pinnedClueIds, clueId];
      return { ...prev, pinnedClueIds: updated };
    });
  };

  const handleAddCustomCase = (newCase: CustomCase) => {
    setState((prev) => ({
      ...prev,
      customCases: [newCase, ...prev.customCases],
    }));
  };

  const handleJoinDuel = () => {
    setState((prev) => ({ ...prev, duelJoined: true }));
  };

  const handleRecordDuelVictory = () => {
    const simTime = formatSimTime(state.hoursUsed);
    const duelEvent = {
      id: `ev-${Date.now()}`,
      step: 3,
      stepLabel: 'Tergov dueli',
      timestampSim: simTime,
      title: 'Haftalik tergov duelida g‘alaba qozonildi',
      detail: 'HMQA chempioni bilan bo‘lgan tezkor tergov duelida g‘alaba qozonildi va reyting oshirildi.',
      status: 'green' as const,
      jpkRef: 'HMQA Duel ligasi',
      scoreDelta: 10,
      hoursSpent: 0,
    };

    setState((prev) => ({
      ...prev,
      duelJoined: true,
      baseScore: prev.baseScore + 10,
      timeline: [duelEvent, ...prev.timeline],
    }));
  };

  if (!user)
    return (
      <MotionConfig reducedMotion="user">
        <AuthScreen />
      </MotionConfig>
    );

  return (
    <MotionConfig reducedMotion="user">
    <Layout state={view} user={user} metrics={metrics} onNavigate={handleNavigate} onResetDemo={handleResetDemo}>
      {state.activeView === 'dashboard' && (
        <DashboardView
          state={view}
          metrics={metrics}
          onStartInvestigation={handleStartInvestigation}
          onNavigate={handleNavigate}
          onActivateCase={handleActivateCase}
        />
      )}

      <Suspense fallback={<ViewFallback />}>
      {state.activeView === 'route' && <RouteView />}

      {state.activeView === 'profile' && (
        <ProfileView
          key={user.id}
          user={user}
          onSaved={() => {
            setNotice('Profil saqlandi');
            handleNavigate('dashboard');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onClose={() => handleNavigate('dashboard')}
          onResetProgress={() => {
            handleResetDemo();
            resetRouteProgress();
            setState((prev) => ({ ...prev, activeView: 'profile' }));
          }}
        />
      )}

      {state.activeView === 'practice' && (
        <PracticeView studentName={view.studentName} aiEngine={state.aiEngine} />
      )}


      {state.activeView === 'crime_scene_3d' && (
        <ThreeDSceneViewer
          fullViewport
          pinnedClues={state.pinnedClueIds}
          onTogglePinClue={handleToggleEvidenceClue}
          chainBroken={state.step1ChoiceId === 'informal_call'}
          investigatorName={view.studentName}
        />
      )}

      {state.activeView === 'leaderboard' && (
        <LeaderboardView
          state={view}
          metrics={metrics}
          onJoinDuel={handleJoinDuel}
          onRecordDuelVictory={handleRecordDuelVictory}
        />
      )}

      {state.activeView === 'presentation' && (
        <PresentationTabletView
          state={view}
          onNavigate={handleNavigate}
          onStartInvestigation={handleStartInvestigation}
        />
      )}

      {state.activeView === 'analytics' && (
        <InstructorAnalyticsView
          state={view}
          onAddCustomCase={handleAddCustomCase}
          onActivateCase={handleActivateCase}
        />
      )}
      </Suspense>
    </Layout>
    <AnimatePresence>
      {notice && (
        <motion.div
          key="notice"
          initial={{ opacity: 0, y: -16, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -16 }}
          className="fixed top-20 left-1/2 -translate-x-1/2 z-[60] inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-ds-success text-white text-sm font-semibold shadow-2xl"
          role="status"
          aria-live="polite"
        >
          <CheckCircle2 className="w-4 h-4" /> {notice}
        </motion.div>
      )}
      {storageError && (
        <motion.div
          key="storage-error"
          initial={{ opacity: 0, y: -16, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -16 }}
          className="fixed top-20 left-1/2 -translate-x-1/2 z-[60] w-[min(92vw,480px)] flex items-start gap-2 px-4 py-3 rounded-2xl bg-ds-danger text-white text-sm font-semibold shadow-2xl"
          role="alert"
        >
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>Natijani saqlab bo‘lmadi: brauzer xotirasi to‘lgan. Profil → «Zaxira nusxa» orqali faylga saqlang.</span>
        </motion.div>
      )}
    </AnimatePresence>
    </MotionConfig>
  );
}
