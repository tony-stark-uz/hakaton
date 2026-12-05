// 6-bosqich: ayblov va ayblov xulosasi.
// 1) Ayblov — dalillarni tanlash (JPK 81), kvalifikatsiya, «Ayblanuvchi tariqasida jalb qilish to'g'risida qaror» (JPK 361).
// 2) E'lon va so'roq — ayblov e'lon qilish tartibi, dalillar ko'rsatish (JPK 103), ayblanuvchini so'roq qilish (JPK 109–110).
//    Yangi fakt (sherik bilan kelishuv) chiqsa — ayblovni to'ldirish (JPK 362) va qarorni qayta rasmiylashtirish.
// 3) Sherik — Javlon bo'yicha qaror va «Materiallarni alohida ish yuritishga ajratish to'g'risida qaror» (JPK 332).
// 4) Tanishtirish — barcha ekspertiza xulosalari kelgach; tanishtirish harakatlari va iltimoslar (JPK 375–378).
// 5) Ayblov xulosasi (JPK 379–380) → prokuror (JPK 381, 384–385): tergov bo'shlig'i bo'lsa — qo'shimcha tergovga qaytaradi.
// Qaror/kvalifikatsiya/protsedura xatolari ball oladi; hujjat matnidagi xatolar — yo'q (egasining qarori, 4-bosqichdagidek).
import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  FastForward,
  FileSearch,
  Gavel,
  Hourglass,
  Link2,
  Loader2,
  MessageSquareText,
  Scale,
  ShieldCheck,
  Split,
  UserRound,
  Users,
} from 'lucide-react';
import { useCurrentUser } from '../../auth/authStore';
import type { RouteState, RouteStore, RouteViolation, S6Gap, Stage3Decision, Stage6State } from './routeStore';
import { CORRECT_FORMULA, featureLabel, formula } from './stage4Data';
import { PERSONS } from './stage5Data';
import { availableEvidence } from './stage5Engine';
import { DAY_MS } from './stage3Data';
import {
  ALIBI_TEXT,
  ANNOUNCE_ACTS,
  GAP_TEXT,
  JAVLON,
  MIN_PRESENT,
  PETITIONS,
  PETITION_LABEL,
  PETITION_LAW,
  QUALS,
  SPLIT_OPTIONS,
  TANISH_ACTS,
  accusedAnswer,
  chargeEvidence,
  confessedInStage5,
  indictmentGaps,
  needed6,
  neutral6,
  pendingExpertise,
  qualEvidence6,
  supported6,
  why6,
} from './stage6Data';
import { S6_DOCS, assembleDocText, runDocChecks, s6Facts, type DocFields, type S6Ctx } from './stage6Docs';
import { Stage6DocEditor, type InfoTab } from './Stage6DocEditor';
import { FileIntoCase, caseMaterials } from './FileIntoCase';
import { DemoSkip } from './DemoSkip';
import { demoSection } from './demoAutopass';
import { mmss, saidaSay, useNow } from './expertiseClock';
import { playError, playSuccess } from './sfx';
import { SCENE_CASE } from './stage2Data';

const STEPS = ['Ayblov', 'E’lon va so‘roq', 'Sherik', 'Tanishtirish', 'Ayblov xulosasi'];

/** Joriy qadam (1–5) — holatdan hisoblanadi */
export function stage6Step(s6: Stage6State): number {
  if (!s6.chargeDone || s6.requal || !s6.jalb.accepted) return 1;
  if (!s6.announced) return 2;
  if (!s6.split || !s6.ajratish.accepted) return 3;
  if (!s6.familiarized) return 4;
  return 5;
}

/** Kvalifikatsiya xatolari (5-bosqichdagi iqror bo'lsa — guruh belgisi ham talab qilinadi) */
function evalQual6(qual: Record<string, string[]>, confession: boolean, requal: boolean): RouteViolation[] {
  const out: RouteViolation[] = [];
  for (const f of QUALS) {
    if (neutral6(f)) continue;
    const linked = qual[f.id];
    const chosen = Boolean(linked);
    const sup = chosen && supported6(f, linked);
    const need = needed6(f, confession);
    if (need && !sup)
      out.push(
        requal && f.id === 'q2b'
          ? { id: 's6-requal', stage: 6, cost: 5, text: 'Yangi fakt (sherik bilan oldindan kelishuv) ayblovga kiritilmadi — ayblov to‘ldirilmadi.', law: 'JPK 362-modda' }
          : { id: `s6-q-miss-${f.id}`, stage: 6, cost: 5, text: `Ayblovda «${featureLabel(f)}» belgisi ${chosen ? 'mos dalil bilan tasdiqlanmadi' : 'ko‘rsatilmadi'}.`, law: 'JK 164-modda' }
      );
    if (!need && chosen && !sup) out.push({ id: `s6-q-over-${f.id}`, stage: 6, cost: 5, text: `«${featureLabel(f)}» belgisi dalillar bilan tasdiqlanmaydi — ortiqcha ayblov.`, law: 'JK 164-modda' });
  }
  return out;
}

const Card: React.FC<{ children: React.ReactNode; className?: string; label?: string }> = ({ children, className = '', label }) => (
  <section aria-label={label} className={`rounded-[28px] bg-ds-surface p-4 sm:p-5 space-y-3 ${className}`}>
    {children}
  </section>
);

const Toggle: React.FC<{ on: boolean; onClick: () => void; disabled?: boolean; title: string; sub?: string; tone?: 'ok' | 'bad' | null }> = ({ on, onClick, disabled, title, sub, tone }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    aria-pressed={on}
    className={`w-full text-left rounded-2xl border-2 p-3 transition-colors ${disabled ? 'cursor-default' : 'cursor-pointer'} ${
      tone === 'ok' ? 'border-ds-success/50 bg-ds-success/5' : tone === 'bad' ? 'border-ds-danger/50 bg-ds-danger/5' : on ? 'border-ds-accent bg-ds-accent/10' : 'border-ds-border hover:border-ds-border-strong'
    }`}
  >
    <div className="flex items-start gap-2.5">
      <span className={`mt-0.5 w-5 h-5 rounded-md border-2 shrink-0 flex items-center justify-center ${on ? 'bg-ds-accent border-ds-accent text-[#04121A]' : 'border-ds-border-strong'}`}>{on && <CheckCircle2 className="w-3.5 h-3.5" />}</span>
      <span className="min-w-0">
        <span className="block text-[13px] font-semibold text-ds-fg leading-snug">{title}</span>
        {sub && <span className="block text-xs text-ds-muted leading-snug mt-0.5">{sub}</span>}
      </span>
    </div>
  </button>
);

