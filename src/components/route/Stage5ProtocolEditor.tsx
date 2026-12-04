// 5-bosqich: so'roq bayonnomasi ish stoli (guvoh / jabrlanuvchi / gumon qilinuvchi).
// Chapda — jonli so'roq (Stage5Room beradi), shaxs hujjati, aniqlangan holatlar, JPK eslatmalari;
// o'ngda — rasmiy blanka «…ni so'roq qilish BAYONNOMASI». Talaba so'roq davomida parallel yozadi.
// Tekshirish so'roq yakunlangach ochiladi. Cheklanmagan urinish, ball o'zgarmaydi; qabul qilingach jinoyat ishiga tikiladi.
import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, BookOpen, CheckCircle2, CircleDot, FileText, ListChecks, Lock, MessageSquareText, Send, UserRound, XCircle } from 'lucide-react';
import { useCurrentUser } from '../../auth/authStore';
import type { PersonId, RouteStore } from './routeStore';
import { SCENE_CASE } from './stage2Data';
import { INTERROGATION_DATE, LAWYER, PERSONS, REL_ROWS, RIGHTS_TEXT, formalQA } from './stage5Data';
import { P5_CAPTION, P5_TABLE, P5_TITLE, buildP5Checks, buildP5Sample, pressuredOf, runP5Checks, type P5FieldId, type P5Fields, type P5Report } from './stage5Protocol';
import { SHEET_CSS } from './blankCss';
import { BlankArea, BlankLine } from './BlankField';
import { playError, playSuccess } from './sfx';
import { DemoSkip, useIsDemo } from './DemoSkip';
import { DictateButton } from '../voice/VoiceUi';
import { FileIntoCase, caseMaterials } from './FileIntoCase';
import { saidaSay } from './expertiseClock';

const initials = (fio: string) => {
  const [last, first, mid] = fio.trim().split(/\s+/);
  if (!last) return '';
  return `${first ? first[0] + '.' : ''}${mid ? mid[0] + '.' : ''}${last}`;
};

const REMINDERS = [
  { k: 'Parallel yozing', v: 'So‘roq davomida bayonnomani to‘ldirib boring: javob ostidagi «Bayonnomaga» tugmasi matnni kerakli joyga qo‘shadi, keyin tahrirlang.' },
  { k: 'Rasmiy savollar', v: 'Ularni o‘zingiz bering. Ko‘rsatuvdan oldin: advokat xizmati, ko‘rsatuv tili va tarjimon, kompyuterda rasmiylashtirish, alifbo. Oxirida: o‘z xohishi bilanmi, tazyiq bo‘ldimi, qo‘shimcha va tuzatishlar. Berilmagan har biri −2 ball; so‘ralmagan savolga javob yozish — uydirma.' },
  { k: 'So‘zma-so‘z', v: 'Ko‘rsatuv birinchi shaxs tilidan, imkon qadar so‘zma-so‘z yoziladi (JPK 106).' },
  { k: 'Faqat aytilgani', v: 'So‘roqda aytilmagan faktni bayonnomaga yozish — uydirma. Boshqa dalillardan bilganingizni ham yozmang.' },
  { k: 'Anketa', v: 'Anketa shaxsni tasdiqlovchi hujjat bo‘yicha to‘ldiriladi (JPK 98) — «Shaxs» bo‘limiga qarang.' },
  { k: 'Vaqt', v: 'Bir kunda 8 soatdan ortiq so‘roq qilinmaydi (JPK 107); 22:00–06:00 da tergov harakatlari taqiqlangan (JPK 88).' },
  { k: 'Ogohlantirish', v: 'Guvoh va jabrlanuvchi JK 238, 240 bo‘yicha ogohlantiriladi; gumon qilinuvchi — yo‘q, unga gumon e’lon qilinadi (JPK 111, 117).' },
];

export type P5Insert = (id: P5FieldId, text: string) => void;

