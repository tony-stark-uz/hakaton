// 3-bosqich: olib qo'yilgan dalillarga ekspertiza tayinlash va ekspert xulosalarini olish.
// Xulosalar 2-bosqichdagi ish sifatiga bog'liq: noto'g'ri qadoqlangan biologik namuna yaroqsiz bo'lib chiqadi.
import React, { useMemo } from 'react';
import { AlertTriangle, CheckCircle2, FileSignature, FlaskConical, Send, UserRound, UserSearch } from 'lucide-react';
import { Cpu, Dna, Fingerprint, Footprints, PenLine, Stethoscope, Sword, type LucideIcon } from 'lucide-react';
import { ExpertiseId, RouteStore } from './routeStore';

const EXP_ICONS: Record<ExpertiseId, LucideIcon> = {
  daktilo: Fingerprint,
  biologik: Dna,
  trasologik: Footprints,
  sovuqqurol: Sword,
  kompyuter: Cpu,
  sudtibbiy: Stethoscope,
  xatshunoslik: PenLine,
};
import { SCENE_ZONES } from './stage2Data';
import { DISTRACTOR_NOTE, EXPERTISES, PLANS, VICTIM_ID } from './stage3Data';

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

export const Stage3Experts: React.FC<{ store: RouteStore }> = ({ store }) => {
  const { route, patch, addViolation, goStage } = store;
  const s3 = route.s3;
  const sent = s3.sentAt !== null;

  const rows: ObjectRow[] = useMemo(() => {
    const fromScene = route.s2.seized.map((s) => {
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
    return [
      ...fromScene,
      { id: VICTIM_ID, title: 'Jabrlanuvchi R. Aliyev', sub: 'Tan jarohati · kasalxonada', usable: true },
    ];
  }, [route.s2.seized]);

  const setS3 = (p: Partial<typeof s3>) => patch((r) => ({ s3: { ...r.s3, ...p } }));
  const toggle = (objId: string, exp: ExpertiseId) => {
    if (sent) return;
    const cur = s3.assigned[objId] ?? [];
    setS3({ assigned: { ...s3.assigned, [objId]: cur.includes(exp) ? cur.filter((x) => x !== exp) : [...cur, exp] } });
  };

  const send = () => {
    if (!s3.decision) {
      addViolation({ silent: true, id: 's3-decision', stage: 3, cost: 5, text: 'Ekspertiza tergovchining qarorisiz tayinlandi — xulosa dalil sifatida shubha ostida.', law: 'JPK: ekspertiza tayinlash tartibi' });
    }
    rows.filter((r) => r.usable).forEach((r) => {
      const chosen = s3.assigned[r.id] ?? [];
      if (r.distractor) {
        if (chosen.length) addViolation({ silent: true, id: `s3-dis-${r.id}`, stage: 3, cost: 2, text: `«${r.title}»: ${DISTRACTOR_NOTE}`, law: 'JPK 81-modda' });
        return;
      }
      const plan = PLANS[r.id];
      if (!plan) return;
      plan.needed.filter((n) => !chosen.includes(n)).forEach((n) =>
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
    setS3({ sentAt: Date.now(), done: true });
  };

  // Xulosalar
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

  const clues = results.filter((r) => r.clue).map((r) => r.clue as string);
  const identified = results.some((r) => r.exp === 'daktilo' && (r.obj.id === 'pichoq' || r.obj.id === 'tutqich') && !r.spoiled);
  const maxDays = Math.max(0, ...Object.values(s3.assigned).flat().map((e) => EXPERTISES.find((x) => x.id === e)?.days ?? 0));
  const usableCount = rows.filter((r) => r.usable && r.id !== VICTIM_ID).length;

  return (
    <div className="space-y-4">
      <section className="rounded-[28px] bg-ds-surface p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ds-rise">
        <div className="max-w-3xl">
          <div className="flex items-center gap-2 text-xs font-mono text-ds-accent"><FlaskConical className="w-4 h-4" /> Ekspertizalar</div>
          <p className="text-sm text-ds-fg/85 mt-2 leading-relaxed">
            Voqea joyidan muhrlangan holda olingan dalillarga mos ekspertizalarni tayinlang. Har bir ob’ekt uchun keragini tanlang —
            ortiqcha ekspertiza vaqtni oladi, tayinlanmagani esa muhim izni yo‘qotadi. Jabrlanuvchining tan jarohatini ham unutmang.
          </p>
          {route.s2.recAt === null && route.s2.seized.length > 0 && (
            <p className="mt-3 text-[13px] text-ds-warning flex gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" /> Voqea joyi videoga olinmagan: himoya barcha dalillarning qonuniyligiga e’tiroz bildirishi mumkin.
            </p>
          )}
        </div>
        <button
          type="button"
          disabled={sent}
          onClick={() => setS3({ decision: !s3.decision })}
          className={`shrink-0 inline-flex items-center gap-2 px-4 py-3 rounded-2xl text-sm font-semibold border transition-colors cursor-pointer disabled:cursor-default ${s3.decision ? 'border-ds-success/40 bg-ds-success/10 text-ds-success' : 'border-ds-border-strong bg-ds-surface-2 text-ds-fg hover:border-ds-accent'}`}
        >
          {s3.decision ? <CheckCircle2 className="w-4 h-4" /> : <FileSignature className="w-4 h-4" />}
          {s3.decision ? 'Ekspertiza tayinlash haqida qaror chiqarildi' : 'Ekspertiza tayinlash haqida qaror chiqarish'}
        </button>
      </section>

      {usableCount === 0 && (
        <section className="rounded-[28px] bg-ds-surface p-6 text-sm text-ds-muted">
          Voqea joyidan birorta ham muhrlangan dalil olinmagan. 2-bosqichga qaytib, dalillarni topib, qadoqlab muhrlang.
          <button type="button" onClick={() => goStage(2)} className="ml-2 text-ds-link underline cursor-pointer">2-bosqichga qaytish</button>
        </section>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        {rows.map((r) => {
          const chosen = s3.assigned[r.id] ?? [];
          return (
            <section key={r.id} className={`rounded-[28px] bg-ds-surface p-5 space-y-3 ${!r.usable ? 'opacity-50' : ''}`}>
              <header className="flex items-start gap-3">
                <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 font-mono font-black text-sm ${r.id === VICTIM_ID ? 'bg-ds-accent-2/25 text-violet-200 light:text-violet-700' : 'bg-amber-400 text-[#1F1300]'}`}>
                  {r.id === VICTIM_ID ? <UserRound className="w-4 h-4" /> : r.no}
                </span>
                <div className="min-w-0">
                  <div className="font-bold text-ds-fg">{r.title}</div>
                  <div className="text-[12px] text-ds-muted">{r.sub}</div>
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {r.badPackage && <span className="text-[11px] px-2 py-0.5 rounded-md bg-ds-danger/15 text-ds-danger">noto‘g‘ri qadoq</span>}
                    {r.noPhoto && r.id !== VICTIM_ID && <span className="text-[11px] px-2 py-0.5 rounded-md bg-ds-warning/15 text-ds-warning">suratga olinmagan</span>}
                  </div>
                </div>
              </header>
              {r.usable ? (
                <div className="flex flex-wrap gap-1.5">
                  {EXPERTISES.map((x) => {
                    const on = chosen.includes(x.id);
                    const XIcon = EXP_ICONS[x.id];
                    return (
                      <button
                        key={x.id}
                        type="button"
                        disabled={sent}
                        aria-pressed={on}
                        title={x.what}
                        onClick={() => toggle(r.id, x.id)}
                        className={`inline-flex items-center gap-1.5 pl-2 pr-3 py-1.5 rounded-full text-[12.5px] font-medium border transition-[color,background-color,border-color,box-shadow,transform,opacity] cursor-pointer disabled:cursor-default ${on ? 'bg-gradient-to-r from-ds-primary to-[#3B82F6] border-transparent text-white shadow-[0_6px_16px_-8px_rgba(0,194,255,0.8)]' : 'border-ds-border text-ds-fg/85 hover:border-ds-border-strong'}`}
                      >
                        <XIcon className={`w-3.5 h-3.5 ${on ? 'text-white' : 'text-ds-accent'}`} strokeWidth={2} />
                        {x.title}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="text-[13px] text-ds-muted">Muhrlanmagan dalil ekspertizaga yuborilmaydi.</div>
              )}
            </section>
          );
        })}
      </div>

      {!sent && (
        <section className="rounded-[28px] bg-[linear-gradient(120deg,var(--ds-surface),rgba(37,99,235,0.22))] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-sm text-ds-muted">
            Tayinlangan ekspertizalar: <b className="text-ds-fg">{Object.values(s3.assigned).flat().length}</b>
            {maxDays > 0 && <> · eng uzog‘i <b className="text-ds-fg">{maxDays} kun</b></>}
          </div>
          <button
            type="button"
            onClick={send}
            disabled={Object.values(s3.assigned).flat().length === 0}
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-ds-primary hover:bg-ds-primary-hover text-white font-bold text-sm cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <Send className="w-4 h-4" /> Ekspertizaga yuborish
          </button>
        </section>
      )}

      {sent && (
        <>
          <section className="rounded-[28px] bg-ds-surface p-5 sm:p-6 space-y-3 ds-rise">
            <h2 className="text-lg font-bold text-ds-fg flex items-center gap-2"><FlaskConical className="w-5 h-5 text-ds-accent" /> Ekspert xulosalari</h2>
            {results.length === 0 && <div className="text-sm text-ds-muted">Xulosa yo‘q: zarur ekspertizalar tayinlanmagan.</div>}
            <ul className="space-y-2">
              {results.map((r) => (
                <li key={r.key} className={`rounded-2xl p-3.5 border ${r.spoiled ? 'border-ds-danger/40 bg-ds-danger/10' : 'border-ds-border bg-ds-bg/40'}`}>
                  <div className="text-[12px] text-ds-muted flex items-center gap-1.5">
                    {React.createElement(EXP_ICONS[r.exp], { className: `w-3.5 h-3.5 ${r.spoiled ? 'text-ds-danger' : 'text-ds-accent'}` })}
                    {r.obj.no ? `${r.obj.no}. ` : ''}{r.obj.title} · {expName(r.exp)}
                  </div>
                  <div className="text-sm text-ds-fg mt-0.5">{r.text}</div>
                  {r.obj.noPhoto && r.obj.id !== VICTIM_ID && (
                    <div className="text-[12px] text-ds-warning mt-1">Olib qo‘yilish holati suratga olinmagan — sudda e’tiroz bo‘lishi mumkin.</div>
                  )}
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-[28px] p-6 text-white bg-[linear-gradient(160deg,#3B82F6_0%,#2563EB_45%,#1E3A8A_100%)] shadow-[0_30px_60px_-30px_rgba(37,99,235,0.9)] ds-rise">
            <div className="flex items-center gap-2 text-sm text-blue-100"><UserSearch className="w-4 h-4" /> Gumonlanuvchi profili</div>
            <div className="text-2xl font-extrabold mt-2">{identified ? 'Karimov Sardor Baxtiyorovich, 1998 y.t.' : 'Shaxs aniqlanmadi'}</div>
            <div className="text-sm text-blue-100 mt-1">
              {identified ? 'Barmoq izi AFIS bazasi orqali aniqlandi.' : 'Barmoq izlari bo‘yicha ekspertiza yo‘q yoki natija bermadi — faqat belgilar ma’lum.'}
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