const PrimaryBtn: React.FC<{ onClick: () => void; disabled?: boolean; children: React.ReactNode }> = ({ onClick, disabled, children }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-ds-primary hover:bg-ds-primary-hover text-white font-bold text-sm cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
  >
    {children}
  </button>
);

const scrollTop = () => {
  try {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch {
    /* e'tiborsiz */
  }
};

export const Stage6Indictment: React.FC<{ store: RouteStore }> = ({ store }) => {
  const { route, patch, addViolation } = store;
  const s6 = route.s6;
  const user = useCurrentUser();
  const student = user ? `${user.lastName} ${user.firstName} ${user.middleName}`.trim() : 'Talaba';
  const step = stage6Step(s6);
  const already = confessedInStage5(route);
  const setS6 = (p: Partial<Stage6State> | ((s: Stage6State) => Partial<Stage6State>)) => patch((r) => ({ s6: { ...r.s6, ...(typeof p === 'function' ? p(r.s6) : p) } }));
  const docPatch = (key: 'jalb' | 'ajratish' | 'xulosa') => (fn: (d: Stage3Decision) => Stage3Decision) => patch((r) => ({ s6: { ...r.s6, [key]: fn(r.s6[key]) } }));

  // 5-bosqichda bosimsiz olingan iqror — sherik bilan kelishuv ayblovdan oldin ma'lum
  useEffect(() => {
    if (already && !s6.confession) setS6({ confession: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [already, s6.confession]);

  const pre = pendingExpertise(route, Date.now());
  const now = useNow(pre.length > 0);
  const pending = pendingExpertise(route, now);
  const ctx: S6Ctx = useMemo(
    () => ({ student, confession: s6.confession, alibiChecked: s6.alibiChecked, davo: s6.petitions.davo === 'qondirish' }),
    [student, s6.confession, s6.alibiChecked, s6.petitions.davo]
  );
  const facts = s6Facts(ctx);

  // Ishga tikish sahnasi — har qanday qadamdan (qadam almashganda ham yopilmasligi uchun shu yerda)
  const [filing, setFiling] = useState<{ title: string; extra?: string; done?: () => void } | null>(null);
  const fileDoc = (title: string, done?: () => void) => setFiling({ title, done });

  // ------------------------------------------------------------------ chap panel yorliqlari
  const evidence = chargeEvidence(route, now);
  const chosenEvidence = evidence.filter((e) => s6.evidence.includes(e.id));
  const infoTabs = (reminders: Array<{ k: string; v: string }>): InfoTab[] => [
    {
      id: 'ish',
      label: 'Ish',
      icon: ClipboardList,
      content: (
        <>
          {facts.map((f, i) => (
            <div key={i} className="rounded-2xl bg-white/[0.04] border border-white/10 px-3 py-2 text-[13px] text-white/85 leading-snug">
              {f}
            </div>
          ))}
        </>
      ),
    },
    {
      id: 'dalil',
      label: 'Dalillar',
      icon: FileSearch,
      content: (
        <>
          {(chosenEvidence.length ? chosenEvidence : evidence.filter((e) => e.ok)).map((e) => (
            <div key={e.id} className="rounded-2xl bg-white/[0.04] border border-white/10 px-3 py-2">
              <div className="text-[13px] font-semibold text-white/90">{e.title}</div>
              <div className="text-xs text-white/60 leading-snug">{e.sub}</div>
            </div>
          ))}
        </>
      ),
    },
    {
      id: 'kval',
      label: 'Kvalifikatsiya',
      icon: Scale,
      content: (
        <>
          <div className="rounded-2xl bg-white/[0.04] border border-white/10 px-3 py-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-ds-accent">Ayblov</div>
            <div className="text-[15px] font-bold text-white mt-0.5">{formula(s6.qual)}</div>
          </div>
          {QUALS.filter((f) => s6.qual[f.id]).map((f) => (
            <div key={f.id} className="rounded-2xl bg-white/[0.04] border border-white/10 px-3 py-2">
              <div className="text-xs font-mono text-ds-accent">{featureLabel(f)}</div>
              <div className="text-[13px] text-white/85 leading-snug">{f.title}</div>
            </div>
          ))}
        </>
      ),
    },
    {
      id: 'jpk',
      label: 'JPK',
      icon: BookOpen,
      content: (
        <>
          {reminders.map((r) => (
            <div key={r.k} className="rounded-2xl bg-white/[0.04] border border-white/10 px-3 py-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-ds-accent">{r.k}</div>
              <div className="text-[13px] leading-snug text-white/85 mt-0.5">{r.v}</div>
            </div>
          ))}
        </>
      ),
    },
  ];

  // ------------------------------------------------------------------ 1. Ayblov
  const toggleEvidence = (id: string) => {
    if (s6.chargeDone) return;
    setS6((s) => ({ evidence: s.evidence.includes(id) ? s.evidence.filter((x) => x !== id) : [...s.evidence, id] }));
  };
  const qualLocked = s6.chargeDone && !s6.requal;
  const qEvidence = qualEvidence6(s6.confession);
  const toggleFeature = (id: string) => {
    if (qualLocked) return;
    setS6((s) => {
      const qual = { ...s.qual };
      if (qual[id]) delete qual[id];
      else qual[id] = [];
      return { qual };
    });
  };
  const toggleLink = (fid: string, eid: string) => {
    if (qualLocked) return;
    setS6((s) => {
      const cur = s.qual[fid] ?? [];
      return { qual: { ...s.qual, [fid]: cur.includes(eid) ? cur.filter((x) => x !== eid) : [...cur, eid] } };
    });
  };
  const chosenQual = Object.keys(s6.qual);
  const unlinked = chosenQual.filter((id) => !(s6.qual[id] ?? []).length);
  const canConfirm = (s6.requal || s6.evidence.length > 0) && chosenQual.length > 0 && unlinked.length === 0;

  const confirmCharge = () => {
    const vs: RouteViolation[] = [];
    if (!s6.requal) {
      chosenEvidence
        .filter((e) => !e.ok)
        .forEach((e) => vs.push({ id: `s6-ev-${e.id}`, stage: 6, cost: 5, text: `«${e.title}» ayblovga asos qilindi. ${e.why}`, law: e.law }));
      const objective = chosenEvidence.filter((e) => e.ok && e.objective).length;
      if (objective < 2) vs.push({ id: 's6-ev-few', stage: 6, cost: 5, text: 'Ayblov kamida ikkita ob’ektiv dalil (ekspertiza xulosasi, moddiy iz) bilan tasdiqlanmadi.', law: 'JPK 81, 361-moddalar' });
    }
    vs.push(...evalQual6(s6.qual, s6.confession, s6.requal));
    vs.forEach(addViolation);
    if (vs.length) playError();
    else playSuccess();
    saidaSay(
      vs.length
        ? `Ayblovda kamchiliklar bor — pastdagi ro‘yxatni ko‘ring. To‘g‘ri kvalifikatsiya: ${CORRECT_FORMULA}${s6.confession ? ', guruh belgisi bilan' : ''}. Endi qarorni yozing.`
        : s6.requal
          ? 'Ayblov to‘ldirildi (JPK 362). Qarorni yangi holatlar bilan qayta rasmiylashtiring va ayblanuvchiga qayta e’lon qiling.'
          : 'Dalillar maqbul, kvalifikatsiya to‘g‘ri. Endi ayblanuvchi tariqasida jalb qilish to‘g‘risidagi qarorni yozing.',
      vs.length ? 'warn' : 'task'
    );
    setS6({ chargeDone: true, requal: false });
    scrollTop();
  };

  // ------------------------------------------------------------------ 2. E'lon va so'roq
  const showable = availableEvidence(route, now);
  const [answer, setAnswer] = useState<string | null>(null);
  const toggleAct = (id: string) => setS6((s) => ({ acts: s.acts.includes(id) ? s.acts.filter((x) => x !== id) : [...s.acts, id] }));
  const togglePresent = (id: string) => setS6((s) => ({ presented: s.presented.includes(id) ? s.presented.filter((x) => x !== id) : [...s.presented, id] }));
  const announce = () => {
    ANNOUNCE_ACTS.forEach((a) => {
      const on = s6.acts.includes(a.id);
      if (a.ok && !on) addViolation({ id: `s6-ann-miss-${a.id}`, stage: 6, cost: 3, text: `Ayblov e’lon qilishda «${a.title}» bajarilmadi. ${a.why}`, law: a.law });
      if (!a.ok && on) addViolation({ id: `s6-ann-${a.id}`, stage: 6, cost: a.cost ?? 5, text: `«${a.title}» — xato. ${a.why}`, law: a.law });
    });
    const tainted = s6.acts.includes('vada');
    const confession = already || (!tainted && s6.acts.includes('advokat') && s6.presented.length >= MIN_PRESENT);
    const text = accusedAnswer({ confession, tainted, already });
    setAnswer(text);
    const needRequal = confession && !(s6.qual.q2b && supported6(QUALS.find((f) => f.id === 'q2b')!, s6.qual.q2b));
    patch((r) => ({
      s6: { ...r.s6, announced: true, confession, ...(needRequal ? { requal: true, jalb: { ...r.s6.jalb, accepted: false } } : {}) },
    }));
    if (confession && !already) playSuccess();
    if (!confession) playError();
    if (needRequal) saidaSay('Yangi fakt: jinoyat sherik bilan oldindan til biriktirib sodir etilgan. Ayblovni to‘ldiring (JPK 362) — kvalifikatsiyaga guruh belgisini dalil bilan qo‘shing va qarorni qayta rasmiylashtiring.', 'news');
    else if (!confession) saidaSay(tainted ? 'Va’da evaziga ko‘rsatma olish taqiqlangan (JPK 88). Ayblanuvchi gapirmadi — sherik masalasi ochiq qoldi.' : 'Ayblanuvchi tan olmadi. Unga dalillarni ko‘rsatdingizmi (JPK 103)? Advokat ishtirok etdimi? Sherik masalasi ochiq qoldi.', 'warn');
    fileDoc('Ayblanuvchini so‘roq qilish bayonnomasi');
  };

  // ------------------------------------------------------------------ 3. Sherik
  const [splitPick, setSplitPick] = useState(s6.split);
  const confirmSplit = () => {
    const o = SPLIT_OPTIONS.find((x) => x.id === splitPick)!;
    if (!o.ok) {
      addViolation({ id: 's6-split', stage: 6, cost: o.cost, text: `«${o.title}» — noto‘g‘ri. ${o.why}`, law: o.law });
      playError();
      saidaSay(`${o.why} To‘g‘ri yo‘l — materiallarni alohida ish yuritishga ajratish (JPK 332). Qarorni yozing.`, 'warn');
    } else {
      playSuccess();
      saidaSay('To‘g‘ri: sherikka nisbatan materiallar ajratiladi, Karimov ishi kechiktirilmaydi. Endi ajratish to‘g‘risidagi qarorni yozing.', 'task');
    }
    setS6({ split: o.id });
    scrollTop();
  };

  // ------------------------------------------------------------------ 4. Tanishtirish
  const returned = s6.prosecutor.status === 'returned';
  const liveGaps = indictmentGaps(route);
  const openGaps = returned ? s6.prosecutor.gaps.filter((g) => liveGaps.includes(g)) : [];
  const reFamiliarize = Object.keys(s6.petitions).length === PETITIONS.length;
  const toggleTanish = (id: string) => setS6((s) => ({ tanish: s.tanish.includes(id) ? s.tanish.filter((x) => x !== id) : [...s.tanish, id] }));
  const setPetition = (id: string, a: 'qondirish' | 'rad') => setS6((s) => {
    const petitions = { ...s.petitions };
    if (petitions[id] === a) delete petitions[id];
    else petitions[id] = a;
    return { petitions };
  });
  const allPetitions = PETITIONS.every((p) => s6.petitions[p.id]);
  const finishTanish = () => {
    if (!reFamiliarize) {
      TANISH_ACTS.forEach((a) => {
        const on = s6.tanish.includes(a.id);
        if (a.ok && !on) addViolation({ id: `s6-tan-miss-${a.id}`, stage: 6, cost: 3, text: `Tanishtirishda «${a.title}» bajarilmadi. ${a.why}`, law: a.law });
        if (!a.ok && on) addViolation({ id: `s6-tan-${a.id}`, stage: 6, cost: 5, text: `«${a.title}» — xato. ${a.why}`, law: a.law });
      });
    }
    PETITIONS.forEach((p) => {
      if (s6.petitions[p.id] && s6.petitions[p.id] !== p.correct)
        addViolation({ id: `s6-pet-${p.id}`, stage: 6, cost: p.cost, text: `${p.from}ning iltimosi noto‘g‘ri hal qilindi («${PETITION_LABEL[s6.petitions[p.id]!]}»). ${p.why}`, law: PETITION_LAW });
    });
    const alibi = s6.alibiChecked || s6.petitions.alibi === 'qondirish';
    setS6({ familiarized: true, alibiChecked: alibi });
    playSuccess();
    if (s6.petitions.alibi === 'qondirish' && !s6.alibiChecked) saidaSay(`Iltimos qondirildi, guvoh so‘roq qilindi: ${ALIBI_TEXT} Yangi material bilan qayta tanishtirildi (JPK 378).`, 'news');
    else saidaSay('Tanishtirish yakunlandi. Endi ayblov xulosasini tuzing (JPK 379).', 'task');
    fileDoc(reFamiliarize ? 'Ish materiallari bilan qayta tanishtirish bayonnomasi' : 'Ish materiallari bilan tanishtirish bayonnomasi');
  };
  const doGap = (g: S6Gap) => {
    if (g === 'alibi') {
      setS6({ alibiChecked: true });
      playSuccess();
      saidaSay(`Qo‘shimcha tergov: ${ALIBI_TEXT}`, 'news');
    } else {
      setS6({ announced: false, acts: [], presented: [] });
      setAnswer(null);
      saidaSay('Ayblanuvchini qonuniy tartibda qayta so‘roq qiling: advokat ishtirokida, dalillarni ko‘rsatib (JPK 103), va’da va bosimsiz (JPK 88).', 'task');
      scrollTop();
    }
  };
  const speedUp = () => patch((r) => ({ s3: { ...r.s3, sentAt: (r.s3.sentAt ?? Date.now()) - 31 * DAY_MS } }));

  // ------------------------------------------------------------------ 5. Prokuror
  const [reviewing, setReviewing] = useState(false);
  const sendToProsecutor = async () => {
    const gaps = indictmentGaps(route);
    if (gaps.length) {
      gaps.forEach((g) => addViolation({ id: `s6-ret-${g}`, stage: 6, cost: 5, text: `Prokuror ishni qo‘shimcha tergovga qaytardi: ${GAP_TEXT[g].title}.`, law: GAP_TEXT[g].law }));
      playError();
      patch((r) => ({
        s6: {
          ...r.s6,
          xulosa: { ...r.s6.xulosa, accepted: false },
          familiarized: false,
          prosecutor: { status: 'returned', source: 'local', gaps, notes: `Jinoyat ishi qo‘shimcha tergov uchun qaytarildi (JPK 385).\n${gaps.map((g) => `• ${GAP_TEXT[g].title}. Topshiriq: ${GAP_TEXT[g].task}.`).join('\n')}` },
        },
      }));
      saidaSay('Prokuror ishni qo‘shimcha tergovga qaytardi. Topshiriqlarni bajaring, materiallar bilan qayta tanishtiring va ayblov xulosasini yangilang.', 'warn');
      scrollTop();
      return;
    }
    setReviewing(true);
    const spec = S6_DOCS.xulosa;
    const r = runDocChecks(s6.xulosa.fields as DocFields, spec.checks(ctx));
    let result: { approved: boolean; resolution: string; notes: string; source: 'ai' | 'local' };
    try {
      const ctrl = new AbortController();
      const timer = window.setTimeout(() => ctrl.abort(), 25000);
      const res = await fetch('/api/prosecutor/indictment-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: ctrl.signal,
        body: JSON.stringify({ engine: 'claude', text: assembleDocText(spec, s6.xulosa.fields as DocFields), expected: CORRECT_FORMULA, facts, localScore: r.score }),
      });
      window.clearTimeout(timer);
      const data = await res.json();
      if (!res.ok || data.useFallback || typeof data.approved !== 'boolean') throw new Error('fallback');
      result = { approved: data.approved, resolution: String(data.resolution || ''), notes: String(data.notes || ''), source: 'ai' };
    } catch {
      const minor = r.outcomes.filter((o) => !o.passed).map((o) => `${o.label} (${o.norm})`);
      result = {
        approved: r.accepted,
        resolution: r.accepted ? 'Ayblov xulosasi tasdiqlanadi, jinoyat ishi sudga yuboriladi (JPK 385, 388).' : 'Ayblov xulosasi qayta tuzish uchun qaytariladi.',
        notes: minor.slice(0, 3).join('\n') || 'Jiddiy kamchilik yo‘q.',
        source: 'local',
      };
    }
    setReviewing(false);
    if (result.approved) {
      playSuccess();
      setS6({ prosecutor: { status: 'approved', notes: `${result.resolution}\n${result.notes}`.trim(), source: result.source, gaps: [] } });
      fileDoc('Ayblov xulosasi', () => {
        setS6({ done: true });
        saidaSay(`Ayblov xulosasi tasdiqlandi, № ${SCENE_CASE.caseNumber} jinoyat ishi sudga yuboriladi. Keyingi bosqich — sud muhokamasi.`, 'news');
      });
    } else {
      playError();
      patch((st) => ({ s6: { ...st.s6, xulosa: { ...st.s6.xulosa, accepted: false }, prosecutor: { status: 'returned', notes: `${result.resolution}\n${result.notes}`.trim(), source: result.source, gaps: [] } } }));
      saidaSay('Prokuror ayblov xulosasini qaytardi. Eslatmalarni o‘qing, tuzating va qayta yuboring.', 'warn');
    }
  };

  const hint = [
    '',
    s6.requal ? 'Yangi fakt paydo bo‘ldi: ayblovni to‘ldiring va qarorni qayta rasmiylashtiring (JPK 362).' : !s6.chargeDone ? 'Ayblov uchun maqbul dalillarni tanlang va qilmishni kvalifikatsiya qiling.' : 'Ayblanuvchi tariqasida jalb qilish to‘g‘risidagi qarorni yozing.',
    'Ayblovni qonuniy tartibda e’lon qiling va ayblanuvchini so‘roq qiling.',
    !s6.split ? 'Sherik (Javlon) bo‘yicha protsessual qaror qabul qiling.' : 'Materiallarni ajratish to‘g‘risidagi qarorni yozing.',
    openGaps.length ? 'Prokuror ishni qaytardi: qo‘shimcha tergov topshiriqlarini bajaring.' : pending.length ? 'Ekspertiza xulosalari kelguncha tergov tamomlanmaydi.' : 'Ayblanuvchi, himoyachi va jabrlanuvchini ish materiallari bilan tanishtiring.',
    s6.done ? 'Ayblov xulosasi prokuror tomonidan tasdiqlandi.' : 'Ayblov xulosasini yozing, tekshiring va prokurorga yuboring.',
  ][step];

  const ProsecutorBanner = s6.prosecutor.status !== 'none' && (
    <motion.div
      key={`p-${s6.prosecutor.status}-${s6.xulosa.attempts}`}
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      aria-live="polite"
      className={`m-3 mb-0 rounded-2xl border px-4 py-3 text-sm ${s6.prosecutor.status === 'approved' ? 'border-ds-success/40 bg-ds-success/10' : 'border-ds-warning/50 bg-ds-warning/10'}`}
    >
      <div className={`flex items-center gap-2 font-semibold ${s6.prosecutor.status === 'approved' ? 'text-ds-success' : 'text-ds-warning'}`}>
        <Gavel className="w-4 h-4" /> Prokuror: {s6.prosecutor.status === 'approved' ? 'tasdiqlandi' : 'qaytarildi'}
        <span className="text-xs font-normal text-ds-muted">{s6.prosecutor.source === 'ai' ? 'AI prokuror' : 'lokal tekshiruv'}</span>
      </div>
      <div className="mt-1.5 text-ds-fg whitespace-pre-line text-[13px]">{s6.prosecutor.notes}</div>
    </motion.div>
  );

  return (
    <div className="space-y-4">
      <FileIntoCase
        open={Boolean(filing)}
        mode="sew"
        docTitle={filing?.title ?? ''}
        label={`№ ${SCENE_CASE.caseNumber}`}
        items={[...caseMaterials(route), ...(filing ? [filing.title] : [])]}
        onDone={() => {
          const done = filing?.done;
          setFiling(null);
          done?.();
        }}
      />

      <section className="rounded-[28px] bg-ds-surface px-5 py-3.5 flex flex-wrap items-center gap-x-4 gap-y-2 ds-rise">
        <ol className="flex flex-wrap items-center gap-1.5" aria-label="6-bosqich qadamlari">
          {STEPS.map((t, i) => {
            const n = i + 1;
            const done = n < step || (n === 5 && s6.done);
            const on = n === step && !done;
            return (
              <li key={t} className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[13px] font-semibold ${on ? 'bg-ds-accent/15 text-ds-fg' : done ? 'text-ds-success' : 'text-ds-muted'}`}>
                {done ? <CheckCircle2 className="w-3.5 h-3.5" /> : <span className={`w-4 h-4 rounded-full text-[10px] flex items-center justify-center ${on ? 'bg-ds-accent text-[#04121A]' : 'bg-ds-bg'}`}>{n}</span>}
                {t}
              </li>
            );
          })}
        </ol>
        <p className="text-[13px] text-ds-muted flex-1 min-w-[220px]">{hint}</p>
      </section>

      {/* ---------------- 1. Ayblov ---------------- */}
      {step === 1 && !s6.chargeDone && (
        <Card label="Ayblov uchun dalillar">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-ds-fg flex items-center gap-2">
              <FileSearch className="w-5 h-5 text-ds-accent" /> Ayblovni nimaga asoslaysiz?
            </h2>
            <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-ds-surface-2 text-ds-muted">JPK 81, 361</span>
            <span className="flex-1" />
            <DemoSkip label="Demo: ayblov" onClick={() => patch((r) => demoSection.s6Charge(r))} />
          </div>
          <p className="text-[13px] text-ds-muted">Faqat qonuniy yo‘l bilan olingan va qilmishga taalluqli ma’lumot dalil bo‘ladi. Ayblovga asos qilinadiganlarini belgilang.</p>
          <div className="grid md:grid-cols-2 gap-2">
            {evidence.map((e) => (
              <Toggle key={e.id} on={s6.evidence.includes(e.id)} onClick={() => toggleEvidence(e.id)} title={e.title} sub={e.sub} />
            ))}
          </div>
        </Card>
      )}

      {step === 1 && (!s6.chargeDone || s6.requal) && (
        <>
          <section className="rounded-[28px] p-5 text-white bg-[linear-gradient(140deg,#1E3A8A_0%,#2563EB_55%,#0891B2_100%)] ds-rise" aria-live="polite">
            <div className="flex flex-wrap items-center gap-2 text-xs text-blue-100">
              <Scale className="w-4 h-4" /> {s6.requal ? 'Ayblovni to‘ldirish · JPK 362' : 'Ayblov kvalifikatsiyasi'}
              {s6.requal && <span className="px-2 py-0.5 rounded-full bg-amber-400/25 text-amber-100 font-semibold">yangi fakt: sherik bilan kelishuv</span>}
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold mt-1 tracking-tight">{formula(s6.qual)}</div>
            <div className="text-[13px] text-blue-100/85 mt-1">Har bir belgi ishdagi dalil bilan tasdiqlanishi kerak. Eng og‘ir qism kvalifikatsiyani belgilaydi, qolganlari qarorda bayon qilinadi.</div>
          </section>
          <Card label="JK 164-modda belgilari">
            <div className="grid lg:grid-cols-2 gap-2">
              {QUALS.map((f) => {
                const linked = s6.qual[f.id];
                const on = Boolean(linked);
                return (
                  <div key={f.id} className={`rounded-2xl border p-2.5 transition-colors ${on ? 'border-ds-accent/60 bg-ds-accent/5' : 'border-ds-border'}`}>
                    <button type="button" onClick={() => toggleFeature(f.id)} aria-pressed={on} className="w-full flex items-start gap-2.5 text-left cursor-pointer">
                      <span className={`mt-0.5 w-5 h-5 rounded-md border-2 shrink-0 flex items-center justify-center ${on ? 'bg-ds-accent border-ds-accent text-[#04121A]' : 'border-ds-border-strong'}`}>{on && <CheckCircle2 className="w-3.5 h-3.5" />}</span>
                      <span className="min-w-0">
                        <span className="text-xs font-mono text-ds-accent">{featureLabel(f)}</span>
                        <span className="block text-[13px] text-ds-fg leading-snug">{f.title}</span>
                      </span>
                    </button>
                    <AnimatePresence initial={false}>
                      {on && (
                        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                          <div className="pt-2 pl-7 flex flex-wrap gap-1.5">
                            <span className="inline-flex items-center gap-1 text-xs text-ds-muted mr-1">
                              <Link2 className="w-3 h-3" /> Dalil:
                            </span>
                            {qEvidence.map((e) => {
                              const l = linked.includes(e.id);
                              return (
                                <button key={e.id} type="button" onClick={() => toggleLink(f.id, e.id)} aria-pressed={l} title={e.sub} className={`h-7 px-2.5 rounded-lg text-xs border cursor-pointer transition-colors ${l ? 'bg-ds-primary text-white border-ds-primary' : 'border-ds-border text-ds-muted hover:text-ds-fg'}`}>
                                  {e.title}
                                </button>
                              );
                            })}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-end gap-3 pt-1">
              <span className="text-[13px] text-ds-muted">
                {!s6.requal && !s6.evidence.length ? 'Avval dalillarni tanlang.' : unlinked.length ? `${unlinked.length} ta belgiga dalil bog‘lanmagan.` : ''}
              </span>
              <PrimaryBtn onClick={confirmCharge} disabled={!canConfirm}>
                <Scale className="w-4 h-4" /> {s6.requal ? 'To‘ldirilgan ayblovni tasdiqlash' : 'Ayblovni tasdiqlash'}
              </PrimaryBtn>
            </div>
          </Card>
        </>
      )}

      {step === 1 && s6.chargeDone && !s6.requal && (
        <>
          <details className="rounded-[28px] bg-ds-surface p-4 sm:p-5" open={!s6.jalb.attempts}>
            <summary className="cursor-pointer list-none flex flex-wrap items-center gap-2">
              <Scale className="w-5 h-5 text-ds-accent" />
              <span className="font-bold text-ds-fg">Ayblov natijasi</span>
              <span className="text-[13px] text-ds-muted">
                Sizniki: <b className="text-ds-fg">{formula(s6.qual)}</b> · to‘g‘ri: <b className="text-ds-success">{CORRECT_FORMULA}</b>
              </span>
            </summary>
            <ul className="mt-3 grid md:grid-cols-2 gap-1.5 text-[13px]">
              {QUALS.filter((f) => s6.qual[f.id] || needed6(f, s6.confession)).map((f) => {
                const sup = Boolean(s6.qual[f.id]) && supported6(f, s6.qual[f.id]);
                const ok = neutral6(f) || (needed6(f, s6.confession) ? sup : !s6.qual[f.id]);
                return (
                  <li key={f.id} className={`rounded-xl px-3 py-2 ${ok ? 'bg-ds-success/10' : 'bg-ds-danger/10'}`}>
                    <b className={ok ? 'text-ds-success' : 'text-ds-danger'}>{featureLabel(f)}</b> <span className="text-ds-muted">— {why6(f, s6.confession)}</span>
                  </li>
                );
              })}
            </ul>
          </details>
          <Stage6DocEditor
            spec={S6_DOCS.jalb}
            doc={s6.jalb}
            ctx={ctx}
            onDoc={docPatch('jalb')}
            tabs={infoTabs([
              { k: 'Asos', v: 'Shaxsning jinoyat sodir etganini ko‘rsatuvchi yetarli dalillar to‘plangandan keyin tergovchi uni ayblanuvchi tariqasida jalb qilish to‘g‘risida qaror chiqaradi (JPK 361).' },
              { k: 'Qaror mazmuni', v: 'Kim, qachon, qayerda, qanday usulda qilmish sodir etgani; dalillar; JK moddasi, qismi, bandi; ayblanuvchining F.I.Sh. va tug‘ilgan yili.' },
              { k: 'Himoya', v: 'Ayblov himoyachi ishtirokida e’lon qilinadi, huquqlar tushuntiriladi (JPK 46).' },
              { k: 'To‘ldirish', v: 'Yangi holatlar aniqlansa, ayblov o‘zgartiriladi yoki to‘ldiriladi va qayta e’lon qilinadi (JPK 362).' },
            ])}
            acceptedNote={s6.announced ? 'To‘ldirilgan ayblov qayta e’lon qilindi' : undefined}
            onAccepted={() => {
              fileDoc('Ayblanuvchi tariqasida jalb qilish to‘g‘risida qaror');
              saidaSay(s6.announced ? 'To‘ldirilgan ayblov qarori qabul qilindi va ayblanuvchiga qayta e’lon qilindi.' : 'Qaror tayyor. Endi ayblovni ayblanuvchiga qonuniy tartibda e’lon qiling va uni so‘roq qiling.', 'task');
            }}
          />
        </>
      )}

      {/* ---------------- 2. E'lon va so'roq ---------------- */}
      {step === 2 && (
        <>
          <Card label="Ayblov e’lon qilish">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-ds-fg flex items-center gap-2">
                <UserRound className="w-5 h-5 text-ds-accent" /> Ayblovni e’lon qilish va so‘roq · {PERSONS.gumon.fio}
              </h2>
              <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-ds-surface-2 text-ds-muted">JPK 46, 109–110, 361</span>
              <span className="flex-1" />
              <DemoSkip label="Demo: e’lon" onClick={() => patch((r) => demoSection.s6Announce(r, now))} />
            </div>
            <p className="text-[13px] text-ds-muted">Qaysi harakatlarni bajarasiz? Noto‘g‘ri harakatlar ham ro‘yxatda bor.</p>
            <div className="grid md:grid-cols-2 gap-2">
              {ANNOUNCE_ACTS.map((a) => (
                <Toggle key={a.id} on={s6.acts.includes(a.id)} onClick={() => toggleAct(a.id)} title={a.title} sub={a.law} />
              ))}
            </div>
          </Card>
          <Card label="Dalillarni ko‘rsatish">
            <h3 className="text-base font-bold text-ds-fg flex items-center gap-2">
              <FileSearch className="w-5 h-5 text-ds-accent" /> Ayblanuvchiga ko‘rsatiladigan dalillar <span className="text-xs font-mono text-ds-muted font-normal">JPK 103</span>
            </h3>
            {already && <p className="text-[13px] text-ds-success">5-bosqichdagi so‘roqda ayblanuvchi sherigini aytgan — bu ko‘rsatmani tasdiqlash so‘raladi.</p>}
            <div className="grid md:grid-cols-2 gap-2">
              {showable.map((e) => (
                <Toggle key={e.id} on={s6.presented.includes(e.id)} onClick={() => togglePresent(e.id)} title={e.title} sub={e.text} />
              ))}
              {!showable.length && <p className="text-[13px] text-ds-muted">Ko‘rsatish mumkin bo‘lgan dalillar yo‘q.</p>}
            </div>
            <div className="flex justify-end">
              <PrimaryBtn onClick={announce} disabled={!s6.acts.length}>
                <MessageSquareText className="w-4 h-4" /> E’lon qilish va so‘roq qilish
              </PrimaryBtn>
            </div>
          </Card>
        </>
      )}

      {/* ---------------- 3. Sherik ---------------- */}
      {step === 3 && answer && (
        <Card label="Ayblanuvchining ko‘rsatmasi" className="border border-ds-accent/30">
          <div className="text-xs font-bold uppercase tracking-wider text-ds-accent">Ayblanuvchi {PERSONS.gumon.short}</div>
          <p className="text-[14px] text-ds-fg leading-relaxed">«{answer}»</p>
        </Card>
      )}
      {step === 3 && !s6.split && (
        <Card label="Sherik bo‘yicha qaror">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-ds-fg flex items-center gap-2">
              <Users className="w-5 h-5 text-ds-accent" /> Sherik — «Javlon»
            </h2>
            <span className="flex-1" />
            <DemoSkip label="Demo: sherik" onClick={() => patch((r) => demoSection.s6Split(r))} />
          </div>
          <div className="rounded-2xl bg-ds-bg/60 border border-ds-border px-4 py-3 text-[13px] text-ds-fg space-y-1">
            {s6.confession ? (
              <>
                <div>
                  <b>{JAVLON.fio}</b>, {JAVLON.born}da tug‘ilgan; {JAVLON.car}.
                </div>
                <div className="text-ds-muted">{JAVLON.role}. Hozir: {JAVLON.where}.</div>
              </>
            ) : (
              <div className="text-ds-muted">Ayblanuvchi sherigini aytmadi. Ma’lum: 02:24 da Karimovning telefonidan «Javlon»ga qo‘ng‘iroq; guvoh kechqurun ko‘chada kumush «Cobalt»ni ko‘rgan. Pul solingan sumka topilmagan.</div>
            )}
          </div>
          <div className="grid md:grid-cols-2 gap-2">
            {SPLIT_OPTIONS.map((o) => (
              <Toggle key={o.id} on={splitPick === o.id} onClick={() => setSplitPick(splitPick === o.id ? null : o.id)} title={o.title} sub={o.law} />
            ))}
          </div>
          <div className="flex justify-end">
            <PrimaryBtn onClick={confirmSplit} disabled={!splitPick}>
              <Split className="w-4 h-4" /> Qarorni tasdiqlash
            </PrimaryBtn>
          </div>
        </Card>
      )}
      {step === 3 && s6.split && (
        <Stage6DocEditor
          spec={S6_DOCS.ajratish}
          doc={s6.ajratish}
          ctx={ctx}
          onDoc={docPatch('ajratish')}
          tabs={infoTabs([
            { k: 'Ajratish', v: 'Sheriklardan biriga nisbatan ish alohida yuritilishi mumkin, agar bu ish holatlarini har tomonlama va to‘liq tekshirishga xalal bermasa (JPK 332).' },
            { k: 'Qachon', v: 'Sherikning qayerdaligi noma’lum yoki u qochib yurgan bo‘lsa — boshqa ayblanuvchi ishini kechiktirmaslik uchun.' },
            { k: 'Mazmun', v: 'Sherikning roli va u haqidagi ma’lumotlar; ajratish asosi; qidiruv choralari; prokurorga nusxa.' },
          ])}
          onAccepted={() => {
            fileDoc('Materiallarni alohida ish yuritishga ajratish to‘g‘risida qaror');
            saidaSay('Sherik bo‘yicha materiallar ajratildi. Endi tergovni tamomlash va ish materiallari bilan tanishtirishga tayyorlaning.', 'task');
          }}
        />
      )}

      {/* ---------------- 4. Tanishtirish ---------------- */}
      {step === 4 && openGaps.length > 0 && (
        <Card label="Qo‘shimcha tergov" className="border-2 border-ds-warning/50">
          <h2 className="text-lg font-bold text-ds-fg flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-ds-warning" /> Qo‘shimcha tergov topshiriqlari
          </h2>
          <ul className="space-y-2">
            {openGaps.map((g) => (
              <li key={g} className="rounded-2xl border border-ds-border p-3 flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] text-ds-fg">{GAP_TEXT[g].title}</div>
                  <div className="text-xs font-mono text-ds-muted">{GAP_TEXT[g].law}</div>
                </div>
                <button type="button" onClick={() => doGap(g)} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-ds-warning text-white text-sm font-bold cursor-pointer hover:brightness-110">
                  <ArrowRight className="w-4 h-4" /> {GAP_TEXT[g].task}
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {step === 4 && pending.length > 0 && (
        <Card label="Ekspertiza xulosalari kutilmoqda">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-ds-fg flex items-center gap-2">
              <Hourglass className="w-5 h-5 text-ds-warning" /> Tergov hali tamomlanmagan
            </h2>
            <span className="flex-1" />
            <DemoSkip label="⏩ Tezlashtirish" onClick={speedUp} />
          </div>
          <p className="text-[13px] text-ds-muted">Barcha ekspertiza xulosalari ishga qo‘shilmaguncha ish materiallari bilan tanishtirib bo‘lmaydi (JPK 372, 375).</p>
          <ul className="grid sm:grid-cols-2 gap-2">
            {pending.map((a) => (
              <li key={a.type} className="rounded-2xl border border-ds-border px-3 py-2 flex items-center gap-2 text-[13px]">
                <FastForward className="w-4 h-4 text-ds-muted" />
                <span className="flex-1 text-ds-fg">{a.title}</span>
                <span className="font-mono text-ds-muted">
                  {a.daysLeft} kun · {mmss(a.msLeft)}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {step === 4 && !pending.length && !openGaps.length && (
        <>
          {!reFamiliarize && (
            <Card label="Tanishtirish">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold text-ds-fg flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-ds-accent" /> Ish materiallari bilan tanishtirish
                </h2>
                <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-ds-surface-2 text-ds-muted">JPK 375, 376</span>
                <span className="flex-1" />
                <DemoSkip label="Demo: tanishtirish" onClick={() => patch((r) => demoSection.s6Familiarize(r))} />
              </div>
              <div className="grid md:grid-cols-2 gap-2">
                {TANISH_ACTS.map((a) => (
                  <Toggle key={a.id} on={s6.tanish.includes(a.id)} onClick={() => toggleTanish(a.id)} title={a.title} sub={a.law} />
                ))}
              </div>
            </Card>
          )}
          <Card label="Iltimoslar">
            <h3 className="text-base font-bold text-ds-fg flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-ds-accent" /> {reFamiliarize ? 'Qayta tanishtirish' : 'Tanishtirish paytida bildirilgan iltimoslar'} <span className="text-xs font-mono text-ds-muted font-normal">{PETITION_LAW}</span>
            </h3>
            {reFamiliarize && <p className="text-[13px] text-ds-muted">Qo‘shimcha tergovdan keyin ayblanuvchi, himoyachi va jabrlanuvchi yangi materiallar bilan qayta tanishtiriladi (JPK 378).</p>}
            <ul className="space-y-2">
              {PETITIONS.map((p) => (
                <li key={p.id} className="rounded-2xl border border-ds-border p-3 space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-ds-accent">{p.from}</div>
                  <div className="text-[13px] text-ds-fg leading-snug">{p.text}</div>
                  <div className="flex gap-1.5">
                    {(['qondirish', 'rad'] as const).map((a) => (
                      <button
                        key={a}
                        type="button"
                        disabled={reFamiliarize}
                        onClick={() => setPetition(p.id, a)}
                        aria-pressed={s6.petitions[p.id] === a}
                        className={`h-8 px-3 rounded-lg text-[13px] font-semibold border transition-colors ${reFamiliarize ? 'cursor-default' : 'cursor-pointer'} ${
                          s6.petitions[p.id] === a ? (a === 'qondirish' ? 'bg-ds-success text-white border-ds-success' : 'bg-ds-danger text-white border-ds-danger') : 'border-ds-border text-ds-muted hover:text-ds-fg'
                        }`}
                      >
                        {PETITION_LABEL[a]}
                      </button>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
            <div className="flex justify-end">
              <PrimaryBtn onClick={finishTanish} disabled={!reFamiliarize && (!s6.tanish.length || !allPetitions)}>
                <BookOpen className="w-4 h-4" /> {reFamiliarize ? 'Qayta tanishtirishni yakunlash' : 'Tanishtirishni yakunlash'}
              </PrimaryBtn>
            </div>
          </Card>
        </>
      )}

      {/* ---------------- 5. Ayblov xulosasi ---------------- */}
      {step === 5 && (
        <Stage6DocEditor
          spec={S6_DOCS.xulosa}
          doc={s6.xulosa}
          ctx={ctx}
          onDoc={docPatch('xulosa')}
          sampleOpen={returned}
          banner={<AnimatePresence initial={false}>{ProsecutorBanner}</AnimatePresence>}
          acceptedNote={s6.prosecutor.status === 'approved' ? undefined : 'Rekvizitlar joyida. Endi «Prokurorga yuborish»'}
          tabs={infoTabs([
            { k: 'Ayblov xulosasi', v: 'Tergovchi dalillar yetarli deb topsa, ayblov xulosasini tuzadi: jinoyat mohiyati, vaqti, joyi, usuli, oqibati, dalillar, ayblanuvchining munosabati, himoya dalillari va ularning tekshirilishi, yengillashtiruvchi va og‘irlashtiruvchi holatlar, xulosa qismi (JPK 379).' },
            { k: 'Ilovalar', v: 'Sudga chaqiriladigan shaxslar ro‘yxati, ashyoviy dalillar, ehtiyot chorasi va sarflar to‘g‘risida ma’lumotnoma (JPK 380).' },
            { k: 'Prokuror', v: 'Ish prokurorga yuboriladi (JPK 381). Prokuror ayblov xulosasini tasdiqlaydi yoki ishni qo‘shimcha tergovga qaytaradi (JPK 384, 385).' },
            { k: 'Faqat jalb qilingan', v: 'Ayblov xulosasida faqat ayblanuvchi tariqasida jalb qilingan va ayblov e’lon qilingan shaxs ko‘rsatiladi.' },
          ])}
          actions={
            s6.prosecutor.status !== 'approved' ? (
              <button type="button" onClick={sendToProsecutor} disabled={reviewing} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-ds-success hover:brightness-110 text-white text-sm font-bold disabled:opacity-60 cursor-pointer disabled:cursor-wait transition-[filter]">
                {reviewing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Gavel className="w-4 h-4" />} {reviewing ? 'Prokuror ko‘rib chiqmoqda…' : 'Prokurorga yuborish'}
              </button>
            ) : null
          }
        />
      )}
    </div>
  );
};

/** Demo va RouteView uchun: 6-bosqich holatidan ish yakunlanganmi */
export const stage6Done = (r: RouteState) => r.s6.done;
