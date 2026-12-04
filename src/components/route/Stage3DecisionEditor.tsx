// 3-bosqich ish stoli: chapda — obyektlar (2-bosqich dala daftaridan), ish ma'lumotlari va tayyor qarorlar;
// o'ngda — «Ekspertiza tayinlash to'g'risida QAROR» blankasi. Talaba bitta turini yozadi, cheklanmagan urinish,
// namuna faqat qabul qilingandan keyin. Ball (100 − Σ) bunga bog'liq emas.
import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, CheckCircle2, ClipboardList, FileStack, FileText, Lock, Package, PenLine, Send, UserRound, type LucideIcon } from 'lucide-react';
import { useCurrentUser } from '../../auth/authStore';
import type { ExpertiseId, RouteStore } from './routeStore';
import { EVIDENCE_NOTES, SCENE_CASE, SCENE_ZONES } from './stage2Data';
import { PROTOCOL_DATE, protocolCtx } from './stage2Protocol';
import {
  assignedTypes,
  buildQarorChecks,
  buildQarorSample,
  expertiseName,
  expertiseTitle,
  objectStatus,
  PKG_LABEL_TO,
  Q_BASIS,
  Q_CAPTION,
  Q_STATIC,
  qarorCtx,
  runQarorChecks,
  VICTIM_NAME,
  type QarorObject,
  type QarorReport,
  type QFieldId,
  type QFields,
} from './stage3Qaror';
import { SHEET_CSS } from './blankCss';
import { BlankArea, BlankLine } from './BlankField';
import { playError, playSuccess } from './sfx';
import { DemoSkip } from './DemoSkip';
import { DictateButton } from '../voice/VoiceUi';
import { FileIntoCase, caseMaterials, fileModeFor } from './FileIntoCase';

const initials = (fio: string) => {
  const [last, first, mid] = fio.trim().split(/\s+/);
  if (!last) return '';
  return `${first ? first[0] + '.' : ''}${mid ? mid[0] + '.' : ''}${last}`;
};
const zoneName = (id?: string) => SCENE_ZONES.find((z) => z.id === id)?.name ?? '';

