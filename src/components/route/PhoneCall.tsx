// O'yin ichidagi telefon qo'ng'irog'i (4-bosqich: bo'lim boshlig'i, kasalxona va h.k.).
// Bosqichlar: jiringlash → "Javob berish" → suhbat satrlari ketma-ket → talabaning javob variantlari yoki "Tushunarli".
// Javob tanlangach — qo'ng'iroq qiluvchining munosabati (reply) va "Yakunlash".
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Phone, PhoneOff, type LucideIcon } from 'lucide-react';
import { playBlip, playPickup, startPhoneRing } from './sfx';
import { speak, stopSpeaking, useSpokenProgress, type VoiceRole } from '../voice/voice';
import { SpokenText } from '../voice/VoiceUi';

export interface CallOption<T extends string> {
  id: T;
  text: string;
  /** Qo'ng'iroq qiluvchining javobi */
  reply: string;
}

interface Props<T extends string> {
  open: boolean;
  caller: string;
  role: string;
  icon: LucideIcon;
  /** Aksent rangi: qizg'ish (bosim) yoki ko'k (axborot) */
  tone?: 'warn' | 'info';
  lines: string[];
  options?: CallOption<T>[];
  /** Variantsiz qo'ng'iroq uchun yakunlovchi tugma matni */
  okText?: string;
  /** O'zbekcha ovoz bilan o'qish (qo'ng'iroq qiluvchining roli) */
  voice?: VoiceRole;
  onDone: (choice: T | null) => void;
}

