// 1-bosqich: 102 xabarini qabul qilish va tergov-tezkor guruh bilan voqea joyiga chiqish.
import React, { useMemo } from 'react';
import { ArrowRight, Car, CheckCircle2, ClipboardCheck, Headphones, ListOrdered, Phone, Siren, Users, Wrench } from 'lucide-react';
import { RouteStore } from './routeStore';
import { CALL_TRANSCRIPT, CASE_164, FIRST_ACTIONS, KIT, TEAM } from './stage1Data';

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

export const Stage1Call: React.FC<{ store: RouteStore }> = ({ store }) => {
  const { route, patch, addViolation, goStage } = store;

  const priorityDone = route.priority.length === FIRST_ACTIONS.length;
  const teamChosen = route.team.length > 0;
  const kitChosen = route.kit.length > 0;

  const clickPriority = (id: string) => {
    if (route.priority.includes(id)) return;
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

  const depart = () => {
    if (!route.registered) {
      addViolation({ id: 's1-reg', stage: 1, cost: 10, text: '102 xabari ro‘yxatga olinmasdan guruh yo‘lga chiqdi — xabar hujjatlashtirilmagan.', law: 'JPK 322-modda' });
    }
    review.teamMissing.forEach((t) =>
      addViolation({ id: `s1-team-${t.id}`, stage: 1, cost: 5, text: `Guruhda yo‘q: ${t.title}. ${t.why}`, law: 'JPK 135–141' })
    );
    review.teamExtra.forEach((t) =>
      addViolation({ id: `s1-extra-${t.id}`, stage: 1, cost: 3, text: `Guruhga ortiqcha qo‘shildi: ${t.title}. ${t.why}`, law: 'JPK 135–141' })
    );
    review.kitMissing.forEach((k) =>
      addViolation({ id: `s1-kitm-${k.id}`, stage: 1, cost: 3, text: `Olinmadi: ${k.title}. ${k.why}`, law: 'JPK 135–141' })
    );
    review.kitExtra.forEach((k) =>
      addViolation({ id: `s1-kitx-${k.id}`, stage: 1, cost: 3, text: `${k.title}: ${k.why}`, law: 'JPK 135–141' })
    );
    const mistakes = review.teamMissing.length + review.teamExtra.length + review.kitExtra.length + review.kitMissing.length + (route.registered ? 0 : 1);
    patch({ departedAt: Date.now(), minutes: 2 + 6 + 14 + mistakes * 3 });
    goStage(2);
  };

  return (
    <div className="space-y-4">
      {/* Qo'ng'iroq */}
      <Block n={1} title="102 ga qo‘ng‘iroq" icon={Phone} done={route.registered}>
        <div className="grid lg:grid-cols-[1fr_280px] gap-5">
          <div className="rounded-xl bg-ds-bg/60 border border-ds-border p-4 space-y-2.5 max-h-[340px] overflow-y-auto" aria-label="Qo‘ng‘iroq yozuvi">
            <div className="flex items-center gap-2 text-[11px] font-mono text-ds-danger mb-1">
              <span className="w-2 h-2 rounded-full bg-ds-danger animate-pulse" /> KIRUVCHI QO‘NG‘IROQ · {CASE_164.time}
            </div>
            {CALL_TRANSCRIPT.map((l, i) => (
              <div key={i} className={`flex ${l.who === 'op' ? 'justify-start' : 'justify-end'}`}>
                <div className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${l.who === 'op' ? 'bg-ds-surface-2 text-ds-fg rounded-tl-sm' : 'bg-ds-primary/20 border border-ds-primary/30 text-ds-fg rounded-tr-sm'}`}>
                  <div className="text-[10px] font-semibold text-ds-muted mb-0.5">{l.who === 'op' ? 'Operator' : 'Qo‘shni (arizachi)'}</div>
                  {l.text}
                </div>
              </div>
            ))}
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
        <p className="text-sm text-ds-muted mb-3">Harakatlarni bajarilish tartibida bosing: avval eng muhimi.</p>
        <div className="grid sm:grid-cols-2 gap-2.5">
          {FIRST_ACTIONS.map((a) => {
            const pos = route.priority.indexOf(a.id);
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => clickPriority(a.id)}
                className={`text-left rounded-xl border p-3.5 transition-all cursor-pointer ${pos >= 0 ? 'border-ds-accent/50 bg-ds-accent/10' : 'border-ds-border hover:border-ds-border-strong hover:bg-ds-surface-2'}`}
              >
                <div className="flex items-center gap-2.5">
                  <span className={`w-7 h-7 rounded-lg shrink-0 flex items-center justify-center font-mono font-bold text-sm ${pos >= 0 ? 'bg-ds-accent text-[#04121A]' : 'bg-ds-bg border border-ds-border text-ds-muted'}`}>
                    {pos >= 0 ? pos + 1 : '·'}
                  </span>
                  <span className="font-semibold text-ds-fg text-sm">{a.title}</span>
                </div>
                {priorityDone && <div className="text-[12px] text-ds-muted mt-2 pl-9">{a.why}</div>}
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
      <Block n={3} title="Tergov-tezkor guruh tarkibi" icon={Users} done={teamChosen && priorityDone} locked={!priorityDone}>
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
                className={`text-left rounded-xl border p-3.5 transition-all cursor-pointer ${on ? 'border-ds-primary bg-ds-primary/15' : 'border-ds-border hover:border-ds-border-strong hover:bg-ds-surface-2'}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-semibold text-sm text-ds-fg">{t.title}</span>
                  {on && <CheckCircle2 className="w-4 h-4 text-ds-accent shrink-0" />}
                </div>
                <div className="text-[12px] text-ds-muted mt-1">{t.role}</div>
              </button>
            );
          })}
        </div>
      </Block>

      {/* Jihozlar */}
      <Block n={4} title="Jihozlar" icon={Wrench} done={kitChosen && priorityDone && teamChosen} locked={!priorityDone || !teamChosen}>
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
                className={`text-left rounded-xl border p-3.5 transition-all cursor-pointer ${on ? 'border-ds-primary bg-ds-primary/15' : 'border-ds-border hover:border-ds-border-strong hover:bg-ds-surface-2'}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-semibold text-sm text-ds-fg">{k.title}</span>
                  {on && <CheckCircle2 className="w-4 h-4 text-ds-accent shrink-0" />}
                </div>
                <div className="text-[12px] text-ds-muted mt-1">{k.role}</div>
              </button>
            );
          })}
        </div>
      </Block>

      {/* Chiqish */}
      <section className={`rounded-[28px] bg-[linear-gradient(120deg,var(--ds-surface),rgba(37,99,235,0.22))] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${!kitChosen || !teamChosen || !priorityDone ? 'opacity-40 pointer-events-none' : ''}`}>
        <div className="flex items-center gap-3">
          <Siren className="w-6 h-6 text-ds-danger" />
          <div>
            <div className="font-bold text-ds-fg">Guruh tayyor bo‘lsa — yo‘lga</div>
            <div className="text-sm text-ds-muted">Xatolar voqea joyiga kechikib yetib borishingizga olib keladi.</div>
          </div>
        </div>
        <button
          type="button"
          onClick={depart}
          className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-ds-primary hover:bg-ds-primary-hover text-white font-bold text-sm cursor-pointer shadow-[0_0_0_1px_rgba(0,194,255,0.35),0_0_30px_-8px_rgba(37,99,235,0.9)]"
        >
          <Car className="w-4 h-4" /> Voqea joyiga chiqish <ArrowRight className="w-4 h-4" />
        </button>
      </section>
    </div>
  );
};
