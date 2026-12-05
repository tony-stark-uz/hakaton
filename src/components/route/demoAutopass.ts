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
import { DETAIN_ACTS, DETAIN_TERMS, FORMAL_TOPICS, GROUNDS, PERSONS, PRE_ACTIONS, SHOW_EVIDENCE, formalQA } from './stage5Data';
import { factUnlocked, narrativeFacts } from './stage5Engine';
import { buildP5Sample } from './stage5Protocol';
import type { ChatTurn, ExpertiseId, FactBin, PersonId, RouteState, S5Person, SeizedItem, Stage5State, Stage6State } from './routeStore';
import { DAY_MS } from './stage3Data';
import { availableEvidence } from './stage5Engine';
import { ANNOUNCE_ACTS, PETITIONS, QUALS, TANISH_ACTS, chargeEvidence, confessedInStage5, needed6, neutral6, valid6 } from './stage6Data';
import { S6_DOCS, runDocChecks, type S6Ctx } from './stage6Docs';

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
  if (r.stage === 5) {
    let s5: Stage5State = { ...r.s5, detainEvent: true, det: idealDet(), active: null };
    (['guvoh', 'jabrlanuvchi', 'gumon'] as const).forEach((pid) => {
      const p = idealInterrogation(s5.persons[pid], pid);
      const fields = buildP5Sample({ pid, student, person: p });
      s5 = { ...s5, persons: { ...s5.persons, [pid]: { ...p, finished: true, doc: { fields, attempts: 1, lastScore: 100, accepted: true } } } };
    });
    return { patch: { s5: { ...s5, done: true }, violations: withoutStage(r, 5) }, next: ready.includes(6) ? 6 : null };
  }
  if (r.stage === 6) {
    // Barcha xulosalar kelgan, ayblanuvchi iqror qilgan, iltimoslar to'g'ri hal qilingan, uchala hujjat — namuna, prokuror tasdiqlagan
    const now = Date.now();
    const s3 = { ...r.s3, sentAt: Math.min(r.s3.sentAt ?? now, now - 31 * DAY_MS) };
    const base: RouteState = { ...r, s3 };
    const ctx: S6Ctx = { student, confession: true, alibiChecked: true, davo: true };
    const doc = (id: 'jalb' | 'ajratish' | 'xulosa') => {
      const fields = S6_DOCS[id].sample(ctx);
      return { fields, attempts: 1, lastScore: runDocChecks(fields, S6_DOCS[id].checks(ctx)).score, accepted: true };
    };
    const s6: Stage6State = {
      ...r.s6,
      ...idealCharge(base),
      qual: idealQual6(true),
      chargeDone: true,
      requal: false,
      jalb: doc('jalb'),
      ...idealAnnounce(base, now),
      announced: true,
      confession: true,
      split: 'ajratish',
      ajratish: doc('ajratish'),
      ...idealFamiliarize(),
      alibiChecked: true,
      familiarized: true,
      xulosa: doc('xulosa'),
      prosecutor: { status: 'approved', notes: 'Ayblov xulosasi tasdiqlanadi, jinoyat ishi sudga yuboriladi (demo).', source: 'local', gaps: [] },
      done: true,
    };
    return { patch: { s3, s6, violations: withoutStage(r, 6) }, next: ready.includes(7) ? 7 : null };
  }
  return null;
}

// ------------------------------------------------------------------ 6-bosqich yordamchilari

const idealCharge = (r: RouteState): Pick<Stage6State, 'evidence'> => ({ evidence: chargeEvidence(r, Date.now()).filter((e) => e.ok).map((e) => e.id) });
/** Kerakli belgilar, har biri birinchi mos dalil bilan (neytral belgi tanlanmaydi) */
const idealQual6 = (confession: boolean): Record<string, string[]> =>
  Object.fromEntries(QUALS.filter((f) => !neutral6(f) && needed6(f, confession)).map((f) => [f.id, [valid6(f).find((v) => v !== 'seyf') ?? valid6(f)[0]]]));
const idealAnnounce = (r: RouteState, now: number): Pick<Stage6State, 'acts' | 'presented'> => ({
  acts: ANNOUNCE_ACTS.filter((a) => a.ok).map((a) => a.id),
  presented: availableEvidence(r, now).slice(0, 2).map((e) => e.id),
});
const idealFamiliarize = (): Pick<Stage6State, 'tanish' | 'petitions'> => ({
  tanish: TANISH_ACTS.filter((a) => a.ok).map((a) => a.id),
  petitions: Object.fromEntries(PETITIONS.map((p) => [p.id, p.correct])),
});

// ------------------------------------------------------------------ 5-bosqich yordamchilari

const idealDet = (): Stage5State['det'] => ({
  grounds: GROUNDS.filter((g) => g.ok).map((g) => g.id),
  acts: DETAIN_ACTS.filter((a) => a.ok).map((a) => a.id),
  terms: Object.fromEntries(DETAIN_TERMS.map((t) => [t.id, t.correct])),
  done: true,
});

