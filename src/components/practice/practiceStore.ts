import { useCallback, useEffect, useState } from 'react';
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

const KEY = 'e_poligon_amaliyot_v1';

const EMPTY: PracticeStore = { version: 1, docs: {} };

function load(): PracticeStore {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.version === 1 && typeof parsed.docs === 'object') return parsed as PracticeStore;
  } catch {
    /* buzilgan saqlama — bo‘sh holatdan boshlaymiz */
  }
  return EMPTY;
}

export function usePracticeStore() {
  const [store, setStore] = useState<PracticeStore>(() => load());

  // «Qayta boshlash» bosilganda amaliyot holatini ham tozalaymiz
  useEffect(() => {
    const onReset = () => setStore(EMPTY);
    window.addEventListener('epoligon-practice-reset', onReset);
    return () => window.removeEventListener('epoligon-practice-reset', onReset);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(store));
    } catch {
      /* xotira to‘lgan yoki taqiqlangan — ishlashda davom etamiz */
    }
  }, [store]);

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
