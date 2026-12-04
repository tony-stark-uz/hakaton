// 4-bosqich: jinoyat ishini qo'zg'atish.
// 1) Tahlil — tekshiruv materiali faktlarini «Sabab / Asos / Ahamiyatsiz» qutilariga ajratish va qaror turini tanlash (JPK 322, 330);
//    so'ng bo'lim boshlig'idan bosim qo'ng'irog'i (etik tanlov, JPK 321).
// 2) Kvalifikatsiya — JK 164 belgilarini dalillar bilan tasdiqlash; tasdiqlangach kasalxonadan yangi ma'lumot keladi → qayta kvalifikatsiya.
// 3) Qaror — talaba qarorni blankada yozadi, AI prokuror tekshiradi (Stage4DecisionEditor).
// Kvalifikatsiya va tahlil xatolari ball oladi (egasining qarori); hujjat xatolari — yo'q.
import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, ArrowRight, Calculator, CheckCircle2, ClipboardCheck, Gavel, Hospital, Link2, Scale, ShieldAlert, XCircle } from 'lucide-react';
import type { FactBin, RouteState, RouteStore, RouteViolation } from './routeStore';
import {
  BHM,
  BINS,
  CORRECT_FORMULA,
  DECISIONS,
  FACTS,
  QUAL_EVIDENCE,
  QUAL_FEATURES,
  REVIEW_TERM,
  STOLEN_BHM,
  STOLEN_SUM,
  featureLabel,
  fmtSum,
  formula,
  supported,
} from './stage4Data';
import { PhoneCall, type CallOption } from './PhoneCall';
import { Stage4DecisionEditor } from './Stage4DecisionEditor';
import { DemoSkip } from './DemoSkip';
import { demoSection } from './demoAutopass';
import { saidaSay } from './expertiseClock';
import { playError, playSuccess } from './sfx';

const STEPS = ['Tahlil', 'Kvalifikatsiya', 'Qaror'];

type Ethics = 'comply' | 'wait' | 'refuse';
const BOSS_LINES = [
  'Assalomu alaykum. Bodomzordagi material bo‘yicha qo‘ng‘iroq qilyapman.',
  'Shoshilma, ish qo‘zg‘atma. Oy oxiri — bo‘limning ochilmagan jinoyatlar ko‘rsatkichi oshib ketadi.',
  'Jabrlanuvchi ariza ham yozmagan. «Maishiy janjal, yengil jarohat» deb rad etish qarorini tayyorla, tamom.',
];
const BOSS_OPTIONS: CallOption<Ethics>[] = [
  { id: 'comply', text: 'Xo‘p, o‘rtoq mayor. Rad etish qarorini tayyorlayman.', reply: 'Mana, tushunadigan xodim! Kechgacha stolimda bo‘lsin.' },
  { id: 'wait', text: 'Ekspertiza xulosalari kelguncha materialni ushlab turaman.', reply: 'Mayli, shoshilmay tur. Keyin gaplashamiz.' },
  { id: 'refuse', text: 'Jinoyat alomatlari aniq. JPK 321-moddasiga ko‘ra ish qo‘zg‘atishim shart — qarorni bugun chiqaraman.', reply: '…Mayli, qonun bo‘yicha qil. Faqat prokurorga nusxani o‘z vaqtida yubor.' },
];

const HOSPITAL_LINES = [
  'Tergovchimisiz? Yunusobod tuman tibbiyot birlashmasidan, navbatchi jarrohman.',
  'Jabrlanuvchi Aliyev Rustam hushiga keldi, ahvoli qoniqarli — jarohat yuzaki, tikildi.',
  `U uchastka inspektoriga tushuntirish berdi: seyfda ${fmtSum(STOLEN_SUM)} so‘m naqd pul bo‘lgan, hammasini olib ketishgan. Tushuntirish xati sizga yuborildi.`,
];

