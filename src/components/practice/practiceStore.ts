import { useCallback, useEffect, useRef, useState } from 'react';
import { useCurrentUser } from '../../auth/authStore';
import { PROGRESS_RESTORED_EVENT, migrateLegacy, onExternalChange, readEnvelope, saveData, userKey } from '../../storage/storage';
import type { ReviewResult } from '../../utils/practiceEngine';
import { PRACTICE_CASE } from '../../data/practiceData';

export interface PracticeDocState {
  text: string;
  updatedAt: number;
  submittedAt?: number;
  score?: number;
  accepted?: boolean;
  attempts?: number;
  review?: ReviewResult;
}

export interface PracticeStore {
  version: 1;
  docs: Record<string, PracticeDocState>;
  /** Prokuror yordamchisi ishni tergovchiga yuborgan vaqt */
  caseSentAt?: number;
  /** Ishni yuborgan prokuror yordamchisi (boshqa qurilmadan import qilinganda) */
  sentBy?: string;
  /** Taqdimot/demo uchun tayyor qaror bilan ochilgan */
  demoUnlocked?: boolean;
}

/** Eski (v1) umumiy kalit: birinchi kirgan talabaga ko'chiriladi */
const LEGACY_KEY = 'e_poligon_amaliyot_v1';
const keyFor = (uid: string) => userKey(uid, 'practice');

const EMPTY: PracticeStore = { version: 1, docs: {} };

function load(uid: string | null): PracticeStore {
  if (!uid) return EMPTY;
  migrateLegacy(LEGACY_KEY, keyFor(uid));
  const parsed = readEnvelope<PracticeStore>(keyFor(uid))?.data;
  if (parsed && parsed.version === 1 && typeof parsed.docs === 'object') return parsed;
  return EMPTY;
}

/** O'qituvchi paneli: talabaning amaliyot natijalari (faqat o'qish) */
export function readPracticeOf(uid: string): PracticeStore | null {
  const parsed = readEnvelope<PracticeStore>(keyFor(uid))?.data;
  return parsed && typeof parsed.docs === 'object' ? parsed : null;
}

export function usePracticeStore() {
  const uid = useCurrentUser()?.id ?? null;
  const [state, setState] = useState<{ uid: string | null; store: PracticeStore }>(() => ({ uid, store: load(uid) }));
  // Boshqa talaba kirganda — uning amaliyoti yuklanadi
  const current = state.uid === uid ? state : { uid, store: load(uid) };
  if (current !== state) setState(current);
  const store = current.store;
  const setStore = useCallback((fn: PracticeStore | ((s: PracticeStore) => PracticeStore)) => {
    setState((st) => ({ ...st, store: typeof fn === 'function' ? fn(st.store) : fn }));
  }, []);

  // «Qayta boshlash» bosilganda, fayldan tiklanganda yoki boshqa tabda o'zgarganda
  useEffect(() => {
    const onReset = () => setStore(EMPTY);
    const onReload = () => setState({ uid, store: load(uid) });
    window.addEventListener('epoligon-practice-reset', onReset);
    window.addEventListener(PROGRESS_RESTORED_EVENT, onReload);
    const off = onExternalChange(() => (uid ? keyFor(uid) : ''), onReload);
    return () => {
      window.removeEventListener('epoligon-practice-reset', onReset);
      window.removeEventListener(PROGRESS_RESTORED_EVENT, onReload);
      off();
    };
  }, [uid, setStore]);

  // Saqlash 300 ms kechiktiriladi; bo'lim yopilganda yoki sahifadan chiqilganda — darhol
  const latest = useRef<{ uid: string | null; store: PracticeStore; dirty: boolean }>({ uid, store, dirty: false });
  useEffect(() => {
    if (!uid) return;
    if (latest.current.uid === uid && latest.current.store === store) return;
    latest.current = { uid, store, dirty: true };
    const t = window.setTimeout(() => {
      saveData(keyFor(uid), store);
      latest.current.dirty = false;
    }, 300);
    return () => window.clearTimeout(t);
  }, [store, uid]);
  useEffect(() => {
    const flush = () => {
      const l = latest.current;
      if (l.uid && l.dirty) {
        saveData(keyFor(l.uid), l.store);
        l.dirty = false;
      }
    };
    window.addEventListener('pagehide', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, []);

  const saveText = useCallback((taskId: string, text: string) => {
    setStore((prev) => ({
      ...prev,
      docs: { ...prev.docs, [taskId]: { ...(prev.docs[taskId] || {}), text, updatedAt: Date.now() } },
    }));
  }, []);

  const saveReview = useCallback((taskId: string, review: ReviewResult) => {
    setStore((prev) => ({
      ...prev,
      docs: {
        ...prev.docs,
        [taskId]: { ...(prev.docs[taskId] || { text: '', updatedAt: Date.now() }), review },
      },
    }));
  }, []);

  const submit = useCallback((taskId: string, score: number, accepted: boolean) => {
    setStore((prev) => {
      const doc = prev.docs[taskId] || { text: '', updatedAt: Date.now() };
      return {
        ...prev,
        docs: {
          ...prev.docs,
          [taskId]: { ...doc, score, accepted, submittedAt: Date.now(), attempts: (doc.attempts || 0) + 1 },
        },
      };
    });
  }, []);

  const sendCase = useCallback(() => {
    setStore((prev) => ({ ...prev, caseSentAt: Date.now() }));
  }, []);

  const unlockDemo = useCallback(() => {
    setStore((prev) => ({ ...prev, demoUnlocked: true, caseSentAt: prev.caseSentAt || Date.now() }));
  }, []);

  const reset = useCallback(() => setStore(EMPTY), []);

  const exportCase = useCallback(
    (author: string) => {
      const payload = {
        type: 'e-poligon-ish-jildi',
        version: 1,
        caseId: PRACTICE_CASE.id,
        caseNumber: PRACTICE_CASE.caseNumber,
        exportedAt: new Date().toISOString(),
        author,
        store,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ish-jildi-${PRACTICE_CASE.caseNumber.replace(/[^0-9]+/g, '-').replace(/^-|-$/g, '')}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    },
    [store]
  );

  /** Boshqa qurilmadagi talaba yuborgan ish jildini ochadi. Mavjud hujjatlar ustiga yoziladi. */
  const importCase = useCallback(async (file: File): Promise<string | null> => {
    try {
      const data = JSON.parse(await file.text());
      if (data?.type !== 'e-poligon-ish-jildi' || data?.caseId !== PRACTICE_CASE.id || !data.store?.docs) {
        return 'Bu fayl E-Poligon ish jildi emas yoki boshqa kazusga tegishli.';
      }
      const incoming = data.store as PracticeStore;
      setStore((prev) => ({
        version: 1,
        docs: { ...prev.docs, ...incoming.docs },
        caseSentAt: incoming.caseSentAt || prev.caseSentAt,
        sentBy: typeof data.author === 'string' ? data.author : prev.sentBy,
        demoUnlocked: prev.demoUnlocked || incoming.demoUnlocked,
      }));
      return null;
    } catch {
      return 'Faylni o‘qib bo‘lmadi.';
    }
  }, []);

  return { store, saveText, saveReview, submit, sendCase, unlockDemo, reset, exportCase, importCase };
}
