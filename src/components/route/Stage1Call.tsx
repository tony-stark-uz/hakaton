// 1-bosqich: 102 xabarini qabul qilish va tergov-tezkor guruh bilan voqea joyiga chiqish.
import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Car, CheckCircle2, ClipboardCheck, Headphones, ListOrdered, Phone, Siren, Users, Wrench } from 'lucide-react';
import {
  Ambulance,
  Briefcase,
  CarFront,
  Dog,
  Fingerprint,
  Flame,
  Flashlight,
  MapPinHouse,
  Newspaper,
  PackageCheck,
  Radar,
  Ruler,
  Scale,
  ShieldPlus,
  ShoppingBag,
  Smartphone,
  Stethoscope,
  UserSearch,
  Users as UsersIcon,
  Video,
  type LucideIcon,
} from 'lucide-react';
import { KitId, RouteStore, TeamId } from './routeStore';
import { ChoiceIcon, IconTone } from './ChoiceIcon';

const ACTION_ICONS: Record<string, { icon: LucideIcon; tone: IconTone }> = {
  tezyordam: { icon: Ambulance, tone: 'danger' },
  patrul: { icon: CarFront, tone: 'primary' },
  qidiruv: { icon: Radar, tone: 'accent' },
  guruh: { icon: UsersIcon, tone: 'violet' },
};

const TEAM_ICONS: Record<TeamId, { icon: LucideIcon; tone: IconTone }> = {
  tezkor: { icon: UserSearch, tone: 'primary' },
  kriminalist: { icon: Fingerprint, tone: 'accent' },
  kinolog: { icon: Dog, tone: 'warning' },
  uchastka: { icon: MapPinHouse, tone: 'success' },
  sudtibbiyot: { icon: Stethoscope, tone: 'danger' },
  yongin: { icon: Flame, tone: 'warning' },
  advokat: { icon: Scale, tone: 'violet' },
  jurnalist: { icon: Newspaper, tone: 'primary' },
};

const KIT_ICONS: Record<KitId, { icon: LucideIcon; tone: IconTone }> = {
  chamadon: { icon: Briefcase, tone: 'primary' },
  video: { icon: Video, tone: 'danger' },
  uv: { icon: Flashlight, tone: 'violet' },
  belgilar: { icon: Ruler, tone: 'warning' },
  qadoq: { icon: PackageCheck, tone: 'success' },
  himoya: { icon: ShieldPlus, tone: 'accent' },
  telefon: { icon: Smartphone, tone: 'primary' },
  polietilen: { icon: ShoppingBag, tone: 'warning' },
};
import { CALL_TRANSCRIPT, CASE_164, FIRST_ACTIONS, KIT, TEAM } from './stage1Data';
import { IncomingCall } from './IncomingCall';
import { playBlip } from './sfx';