export function PhoneCall<T extends string>({ open, caller, role, icon: Icon, tone = 'info', lines, options, okText = 'Tushunarli', voice, onDone }: Props<T>) {
  const [phase, setPhase] = useState<'ring' | 'talk' | 'reply'>('ring');
  const [shown, setShown] = useState(0);
  const [choice, setChoice] = useState<CallOption<T> | null>(null);
  const stopRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!open) return;
    setPhase('ring');
    setShown(0);
    setChoice(null);
    stopRef.current = startPhoneRing();
    return () => stopRef.current?.();
  }, [open]);

  // Satrlar birin-ketin: ovoz bo'lsa — satr ovoz bilan birga ochiladi, keyingisi ovoz tugagach
  useEffect(() => {
    if (phase !== 'talk') return;
    let cancelled = false;
    let t = 0;
    const next = (ms: number) => {
      if (shown >= lines.length) return;
      t = window.setTimeout(() => {
        setShown((n) => n + 1);
        playBlip();
      }, ms);
    };
    if (shown === 0) next(350);
    else if (!voice) next(1100);
    else {
      const started = Date.now();
      void speak(lines[shown - 1], voice).then((played) => {
        if (!cancelled) next(played ? 300 : Math.max(0, 1100 - (Date.now() - started)));
      });
    }
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, shown, lines.length]);
  useEffect(() => {
    if (voice && choice) void speak(choice.reply, voice, { interrupt: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [choice]);
  useEffect(() => {
    if (!open) stopSpeaking();
  }, [open]);

  const answer = () => {
    stopRef.current?.();
    playPickup();
    setPhase('talk');
  };
  const pick = (o: CallOption<T>) => {
    setChoice(o);
    setPhase('reply');
    playBlip();
  };
  const finish = () => onDone(choice ? choice.id : null);
  // Oxirgi satr hali aytilayotgan bo'lsa — javob variantlari va «gapirmoqda» belgisi kutadi
  const lastProg = useSpokenProgress(shown > 0 ? lines[shown - 1] : '');
  const talkDone = shown >= lines.length && lastProg === null;
  const accent = tone === 'warn' ? 'from-rose-500 to-amber-500' : 'from-ds-primary to-ds-accent';

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[79] flex items-center justify-center p-4 bg-[#05080F]/75 backdrop-blur-sm overscroll-contain"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.2 } }}
          role="dialog"
          aria-modal="true"
          aria-label={`Qo‘ng‘iroq: ${caller}`}
          data-theme="dark"
        >
          <motion.div
            className="w-full max-w-md rounded-[28px] bg-[#0E1626] border border-white/10 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.8)] overflow-hidden text-white"
            initial={{ y: 30, scale: 0.96 }}
            animate={{ y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
          >
            <div className="px-5 pt-5 pb-4 flex items-center gap-3 border-b border-white/10">
              <span className="relative w-12 h-12 shrink-0">
                {phase === 'ring' &&
                  [0, 1].map((k) => (
                    <motion.span
                      key={k}
                      className={`absolute inset-0 rounded-full bg-gradient-to-br ${accent}`}
                      initial={{ scale: 1, opacity: 0.5 }}
                      animate={{ scale: 1.9, opacity: 0 }}
                      transition={{ duration: 1.6, repeat: Infinity, delay: k * 0.8 }}
                    />
                  ))}
                <span className={`relative w-12 h-12 rounded-full bg-gradient-to-br ${accent} flex items-center justify-center`}>
                  <Icon className="w-5 h-5" />
                </span>
              </span>
              <div className="min-w-0">
                <div className="font-bold leading-tight truncate">{caller}</div>
                <div className="text-[12px] text-white/60 truncate">{role}</div>
              </div>
              <span className="ml-auto text-[11px] font-mono text-white/50">{phase === 'ring' ? 'qo‘ng‘iroq…' : 'suhbat'}</span>
            </div>

            {phase === 'ring' ? (
              <div className="p-5 flex justify-center">
                <motion.button
                  type="button"
                  onClick={answer}
                  autoFocus
                  animate={{ rotate: [0, -8, 8, -8, 0] }}
                  transition={{ duration: 0.6, repeat: Infinity, repeatDelay: 0.8 }}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-[#032016] font-bold text-sm cursor-pointer"
                >
                  <Phone className="w-4 h-4" /> Javob berish
                </motion.button>
              </div>
            ) : (
              <div className="p-4 space-y-2 max-h-[60vh] overflow-y-auto" aria-live="polite">
                {lines.slice(0, shown).map((l, i) => (
                  <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="max-w-[90%] rounded-2xl rounded-tl-md bg-white/[0.07] px-3.5 py-2.5 text-[13.5px] leading-snug">
                    <SpokenText text={l} />
                  </motion.div>
                ))}
                {shown < lines.length && lastProg === null && (
                  <div className="inline-flex gap-1 px-3 py-2.5 rounded-2xl bg-white/[0.05]" aria-label="gapirmoqda">
                    {[0, 1, 2].map((k) => (
                      <motion.span key={k} className="w-1.5 h-1.5 rounded-full bg-white/50" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 0.9, repeat: Infinity, delay: k * 0.15 }} />
                    ))}
                  </div>
                )}
                {choice && (
                  <>
                    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="ml-auto max-w-[90%] rounded-2xl rounded-tr-md bg-ds-primary px-3.5 py-2.5 text-[13.5px] leading-snug">
                      {choice.text}
                    </motion.div>
                    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="max-w-[90%] rounded-2xl rounded-tl-md bg-white/[0.07] px-3.5 py-2.5 text-[13.5px] leading-snug">
                      <SpokenText text={choice.reply} />
                    </motion.div>
                  </>
                )}
                {talkDone && phase === 'talk' && options && (
                  <div className="pt-2 space-y-1.5">
                    <div className="text-[11px] uppercase tracking-wider text-white/45 font-bold px-1">Javobingiz</div>
                    {options.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => pick(o)}
                        className="w-full text-left rounded-2xl border border-white/12 bg-white/[0.03] hover:border-ds-accent hover:bg-ds-accent/10 px-3.5 py-2.5 text-[13.5px] cursor-pointer transition-colors"
                      >
                        {o.text}
                      </button>
                    ))}
                  </div>
                )}
                {talkDone && (phase === 'reply' || !options) && (
                  <div className="pt-2 flex justify-end">
                    <button type="button" onClick={finish} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-sm font-semibold cursor-pointer">
                      <PhoneOff className="w-4 h-4" /> {options ? 'Go‘shakni qo‘yish' : okText}
                    </button>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
