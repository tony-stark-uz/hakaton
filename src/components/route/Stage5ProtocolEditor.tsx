// 5-bosqich: so'roq bayonnomasi ish stoli (guvoh / jabrlanuvchi / gumon qilinuvchi).
// Chapda — so'roq stenogrammasi, shaxs ma'lumotlari, JPK eslatmalari; o'ngda — A4 blanka.
// Cheklanmagan urinish, ball o'zgarmaydi; qabul qilingach jinoyat ishiga tikiladi (FileIntoCase 'sew').
import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, BookOpen, CheckCircle2, FileText, Lock, MessageSquareText, Send, UserRound, XCircle } from 'lucide-react';
import { useCurrentUser } from '../../auth/authStore';
import type { PersonId, RouteStore } from './routeStore';
import { SCENE_CASE } from './stage2Data';
import { INTERROGATION_DATE, LAWYER, PERSONS } from './stage5Data';
import { P5_CAPTION, P5_LAYOUT, P5_TITLE, buildP5Checks, buildP5Sample, runP5Checks, type P5FieldId, type P5Fields, type P5Report } from './stage5Protocol';
import { SHEET_CSS } from './blankCss';
import { BlankArea, BlankLine } from './BlankField';
import { playError, playSuccess } from './sfx';
import { DemoSkip } from './DemoSkip';
import { DictateButton } from '../voice/VoiceUi';
import { FileIntoCase, caseMaterials } from './FileIntoCase';
import { saidaSay } from './expertiseClock';

const initials = (fio: string) => {
  const [last, first, mid] = fio.trim().split(/\s+/);
  if (!last) return '';
  return `${first ? first[0] + '.' : ''}${mid ? mid[0] + '.' : ''}${last}`;
};

const REMINDERS = [
  { k: 'So‘zma-so‘z', v: 'Ko‘rsatma birinchi shaxs tilidan, imkon qadar so‘zma-so‘z yoziladi (JPK 106).' },
  { k: 'Faqat aytilgani', v: 'So‘roqda aytilmagan faktni bayonnomaga yozish — uydirma. Boshqa dalillardan bilganingizni ham yozmang.' },
  { k: 'Savollar', v: 'Savollar berilish tartibida, javoblari bilan yoziladi; rad etilgan savollar ham (JPK 106).' },
  { k: 'Dalil ko‘rsatish', v: 'Ko‘rsatilgan buyum, hujjat yoki xulosa va shaxsning javobi qayd etiladi (JPK 103).' },
  { k: 'Vaqt', v: 'Bir kunda 8 soatdan ortiq so‘roq qilinmaydi (JPK 107); 22:00–06:00 da tergov harakatlari taqiqlangan (JPK 88).' },
  { k: 'Ogohlantirish', v: 'Guvoh va jabrlanuvchi JK 238, 240 bo‘yicha ogohlantiriladi; gumon qilinuvchi — yo‘q, unga JPK 46, 48 huquqlari tushuntiriladi (JPK 111, 117).' },
];