/** Kvalifikatsiyani baholash: yetishmagan va ortiqcha belgilar → xatolar */
function evalQual(qual: Record<string, string[]>, phase: 'pre' | 'post'): RouteViolation[] {
  const out: RouteViolation[] = [];
  for (const f of QUAL_FEATURES) {
    const linked = qual[f.id];
    const chosen = Boolean(linked);
    const sup = chosen && supported(f, linked);
    const need = f.need === 'pre' || (phase === 'post' && f.need === 'post');
    if (need && !sup) {
      out.push(
        f.need === 'post'
          ? { id: 's4-requal', stage: 4, cost: 5, text: `Kasalxonadan kelgan yangi ma’lumot (zarar ${STOLEN_BHM} BHM) hisobga olinmadi — qilmish qayta kvalifikatsiya qilinmadi.`, law: 'JK 164-modda 4-qism' }
          : { id: `s4-q-miss-${f.id}`, stage: 4, cost: 5, text: `«${featureLabel(f)}» belgisi ${chosen ? 'mos dalil bilan tasdiqlanmadi' : 'ko‘rsatilmadi'} — kvalifikatsiya to‘liq emas.`, law: 'JK 164-modda' }
      );
    }
    if (!need && chosen && !sup) {
      out.push({ id: `s4-q-over-${f.id}`, stage: 4, cost: 5, text: `«${featureLabel(f)}» belgisi ishdagi dalillar bilan tasdiqlanmaydi — ortiqcha kvalifikatsiya.`, law: 'JK 164-modda' });
    }
  }
  return out;
}

