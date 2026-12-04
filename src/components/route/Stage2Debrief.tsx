// 2-bosqich yakuni: nima topildi, nima o'tkazib yuborildi va bu ish uchun nimani anglatadi.
import React from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, Eye, FileText, SearchX, X } from 'lucide-react';
import { SceneEvidence, SCENE_ZONES } from './stage2Data';
import { RouteViolation } from './routeStore';

type Ev = SceneEvidence & { zoneId: string };

export const Stage2Debrief: React.FC<{
  open: boolean;
  found: Ev[];
  missed: Ev[];
  packedOk: number;
  violations: RouteViolation[];
  onShowMissed: () => void;
  onClose: () => void;
  /** "Bayonnomani yozish" — modal yopiladi va bayonnoma blankasiga o'tiladi */
  onWrite: () => void;
}> = ({ open, found, missed, packedOk, violations, onShowMissed, onClose, onWrite }) => {
  const penalty = violations.reduce((s, v) => s + v.cost, 0);
  const total = found.length + missed.length;
  const zoneName = (id: string) => SCENE_ZONES.find((z) => z.id === id)?.name ?? id;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[75] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overscroll-contain"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="s2-debrief-title"
        >
          <motion.div
            className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto overscroll-contain rounded-[28px] bg-ds-surface border border-ds-border p-6 sm:p-8"
            initial={{ y: 40, scale: 0.94, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 20, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 220, damping: 22 }}
          >
            <button type="button" onClick={onClose} aria-label="Yopish" className="absolute top-4 right-4 w-9 h-9 rounded-full flex items-center justify-center text-ds-muted hover:text-ds-fg hover:bg-ds-surface-2 cursor-pointer">
              <X className="w-5 h-5" />
            </button>
            <div className="text-xs font-mono tracking-widest text-ds-accent">2-BOSQICH YAKUNI</div>
            <h2 id="s2-debrief-title" className="text-2xl font-extrabold text-ds-fg mt-1 text-balance">
              {missed.length === 0 ? 'Barcha dalillar topildi — a’lo ko‘zdan kechirish!' : `${missed.length} ta dalil voqea joyida qolib ketdi`}
            </h2>

            <div className="grid grid-cols-3 gap-3 mt-5">
              {[
                { v: `${found.length}/${total}`, l: 'dalil topildi', tone: missed.length ? 'text-ds-warning' : 'text-ds-success' },
                { v: `${packedOk}/${total}`, l: 'to‘g‘ri qadoqlandi', tone: 'text-ds-fg' },
                { v: penalty ? `−${penalty}` : '0', l: `ball · ${violations.length} xato`, tone: penalty ? 'text-ds-danger' : 'text-ds-success' },
              ].map((s, i) => (
                <motion.div
                  key={s.l}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 + i * 0.08 }}
                  className="rounded-2xl bg-ds-bg border border-ds-border p-3 text-center"
                >
                  <div className={`text-3xl font-black tabular-nums ${s.tone}`}>{s.v}</div>
                  <div className="text-[11px] text-ds-muted">{s.l}</div>
                </motion.div>
              ))}
            </div>

            {missed.length > 0 && (
              <div className="mt-6">
                <div className="text-sm font-semibold text-ds-danger mb-2 flex items-center gap-1.5">
                  <SearchX className="w-4 h-4" /> Topilmadi — sudda bu nimani anglatadi
                </div>
                <ul className="space-y-2">
                  {missed.map((e, i) => (
                    <motion.li
                      key={e.id}
                      initial={{ opacity: 0, x: 16 }}
                      animate={{ opacity: 1, x: [16, -4, 0] }}
                      transition={{ delay: 0.4 + i * 0.1, duration: 0.45 }}
                      className="rounded-xl border border-ds-danger/30 bg-ds-danger/10 p-3"
                    >
                      <div className="text-sm font-bold text-ds-fg">
                        {e.title} <span className="font-normal text-ds-muted">· {zoneName(e.zoneId)}{e.uvOnly ? ' · faqat UV nurida' : ''}</span>
                      </div>
                      <div className="text-[13px] text-ds-fg/85 mt-0.5 leading-snug">{e.matters}</div>
                    </motion.li>
                  ))}
                </ul>
              </div>
            )}

            {found.length > 0 && (
              <div className="mt-6">
                <div className="text-sm font-semibold text-ds-success mb-2">Topildi ({found.length})</div>
                <ul className="grid sm:grid-cols-2 gap-1.5">
                  {found.map((e, i) => (
                    <motion.li
                      key={e.id}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.3 + i * 0.05 }}
                      className="flex items-start gap-2 text-sm text-ds-fg"
                    >
                      <CheckCircle2 className="w-4 h-4 text-ds-success shrink-0 mt-0.5" /> {e.title}
                    </motion.li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3 mt-7">
              {missed.length > 0 && (
                <button
                  type="button"
                  onClick={onShowMissed}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 rounded-2xl border border-ds-danger/40 text-ds-danger font-bold hover:bg-ds-danger/10 cursor-pointer transition-colors"
                >
                  <Eye className="w-5 h-5" /> Topilmaganlarni suratda ko‘rsatish
                </button>
              )}
              <button
                type="button"
                onClick={onWrite}
                className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-ds-primary hover:bg-ds-primary-hover text-white font-bold cursor-pointer transition-colors"
              >
                <FileText className="w-5 h-5" /> Bayonnomani yozish
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
