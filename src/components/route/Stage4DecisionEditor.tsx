// 4-bosqich ish stoli: chapda — material faktlari, talabaning kvalifikatsiyasi, JPK eslatmalari;
// o'ngda — «Jinoyat ishini qo'zg'atish va uni o'z ish yurituviga qabul qilish to'g'risida QAROR» blankasi.
// Lokal tekshiruv (cheklanmagan urinish, ball o'zgarmaydi) → AI prokuror tasdiqlaydi yoki qaytaradi →
// tasdiqlangach tekshiruv materiali «Jinoyat ishi»ga aylanib tikiladi (FileIntoCase 'sew').
import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, BookOpen, CheckCircle2, ClipboardList, FileText, Gavel, Loader2, Lock, Scale, Send, Stamp } from 'lucide-react';
import { useCurrentUser } from '../../auth/authStore';
import type { RouteStore } from './routeStore';
import { SCENE_CASE } from './stage2Data';
import { PROTOCOL_DATE } from './stage2Protocol';
import { CORRECT_FORMULA, FACTS, QUAL_FEATURES, featureLabel, formula } from './stage4Data';
import {
  Q4_BASIS,
  Q4_CAPTION,
  Q4_FACTS,
  Q4_STATIC,
  Q4_TITLE,
  assembleQ4Text,
  buildQ4Checks,
  buildQ4Sample,
  runQ4Checks,
  type Q4FieldId,
  type Q4Fields,
  type Q4Report,
} from './stage4Qaror';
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
  { k: 'Majburiyat', v: 'Jinoyat alomatlari aniqlangan har bir holatda tergovchi ish qo‘zg‘atishi shart (JPK 321).' },
  { k: 'Sabablar', v: 'Fuqarolarning arizalari; korxona, muassasa va mansabdor shaxslarning xabarlari; OAV xabarlari; tergovchi tomonidan bevosita aniqlash; aybni bo‘yniga olish (JPK 322).' },
  { k: 'Asos', v: 'Jinoyat alomatlarini ko‘rsatuvchi yetarli ma’lumotlar (JPK 322). Anonim xabar sabab bo‘la olmaydi (JPK 323).' },
  { k: 'Qaror mazmuni', v: 'Sabab va asoslar, JK moddasi (qismi, bandi), ishni o‘z yurituviga oluvchi shaxs; nusxasi nazorat qiluvchi prokurorga yuboriladi (JPK 331).' },
  { k: 'Qabul qilish', v: 'Tergovchi ishni o‘z ish yurituviga qabul qilib, dastlabki tergovni boshlaydi va prokurorni darhol xabardor qiladi (JPK 336).' },
  { k: 'Fakt bo‘yicha', v: 'Shaxs aniqlanmagan bo‘lsa, ish sodir bo‘lgan qilmish fakti bo‘yicha qo‘zg‘atiladi — hech kim gumondor deb yozilmaydi.' },
];