export const Stage3DecisionEditor: React.FC<{ store: RouteStore; type: ExpertiseId }> = ({ store, type }) => {
  const user = useCurrentUser();
  const student = user ? `${user.lastName} ${user.firstName} ${user.middleName}`.trim() : 'Talaba';
  const route = store.route;
  const dec = route.s3.dec;
  const locked = dec.accepted;
  const ctx = useMemo(() => qarorCtx(route, student, type), [route, student, type]);
  const checks = useMemo(() => buildQarorChecks(ctx), [ctx]);
  const pc = useMemo(() => protocolCtx(route, student), [route, student]);

  const [fields, setFields] = useState<QFields>(() => dec.fields as QFields);
  const [report, setReport] = useState<QarorReport | null>(() => (dec.attempts > 0 ? runQarorChecks(dec.fields as QFields, checks) : null));
  const [allErrors, setAllErrors] = useState(false);
  // Qabul qilingach — qarorni papkaga/ishga qo'shish sahnasi
  const [filing, setFiling] = useState(false);
  const [tab, setTab] = useState<'obj' | 'ish' | 'tayyor'>('obj');
  /** O'ng panelda ko'rsatiladigan qaror: o'zimniki yoki avtomatik tuzilgan boshqa tur */
  const [doc, setDoc] = useState<ExpertiseId>(type);
  const [view, setView] = useState<'mine' | 'sample'>('mine');

  // Qoralama saqlanadi
  useEffect(() => {
    if (locked || JSON.stringify(fields) === JSON.stringify(dec.fields)) return;
    const t = window.setTimeout(() => store.patch((r) => ({ s3: { ...r.s3, dec: { ...r.s3.dec, fields } } })), 500);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fields]);

  const otherTypes = assignedTypes(route).filter((t) => t !== type);
  const isMine = doc === type;
  const sample = useMemo(() => (isMine ? (locked ? buildQarorSample(ctx) : null) : buildQarorSample(qarorCtx(route, student, doc))), [isMine, locked, ctx, route, student, doc]);
  const shown: QFields = !isMine || (view === 'sample' && sample) ? (sample as QFields) : fields;
  const readOnly = !isMine || locked || view === 'sample';

  const failed = useMemo(() => (report ? report.outcomes.filter((o) => !o.passed).sort((a, b) => Number(b.critical) - Number(a.critical)) : []), [report]);
  const errFields = useMemo(() => new Set(failed.flatMap((o) => o.fields)), [failed]);
  const filledCount = Object.values(fields).filter((v) => v && v.trim()).length;
  const set = (id: QFieldId, v: string) => setFields((f) => ({ ...f, [id]: v }));

  const focusField = (id: QFieldId) => {
    setDoc(type);
    setView('mine');
    window.setTimeout(() => {
      const el = document.getElementById(`qr-${id}`) as HTMLElement | null;
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el?.focus({ preventScroll: true });
    }, 60);
  };

  const submit = () => {
    const r = runQarorChecks(fields, checks);
    setReport(r);
    setAllErrors(false);
    store.patch((st) => ({
      s3: {
        ...st.s3,
        decision: st.s3.decision || r.accepted,
        dec: { ...st.s3.dec, fields, attempts: st.s3.dec.attempts + 1, lastScore: r.score, accepted: st.s3.dec.accepted || r.accepted },
      },
    }));
    if (r.accepted) playSuccess();
    else playError();
    if (r.accepted && !locked) setFiling(true);
    const firstBad = r.outcomes.filter((o) => !o.passed).sort((a, b) => Number(b.critical) - Number(a.critical))[0];
    if (firstBad) focusField(firstBad.fields[0]);
  };

  /** Obyekt sarlavhasini «obyektlar» bandining oxiriga qo'shadi (qadoq/muhr tafsilotini talaba o'zi yozadi) */
  const insertObject = (o: QarorObject) => {
    if (locked) return;
    const head = o.item ? `№${o.no} ${o.title.toLowerCase()} — ` : `Jabrlanuvchi ${VICTIM_NAME} — `;
    setFields((f) => ({ ...f, obyektlar: `${(f.obyektlar ?? '').replace(/\s*$/, '')}${f.obyektlar?.trim() ? '\n' : ''}${head}` }));
    focusField('obyektlar');
    window.setTimeout(() => {
      const el = document.getElementById('qr-obyektlar') as HTMLTextAreaElement | null;
      el?.setSelectionRange(el.value.length, el.value.length);
    }, 120);
  };

  const err = (id: QFieldId) => isMine && view === 'mine' && !locked && errFields.has(id);
  const F = (id: QFieldId, w: string, cap = true) => (
    <BlankLine id={`qr-${id}`} value={shown[id] ?? ''} onValue={(v) => set(id, v)} label={Q_CAPTION[id]} width={w} caption={cap} readOnly={readOnly} error={err(id)} />
  );
  const B = (id: QFieldId, rows: number) => (
    <div className={`bn-block${err(id) ? ' bn-err' : ''}`}>
      <BlankArea id={`qr-${id}`} name={`qaror-${id}`} value={shown[id] ?? ''} readOnly={readOnly} onValue={(v) => set(id, v)} aria-label={Q_CAPTION[id]} rows={rows} style={{ minHeight: `${rows * 1.5}em` }} />
      {!(shown[id] ?? '').trim() && <div className="bn-cap">({Q_CAPTION[id]})</div>}
    </div>
  );

  // A4 varaq kengligiga moslash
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
        <p className="bn-c">(ekspertiza tayinlash to‘g‘risida)</p>
        <div className="bn-gap" />
        <div className="bn-row">
          {F('sana', '16em')}
          {F('hudud', '13em')}
        </div>
        <div className="bn-gap" />
        <p className="bn-p">
          {F('tuzuvchi', '100%')} № {F('ish', '14em', false)} tekshiruv materialini ko‘rib chiqib,
        </p>
        <div className="bn-gap" />
        <p className="bn-title bn-sp">ANIQLADIM:</p>
        {B('aniqladi', 6)}
        <p className="bn-p" style={{ marginTop: '.5em' }}>{Q_STATIC.boshi(expertiseName(doc))}</p>
        <div className="bn-gap" />
        <p className="bn-title bn-sp">QAROR QILDIM:</p>
        <p className="bn-p">1. {F('turi', '17em')} ekspertizasi tayinlansin.</p>
        <p className="bn-p">2. Ekspertizani o‘tkazish {F('muassasa', '19em')} ga topshirilsin.</p>
        <p className="bn-p">3. Ekspert oldiga quyidagi savollar qo‘yilsin:</p>
        {B('savollar', 5)}
        <p className="bn-p" style={{ marginTop: '.4em' }}>4. Ekspert ixtiyoriga quyidagi obyektlar taqdim etilsin:</p>
        {B('obyektlar', 5)}
        <p className="bn-p" style={{ marginTop: '.4em' }}>5. {Q_STATIC.ogoh}</p>
        <p className="bn-p">6. Qaror bilan {F('tanish', '100%')} tanishtirilsin.</p>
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
        <div className="bn-gap" />
        <p className="bn-np" style={{ fontSize: '12pt' }}>
          Qaror menga e’lon qilindi, JPKning 179-moddasida nazarda tutilgan huquqlarim tushuntirildi: ________ ({VICTIM_NAME})
        </p>
      </div>
    </div>
  );

  // ------------------------------------------------------------------ chap panel
  const PKG_SHORT: Record<string, string> = { qogoz: 'qog‘oz konvert', karton: 'karton quti', polietilen: 'polietilen paket', ekranlangan: 'Faraday paket' };
  const ObjCard: React.FC<{ o: QarorObject }> = ({ o }) => {
    const st = objectStatus(fields.obyektlar, o);
    const n = o.item ? EVIDENCE_NOTES[o.id] : null;
    const stLabel = st === 'complete' ? 'qarorda to‘liq' : st === 'mentioned' ? 'tilga olingan — qadoq yoki muhr yetishmaydi' : 'qarorda hali yo‘q';
    const chip = 'inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10.5px] font-medium leading-none';
    return (
      <div
        className={`group relative rounded-xl bg-white/[0.04] hover:bg-white/[0.07] border border-white/10 pl-3 pr-2 py-2 transition-colors overflow-hidden`}
        title={stLabel}
      >
        <span aria-hidden className={`absolute left-0 inset-y-0 w-[3px] ${st === 'complete' ? 'bg-emerald-400' : st === 'mentioned' ? 'bg-sky-400' : 'bg-transparent'}`} />
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-md bg-amber-400 text-[#1F1300] text-[11px] font-black font-mono flex items-center justify-center shrink-0">
            {o.item ? o.no : <UserRound className="w-3.5 h-3.5" />}
          </span>
          <span className="text-[13px] font-semibold text-white truncate">{o.title}</span>
          {o.item && <span className="shrink-0 px-1.5 py-0.5 rounded-md bg-white/8 text-[10.5px] text-white/60">{zoneName(o.item.zoneId)}</span>}
          <span className="flex-1" />
          {st !== 'none' && <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${st === 'complete' ? 'text-emerald-400' : 'text-sky-400'}`} aria-label={stLabel} />}
          {!locked && (
            <button
              type="button"
              onClick={() => insertObject(o)}
              aria-label={`${o.title} — qarorga qo‘shish`}
              title="Qarorga qo‘shish"
              className="shrink-0 w-7 h-7 rounded-full bg-ds-accent/15 text-ds-accent hover:bg-ds-accent hover:text-[#04121A] flex items-center justify-center cursor-pointer transition-colors"
            >
              <PenLine className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <div className="mt-1 pl-8 text-[11.5px] leading-snug text-white/60 truncate" title={n ? n.pos : undefined}>
          {o.item ? n?.pos : 'Kasalxonada, chap bilakda kesilgan jarohat. Tibbiy hujjatlar so‘rab olingan.'}
        </div>
        {o.item && (
          <div className="mt-1.5 pl-8 flex flex-wrap gap-1">
            <span className={`${chip} ${o.item.pkg ? 'bg-ds-accent/12 text-cyan-200' : 'bg-rose-500/15 text-rose-300'}`}>
              <Package className="w-3 h-3" /> {o.item.pkg ? PKG_SHORT[o.item.pkg] : 'qadoqsiz'}
            </span>
            <span className={`${chip} ${o.item.sealed ? 'bg-emerald-500/12 text-emerald-300' : 'bg-rose-500/15 text-rose-300'}`}>
              <Lock className="w-3 h-3" /> {o.item.sealed ? 'muhrlangan' : 'muhrsiz'}
            </span>
            {!o.item.photographed && <span className={`${chip} bg-amber-500/15 text-amber-300`}>suratsiz</span>}
          </div>
        )}
      </div>
    );
  };

  const facts = [
    { k: 'Material', v: `№ ${route.regNo ?? '—'} · ${SCENE_CASE.article} alomatlari (ish hali qo‘zg‘atilmagan)` },
    { k: 'Xabar', v: SCENE_CASE.call },
    { k: 'Manzil', v: SCENE_CASE.address },
    { k: 'Ko‘zdan kechirish', v: `${PROTOCOL_DATE}, soat ${pc.start} – ${pc.end}; olingan narsalar qadoqlangan va muhrlangan.` },
    { k: 'Jabrlanuvchi', v: `${VICTIM_NAME} — kasalxonada. Solishtirish uchun undan qon namunasi olingan (qog‘oz konvert, muhrlangan), daktiloskopik kartasi tuzilgan.` },
    { k: 'Gumon qilinuvchi', v: 'Hali aniqlanmagan.' },
    { k: 'Muassasalar', v: 'IIV Ekspert-kriminalistika bosh markazi — daktiloskopik, biologik (DNK), trasologik, sovuq qurol, kompyuter-texnik. Toshkent shahar sud-tibbiy ekspertiza byurosi — tirik shaxs tan jarohatlari.' },
  ];

  return (
    <section className="space-y-3" aria-label="Ekspertiza tayinlash to‘g‘risida qaror">
      <style>{SHEET_CSS}</style>
      <FileIntoCase
        open={filing}
        mode={fileModeFor(route.stage)}
        docTitle="Ekspertiza tayinlash to‘g‘risida qaror"
        label={fileModeFor(route.stage) === 'sew' ? `№ ${SCENE_CASE.caseNumber}` : route.regNo ?? 'M0126294/2026'}
        items={caseMaterials(route, { decision: true })}
        onDone={() => setFiling(false)}
      />
      <div className="px-1">
        <div className="text-xs font-mono text-ds-accent">{Q_BASIS}</div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-ds-fg">Qaror yozing: {expertiseName(type)} ekspertizasi</h2>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] gap-3 lg:h-[calc(100vh-2rem)] lg:min-h-[640px]">
        {/* Chap panel */}
        <div data-theme="dark" className="rounded-[28px] overflow-hidden bg-[#0B111C] border border-white/10 flex flex-col min-h-[420px] lg:min-h-0">
          <div className="flex items-center gap-1 px-3 py-2.5 border-b border-white/10" role="tablist" aria-label="Ma’lumotlar">
            {[
              { id: 'obj' as const, label: 'Obyektlar', icon: Package, n: ctx.objects.length },
              { id: 'ish' as const, label: 'Material', icon: ClipboardList },
              { id: 'tayyor' as const, label: 'Tayyor qarorlar', icon: FileStack, n: otherTypes.length },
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
                {t.n !== undefined && t.n > 0 && <span className={`text-[11px] font-mono ${tab === t.id ? 'text-[#04121A]/70' : 'text-white/45'}`}>{t.n}</span>}
              </button>
            ))}
          </div>
          <div className="flex-1 overflow-y-auto overscroll-contain p-3 space-y-2">
            {tab === 'obj' && <div className="space-y-1.5">{ctx.objects.map((o) => <ObjCard key={o.id} o={o} />)}</div>}
            {tab === 'ish' &&
              facts.map((f) => (
                <div key={f.k} className="rounded-2xl bg-white/[0.04] border border-white/10 px-3 py-2.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-ds-accent">{f.k}</div>
                  <div className="text-[13px] leading-snug text-white/85 mt-0.5">{f.v}</div>
                </div>
              ))}
            {tab === 'tayyor' && (
              <>
                <p className="text-[12.5px] text-white/60 px-1">Saralashingiz asosida tuzildi — ko‘rish uchun bosing. Siz faqat «{expertiseTitle(type)}» qarorini yozasiz.</p>
                {[type, ...otherTypes].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setDoc(t)}
                    aria-pressed={doc === t}
                    className={`w-full flex items-center gap-2 rounded-2xl border px-3 py-2.5 text-left cursor-pointer transition-colors ${doc === t ? 'border-ds-accent bg-ds-accent/10' : 'border-white/10 bg-white/[0.04] hover:bg-white/[0.07]'}`}
                  >
                    <FileText className="w-4 h-4 text-ds-accent shrink-0" />
                    <span className="text-[13px] font-semibold text-white flex-1">{expertiseTitle(t)}</span>
                    <span className="text-[11px] text-white/50">{t === type ? (locked ? 'qabul qilindi' : 'siz yozasiz') : `${qarorCtx(route, student, t).objects.length} obyekt`}</span>
                  </button>
                ))}
              </>
            )}
          </div>
        </div>

        {/* O'ng panel: blanka */}
        <div className="rounded-[28px] bg-ds-surface border border-ds-border flex flex-col min-h-[640px] lg:min-h-0 overflow-hidden">
          <div className="flex flex-wrap items-center gap-2 px-4 py-3 border-b border-ds-border">
            <div className="mr-auto min-w-0">
              <div className="text-sm font-bold text-ds-fg flex items-center gap-2">
                <FileText className="w-4 h-4 text-ds-accent" /> Qaror · {expertiseTitle(doc)}
                {isMine && locked && <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-ds-success/15 text-ds-success text-[11px]"><Lock className="w-3 h-3" /> imzolangan</span>}
                {!isMine && <span className="px-2 py-0.5 rounded-md bg-ds-surface-2 text-ds-muted text-[11px]">avtomatik</span>}
              </div>
              {isMine && <div className="text-[12px] text-ds-muted">urinishlar: {dec.attempts}{dec.lastScore !== null && ` · oxirgi natija ${dec.lastScore}%`}</div>}
            </div>
            {!isMine && (
              <button type="button" onClick={() => setDoc(type)} className="px-3 py-1.5 rounded-lg border border-ds-border-strong text-[13px] font-semibold text-ds-fg hover:border-ds-accent cursor-pointer">
                Talaba qaroriga qaytish
              </button>
            )}
            {isMine && locked && (
              <div className="inline-flex rounded-xl border border-ds-border-strong p-0.5" role="tablist" aria-label="Qaror ko‘rinishi">
                {(['mine', 'sample'] as const).map((v) => (
                  <button key={v} type="button" role="tab" aria-selected={view === v} onClick={() => setView(v)} className={`px-3 py-1.5 rounded-lg text-[13px] font-semibold cursor-pointer transition-colors ${view === v ? 'bg-ds-primary text-white' : 'text-ds-fg hover:bg-ds-surface-2'}`}>
                    {v === 'mine' ? 'Talaba' : 'Namuna'}
                  </button>
                ))}
              </div>
            )}
            {isMine && !locked && <DictateButton />}
            {isMine && !locked && (
              <DemoSkip
                label="Demo: namuna"
                onClick={() => {
                  const f = buildQarorSample(ctx) as QFields;
                  const r = runQarorChecks(f, checks);
                  setFields(f);
                  setReport(r);
                  store.patch((st) => ({
                    s3: { ...st.s3, decision: true, dec: { ...st.s3.dec, fields: f, attempts: st.s3.dec.attempts + 1, lastScore: r.score, accepted: true } },
                  }));
                  playSuccess();
                  setFiling(true);
                }}
              />
            )}
            {isMine && !locked && (
              <button type="button" onClick={submit} disabled={filledCount < 3} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-ds-primary hover:bg-ds-primary-hover text-white text-sm font-bold disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed transition-colors">
                <Send className="w-4 h-4" /> Tekshirish
              </button>
            )}
          </div>
          <div className="flex-1 overflow-y-auto overscroll-contain bg-ds-bg">
            <AnimatePresence initial={false}>
              {report && isMine && (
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
                      <CheckCircle2 className="w-4 h-4" /> Qaror qabul qilindi ({dec.lastScore}%). «Namuna» bilan solishtiring.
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