const idealPre = (pid: PersonId): Pick<S5Person, 'place' | 'pre'> => ({
  place: PERSONS[pid].places.find((x) => x.ok)!.id,
  pre: PRE_ACTIONS.filter((a) => a.rule[pid] === 'need').map((a) => a.id),
});

/** Ideal so'roq: tayyorgarlik, erkin hikoya, har bir fakt bo'yicha ochiq savol; gumon qilinuvchiga — ikki dalil */
function idealInterrogation(p: S5Person, pid: PersonId): S5Person {
  const meta = PERSONS[pid];
  const presented = pid === 'gumon' ? [...new Set([...p.presented, 'topilma', 'daktilo'])] : p.presented;
  const chat: ChatTurn[] = [...p.chat];
  // Rasmiy savollar: ochilishdagilari boshida, yakuniylari oxirida (so'ralmaganlari)
  const qa = formalQA(pid, false);
  const has = (id: string) => chat.some((t) => t.formal === id);
  const formalTurn = (x: { id: string; q: string; a: string }): ChatTurn => ({ q: x.q, a: x.a, light: 'green', formal: x.id, coach: 'Rasmiy savol.', law: FORMAL_TOPICS.find((t) => t.id === x.id)!.law });
  chat.unshift(...qa.open.filter((x) => !has(x.id)).map(formalTurn));
  presented
    .filter((id) => !p.presented.includes(id))
    .forEach((id) => {
      const e = SHOW_EVIDENCE.find((x) => x.id === id)!;
      chat.push({ q: `${e.title}: ${e.text}`, a: e.reply, light: 'green', ev: e.title.toLowerCase(), coach: 'Dalil ko‘rsatildi.', law: 'JPK 103' });
    });
  const revealed = new Set([...p.revealed, ...narrativeFacts(pid)]);
  meta.facts
    .filter((f) => !revealed.has(f.id) && factUnlocked(f, presented) && f.ask)
    .forEach((f) => {
      chat.push({ q: f.ask!, a: f.answer, light: 'green', coach: 'Ochiq, xolis savol.', law: 'JPK 101, 102' });
      revealed.add(f.id);
    });
  chat.push(...qa.close.filter((x) => !has(x.id)).map(formalTurn));
  return { ...p, ...idealPre(pid), preDone: true, narrative: true, chat, revealed: [...revealed], presented, silent: false };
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
  /** 5-bosqich: so'roqqa ideal tayyorgarlik (joy va harakatlar) */
  s5Pre: (r: RouteState, pid: PersonId): Partial<RouteState> => ({
    s5: { ...r.s5, persons: { ...r.s5.persons, [pid]: { ...r.s5.persons[pid], ...idealPre(pid) } } },
    violations: dropIds(r, (id) => id.startsWith(`s5-${pid}-pre-`) || id === `s5-${pid}-place`),
  }),
  /** 5-bosqich: barcha holatlarni ochuvchi ochiq savollar */
  s5Ask: (r: RouteState, pid: PersonId): Partial<RouteState> => ({
    s5: { ...r.s5, persons: { ...r.s5.persons, [pid]: idealInterrogation(r.s5.persons[pid], pid) } },
  }),
  /** 6-bosqich: maqbul dalillar va to'g'ri ayblov (tasdiqlash talabaga qoladi) */
  s6Charge: (r: RouteState): Partial<RouteState> => ({
    s6: { ...r.s6, ...idealCharge(r), qual: idealQual6(r.s6.confession || confessedInStage5(r)) },
    violations: dropIds(r, (id) => id.startsWith('s6-ev-') || id.startsWith('s6-q-') || id === 's6-requal'),
  }),
  /** 6-bosqich: ayblov e'lon qilish harakatlari va ko'rsatiladigan dalillar */
  s6Announce: (r: RouteState, now: number): Partial<RouteState> => ({
    s6: { ...r.s6, ...idealAnnounce(r, now) },
    violations: dropIds(r, (id) => id.startsWith('s6-ann-')),
  }),
  /** 6-bosqich: sherik bo'yicha to'g'ri qaror (ajratish) */
  s6Split: (r: RouteState): Partial<RouteState> => ({ s6: { ...r.s6, split: 'ajratish' }, violations: dropIds(r, (id) => id === 's6-split') }),
  /** 6-bosqich: tanishtirish harakatlari va iltimoslar */
  s6Familiarize: (r: RouteState): Partial<RouteState> => ({
    s6: { ...r.s6, ...idealFamiliarize() },
    violations: dropIds(r, (id) => id.startsWith('s6-tan-') || id.startsWith('s6-pet-')),
  }),
  /** 5-bosqich: ushlab turish — asos, harakatlar, muddatlar */
  s5Detain: (r: RouteState): Partial<RouteState> => ({
    s5: { ...r.s5, det: { ...idealDet(), done: false } },
    violations: dropIds(r, (id) => id.startsWith('s5-det-')),
  }),
};
