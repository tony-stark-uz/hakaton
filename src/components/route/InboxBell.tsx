// Kiruvchi xabarlar qo'ng'iroqchasi: ekspertiza xulosalari o'z muddatida keladi.
// Yangi xabar kelganda: tepadan konvert tushib, qo'ng'iroqchaga kiradi, qo'ng'iroqcha chayqaladi va jiringlaydi.
import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bell, CheckCheck, FlaskConical, Hourglass, Mail } from 'lucide-react';
import type { ExpertiseId } from './routeStore';
import { type Arrival, mmss } from './expertiseClock';

export const InboxBell: React.FC<{
  items: Arrival[];
  read: ExpertiseId[];
  /** Har yangi xabarda oshadi — animatsiya kaliti */
  ringKey: number;
  onOpenItem: (t: ExpertiseId) => void;
  onReadAll: () => void;
}> = ({ items, read, ringKey, onOpenItem, onReadAll }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const arrived = items.filter((i) => i.arrived);
  const pending = items.filter((i) => !i.arrived);
  const unread = arrived.filter((i) => !read.includes(i.type)).length;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onDown, true);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={`Kiruvchi xabarlar${unread ? `: ${unread} ta yangi` : ''}`}
        aria-expanded={open}
        title="Kiruvchi xabarlar"
        className={`relative inline-flex items-center justify-center w-9 h-9 rounded-lg border cursor-pointer transition-colors ${unread ? 'border-amber-400/60 text-amber-500' : 'border-ds-border text-ds-muted hover:text-ds-fg'}`}
      >
        {/* qo'ng'iroqcha: yangi xabarda chayqaladi */}
        <motion.span key={`b${ringKey}`} className="inline-flex origin-top" animate={ringKey ? { rotate: [0, -22, 18, -14, 10, -6, 3, 0] } : undefined} transition={{ duration: 1.1, delay: 0.55 }}>
          <Bell className="w-4 h-4" />
        </motion.span>
        {/* to'lqin */}
        {ringKey > 0 && (
          <motion.span
            key={`r${ringKey}`}
            aria-hidden
            className="absolute inset-0 rounded-lg border-2 border-amber-400"
            initial={{ opacity: 0, scale: 1 }}
            animate={{ opacity: [0, 0.9, 0], scale: [1, 1, 1.7] }}
            transition={{ duration: 1.2, delay: 0.55 }}
          />
        )}
        {/* tepadan tushayotgan konvert */}
        {ringKey > 0 && (
          <motion.span
            key={`m${ringKey}`}
            aria-hidden
            className="absolute left-1/2 -ml-3 w-6 h-6 rounded-md bg-amber-400 text-[#1F1300] flex items-center justify-center shadow-lg pointer-events-none"
            initial={{ y: -90, opacity: 0, rotate: -20, scale: 1.3 }}
            animate={{ y: [-90, -10, 0], opacity: [0, 1, 0], rotate: [-20, 6, 0], scale: [1.3, 1, 0.4] }}
            transition={{ duration: 0.75, ease: 'easeIn' }}
          >
            <Mail className="w-3.5 h-3.5" />
          </motion.span>
        )}
        {unread > 0 && (
          <motion.span
            key={`n${unread}`}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 500, damping: 15, delay: 0.6 }}
            className="absolute -top-1.5 -right-1.5 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center"
          >
            {unread}
          </motion.span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97, transition: { duration: 0.12 } }}
            className="absolute right-0 top-[calc(100%+8px)] z-50 w-[min(340px,calc(100vw-2rem))] origin-top-right rounded-2xl bg-ds-surface border border-ds-border shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-ds-border">
              <span className="text-[13px] font-bold text-ds-fg">Kiruvchi xabarlar</span>
              {unread > 0 && (
                <button type="button" onClick={onReadAll} className="inline-flex items-center gap-1 text-[11px] text-ds-link hover:underline cursor-pointer">
                  <CheckCheck className="w-3.5 h-3.5" /> Hammasi o‘qildi
                </button>
              )}
            </div>
            <div className="max-h-[360px] overflow-y-auto p-1.5 space-y-1">
              {items.length === 0 && <div className="px-3 py-6 text-center text-[13px] text-ds-muted">Hozircha xabar yo‘q.</div>}
              {arrived
                .slice()
                .reverse()
                .map((i) => {
                  const isNew = !read.includes(i.type);
                  return (
                    <button
                      key={i.type}
                      type="button"
                      onClick={() => {
                        onOpenItem(i.type);
                        setOpen(false);
                      }}
                      className={`w-full flex items-start gap-2.5 rounded-xl px-2.5 py-2 text-left cursor-pointer transition-colors ${isNew ? 'bg-amber-400/10 hover:bg-amber-400/15' : 'hover:bg-ds-surface-2'}`}
                    >
                      <span className="w-8 h-8 shrink-0 rounded-lg bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
                        <FlaskConical className="w-4 h-4" />
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block text-[13px] font-semibold text-ds-fg leading-tight">{i.title} ekspertizasi xulosasi</span>
                        <span className="block text-[11px] text-ds-muted">IIV EKM · {i.days} kunda tayyorlandi</span>
                      </span>
                      {isNew && <span className="mt-1 w-2 h-2 rounded-full bg-rose-500 shrink-0" aria-label="yangi" />}
                    </button>
                  );
                })}
              {pending.length > 0 && <div className="px-2.5 pt-2 pb-1 text-[10px] font-mono uppercase tracking-wider text-ds-muted">Kutilmoqda</div>}
              {pending.map((i) => (
                <div key={i.type} className="flex items-center gap-2.5 rounded-xl px-2.5 py-2">
                  <span className="w-8 h-8 shrink-0 rounded-lg bg-ds-surface-2 text-ds-muted flex items-center justify-center">
                    <Hourglass className="w-4 h-4" />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-[13px] text-ds-fg leading-tight">{i.title}</span>
                    <span className="mt-1 block h-1 rounded-full bg-ds-surface-2 overflow-hidden">
                      <span className="block h-full bg-ds-accent transition-[width] duration-1000" style={{ width: `${Math.round(i.progress * 100)}%` }} />
                    </span>
                  </span>
                  <span className="text-right shrink-0">
                    <span className="block text-[11px] font-semibold text-ds-fg">{i.daysLeft} kun</span>
                    <span className="block text-[10px] font-mono text-ds-muted">{mmss(i.msLeft)}</span>
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
