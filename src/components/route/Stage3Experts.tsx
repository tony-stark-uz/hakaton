// 3-bosqich: dalillar va ekspertizalar.
// 1) Saralash — olib qo'yilgan dalillarni ekspertiza turlariga sudrab (yoki bosib) joylash.
// 2) Qaror — talaba asosiy tur (odatda biologik/DNK) bo'yicha ekspertiza tayinlash to'g'risida qarorni o'zi yozadi,
//    qolgan turlar bo'yicha qarorlar avtomatik tuziladi.
// 3) Xulosalar — 2-bosqichdagi ish sifatiga bog'liq: noto'g'ri qadoqlangan biologik namuna yaroqsiz bo'lib chiqadi.
import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, CheckCircle2, FlaskConical, Hourglass, Send, UserRound, UserSearch, X } from 'lucide-react';
import { Cpu, Dna, Fingerprint, Footprints, PenLine, Stethoscope, Sword, type LucideIcon } from 'lucide-react';
import { ExpertiseId, RouteStore } from './routeStore';
import { SCENE_ZONES } from './stage2Data';
import { DISTRACTOR_NOTE, EXPERTISES, PLANS, VICTIM_ID } from './stage3Data';
import { assignedTypes, mainType } from './stage3Qaror';
import { Stage3DecisionEditor } from './Stage3DecisionEditor';
import { DemoSkip } from './DemoSkip';
import { demoSection } from './demoAutopass';
import { SendToExpertise } from './SendToExpertise';
import { arrivals, mmss, useNow } from './expertiseClock';
import { DAY_MS } from './stage3Data';

const EXP_ICONS: Record<ExpertiseId, LucideIcon> = {
  daktilo: Fingerprint,
  biologik: Dna,
  trasologik: Footprints,
  sovuqqurol: Sword,
  kompyuter: Cpu,
  sudtibbiy: Stethoscope,
  xatshunoslik: PenLine,
};

const ALL_EVIDENCE = SCENE_ZONES.flatMap((z) => z.evidence.map((e) => ({ ...e, zoneName: z.name })));
const evById = (id: string) => ALL_EVIDENCE.find((e) => e.id === id);
const expName = (id: ExpertiseId) => EXPERTISES.find((x) => x.id === id)?.title ?? id;

interface ObjectRow {
  id: string;
  no?: number;
  title: string;
  sub: string;
  usable: boolean;
  distractor?: boolean;
  badPackage?: boolean;
  noPhoto?: boolean;
}

const STEPS = ['Saralash', 'Qaror', 'Xulosalar'];

