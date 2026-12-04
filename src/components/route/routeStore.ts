// "Ish maydoni" — talabaning bitta jinoyat ishi (JK 164) bo'yicha yagona marshruti.
// Holat localStorage'da saqlanadi: sahifa yangilansa ham talaba o'z bosqichida qoladi.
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

/** 2-bosqich: ko'zdan kechirish bayonnomasi — 65-namuna blankasi maydonlari (talaba o'zi to'ldiradi) */
export interface Stage2Protocol {
  fields: Partial<Record<string, string>>;
  /** Tekshirishga yuborishlar soni (cheklanmagan) */
  attempts: number;
  /** Oxirgi tekshiruv natijasi, % */
  lastScore: number | null;
  accepted: boolean;
}

export const INITIAL_S2P: Stage2Protocol = { fields: {}, attempts: 0, lastScore: null, accepted: false };

export type ExpertiseId = 'daktilo' | 'biologik' | 'trasologik' | 'sovuqqurol' | 'kompyuter' | 'sudtibbiy' | 'xatshunoslik';

/** 3-bosqich: ekspertiza tayinlash to'g'risidagi qaror (talaba o'zi yozadi; qolgan turlar — avtomatik) */
export interface Stage3Decision {
  fields: Partial<Record<string, string>>;
  attempts: number;
  lastScore: number | null;
  accepted: boolean;
}

export const INITIAL_S3_DEC: Stage3Decision = { fields: {}, attempts: 0, lastScore: null, accepted: false };

/** 3-bosqich: ekspertizalar */
export interface Stage3State {
  /** dalil (yoki 'jabrlanuvchi') → tayinlangan ekspertizalar */
  assigned: Record<string, ExpertiseId[]>;
  /** Qaror qabul qilingan (talaba yozgani qabul qilindi) */
  decision: boolean;
  /** Saralash yakunlandi — endi qaror yoziladi */
  sorted: boolean;
  dec: Stage3Decision;
  sentAt: number | null;
  done: boolean;
  /** Xulosasi kelgani e'lon qilingan ekspertiza turlari */
  announced: ExpertiseId[];
  /** Talaba o'qigan (qo'ng'iroqchada belgilangan) */
  read: ExpertiseId[];
}

/** 4-bosqich: material faktlarini saralash qutilari */
export type FactBin = 'sabab' | 'asos' | 'ahamiyatsiz';
/** 4-bosqich: material bo'yicha qaror (JPK 330) */
export type OpeningDecision = 'qozgatish' | 'rad' | 'yuborish';

/** 4-bosqich: jinoyat ishini qo'zg'atish */
export interface Stage4State {
  /** fakt → talaba tanlagan quti */
  facts: Record<string, FactBin>;
  decision: OpeningDecision | null;
  /** Tahlil yakunlandi (1-qadam) */
  analysed: boolean;
  /** Bo'lim boshlig'ining qo'ng'irog'iga javob */
  ethics: 'comply' | 'wait' | 'refuse' | null;
  /** Kvalifikatsiya belgisi → bog'langan dalillar */
  qual: Record<string, string[]>;
  /** Birinchi kvalifikatsiya tasdiqlandi */
  qualDone: boolean;
  /** Kasalxonadan qo'ng'iroq bo'ldi (zarar miqdori ma'lum) */
  event: boolean;
  /** Qayta kvalifikatsiya tasdiqlandi (2-qadam yakuni) */
  requalDone: boolean;
  dec: Stage3Decision;
  prosecutor: { status: 'none' | 'approved' | 'returned'; notes: string; source?: 'ai' | 'local' };
  done: boolean;
}

export const INITIAL_S4: Stage4State = {
  facts: {},
  decision: null,
  analysed: false,
  ethics: null,
  qual: {},
  qualDone: false,
  event: false,
  requalDone: false,
  dec: { fields: {}, attempts: 0, lastScore: null, accepted: false },
  prosecutor: { status: 'none', notes: '' },
  done: false,
};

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
  /** 102 xabarining ro'yxat raqami (M0126294/2026-N); ro'yxatga olingunga qadar null */
  regNo: string | null;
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
  s2p: Stage2Protocol;
  s3: Stage3State;
  s4: Stage4State;
  /** Ish papkasidagi hujjatlar tartibi (talaba o'zi o'zgartiradi); bo'sh — xronologik */
  folderOrder: string[];
}

const KEY = 'epoligon-route-164-v1';

export const INITIAL_ROUTE: RouteState = {
  caseId: null,
  stage: 1,
  maxStage: 1,
  registered: false,
  regNo: null,
  priority: [],
  team: [],
  kit: [],
  departedAt: null,
  minutes: 0,
  violations: [],
  stage2Done: false,
  stage2Found: 0,
  s2: { visited: [SCENE_ZONES[0].id], cordon: false, recAt: null, seized: [], overview: [] },
  s2p: INITIAL_S2P,
  s3: { assigned: {}, decision: false, sorted: false, dec: INITIAL_S3_DEC, sentAt: null, done: false, announced: [], read: [] },
  s4: INITIAL_S4,
  folderOrder: [],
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
      const base = { ...INITIAL_ROUTE, ...saved, caseId, s2p: saved.s2p?.fields ? { ...INITIAL_S2P, ...saved.s2p } : INITIAL_S2P, s3: { ...INITIAL_ROUTE.s3, ...saved.s3, dec: { ...INITIAL_S3_DEC, ...saved.s3?.dec } },
        s4: { ...INITIAL_S4, ...saved.s4, dec: { ...INITIAL_S4.dec, ...saved.s4?.dec }, prosecutor: { ...INITIAL_S4.prosecutor, ...saved.s4?.prosecutor } } };
      return stale ? { ...base, s2: INITIAL_ROUTE.s2, s2p: INITIAL_S2P, stage2Done: false, stage2Found: 0 } : { ...base, s2 };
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
