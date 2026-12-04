// Faqat DEMO-hisob uchun: joriy bosqichni bir bosishda "ideal tergovchi" sifatida o'tkazish (taqdimot uchun).
// Har bir bosqich holati o'sha bosqich komponentlari yozadigan shaklda to'ldiriladi; shu bosqich xatolari tozalanadi.
import { FIRST_ACTIONS, KIT, TEAM, nextRegNo } from './stage1Data';
import { SCENE_ZONES } from './stage2Data';
import { PLAN_ROOMS } from './ScenePlan';
import { PLANS, VICTIM_ID } from './stage3Data';
import { buildSample, protocolCtx } from './stage2Protocol';
import { buildQarorSample, mainType, qarorCtx } from './stage3Qaror';
import { FACTS, QUAL_FEATURES } from './stage4Data';
import { buildQ4Sample } from './stage4Qaror';
import type { ExpertiseId, FactBin, RouteState, SeizedItem } from './routeStore';

export interface DemoStep {
  patch: Partial<RouteState>;
  /** Keyingi bosqich (null — shu bosqichda qolinadi) */
  next: number | null;
}

const withoutStage = (r: RouteState, stage: number) => r.violations.filter((v) => v.stage !== stage);

export function demoCompleteStage(r: RouteState, student: string, ready: number[]): DemoStep | null {
  if (r.stage === 1) {
    return {
      patch: {
        registered: true,
        regNo: r.regNo ?? nextRegNo(),
        priority: FIRST_ACTIONS.map((a) => a.id),
        team: TEAM.filter((t) => t.needed).map((t) => t.id),
        kit: KIT.filter((k) => k.needed).map((k) => k.id),
        departedAt: Date.now(),
        minutes: 2 + 6 + 14,
        violations: withoutStage(r, 1),
      },
      next: 2,
    };
  }

  if (r.stage === 2) {
    const kit = r.kit;
    const seized = withPlan(idealSeized(r));
    const zones = SCENE_ZONES.map((z) => z.id);
    const s2 = { visited: zones, cordon: true, recAt: kit.includes('video') ? Date.now() : null, seized, overview: zones };
    const draft: RouteState = { ...r, s2 };
    const sample = buildSample(protocolCtx(draft, student));
    return {
      patch: {
        s2,
        stage2Done: true,
        stage2Found: seized.length,
        s2p: { fields: sample, attempts: 1, lastScore: 100, accepted: true },
        violations: withoutStage(r, 2),
      },
      next: ready.includes(3) ? 3 : null,
    };
  }

  if (r.stage === 3) {
    const assigned: Record<string, ExpertiseId[]> = { [VICTIM_ID]: PLANS[VICTIM_ID].needed };
    r.s2.seized.filter((s) => s.sealed && PLANS[s.id]).forEach((s) => (assigned[s.id] = PLANS[s.id].needed));
    // Qaror — namuna asosida (talaba yozadigan asosiy tur), qabul qilingan
    const draft: RouteState = { ...r, s3: { ...r.s3, assigned } };
    const type = mainType(draft);
    const fields = type ? buildQarorSample(qarorCtx(draft, student, type)) : {};
    return {
      patch: {
        s3: { ...r.s3, assigned, decision: true, sorted: true, dec: { fields, attempts: 1, lastScore: 100, accepted: true }, sentAt: Date.now(), done: true },
        violations: withoutStage(r, 3),
      },
      next: ready.includes(4) ? 4 : null,
    };
  }

  if (r.stage === 4) {
    const fields = buildQ4Sample({ student, regNo: r.regNo ?? 'M0126294/2026-1' });
    return {
      patch: {
        s4: {
          ...r.s4,
          facts: idealFacts(),
          decision: 'qozgatish',
          analysed: true,
          ethics: 'refuse',
          qual: idealQual(true),
          qualDone: true,
          event: true,
          requalDone: true,
          dec: { fields, attempts: 1, lastScore: 100, accepted: true },
          prosecutor: { status: 'approved', notes: 'Qaror qonuniy va asosli — tasdiqlanadi.', source: 'local' },
          done: true,
        },
        violations: withoutStage(r, 4),
      },
      next: ready.includes(5) ? 5 : null,
    };
  }
  return null;
}

// ------------------------------------------------------------------ bo'limlar bo'yicha demo (bo'limni alohida o'tkazish)

const dropIds = (r: RouteState, pred: (id: string) => boolean) => r.violations.filter((v) => !pred(v.id));

/** 4-bosqich: faktlar to'g'ri qutilarda */
const idealFacts = (): Record<string, FactBin> => Object.fromEntries(FACTS.map((f) => [f.id, f.bin]));
/** 4-bosqich: kerakli belgilar, har biri birinchi mos dalil bilan */
const idealQual = (post: boolean): Record<string, string[]> =>
  Object.fromEntries(QUAL_FEATURES.filter((f) => f.need === 'pre' || (post && f.need === 'post')).map((f) => [f.id, [f.valid.find((v) => v !== 'seyf') ?? f.valid[0]]]));