export const Stage3Experts: React.FC<{ store: RouteStore }> = ({ store }) => {
  const { route, patch, addViolation, goStage } = store;
  const s3 = route.s3;
  const sent = s3.sentAt !== null;
  const step = sent ? 3 : s3.sorted ? 2 : 1;

  const rows: ObjectRow[] = useMemo(() => {
    const fromScene = [...route.s2.seized]
      .sort((a, b) => a.no - b.no)
      .map((s) => {
        const e = evById(s.id)!;
        return {
          id: s.id,
          no: s.no,
          title: e.title,
          sub: `${e.zoneName} · ${s.sealed ? 'muhrlangan' : 'muhrlanmagan'}`,
          usable: s.sealed,
          distractor: e.distractor,
          badPackage: Boolean(e.pkg && s.pkg && s.pkg !== e.pkg),
          noPhoto: !s.photographed,
        };
      });
    return [...fromScene, { id: VICTIM_ID, title: 'Jabrlanuvchi R. Aliyev', sub: 'Tan jarohati · kasalxonada', usable: true }];
  }, [route.s2.seized]);

  const setS3 = (p: Partial<typeof s3>) => patch((r) => ({ s3: { ...r.s3, ...p } }));

  // ------------------------------------------------------------------ 1. saralash
  const [picked, setPicked] = useState<string | null>(null);
  const [over, setOver] = useState<ExpertiseId | null>(null);
  const assign = (objId: string, exp: ExpertiseId) => {
    if (step !== 1) return;
    const cur = s3.assigned[objId] ?? [];
    if (cur.includes(exp)) return;
    setS3({ assigned: { ...s3.assigned, [objId]: [...cur, exp] } });
  };
  const unassign = (objId: string, exp: ExpertiseId) => {
    if (step !== 1) return;
    setS3({ assigned: { ...s3.assigned, [objId]: (s3.assigned[objId] ?? []).filter((x) => x !== exp) } });
  };
  const total = Object.values(s3.assigned).flat().length;

  const finishSorting = () => {
    rows.filter((r) => r.usable).forEach((r) => {
      const chosen = s3.assigned[r.id] ?? [];
      if (r.distractor) {
        if (chosen.length) addViolation({ silent: true, id: `s3-dis-${r.id}`, stage: 3, cost: 2, text: `«${r.title}»: ${DISTRACTOR_NOTE}`, law: 'JPK 81-modda' });
        return;
      }
      const plan = PLANS[r.id];
      if (!plan) return;
      plan.needed
        .filter((n) => !chosen.includes(n))
        .forEach((n) =>
          addViolation({
            id: `s3-miss-${r.id}-${n}`,
            stage: 3,
            cost: r.id === VICTIM_ID ? 5 : 3,
            text: `«${r.title}» bo‘yicha ${expName(n).toLowerCase()} ekspertiza tayinlanmadi — muhim ma’lumot yo‘qoldi.`,
            law: 'JPK: ekspertiza tayinlash',
          })
        );
      chosen
        .filter((c) => !plan.needed.includes(c) && !(plan.optional ?? []).includes(c))
        .forEach((c) =>
          addViolation({ silent: true, id: `s3-extra-${r.id}-${c}`, stage: 3, cost: 2, text: `«${r.title}» uchun ${expName(c).toLowerCase()} ekspertiza mantiqsiz — vaqt behuda ketdi.`, law: 'Tergov samaradorligi' })
        );
    });
    setPicked(null);
    setS3({ sorted: true });
    try {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      /* e'tiborsiz */
    }
  };

  // ------------------------------------------------------------------ 2. qaror → yuborish
  const mine = mainType(route);
  const types = assignedTypes(route);
  const send = () => setS3({ sentAt: Date.now(), done: true });
  // Yuborish sahnasi (animatsiya tugagach yoki o'tkazib yuborilgach — haqiqiy yuborish)
  const [sending, setSending] = useState(false);

  // ------------------------------------------------------------------ 3. xulosalar
  const results = useMemo(() => {
    if (!sent) return [];
    return rows
      .filter((r) => r.usable && !r.distractor && PLANS[r.id])
      .map((r) => {
        const plan = PLANS[r.id];
        const chosen = (s3.assigned[r.id] ?? []).filter((c) => plan.needed.includes(c) || (plan.optional ?? []).includes(c));
        return chosen.map((c) => {
          const spoiled = c === 'biologik' && plan.biologicalSensitive && r.badPackage;
          return {
            key: `${r.id}-${c}`,
            obj: r,
            exp: c,
            text: spoiled ? 'Namuna yaroqsiz: noto‘g‘ri qadoqlangani sababli biologik iz buzilgan, DNK aniqlab bo‘lmadi.' : plan.result[c] ?? '',
            spoiled,
            clue: spoiled ? undefined : plan.clue?.[c],
          };
        });
      })
      .flat();
  }, [sent, rows, s3.assigned]);

  // Xulosalar o'z muddatida keladi (expertiseClock): faqat kelganlari ko'rsatiladi
  const pre = sent ? arrivals(route, Date.now()) : [];
  const nowE = useNow(sent && pre.some((a) => !a.arrived));
  const arr = sent ? arrivals(route, nowE) : [];
  const arrivedSet = new Set(arr.filter((a) => a.arrived).map((a) => a.type));
  const pendingArr = arr.filter((a) => !a.arrived);
  const visible = results.filter((r) => arrivedSet.has(r.exp));
  const fastForward = () => patch((r) => ({ s3: { ...r.s3, sentAt: Date.now() - Math.max(...arr.map((a) => a.days)) * DAY_MS - 1000 } }));
  const clues = visible.filter((r) => r.clue).map((r) => r.clue as string);
  const identified = visible.some((r) => r.exp === 'daktilo' && (r.obj.id === 'pichoq' || r.obj.id === 'tutqich') && !r.spoiled);
  const maxDays = Math.max(0, ...Object.values(s3.assigned).flat().map((e) => EXPERTISES.find((x) => x.id === e)?.days ?? 0));
  const usableCount = rows.filter((r) => r.usable && r.id !== VICTIM_ID).length;

  const hint =
    step === 1
      ? 'Dalillarni mos ekspertizaga sudrang yoki bosib tanlab, ustunni bosing. Bitta dalil bir nechta ekspertizaga borishi mumkin.'
      : step === 2
        ? 'Saralashingiz bo‘yicha qaror yozing. Qolgan turlar bo‘yicha qarorlar avtomatik tuzildi.'
        : pendingArr.length
          ? `Ekspertiza davom etmoqda: keldi ${arr.length - pendingArr.length}/${arr.length} · eng uzog‘i ${maxDays} kun.`
          : 'Barcha ekspert xulosalari keldi.';

  return (
    <div className="space-y-4">
      {/* Qadamlar va qisqa yo'riqnoma */}
      <section className="rounded-[28px] bg-ds-surface px-5 py-3.5 flex flex-wrap items-center gap-x-4 gap-y-2 ds-rise">
        <ol className="flex items-center gap-1.5" aria-label="3-bosqich qadamlari">
          {STEPS.map((t, i) => {
            const n = i + 1;
            const done = n < step;
            const on = n === step;
            return (
              <li key={t} className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12.5px] font-semibold ${on ? 'bg-ds-accent/15 text-ds-fg' : done ? 'text-ds-success' : 'text-ds-muted'}`}>
                {done ? <CheckCircle2 className="w-3.5 h-3.5" /> : <span className={`w-4 h-4 rounded-full text-[10px] flex items-center justify-center ${on ? 'bg-ds-accent text-[#04121A]' : 'bg-ds-bg'}`}>{n}</span>}
                {t}
              </li>
            );
          })}
        </ol>
        <p className="text-[13px] text-ds-muted flex-1 min-w-[220px]">{hint}</p>
        {route.s2.recAt === null && route.s2.seized.length > 0 && (
          <span className="inline-flex items-center gap-1.5 text-[12px] text-ds-warning" title="Himoya barcha dalillarning qonuniyligiga e’tiroz bildirishi mumkin">
            <AlertTriangle className="w-3.5 h-3.5" /> Video yo‘q
          </span>
        )}
      </section>

      {usableCount === 0 && (
        <section className="rounded-[28px] bg-ds-surface p-6 text-sm text-ds-muted">
          Voqea joyidan birorta ham muhrlangan dalil olinmagan. 2-bosqichga qaytib, dalillarni topib, qadoqlab muhrlang.
          <button type="button" onClick={() => goStage(2)} className="ml-2 text-ds-link underline cursor-pointer">2-bosqichga qaytish</button>
        </section>
      )}

      {/* ---------------- 1. Saralash ---------------- */}
      {step === 1 && (
        <>
          <div className="grid lg:grid-cols-[300px_minmax(0,1fr)] gap-4 items-start">
            <section className="rounded-[28px] bg-ds-surface p-4 lg:sticky lg:top-4" aria-label="Dalillar">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-ds-muted">Dalillar</span>
                <span className="text-xs font-mono text-ds-muted">{rows.length}</span>
              </div>
              <ul className="space-y-1">
                {rows.map((r) => {
                  const chosen = s3.assigned[r.id] ?? [];
                  const on = picked === r.id;
                  return (
                    <li key={r.id}>
                      <button
                        type="button"
                        draggable={r.usable}
                        disabled={!r.usable}
                        onDragStart={(e) => {
                          e.dataTransfer.setData('text/plain', r.id);
                          e.dataTransfer.effectAllowed = 'copy';
                          setPicked(r.id);
                        }}
                        onDragEnd={() => setOver(null)}
                        onClick={() => setPicked((p) => (p === r.id ? null : r.id))}
                        aria-pressed={on}
                        title={r.usable ? r.sub : 'Muhrlanmagan dalil ekspertizaga yuborilmaydi'}
                        className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-xl border text-left transition-colors ${
                          !r.usable ? 'opacity-45 cursor-not-allowed border-transparent' : on ? 'border-ds-accent bg-ds-accent/10 cursor-grab' : 'border-transparent hover:bg-ds-surface-2 cursor-grab'
                        }`}
                      >
                        <span className={`w-6 h-6 rounded-md shrink-0 flex items-center justify-center text-[11px] font-black font-mono ${r.id === VICTIM_ID ? 'bg-ds-accent-2/25 text-violet-200 light:text-violet-700' : 'bg-amber-400 text-[#1F1300]'}`}>
                          {r.id === VICTIM_ID ? <UserRound className="w-3.5 h-3.5" /> : r.no}
                        </span>
                        <span className="flex-1 min-w-0 text-[13px] text-ds-fg truncate">{r.title}</span>
                        <span className="flex gap-0.5 shrink-0">
                          {chosen.map((c) => {
                            const I = EXP_ICONS[c];
                            return <I key={c} className="w-3.5 h-3.5 text-ds-accent" aria-label={expName(c)} />;
                          })}
                        </span>
                        {r.badPackage && <span className="w-1.5 h-1.5 rounded-full bg-ds-danger shrink-0" title="noto‘g‘ri qadoq" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>

            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
              {EXPERTISES.map((x) => {
                const XIcon = EXP_ICONS[x.id];
                const inCol = rows.filter((r) => (s3.assigned[r.id] ?? []).includes(x.id));
                const canDrop = picked !== null && !(s3.assigned[picked] ?? []).includes(x.id);
                return (
                  <section
                    key={x.id}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'copy';
                      if (over !== x.id) setOver(x.id);
                    }}
                    onDragLeave={() => setOver((o) => (o === x.id ? null : o))}
                    onDrop={(e) => {
                      e.preventDefault();
                      const id = e.dataTransfer.getData('text/plain');
                      if (id) assign(id, x.id);
                      setOver(null);
                      setPicked(null);
                    }}
                    onClick={() => {
                      if (picked && canDrop) {
                        assign(picked, x.id);
                        setPicked(null);
                      }
                    }}
                    className={`rounded-[24px] bg-ds-surface p-3.5 min-h-[132px] border-2 transition-colors ${
                      over === x.id ? 'border-ds-accent bg-ds-accent/10' : canDrop ? 'border-dashed border-ds-accent/50 cursor-pointer hover:bg-ds-accent/5' : 'border-transparent'
                    }`}
                    aria-label={`${x.title} ekspertizasi`}
                  >
                    <header className="flex items-center gap-2 mb-2" title={x.what}>
                      <span className="w-8 h-8 rounded-xl bg-ds-accent/12 text-ds-accent flex items-center justify-center shrink-0">
                        <XIcon className="w-4 h-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-[13.5px] font-bold text-ds-fg leading-tight">{x.title}</div>
                        <div className="text-[11px] text-ds-muted">{x.days} kun</div>
                      </div>
                      {inCol.length > 0 && <span className="text-xs font-mono text-ds-muted">{inCol.length}</span>}
                    </header>
                    <div className="flex flex-wrap gap-1.5">
                      <AnimatePresence initial={false}>
                        {inCol.map((r) => (
                          <motion.span
                            key={r.id}
                            layout
                            initial={{ opacity: 0, scale: 0.85 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.85 }}
                            className="inline-flex items-center gap-1 max-w-full pl-1 pr-1 py-0.5 rounded-lg bg-ds-surface-2 border border-ds-border text-[12px] text-ds-fg"
                          >
                            {r.id === VICTIM_ID ? <UserRound className="w-3.5 h-3.5 text-violet-400 mx-0.5" /> : <b className="font-mono text-amber-500 px-0.5">{r.no}</b>}
                            <span className="truncate max-w-[110px]">{r.id === VICTIM_ID ? 'Jabrlanuvchi' : r.title}</span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                unassign(r.id, x.id);
                              }}
                              aria-label={`${r.title} — olib tashlash`}
                              className="w-4 h-4 rounded flex items-center justify-center text-ds-muted hover:text-ds-danger cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </motion.span>
                        ))}
                      </AnimatePresence>
                      {inCol.length === 0 && <span className="text-[12px] text-ds-muted/70">{canDrop ? 'Bosing — qo‘shiladi' : 'Bu yerga torting'}</span>}
                    </div>
                  </section>
                );
              })}
            </div>
          </div>

          <section className="rounded-[28px] bg-ds-surface px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-sm text-ds-muted">
              Tayinlangan: <b className="text-ds-fg">{total}</b>
              {maxDays > 0 && <> · eng uzog‘i <b className="text-ds-fg">{maxDays} kun</b></>}
            </div>
            <span className="flex items-center gap-2 self-end sm:self-auto">
            <DemoSkip label="Demo: saralash" onClick={() => patch((r) => demoSection.s3Sort(r))} />
            <button
              type="button"
              onClick={finishSorting}
              disabled={total === 0}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-ds-primary hover:bg-ds-primary-hover text-white font-bold text-sm cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <PenLine className="w-4 h-4" /> Saralashni yakunlash va qaror yozish
            </button>
            </span>
          </section>
        </>
      )}

      {/* ---------------- 2. Qaror ---------------- */}
      {step === 2 && mine && (
        <>
          <Stage3DecisionEditor store={store} type={mine} />
          <section className="rounded-[28px] bg-ds-surface px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-sm text-ds-muted">
              {s3.decision ? (
                <>
                  Qarorlar tayyor: <b className="text-ds-fg">{types.length}</b> ta ekspertiza{maxDays > 0 && <> · eng uzog‘i <b className="text-ds-fg">{maxDays} kun</b></>}
                </>
              ) : (
                'Qaror qabul qilingach, ekspertizaga yuborish mumkin.'
              )}
            </div>
            <div className="flex gap-2">
              {!s3.dec.accepted && (
                <button type="button" onClick={() => setS3({ sorted: false })} className="px-4 py-3 rounded-2xl border border-ds-border-strong text-sm font-semibold text-ds-fg hover:border-ds-accent cursor-pointer">
                  Saralashni o‘zgartirish
                </button>
              )}
              <button
                type="button"
                onClick={() => setSending(true)}
                disabled={!s3.decision}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-ds-primary hover:bg-ds-primary-hover text-white font-bold text-sm cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <Send className="w-4 h-4" /> Ekspertizaga yuborish
              </button>
            </div>
          </section>
        </>
      )}

      <SendToExpertise
        open={sending}
        count={types.length}
        regNo={route.regNo ?? 'M0126294/2026-1'}
        onDone={() => {
          setSending(false);
          send();
        }}
      />

      {/* ---------------- 3. Xulosalar ---------------- */}
      {step === 3 && (
        <>
          <section className="rounded-[28px] bg-ds-surface p-5 sm:p-6 space-y-3 ds-rise">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-ds-fg flex items-center gap-2"><FlaskConical className="w-5 h-5 text-ds-accent" /> Ekspert xulosalari</h2>
              <span className="text-[12px] font-mono px-2 py-0.5 rounded-full bg-ds-surface-2 text-ds-muted">keldi {arr.length - pendingArr.length}/{arr.length}</span>
              <span className="flex-1" />
              {pendingArr.length > 0 && <DemoSkip label="⏩ Tezlashtirish" title="Faqat demo: barcha xulosalarni darhol olish" onClick={fastForward} />}
            </div>
            {pendingArr.length > 0 && (
              <p className="text-[12px] text-ds-muted">O‘yin vaqti: 1 kun = 20 soniya. Xulosa kelganda qo‘ng‘iroqcha jiringlaydi va AI Prokuror Saida xabar beradi — kutish paytida boshqa ishlarni davom ettiring.</p>
            )}
            {results.length === 0 && <div className="text-sm text-ds-muted">Xulosa yo‘q: zarur ekspertizalar tayinlanmagan.</div>}
            {pendingArr.length > 0 && (
              <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {pendingArr.map((a) => (
                  <li key={a.type} className="rounded-2xl border border-dashed border-ds-border-strong p-3 flex items-center gap-3">
                    <span className="relative w-9 h-9 shrink-0 rounded-xl bg-ds-surface-2 text-ds-muted flex items-center justify-center">
                      <motion.span animate={{ rotate: [0, 180, 180, 360] }} transition={{ duration: 3, repeat: Infinity, times: [0, 0.4, 0.6, 1] }} className="inline-flex">
                        <Hourglass className="w-4 h-4" />
                      </motion.span>
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-[13px] font-semibold text-ds-fg">{a.title}</span>
                      <span className="block text-[11px] text-ds-muted">Ekspertizada · {a.daysLeft} kun qoldi · {mmss(a.msLeft)}</span>
                      <span className="mt-1.5 block h-1.5 rounded-full bg-ds-surface-2 overflow-hidden">
                        <span className="block h-full rounded-full bg-gradient-to-r from-ds-primary to-ds-accent transition-[width] duration-1000 ease-linear" style={{ width: `${Math.round(a.progress * 100)}%` }} />
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <ul className="grid md:grid-cols-2 gap-2">
              <AnimatePresence initial={false}>
                {visible.map((r, i) => (
                  <motion.li
                    key={r.key}
                    id={visible.findIndex((x) => x.exp === r.exp) === i ? `exp-${r.exp}` : undefined}
                    layout
                    initial={{ opacity: 0, y: 14, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 22, delay: (i % 4) * 0.05 }}
                    className={`rounded-2xl p-3.5 border scroll-mt-24 ${r.spoiled ? 'border-ds-danger/40 bg-ds-danger/10' : 'border-ds-border bg-ds-bg/40'}`}
                  >
                    <div className="text-[12px] text-ds-muted flex items-center gap-1.5">
                      {React.createElement(EXP_ICONS[r.exp], { className: `w-3.5 h-3.5 ${r.spoiled ? 'text-ds-danger' : 'text-ds-accent'}` })}
                      {r.obj.no ? `${r.obj.no}. ` : ''}
                      {r.obj.title} · {expName(r.exp)}
                    </div>
                    <div className="text-sm text-ds-fg mt-0.5">{r.text}</div>
                    {r.obj.noPhoto && r.obj.id !== VICTIM_ID && <div className="text-[12px] text-ds-warning mt-1">Olib qo‘yilish holati suratga olinmagan — sudda e’tiroz bo‘lishi mumkin.</div>}
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </section>

          <section className="rounded-[28px] p-6 text-white bg-[linear-gradient(160deg,#3B82F6_0%,#2563EB_45%,#1E3A8A_100%)] shadow-[0_30px_60px_-30px_rgba(37,99,235,0.9)] ds-rise">
            <div className="flex items-center gap-2 text-sm text-blue-100"><UserSearch className="w-4 h-4" /> Gumonlanuvchi profili</div>
            <div className="text-2xl font-extrabold mt-2">{identified ? 'Karimov Sardor Baxtiyorovich, 1998 y.t.' : arrivedSet.has('daktilo') || !arr.some((a) => a.type === 'daktilo') ? 'Shaxs aniqlanmadi' : 'Shaxs hali aniqlanmagan'}</div>
            <div className="text-sm text-blue-100 mt-1">
              {identified
                ? 'Barmoq izi AFIS bazasi orqali aniqlandi.'
                : arr.some((a) => a.type === 'daktilo') && !arrivedSet.has('daktilo')
                  ? 'Daktiloskopik ekspertiza xulosasi kutilmoqda — u kelgach, izlar AFIS bazasi bilan solishtiriladi.'
                  : 'Barmoq izlari bo‘yicha ekspertiza yo‘q yoki natija bermadi — faqat belgilar ma’lum.'}
            </div>
            {clues.length > 0 && (
              <ul className="mt-4 grid sm:grid-cols-2 gap-2">
                {clues.map((c) => (
                  <li key={c} className="rounded-2xl bg-white/10 px-3 py-2 text-sm">{c}</li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
};
