// "Ish yo'li" — kursantning bitta jinoyat ishi (JK 164) bo'yicha yagona marshruti.
// Holat localStorage'da saqlanadi: sahifa yangilansa ham kursant o'z bosqichida qoladi.
import { useCallback, useEffect, useState } from 'react';
import { SCENE_ZONES } from './stage2Data';

export type KitId = 'chamadon' | 'video' | 'uv' | 'belgilar' | 'qadoq' | 'himoya' | 'telefon' | 'polietilen';
export type TeamId = 'tezkor' | 'kriminalist' | 'kinolog' | 'uchastka' | 'sudtibbiyot' | 'yongin' | 'advokat' | 'jurnalist';

export type PackageKind = 'qogoz' | 'karton' | 'polietilen' | 'ekranlangan';

export interface SeizedItem {
  id: string;
  zoneId: string;
  no: number;
  photographed: boolean;
  pkg?: PackageKind;
  sealed: boolean;
  /** Sxemadagi joyi (sxema koordinatalarida) */
  plan?: { x: number; y: number };
}

/** 2-bosqich: voqea joyini ko'zdan kechirish natijalari */
export interface Stage2State {
  visited: string[];
  cordon: boolean;
  recAt: number | null;
  seized: SeizedItem[];
  /** Umumiy (statik) suratga olingan xonalar */
  overview: string[];
}

export type ExpertiseId = 'daktilo' | 'biologik' | 'trasologik' | 'sovuqqurol' | 'kompyuter' | 'sudtibbiy' | 'xatshunoslik';

/** 3-bosqich: ekspertizalar */
export interface Stage3State {
  /** dalil (yoki 'jabrlanuvchi') → tayinlangan ekspertizalar */
  assigned: Record<string, ExpertiseId[]>;
  decision: boolean;
  sentAt: number | null;
  done: boolean;
}

export interface RouteViolation {
  id: string;
  stage: number;
  text: string;
  law: string;
  /** Jarima (ball) */
  cost: number;
  /** true — yakuniy oynada ko'rsatiladi, toast chiqmaydi */
  silent?: boolean;
}

export interface RouteState {
  /** Tanlangan jinoyat ishi (ssenariy); null — hali tanlanmagan */
  caseId: string | null;
  stage: number;
  maxStage: number;
  /** 1-bosqich */
  registered: boolean;
  priority: string[];
  team: TeamId[];
  kit: KitId[];
  departedAt: number | null;
  /** O'yin ichidagi daqiqalar: 102 qabul qilingandan beri */
  minutes: number;
  violations: RouteViolation[];
  stage2Done: boolean;
  /** 2-bosqichda topilgan haqiqiy dalillar soni */
  stage2Found: number;
  s2: Stage2State;
  s3: Stage3State;
}

const KEY = 'epoligon-route-164-v1';

export const INITIAL_ROUTE: RouteState = {
  caseId: null,
  stage: 1,
  maxStage: 1,
  registered: false,
  priority: [],
  team: [],
  kit: [],
  departedAt: null,
  minutes: 0,
  violations: [],
  stage2Done: false,
  stage2Found: 0,
  s2: { visited: [SCENE_ZONES[0].id], cordon: false, recAt: null, seized: [], overview: [] },
  s3: { assigned: {}, decision: false, sentAt: null, done: false },
};

function load(): RouteState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      // Avvalgi versiyada ish tanlanmasdan boshlangan progress — JK 164 deb hisoblaymiz
      const caseId = saved.caseId ?? (saved.registered || saved.maxStage > 1 || saved.priority?.length ? 'jk164' : null);
      const s2: Stage2State = { ...INITIAL_ROUTE.s2, ...saved.s2 };
      // Voqea joyi qayta tuzilgan (zonalar/dalillar o'zgargan) bo'lsa — eski 2-bosqich natijalari tozalanadi
      const zoneOf = new Map(SCENE_ZONES.flatMap((z) => z.evidence.map((e) => [e.id, z.id] as const)));
      const zoneIds = SCENE_ZONES.map((z) => z.id);
      const stale = s2.seized.some((i) => zoneOf.get(i.id) !== i.zoneId) || s2.visited.some((v) => !zoneIds.includes(v));
      const base = { ...INITIAL_ROUTE, ...saved, caseId, s3: { ...INITIAL_ROUTE.s3, ...saved.s3 } };
      return stale ? { ...base, s2: INITIAL_ROUTE.s2, stage2Done: false, stage2Found: 0 } : { ...base, s2 };
    }
  } catch {
    /* localStorage yo'q bo'lishi mumkin */
  }
  return INITIAL_ROUTE;
}

export function useRouteStore() {
  const [route, setRoute] = useState<RouteState>(load);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(route));
    } catch {
      /* e'tiborsiz */
    }
  }, [route]);

  const patch = useCallback((p: Partial<RouteState> | ((r: RouteState) => Partial<RouteState>)) => {
    setRoute((r) => ({ ...r, ...(typeof p === 'function' ? p(r) : p) }));
  }, []);

  const addViolation = useCallback((v: RouteViolation) => {
    setRoute((r) => (r.violations.some((x) => x.id === v.id) ? r : { ...r, violations: [...r.violations, v] }));
  }, []);

  const goStage = useCallback((stage: number) => {
    setRoute((r) => ({ ...r, stage, maxStage: Math.max(r.maxStage, stage) }));
    try {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      /* e'tiborsiz */
    }
  }, []);

  const reset = useCallback(() => setRoute(INITIAL_ROUTE), []);

  return { route, patch, addViolation, goStage, reset };
}

export type RouteStore = ReturnType<typeof useRouteStore>;