const Block: React.FC<{
  n: number;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  done: boolean;
  locked?: boolean;
  children: React.ReactNode;
}> = ({ n, title, icon: Icon, done, locked, children }) => (
  <section
    className={`rounded-[28px] border bg-ds-surface p-5 sm:p-6 transition-opacity ds-rise ${locked ? 'opacity-40 pointer-events-none select-none' : ''} ${done ? 'border-ds-success/30' : 'border-transparent'}`}
    aria-disabled={locked}
  >
    <header className="flex items-center gap-3 mb-4">
      <span className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold font-mono ${done ? 'bg-ds-success text-white' : 'bg-ds-bg border border-ds-border text-ds-fg'}`}>
        {done ? '✓' : n}
      </span>
      <Icon className="w-4 h-4 text-ds-accent" />
      <h2 className="text-lg font-bold text-ds-fg">{title}</h2>
    </header>
    {children}
  </section>
);

const ScoreCount: React.FC<{ from: number; to: number }> = ({ from, to }) => {
  const [v, setV] = useState(from);
  React.useEffect(() => {
    if (from === to) return;
    let cur = from;
    const t = setInterval(() => {
      cur -= 1;
      setV(cur);
      if (cur <= to) clearInterval(t);
    }, Math.max(25, 900 / Math.max(1, from - to)));
    return () => clearInterval(t);
  }, [from, to]);
  return (
    <div className="text-right">
      <div className={`text-5xl font-black tabular-nums ${to < from ? 'text-ds-danger' : 'text-ds-success'}`}>{v}</div>
      <div className="text-xs text-ds-muted">ball{to < from ? ` · −${from - to}` : ''}</div>
    </div>
  );
};

export const Stage1Call: React.FC<{ store: RouteStore }> = ({ store }) => {
  const { route, patch, addViolation, goStage } = store;

  const priorityDone = route.priority.length === FIRST_ACTIONS.length;
  const teamChosen = route.team.length > 0;
  const kitChosen = route.kit.length > 0;
  const missingSteps = [
    !priorityDone && 'harakatlar tartibini tanlang (2-blok)',
    !teamChosen && 'guruh tarkibini tanlang (3-blok)',
    !kitChosen && 'jihozlarni tanlang (4-blok)',
  ].filter(Boolean) as string[];

  const clickPriority = (id: string) => {
    // Qayta bosish — tanlovni bekor qiladi (keyingilari bir pog'ona yuqoriga suriladi)
    if (route.priority.includes(id)) {
      patch({ priority: route.priority.filter((x) => x !== id) });
      return;
    }
    const next = [...route.priority, id];
    if (next.length === 1 && id !== 'tezyordam') {
      addViolation({ id: 's1-life', stage: 1, cost: 10, text: 'Birinchi harakat tez tibbiy yordam emas: jarohatlangan jabrlanuvchining hayoti hamma narsadan ustun.', law: 'Inson hayoti — oliy qadriyat' });
    }
    if (id === 'guruh' && !next.includes('patrul')) {
      addViolation({ id: 's1-cordon', stage: 1, cost: 5, text: 'Guruh yig‘ilguncha joy qo‘riqlanmay qoldi — izlar buzilishi mumkin.', law: 'JPK 135–141' });
    }
    patch({ priority: next });
  };

  const toggle = <T extends string>(key: 'team' | 'kit', id: T) =>
    patch((r) => {
      const list = r[key] as string[];
      return { [key]: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] } as Partial<typeof r>;
    });

  const review = useMemo(() => {
    const teamMissing = TEAM.filter((t) => t.needed && !route.team.includes(t.id));
    const teamExtra = TEAM.filter((t) => !t.needed && route.team.includes(t.id));
    const kitMissing = KIT.filter((k) => k.needed && !route.kit.includes(k.id));
    const kitExtra = KIT.filter((k) => !k.needed && route.kit.includes(k.id));
    return { teamMissing, teamExtra, kitMissing, kitExtra };
  }, [route.team, route.kit]);

  const [debrief, setDebrief] = useState<null | { before: number; after: number; good: string[] }>(null);

  const depart = () => {
    const before = Math.max(0, 100 - route.violations.reduce((sum, v) => sum + v.cost, 0));
    const add: Parameters<typeof addViolation>[0][] = [];
    if (!route.registered) {
      add.push({ id: 's1-reg', stage: 1, cost: 10, text: '102 xabari ro‘yxatga olinmasdan guruh yo‘lga chiqdi — xabar hujjatlashtirilmagan.', law: 'JPK 322-modda' });
    }
    review.teamMissing.forEach((t) =>
      add.push({ id: `s1-team-${t.id}`, stage: 1, cost: 5, text: `Guruhda yo‘q: ${t.title}. ${t.why}`, law: 'JPK 135–141' })
    );
    review.teamExtra.forEach((t) =>
      add.push({ id: `s1-extra-${t.id}`, stage: 1, cost: 3, text: `Guruhga ortiqcha qo‘shildi: ${t.title}. ${t.why}`, law: 'JPK 135–141' })
    );
    review.kitMissing.forEach((k) =>
      add.push({ id: `s1-kitm-${k.id}`, stage: 1, cost: 3, text: `Olinmadi: ${k.title}. ${k.why}`, law: 'JPK 135–141' })
    );
    review.kitExtra.forEach((k) =>
      add.push({ id: `s1-kitx-${k.id}`, stage: 1, cost: 3, text: `${k.title}: ${k.why}`, law: 'JPK 135–141' })
    );
    const fresh = add.filter((v) => !route.violations.some((x) => x.id === v.id));
    fresh.forEach((v) => addViolation({ ...v, silent: true }));
    const after = Math.max(0, before - fresh.reduce((sum, v) => sum + v.cost, 0));
    const good = [
      route.registered && 'Xabar ro‘yxatga olindi',
      route.priority[0] === 'tezyordam' && 'Birinchi — tez tibbiy yordam',
      ...TEAM.filter((t) => t.needed && route.team.includes(t.id)).map((t) => `Guruhda: ${t.title}`),
      ...KIT.filter((k) => k.needed && route.kit.includes(k.id)).map((k) => `Olindi: ${k.title}`),
    ].filter(Boolean) as string[];
    setDebrief({ before, after, good });
  };

  const goToScene = () => {
    const mistakes = route.violations.filter((v) => v.stage === 1).length;
    patch({ departedAt: Date.now(), minutes: 2 + 6 + 14 + mistakes * 3 });
    setDebrief(null);
    goStage(2);
  };

  const stage1Errors = route.violations.filter((v) => v.stage === 1);

  // 102 qo'ng'irog'i: yangi boshlangan ishda — jiringlaydi, so'ng suhbat birin-ketin ochiladi
  const fresh = !route.registered && route.priority.length === 0;
  const [phase, setPhase] = useState<'ringing' | 'talking' | 'done'>(fresh ? 'ringing' : 'done');
  const [shown, setShown] = useState(fresh ? 0 : CALL_TRANSCRIPT.length);
  const [secs, setSecs] = useState(0);
  const logRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (phase !== 'talking') return;
    if (shown >= CALL_TRANSCRIPT.length) {
      setPhase('done');
      return;
    }
    const prev = shown > 0 ? CALL_TRANSCRIPT[shown - 1].text.length : 0;
    const t = window.setTimeout(() => {
      setShown((n) => n + 1);
      playBlip();
    }, shown === 0 ? 500 : Math.min(2600, 700 + prev * 18));
    return () => window.clearTimeout(t);
  }, [phase, shown]);

  React.useEffect(() => {
    if (phase !== 'talking') return;
    const t = window.setInterval(() => setSecs((x) => x + 1), 1000);
    return () => window.clearInterval(t);
  }, [phase]);

  React.useEffect(() => {
    const el = logRef.current;
    if (el && phase === 'talking') el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [shown, phase]);

  const mmss = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;

  return (
    <div className="space-y-4">
      {/* Qo'ng'iroq */}
      <Block n={1} title="102 ga qo‘ng‘iroq" icon={Phone} done={route.registered}>
        <div className="grid lg:grid-cols-[1fr_280px] gap-5">
          <div ref={logRef} className="rounded-xl bg-ds-bg/60 border border-ds-border p-4 space-y-2.5 max-h-[340px] overflow-y-auto" aria-label="Qo‘ng‘iroq yozuvi" aria-live="polite">
            <div className="flex items-center justify-between gap-2 text-[11px] font-mono mb-1">
              <span className={`flex items-center gap-2 ${phase === 'done' ? 'text-ds-muted' : 'text-ds-danger'}`}>
                <span className={`w-2 h-2 rounded-full ${phase === 'done' ? 'bg-ds-muted' : 'bg-ds-danger animate-pulse'}`} />
                {phase === 'done' ? 'QO‘NG‘IROQ YAKUNLANDI' : 'JONLI QO‘NG‘IROQ'} · {CASE_164.time}
              </span>
              {phase === 'talking' && (
                <span className="flex items-center gap-2">
                  <span className="flex items-end gap-[2px] h-3" aria-hidden="true">
                    {[0, 1, 2, 3, 4].map((k) => (
                      <motion.span key={k} className="w-[3px] rounded-full bg-ds-danger" animate={{ height: ['30%', '100%', '45%', '80%', '30%'] }} transition={{ duration: 0.9, repeat: Infinity, delay: k * 0.12 }} />
                    ))}
                  </span>
                  <span className="text-ds-fg tabular-nums">{mmss}</span>
                  <button type="button" onClick={() => setShown(CALL_TRANSCRIPT.length)} className="text-ds-link hover:underline cursor-pointer">
                    To‘liq ko‘rsatish
                  </button>
                </span>
              )}
            </div>
            {phase === 'ringing' && (
              <div className="py-10 text-center text-sm text-ds-muted">Qo‘ng‘iroq kutilmoqda…</div>
            )}
            <AnimatePresence initial={false}>
            {CALL_TRANSCRIPT.slice(0, shown).map((l, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 14, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                className={`flex ${l.who === 'op' ? 'justify-start' : 'justify-end'}`}
              >
                <div className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${l.who === 'op' ? 'bg-ds-surface-2 text-ds-fg rounded-tl-sm' : 'bg-ds-primary/20 border border-ds-primary/30 text-ds-fg rounded-tr-sm'}`}>
                  <div className="text-[10px] font-semibold text-ds-muted mb-0.5">{l.who === 'op' ? 'Operator' : 'Qo‘shni (arizachi)'}</div>
                  {l.text}
                </div>
              </motion.div>
            ))}
            </AnimatePresence>
            {phase === 'talking' && shown < CALL_TRANSCRIPT.length && (
              <div className={`flex ${CALL_TRANSCRIPT[shown].who === 'op' ? 'justify-start' : 'justify-end'}`}>
                <div className="rounded-2xl px-3.5 py-3 bg-ds-surface-2 flex gap-1" aria-label="Gapirmoqda">
                  {[0, 1, 2].map((k) => (
                    <motion.span key={k} className="w-1.5 h-1.5 rounded-full bg-ds-muted" animate={{ y: [0, -4, 0], opacity: [0.4, 1, 0.4] }} transition={{ duration: 0.8, repeat: Infinity, delay: k * 0.15 }} />
                  ))}
                </div>
              </div>
            )}
          </div>
          <div className="space-y-3">
            <div className="rounded-xl border border-ds-border p-3 text-sm">
              <div className="text-[11px] text-ds-muted">Manzil</div>
              <div className="font-semibold text-ds-fg">{CASE_164.address}</div>
              <div className="text-[11px] text-ds-muted mt-2">Dastlabki baho</div>
              <div className="font-semibold text-ds-fg">{CASE_164.article}</div>
              <div className="text-xs text-ds-muted mt-1">Pichoq bilan qurollangan hujum, uyga kirib, seyfdan pul olingan.</div>
            </div>
            <button
              type="button"
              disabled={route.registered}
              onClick={() => patch({ registered: true })}
              className={`w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-colors cursor-pointer disabled:cursor-default ${route.registered ? 'bg-ds-success/15 text-ds-success border border-ds-success/30' : 'bg-ds-primary hover:bg-ds-primary-hover text-white'}`}
            >
              <ClipboardCheck className="w-4 h-4" />
              {route.registered ? `Ro‘yxatga olindi · ${CASE_164.caseNumber}` : 'Xabarni ro‘yxatga olish'}
            </button>
            <p className="text-[12px] text-ds-muted leading-snug flex gap-2">
              <Headphones className="w-4 h-4 shrink-0 mt-0.5" /> Qo‘ng‘iroqni diqqat bilan o‘qing: keyingi qarorlar uchun barcha belgilar shu yerda.
            </p>
          </div>
        </div>
      </Block>

      {/* Birinchi harakatlar */}
      <Block n={2} title="Birinchi harakatlar tartibi" icon={ListOrdered} done={priorityDone}>
        <p className="text-sm text-ds-muted mb-3">Harakatlarni bajarilish tartibida bosing: avval eng muhimi. Tanlanganni qayta bossangiz — bekor qilinadi.</p>
        <div className="grid sm:grid-cols-2 gap-2.5">
          {FIRST_ACTIONS.map((a) => {
            const pos = route.priority.indexOf(a.id);
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => clickPriority(a.id)}
                className={`group text-left rounded-2xl border p-3.5 transition-[color,background-color,border-color,box-shadow,transform,opacity] cursor-pointer ${pos >= 0 ? 'border-ds-accent/50 bg-ds-accent/10' : 'border-ds-border hover:border-ds-border-strong hover:bg-ds-surface-2'}`}
              >
                <div className="flex items-center gap-3">
                  <ChoiceIcon icon={ACTION_ICONS[a.id].icon} tone={ACTION_ICONS[a.id].tone} active={pos >= 0} />
                  <span className="font-semibold text-ds-fg text-sm flex-1">{a.title}</span>
                  <span className={`w-7 h-7 rounded-lg shrink-0 flex items-center justify-center font-mono font-bold text-sm ${pos >= 0 ? 'bg-ds-accent text-[#04121A]' : 'bg-ds-bg border border-ds-border text-ds-muted'}`}>
                    {pos >= 0 ? pos + 1 : '·'}
                  </span>
                </div>
                {priorityDone && <div className="text-[12px] text-ds-muted mt-2 pl-14">{a.why}</div>}
              </button>
            );
          })}
        </div>
        {route.priority.length > 0 && !priorityDone && (
          <button type="button" onClick={() => patch({ priority: [] })} className="mt-3 text-xs text-ds-muted hover:text-ds-fg underline cursor-pointer">
            Tartibni qaytadan tanlash
          </button>
        )}
      </Block>

      {/* Guruh */}
      <Block n={3} title="Tergov-tezkor guruh tarkibi" icon={Users} done={teamChosen}>
        <p className="text-sm text-ds-muted mb-3">
          Tergovchi — siz, guruh rahbari. Voqea joyiga kimlarni olib borasiz? Kerakli hamma odamni tanlang, ortiqchasini olmang.
        </p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {TEAM.map((t) => {
            const on = route.team.includes(t.id);
            return (
              <button
                key={t.id}
                type="button"
                aria-pressed={on}
                onClick={() => toggle('team', t.id)}
                className={`group relative text-left rounded-2xl border p-3.5 transition-[color,background-color,border-color,box-shadow,transform,opacity] cursor-pointer flex gap-3 ${on ? 'border-ds-primary bg-ds-primary/15' : 'border-ds-border hover:border-ds-border-strong hover:bg-ds-surface-2'}`}
              >
                <ChoiceIcon icon={TEAM_ICONS[t.id].icon} tone={TEAM_ICONS[t.id].tone} active={on} />
                <div className="min-w-0 flex-1 pr-4">
                  <div className="font-semibold text-sm text-ds-fg leading-snug">{t.title}</div>
                  <div className="text-[12px] text-ds-muted mt-0.5 leading-snug">{t.role}</div>
                </div>
                {on && <CheckCircle2 className="absolute top-3 right-3 w-4 h-4 text-ds-accent" />}
              </button>
            );
          })}
        </div>
      </Block>

      {/* Jihozlar */}
      <Block n={4} title="Jihozlar" icon={Wrench} done={kitChosen}>
        <p className="text-sm text-ds-muted mb-3">Nima olgan bo‘lsangiz, voqea joyida faqat o‘sha bo‘ladi.</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {KIT.map((k) => {
            const on = route.kit.includes(k.id);
            return (
              <button
                key={k.id}
                type="button"
                aria-pressed={on}
                onClick={() => toggle('kit', k.id)}
                className={`group relative text-left rounded-2xl border p-3.5 transition-[color,background-color,border-color,box-shadow,transform,opacity] cursor-pointer flex gap-3 ${on ? 'border-ds-primary bg-ds-primary/15' : 'border-ds-border hover:border-ds-border-strong hover:bg-ds-surface-2'}`}
              >
                <ChoiceIcon icon={KIT_ICONS[k.id].icon} tone={KIT_ICONS[k.id].tone} active={on} />
                <div className="min-w-0 flex-1 pr-4">
                  <div className="font-semibold text-sm text-ds-fg leading-snug">{k.title}</div>
                  <div className="text-[12px] text-ds-muted mt-0.5 leading-snug">{k.role}</div>
                </div>
                {on && <CheckCircle2 className="absolute top-3 right-3 w-4 h-4 text-ds-accent" />}
              </button>
            );
          })}
        </div>
      </Block>

      {/* Chiqish */}
      <section className="rounded-[28px] bg-[linear-gradient(120deg,var(--ds-surface),rgba(37,99,235,0.22))] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Siren className="w-6 h-6 text-ds-danger shrink-0" />
          <div>
            <div className="font-bold text-ds-fg">Guruh tayyor bo‘lsa — yo‘lga</div>
            {missingSteps.length > 0 ? (
              <div className="text-sm text-ds-warning">Avval bajaring: {missingSteps.join(', ')}.</div>
            ) : (
              <div className="text-sm text-ds-muted">Xatolar voqea joyiga kechikib yetib borishingizga olib keladi.</div>
            )}
          </div>
        </div>
        <button
          type="button"
          disabled={missingSteps.length > 0}
          onClick={depart}
          className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-ds-primary hover:bg-ds-primary-hover text-white font-bold text-sm cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed shadow-[0_0_0_1px_rgba(0,194,255,0.35),0_0_30px_-8px_rgba(37,99,235,0.9)]"
        >
          <Car className="w-4 h-4" /> Voqea joyiga chiqish <ArrowRight className="w-4 h-4" />
        </button>
      </section>
      <IncomingCall
        show={phase === 'ringing'}
        time={CASE_164.time}
        district="Yunusobod tumani"
        onAccept={() => setPhase('talking')}
      />

      {createPortal(
      <AnimatePresence>
        {debrief && (
          <motion.div
            className="fixed inset-0 z-[75] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-label="1-bosqich yakuni"
          >
            <motion.div
              className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-[28px] bg-ds-surface border border-ds-border p-6 sm:p-8"
              initial={{ y: 40, scale: 0.94, opacity: 0 }}
              animate={{ y: 0, scale: 1, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 220, damping: 22 }}
            >
              <div className="text-xs font-mono tracking-widest text-ds-accent">1-BOSQICH YAKUNI</div>
              <div className="flex items-end justify-between gap-4 mt-1">
                <h2 className="text-2xl font-extrabold text-ds-fg">Guruh yo‘lga tayyor</h2>
                <ScoreCount from={debrief.before} to={debrief.after} />
              </div>

              <div className="grid sm:grid-cols-2 gap-4 mt-6">
                <div>
                  <div className="text-sm font-semibold text-ds-success mb-2">To‘g‘ri qilindi ({debrief.good.length})</div>
                  <ul className="space-y-1.5">
                    {debrief.good.map((g, i) => (
                      <motion.li
                        key={g}
                        initial={{ opacity: 0, x: -12 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.25 + i * 0.07 }}
                        className="flex items-start gap-2 text-sm text-ds-fg"
                      >
                        <CheckCircle2 className="w-4 h-4 text-ds-success shrink-0 mt-0.5" /> {g}
                      </motion.li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="text-sm font-semibold text-ds-danger mb-2">Xatolar ({stage1Errors.length})</div>
                  {stage1Errors.length === 0 && (
                    <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.4 }} className="text-sm text-ds-success">
                      Xato yo‘q — a’lo!
                    </motion.div>
                  )}
                  <ul className="space-y-2">
                    {stage1Errors.map((v, i) => (
                      <motion.li
                        key={v.id}
                        initial={{ opacity: 0, x: 16, scale: 0.97 }}
                        animate={{ opacity: 1, x: [16, -4, 0], scale: 1 }}
                        transition={{ delay: 0.5 + i * 0.12, duration: 0.45 }}
                        className="flex gap-2 rounded-xl border border-ds-danger/30 bg-ds-danger/10 p-2.5"
                      >
                        <span className="shrink-0 text-[11px] font-mono font-bold text-white bg-ds-danger rounded-md px-1.5 py-0.5 self-start">−{v.cost}</span>
                        <span className="text-[13px] text-ds-fg leading-snug">{v.text}</span>
                      </motion.li>
                    ))}
                  </ul>
                </div>
              </div>

              <button
                type="button"
                onClick={goToScene}
                className="mt-7 w-full inline-flex items-center justify-center gap-2 py-4 rounded-2xl bg-ds-primary hover:bg-ds-primary-hover text-white font-bold cursor-pointer"
              >
                <Car className="w-5 h-5" /> Voqea joyiga jo‘nash <ArrowRight className="w-4 h-4" />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>,
      document.body
      )}
    </div>
  );
};
