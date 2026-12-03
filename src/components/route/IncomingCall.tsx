// 1-bosqich boshida: 102 navbatchi qismiga kiruvchi favqulodda qo'ng'iroq (sirena + jiringlash).
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { MapPin, Phone, Radio, Siren } from 'lucide-react';
import { playPickup, startIncomingCall } from './sfx';

export const IncomingCall: React.FC<{
  show: boolean;
  time: string;
  district: string;
  onAccept: () => void;
}> = ({ show, time, district, onAccept }) => {
  const [ringing, setRinging] = useState(false);

  // Bosqichga o'tish ekrani tugashini kutib, keyin sirena va jiringlash
  useEffect(() => {
    if (!show) return;
    let stop: (() => void) | null = null;
    const t = window.setTimeout(() => {
      setRinging(true);
      stop = startIncomingCall();
    }, 1300);
    return () => {
      window.clearTimeout(t);
      stop?.();
      setRinging(false);
    };
  }, [show]);

  const accept = () => {
    playPickup();
    onAccept();
  };

  return createPortal(
    <AnimatePresence>
      {show && (
        <motion.div
          key="incoming-102"
          className="fixed inset-0 z-[78] flex items-center justify-center overflow-hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.04, transition: { duration: 0.4 } }}
          role="alertdialog"
          aria-modal="true"
          aria-label="102 ga kiruvchi qo‘ng‘iroq"
        >
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#111C33_0%,#070B14_70%)]" />

          {/* Sirena chiroqlari */}
          <motion.div
            className="absolute -top-40 -left-40 w-[560px] h-[560px] rounded-full bg-red-600 blur-[120px]"
            animate={{ opacity: [0.55, 0.05, 0.55] }}
            transition={{ duration: 0.9, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.div
            className="absolute -top-40 -right-40 w-[560px] h-[560px] rounded-full bg-blue-600 blur-[120px]"
            animate={{ opacity: [0.05, 0.55, 0.05] }}
            transition={{ duration: 0.9, repeat: Infinity, ease: 'easeInOut' }}
          />
          <div className="absolute top-0 inset-x-0 flex h-1.5">
            <motion.span className="flex-1 bg-red-500" animate={{ opacity: [1, 0.15, 1] }} transition={{ duration: 0.45, repeat: Infinity }} />
            <motion.span className="flex-1 bg-blue-500" animate={{ opacity: [0.15, 1, 0.15] }} transition={{ duration: 0.45, repeat: Infinity }} />
          </div>

          <div className="relative text-center text-white px-6 w-full max-w-md">
            <motion.div
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-mono tracking-widest"
              initial={{ y: -12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
            >
              <Radio className="w-3.5 h-3.5 text-red-400" /> IIB NAVBATCHI QISMI · 102
            </motion.div>

            {/* Jiringlayotgan telefon */}
            <div className="relative mx-auto my-10 w-40 h-40 flex items-center justify-center">
              {[0, 1, 2].map((k) => (
                <motion.span
                  key={k}
                  className="absolute inset-0 rounded-full border-2 border-red-400/70"
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={ringing ? { scale: [0.6, 1.9], opacity: [0.8, 0] } : { scale: 0.6, opacity: 0 }}
                  transition={{ duration: 2, repeat: Infinity, delay: k * 0.65, ease: 'easeOut' }}
                />
              ))}
              <motion.span
                className="relative w-24 h-24 rounded-full bg-gradient-to-br from-red-500 to-rose-700 flex items-center justify-center shadow-[0_0_60px_rgba(239,68,68,0.7)]"
                initial={{ scale: 0 }}
                animate={ringing ? { scale: 1, rotate: [0, -14, 14, -10, 10, 0, 0, 0, 0] } : { scale: 1 }}
                transition={ringing ? { rotate: { duration: 1, repeat: Infinity }, scale: { type: 'spring' } } : { type: 'spring', stiffness: 200, damping: 12 }}
              >
                <Siren className="w-11 h-11 text-white" />
              </motion.span>
            </div>

            <motion.h2
              className="text-3xl sm:text-4xl font-black tracking-tight"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35 }}
            >
              Favqulodda qo‘ng‘iroq
            </motion.h2>
            <motion.p className="text-slate-300 mt-2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
              Qo‘ng‘iroq qiluvchi: noma’lum raqam · fuqaro
            </motion.p>
            <motion.div
              className="mt-3 inline-flex items-center gap-4 text-sm text-slate-300"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
            >
              <span className="font-mono text-white">{time}</span>
              <span className="inline-flex items-center gap-1.5"><MapPin className="w-4 h-4 text-cyan-300" /> {district}</span>
            </motion.div>

            <motion.button
              type="button"
              onClick={accept}
              className="mt-10 mx-auto flex items-center justify-center gap-3 px-8 py-4 rounded-full bg-emerald-500 hover:bg-emerald-400 text-white text-lg font-bold shadow-[0_0_50px_rgba(16,185,129,0.6)] cursor-pointer"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0, scale: ringing ? [1, 1.06, 1] : 1 }}
              transition={{ delay: 0.7, scale: { duration: 1, repeat: Infinity } }}
              whileTap={{ scale: 0.95 }}
              autoFocus
            >
              <motion.span animate={ringing ? { rotate: [0, -20, 20, -12, 12, 0] } : undefined} transition={{ duration: 0.7, repeat: Infinity, repeatDelay: 0.6 }}>
                <Phone className="w-6 h-6" />
              </motion.span>
              Qabul qilish
            </motion.button>
            <p className="text-xs text-slate-400 mt-4">Siz — navbatchi tergovchisiz. Qo‘ng‘iroqni qabul qiling va diqqat bilan tinglang.</p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