export const Stage5ProtocolEditor: React.FC<{
  store: RouteStore;
  pid: PersonId;
  /** Jonli so'roq paneli (Stage5Room) */
  chat: React.ReactNode;
  /** Shaxs dosyesi (surat, himoyachi, muloqot ishonchi) */
  dossier?: React.ReactNode;
  /** So'roq yakunlangan — tekshirishga ruxsat */
  finished: boolean;
  /** So'roq panelidan bayonnomaga matn qo'shish uchun */
  insertRef?: React.MutableRefObject<P5Insert | null>;
}> = ({ store, pid, chat, dossier, finished, insertRef }) => {
  const user = useCurrentUser();
  const student = user ? `${user.lastName} ${user.firstName} ${user.middleName}`.trim() : 'Talaba';
  const route = store.route;
  const person = route.s5.persons[pid];
  const meta = PERSONS[pid];
  const doc = person.doc;
  const locked = doc.accepted;
  const ctx = useMemo(() => ({ pid, student, person }), [pid, student, person]);
  const checks = useMemo(() => buildP5Checks(ctx), [ctx]);

  const [fields, setFields] = useState<P5Fields>(() => doc.fields as P5Fields);
  const [report, setReport] = useState<P5Report | null>(() => (doc.attempts > 0 ? runP5Checks(doc.fields as P5Fields, checks) : null));
  const [allErrors, setAllErrors] = useState(false);
  const [tab, setTab] = useState<'soroq' | 'shaxs' | 'holat' | 'eslatma'>('soroq');
  const [view, setView] = useState<'mine' | 'sample'>('mine');
  const [filing, setFiling] = useState(false);

  const setDoc = (d: Partial<typeof doc>) =>
    store.patch((r) => ({ s5: { ...r.s5, persons: { ...r.s5.persons, [pid]: { ...r.s5.persons[pid], doc: { ...r.s5.persons[pid].doc, ...d } } } } }));

  useEffect(() => {
    if (locked || JSON.stringify(fields) === JSON.stringify(doc.fields)) return;
    const t = window.setTimeout(() => setDoc({ fields }), 500);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fields]);

  // Namuna: kursant uchun — qabul qilingandan keyin; demo-hisob uchun — har doim (joriy stenogramma asosida)
  const isDemo = useIsDemo();
  const canSample = locked || isDemo;
  const sample = useMemo(() => (canSample ? buildP5Sample(ctx) : null), [canSample, ctx]);
  const shown: P5Fields = view === 'sample' && sample ? sample : fields;
  const readOnly = locked || view === 'sample';
  const failed = useMemo(() => (report ? report.outcomes.filter((o) => !o.passed).sort((a, b) => Number(b.critical) - Number(a.critical)) : []), [report]);
  const errFields = useMemo(() => new Set(failed.flatMap((o) => o.fields)), [failed]);
  const filledCount = Object.values(fields).filter((v) => v && v.trim()).length;
  const set = (id: P5FieldId, v: string) => setFields((f) => ({ ...f, [id]: v }));

  const focusField = (id: P5FieldId) => {
    setView('mine');
    window.setTimeout(() => {
      const el = document.getElementById(`p5-${pid}-${id}`) as HTMLElement | null;
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el?.focus({ preventScroll: true });
    }, 60);
  };

  // So'roq panelidan: ko'p qatorli maydonlarga yangi qator bilan qo'shiladi, qisqa maydonlar almashtiriladi
  useEffect(() => {
    if (!insertRef) return;
    insertRef.current = locked
      ? null
      : (id, text) => {
          const multi = id === 'korsatma' || id === 'savollar' || id === 'dalil';
          setFields((f) => ({ ...f, [id]: multi && (f[id] ?? '').trim() ? `${(f[id] ?? '').replace(/\s+$/, '')}\n${text}` : text }));
          focusField(id);
        };
    return () => {
      insertRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [insertRef, locked, pid]);

  const accept = (f: P5Fields, r: P5Report) => {
    store.patch((st) => {
      const cur = st.s5.persons[pid].doc;
      return { s5: { ...st.s5, persons: { ...st.s5.persons, [pid]: { ...st.s5.persons[pid], doc: { ...cur, fields: f, attempts: cur.attempts + 1, lastScore: r.score, accepted: cur.accepted || r.accepted } } } } };
    });
    if (r.accepted) setFiling(true);
  };

  const submit = () => {
    const r = runP5Checks(fields, checks);
    setReport(r);
    setAllErrors(false);
    accept(fields, r);
    if (r.accepted) playSuccess();
    else playError();
    const firstBad = r.outcomes.filter((o) => !o.passed).sort((a, b) => Number(b.critical) - Number(a.critical))[0];
    if (firstBad) focusField(firstBad.fields[0]);
  };

  const onFiled = () => {
    setFiling(false);
    store.patch((st) => {
      const all = (['guvoh', 'jabrlanuvchi', 'gumon'] as const).every((k) => st.s5.persons[k].doc.accepted);
      return { s5: { ...st.s5, done: all, active: null } };
    });
    saidaSay(`${meta.role} so‘roq bayonnomasi jinoyat ishiga tikildi.`, 'news');
  };

  // ------------------------------------------------------------------ blanka
  const err = (id: P5FieldId) => view === 'mine' && !locked && errFields.has(id);
  const F = (id: P5FieldId, w: string, cap = true) => (
    <BlankLine id={`p5-${pid}-${id}`} value={shown[id] ?? ''} onValue={(v) => set(id, v)} label={P5_CAPTION[id]} width={w} caption={cap} readOnly={readOnly} error={err(id)} />
  );
  const B = (id: P5FieldId, rows: number) => (
    <div className={`bn-block${err(id) ? ' bn-err' : ''}`}>
      <BlankArea id={`p5-${pid}-${id}`} name={`p5-${pid}-${id}`} value={shown[id] ?? ''} readOnly={readOnly} onValue={(v) => set(id, v)} aria-label={P5_CAPTION[id]} rows={rows} style={{ minHeight: `${rows * 1.5}em` }} />
      {!(shown[id] ?? '').trim() && <div className="bn-cap">({P5_CAPTION[id]})</div>}
    </div>
  );
  const roleName = pid === 'guvoh' ? 'Guvoh' : pid === 'jabrlanuvchi' ? 'Jabrlanuvchi' : 'Gumon qilinuvchi';
  const Sign = ({ who, fio }: { who: string; fio?: string }) => (
    <div className="bn-sg">
      <span className="bn-b">{who}:</span>
      <span className="bn-ln" aria-label="imzo" />
      <span>{fio ? `(${initials(fio)})` : '(F.I.Sh.)'}</span>
    </div>
  );
  const formal = formalQA(pid, pressuredOf(person));
  const QA = (id: P5FieldId, q: string) => (
    <React.Fragment key={id}>
      <p className="bn-qa">
        <b>Savol:</b> {q}
      </p>
      <p className="bn-qa">
        <b>Javob:</b> {F(id, '100%', false)}
      </p>
    </React.Fragment>
  );

  const [wrap, setWrap] = useState<HTMLDivElement | null>(null);
  const [zoom, setZoom] = useState(1);
  useEffect(() => {
    if (!wrap || typeof ResizeObserver === 'undefined') return;
    const A4_PX = (210 / 25.4) * 96;
    const ro = new ResizeObserver(([e]) => setZoom(Math.min(1, e.contentRect.width / (A4_PX + 8))));
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [wrap]);

  const whom = pid === 'guvoh' ? 'Guvohni' : pid === 'jabrlanuvchi' ? 'Jabrlanuvchini' : 'Gumon qilinuvchini';
  const arts = pid === 'gumon' ? '96–108, 110–111' : '96–108, 114–120';
  const rel = REL_ROWS[pid];
  const sheet = (
    <div className="w-max mx-auto" style={{ zoom } as React.CSSProperties}>
      <div className="bn-page shadow-[0_8px_30px_rgba(0,0,0,0.18)]">
        <p className="bn-title">{whom} so‘roq qilish</p>
        <p className="bn-title">BAYONNOMASI</p>
        <div className="bn-gap" />
        <div className="bn-row">
          {F('sana', '13em')}
          {F('hudud', '12em')}
        </div>
        <div className="bn-gap" />
        <p className="bn-p">
          {F('tuzuvchi', '100%')} ushbu kun № {SCENE_CASE.caseNumber}-sonli jinoyat ishi bo‘yicha {F('joy', '20em')}da, O‘zbekiston Respublikasi JPKning {arts}-moddalari talablariga rioya qilgan holda {F('ishtirok', '18em')} {roleName.toLowerCase()} tariqasida so‘roq qildim.
        </p>
        <div className="bn-row" style={{ margin: '.3em 0' }}>
          <span>So‘roq boshlandi: soat {F('boshlandi', '4.5em', false)}da</span>
          <span>So‘roq tamomlandi: soat {F('tugadi', '4.5em', false)}da.</span>
        </div>
        <table className="bn-table">
          <tbody>
            {[...P5_TABLE, ...rel].map((r, i) => (
              <tr key={r.id} className={err(r.id) ? 'bn-err' : undefined}>
                <td className="bn-tn">{i + 1}.</td>
                <td className="bn-tl">{r.label}</td>
                <td>{F(r.id, '100%', false)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="bn-p bn-b">
          O‘zbekiston Respublikasi JPKning {F('huquq', '4em', false)}-moddasi ({roleName.toLowerCase()}ning huquq va majburiyatlari).
        </p>
        {RIGHTS_TEXT[pid].map((t, i) => (
          <p key={i} className="bn-p">
            {t}
          </p>
        ))}
        <Sign who={roleName} />
        {pid !== 'gumon' ? (
          <p className="bn-p">
            Men bila turib yolg‘on ko‘rsatuv berganlik uchun O‘zbekiston Respublikasi JKning {F('ogoh1', '3.5em', false)}-moddasi hamda ko‘rsatuv berishdan bosh tortganlik uchun JKning {F('ogoh2', '3.5em', false)}-moddasi bilan javobgarlikka tortilishim to‘g‘risida ogohlantirildim.
          </p>
        ) : (
          <p className="bn-p">
            Menga O‘zbekiston Respublikasi JKning {F('gumon', '3.5em', false)}-moddasida nazarda tutilgan jinoyatni sodir etishda gumon qilinayotganim e’lon qilindi.
          </p>
        )}
        <Sign who={roleName} />
        {formal.open.map((x) => QA(x.id, x.q))}
        <Sign who={roleName} />
        <p className="bn-p">O‘zbekiston Respublikasi JPKning 91, 106-moddalariga binoan so‘roq jarayoni videotasvirga yozib olinishi haqida ogohlantirildim.</p>
        <Sign who={roleName} />
        <p className="bn-p">Men mazkur jinoyat ishi bo‘yicha quyidagilarni ma’lum qilaman:</p>
        {B('korsatma', 6)}
        <p className="bn-p">Qo‘shimcha savollar va javoblar:</p>
        {B('savollar', 5)}
        {pid === 'gumon' && (
          <>
            <p className="bn-p">Ko‘rsatilgan dalillar va ularga javob:</p>
            {B('dalil', 3)}
          </>
        )}
        {formal.close.map((x) => QA(x.id, x.q))}
        <div className="bn-gap" />
        <Sign who={roleName} fio={meta.fio} />
        {pid === 'gumon' && <Sign who="Advokat" fio={LAWYER.fio} />}
        <div className="bn-gap" />
        <p className="bn-np">So‘roq qildim:</p>
        <div className="bn-sign">
          <span>
            Yunusobod tumani IIB
            <br />
            Tergov bo‘limi tergovchisi
          </span>
          <span className="bn-s">(imzo)</span>
          <span>{initials(student)}</span>
        </div>
      </div>
    </div>
  );

  const found = meta.facts.filter((f) => person.revealed.includes(f.id));
  const missed = meta.facts.filter((f) => !person.revealed.includes(f.id));
  const [bDate, ...bPlace] = meta.born.split(', ');
  const passport = [
    { k: 'F.I.Sh.', v: meta.fio },
    { k: 'Tug‘ilgan', v: `${bDate}; ${bPlace.join(', ')}` },
    { k: 'Millati / fuqaroligi', v: `${meta.card.nation}; ${meta.card.citizen}` },
    { k: 'Ma’lumoti, kasbi', v: meta.card.edu },
    { k: 'Ish joyi', v: meta.work },
    { k: 'Yashash joyi', v: meta.address },
    { k: 'Telefon', v: meta.card.phone },
    { k: 'Oilaviy ahvoli', v: meta.card.family },
    { k: 'Hujjat', v: meta.card.doc },
    { k: 'Sudlanganligi', v: meta.record },
    { k: 'Partiyaviyligi', v: meta.card.party },
    { k: 'Harbiy xizmat', v: meta.card.military },
    { k: 'So‘roq', v: `${INTERROGATION_DATE}, ${meta.time.start} — ${meta.time.end}; ${meta.places.find((x) => x.id === person.place)?.title ?? '—'}` },
    ...(pid === 'gumon' ? [{ k: 'Himoyachi', v: `${LAWYER.fio}, ${LAWYER.org}, order ${LAWYER.order}` }] : []),
  ];

  const tabs = [
    { id: 'soroq' as const, label: 'So‘roq', icon: MessageSquareText },
    { id: 'shaxs' as const, label: 'Shaxs', icon: UserRound },
    { id: 'holat' as const, label: `Holatlar ${found.length}/${meta.facts.length}`, icon: ListChecks },
    { id: 'eslatma' as const, label: 'JPK', icon: BookOpen },
  ];

  return (
    <section aria-label={P5_TITLE[pid]}>
      <style>{SHEET_CSS}</style>
      <FileIntoCase open={filing} mode="sew" docTitle={P5_TITLE[pid]} label={`№ ${SCENE_CASE.caseNumber}`} items={caseMaterials(route, { interrogation: pid })} onDone={onFiled} />

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] gap-3 lg:h-[calc(100vh-2rem)] lg:min-h-[640px]">
        <div data-theme="dark" className="rounded-[28px] overflow-hidden bg-[#0B111C] border border-white/10 flex flex-col h-[78vh] min-h-[480px] lg:h-auto lg:min-h-0">
          <div className="flex items-center gap-1 px-3 py-2.5 border-b border-white/10 overflow-x-auto [scrollbar-width:none]" role="tablist" aria-label="So‘roq va ma’lumotlar">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[13px] font-semibold cursor-pointer transition-colors ${tab === t.id ? 'bg-ds-accent text-[#04121A]' : 'text-white/60 hover:text-white hover:bg-white/5'}`}
              >
                <t.icon className="w-3.5 h-3.5" /> {t.label}
              </button>
            ))}
          </div>
          {tab === 'soroq' ? (
            <div className="flex-1 min-h-0 flex flex-col">{chat}</div>
          ) : (
            <div className="flex-1 overflow-y-auto overscroll-contain p-3 space-y-2">
              {tab === 'shaxs' && (
                <>
                  {dossier}
                  <div className="text-[11px] font-bold uppercase tracking-wider text-white/50 pt-1">Shaxsni tasdiqlovchi hujjat bo‘yicha (JPK 98)</div>
                  <dl className="rounded-2xl bg-white/[0.04] border border-white/10 divide-y divide-white/[0.06]">
                    {passport.map((r) => (
                      <div key={r.k} className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-2 px-3 py-1.5 text-[12.5px]">
                        <dt className="text-white/50">{r.k}</dt>
                        <dd className="text-white/90">{r.v}</dd>
                      </div>
                    ))}
                  </dl>
                </>
              )}
              {tab === 'holat' && (
                <>
                  {found.map((f) => (
                    <div key={f.id} className="flex items-start gap-1.5 text-[13px] text-white/90">
                      <CircleDot className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" /> {f.label}
                    </div>
                  ))}
                  {finished
                    ? missed.map((f) => (
                        <div key={f.id} className="flex items-start gap-1.5 text-[13px] text-white/50">
                          <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" /> Aniqlanmadi: {f.label}
                        </div>
                      ))
                    : missed.length > 0 && <p className="text-[12.5px] text-white/50">Yana {missed.length} ta muhim holat bor — ochiq savollar bering.</p>}
                  <p className="text-[12px] text-white/45 pt-1">Bayonnomaga faqat so‘roqda aytilgan holatlar yoziladi (JPK 106).</p>
                </>
              )}
              {tab === 'eslatma' &&
                REMINDERS.map((r) => (
                  <div key={r.k} className="rounded-2xl bg-white/[0.04] border border-white/10 px-3 py-2.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-ds-accent">{r.k}</div>
                    <div className="text-[13px] leading-snug text-white/85 mt-0.5">{r.v}</div>
                  </div>
                ))}
            </div>
          )}
        </div>

        <div className="rounded-[28px] bg-ds-surface border border-ds-border flex flex-col min-h-[640px] lg:min-h-0 overflow-hidden">
          <div className="flex flex-wrap items-center gap-2 px-4 py-3 border-b border-ds-border">
            <div className="mr-auto min-w-0">
              <div className="text-sm font-bold text-ds-fg flex items-center gap-2">
                <FileText className="w-4 h-4 text-ds-accent" /> Bayonnoma · {meta.short}
                {locked && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-ds-success/15 text-ds-success text-[11px]">
                    <Lock className="w-3 h-3" /> imzolangan
                  </span>
                )}
              </div>
              <div className="text-[12px] text-ds-muted">
                {finished ? `urinishlar: ${doc.attempts}${doc.lastScore !== null ? ` · oxirgi natija ${doc.lastScore}%` : ''}` : 'so‘roq davomida to‘ldirib boring'}
              </div>
            </div>
            {canSample && (
              <div className="inline-flex rounded-xl border border-ds-border-strong p-0.5" role="tablist" aria-label="Bayonnoma ko‘rinishi">
                {(['mine', 'sample'] as const).map((v) => (
                  <button key={v} type="button" role="tab" aria-selected={view === v} onClick={() => setView(v)} className={`px-3 py-1.5 rounded-lg text-[13px] font-semibold cursor-pointer transition-colors ${view === v ? 'bg-ds-primary text-white' : 'text-ds-fg hover:bg-ds-surface-2'}`}>
                    {v === 'mine' ? 'Talaba' : 'Namuna'}
                  </button>
                ))}
              </div>
            )}
            {!locked && <DictateButton />}
            {!locked && (
              <DemoSkip
                label="Demo: to‘ldirish"
                title={finished ? 'Demo: bayonnomani namuna bilan to‘ldirish va topshirish' : 'Demo: bayonnomani hozirgi stenogramma bo‘yicha to‘ldirish (tekshirish — so‘roq yakunlangach)'}
                onClick={() => {
                  const f = buildP5Sample(ctx);
                  setFields(f);
                  setView('mine');
                  if (!finished) return;
                  const r = runP5Checks(f, checks);
                  setReport(r);
                  accept(f, r);
                  playSuccess();
                }}
              />
            )}
            {!locked && (
              <button
                type="button"
                onClick={submit}
                disabled={!finished || filledCount < 3}
                title={finished ? 'Bayonnomani tekshirish' : 'Avval so‘roqni yakunlang'}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-ds-primary hover:bg-ds-primary-hover text-white text-sm font-bold disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed transition-colors"
              >
                <Send className="w-4 h-4" /> Tekshirish
              </button>
            )}
          </div>
          <div className="flex-1 overflow-y-auto overscroll-contain bg-ds-bg">
            <AnimatePresence initial={false}>
              {report && (
                <motion.div
                  key={`${doc.attempts}-${locked}`}
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  aria-live="polite"
                  className={`m-3 mb-0 rounded-2xl border px-4 py-3 text-sm ${locked ? 'border-ds-success/40 bg-ds-success/10' : 'border-ds-danger/40 bg-ds-danger/10'}`}
                >
                  {locked ? (
                    <div className="flex items-center gap-2 text-ds-success font-semibold">
                      <CheckCircle2 className="w-4 h-4" /> Bayonnoma qabul qilindi ({doc.lastScore}%). «Namuna» — sizning stenogrammangiz asosida.
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center gap-x-2 font-semibold text-ds-danger">
                        <AlertTriangle className="w-4 h-4" /> Qayta ishlashga qaytarildi · {report.score}% · {failed.length} ta kamchilik
                      </div>
                      <ul className="mt-2 space-y-1">
                        {(allErrors ? failed : failed.slice(0, 4)).map((o) => (
                          <li key={o.id}>
                            <button type="button" onClick={() => focusField(o.fields[0])} className="text-left text-ds-fg hover:text-ds-link cursor-pointer">
                              {o.critical ? <b className="text-ds-danger">● </b> : <span className="text-ds-warning">○ </span>}
                              {o.label} <span className="font-mono text-[11px] text-ds-muted">{o.norm}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                      {failed.length > 4 && (
                        <button type="button" onClick={() => setAllErrors((v) => !v)} className="mt-1.5 text-[13px] font-semibold text-ds-link hover:underline cursor-pointer">
                          {allErrors ? 'Qisqartirish' : `Yana ${failed.length - 4} ta kamchilik`}
                        </button>
                      )}
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
            <div ref={setWrap} className="p-3" data-theme="light">
              {sheet}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