export const Stage5ProtocolEditor: React.FC<{ store: RouteStore; pid: PersonId }> = ({ store, pid }) => {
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
  const [tab, setTab] = useState<'steno' | 'shaxs' | 'eslatma'>('steno');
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

  const sample = useMemo(() => (locked ? buildP5Sample(ctx) : null), [locked, ctx]);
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
  const has = (id: P5FieldId) => P5_LAYOUT[pid].includes(id);
  const F = (id: P5FieldId, w: string, cap = true) => (
    <BlankLine id={`p5-${pid}-${id}`} value={shown[id] ?? ''} onValue={(v) => set(id, v)} label={P5_CAPTION[id]} width={w} caption={cap} readOnly={readOnly} error={err(id)} />
  );
  const B = (id: P5FieldId, rows: number) => (
    <div className={`bn-block${err(id) ? ' bn-err' : ''}`}>
      <BlankArea id={`p5-${pid}-${id}`} name={`p5-${pid}-${id}`} value={shown[id] ?? ''} readOnly={readOnly} onValue={(v) => set(id, v)} aria-label={P5_CAPTION[id]} rows={rows} style={{ minHeight: `${rows * 1.5}em` }} />
      {!(shown[id] ?? '').trim() && <div className="bn-cap">({P5_CAPTION[id]})</div>}
    </div>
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

  const whom = pid === 'guvoh' ? 'guvohni' : pid === 'jabrlanuvchi' ? 'jabrlanuvchini' : 'gumon qilinuvchini';
  const sheet = (
    <div className="w-max mx-auto" style={{ zoom } as React.CSSProperties}>
      <div className="bn-page shadow-[0_8px_30px_rgba(0,0,0,0.18)]">
        <p className="bn-title bn-sp">SO‘ROQ BAYONNOMASI</p>
        <p className="bn-c">({whom} so‘roq qilish)</p>
        <div className="bn-gap" />
        <div className="bn-row">
          {F('sana', '16em')}
          {F('joy', '17em')}
        </div>
        <p className="bn-p">So‘roq boshlandi va tugadi: {F('vaqt', '14em')}</p>
        <p className="bn-p">
          {F('tuzuvchi', '100%')} № {SCENE_CASE.caseNumber}-sonli jinoyat ishi bo‘yicha JPKning 96–106{pid === 'gumon' ? ', 110, 111' : ', 114–119'}-moddalariga rioya qilib, quyidagi shaxsni {pid === 'guvoh' ? 'guvoh' : pid === 'jabrlanuvchi' ? 'jabrlanuvchi' : 'gumon qilinuvchi'} sifatida so‘roq qildi:
        </p>
        <p className="bn-p">1. Familiyasi, ismi, otasining ismi: {F('fio', '100%', false)}</p>
        <p className="bn-p">2. Shaxsga oid ma’lumotlar:</p>
        {B('malumot', 2)}
        {has('advokat') && <p className="bn-p">Himoyachi: {F('advokat', '100%')}</p>}
        <p className="bn-p">
          {F('huquq', '100%')} ____________ (imzo)
        </p>
        {has('ogoh') && (
          <p className="bn-p">
            {F('ogoh', '100%')} ____________ (imzo)
          </p>
        )}
        {has('gumon') && <p className="bn-p">Gumon: {F('gumon', '100%')}</p>}
        {has('munosabat') && <p className="bn-p">Tomonlarga munosabati: {F('munosabat', '100%')}</p>}
        <p className="bn-p" style={{ marginTop: '.4em' }}>Ish yuzasidan quyidagilarni ko‘rsatdi:</p>
        {B('korsatma', 5)}
        <p className="bn-p">Savollar va javoblar:</p>
        {B('savollar', 5)}
        {has('dalil') && (
          <>
            <p className="bn-p">Ko‘rsatilgan dalillar va ularga javob:</p>
            {B('dalil', 3)}
          </>
        )}
        <div className="bn-gap" />
        <p className="bn-p">Bayonnoma men bilan o‘qib chiqildi. Ko‘rsatmalarim to‘g‘ri yozilgan. Qo‘shimcha va tuzatishlarim yo‘q. ____________ ({initials(meta.fio)})</p>
        {pid === 'gumon' && <p className="bn-np">Himoyachi ____________ ({initials(LAWYER.fio)})</p>}
        <div className="bn-sign bn-b">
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
  const missed = meta.facts.filter((f) => f.key && !person.revealed.includes(f.id));

  return (
    <section className="space-y-3" aria-label={P5_TITLE[pid]}>
      <style>{SHEET_CSS}</style>
      <FileIntoCase open={filing} mode="sew" docTitle={P5_TITLE[pid]} label={`№ ${SCENE_CASE.caseNumber}`} items={caseMaterials(route, { interrogation: pid })} onDone={onFiled} />

      <details className="rounded-[28px] bg-ds-surface p-4 sm:p-5" open={!doc.attempts}>
        <summary className="cursor-pointer list-none flex flex-wrap items-center gap-2">
          <MessageSquareText className="w-5 h-5 text-ds-accent" />
          <span className="font-bold text-ds-fg">So‘roq natijasi</span>
          <span className="text-[13px] text-ds-muted">
            aniqlangan holatlar {found.length}/{meta.facts.length} · savollar {person.chat.filter((t) => !t.ev).length}
          </span>
        </summary>
        <div className="mt-3 grid md:grid-cols-2 gap-2">
          {found.map((f) => (
            <div key={f.id} className="flex items-start gap-1.5 text-[13px] text-ds-fg"><CheckCircle2 className="w-4 h-4 text-ds-success shrink-0 mt-0.5" /> {f.label}</div>
          ))}
          {missed.map((f) => (
            <div key={f.id} className="flex items-start gap-1.5 text-[13px] text-ds-muted"><XCircle className="w-4 h-4 text-ds-danger shrink-0 mt-0.5" /> Aniqlanmadi: {f.label}</div>
          ))}
        </div>
        {missed.length > 0 && <p className="mt-2 text-[12.5px] text-ds-muted">Aniqlanmagan holatlarni bayonnomaga yozmang — ular so‘roqda aytilmagan (JPK 106).</p>}
      </details>

      <div className="px-1">
        <div className="text-xs font-mono text-ds-accent">JPK 90, 98–106{pid === 'gumon' ? ', 110–111' : ', 117–119'}</div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-ds-fg">{P5_TITLE[pid]}</h2>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] gap-3 lg:h-[calc(100vh-2rem)] lg:min-h-[640px]">
        <div data-theme="dark" className="rounded-[28px] overflow-hidden bg-[#0B111C] border border-white/10 flex flex-col min-h-[420px] lg:min-h-0">
          <div className="flex items-center gap-1 px-3 py-2.5 border-b border-white/10" role="tablist" aria-label="Ma’lumotlar">
            {[
              { id: 'steno' as const, label: 'Stenogramma', icon: MessageSquareText },
              { id: 'shaxs' as const, label: 'Shaxs', icon: UserRound },
              { id: 'eslatma' as const, label: 'JPK eslatma', icon: BookOpen },
            ].map((t) => (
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
          <div className="flex-1 overflow-y-auto overscroll-contain p-3 space-y-2">
            {tab === 'steno' && (
              <>
                {person.narrative && (
                  <div className="rounded-2xl bg-white/[0.04] border border-white/10 px-3 py-2.5">
                    <div className="text-[10.5px] font-bold uppercase tracking-wider text-ds-accent">Erkin hikoya</div>
                    <div className="text-[13px] text-white/85 leading-snug">{meta.narrative}</div>
                  </div>
                )}
                {person.chat.map((t, i) => (
                  <div key={i} className="rounded-2xl bg-white/[0.04] border border-white/10 px-3 py-2 text-[13px] leading-snug">
                    <div className="text-sky-300">{t.ev ? `Ko‘rsatildi: ${t.q}` : `Savol: ${t.q}`}</div>
                    <div className="text-white/85">Javob: {t.a}</div>
                  </div>
                ))}
              </>
            )}
            {tab === 'shaxs' &&
              [
                { k: 'F.I.Sh.', v: meta.fio },
                { k: 'Tug‘ilgan', v: meta.born },
                { k: 'Yashash joyi', v: meta.address },
                { k: 'Ish joyi', v: meta.work },
                { k: 'Sudlanganligi', v: meta.record },
                { k: 'So‘roq', v: `${INTERROGATION_DATE}, ${meta.time.start} — ${meta.time.end}; ${meta.places.find((x) => x.id === person.place)?.title ?? '—'}` },
                ...(pid === 'gumon' ? [{ k: 'Himoyachi', v: `${LAWYER.fio}, ${LAWYER.org}, order ${LAWYER.order}` }] : []),
              ].map((r) => (
                <div key={r.k} className="rounded-2xl bg-white/[0.04] border border-white/10 px-3 py-2.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-ds-accent">{r.k}</div>
                  <div className="text-[13px] text-white/85 mt-0.5">{r.v}</div>
                </div>
              ))}
            {tab === 'eslatma' &&
              REMINDERS.map((r) => (
                <div key={r.k} className="rounded-2xl bg-white/[0.04] border border-white/10 px-3 py-2.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-ds-accent">{r.k}</div>
                  <div className="text-[13px] leading-snug text-white/85 mt-0.5">{r.v}</div>
                </div>
              ))}
          </div>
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
              <div className="text-[12px] text-ds-muted">urinishlar: {doc.attempts}{doc.lastScore !== null && ` · oxirgi natija ${doc.lastScore}%`}</div>
            </div>
            {locked && (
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
                label="Demo: namuna"
                onClick={() => {
                  const f = buildP5Sample(ctx);
                  const r = runP5Checks(f, checks);
                  setFields(f);
                  setReport(r);
                  accept(f, r);
                  playSuccess();
                }}
              />
            )}
            {!locked && (
              <button type="button" onClick={submit} disabled={filledCount < 3} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-ds-primary hover:bg-ds-primary-hover text-white text-sm font-bold disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed transition-colors">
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
