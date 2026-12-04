// Marshrut effektlari: xato toast'lari, jonli ball hisoblagichi, bosqichlar orasidagi o'tish ekrani.
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'motion/react';
import { Car, ShieldAlert, X } from 'lucide-react';
import { RouteViolation } from './routeStore';
import { playError, playWhoosh } from './sfx';

/* ---------------- Xato toast'lari ---------------- */

export const ViolationToaster: React.FC<{ violations: RouteViolation[] }> = ({ violations }) => {
  const seen = useRef<Set<string>>(new Set(violations.map((v) => v.id)));
  const [queue, setQueue] = useState<RouteViolation[]>([]);

  useEffect(() => {
    const fresh = violations.filter((v) => !seen.current.has(v.id));
    fresh.forEach((v) => seen.current.add(v.id));
    // Ommaviy (yakuniy) xatolar alohida oynada ko'rsatiladi — toast faqat "jonli" xatolar uchun
    const loud = fresh.filter((v) => !v.silent);
    if (loud.length) {
      playError();
      setQueue((q) => [...q, ...loud].slice(-3));
    }
  }, [violations]);

  useEffect(() => {
    if (!queue.length) return;
    const t = setTimeout(() => setQueue((q) => q.slice(1)), 5200);
    return () => clearTimeout(t);
  }, [queue]);

  return createPortal(
    <div className="fixed bottom-24 right-5 z-[70] flex flex-col gap-3 w-[min(420px,calc(100vw-2.5rem))] pointer-events-none" aria-live="assertive">
      <AnimatePresence initial={false}>
        {queue.map((v) => (
          <motion.div
            key={v.id}
            layout
            initial={{ opacity: 0, x: 80, scale: 0.9 }}
            animate={{ opacity: 1, x: [80, -10, 6, -3, 0], scale: 1 }}
            exit={{ opacity: 0, x: 60, scale: 0.95, transition: { duration: 0.25 } }}
            transition={{ duration: 0.55, ease: 'easeOut' }}
            className="pointer-events-auto relative overflow-hidden rounded-2xl border border-ds-danger/50 bg-ds-surface shadow-[0_20px_50px_-20px_rgba(244,63,94,0.6)]"
            role="alert"
          >
            <motion.span
              className="absolute inset-0 bg-ds-danger/20"
              initial={{ opacity: 1 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 0.9 }}
            />
            <div className="relative flex gap-3 p-4">
              <motion.span
                className="w-10 h-10 rounded-xl bg-ds-danger text-white flex items-center justify-center shrink-0"
                animate={{ rotate: [0, -12, 10, -6, 0] }}
                transition={{ duration: 0.6 }}
              >
                <ShieldAlert className="w-5 h-5" />
              </motion.span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wide text-ds-danger">Protsessual xato</span>
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-ds-danger text-white">−{v.cost} ball</span>
                </div>
                <p className="text-sm text-ds-fg mt-1 leading-snug">{v.text}</p>
                <p className="text-[11px] font-mono text-ds-muted mt-1">{v.law}</p>
              </div>
              <button
                type="button"
                onClick={() => setQueue((q) => q.filter((x) => x.id !== v.id))}
                aria-label="Yopish"
                className="self-start text-ds-muted hover:text-ds-fg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <motion.span
              className="absolute left-0 bottom-0 h-[3px] bg-ds-danger"
              initial={{ width: '100%' }}
              animate={{ width: '0%' }}
              transition={{ duration: 5.2, ease: 'linear' }}
            />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>,
    document.body
  );
};

/* ---------------- Jonli ball ---------------- */

export const AnimatedScore: React.FC<{ value: number }> = ({ value }) => {
  const mv = useMotionValue(value);
  const rounded = useTransform(mv, (v) => Math.round(v));
  const prev = useRef(value);
  const [drops, setDrops] = useState<Array<{ id: number; d: number }>>([]);
  const [hit, setHit] = useState(0);

  useEffect(() => {
    const diff = value - prev.current;
    prev.current = value;
    const c = animate(mv, value, { duration: 0.9, ease: 'easeOut' });
    if (diff < 0) {
      setDrops((d) => [...d, { id: Date.now(), d: diff }]);
      setHit((h) => h + 1);
    }
    return () => c.stop();
  }, [value, mv]);

  return (
    <motion.span
      key={hit}
      animate={hit ? { x: [0, -5, 5, -3, 3, 0] } : undefined}
      transition={{ duration: 0.45 }}
      className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-mono transition-colors ${hit ? 'border-ds-danger/40 bg-ds-danger/10' : 'border-ds-border bg-ds-bg'}`}
    >
      Ball: <motion.b className="tabular-nums">{rounded}</motion.b>
      <AnimatePresence>
        {drops.map((d) => (
          <motion.span
            key={d.id}
            initial={{ opacity: 1, y: 0, scale: 1 }}
            animate={{ opacity: 0, y: -34, scale: 1.25 }}
            transition={{ duration: 1.3, ease: 'easeOut' }}
            onAnimationComplete={() => setDrops((x) => x.filter((y) => y.id !== d.id))}
            className="absolute -top-2 right-1 text-sm font-black text-ds-danger pointer-events-none"
          >
            {d.d}
          </motion.span>
        ))}
      </AnimatePresence>
    </motion.span>
  );
};

/* ---------------- Bosqichlar orasidagi o'tish ---------------- */

export const StageTransition: React.FC<{
  show: boolean;
  n: number;
  title: string;
  note?: string;
  drive?: boolean;
  onDone: () => void;
}> = ({ show, n, title, note, drive, onDone }) => {
  useEffect(() => {
    if (!show) return;
    playWhoosh();
    const t = setTimeout(onDone, drive ? 2300 : 1600);
    return () => clearTimeout(t);
  }, [show, drive, onDone]);

  return createPortal(
    <AnimatePresence>
      {show && (
        <motion.div
          key="stage-transition"
          className="fixed inset-0 z-[80] flex items-center justify-center overflow-hidden cursor-pointer"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.45 } }}
          onClick={onDone}
          role="status"
          aria-live="polite"
        >
          <motion.div
            className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#1E3A8A_0%,#0B1530_55%,#050A14_100%)]"
            initial={{ scale: 1.15 }}
            animate={{ scale: 1 }}
            transition={{ duration: 1.2, ease: 'easeOut' }}
          />
          <motion.div
            className="absolute inset-0 opacity-[0.12] bg-[linear-gradient(rgba(255,255,255,1)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,1)_1px,transparent_1px)] bg-[size:56px_56px]"
            initial={{ y: 0 }}
            animate={{ y: 56 }}
            transition={{ duration: 1.6, ease: 'linear', repeat: Infinity }}
          />
          <div className="relative text-center text-white px-6 w-full max-w-3xl">
            <motion.div
              className="text-sm font-mono tracking-[0.35em] text-cyan-200"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              BOSQICH
            </motion.div>
            <motion.div
              className="text-[120px] sm:text-[160px] font-black leading-none bg-gradient-to-b from-white to-cyan-200 bg-clip-text text-transparent"
              initial={{ opacity: 0, scale: 0.6, filter: 'blur(12px)' }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              transition={{ type: 'spring', stiffness: 160, damping: 14, delay: 0.15 }}
            >
              {n}
            </motion.div>
            <motion.h2
              className="text-2xl sm:text-4xl font-extrabold tracking-tight"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35 }}
            >
              {title}
            </motion.h2>
            {note && (
              <motion.p className="text-blue-100 mt-2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
                {note}
              </motion.p>
            )}

            {drive && (
              <div className="relative mt-10 h-16">
                <div className="absolute left-0 right-0 top-1/2 h-1 rounded-full bg-white/15" />
                <motion.div
                  className="absolute left-0 top-1/2 h-1 rounded-full bg-gradient-to-r from-cyan-300 to-blue-400"
                  initial={{ width: '0%' }}
                  animate={{ width: '100%' }}
                  transition={{ duration: 1.7, delay: 0.4, ease: 'easeInOut' }}
                />
                <motion.div
                  className="absolute top-1/2 -translate-y-1/2"
                  initial={{ left: '0%' }}
                  animate={{ left: 'calc(100% - 48px)' }}
                  transition={{ duration: 1.7, delay: 0.4, ease: 'easeInOut' }}
                >
                  <span className="relative flex w-12 h-12 rounded-2xl bg-white text-[#1E3A8A] items-center justify-center shadow-[0_0_30px_rgba(0,194,255,0.8)]">
                    <Car className="w-6 h-6" />
                    <motion.span
                      className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-red-500"
                      animate={{ backgroundColor: ['#ef4444', '#3b82f6', '#ef4444'] }}
                      transition={{ duration: 0.5, repeat: Infinity }}
                    />
                  </span>
                </motion.div>
                <span className="absolute right-0 -bottom-5 text-xs text-blue-100">Voqea joyi</span>
              </div>
            )}

            {!drive && (
              <motion.div className="mx-auto mt-8 h-1 w-48 rounded-full bg-white/15 overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-cyan-300 to-blue-400"
                  initial={{ width: '0%' }}
                  animate={{ width: '100%' }}
                  transition={{ duration: 1.3, ease: 'easeInOut' }}
                />
              </motion.div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};

/* ---------------- Bosqich xatolari ro'yxati ---------------- */

export const StageErrors: React.FC<{ violations: RouteViolation[]; title: string }> = ({ violations, title }) => {
  if (!violations.length) return null;
  const total = violations.reduce((s, v) => s + v.cost, 0);
  return (
    <section className="rounded-[28px] border border-ds-danger/30 bg-ds-danger/[0.06] p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3 mb-3">
        <h3 className="font-bold text-ds-fg flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-ds-danger" /> {title}
        </h3>
        <span className="text-sm font-mono font-bold text-ds-danger">−{total} ball</span>
      </div>
      <ul className="space-y-2">
        <AnimatePresence initial={false}>
          {violations.map((v, i) => (
            <motion.li
              key={v.id}
              layout
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: Math.min(i, 6) * 0.06 }}
              className="flex gap-3 rounded-2xl bg-ds-surface p-3"
            >
              <span className="shrink-0 w-12 text-center text-xs font-mono font-bold text-white bg-ds-danger rounded-lg py-1 self-start">−{v.cost}</span>
              <div className="min-w-0">
                <div className="text-sm text-ds-fg leading-snug">{v.text}</div>
                <div className="text-[11px] font-mono text-ds-muted mt-0.5">{v.law}</div>
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </section>
  );
};
