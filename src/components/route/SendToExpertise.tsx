// "Ekspertizaga yuborish" sahnasi: qaror ustiga kuzatuv xati qo'yiladi → konvertga solinadi, muhrlanadi →
// ekspertiza markaziga uchadi → ro'yxatga olinib, ishlov boshlanadi → natija muddati. Bosish yoki Esc — o'tkazib yuborish.
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Building2, CheckCircle2, Dna, FlaskConical, Microscope, Timer } from 'lucide-react';
import { playBlip, playShutter, playSuccess, playWhoosh } from './sfx';

/** Bosqichlar vaqti (ms): 0 qaror · 1 kuzatuv xati · 2 konvert va muhr · 3 parvoz · 4 markazda ishlov · 5 natija muddati */
const TIMES = [0, 1100, 2300, 3700, 4900, 7400];

const Lines: React.FC<{ n: number; w?: string[] }> = ({ n, w = [] }) => (
  <div className="space-y-[5px]">
    {Array.from({ length: n }, (_, i) => (
      <div key={i} className="h-[3px] rounded-full bg-slate-300" style={{ width: w[i] ?? `${70 + ((i * 37) % 30)}%` }} />
    ))}
  </div>
);

export const SendToExpertise: React.FC<{
  open: boolean;
  /** Tayinlangan ekspertizalar soni */
  count: number;
  regNo: string;
  onDone: () => void;
}> = ({ open, count, regNo, onDone }) => {
  const still = useReducedMotion();
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (!open) return;
    setPhase(still ? 5 : 0);
    if (still) return;
    const ids = TIMES.slice(1).map((t, i) =>
      window.setTimeout(() => {
        const p = i + 1;
        setPhase(p);
        if (p === 1) playBlip();
        if (p === 2) playShutter();
        if (p === 3) playWhoosh();
        if (p === 4) playBlip();
        if (p === 5) playSuccess();
      }, t)
    );
    return () => ids.forEach((id) => window.clearTimeout(id));
  }, [open, still]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') onDone();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onDone]);

  const flying = phase >= 3;
  const inLab = phase >= 4;

  const ui = (
    <AnimatePresence>
      {open && (
        <motion.div
          data-theme="dark"
          role="dialog"
          aria-modal="true"
          aria-label="Ekspertizaga yuborish"
          className="fixed inset-0 z-[85] flex items-center justify-center overflow-hidden bg-[#050A14]/90 backdrop-blur-md cursor-pointer select-none"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => phase >= 5 && onDone()}
        >
          {/* fon: nozik to'r va nur */}
          <div aria-hidden className="absolute inset-0 opacity-[0.06] [background-image:linear-gradient(rgba(255,255,255,1)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,1)_1px,transparent_1px)] [background-size:40px_40px]" />
          <div aria-hidden className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[640px] h-[640px] rounded-full bg-ds-primary/20 blur-3xl" />

          {/* Sarlavha (bosqich) */}
          <div className="absolute top-8 inset-x-0 text-center pointer-events-none">
            <div className="text-[11px] font-mono tracking-[0.3em] text-cyan-300/80">EKSPERTIZAGA YUBORISH</div>
            <AnimatePresence mode="wait">
              <motion.div
                key={Math.min(phase, 5)}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="mt-1.5 text-lg font-bold text-white"
              >
                {['Qaror imzolandi', 'Kuzatuv xati ilova qilindi', 'Konvert muhrlandi', 'Ekspertiza markaziga yuborilmoqda…', 'Ekspertiza markazida ro‘yxatga olindi', 'Ekspertiza boshlandi'][Math.min(phase, 5)]}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Ekspertiza markazi (o'ngda; konvert shu yerga uchadi) */}
          <motion.div
            className="absolute right-[8%] top-[22%] flex flex-col items-center gap-2 pointer-events-none"
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: phase >= 2 && !inLab ? 1 : 0, x: phase >= 2 && !inLab ? 0 : 40, scale: phase === 3 ? [1, 1.12, 1] : 1 }}
            transition={{ duration: 0.5, delay: phase === 3 ? 0.9 : 0 }}
          >
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-cyan-500/30 to-blue-600/30 border border-cyan-300/40 flex items-center justify-center shadow-[0_0_40px_rgba(34,211,238,0.35)]">
              <Building2 className="w-10 h-10 text-cyan-200" />
            </div>
            <div className="text-center text-[11px] leading-tight text-cyan-100/80 max-w-[150px]">IIV Ekspert-kriminalistika markazi</div>
          </motion.div>

          {/* Paket: qaror + kuzatuv xati + konvert */}
          <motion.div
            className="relative w-[300px] h-[340px] pointer-events-none"
            animate={
              flying
                ? { x: Math.min(window.innerWidth * 0.38, 520), y: -170, rotate: 14, scale: 0.18, opacity: inLab ? 0 : 1 }
                : { x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 }
            }
            transition={flying ? { duration: 1.1, ease: [0.5, 0, 0.3, 1] } : { duration: 0.3 }}
          >
            {/* konvert orqasi */}
            <motion.div
              className="absolute left-[10px] w-[280px] h-[170px] rounded-md bg-[#B98C55] shadow-2xl"
              initial={{ y: 420, opacity: 0 }}
              animate={phase >= 2 ? { y: 160, opacity: 1 } : { y: 420, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 160, damping: 20 }}
            />
            {/* qaror */}
            <motion.div
              className="absolute left-[50px] top-0 w-[200px] h-[260px] bg-white rounded-[3px] shadow-[0_20px_40px_rgba(0,0,0,0.45)] p-4"
              initial={{ y: 30, opacity: 0, rotate: -4 }}
              animate={phase >= 2 ? { y: 112, scale: 0.52, rotate: 0, opacity: 1 } : { y: 0, opacity: 1, rotate: -3 }}
              transition={{ type: 'spring', stiffness: 140, damping: 18 }}
            >
              <div className="text-[9px] text-center font-bold tracking-[0.25em] text-slate-800">QAROR</div>
              <div className="text-[6px] text-center text-slate-500 mb-2">(ekspertiza tayinlash to‘g‘risida)</div>
              <Lines n={9} />
              <div className="text-[7px] font-bold tracking-[0.2em] text-slate-700 text-center my-2">QAROR QILDIM:</div>
              <Lines n={6} />
              <div className="absolute right-4 bottom-4 w-11 h-11 rounded-full border-2 border-blue-700/60 text-[5px] text-blue-800/80 flex items-center justify-center text-center leading-tight rotate-[-12deg]">
                TERGOV
                <br />
                BO‘LIMI
              </div>
            </motion.div>
            {/* kuzatuv xati */}
            <motion.div
              className="absolute left-[40px] top-[60px] w-[220px] h-[150px] bg-[#FDFBF4] rounded-[3px] shadow-[0_20px_40px_rgba(0,0,0,0.5)] p-3"
              initial={{ y: -360, opacity: 0, rotate: 8 }}
              animate={phase >= 2 ? { y: 118, scale: 0.55, rotate: 0, opacity: 1 } : phase >= 1 ? { y: 0, opacity: 1, rotate: 4 } : { y: -360, opacity: 0, rotate: 8 }}
              transition={{ type: 'spring', stiffness: 150, damping: 17 }}
            >
              <div className="text-[8px] font-bold tracking-[0.2em] text-slate-800">KUZATUV XATI</div>
              <div className="text-[6px] text-slate-500 mb-1.5">IIV EKM boshlig‘iga · {count} ta ekspertiza</div>
              <Lines n={6} w={['92%', '88%', '95%', '60%', '84%', '40%']} />
            </motion.div>
            {/* konvert old cho'ntagi */}
            <motion.div
              className="absolute left-[10px] w-[280px] h-[170px]"
              initial={{ y: 420, opacity: 0 }}
              animate={phase >= 2 ? { y: 160, opacity: 1 } : { y: 420, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 160, damping: 20 }}
            >
              <div className="absolute inset-0 rounded-md bg-[#C99B61] [clip-path:polygon(0_28%,50%_70%,100%_28%,100%_100%,0_100%)]" />
              {/* qopqoq */}
              <motion.div
                className="absolute inset-x-0 top-0 h-[110px] bg-[#D6A96C] [clip-path:polygon(0_0,100%_0,50%_100%)] origin-top"
                initial={{ rotateX: 180 }}
                animate={{ rotateX: phase >= 2 ? 0 : 180 }}
                transition={{ delay: phase >= 2 ? 0.55 : 0, duration: 0.45 }}
                style={{ transformPerspective: 600 }}
              />
              {/* surg'uch muhr */}
              <motion.div
                className="absolute left-1/2 top-[88px] -translate-x-1/2 w-12 h-12 rounded-full bg-gradient-to-br from-rose-600 to-red-800 shadow-[0_4px_12px_rgba(0,0,0,0.5)] flex items-center justify-center text-[9px] font-black text-rose-100 ring-2 ring-red-900/40"
                initial={{ scale: 0, opacity: 0 }}
                animate={phase >= 2 ? { scale: [0, 1.35, 1], opacity: 1 } : { scale: 0, opacity: 0 }}
                transition={{ delay: phase >= 2 ? 1.0 : 0, duration: 0.4 }}
              >
                IIB
              </motion.div>
              <div className="absolute left-3 bottom-3 text-[8px] font-mono text-[#5C3B16]">Kimga: IIV EKM · {regNo}</div>
            </motion.div>
          </motion.div>

          {/* Markazda ishlov va muddat */}
          <AnimatePresence>
            {inLab && (
              <motion.div
                className="absolute inset-0 flex items-center justify-center pointer-events-none"
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ type: 'spring', stiffness: 180, damping: 22 }}
              >
                <div className="w-[min(420px,90vw)] rounded-3xl border border-cyan-300/25 bg-[#0A1627]/90 p-6 text-center shadow-[0_30px_80px_-20px_rgba(34,211,238,0.35)] pointer-events-auto cursor-default" onClick={(e) => e.stopPropagation()}>
                  <div className="relative mx-auto w-24 h-24">
                    <motion.div className="absolute inset-0 rounded-full border-2 border-dashed border-cyan-400/50" animate={still ? undefined : { rotate: 360 }} transition={{ duration: 8, repeat: Infinity, ease: 'linear' }} />
                    <motion.div className="absolute inset-3 rounded-full border-2 border-blue-400/40" animate={still ? undefined : { rotate: -360 }} transition={{ duration: 5, repeat: Infinity, ease: 'linear' }} />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <AnimatePresence mode="wait">
                        {phase < 5 ? (
                          <motion.span key="dna" initial={{ opacity: 0 }} animate={{ opacity: 1, rotate: still ? 0 : [0, 15, -15, 0] }} exit={{ opacity: 0 }} transition={{ duration: 1.6, repeat: Infinity }}>
                            <Dna className="w-10 h-10 text-cyan-300" />
                          </motion.span>
                        ) : (
                          <motion.span key="ok" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 15 }}>
                            <FlaskConical className="w-10 h-10 text-emerald-300" />
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                  <div className="mt-4 space-y-1.5 text-left text-[13px]">
                    {[
                      { icon: CheckCircle2, t: `Qabul qilindi · kirish № E-${regNo.split('-').pop()}/2026`, at: 4 },
                      { icon: Microscope, t: `${count} ta ekspertiza ekspertlarga taqsimlandi`, at: 4.5 },
                      { icon: Timer, t: 'Ekspertlar obyektlarni tekshirishga kirishdi', at: 5 },
                    ].map((r, i) => (
                      <motion.div
                        key={i}
                        className="flex items-center gap-2 text-white/85"
                        initial={{ opacity: 0, x: -8 }}
                        animate={phase >= Math.ceil(r.at) ? { opacity: 1, x: 0 } : { opacity: 0, x: -8 }}
                        transition={{ delay: (r.at % 1) * 1.2 }}
                      >
                        <r.icon className="w-4 h-4 shrink-0 text-cyan-300" /> {r.t}
                      </motion.div>
                    ))}
                  </div>
                  {phase < 5 ? (
                    <div className="mt-4 h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <motion.div className="h-full w-1/3 rounded-full bg-gradient-to-r from-cyan-400 to-blue-500" animate={still ? undefined : { x: ['-100%', '300%'] }} transition={{ duration: 1.3, repeat: Infinity, ease: 'easeInOut' }} />
                    </div>
                  ) : (
                    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-5">
                      <div className="text-[11px] font-mono tracking-widest text-amber-300/90">NATIJA MUDDATI</div>
                      <div className="text-3xl font-black text-white mt-1">15–30 kun</div>
                      <div className="text-[12px] text-white/60 mt-1">Xulosalar tayyor bo‘lgach, ish materiallariga qo‘shiladi.</div>
                      <button
                        type="button"
                        onClick={onDone}
                        className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-ds-primary hover:bg-ds-primary-hover text-white text-sm font-bold cursor-pointer transition-colors"
                      >
                        Tushunarli
                      </button>
                    </motion.div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {phase < 5 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDone();
              }}
              className="absolute bottom-6 right-6 px-3 py-1.5 rounded-full border border-white/15 text-[12px] text-white/60 hover:text-white hover:border-white/40 cursor-pointer transition-colors"
            >
              O‘tkazib yuborish · Esc
            </button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );

  return createPortal(ui, document.body);
};
