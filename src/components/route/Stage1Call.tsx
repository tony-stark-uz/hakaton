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
import { CALL_TRANSCRIPT, CASE_164, FIRST_ACTIONS, KIT, TEAM, nextRegNo } from './stage1Data';
import { speak, stopSpeaking, useSpokenProgress } from '../voice/voice';
import { SpokenText } from '../voice/VoiceUi';
import { IncomingCall } from './IncomingCall';
import { playBlip } from './sfx';
import { DemoSkip } from './DemoSkip';
import { demoSection } from './demoAutopass';

const Block: React.FC<{
  n: number;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  done: boolean;
  locked?: boolean;
  hint?: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
}> = ({ n, title, icon: Icon, done, locked, hint, aside, children }) => (
  <section
    className={`rounded-[24px] border bg-ds-surface p-4 sm:p-5 transition-opacity ds-rise ${locked ? 'opacity-40 pointer-events-none select-none' : ''} ${done ? 'border-ds-success/30' : 'border-transparent'}`}
    aria-disabled={locked}
  >
    <header className="flex items-center gap-2.5 mb-3 min-w-0">
      <span className={`w-7 h-7 shrink-0 rounded-lg flex items-center justify-center text-[13px] font-bold font-mono ${done ? 'bg-ds-success text-white' : 'bg-ds-bg border border-ds-border text-ds-fg'}`}>
        {done ? '✓' : n}
      </span>
      <Icon className="w-4 h-4 shrink-0 text-ds-accent" />
      <h2 className="text-base font-bold text-ds-fg shrink-0">{title}</h2>
      {hint && <span className="hidden md:block text-[12px] text-ds-muted truncate min-w-0">· {hint}</span>}
      {aside && <span className="ml-auto shrink-0">{aside}</span>}
    </header>
    {children}
  </section>
);

