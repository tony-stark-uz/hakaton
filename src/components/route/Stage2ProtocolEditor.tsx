// 2-bosqich yakuni: voqea joyini ko'zdan kechirish bayonnomasi — rasmiy blanka (65-namuna) ko'rinishida.
// A4 varaq, Times New Roman 14 pt; talaba faqat bo'sh joylarni to'ldiradi, bosma matn tayyor.
// Xatolar to'g'ridan-to'g'ri maydonda belgilanadi. Dala daftari — yon panelda (tugma bilan ochiladi).
// Urinishlar cheklanmagan; ball umumiy hisobga ta'sir qilmaydi. Qabul qilingach — qulflanadi va namuna ochiladi.
import React, { Suspense, forwardRef, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Eye,
  FileText,
  Loader2,
  Lock,
  MapPin,
  Maximize2,
  Minimize2,
  Minus,
  Package,
  PenLine,
  Plus,
  Printer,
  Ruler,
  Search,
  Send,
  Sparkles,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { PanoOverlay } from './Pano360';
import { useCurrentUser } from '../../auth/authStore';
import type { RouteStore } from './routeStore';
import { EVIDENCE_NOTES, PACKAGES, SCENE_CASE, SCENE_ZONES } from './stage2Data';
import {
  CONDITIONS,
  FIELD_CAPTION,
  PRIOR_CHANGES,
  PROTOCOL_BASIS,
  PROTOCOL_DATE,
  STATIC,
  XOLISLAR,
  assembleText,
  buildProtocolChecks,
  buildSample,
  evidenceById,
  itemStatus,
  measures,
  protocolCtx,
  runProtocolChecks,
  teamPeople,
  techUsed,
  type FieldId,
  type ItemStatus,
  type ProtocolCtx,
  type ProtocolFields,
  type ProtocolReport,
} from './stage2Protocol';
import { playError, playSuccess } from './sfx';
import { SHEET_CSS } from './blankCss';
import { DemoSkip } from './DemoSkip';
import { DictateButton } from '../voice/VoiceUi';
import { FileIntoCase, caseMaterials, fileModeFor } from './FileIntoCase';
import { BlankArea, BlankLine, flattenBlankFields } from './BlankField';

// three.js og'ir — 360° ko'ruvchi faqat kerak bo'lganda yuklanadi
const Pano360 = lazy(() => import('./Pano360'));


const initials = (fio: string) => {
  const [last, first, mid] = fio.trim().split(/\s+/);
  if (!last) return '';
  return `${first ? first[0] + '.' : ''}${mid ? mid[0] + '.' : ''}${last}`;
};
const lead = (v?: string) => (v ?? '').split(',')[0].trim();

export const Stage2Protocol = forwardRef<HTMLElement, { store: RouteStore }>(({ store }, ref) => {
  const user = useCurrentUser();
  const student = user ? `${user.lastName} ${user.firstName} ${user.middleName}`.trim() : 'Talaba';
  const route = store.route;
  const p = route.s2p;
  const ctx = useMemo(() => protocolCtx(route, student), [route, student]);
  const checks = useMemo(() => buildProtocolChecks(ctx), [ctx]);
  const locked = p.accepted;

  const [fields, setFields] = useState<ProtocolFields>(() => p.fields as ProtocolFields);
  const [report, setReport] = useState<ProtocolReport | null>(() => (p.attempts > 0 ? runProtocolChecks(p.fields as ProtocolFields, checks) : null));
  const [advice, setAdvice] = useState<{ text: string; source: string } | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [view, setView] = useState<'mine' | 'sample'>('mine');
  // Ish stoli holati
  const [tab, setTab] = useState<'scene' | 'notes'>('scene');
  const [zoneId, setZoneId] = useState(() => ctx.seized[0]?.zoneId ?? SCENE_ZONES[0].id);
  const [selected, setSelected] = useState<string | null>(null);
  const [focus, setFocus] = useState<{ x: number; y: number; key: number; sx?: number; sy?: number } | null>(null);
  const [panoZoom, setPanoZoom] = useState(1);
  // Panorama panelining kengligi: kartochka joyi va dalil ekranda qayerga qo'yilishini belgilaydi
  const [paneW, setPaneW] = useState(0);
  const paneRo = useRef<ResizeObserver | null>(null);
  const paneRef = useCallback((n: HTMLDivElement | null) => {
    paneRo.current?.disconnect();
    paneRo.current = null;
    if (!n || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([e]) => setPaneW(e.contentRect.width));
    ro.observe(n);
    paneRo.current = ro;
  }, []);
  /** Keng panel — kartochka chapda (yon tomonda), dalil o'ng tomondagi bo'sh joyda; tor panel — kartochka pastda, dalil tepada */
  const wideCard = paneW === 0 || paneW >= 600;
  const [full, setFull] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);
  const [allErrors, setAllErrors] = useState(false);
  // Qabul qilingach — hujjatni papkaga/ishga qo'shish sahnasi
  const [filing, setFiling] = useState(false);
  const sheetsRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  // A4 varaq konteynerga sig'masa — proporsiyani saqlagan holda kichraytiriladi
  const [zoom, setZoom] = useState(1);
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const A4_PX = (210 / 25.4) * 96;
    const ro = new ResizeObserver(([e]) => setZoom(Math.min(1, e.contentRect.width / (A4_PX + 8))));
    ro.observe(el);
    return () => ro.disconnect();
  }, [full]);

  // Esc — to'liq ekrandan chiqish
  useEffect(() => {
    if (!full) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setFull(false);
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [full]);

  // Qoralama saqlanadi
  useEffect(() => {
    if (locked || JSON.stringify(fields) === JSON.stringify(p.fields)) return;
    const t = window.setTimeout(() => store.patch((r) => ({ s2p: { ...r.s2p, fields } })), 500);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fields]);

  const set = (id: FieldId, v: string) => setFields((f) => ({ ...f, [id]: v }));
  const filledCount = Object.values(fields).filter((v) => v && v.trim()).length;
  const failed = useMemo(() => (report ? report.outcomes.filter((o) => !o.passed).sort((a, b) => Number(b.critical) - Number(a.critical)) : []), [report]);
  const errFields = useMemo(() => new Set(failed.flatMap((o) => o.fields)), [failed]);
  const sample = useMemo(() => (locked ? buildSample(ctx) : null), [locked, ctx]);
  const shown = view === 'sample' && sample ? sample : fields;

  const focusField = (id: FieldId) => {
    const el = document.getElementById(`bn-${id}`) as HTMLElement | null;
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    window.setTimeout(() => el?.focus({ preventScroll: true }), 350);
  };

  const submit = async () => {
    const r = runProtocolChecks(fields, checks);
    setReport(r);
    setAllErrors(false);
    store.patch((st) => ({ s2p: { ...st.s2p, fields, attempts: st.s2p.attempts + 1, lastScore: r.score, accepted: st.s2p.accepted || r.accepted } }));
    if (r.accepted) playSuccess();
    else playError();
    if (r.accepted && !locked) setFiling(true);
    const firstBad = r.outcomes.filter((o) => !o.passed).sort((a, b) => Number(b.critical) - Number(a.critical))[0];
    if (firstBad) focusField(firstBad.fields[0]);

    // Nazoratchi izohi (AI; server bo'lmasa — ko'rsatilmaydi)
    setAdvice(null);
    setReviewing(true);
    try {
      const ctrl = new AbortController();
      const timer = window.setTimeout(() => ctrl.abort(), 12000);
      const res = await fetch('/api/practice/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: ctrl.signal,
        body: JSON.stringify({
          engine: 'claude',
          role: 'tergovchi',
          docTitle: 'Hodisa joyini ko‘zdan kechirish to‘g‘risida bayonnoma (65-namuna)',
          legalBasis: PROTOCOL_BASIS,
          brief: 'Talaba bayonnoma blankasini dala daftaridagi faktlar asosida to‘ldirdi. Faktlarga mosligi va protsessual talablarni qisqa baholang.',
          facts: notebookFacts(ctx),
          text: assembleText(fields, ctx),
          missing: r.outcomes.filter((o) => !o.passed).map((o) => `${o.label} (${o.norm})`),
        }),
      });
      window.clearTimeout(timer);
      const data = await res.json();
      if (!res.ok || data.useFallback) throw new Error('fallback');
      setAdvice({ text: String(data.advice || data.verdict || ''), source: data.source === 'gemini' ? 'Gemini' : 'Claude' });
    } catch {
      setAdvice(null);
    }
    setReviewing(false);
  };

  // Chop etish: blankaning o'zi (maydonlar qiymat bilan almashtiriladi)
  const print = () => {
    const src = sheetsRef.current;
    if (!src) return;
    const clone = src.cloneNode(true) as HTMLElement;
    flattenBlankFields(clone);
    const w = window.open('', '_blank', 'width=900,height=1100');
    if (!w) {
      setFlash('Brauzer chop etish oynasini to‘sib qo‘ydi — qalqib chiquvchi oynalarga ruxsat bering.');
      return;
    }
    w.document.write(
      `<!DOCTYPE html><html lang="uz"><head><meta charset="utf-8"><title>Bayonnoma — ${SCENE_CASE.caseNumber}</title><style>@page{size:A4;margin:0}body{margin:0}${SHEET_CSS}</style></head><body>${clone.innerHTML}<script>window.onload=function(){setTimeout(function(){window.print()},250)}<\/script></body></html>`
    );
    w.document.close();
  };

  const F = ({ id, w, cap = true }: { id: FieldId; w: string; cap?: boolean }) => (
    <BlankLine
      id={`bn-${id}`}
      value={shown[id] ?? ''}
      onValue={(v) => set(id, v)}
      label={FIELD_CAPTION[id]}
      width={w}
      caption={cap}
      readOnly={locked || view === 'sample'}
      error={errFields.has(id) && view === 'mine' && !locked}
    />
  );
  const B = ({ id, rows }: { id: FieldId; rows: number }) => (
    <div className={`bn-block${errFields.has(id) && view === 'mine' && !locked ? ' bn-err' : ''}`}>
      <BlankArea
        id={`bn-${id}`}
        name={`protocol-${id}`}
        value={shown[id] ?? ''}
        readOnly={locked || view === 'sample'}
        onValue={(v) => set(id, v)}
        aria-label={FIELD_CAPTION[id]}
        rows={rows}
        style={{ minHeight: `${rows * 1.5}em` }}
      />
      {!(shown[id] ?? '').trim() && <div className="bn-cap">({FIELD_CAPTION[id]})</div>}
    </div>
  );
  // Takroriy joy: yuqorida yozilgan F.I.Sh. avtomatik takrorlanadi; bosilsa — asl maydonga o'tiladi
  const M = ({ id }: { id: FieldId }) => {
    const v = lead(shown[id]);
    return (
      <span
        role="button"
        tabIndex={0}
        title="Avtomatik to‘ldiriladi — yuqoridagi maydonga yozing (bosing)"
        onClick={() => focusField(id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            focusField(id);
          }
        }}
        className={`bn-f bn-auto${v ? ' bn-filled' : ''}`}
        style={{ width: '9em' }}
      >
        <span className="bn-in">{v}</span>
        {!v && <span className="bn-cap">(yuqorida to‘ldiriladi)</span>}
      </span>
    );
  };

  const sheets = (
      <div ref={sheetsRef} className="space-y-6 w-max mx-auto" style={{ zoom } as React.CSSProperties}>
        <div className="bn-page shadow-[0_8px_30px_rgba(0,0,0,0.18)]">
          <p className="bn-r" style={{ fontSize: '12pt' }}>65-namuna</p>
          <div className="bn-gap" />
          <p className="bn-title">Hodisa joyini ko‘zdan kechirish to‘g‘risida</p>
          <p className="bn-title bn-sp">BAYONNOMA</p>
          <div className="bn-gap" />
          <div className="bn-row">
            {F({ id: 'sana', w: '16em' })}
            {F({ id: 'hudud', w: '13em' })}
          </div>
          <div className="bn-gap" />
          <p className="bn-c">
            Ko‘zdan kechirish soat {F({ id: 'vaqt1', w: '4.5em', cap: false })} da boshlandi va soat {F({ id: 'vaqt2', w: '4.5em', cap: false })} da tamomlandi.
          </p>
          <p className="bn-p">
            {F({ id: 'tuzuvchi', w: '100%' })}{shown.tuzuvchi?.trim() ? ', ' : ' '}{F({ id: 'xabar', w: '100%' })} to‘g‘risidagi xabariga ko‘ra, hodisa sodir bo‘lgan joy {F({ id: 'manzil', w: '62%' })}
            ga keldim, O‘zbekiston Respublikasi JPKning 135–137-moddalariga rioya qilib, mutaxassis {F({ id: 'mutaxassis', w: '15em' })} ishtirokida,
            xolislar {F({ id: 'xolis1', w: '19em' })} va {F({ id: 'xolis2', w: '19em' })} lar qatnashuvida, {F({ id: 'video', w: '100%' })} hodisa joyini ko‘zdan
            kechirdim va ushbu haqda O‘zbekiston Respublikasi JPKning 141-moddasiga asosan mazkur bayonnomani tuzdim.
          </p>
          <p className="bn-p">{STATIC.monelik}</p>
          <p className="bn-p">{STATIC.tushuntirildi}</p>
          <div className="bn-gap" />
          <p className="bn-p">
            Xolislar {M({ id: 'xolis1' })} va {M({ id: 'xolis2' })} ga O‘zbekiston Respublikasi JPKning 74-moddasida nazarda tutilgan huquq va
            majburiyatlari tushuntirildi.
          </p>
          <div className="bn-row" style={{ padding: '0.4em 1.25cm' }}>
            <span>1.________ {initials(lead(shown.xolis1))}<span className="bn-cap" style={{ display: 'block', textAlign: 'left', paddingLeft: '1.5em' }}>(imzo)</span></span>
            <span>2.________ {initials(lead(shown.xolis2))}<span className="bn-cap" style={{ display: 'block', textAlign: 'left', paddingLeft: '1.5em' }}>(imzo)</span></span>
          </div>
          <p className="bn-p">
            O‘zbekiston Respublikasi JPKning 70-moddasiga binoan, ekspert-kriminalist {M({ id: 'mutaxassis' })}ning huquq va majburiyatlari
            tushuntirilib, u o‘zining majburiyatlarini bajarishdan bo‘yin tovlaganligi uchun javobgarlikka tortilishi haqida ogohlantirildi.
          </p>
          <p className="bn-r">
            ___________ {initials(lead(shown.mutaxassis))}
            <span className="bn-cap" style={{ display: 'block', textAlign: 'right' }}>(imzosi)</span>
          </p>
          <p className="bn-p">
            Ko‘zdan kechirish {F({ id: 'yoruglik', w: '11em' })} yorug‘likda, {F({ id: 'havo', w: '11em' })} havoda, harorati {F({ id: 'harorat', w: '13em' })} sharoitda o‘tkazildi.
          </p>
        </div>
  
        <div className="bn-page shadow-[0_8px_30px_rgba(0,0,0,0.18)]">
          <p className="bn-p">Ko‘zdan kechirishdan avval, hodisa joyida</p>
          {B({ id: 'ozgarish', rows: 3 })}
          <p className="bn-p" style={{ marginTop: '.5em' }}>Ko‘zdan kechirishda quyidagilar aniqlandi:</p>
          {B({ id: 'aniqlandi', rows: 14 })}
          <p className="bn-p" style={{ marginTop: '.5em' }}>
            Bayonnoma qatnashuvchilarga {F({ id: 'oqildi', w: '22em' })}.
          </p>
          <p className="bn-p">{STATIC.mulohazaHaqi}</p>
          {B({ id: 'mulohaza', rows: 1 })}
          <div className="bn-gap" />
          <div className="bn-sign">
            <span>Xolislar</span>
            <span className="bn-s">(imzo)</span>
            <span>{initials(lead(shown.xolis1)) || '(F.I.Sh.)'}</span>
            <span />
            <span className="bn-s">(imzo)</span>
            <span>{initials(lead(shown.xolis2)) || '(F.I.Sh.)'}</span>
            <span style={{ marginTop: '.6em' }}>Mutaxassis</span>
            <span className="bn-s">(imzo)</span>
            <span>{initials(lead(shown.mutaxassis)) || '(F.I.Sh.)'}</span>
            <span style={{ marginTop: '.6em' }}>Boshqa qatnashuvchilar</span>
            <span className="bn-s">(imzo)</span>
            <span />
          </div>
          {B({ id: 'boshqalar', rows: 2 })}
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
        </div>
      </div>
  );

  // ------------------------------------------------------------------ ish stoli: chapda voqea joyi, o'ngda blanka
  const zone = SCENE_ZONES.find((z) => z.id === zoneId)!;
  const selItem = ctx.seized.find((s) => s.id === selected) ?? null;
  const statusOf = (s: (typeof ctx.seized)[number]) => itemStatus(fields.aniqlandi, s);
  const doneCount = ctx.seized.filter((s) => statusOf(s) === 'complete').length;

  const pick = (id: string | null) => {
    if (!id || id === selected) {
      setSelected(null);
      return;
    }
    const s = ctx.seized.find((x) => x.id === id);
    if (!s) return;
    const e = evidenceById(id);
    setTab('scene');
    setZoneId(s.zoneId);
    setSelected(id);
    // Ko'rinish uzoqlashtiriladi va dalil kartochka yopmaydigan joyga buriladi
    setPanoZoom(1);
    const CARD_W = 340 + 12;
    setFocus(
      wideCard && paneW > 0
        ? { x: e.x, y: e.y, key: Date.now(), sx: (CARD_W + paneW) / 2 / paneW, sy: 0.45 }
        : wideCard
          ? { x: e.x, y: e.y, key: Date.now(), sx: 0.7, sy: 0.45 }
          : { x: e.x, y: e.y, key: Date.now(), sx: 0.5, sy: 0.22 },
    );
  };

  /** Tanlangan dalil sarlavhasini «aniqlandi» qismining oxiriga qo'shadi (tafsilotlarni talaba o'zi yozadi) */
  const insertHeading = (id: string) => {
    if (locked) return;
    const s = ctx.seized.find((x) => x.id === id)!;
    const head = `№${s.no} ${evidenceById(id).title.toLowerCase()} — `;
    setFields((f) => ({ ...f, aniqlandi: `${(f.aniqlandi ?? '').replace(/\s*$/, '')}${f.aniqlandi?.trim() ? '\n' : ''}${head}` }));
    setView('mine');
    window.setTimeout(() => {
      const el = document.getElementById('bn-aniqlandi') as HTMLTextAreaElement | null;
      if (!el) return;
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.focus({ preventScroll: true });
      el.setSelectionRange(el.value.length, el.value.length);
    }, 60);
  };

  const overlays: PanoOverlay[] = ctx.seized
    .filter((s) => s.zoneId === zone.id)
    .map((s) => {
      const e = evidenceById(s.id);
      const st = statusOf(s);
      const on = selected === s.id;
      return {
        key: `w-${s.id}`,
        x: e.x,
        y: e.y,
        anchor: 'bottom' as const,
        interactive: true,
        node: (
          <button
            type="button"
            onPointerDown={(ev) => ev.stopPropagation()}
            onPointerUp={(ev) => ev.stopPropagation()}
            onClick={() => pick(s.id)}
            aria-label={`№${s.no} ${e.title}`}
            className="group relative flex flex-col items-center cursor-pointer"
          >
            {on && <span className="absolute -top-2 left-1/2 -translate-x-1/2 w-12 h-12 rounded-full bg-amber-300/40 animate-ping" />}
            <span
              className={`relative min-w-8 h-8 px-1.5 rounded-xl flex items-center justify-center text-sm font-black font-mono shadow-[0_6px_18px_rgba(0,0,0,0.45)] ring-2 transition-transform group-hover:scale-110 ${on ? 'bg-white text-[#1F1300] ring-amber-300 scale-110' : 'bg-amber-400 text-[#1F1300] ring-black/20'}`}
            >
              {s.no}
              {st !== 'none' && (
                <span className={`absolute -right-1.5 -top-1.5 w-4 h-4 rounded-full ring-2 ring-[#0B111C] flex items-center justify-center ${st === 'complete' ? 'bg-emerald-400' : 'bg-sky-400'}`}>
                  <Check className="w-2.5 h-2.5 text-[#04121A]" strokeWidth={4} />
                </span>
              )}
            </span>
            <span className="w-0 h-0 border-x-[7px] border-x-transparent border-t-[8px] border-t-amber-400" />
            <span className="mt-1 px-2 py-0.5 rounded-md bg-black/70 text-[11px] font-semibold text-white whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity">{e.title}</span>
          </button>
        ),
      };
    });

  const workspace = (
    <div
      className={`grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] gap-3 ${full ? 'h-full' : 'lg:h-[calc(100vh-2rem)] lg:min-h-[680px]'}`}
    >
      {/* ---------------- Chap panel: voqea joyi / dala daftari ---------------- */}
      <div data-theme="dark" className="relative rounded-[28px] overflow-hidden bg-[#0B111C] border border-white/10 flex flex-col min-h-[560px] lg:min-h-0">
        <div className="flex items-center gap-2 px-3 py-2.5 border-b border-white/10">
          <div className="shrink-0 inline-flex rounded-xl bg-white/5 p-0.5" role="tablist" aria-label="Chap panel">
            {[
              { id: 'scene' as const, label: 'Voqea joyi', icon: Eye },
              { id: 'notes' as const, label: 'Dala daftari', icon: ClipboardList },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                aria-label={t.label}
                title={t.label}
                className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 h-8 rounded-lg text-[13px] font-semibold cursor-pointer transition-colors ${tab === t.id ? 'px-3 bg-ds-accent text-[#04121A]' : 'w-8 justify-center text-white/60 hover:text-white'}`}
              >
                <t.icon className="w-3.5 h-3.5" /> {tab === t.id && t.label}
              </button>
            ))}
          </div>
          {tab === 'scene' && (
            <div className="flex gap-1 overflow-x-auto min-w-0" role="tablist" aria-label="Xonalar">
              {SCENE_ZONES.map((z) => {
                const n = ctx.seized.filter((s) => s.zoneId === z.id).length;
                return (
                  <button
                    key={z.id}
                    type="button"
                    role="tab"
                    aria-selected={z.id === zoneId}
                    onClick={() => {
                      setZoneId(z.id);
                      setSelected(null);
                    }}
                    className={`shrink-0 inline-flex items-center gap-1 h-8 px-2 rounded-lg text-[12.5px] font-semibold cursor-pointer transition-colors ${z.id === zoneId ? 'bg-white/12 text-white ring-1 ring-ds-accent/70' : 'text-white/55 hover:text-white hover:bg-white/5'}`}
                  >
                    {z.name}
                    {n > 0 && <span className="min-w-4 h-4 px-1 rounded-full bg-amber-400/90 text-[9.5px] font-black text-[#1F1300] flex items-center justify-center">{n}</span>}
                  </button>
                );
              })}
            </div>
          )}
          <span
            className="ml-auto shrink-0 inline-flex items-center gap-1 h-7 px-2 rounded-lg bg-white/5 text-[11.5px] font-mono text-white/70 cursor-default select-none"
            title="Bayonnomada to‘liq tavsiflangan dalillar"
          >
            <PenLine className="w-3.5 h-3.5" /> {doneCount}/{ctx.seized.length}
          </span>
        </div>

        {tab === 'scene' ? (
          <>
            <div ref={paneRef} className="relative flex-1 min-h-[360px] bg-black">
              <Suspense fallback={<div className="absolute inset-0 flex items-center justify-center text-sm text-white/70">Panorama yuklanmoqda…</div>}>
                <Pano360
                  key={zone.id}
                  src={zone.img}
                  alt={`${zone.name} — 360° panorama`}
                  initialX={zone.view}
                  zoom={panoZoom}
                  onZoom={setPanoZoom}
                  onPick={() => setSelected(null)}
                  overlays={overlays}
                  focus={focus ?? undefined}
                />
              </Suspense>
              <div className="absolute right-3 top-3 flex flex-col gap-1.5" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
                <button type="button" aria-label="Kattalashtirish" onClick={() => setPanoZoom((z) => Math.min(4, z + 0.5))} className="w-7 h-7 rounded-lg bg-black/55 backdrop-blur text-white flex items-center justify-center hover:bg-black/75 cursor-pointer"><Plus className="w-4 h-4" /></button>
                <button type="button" aria-label="Kichraytirish" onClick={() => setPanoZoom((z) => Math.max(1, z - 0.5))} className="w-7 h-7 rounded-lg bg-black/55 backdrop-blur text-white flex items-center justify-center hover:bg-black/75 cursor-pointer"><Minus className="w-4 h-4" /></button>
              </div>

              {/* Dalil kartochkasi */}
              <AnimatePresence>
                {selItem && (
                  <motion.div
                    key={selItem.id}
                    initial={{ opacity: 0, y: 24, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 16 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                    onPointerDown={(e) => e.stopPropagation()}
                    onPointerUp={(e) => e.stopPropagation()}
                    className={`absolute bottom-3 left-3 overflow-y-auto overscroll-contain rounded-[20px] bg-[#0B111C]/80 backdrop-blur-xl border border-white/15 shadow-[0_20px_60px_rgba(0,0,0,0.55)] p-3 text-white ${
                      wideCard ? 'w-[340px] max-h-[calc(100%-64px)]' : 'right-3 max-h-[55%]'
                    }`}
                  >
                    <EvidenceCard item={selItem} status={statusOf(selItem)} locked={locked} onInsert={() => insertHeading(selItem.id)} onClose={() => setSelected(null)} />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Dalillar tasmasi */}
            <div className="flex gap-1.5 overflow-x-auto px-3 py-2.5 border-t border-white/10" aria-label="Olib qo‘yilgan dalillar">
              {ctx.seized.length === 0 && <span className="text-[13px] text-white/60">Hech narsa olib qo‘yilmagan.</span>}
              {ctx.seized.map((s) => {
                const st = statusOf(s);
                const on = selected === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => pick(s.id)}
                    aria-pressed={on}
                    title={`${evidenceById(s.id).title} — ${st === 'complete' ? 'bayonnomada to‘liq' : st === 'mentioned' ? 'tilga olingan' : 'hali yozilmagan'}`}
                    className={`shrink-0 inline-flex items-center gap-1.5 pl-1 pr-2.5 h-8 rounded-lg border text-left cursor-pointer transition-colors ${on ? 'border-amber-300 bg-amber-300/15' : 'border-white/10 bg-white/5 hover:bg-white/10'}`}
                  >
                    <span className="relative w-6 h-6 rounded-md bg-amber-400 text-[#1F1300] text-[11px] font-black font-mono flex items-center justify-center">
                      {s.no}
                      <span
                        aria-hidden
                        className={`absolute -right-1 -top-1 w-2.5 h-2.5 rounded-full ring-2 ring-[#0B111C] ${st === 'complete' ? 'bg-emerald-400' : st === 'mentioned' ? 'bg-sky-400' : 'bg-white/30'}`}
                      />
                    </span>
                    <span className="text-[12px] font-semibold text-white/90 max-w-[120px] truncate">{evidenceById(s.id).title}</span>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <NotebookPanel ctx={ctx} onPick={pick} statusOf={statusOf} />
        )}
      </div>

      {/* ---------------- O'ng panel: bayonnoma blankasi ---------------- */}
      <div className="rounded-[28px] bg-ds-surface border border-ds-border flex flex-col min-h-[640px] lg:min-h-0 overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 px-4 py-3 border-b border-ds-border">
          <div className="mr-auto min-w-0">
            <div className="text-sm font-bold text-ds-fg flex items-center gap-2">
              <FileText className="w-4 h-4 text-ds-accent" /> Bayonnoma · 65-namuna
              {locked && <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-ds-success/15 text-ds-success text-[11px]"><Lock className="w-3 h-3" /> imzolangan</span>}
            </div>
            <div className="text-[12px] text-ds-muted">
              urinishlar: {p.attempts}
              {p.lastScore !== null && ` · oxirgi natija ${p.lastScore}%`}
            </div>
          </div>
          {locked && (
            <div className="inline-flex rounded-xl border border-ds-border-strong p-0.5" role="tablist" aria-label="Bayonnoma ko‘rinishi">
              {(['mine', 'sample'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  role="tab"
                  aria-selected={view === v}
                  onClick={() => setView(v)}
                  className={`px-3 py-1.5 rounded-lg text-[13px] font-semibold cursor-pointer transition-colors ${view === v ? 'bg-ds-primary text-white' : 'text-ds-fg hover:bg-ds-surface-2'}`}
                >
                  {v === 'mine' ? 'Talaba' : 'Namuna'}
                </button>
              ))}
            </div>
          )}
          <button type="button" onClick={print} aria-label="Chop etish" title="Chop etish" className="w-9 h-9 rounded-xl border border-ds-border-strong text-ds-fg hover:border-ds-accent flex items-center justify-center cursor-pointer transition-colors">
            <Printer className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setFull((v) => !v)}
            aria-label={full ? 'Oddiy rejim' : 'To‘liq ekran'}
            title={full ? 'Oddiy rejim (Esc)' : 'To‘liq ekran'}
            className="w-9 h-9 rounded-xl border border-ds-border-strong text-ds-fg hover:border-ds-accent flex items-center justify-center cursor-pointer transition-colors"
          >
            {full ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
          {!locked && <DictateButton />}
          {!locked && (
            <DemoSkip
              label="Demo: namuna"
              onClick={() => {
                const s = buildSample(ctx) as ProtocolFields;
                const r = runProtocolChecks(s, checks);
                setFields(s);
                setReport(r);
                store.patch((st) => ({ s2p: { ...st.s2p, fields: s, attempts: st.s2p.attempts + 1, lastScore: r.score, accepted: true } }));
                playSuccess();
                setFiling(true);
              }}
            />
          )}
          {!locked && (
            <button
              type="button"
              onClick={submit}
              disabled={filledCount < 3}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-ds-primary hover:bg-ds-primary-hover text-white text-sm font-bold disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed transition-colors"
            >
              <Send className="w-4 h-4" /> Tekshirish
            </button>
          )}
        </div>
        {flash && <p className="px-4 pt-2 text-xs text-ds-danger" role="status">{flash}</p>}

        <div className="flex-1 overflow-y-auto overscroll-contain bg-ds-bg">
          {/* Natija: faqat kamchiliklar, maydonga o'tish bilan */}
          <AnimatePresence initial={false}>
            {report && (
              <motion.div
                key={`${p.attempts}-${locked}`}
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                aria-live="polite"
                className={`m-3 mb-0 rounded-2xl border px-4 py-3 text-sm ${locked ? 'border-ds-success/40 bg-ds-success/10' : 'border-ds-danger/40 bg-ds-danger/10'}`}
              >
                {locked ? (
                  <div className="flex items-center gap-2 text-ds-success font-semibold">
                    <CheckCircle2 className="w-4 h-4" /> Bayonnoma qabul qilindi ({p.lastScore}%). «Namuna» bilan solishtiring.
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
                {(reviewing || advice) && (
                  <div className="mt-2 text-[13px] text-ds-muted flex items-start gap-1.5">
                    {reviewing ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> : <Sparkles className="w-4 h-4 shrink-0 text-ds-accent" />}
                    {reviewing ? 'AI nazoratchi o‘qimoqda…' : `${advice!.source}: ${advice!.text}`}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
          <div ref={wrapRef} className="p-3" data-theme="light">
            {sheets}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <section ref={ref} className="space-y-3 scroll-mt-4" aria-label="Ko‘zdan kechirish bayonnomasi">
      <style>{SHEET_CSS}</style>
      <FileIntoCase
        open={filing}
        mode={fileModeFor(route.stage)}
        docTitle="Hodisa joyini ko‘zdan kechirish bayonnomasi"
        label={fileModeFor(route.stage) === 'sew' ? `№ ${SCENE_CASE.caseNumber}` : route.regNo ?? 'M0126294/2026'}
        items={caseMaterials(route, { protocol: true })}
        onDone={() => setFiling(false)}
      />
      <div className="flex flex-wrap items-end justify-between gap-2 px-1">
        <div>
          <div className="text-xs font-mono text-ds-accent">2-bosqich yakuni · {PROTOCOL_BASIS}</div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-ds-fg">Ish stoli: voqea joyiga qarab bayonnoma yozing</h2>
        </div>
      </div>
      {full
        ? createPortal(
            <div className="fixed inset-0 z-[70] bg-ds-bg p-3" role="dialog" aria-modal="true" aria-label="Ish stoli — to‘liq ekran">
              {workspace}
            </div>,
            document.body
          )
        : workspace}
    </section>
  );
});
Stage2Protocol.displayName = 'Stage2Protocol';

/** Dalil kartochkasi: dala daftaridagi o'lchovlar va qayd */
const EvidenceCard: React.FC<{
  item: ProtocolCtx['seized'][number];
  status: ItemStatus;
  locked: boolean;
  onInsert: () => void;
  onClose: () => void;
}> = ({ item, status, locked, onInsert, onClose }) => {
  const e = evidenceById(item.id);
  const n = EVIDENCE_NOTES[item.id];
  const zone = SCENE_ZONES.find((z) => z.id === item.zoneId)?.name ?? '';
  const dist = measures(n.pos);
  const size = measures(n.size);
  // Tafsilotlarni yig'ish — sahnani ko'proq ko'rish uchun
  const [open, setOpen] = useState(true);
  const Row = ({ icon: Icon, k, v }: { icon: LucideIcon; k: string; v: string }) => (
    <div className="flex gap-2">
      <Icon className="w-3.5 h-3.5 mt-0.5 shrink-0 text-ds-accent" />
      <div className="min-w-0 text-[12.5px] leading-snug text-white/90">
        <span className="text-[10px] uppercase tracking-wider text-white/45">{k}: </span>
        {v}
      </div>
    </div>
  );
  return (
    <div className="space-y-2.5">
      <div className="flex items-start gap-2.5">
        <span className="w-9 h-9 shrink-0 rounded-xl bg-amber-400 text-[#1F1300] font-black font-mono text-base flex items-center justify-center shadow-[0_0_20px_rgba(251,191,36,0.45)]">{item.no}</span>
        <div className="min-w-0 flex-1">
          <div className="text-[15px] font-extrabold leading-tight">{e.title}</div>
          <div className="text-[11.5px] text-white/55">{zone} · {item.photographed ? 'masshtab bilan suratga olingan' : 'suratga olinmagan'}</div>
        </div>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={open ? 'Tafsilotlarni yig‘ish' : 'Tafsilotlarni ko‘rsatish'}
          className="w-7 h-7 rounded-full flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 cursor-pointer"
        >
          <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${open ? '' : 'rotate-180'}`} />
        </button>
        <button type="button" onClick={onClose} aria-label="Yopish" className="w-7 h-7 rounded-full flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 cursor-pointer">
          <X className="w-4 h-4" />
        </button>
      </div>

      {(dist.length > 0 || size.length > 0) && (
        <div className="flex flex-wrap gap-1.5">
          {dist.map((m) => (
            <span key={`d-${m}`} className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-ds-accent/15 border border-ds-accent/30 text-[12px] font-mono font-semibold text-cyan-200">
              <Ruler className="w-3 h-3" /> {m}
            </span>
          ))}
          {size.map((m) => (
            <span key={`s-${m}`} className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-violet-500/15 border border-violet-400/30 text-[12px] font-mono font-semibold text-violet-200">
              <Maximize2 className="w-3 h-3" /> {m}
            </span>
          ))}
        </div>
      )}

      {open && (
      <div className="space-y-1.5">
        <Row icon={MapPin} k="Joyi (ruletka bilan)" v={n.pos} />
        <Row icon={Ruler} k="O‘lchami" v={n.size} />
        <Row icon={Search} k="Belgilari" v={n.signs} />
        <Row
          icon={Package}
          k="Qadoq va muhr"
          v={`${PACKAGES.find((x) => x.id === item.pkg)?.label ?? 'qadoqlanmagan'}${item.sealed ? ' · muhrlangan, birka qo‘yilgan' : ' · muhrlanmagan'}`}
        />
      </div>
      )}

      <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
        <span className={`text-[11.5px] leading-tight font-semibold ${status === 'complete' ? 'text-emerald-300' : status === 'mentioned' ? 'text-sky-300' : 'text-white/50'}`}>
          {status === 'complete' ? '✓ Bayonnomada to‘liq tavsiflangan' : status === 'mentioned' ? '◐ Tilga olingan — o‘lchov yoki qadoq yetishmaydi' : '○ Bayonnomada hali yo‘q'}
        </span>
        {!locked && (
          <button type="button" onClick={onInsert} className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-ds-accent text-[#04121A] text-[12px] font-bold hover:brightness-110 cursor-pointer">
            <PenLine className="w-3.5 h-3.5" /> Bayonnomaga yozish
          </button>
        )}
      </div>
    </div>
  );
};

/** AI tekshiruvi uchun dala daftari faktlari */
function notebookFacts(ctx: ProtocolCtx): string[] {
  return [
    `Sana va joy: ${PROTOCOL_DATE}, ${SCENE_CASE.address}`,
    `Vaqt: ${ctx.start} – ${ctx.end}`,
    `Xolislar: ${XOLISLAR.map((x) => `${x.fio}, ${x.addr}`).join('; ')}`,
    `Guruh: ${teamPeople(ctx).map((p) => p.who).join('; ') || 'yo‘q'}`,
    `Texnika: ${techUsed(ctx).join('; ')}`,
    `Videoyozuv: ${ctx.video ? 'qilingan' : 'qilinmagan'}`,
    `Sharoit: ${CONDITIONS}`,
    `O‘zgarishlar: ${PRIOR_CHANGES}`,
    ...ctx.seized.map((s) => {
      const n = EVIDENCE_NOTES[s.id];
      return `№${s.no} ${evidenceById(s.id).title}: ${n.pos} ${n.size} ${n.signs} Qadoq: ${PACKAGES.find((x) => x.id === s.pkg)?.label ?? 'yo‘q'}${s.sealed ? ', muhrlangan' : ''}.`;
    }),
  ];
}


/** Dala daftari — chap paneldagi yorliq: voqea joyida qayd etilgan faktlar */
const NotebookPanel: React.FC<{
  ctx: ProtocolCtx;
  onPick: (id: string) => void;
  statusOf: (s: ProtocolCtx['seized'][number]) => ItemStatus;
}> = ({ ctx, onPick, statusOf }) => {
  const people = teamPeople(ctx);
  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3.5 space-y-1.5">
      <div className="text-[11px] font-bold uppercase tracking-wider text-ds-accent">{title}</div>
      {children}
    </div>
  );
  const Row = ({ k, v }: { k: string; v: React.ReactNode }) => (
    <div className="text-[13px] leading-snug">
      <span className="text-white/50">{k}: </span>
      <span className="text-white/90">{v}</span>
    </div>
  );
  return (
    <div className="flex-1 overflow-y-auto overscroll-contain p-3 space-y-3 text-white">
      <Section title="Umumiy">
        <Row k="Sana" v={PROTOCOL_DATE} />
        <Row k="Manzil" v={SCENE_CASE.address} />
        <Row k="Boshlandi / tugadi" v={<span className="font-mono text-cyan-200">{ctx.start} / {ctx.end}</span>} />
        <Row k="Xabar" v={SCENE_CASE.call} />
      </Section>
      <Section title="Sharoit va o‘zgarishlar">
        <Row k="Sharoit" v={CONDITIONS} />
        <Row k="Ko‘zdan kechirishgacha" v={PRIOR_CHANGES} />
      </Section>
      <Section title="Ishtirokchilar">
        {XOLISLAR.map((x) => (
          <Row key={x.key} k="Xolis" v={`${x.fio}, ${x.born}, ${x.addr}`} />
        ))}
        {people.map((p) => (
          <Row key={p.key} k="Guruh" v={p.who} />
        ))}
      </Section>
      <Section title="Texnika vositalari">
        <ul className="text-[13px] text-white/90 list-disc pl-4 space-y-0.5">
          {techUsed(ctx).map((t) => <li key={t}>{t}</li>)}
        </ul>
        {!ctx.video && <div className="text-[12px] text-rose-300">Videoyozuv qilinmagan.</div>}
      </Section>
      <Section title={`Dalillar · ${ctx.seized.length}`}>
        <div className="grid gap-1.5">
          {ctx.seized.map((s) => {
            const st = statusOf(s);
            return (
              <button key={s.id} type="button" onClick={() => onPick(s.id)} className="flex items-center gap-2 text-left rounded-xl px-2 py-1.5 hover:bg-white/5 cursor-pointer">
                <span className="w-6 h-6 rounded-md bg-amber-400 text-[#1F1300] text-[11px] font-black font-mono flex items-center justify-center">{s.no}</span>
                <span className="flex-1 text-[13px] text-white/90 truncate">{evidenceById(s.id).title}</span>
                <span className={`text-[11px] ${st === 'complete' ? 'text-emerald-300' : st === 'mentioned' ? 'text-sky-300' : 'text-white/40'}`}>{st === 'complete' ? '✓' : st === 'mentioned' ? '◐' : '○'}</span>
              </button>
            );
          })}
        </div>
      </Section>
      <Section title="Ilovalar">
        <Row k="Umumiy suratlar" v={`${ctx.overview.length} ta joy (fototablitsa)`} />
        <Row k="Sxema" v="voqea joyi sxemasi" />
        {ctx.video && <Row k="Videoyozuv" v="DVD-R disk" />}
      </Section>
    </div>
  );
};