export const Stage4DecisionEditor: React.FC<{ store: RouteStore }> = ({ store }) => {
  const user = useCurrentUser();
  const student = user ? `${user.lastName} ${user.firstName} ${user.middleName}`.trim() : 'Talaba';
  const route = store.route;
  const s4 = route.s4;
  const dec = s4.dec;
  const locked = dec.accepted;
  const ctx = useMemo(() => ({ student, regNo: route.regNo ?? 'M0126294/2026-1' }), [student, route.regNo]);
  const checks = useMemo(() => buildQ4Checks(ctx), [ctx]);

  const [fields, setFields] = useState<Q4Fields>(() => dec.fields as Q4Fields);
  const [report, setReport] = useState<Q4Report | null>(() => (dec.attempts > 0 ? runQ4Checks(dec.fields as Q4Fields, checks) : null));
  const [allErrors, setAllErrors] = useState(false);
  const [tab, setTab] = useState<'material' | 'kval' | 'eslatma'>('material');
  const [view, setView] = useState<'mine' | 'sample'>('mine');
  const [reviewing, setReviewing] = useState(false);
  const [filing, setFiling] = useState(false);

  // Qoralama saqlanadi
  useEffect(() => {
    if (locked || JSON.stringify(fields) === JSON.stringify(dec.fields)) return;
    const t = window.setTimeout(() => store.patch((r) => ({ s4: { ...r.s4, dec: { ...r.s4.dec, fields } } })), 500);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fields]);

  const sampleOpen = locked || s4.prosecutor.status === 'returned';
  const sample = useMemo(() => (sampleOpen ? buildQ4Sample(ctx) : null), [sampleOpen, ctx]);
  const shown: Q4Fields = view === 'sample' && sample ? sample : fields;
  const readOnly = locked || view === 'sample';

  const failed = useMemo(() => (report ? report.outcomes.filter((o) => !o.passed).sort((a, b) => Number(b.critical) - Number(a.critical)) : []), [report]);
  const errFields = useMemo(() => new Set(failed.flatMap((o) => o.fields)), [failed]);
  const filledCount = Object.values(fields).filter((v) => v && v.trim()).length;
  const set = (id: Q4FieldId, v: string) => setFields((f) => ({ ...f, [id]: v }));

  const focusField = (id: Q4FieldId) => {
    setView('mine');
    window.setTimeout(() => {
      const el = document.getElementById(`q4-${id}`) as HTMLElement | null;
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el?.focus({ preventScroll: true });
    }, 60);
  };

  const accept = (f: Q4Fields, r: Q4Report) =>
    store.patch((st) => ({
      s4: { ...st.s4, dec: { ...st.s4.dec, fields: f, attempts: st.s4.dec.attempts + 1, lastScore: r.score, accepted: st.s4.dec.accepted || r.accepted } },
    }));

  const submit = () => {
    const r = runQ4Checks(fields, checks);
    setReport(r);
    setAllErrors(false);
    accept(fields, r);
    if (r.accepted) {
      playSuccess();
      saidaSay('Qaror rekvizitlari joyida. Endi nusxasini nazorat qiluvchi prokurorga yuboring — u qonuniylik va asoslilikni tekshiradi.', 'task');
    } else playError();
    const firstBad = r.outcomes.filter((o) => !o.passed).sort((a, b) => Number(b.critical) - Number(a.critical))[0];
    if (firstBad) focusField(firstBad.fields[0]);
  };

  // ------------------------------------------------------------------ AI prokuror
  const sendToProsecutor = async () => {
    setReviewing(true);
    const r = runQ4Checks(dec.fields as Q4Fields, checks);
    let result: { approved: boolean; resolution: string; notes: string; source: 'ai' | 'local' } | null = null;
    try {
      const ctrl = new AbortController();
      const timer = window.setTimeout(() => ctrl.abort(), 15000);
      const res = await fetch('/api/prosecutor/case-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: ctrl.signal,
        body: JSON.stringify({ engine: 'claude', text: assembleQ4Text(dec.fields as Q4Fields), expected: CORRECT_FORMULA, facts: Q4_FACTS, localScore: r.score }),
      });
      window.clearTimeout(timer);
      const data = await res.json();
      if (!res.ok || data.useFallback || typeof data.approved !== 'boolean') throw new Error('fallback');
      result = { approved: data.approved, resolution: String(data.resolution || ''), notes: String(data.notes || ''), source: 'ai' };
    } catch {
      // AI yo'q — lokal prokuror: majburiy rekvizitlar bajarilgan, qolganlari eslatma sifatida
      const minor = r.outcomes.filter((o) => !o.passed).map((o) => `${o.label} (${o.norm})`);
      result = {
        approved: r.accepted,
        resolution: r.accepted ? 'Qaror qonuniy va asosli — tasdiqlanadi.' : 'Qaror qayta ishlashga qaytariladi.',
        notes: minor.slice(0, 3).join('\n') || 'Jiddiy kamchilik yo‘q.',
        source: 'local',
      };
    }
    setReviewing(false);
    if (result.approved) {
      playSuccess();
      store.patch((st) => ({ s4: { ...st.s4, prosecutor: { status: 'approved', notes: `${result!.resolution}\n${result!.notes}`.trim(), source: result!.source } } }));
      setFiling(true);
    } else {
      playError();
      store.patch((st) => ({
        s4: { ...st.s4, dec: { ...st.s4.dec, accepted: false }, prosecutor: { status: 'returned', notes: `${result!.resolution}\n${result!.notes}`.trim(), source: result!.source } },
      }));
      setView('mine');
      saidaSay('Prokuror qarorni qaytardi. Eslatmalarni o‘qing, qarorni tuzating va qayta tekshirib yuboring.', 'warn');
    }
  };

  const onFiled = () => {
    setFiling(false);
    store.patch((st) => ({ s4: { ...st.s4, done: true } }));
    saidaSay(`Jinoyat ishi № ${SCENE_CASE.caseNumber} qo‘zg‘atildi. Bundan buyon barcha hujjatlar ishga tikiladi. Keyingi vazifa — so‘roqlar.`, 'news');
  };

  // ------------------------------------------------------------------ blanka
  const err = (id: Q4FieldId) => view === 'mine' && !locked && errFields.has(id);
  const F = (id: Q4FieldId, w: string, cap = true) => (
    <BlankLine id={`q4-${id}`} value={shown[id] ?? ''} onValue={(v) => set(id, v)} label={Q4_CAPTION[id]} width={w} caption={cap} readOnly={readOnly} error={err(id)} />
  );
  const B = (id: Q4FieldId, rows: number) => (
    <div className={`bn-block${err(id) ? ' bn-err' : ''}`}>
      <BlankArea id={`q4-${id}`} name={`q4-${id}`} value={shown[id] ?? ''} readOnly={readOnly} onValue={(v) => set(id, v)} aria-label={Q4_CAPTION[id]} rows={rows} style={{ minHeight: `${rows * 1.5}em` }} />
      {!(shown[id] ?? '').trim() && <div className="bn-cap">({Q4_CAPTION[id]})</div>}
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

  const sheet = (
    <div className="w-max mx-auto" style={{ zoom } as React.CSSProperties}>
      <div className="bn-page shadow-[0_8px_30px_rgba(0,0,0,0.18)]">
        <p className="bn-title bn-sp">QAROR</p>
        <p className="bn-c">(jinoyat ishini qo‘zg‘atish va uni o‘z ish yurituviga qabul qilish to‘g‘risida)</p>
        <div className="bn-gap" />
        <div className="bn-row">
          {F('sana', '16em')}
          {F('hudud', '13em')}
        </div>
        <div className="bn-gap" />
        <p className="bn-p">
          {F('tuzuvchi', '100%')}, № {F('material', '14em', false)} tekshiruv materialini ko‘rib chiqib,
        </p>
        <div className="bn-gap" />
        <p className="bn-title bn-sp">ANIQLADIM:</p>
        {B('aniqladi', 5)}
        <p className="bn-p" style={{ marginTop: '.5em' }}>
          Jinoyat ishini qo‘zg‘atish uchun sabab: {F('sabab', '100%')}.
        </p>
        <p className="bn-p">Jinoyat alomatlarini ko‘rsatuvchi asoslar:</p>
        {B('asos', 3)}
        <p className="bn-p" style={{ marginTop: '.5em' }}>{Q4_STATIC.boshi}</p>
        <div className="bn-gap" />
        <p className="bn-title bn-sp">QAROR QILDIM:</p>
        <p className="bn-p">1. Sodir etilgan qilmish yuzasidan {F('modda', '100%')} alomatlari bo‘yicha jinoyat ishi qo‘zg‘atilsin.</p>
        <p className="bn-p">2. Jinoyat ishi {F('qabul', '8em')} ish yurituviga qabul qilinsin va dastlabki tergov boshlansin.</p>
        <p className="bn-p">3. Qaror nusxasi {F('prokuror', '15em')}ga darhol yuborilsin.</p>
        <p className="bn-p">4. Jinoyat ishi qo‘zg‘atilgani haqida {F('xabar', '15em')} xabardor qilinsin.</p>
        <p className="bn-p">5. Zudlik choralari:</p>
        {B('choralar', 2)}
        <div className="bn-gap" />
        <div className="bn-sign bn-b">
          <span>
            Yunusobod tumani IIB
            <br />
            Tergov bo‘limi tergovchisi
          </span>
          <span className="bn-s">(imzo)</span>
          <span>{initials(student)}</span>
        </div>
        {s4.prosecutor.status === 'approved' && (
          <p className="bn-np" style={{ marginTop: '1em', fontSize: '12pt' }}>
            Qaror nusxasini oldim. Yunusobod tumani prokurori ________ · {PROTOCOL_DATE}
          </p>
        )}
      </div>
    </div>
  );

  const facts = FACTS.filter((f) => f.bin !== 'ahamiyatsiz');
  const myFeatures = QUAL_FEATURES.filter((f) => s4.qual[f.id]);
  const pStatus = s4.prosecutor.status;

  return (
    <section className="space-y-3" aria-label={Q4_TITLE}>
      <style>{SHEET_CSS}</style>
      <FileIntoCase
        open={filing}
        mode="sew"
        docTitle="Jinoyat ishini qo‘zg‘atish to‘g‘risida qaror"
        label={`№ ${SCENE_CASE.caseNumber}`}
        items={caseMaterials(route, { opening: true })}
        onDone={onFiled}
      />
      <div className="px-1">
        <div className="text-xs font-mono text-ds-accent">{Q4_BASIS}</div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-ds-fg">Qaror yozing: jinoyat ishini qo‘zg‘atish</h2>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] gap-3 lg:h-[calc(100vh-2rem)] lg:min-h-[640px]">
        {/* Chap panel */}
        <div data-theme="dark" className="rounded-[28px] overflow-hidden bg-[#0B111C] border border-white/10 flex flex-col min-h-[420px] lg:min-h-0">
          <div className="flex items-center gap-1 px-3 py-2.5 border-b border-white/10" role="tablist" aria-label="Ma’lumotlar">
            {[
              { id: 'material' as const, label: 'Material', icon: ClipboardList },
              { id: 'kval' as const, label: 'Kvalifikatsiya', icon: Scale },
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
            {tab === 'material' && (
              <>
                <div className="rounded-2xl bg-white/[0.04] border border-white/10 px-3 py-2.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-ds-accent">Material</div>
                  <div className="text-[13px] text-white/85 mt-0.5">№ {ctx.regNo} · {SCENE_CASE.address}</div>
                  <div className="text-[12px] text-white/60 mt-0.5">{SCENE_CASE.call}</div>
                </div>
                {facts.map((f) => (
                  <div key={f.id} className="rounded-2xl bg-white/[0.04] border border-white/10 px-3 py-2">
                    <div className={`text-[10.5px] font-bold uppercase tracking-wider ${f.bin === 'sabab' ? 'text-sky-300' : 'text-emerald-300'}`}>{f.bin === 'sabab' ? 'Sabab' : 'Asos'} · {f.src}</div>
                    <div className="text-[13px] text-white/85 leading-snug">{f.text}</div>
                  </div>
                ))}
                <div className="rounded-2xl bg-amber-400/10 border border-amber-400/30 px-3 py-2">
                  <div className="text-[10.5px] font-bold uppercase tracking-wider text-amber-300">Jabrlanuvchining tushuntirishi</div>
                  <div className="text-[13px] text-white/85 leading-snug">{Q4_FACTS[3]}</div>
                </div>
              </>
            )}
            {tab === 'kval' && (
              <>
                <div className="rounded-2xl bg-white/[0.04] border border-white/10 px-3 py-2.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-ds-accent">Sizning kvalifikatsiyangiz</div>
                  <div className="text-[15px] font-bold text-white mt-0.5">{formula(s4.qual)}</div>
                </div>
                {myFeatures.map((f) => (
                  <div key={f.id} className="rounded-2xl bg-white/[0.04] border border-white/10 px-3 py-2">
                    <div className="text-[11.5px] font-mono text-ds-accent">{featureLabel(f)}</div>
                    <div className="text-[13px] text-white/85 leading-snug">{f.title}</div>
                  </div>
                ))}
                <p className="text-[12px] text-white/55 px-1">Qarorda eng og‘ir qism va band ko‘rsatiladi; boshqa belgilar «aniqladim» qismida bayon qilinadi.</p>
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
        </div>

        {/* O'ng panel: blanka */}
        <div className="rounded-[28px] bg-ds-surface border border-ds-border flex flex-col min-h-[640px] lg:min-h-0 overflow-hidden">
          <div className="flex flex-wrap items-center gap-2 px-4 py-3 border-b border-ds-border">
            <div className="mr-auto min-w-0">
              <div className="text-sm font-bold text-ds-fg flex items-center gap-2">
                <FileText className="w-4 h-4 text-ds-accent" /> Qaror · ish qo‘zg‘atish
                {pStatus === 'approved' ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-ds-success/15 text-ds-success text-[11px]"><Stamp className="w-3 h-3" /> prokuror tasdiqladi</span>
                ) : locked ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-ds-success/15 text-ds-success text-[11px]"><Lock className="w-3 h-3" /> imzolangan</span>
                ) : null}
              </div>
              <div className="text-[12px] text-ds-muted">urinishlar: {dec.attempts}{dec.lastScore !== null && ` · oxirgi natija ${dec.lastScore}%`}</div>
            </div>
            {sampleOpen && (
              <div className="inline-flex rounded-xl border border-ds-border-strong p-0.5" role="tablist" aria-label="Qaror ko‘rinishi">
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
                  const f = buildQ4Sample(ctx);
                  const r = runQ4Checks(f, checks);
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
            {locked && pStatus !== 'approved' && (
              <button type="button" onClick={sendToProsecutor} disabled={reviewing} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-ds-success hover:brightness-110 text-white text-sm font-bold disabled:opacity-60 cursor-pointer disabled:cursor-wait transition-[filter]">
                {reviewing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Gavel className="w-4 h-4" />} {reviewing ? 'Prokuror ko‘rib chiqmoqda…' : 'Prokurorga yuborish'}
              </button>
            )}
          </div>
          <div className="flex-1 overflow-y-auto overscroll-contain bg-ds-bg">
            <AnimatePresence initial={false}>
              {pStatus !== 'none' && (
                <motion.div
                  key={`p-${pStatus}-${dec.attempts}`}
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  aria-live="polite"
                  className={`m-3 mb-0 rounded-2xl border px-4 py-3 text-sm ${pStatus === 'approved' ? 'border-ds-success/40 bg-ds-success/10' : 'border-ds-warning/50 bg-ds-warning/10'}`}
                >
                  <div className={`flex items-center gap-2 font-semibold ${pStatus === 'approved' ? 'text-ds-success' : 'text-ds-warning'}`}>
                    <Gavel className="w-4 h-4" /> Prokuror: {pStatus === 'approved' ? 'tasdiqlandi' : 'qaytarildi'}
                    <span className="text-[11px] font-normal text-ds-muted">{s4.prosecutor.source === 'ai' ? 'AI prokuror' : 'lokal tekshiruv'}</span>
                  </div>
                  <div className="mt-1.5 text-ds-fg whitespace-pre-line text-[13.5px]">{s4.prosecutor.notes}</div>
                </motion.div>
              )}
              {report && (locked ? pStatus === 'none' : !report.accepted) && (
                <motion.div
                  key={`${dec.attempts}-${locked}`}
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  aria-live="polite"
                  className={`m-3 mb-0 rounded-2xl border px-4 py-3 text-sm ${locked ? 'border-ds-success/40 bg-ds-success/10' : 'border-ds-danger/40 bg-ds-danger/10'}`}
                >
                  {locked ? (
                    <div className="flex items-center gap-2 text-ds-success font-semibold">
                      <CheckCircle2 className="w-4 h-4" /> Rekvizitlar joyida ({dec.lastScore}%). Endi «Prokurorga yuborish».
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