/** Ideal tergovchi oladigan dalillar: suratga olingan, to'g'ri qadoqlangan, muhrlangan (sxemadagi joyi saqlanadi) */
function idealSeized(r: RouteState): SeizedItem[] {
  const kit = r.kit;
  const hasUV = kit.includes('uv');
  let no = 0;
  return SCENE_ZONES.flatMap((z) =>
    z.evidence
      .filter((e) => !e.distractor && (!e.uvOnly || hasUV))
      .map((e) => ({
        id: e.id,
        zoneId: z.id,
        no: ++no,
        photographed: kit.includes('belgilar'),
        pkg: kit.includes('qadoq') ? e.pkg : kit.includes('polietilen') ? 'polietilen' : undefined,
        sealed: kit.includes('qadoq') || kit.includes('polietilen'),
        plan: r.s2.seized.find((x) => x.id === e.id)?.plan,
      }))
  );
}

/** Sxemada har bir dalil o'z xonasi ichida, bir-biriga tegmaydigan nuqtada */
function withPlan(items: SeizedItem[]): SeizedItem[] {
  return items.map((it) => {
    const same = items.filter((x) => x.zoneId === it.zoneId);
    const i = same.findIndex((x) => x.id === it.id);
    const room = PLAN_ROOMS[it.zoneId];
    return { ...it, plan: { x: room.x + room.w * ((i + 1) / (same.length + 1)), y: room.y + room.h / 2 } };
  });
}

export const demoSection = {
  /** 1-bosqich: 102 xabarini ro'yxatga olish */
  s1Call: (r: RouteState): Partial<RouteState> => ({ registered: true, regNo: r.regNo ?? nextRegNo(), violations: dropIds(r, (id) => id === 's1-reg') }),
  /** 1-bosqich: birinchi harakatlar tartibi */
  s1Priority: (r: RouteState): Partial<RouteState> => ({
    priority: FIRST_ACTIONS.map((a) => a.id),
    violations: dropIds(r, (id) => id === 's1-life' || id === 's1-cordon'),
  }),
  /** 1-bosqich: guruh tarkibi */
  s1Team: (r: RouteState): Partial<RouteState> => ({
    team: TEAM.filter((t) => t.needed).map((t) => t.id),
    violations: dropIds(r, (id) => id.startsWith('s1-team-') || id.startsWith('s1-extra-')),
  }),
  /** 1-bosqich: jihozlar */
  s1Kit: (r: RouteState): Partial<RouteState> => ({
    kit: KIT.filter((k) => k.needed).map((k) => k.id),
    violations: dropIds(r, (id) => id.startsWith('s1-kit')),
  }),
  /** 2-bosqich: qo'riqlash, video va statik bosqich (barcha xonalar umumiy suratda) */
  s2Static: (r: RouteState): Partial<RouteState> => {
    const zones = SCENE_ZONES.map((z) => z.id);
    return {
      s2: { ...r.s2, cordon: true, recAt: r.s2.recAt ?? (r.kit.includes('video') ? Date.now() : null), overview: zones, visited: zones },
      violations: dropIds(r, (id) => id === 's2-cordon' || id === 's2-rec' || id.startsWith('s2-static-')),
    };
  },
  /** 2-bosqich: dinamik bosqich — barcha dalillar topiladi, suratga olinadi, qadoqlanadi va muhrlanadi */
  s2Seize: (r: RouteState): Partial<RouteState> => {
    const base = demoSection.s2Static(r);
    const seized = idealSeized(r);
    return { s2: { ...base.s2!, seized }, stage2Found: seized.length, violations: withoutStage(r, 2) };
  },
  /** 2-bosqich: sxema — har bir olingan dalil to'g'ri xonaga */
  s2Plan: (r: RouteState): Partial<RouteState> => ({ s2: { ...r.s2, seized: withPlan(r.s2.seized) } }),
  /** 3-bosqich: saralash — kerakli ekspertizalar */
  s3Sort: (r: RouteState): Partial<RouteState> => {
    const assigned: Record<string, ExpertiseId[]> = { [VICTIM_ID]: PLANS[VICTIM_ID].needed };
    r.s2.seized.filter((x) => x.sealed && PLANS[x.id]).forEach((x) => (assigned[x.id] = PLANS[x.id].needed));
    return { s3: { ...r.s3, assigned, sorted: true }, violations: withoutStage(r, 3) };
  },
  /** 4-bosqich: faktlar qutilarga ajratiladi, qaror turi tanlanadi (bosim qo'ng'irog'i talabaga qoladi) */
  s4Analysis: (r: RouteState): Partial<RouteState> => ({
    s4: { ...r.s4, facts: idealFacts(), decision: 'qozgatish' },
    violations: dropIds(r, (id) => id.startsWith('s4-fact-') || id === 's4-decision'),
  }),
  /** 4-bosqich: joriy bosqichga mos to'g'ri kvalifikatsiya (kasalxona xabaridan keyin — 4-qism «a») */
  s4Qual: (r: RouteState): Partial<RouteState> => ({
    s4: { ...r.s4, qual: idealQual(r.s4.event) },
    violations: dropIds(r, (id) => id.startsWith('s4-q-') || id === 's4-requal'),
  }),
};
