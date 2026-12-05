// Hujjat qabul qilingach — uni ish materiallariga qo'shish sahnasi.
// Qoida (egasining qarori): jinoyat ishi QO'ZG'ATILGUNGA qadar tuzilgan hujjatlar tekshiruv materiallari papkasiga
// shunchaki solinadi ('folder'); qo'zg'atilgandan KEYIN tuzilganlari jinoyat ishiga TIKILADI ('sew').
// Bosish yoki Esc — o'tkazib yuborish. Barcha keyingi bosqich hujjatlari ham shu komponentdan foydalanadi.
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CheckCircle2, FolderClosed } from 'lucide-react';
import { playBlip, playShutter, playSuccess } from './sfx';

export type FileMode = 'folder' | 'sew';

/** Jinoyat ishi 4-bosqichda qo'zg'atiladi: undan keyingi hujjatlar ishga tikiladi */
export const CASE_OPENED_STAGE = 4;
export const fileModeFor = (stage: number): FileMode => (stage > CASE_OPENED_STAGE ? 'sew' : 'folder');

/** Jinoyat ishi qo'zg'atilganmi: 4-bosqich qarori prokuror tomonidan tasdiqlangan (yoki marshrut undan o'tgan) */
export const caseOpened = (r: { stage: number; s4?: { done: boolean } }) => Boolean(r.s4?.done) || r.stage > CASE_OPENED_STAGE;

/** Ish materiallari ro'yxati (tartib bilan) — papka/ish muqovasida ko'rsatiladi */
export function caseMaterials(
  r: {
    regNo: string | null;
    s2p: { accepted: boolean };
    s3: { dec: { accepted: boolean }; sentAt?: number | null };
    s4?: { done: boolean };
    s5?: { persons: Record<'guvoh' | 'jabrlanuvchi' | 'gumon', { doc: { accepted: boolean } }> };
    s6?: { jalb: { accepted: boolean }; announced: boolean; ajratish: { accepted: boolean }; familiarized: boolean };
  },
  extra: { protocol?: boolean; decision?: boolean; opening?: boolean; interrogation?: 'guvoh' | 'jabrlanuvchi' | 'gumon' } = {}
): string[] {
  const list = [`102 xabari bo‘yicha raport · ${r.regNo ?? '—'}`];
  if (r.s2p.accepted || extra.protocol) list.push('Hodisa joyini ko‘zdan kechirish bayonnomasi');
  if (r.s3.dec.accepted || extra.decision) list.push('Ekspertiza tayinlash to‘g‘risida qaror');
  if (r.s4?.done || extra.opening) list.push('Jinoyat ishini qo‘zg‘atish to‘g‘risida qaror');
  const names = { guvoh: 'Guvoh B. Yusupovni', jabrlanuvchi: 'Jabrlanuvchi R. Aliyevni', gumon: 'Gumon qilinuvchi S. Karimovni' } as const;
  (['guvoh', 'jabrlanuvchi', 'gumon'] as const).forEach((k) => {
    if (r.s5?.persons[k]?.doc.accepted || extra.interrogation === k) list.push(`${names[k]} so‘roq qilish bayonnomasi`);
  });
  const s6 = r.s6;
  if (s6?.jalb.accepted || s6?.announced) list.push('Ayblanuvchi tariqasida jalb qilish to‘g‘risida qaror');
  if (s6?.announced) list.push('Ayblanuvchini so‘roq qilish bayonnomasi');
  if (s6?.ajratish.accepted) list.push('Materiallarni alohida ish yuritishga ajratish to‘g‘risida qaror');
  if (s6?.familiarized) list.push('Ish materiallari bilan tanishtirish bayonnomasi');
  return list;
}

const Lines: React.FC<{ n: number }> = ({ n }) => (
  <div className="space-y-[4px]">
    {Array.from({ length: n }, (_, i) => (
      <div key={i} className="h-[2.5px] rounded-full bg-slate-300" style={{ width: `${68 + ((i * 41) % 32)}%` }} />
    ))}
  </div>
);

