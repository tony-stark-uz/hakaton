// 6-bosqich hujjatlari uchun umumiy ish stoli: chapda — ish ma'lumotlari (yorliqlar), o'ngda — rasmiy blanka.
// Lokal tekshiruv (cheklanmagan urinish, ball o'zgarmaydi) → qabul qilingach blanka imzolanadi (faqat o'qish), «Namuna» ochiladi.
// Keyingi qadam (ishga tikish, prokurorga yuborish) — ota komponentda (onAccepted, actions).
import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, CheckCircle2, FileText, Lock, Send } from 'lucide-react';
import type { Stage3Decision } from './routeStore';
import { SHEET_CSS } from './blankCss';
import { Stage6Sheet } from './Stage6Sheet';
import { runDocChecks, type DocFields, type DocReport, type DocSpec, type S6Ctx } from './stage6Docs';
import { playError, playSuccess } from './sfx';
import { DemoSkip } from './DemoSkip';
import { DictateButton } from '../voice/VoiceUi';
import { useA4Zoom } from './docEngine';
import { DocFailures } from './DocFailures';

export interface InfoTab {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  content: React.ReactNode;
}

export const Stage6DocEditor: React.FC<{
  spec: DocSpec;
  doc: Stage3Decision;
  ctx: S6Ctx;
  /** Hujjat holatini yangilash (qoralama, urinish, qabul) */
  onDoc: (fn: (d: Stage3Decision) => Stage3Decision) => void;
  tabs: InfoTab[];
  onAccepted?: (fields: DocFields, report: DocReport) => void;
  /** Qabul qilingandan keyingi tugmalar (masalan, «Prokurorga yuborish») */
  actions?: React.ReactNode;
  /** Natija qutisidan yuqoridagi xabar (masalan, prokuror rezolyutsiyasi) */
  banner?: React.ReactNode;
  /** Namunani qabul qilinmasdan ham ko'rsatish (masalan, prokuror qaytargandan keyin) */
  sampleOpen?: boolean;
  /** Blanka oxiridagi qo'shimcha */
  footer?: React.ReactNode;
  /** Qabul qilinganda ko'rsatiladigan xabar */
  acceptedNote?: string;
}> = ({ spec, doc, ctx, onDoc, tabs, onAccepted, actions, banner, sampleOpen, footer, acceptedNote }) => {
  const locked = doc.accepted;
  const checks = useMemo(() => spec.checks(ctx), [spec, ctx]);
  const [fields, setFields] = useState<DocFields>(() => doc.fields as DocFields);
  const [report, setReport] = useState<DocReport | null>(() => (doc.attempts > 0 ? runDocChecks(doc.fields as DocFields, checks) : null));
  const [tab, setTab] = useState(tabs[0]?.id ?? '');
  const [view, setView] = useState<'mine' | 'sample'>('mine');

  // Tashqaridan almashtirilgan qiymatlar (demo, qayta ochish) — ko'rinishga olinadi
  useEffect(() => {
    if (JSON.stringify(doc.fields) !== JSON.stringify(fields) && (locked || doc.attempts === 0)) setFields(doc.fields as DocFields);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc.accepted, doc.attempts]);

  // Qoralama saqlanadi
  useEffect(() => {
    if (locked || JSON.stringify(fields) === JSON.stringify(doc.fields)) return;
    const t = window.setTimeout(() => onDoc((d) => ({ ...d, fields })), 500);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fields]);

  const showSample = locked || Boolean(sampleOpen);
  const sample = useMemo(() => (showSample ? spec.sample(ctx) : null), [showSample, spec, ctx]);
  const shown: DocFields = view === 'sample' && sample ? sample : fields;
  const readOnly = locked || view === 'sample';

  const failed = useMemo(() => (report ? report.outcomes.filter((o) => !o.passed).sort((a, b) => Number(b.critical) - Number(a.critical)) : []), [report]);
  const errFields = useMemo(() => new Set(view === 'mine' && !locked ? failed.flatMap((o) => o.fields) : []), [failed, view, locked]);
  const filledCount = Object.values(fields).filter((v) => v && v.trim()).length;
  const set = (id: string, v: string) => setFields((f) => ({ ...f, [id]: v }));

  const focusField = (id: string) => {
    setView('mine');
    window.setTimeout(() => {
      const el = document.getElementById(`s6-${spec.id}-${id}`) as HTMLElement | null;
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el?.focus({ preventScroll: true });
    }, 60);
  };

  const commit = (f: DocFields, r: DocReport) => {
    onDoc((d) => ({ ...d, fields: f, attempts: d.attempts + 1, lastScore: r.score, accepted: d.accepted || r.accepted }));
    if (r.accepted) {
      playSuccess();
      onAccepted?.(f, r);
    } else playError();
  };

  const submit = () => {
    const r = runDocChecks(fields, checks);
    setReport(r);
    commit(fields, r);
    const firstBad = r.outcomes.filter((o) => !o.passed).sort((a, b) => Number(b.critical) - Number(a.critical))[0];
    if (firstBad) focusField(firstBad.fields[0]);
  };

  const [setWrap, zoom] = useA4Zoom();

  const active = tabs.find((t) => t.id === tab) ?? tabs[0];

  return (
    <section className="space-y-3" aria-label={spec.heading}>
      <style>{SHEET_CSS}</style>
      <div className="px-1">
        <div className="text-xs font-mono text-ds-accent">{spec.basis}</div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-ds-fg">{spec.heading}</h2>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] gap-3 lg:h-[calc(100vh-2rem)] lg:min-h-[640px]">
        {/* Chap panel */}
        <div data-theme="dark" className="rounded-[28px] overflow-hidden bg-ds-bg border border-white/10 flex flex-col min-h-[420px] lg:min-h-0">
          <div className="flex items-center gap-1 px-3 py-2.5 border-b border-white/10 overflow-x-auto" role="tablist" aria-label="Ma’lumotlar">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active?.id === t.id}
                onClick={() => setTab(t.id)}
                className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[13px] font-semibold cursor-pointer transition-colors ${active?.id === t.id ? 'bg-ds-accent text-[#04121A]' : 'text-white/60 hover:text-white hover:bg-white/5'}`}
              >
                <t.icon className="w-3.5 h-3.5" /> {t.label}
              </button>
            ))}
          </div>
          <div className="flex-1 overflow-y-auto overscroll-contain p-3 space-y-2">{active?.content}</div>
        </div>

        {/* O'ng panel: blanka */}
        <div className="rounded-[28px] bg-ds-surface border border-ds-border flex flex-col min-h-[640px] lg:min-h-0 overflow-hidden">
          <div className="flex flex-wrap items-center gap-2 px-4 py-3 border-b border-ds-border">
            <div className="mr-auto min-w-0">
              <div className="text-sm font-bold text-ds-fg flex items-center gap-2">
                <FileText className="w-4 h-4 text-ds-accent" /> {spec.short}
                {locked && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-ds-success/15 text-ds-success text-xs">
                    <Lock className="w-3 h-3" /> imzolangan
                  </span>
                )}
              </div>
              <div className="text-xs text-ds-muted">
                urinishlar: {doc.attempts}
                {doc.lastScore !== null && ` · oxirgi natija ${doc.lastScore}%`}
              </div>
            </div>
            {showSample && (
              <div className="inline-flex rounded-xl border border-ds-border-strong p-0.5" role="tablist" aria-label="Hujjat ko‘rinishi">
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
                  const f = spec.sample(ctx);
                  const r = runDocChecks(f, checks);
                  setFields(f);
                  setReport(r);
                  commit(f, r);
                }}
              />
            )}
            {!locked && (
              <button type="button" onClick={submit} disabled={filledCount < 3} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-ds-primary hover:bg-ds-primary-hover text-white text-sm font-bold disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed transition-colors">
                <Send className="w-4 h-4" /> Tekshirish
              </button>
            )}
            {locked && actions}
          </div>
          <div className="flex-1 overflow-y-auto overscroll-contain bg-ds-bg">
            {banner}
            <AnimatePresence initial={false}>
              {report && (locked ? Boolean(acceptedNote) : !report.accepted) && (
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
                      <CheckCircle2 className="w-4 h-4" /> {acceptedNote} ({doc.lastScore}%)
                    </div>
                  ) : (
                    <DocFailures score={report.score} failed={failed} onFocus={focusField} />
                  )}
                </motion.div>
              )}
            </AnimatePresence>
            <div ref={setWrap} className="p-3" data-theme="light">
              <div className="w-max mx-auto" style={{ zoom } as React.CSSProperties}>
                <div className="bn-page shadow-[0_8px_30px_rgba(0,0,0,0.18)]">
                  <Stage6Sheet spec={spec} fields={shown} student={ctx.student} readOnly={readOnly} onValue={set} errors={errFields} footer={footer} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