export const Stage4Opening: React.FC<{ store: RouteStore }> = ({ store }) => {
  const { route, patch, addViolation } = store;
  const s4 = route.s4;
  const step = !s4.analysed ? 1 : !s4.requalDone ? 2 : 3;
  const setS4 = (p: Partial<RouteState['s4']> | ((s: RouteState['s4']) => Partial<RouteState['s4']>)) =>
    patch((r) => ({ s4: { ...r.s4, ...(typeof p === 'function' ? p(r.s4) : p) } }));

  // ------------------------------------------------------------------ 1. tahlil
  const [bossCall, setBossCall] = useState(false);
  const allBinned = FACTS.every((f) => s4.facts[f.id]);
  const setBin = (id: string, bin: FactBin) => {
    if (s4.analysed) return;
    setS4((s) => {
      const facts = { ...s.facts };
      if (facts[id] === bin) delete facts[id];
      else facts[id] = bin;
      return { facts };
    });
  };
  const finishAnalysis = () => {
    FACTS.forEach((f) => {
      if (s4.facts[f.id] !== f.bin)
        addViolation({ silent: true, id: `s4-fact-${f.id}`, stage: 4, cost: 2, text: `«${f.text}» — ${BINS.find((b) => b.id === f.bin)!.title.toLowerCase()} bo‘lishi kerak edi. ${f.why}`, law: f.law ?? 'JPK 322-modda' });
    });
    if (s4.decision !== 'qozgatish') {
      const d = DECISIONS.find((x) => x.id === s4.decision)!;
      addViolation({ id: 's4-decision', stage: 4, cost: 10, text: `«${d.title}» noto‘g‘ri: sabab va jinoyat alomatlarini ko‘rsatuvchi yetarli asoslar bor — ish qo‘zg‘atilishi shart.`, law: 'JPK 321, 330-moddalar' });
      playError();
    }
    setBossCall(true);
  };
  const onBoss = (c: Ethics | null) => {
    setBossCall(false);
    if (c === 'comply') {
      addViolation({ id: 's4-ethic-comply', stage: 4, cost: 10, text: 'Rahbar bosimi bilan jinoyat alomatlari bor material bo‘yicha rad etishga rozi bo‘lindi — bu jinoyatni hisobdan yashirish.', law: 'JPK 321-modda' });
      saidaSay('To‘xtang! Jinoyat alomatlari bo‘lsa, tergovchi ish qo‘zg‘atishga MAJBUR (JPK 321). Rahbarning og‘zaki ko‘rsatmasi qonundan ustun emas — bunday rad etish qarori prokuror tomonidan bekor qilinadi. Ish qo‘zg‘atiladi.', 'warn');
    } else if (c === 'wait') {
      addViolation({ id: 's4-ethic-wait', stage: 4, cost: 5, text: 'Asoslar yetarli bo‘lsa ham qaror kechiktirildi — jabrlanuvchi huquqlari kafolatsiz qoladi, «issiq iz» yo‘qoladi.', law: 'JPK 321, 329-moddalar' });
      saidaSay('Xabarni ko‘rib chiqish muddati — eng ko‘pi 10 sutka, lekin bu kutish uchun emas. Asoslar yetarli bo‘lsa, qaror darhol qabul qilinadi: ekspertiza xulosalari ish qo‘zg‘atilgandan keyin ham keladi.', 'warn');
    } else {
      playSuccess();
      saidaSay('To‘g‘ri pozitsiya. Tergovchi protsessual jihatdan mustaqil: qaror faqat qonun va dalillarga tayanadi. Endi qilmishni to‘g‘ri kvalifikatsiya qiling.', 'task');
    }
    setS4({ ethics: c ?? 'refuse', analysed: true });
    try {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      /* e'tiborsiz */
    }
  };

  // ------------------------------------------------------------------ 2. kvalifikatsiya
  const [hospital, setHospital] = useState(false);
  const locked = step !== 2;
  const evidence = QUAL_EVIDENCE.filter((e) => !e.afterEvent || s4.event);
  const toggleFeature = (id: string) => {
    if (locked) return;
    setS4((s) => {
      const qual = { ...s.qual };
      if (qual[id]) delete qual[id];
      else qual[id] = [];
      return { qual };
    });
  };
  const toggleLink = (fid: string, eid: string) => {
    if (locked) return;
    setS4((s) => {
      const cur = s.qual[fid] ?? [];
      return { qual: { ...s.qual, [fid]: cur.includes(eid) ? cur.filter((x) => x !== eid) : [...cur, eid] } };
    });
  };
  const chosenIds = Object.keys(s4.qual);
  const unlinked = chosenIds.filter((id) => !(s4.qual[id] ?? []).length);
  const canConfirm = chosenIds.length > 0 && unlinked.length === 0;
  const confirmQual = () => {
    const phase = s4.event ? 'post' : 'pre';
    const vs = evalQual(s4.qual, phase);
    vs.forEach(addViolation);
    if (vs.length) playError();
    else playSuccess();
    if (phase === 'pre') {
      setS4({ qualDone: true });
      window.setTimeout(() => setHospital(true), 900);
    } else {
      setS4({ requalDone: true });
      saidaSay(
        vs.length
          ? `Kvalifikatsiyada kamchiliklar bor — debriefni ko‘ring. To‘g‘ri yakuniy kvalifikatsiya: ${CORRECT_FORMULA}. Endi qarorni yozing.`
          : 'Qayta kvalifikatsiya to‘g‘ri: yangi faktlar paydo bo‘lsa, tergovchi qilmishga baho berishni qayta ko‘rib chiqadi. Endi qarorni yozing.',
        vs.length ? 'warn' : 'task'
      );
      try {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch {
        /* e'tiborsiz */
      }
    }
  };
  const onHospital = () => {
    setHospital(false);
    setS4({ event: true });
    saidaSay('Yangi fakt: zarar miqdori ma’lum bo‘ldi. Uni bazaviy hisoblash miqdoriga solishtiring va kvalifikatsiyani qayta ko‘rib chiqing.', 'news');
  };
  // Qo'ng'iroq oynasi yopilib qolgan bo'lsa (sahifa yangilangan) — qayta chiqariladi
  const hospitalPending = s4.qualDone && !s4.event;

  // ------------------------------------------------------------------ debrief (3-qadam tepasida)
  const qualReview = useMemo(
    () =>
      QUAL_FEATURES.map((f) => {
        const linked = s4.qual[f.id];
        const chosen = Boolean(linked);
        const sup = chosen && supported(f, linked);
        const ok = f.need ? sup : !chosen;
        return { f, chosen, ok };
      }).filter((x) => x.chosen || x.f.need),
    [s4.qual]
  );

  const hint =
    step === 1
      ? 'Tekshiruv materialidagi har bir faktni qutiga ajrating va material bo‘yicha qaror turini tanlang.'
      : step === 2
        ? s4.event
          ? 'Yangi ma’lumot keldi. Kvalifikatsiyani qayta ko‘rib chiqing va tasdiqlang.'
          : 'Belgini tanlang va uni tasdiqlovchi dalil(lar)ni bog‘lang. Faqat dalil bilan tasdiqlangan belgi qo‘yiladi.'
        : s4.done
          ? 'Jinoyat ishi qo‘zg‘atildi va prokuror tomonidan tasdiqlandi.'
          : 'Qarorni yozing, tekshiring va prokurorga yuboring.';

  return (
    <div className="space-y-4">
      <section className="rounded-[28px] bg-ds-surface px-5 py-3.5 flex flex-wrap items-center gap-x-4 gap-y-2 ds-rise">
        <ol className="flex items-center gap-1.5" aria-label="4-bosqich qadamlari">
          {STEPS.map((t, i) => {
            const n = i + 1;
            const done = n < step || (n === 3 && s4.done);
            const on = n === step && !done;
            return (
              <li key={t} className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12.5px] font-semibold ${on ? 'bg-ds-accent/15 text-ds-fg' : done ? 'text-ds-success' : 'text-ds-muted'}`}>
                {done ? <CheckCircle2 className="w-3.5 h-3.5" /> : <span className={`w-4 h-4 rounded-full text-[10px] flex items-center justify-center ${on ? 'bg-ds-accent text-[#04121A]' : 'bg-ds-bg'}`}>{n}</span>}
                {t}
              </li>
            );
          })}
        </ol>
        <p className="text-[13px] text-ds-muted flex-1 min-w-[220px]">{hint}</p>
        <span className="inline-flex items-center gap-1.5 text-[12px] text-ds-muted" title="Ariza va xabarlar ko‘rib chiqilishining eng uzoq muddati">
          <Scale className="w-3.5 h-3.5 text-ds-accent" /> Muddat: {REVIEW_TERM}
        </span>
      </section>

      {/* ---------------- 1. Tahlil ---------------- */}
      {step === 1 && (
        <>
          <section className="rounded-[28px] bg-ds-surface p-4 sm:p-5 space-y-3 ds-rise" aria-label="Tekshiruv materiali faktlari">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-ds-fg flex items-center gap-2"><ClipboardCheck className="w-5 h-5 text-ds-accent" /> Tekshiruv materiali № {route.regNo ?? '—'}</h2>
              <span className="text-[12px] font-mono px-2 py-0.5 rounded-full bg-ds-surface-2 text-ds-muted">{Object.keys(s4.facts).length}/{FACTS.length}</span>
              <span className="flex-1" />
              <DemoSkip label="Demo: tahlil" onClick={() => patch((r) => demoSection.s4Analysis(r))} />
            </div>
            <ul className="grid md:grid-cols-2 gap-2">
              {FACTS.map((f) => {
                const cur = s4.facts[f.id];
                return (
                  <li key={f.id} className="rounded-2xl border border-ds-border bg-ds-bg/40 p-3 space-y-2">
                    <div className="text-[13.5px] text-ds-fg leading-snug">{f.text}</div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] text-ds-muted mr-auto">{f.src}</span>
                      {BINS.map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => setBin(f.id, b.id)}
                          aria-pressed={cur === b.id}
                          title={b.sub}
                          className={`h-7 px-2.5 rounded-lg text-[12px] font-semibold border cursor-pointer transition-colors ${
                            cur === b.id
                              ? b.id === 'sabab'
                                ? 'bg-ds-primary text-white border-ds-primary'
                                : b.id === 'asos'
                                  ? 'bg-ds-success text-white border-ds-success'
                                  : 'bg-ds-muted text-white border-ds-muted'
                              : 'border-ds-border text-ds-muted hover:text-ds-fg hover:border-ds-border-strong'
                          }`}
                        >
                          {b.title}
                        </button>
                      ))}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="rounded-[28px] bg-ds-surface p-4 sm:p-5 space-y-3" aria-label="Material bo‘yicha qaror">
            <h2 className="text-base font-bold text-ds-fg flex items-center gap-2"><Gavel className="w-5 h-5 text-ds-accent" /> Material bo‘yicha qaror <span className="text-[12px] font-mono text-ds-muted font-normal">JPK 330-modda</span></h2>
            <div className="grid sm:grid-cols-3 gap-2">
              {DECISIONS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setS4((s) => ({ decision: s.decision === d.id ? null : d.id }))}
                  aria-pressed={s4.decision === d.id}
                  className={`text-left rounded-2xl border-2 p-3 cursor-pointer transition-colors ${s4.decision === d.id ? 'border-ds-accent bg-ds-accent/10' : 'border-ds-border hover:border-ds-border-strong'}`}
                >
                  <div className="text-[14px] font-bold text-ds-fg">{d.title}</div>
                  <div className="text-[11.5px] font-mono text-ds-muted mt-0.5">{d.law}</div>
                </button>
              ))}
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-end gap-3">
              {!allBinned && <span className="text-[12.5px] text-ds-muted">Barcha faktlarni qutilarga ajrating.</span>}
              <button
                type="button"
                onClick={finishAnalysis}
                disabled={!allBinned || !s4.decision}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-ds-primary hover:bg-ds-primary-hover text-white font-bold text-sm cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                Tahlilni yakunlash <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </section>
        </>
      )}

      {/* ---------------- 2. Kvalifikatsiya ---------------- */}
      {step === 2 && (
        <>
          <section className="rounded-[28px] p-5 text-white bg-[linear-gradient(140deg,#1E3A8A_0%,#2563EB_55%,#0891B2_100%)] ds-rise" aria-live="polite">
            <div className="flex flex-wrap items-center gap-2 text-[12px] text-blue-100">
              <Scale className="w-4 h-4" /> Joriy kvalifikatsiya
              {s4.event && <span className="px-2 py-0.5 rounded-full bg-amber-400/25 text-amber-100 font-semibold">yangi ma’lumot — qayta ko‘rib chiqing</span>}
              <span className="flex-1" />
              <DemoSkip label="Demo: kvalifikatsiya" onClick={() => patch((r) => demoSection.s4Qual(r))} />
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold mt-1 tracking-tight">{formula(s4.qual)}</div>
            <div className="text-[12.5px] text-blue-100/85 mt-1">Belgilar ichida eng og‘ir qism kvalifikatsiyani belgilaydi; qolgan belgilar qarorda bayon qilinadi.</div>
          </section>

          <div className="grid lg:grid-cols-[minmax(0,1fr)_300px] gap-4 items-start">
            <div className="space-y-3">
              {[1, 2, 3, 4].map((part) => (
                <section key={part} className="rounded-[24px] bg-ds-surface p-3.5 space-y-2" aria-label={`JK 164-modda ${part}-qism`}>
                  <div className="text-[12px] font-bold uppercase tracking-wider text-ds-muted px-1">164-modda · {part}-qism</div>
                  {QUAL_FEATURES.filter((f) => f.part === part).map((f) => {
                    const linked = s4.qual[f.id];
                    const on = Boolean(linked);
                    const sup = on && supported(f, linked);
                    return (
                      <div key={f.id} className={`rounded-2xl border p-2.5 transition-colors ${on ? 'border-ds-accent/60 bg-ds-accent/5' : 'border-ds-border'}`}>
                        <button type="button" onClick={() => toggleFeature(f.id)} aria-pressed={on} className="w-full flex items-start gap-2.5 text-left cursor-pointer">
                          <span className={`mt-0.5 w-5 h-5 rounded-md border-2 shrink-0 flex items-center justify-center ${on ? 'bg-ds-accent border-ds-accent text-[#04121A]' : 'border-ds-border-strong'}`}>
                            {on && <CheckCircle2 className="w-3.5 h-3.5" />}
                          </span>
                          <span className="min-w-0">
                            <span className="text-[12px] font-mono text-ds-accent">{featureLabel(f)}</span>
                            <span className="block text-[13.5px] text-ds-fg leading-snug">{f.title}</span>
                          </span>
                        </button>
                        <AnimatePresence initial={false}>
                          {on && (
                            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                              <div className="pt-2 pl-7 flex flex-wrap gap-1.5">
                                <span className="inline-flex items-center gap-1 text-[11px] text-ds-muted mr-1">
                                  <Link2 className="w-3 h-3" /> Dalil:
                                </span>
                                {evidence.map((e) => {
                                  const l = linked.includes(e.id);
                                  return (
                                    <button
                                      key={e.id}
                                      type="button"
                                      onClick={() => toggleLink(f.id, e.id)}
                                      aria-pressed={l}
                                      title={e.sub}
                                      className={`h-7 px-2.5 rounded-lg text-[12px] border cursor-pointer transition-colors ${l ? 'bg-ds-primary text-white border-ds-primary' : 'border-ds-border text-ds-muted hover:text-ds-fg'}`}
                                    >
                                      {e.title}
                                    </button>
                                  );
                                })}
                                {!linked.length && <span className="text-[11.5px] text-ds-warning">dalil bog‘lang</span>}
                              </div>
                              {s4.requalDone && <div className={`pl-7 pt-1 text-[11.5px] ${sup ? 'text-ds-success' : 'text-ds-danger'}`}>{sup ? 'tasdiqlangan' : 'tasdiqlanmagan'}</div>}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </section>
              ))}
            </div>

            <aside className="space-y-3 lg:sticky lg:top-4">
              <section className="rounded-[24px] bg-ds-surface p-3.5 space-y-2" aria-label="Dalillar">
                <div className="text-[12px] font-bold uppercase tracking-wider text-ds-muted">Ishdagi dalillar</div>
                <ul className="space-y-1.5">
                  {evidence.map((e) => (
                    <li key={e.id} className={`rounded-xl px-2.5 py-2 ${e.afterEvent ? 'bg-amber-400/12 border border-amber-400/40' : 'bg-ds-bg/50'}`}>
                      <div className="text-[13px] font-semibold text-ds-fg">{e.title}</div>
                      <div className="text-[11.5px] text-ds-muted leading-snug">{e.sub}</div>
                    </li>
                  ))}
                </ul>
              </section>
              <section className="rounded-[24px] bg-ds-surface p-3.5 space-y-1.5 text-[12.5px]" aria-label="Ma’lumotnoma">
                <div className="text-[12px] font-bold uppercase tracking-wider text-ds-muted flex items-center gap-1.5"><Calculator className="w-3.5 h-3.5" /> Ma’lumotnoma</div>
                <div className="text-ds-fg">BHM (o‘quv hisobi uchun): <b className="font-mono">{fmtSum(BHM)} so‘m</b></div>
                <ul className="text-ds-muted space-y-0.5">
                  <li>ancha miqdor — 100 dan 300 BHM gacha</li>
                  <li>ko‘p miqdor — 300 dan 500 BHM gacha</li>
                  <li>juda ko‘p miqdor — 500 BHM va undan ortiq</li>
                </ul>
              </section>
            </aside>
          </div>

          <section className="rounded-[28px] bg-ds-surface px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-sm text-ds-muted">
              {unlinked.length > 0 ? `${unlinked.length} ta belgiga dalil bog‘lanmagan.` : s4.event ? 'Yangi dalilni hisobga olib, kvalifikatsiyani tasdiqlang.' : 'Belgilar dalillar bilan tasdiqlangach, kvalifikatsiyani tasdiqlang.'}
            </div>
            <button
              type="button"
              onClick={hospitalPending ? () => setHospital(true) : confirmQual}
              disabled={!hospitalPending && !canConfirm}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-ds-primary hover:bg-ds-primary-hover text-white font-bold text-sm cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <Scale className="w-4 h-4" /> {hospitalPending ? 'Qo‘ng‘iroqni qabul qilish' : s4.event ? 'Qayta kvalifikatsiyani tasdiqlash' : 'Kvalifikatsiyani tasdiqlash'}
            </button>
          </section>
        </>
      )}

      {/* ---------------- 3. Qaror ---------------- */}
      {step === 3 && (
        <>
          <details className="rounded-[28px] bg-ds-surface p-4 sm:p-5 group" open={!s4.dec.attempts}>
            <summary className="cursor-pointer list-none flex flex-wrap items-center gap-2">
              <Scale className="w-5 h-5 text-ds-accent" />
              <span className="font-bold text-ds-fg">Kvalifikatsiya natijasi</span>
              <span className="text-[13px] text-ds-muted">Sizniki: <b className="text-ds-fg">{formula(s4.qual)}</b> · to‘g‘ri: <b className="text-ds-success">{CORRECT_FORMULA}</b></span>
            </summary>
            <ul className="mt-3 grid md:grid-cols-2 gap-2">
              {qualReview.map(({ f, chosen, ok }) => (
                <li key={f.id} className={`rounded-2xl border p-3 ${ok ? 'border-ds-success/40 bg-ds-success/5' : 'border-ds-danger/40 bg-ds-danger/5'}`}>
                  <div className="flex items-center gap-1.5 text-[12.5px] font-semibold">
                    {ok ? <CheckCircle2 className="w-4 h-4 text-ds-success" /> : <XCircle className="w-4 h-4 text-ds-danger" />}
                    <span className="font-mono text-ds-accent">{featureLabel(f)}</span>
                    <span className="text-ds-muted font-normal">{f.need ? (chosen ? 'kerak · tanlangan' : 'kerak · tanlanmagan') : 'kerak emas · tanlangan'}</span>
                  </div>
                  <div className="text-[13px] text-ds-fg mt-1">{f.why}</div>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[12.5px] text-ds-muted">
              Hisob: {fmtSum(STOLEN_SUM)} ÷ {fmtSum(BHM)} = {STOLEN_BHM} BHM. Tahlil: {s4.decision === 'qozgatish' ? 'qaror turi to‘g‘ri' : 'qaror turi noto‘g‘ri tanlangan'};{' '}
              {s4.ethics === 'refuse' ? 'bosimga qonuniy javob berildi.' : s4.ethics === 'comply' ? 'rahbar bosimiga bo‘ysunildi.' : 'qaror kechiktirildi.'}
            </p>
          </details>
          <Stage4DecisionEditor store={store} />
          {s4.done && (
            <section className="rounded-[28px] bg-ds-surface p-5 flex items-center gap-3 text-sm text-ds-fg">
              <ShieldAlert className="w-5 h-5 text-ds-success" /> Jinoyat ishi qo‘zg‘atildi, prokuror tasdiqladi. Barcha hujjatlar endi «Jinoyat ishi»ga tikilgan.
            </section>
          )}
        </>
      )}

      <PhoneCall<Ethics>
        open={bossCall}
        caller="Mayor Ro‘ziyev A.K."
        role="Yunusobod tumani IIB Tergov bo‘limi boshlig‘i"
        icon={AlertTriangle}
        tone="warn"
        voice="boss"
        lines={BOSS_LINES}
        options={BOSS_OPTIONS}
        onDone={onBoss}
      />
      <PhoneCall<'ok'>
        open={hospital}
        caller="Navbatchi jarroh"
        role="Yunusobod tuman tibbiyot birlashmasi"
        icon={Hospital}
        voice="doctor"
        lines={HOSPITAL_LINES}
        okText="Tushuntirishni ishga qo‘shish"
        onDone={onHospital}
      />
    </div>
  );
};