export const FileIntoCase: React.FC<{
  open: boolean;
  mode: FileMode;
  /** Qo'shilayotgan hujjat nomi */
  docTitle: string;
  /** Papka/ish yorlig'i (raqam) */
  label: string;
  /** Papkadagi barcha hujjatlar (shu hujjat bilan birga), tartib bilan */
  items: string[];
  onDone: () => void;
}> = ({ open, mode, docTitle, label, items, onDone }) => {
  const still = useReducedMotion();
  // 0 — hujjat paydo bo'ladi, 1 — papkaga/ishga tushadi, 2 — yopiladi/tikiladi, 3 — tayyor
  const [phase, setPhase] = useState(0);
  const sew = mode === 'sew';

  useEffect(() => {
    if (!open) return;
    setPhase(still ? 3 : 0);
    if (still) return;
    const t = [
      window.setTimeout(() => (setPhase(1), playBlip()), 650),
      window.setTimeout(() => (setPhase(2), playShutter()), 1500),
      window.setTimeout(() => (setPhase(3), playSuccess()), sew ? 2700 : 2300),
      window.setTimeout(onDone, sew ? 4400 : 3900),
    ];
    return () => t.forEach((id) => window.clearTimeout(id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, still, sew]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => (e.key === 'Escape' || e.key === 'Enter') && onDone();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onDone]);

  const ui = (
    <AnimatePresence>
      {open && (
        <motion.div
          data-theme="dark"
          role="dialog"
          aria-modal="true"
          aria-label={sew ? 'Hujjat jinoyat ishiga tikilmoqda' : 'Hujjat tekshiruv materiallari papkasiga qo‘yilmoqda'}
          className="fixed inset-0 z-[85] flex flex-col items-center justify-center bg-[#050A14]/85 backdrop-blur-md cursor-pointer select-none"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.2 } }}
          onClick={onDone}
        >
          <div className="text-xs font-mono tracking-[0.3em] text-amber-300/80">{sew ? 'JINOYAT ISHIGA TIKISH' : 'TEKSHIRUV MATERIALLARI'}</div>
          <AnimatePresence mode="wait">
            <motion.div key={phase >= 3 ? 'ok' : 'go'} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-1.5 mb-6 text-lg font-bold text-white text-center px-4">
              {phase >= 3 ? (sew ? 'Hujjat jinoyat ishiga tikildi' : 'Hujjat papkaga qo‘yildi') : docTitle}
            </motion.div>
          </AnimatePresence>

          <div className="relative w-[340px] h-[300px] pointer-events-none">
            {sew ? (
              /* ---------- Jinoyat ishi (muqova) + tikish ---------- */
              <>
                <div className="absolute left-[40px] top-[40px] w-[260px] h-[240px] rounded-md bg-gradient-to-br from-[#3F5E8C] to-[#24395C] shadow-2xl border border-white/10 p-4">
                  <div className="text-xs tracking-[0.25em] text-white/60">JINOYAT ISHI</div>
                  <div className="text-[15px] font-black text-white mt-1">{label}</div>
                  <div className="mt-3 space-y-1">
                    {items.map((it, i) => (
                      <div key={it} className={`text-xs leading-tight truncate ${i === items.length - 1 ? 'text-amber-200' : 'text-white/55'}`}>
                        {i + 1}. {it}
                      </div>
                    ))}
                  </div>
                </div>
                {/* hujjat ishning ustiga tushadi */}
                <motion.div
                  className="absolute left-[70px] top-0 w-[200px] h-[250px] bg-white rounded-[3px] shadow-[0_20px_40px_rgba(0,0,0,0.45)] p-3 pl-7"
                  initial={{ y: -260, rotate: -6, opacity: 0 }}
                  animate={phase >= 1 ? { y: 34, rotate: 0, opacity: 1, x: -18 } : { y: -40, rotate: -4, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 150, damping: 18 }}
                >
                  <div className="text-xs font-bold tracking-[0.2em] text-slate-800 text-center mb-2 truncate">{docTitle.toUpperCase()}</div>
                  <Lines n={14} />
                  {/* tikish ipi: chap hoshiyada 3 teshik */}
                  <svg className="absolute left-[6px] top-[30px] w-[14px] h-[190px]" viewBox="0 0 14 190" aria-hidden>
                    {[20, 95, 170].map((y) => (
                      <motion.circle key={y} cx="7" cy={y} r="2.4" fill="#1E293B" initial={{ scale: 0 }} animate={{ scale: phase >= 2 ? 1 : 0 }} transition={{ delay: phase >= 2 ? (y / 170) * 0.5 : 0 }} />
                    ))}
                    <motion.path
                      d="M7 20 C 13 45, 1 70, 7 95 C 13 120, 1 145, 7 170"
                      fill="none"
                      stroke="#DC2626"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: phase >= 2 ? 1 : 0 }}
                      transition={{ duration: 0.9, delay: 0.25 }}
                    />
                  </svg>
                  {/* varaq raqami */}
                  <motion.div
                    className="absolute right-2 top-2 px-1.5 py-0.5 rounded border border-blue-700/60 text-xs font-mono text-blue-800"
                    initial={{ scale: 0, opacity: 0 }}
                    animate={phase >= 3 ? { scale: [0, 1.4, 1], opacity: 1 } : { scale: 0, opacity: 0 }}
                  >
                    v. {items.length}
                  </motion.div>
                </motion.div>
                {/* igna */}
                <motion.div
                  className="absolute"
                  initial={{ opacity: 0, left: 40, top: 70 }}
                  animate={phase === 2 ? { opacity: 1, left: [40, 30, 40, 30, 40], top: [70, 110, 145, 185, 225] } : { opacity: 0 }}
                  transition={{ duration: 1.1, ease: 'easeInOut' }}
                >
                  <svg width="12" height="44" viewBox="0 0 12 44" aria-hidden>
                    <path d="M6 2 L6 40" stroke="#E2E8F0" strokeWidth="2" strokeLinecap="round" />
                    <ellipse cx="6" cy="6" rx="1.6" ry="3" fill="none" stroke="#0F172A" strokeWidth="1" />
                    <path d="M6 40 L6 43" stroke="#94A3B8" strokeWidth="1" />
                  </svg>
                </motion.div>
              </>
            ) : (
              /* ---------- Tekshiruv materiallari papkasi ---------- */
              <>
                {/* papka orqasi */}
                <div className="absolute left-[30px] top-[90px] w-[280px] h-[190px] rounded-lg bg-[#C08A3E] shadow-2xl">
                  <div className="absolute -top-4 left-4 w-24 h-6 rounded-t-lg bg-[#C08A3E]" />
                </div>
                {/* papkadagi avvalgi hujjatlar */}
                {items.slice(0, -1).map((it, i) => (
                  <div
                    key={it}
                    className="absolute w-[230px] h-[150px] bg-[#F8F6F0] rounded-[3px] shadow border border-black/5 px-3 py-2"
                    style={{ left: 55 + i * 4, top: 100 + i * 6 }}
                  >
                    <div className="text-xs font-bold text-slate-600 truncate">{it}</div>
                  </div>
                ))}
                {/* yangi hujjat tushadi */}
                <motion.div
                  className="absolute left-[60px] w-[220px] h-[170px] bg-white rounded-[3px] shadow-[0_20px_40px_rgba(0,0,0,0.45)] p-3"
                  initial={{ top: -200, rotate: 6, opacity: 0 }}
                  animate={phase >= 1 ? { top: 104 + Math.max(0, items.length - 1) * 6, rotate: 0, opacity: 1 } : { top: -30, rotate: 3, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 140, damping: 17 }}
                >
                  <div className="text-xs font-bold tracking-[0.15em] text-slate-800 text-center mb-2 truncate">{docTitle.toUpperCase()}</div>
                  <Lines n={9} />
                </motion.div>
                {/* papka old qismi (qopqoq) — yopiladi */}
                <motion.div
                  className="absolute left-[30px] top-[150px] w-[280px] h-[130px] rounded-lg bg-gradient-to-b from-[#D9A453] to-[#C8924A] shadow-[0_-6px_18px_rgba(0,0,0,0.25)] origin-bottom flex flex-col items-center justify-center"
                  initial={{ rotateX: 70 }}
                  animate={{ rotateX: phase >= 2 ? 0 : 70 }}
                  transition={{ duration: 0.45 }}
                  style={{ transformPerspective: 700 }}
                >
                  <div className="px-3 py-1.5 rounded bg-[#FFF8E8] text-[#5C3B16] text-center shadow-sm">
                    <div className="text-xs tracking-[0.2em]">TEKSHIRUV MATERIALI</div>
                    <div className="text-xs font-black font-mono">{label}</div>
                  </div>
                  <div className="mt-1.5 text-xs text-[#4A2F10]/80">Hujjatlar: {items.length}</div>
                </motion.div>
              </>
            )}
          </div>

          <AnimatePresence>
            {phase >= 3 && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-4 inline-flex items-center gap-2 text-[13px] text-emerald-300">
                {sew ? <CheckCircle2 className="w-4 h-4" /> : <FolderClosed className="w-4 h-4" />}
                {sew ? `Varaq ${items.length} · ish materiallariga tikildi` : `Jinoyat ishi qo‘zg‘atilgach, ishga tikiladi`}
              </motion.div>
            )}
          </AnimatePresence>
          <div className="absolute bottom-6 right-6 text-xs text-white/50">Bosing yoki Esc — davom etish</div>
        </motion.div>
      )}
    </AnimatePresence>
  );
  return createPortal(ui, document.body);
};