const Count: React.FC<{ n: number; of?: number }> = ({ n, of }) => (
  <span className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-semibold ${n > 0 ? 'bg-ds-accent/15 text-ds-accent' : 'bg-ds-surface-2 text-ds-muted'}`}>
    {of ? `${n}/${of}` : `${n} ta`}
  </span>
);

/** Ixcham tanlov plitkasi (guruh va jihozlar) */
const Tile: React.FC<{ on: boolean; onClick: () => void; icon: LucideIcon; tone: IconTone; title: string; sub: string }> = ({ on, onClick, icon, tone, title, sub }) => (
  <button
    type="button"
    aria-pressed={on}
    onClick={onClick}
    title={sub}
    className={`group relative text-left rounded-xl border px-2.5 py-2 transition-[color,background-color,border-color,box-shadow] cursor-pointer flex items-center gap-2.5 ${on ? 'border-ds-primary/70 bg-ds-primary/15' : 'border-ds-border hover:border-ds-border-strong hover:bg-ds-surface-2'}`}
  >
    <ChoiceIcon icon={icon} tone={tone} active={on} size="sm" />
    <span className="min-w-0 flex-1">
      <span className="block font-semibold text-[13px] text-ds-fg leading-tight truncate">{title}</span>
      <span className="block text-[11px] text-ds-muted leading-tight truncate mt-0.5">{sub}</span>
    </span>
    <CheckCircle2 className={`w-4 h-4 shrink-0 transition-opacity ${on ? 'text-ds-accent opacity-100' : 'opacity-0'}`} aria-hidden="true" />
  </button>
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
    let cancelled = false;
    let t = 0;
    const next = (ms: number) => {
      t = window.setTimeout(() => {
        setShown((n) => n + 1);
        playBlip();
      }, ms);
    };
    if (shown === 0) {
      next(500);
    } else {
      // Satr ovoz bilan birga ochiladi; keyingisi — ovoz tugagach. Ovoz bo'lmasa — o'qish vaqti bo'yicha.
      const l = CALL_TRANSCRIPT[shown - 1];
      const started = Date.now();
      void speak(l.text, l.who === 'op' ? 'operator' : 'caller', { mood: l.mood }).then((played) => {
        if (cancelled) return;
        next(played ? 350 : Math.max(0, Math.min(2600, 700 + l.text.length * 18) - (Date.now() - started)));
      });
    }
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [phase, shown]);
  React.useEffect(() => () => stopSpeaking(), []);

  React.useEffect(() => {
    if (phase !== 'talking') return;
    const t = window.setInterval(() => setSecs((x) => x + 1), 1000);
    return () => window.clearInterval(t);
  }, [phase]);

  React.useEffect(() => {
    const el = logRef.current;
    if (el && phase === 'talking') el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [shown, phase]);

  // Oldingi satr hali aytilayotgan bo'lsa, keyingi «yozmoqda…» ko'rsatilmaydi
  const lastProg = useSpokenProgress(shown > 0 ? CALL_TRANSCRIPT[shown - 1].text : '');
  const mmss = `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;

  return (
    <div className="space-y-4">
      {/* Qo'ng'iroq */}
      <Block
        n={1}
        title="102 ga qo‘ng‘iroq"
        icon={Phone}
        done={route.registered}
        aside={
          !route.registered && (
            <DemoSkip
              onClick={() => {
                setPhase('done');
                setShown(CALL_TRANSCRIPT.length);
                patch((r) => demoSection.s1Call(r));
              }}
            />
          )
        }
      >
        <div className="grid lg:grid-cols-[1fr_272px] gap-3">
          {/* Suhbat */}
          <div className="rounded-2xl bg-ds-bg/60 border border-ds-border overflow-hidden flex flex-col">
            <div
              className="flex items-center justify-between gap-2 px-3.5 py-2 border-b border-ds-border text-[11px] font-mono"
              title="Qo‘ng‘iroqni diqqat bilan o‘qing: keyingi qarorlar uchun barcha belgilar shu yerda"
            >
              <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full ${phase === 'done' ? 'bg-ds-surface-2 text-ds-muted' : 'bg-ds-danger/15 text-ds-danger'}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${phase === 'done' ? 'bg-ds-muted' : 'bg-ds-danger animate-pulse'}`} />
                {phase === 'done' ? 'Yakunlandi' : phase === 'ringing' ? 'Jiringlamoqda' : 'Jonli'} · {CASE_164.time}
              </span>
              {phase === 'talking' ? (
                <span className="flex items-center gap-2">
                  <span className="flex items-end gap-[2px] h-3" aria-hidden="true">
                    {[0, 1, 2, 3, 4].map((k) => (
                      <motion.span key={k} className="w-[3px] rounded-full bg-ds-danger" animate={{ height: ['30%', '100%', '45%', '80%', '30%'] }} transition={{ duration: 0.9, repeat: Infinity, delay: k * 0.12 }} />
                    ))}
                  </span>
                  <span className="text-ds-fg tabular-nums">{mmss}</span>
                  <button type="button" onClick={() => {
                      stopSpeaking();
                      setShown(CALL_TRANSCRIPT.length);
                    }} className="px-2 py-0.5 rounded-full text-ds-link hover:bg-ds-surface-2 cursor-pointer transition-colors">
                    Hammasi
                  </button>
                </span>
              ) : (
                phase === 'done' && <span className="text-ds-muted">{CALL_TRANSCRIPT.length} ta xabar</span>
              )}
            </div>
            <div ref={logRef} className="p-3 space-y-2 max-h-[260px] overflow-y-auto overscroll-contain" aria-label="Qo‘ng‘iroq yozuvi" aria-live="polite">
              {phase === 'ringing' && <div className="py-8 text-center text-sm text-ds-muted">Qo‘ng‘iroq kutilmoqda…</div>}
              <AnimatePresence initial={false}>
                {CALL_TRANSCRIPT.slice(0, shown).map((l, i) => {
                  const op = l.who === 'op';
                  const who = op ? 'Operator' : 'Qo‘shni (arizachi)';
                  return (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 10, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ type: 'spring', stiffness: 340, damping: 26 }}
                      className={`flex items-end gap-2 ${op ? '' : 'flex-row-reverse'}`}
                    >
                      <span
                        title={who}
                        aria-hidden="true"
                        className={`w-6 h-6 shrink-0 rounded-full flex items-center justify-center ${op ? 'bg-ds-surface-2 text-ds-muted' : 'bg-ds-primary/25 text-ds-accent'}`}
                      >
                        {op ? <Headphones className="w-3.5 h-3.5" /> : <Phone className="w-3 h-3" />}
                      </span>
                      <div
                        className={`max-w-[80%] rounded-2xl px-3 py-1.5 text-[13px] leading-snug text-ds-fg ${op ? 'bg-ds-surface-2 rounded-bl-md' : 'bg-ds-primary/20 border border-ds-primary/25 rounded-br-md'}`}
                      >
                        <span className="sr-only">{who}: </span>
                        <SpokenText text={l.text} />
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
              {phase === 'talking' && shown < CALL_TRANSCRIPT.length && lastProg === null && (
                <div className={`flex items-end gap-2 ${CALL_TRANSCRIPT[shown].who === 'op' ? '' : 'flex-row-reverse'}`}>
                  <span className="w-6 h-6 shrink-0" />
                  <div className="rounded-2xl px-3 py-2.5 bg-ds-surface-2 flex gap-1" aria-label="Gapirmoqda">
                    {[0, 1, 2].map((k) => (
                      <motion.span key={k} className="w-1.5 h-1.5 rounded-full bg-ds-muted" animate={{ y: [0, -4, 0], opacity: [0.4, 1, 0.4] }} transition={{ duration: 0.8, repeat: Infinity, delay: k * 0.15 }} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Xabar kartochkasi */}
          <div className="flex flex-col gap-2">
            <div className="rounded-2xl border border-ds-border p-3 space-y-3">
              <div className="flex gap-2.5">
                <span className="w-7 h-7 shrink-0 rounded-lg bg-ds-accent/15 text-ds-accent flex items-center justify-center" aria-hidden="true">
                  <MapPinHouse className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-[10px] uppercase tracking-wide text-ds-muted">Manzil</div>
                  <div className="text-[13px] font-semibold text-ds-fg leading-snug">{CASE_164.address}</div>
                </div>
              </div>
              <div className="flex gap-2.5">
                <span className="w-7 h-7 shrink-0 rounded-lg bg-ds-danger/15 text-ds-danger flex items-center justify-center" aria-hidden="true">
                  <Scale className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-[10px] uppercase tracking-wide text-ds-muted">Dastlabki baho</div>
                  <div className="text-[13px] font-semibold text-ds-fg leading-snug">{CASE_164.article}</div>
                  <div className="text-[12px] text-ds-muted leading-snug mt-0.5">Pichoq bilan qurollangan hujum, uyga kirib, seyfdan pul olingan.</div>
                </div>
              </div>
            </div>
            {route.registered ? (
              <div className="flex items-center gap-2 h-10 px-3 rounded-xl bg-ds-success/12 border border-ds-success/30 text-ds-success">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span className="text-[13px] font-semibold whitespace-nowrap">Ro‘yxatga olindi</span>
                <span className="ml-auto text-[11px] font-mono whitespace-nowrap opacity-90">{route.regNo}</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => patch({ registered: true, regNo: nextRegNo() })}
                className="w-full inline-flex items-center justify-center gap-2 h-10 rounded-xl text-[13px] font-bold bg-ds-primary hover:bg-ds-primary-hover text-white transition-colors cursor-pointer"
              >
                <ClipboardCheck className="w-4 h-4" />
                Xabarni ro‘yxatga olish
              </button>
            )}
          </div>
        </div>
      </Block>

      {/* Birinchi harakatlar */}
      <Block
        n={2}
        title="Birinchi harakatlar tartibi"
        icon={ListOrdered}
        done={priorityDone}
        hint="muhimlik tartibida bosing; qayta bosish — bekor qiladi"
        aside={
          <span className="flex items-center gap-2">
            {!priorityDone && <DemoSkip onClick={() => patch((r) => demoSection.s1Priority(r))} />}
            {route.priority.length > 0 && !priorityDone && (
              <button type="button" onClick={() => patch({ priority: [] })} className="text-[11px] text-ds-muted hover:text-ds-fg cursor-pointer">
                Qaytadan
              </button>
            )}
            <Count n={route.priority.length} of={FIRST_ACTIONS.length} />
          </span>
        }
      >
        <div className="grid sm:grid-cols-2 gap-2">
          {FIRST_ACTIONS.map((a) => {
            const pos = route.priority.indexOf(a.id);
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => clickPriority(a.id)}
                className={`group text-left rounded-xl border px-2.5 py-2 transition-[color,background-color,border-color,box-shadow] cursor-pointer ${pos >= 0 ? 'border-ds-accent/50 bg-ds-accent/10' : 'border-ds-border hover:border-ds-border-strong hover:bg-ds-surface-2'}`}
              >
                <div className="flex items-center gap-2.5">
                  <span className={`w-6 h-6 rounded-md shrink-0 flex items-center justify-center font-mono font-bold text-[12px] ${pos >= 0 ? 'bg-ds-accent text-[#04121A]' : 'bg-ds-bg border border-ds-border text-ds-muted'}`}>
                    {pos >= 0 ? pos + 1 : '·'}
                  </span>
                  <ChoiceIcon icon={ACTION_ICONS[a.id].icon} tone={ACTION_ICONS[a.id].tone} active={pos >= 0} size="sm" />
                  <span className="font-semibold text-ds-fg text-[13px] leading-tight flex-1 min-w-0">{a.title}</span>
                </div>
                {priorityDone && <div className="text-[11px] text-ds-muted leading-snug mt-1.5 pl-[5.25rem]">{a.why}</div>}
              </button>
            );
          })}
        </div>
      </Block>

      {/* Guruh */}
      <Block
        n={3}
        title="Tergov-tezkor guruh tarkibi"
        icon={Users}
        done={teamChosen}
        hint="siz — guruh rahbari; keraklilarni oling, ortiqchasini olmang"
        aside={<span className="flex items-center gap-2"><DemoSkip onClick={() => patch((r) => demoSection.s1Team(r))} /><Count n={route.team.length} /></span>}
      >
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {TEAM.map((t) => (
            <Tile key={t.id} on={route.team.includes(t.id)} onClick={() => toggle('team', t.id)} icon={TEAM_ICONS[t.id].icon} tone={TEAM_ICONS[t.id].tone} title={t.title} sub={t.role} />
          ))}
        </div>
      </Block>

      {/* Jihozlar */}
      <Block n={4} title="Jihozlar" icon={Wrench} done={kitChosen} hint="voqea joyida faqat olganingiz bo‘ladi" aside={<span className="flex items-center gap-2"><DemoSkip onClick={() => patch((r) => demoSection.s1Kit(r))} /><Count n={route.kit.length} /></span>}>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {KIT.map((k) => (
            <Tile key={k.id} on={route.kit.includes(k.id)} onClick={() => toggle('kit', k.id)} icon={KIT_ICONS[k.id].icon} tone={KIT_ICONS[k.id].tone} title={k.title} sub={k.role} />
          ))}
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
