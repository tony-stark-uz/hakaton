// 1-bosqich boshida: 102 ga kiruvchi favqulodda qo'ng'iroq.
// Ssenariy: Toshkent xaritasi → tayanch stansiyalar bo'yicha joylashuvni aniqlash → Yunusobod tumaniga yaqinlashish →
// manzil belgisi tushadi → «Qabul qilish» tugmasi chiqadi. Xarita sxematik (tashkentMap.ts).
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CheckCircle2, Loader2, MapPin, Phone, Radio, SkipForward } from 'lucide-react';
import { playBlip, playPickup, startIncomingCall } from './sfx';
import { TASHKENT_MAP } from './tashkentMap';

const FULL_VIEW = '0 0 1000 760';
const ZOOM_VIEW = '425 80 320 243';
const [TX, TY] = TASHKENT_MAP.target;
// Uchta tayanch stansiya: doiralar kesishgan nuqta — qo'ng'iroq qilingan joy
const TOWERS: Array<[number, number]> = [
  [455, 95],
  [705, 120],
  [615, 300],
];

/** Har bir qadam qachon boshlanadi (ms); birinchisi «1-bosqich» ekrani yopilgandan keyin */
const STEP_AT = [1400, 2200, 3100, 4400, 5900, 6800];
const LAST = STEP_AT.length - 1;

export const IncomingCall: React.FC<{
  show: boolean;
  time: string;
  district: string;
  onAccept: () => void;
}> = ({ show, time, district, onAccept }) => {
  const reduce = useReducedMotion();
  const [step, setStep] = useState(-1);

  // Ssenariy taymerlari + sirena va jiringlash
  useEffect(() => {
    if (!show) return;
    if (reduce) {
      setStep(LAST);
    } else {
      setStep(-1);
    }
    const timers = reduce ? [] : STEP_AT.map((ms, i) => window.setTimeout(() => setStep((s) => Math.max(s, i)), ms));
    let stop: (() => void) | null = null;
    const ring = window.setTimeout(() => {
      stop = startIncomingCall();
    }, 1300);
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      window.clearTimeout(ring);
      stop?.();
    };
  }, [show, reduce]);

  useEffect(() => {
    if (step >= 1 && step <= 4) playBlip();
  }, [step]);

  const accept = () => {
    playPickup();
    onAccept();
  };

  const zoomed = step >= 3;
  const lines: Array<{ label: string; done: string }> = [
    { label: 'Kiruvchi qo‘ng‘iroq · 102', done: `Qabul qilindi · ${time}` },
    { label: 'Abonent aniqlanmoqda…', done: 'Noma’lum raqam · fuqaro' },
    { label: 'Tayanch stansiyalar bo‘yicha joylashuv…', done: 'Joylashuv aniqlandi (3 ta stansiya)' },
    { label: 'Tuman aniqlanmoqda…', done: district },
    { label: 'Manzil aniqlanmoqda…', done: 'Bodomzor ko‘chasi, 14-uy (xususiy uy)' },
  ];

  return createPortal(
    <AnimatePresence>
      {show && (
        <motion.div
          key="incoming-102"
          className="fixed inset-0 z-[78] overflow-hidden bg-[#050B16] text-white"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.03, transition: { duration: 0.4 } }}
          role="alertdialog"
          aria-modal="true"
          aria-label="102 ga kiruvchi qo‘ng‘iroq"
        >
          {/* ===== Xarita ===== */}
          <div className="absolute inset-0 lg:right-[420px]">
            <motion.svg
              className="w-full h-full"
              preserveAspectRatio="xMidYMid slice"
              initial={{ viewBox: FULL_VIEW }}
              animate={{ viewBox: zoomed ? ZOOM_VIEW : FULL_VIEW }}
              transition={{ duration: reduce ? 0 : 2.2, ease: [0.65, 0, 0.35, 1] }}
              aria-hidden="true"
            >
              <defs>
                <radialGradient id="ic-vignette" cx="50%" cy="50%" r="70%">
                  <stop offset="60%" stopColor="#050B16" stopOpacity="0" />
                  <stop offset="100%" stopColor="#050B16" stopOpacity="0.85" />
                </radialGradient>
                <linearGradient id="ic-sweep" x1="0" x2="1">
                  <stop offset="0%" stopColor="#22d3ee" stopOpacity="0" />
                  <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.22" />
                </linearGradient>
              </defs>

              <rect x="-500" y="-500" width="2000" height="1760" fill="#050B16" />
              {/* koordinata to'ri */}
              <g stroke="#0d1d33" strokeWidth="1">
                {Array.from({ length: 21 }, (_, i) => (
                  <line key={`v${i}`} x1={i * 50} y1={0} x2={i * 50} y2={760} />
                ))}
                {Array.from({ length: 16 }, (_, i) => (
                  <line key={`h${i}`} x1={0} y1={i * 50} x2={1000} y2={i * 50} />
                ))}
              </g>

              {TASHKENT_MAP.districts.map((d, i) => {
                const target = d.name === 'Yunusobod';
                return (
                  <motion.path
                    key={d.name}
                    d={d.d}
                    initial={{ opacity: 0 }}
                    animate={{
                      opacity: 1,
                      fill: target && step >= 3 ? 'rgba(239,68,68,0.10)' : '#0B1A31',
                      stroke: target && step >= 3 ? '#f87171' : '#1E3A5F',
                    }}
                    strokeWidth={target && step >= 3 ? 1.6 : 1.4}
                    transition={{ opacity: { delay: reduce ? 0 : 0.05 * i, duration: 0.5 }, default: { duration: 0.8 } }}
                  />
                );
              })}
              <path d={TASHKENT_MAP.minor} stroke="#16304F" strokeWidth={0.7} fill="none" />
              {TASHKENT_MAP.rivers.map((r, i) => (
                <path key={i} d={r} stroke="#0E7490" strokeOpacity={0.55} strokeWidth={4} fill="none" strokeLinecap="round" />
              ))}
              <path d={TASHKENT_MAP.major} stroke="#3B82F6" strokeOpacity={0.5} strokeWidth={2} fill="none" />
              <path d={TASHKENT_MAP.outline} fill="none" stroke="#38BDF8" strokeOpacity={0.35} strokeWidth={2} />

              {/* tuman nomlari (yaqinlashganda yashiriladi) */}
              <motion.g animate={{ opacity: zoomed ? 0 : 1 }} transition={{ duration: 0.6 }}>
                {TASHKENT_MAP.districts.map((d) => (
                  <text key={d.name} x={d.x} y={d.y} textAnchor="middle" fontSize={14} fill="#7C8DA6" fontFamily="Inter, sans-serif">
                    {d.name}
                  </text>
                ))}
              </motion.g>

              {/* radar nuri */}
              {!reduce && step < 3 && (
                <motion.g
                  style={{ transformOrigin: '520px 410px', transformBox: 'view-box' }}
                  animate={{ rotate: 360 }}
                  transition={{ duration: 3.2, repeat: Infinity, ease: 'linear' }}
                >
                  <path d="M520 410 L1040 410 A520 520 0 0 0 970 150 Z" fill="url(#ic-sweep)" />
                </motion.g>
              )}

              {/* tayanch stansiyalar va triangulyatsiya doiralari */}
              {step >= 2 &&
                TOWERS.map(([x, y], i) => {
                  const r = Math.hypot(TX - x, TY - y);
                  return (
                    <g key={i}>
                      <motion.circle
                        cx={x}
                        cy={y}
                        fill="none"
                        stroke="#22D3EE"
                        strokeWidth={1.4}
                        strokeDasharray="5 5"
                        initial={{ r: 0, opacity: 0 }}
                        animate={{ r, opacity: step >= 4 ? 0.15 : 0.8 }}
                        transition={{ duration: reduce ? 0 : 1.1, delay: reduce ? 0 : i * 0.15, ease: 'easeOut' }}
                      />
                      <motion.g initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }} style={{ transformOrigin: `${x}px ${y}px` }}>
                        <circle cx={x} cy={y} r={5} fill="#22D3EE" />
                        <path d={`M${x - 6} ${y + 14} L${x} ${y - 2} L${x + 6} ${y + 14}`} stroke="#22D3EE" strokeWidth={1.6} fill="none" />
                      </motion.g>
                    </g>
                  );
                })}

              {/* Bodomzor ko'chasi va manzil belgisi */}
              {step >= 4 && (
                <>
                  <motion.path
                    d={TASHKENT_MAP.street}
                    stroke="#FBBF24"
                    strokeWidth={2.4}
                    fill="none"
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: reduce ? 0 : 0.8 }}
                  />
                  <motion.text
                    x={TX}
                    y={TY + 24}
                    textAnchor="middle"
                    fontSize={8}
                    fontWeight={600}
                    fill="#FDE68A"
                    fontFamily="Inter, sans-serif"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: reduce ? 0 : 0.5 }}
                  >
                    Bodomzor ko‘chasi
                  </motion.text>
                  {[0, 1].map((k) => (
                    <motion.circle
                      key={k}
                      cx={TX}
                      cy={TY}
                      fill="none"
                      stroke="#EF4444"
                      strokeWidth={1}
                      initial={{ r: 2, opacity: 0.9 }}
                      animate={reduce ? { r: 10, opacity: 0.5 } : { r: [2, 16], opacity: [0.9, 0] }}
                      transition={{ duration: 1.8, repeat: Infinity, delay: k * 0.9, ease: 'easeOut' }}
                    />
                  ))}
                  <motion.g
                    initial={{ y: -40, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 14 }}
                  >
                    <path
                      d={`M${TX} ${TY} c-3 -5 -7 -8 -7 -13 a7 7 0 0 1 14 0 c0 5 -4 8 -7 13z`}
                      fill="#EF4444"
                      stroke="#fff"
                      strokeWidth={0.9}
                    />
                    <circle cx={TX} cy={TY - 13} r={2.6} fill="#fff" />
                  </motion.g>
                </>
              )}

              <rect x="-500" y="-500" width="2000" height="1760" fill="url(#ic-vignette)" pointerEvents="none" />
            </motion.svg>

            {/* xarita ustidagi yozuvlar */}
            <div className="absolute top-5 left-5 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/40 border border-white/15 text-xs font-mono tracking-widest backdrop-blur">
              <Radio className="w-3.5 h-3.5 text-red-400" /> IIB NAVBATCHI QISMI · 102
            </div>
            <div className="absolute bottom-4 left-5 text-[11px] font-mono text-slate-500">
              Toshkent sh. · sxematik xarita · {zoomed ? 'Yunusobod tumani' : '12 tuman'}
            </div>
          </div>

          {/* Sirena chiziqlari */}
          <div className="absolute top-0 inset-x-0 flex h-1.5 z-10">
            <motion.span className="flex-1 bg-red-500" animate={{ opacity: [1, 0.15, 1] }} transition={{ duration: 0.45, repeat: Infinity }} />
            <motion.span className="flex-1 bg-blue-500" animate={{ opacity: [0.15, 1, 0.15] }} transition={{ duration: 0.45, repeat: Infinity }} />
          </div>

          {/* ===== Qo'ng'iroq paneli ===== */}
          <motion.aside
            className="absolute inset-x-3 bottom-3 lg:inset-x-auto lg:right-0 lg:top-0 lg:bottom-0 lg:w-[420px] rounded-3xl lg:rounded-none bg-[#0A1426]/90 lg:bg-[#0A1426] border border-white/10 lg:border-y-0 lg:border-r-0 backdrop-blur-xl p-5 sm:p-7 flex flex-col justify-center"
            initial={{ x: 40, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: reduce ? 0 : 0.2, duration: 0.5 }}
          >
            <div className="flex items-center gap-3">
              <span className="relative flex w-3 h-3">
                <span className="absolute inset-0 rounded-full bg-red-500 animate-ping" />
                <span className="relative w-3 h-3 rounded-full bg-red-500" />
              </span>
              <span className="text-xs font-mono tracking-widest text-red-300">JIRINGLAMOQDA · {time}</span>
            </div>
            <h2 className="mt-3 text-3xl sm:text-4xl font-black tracking-tight">Favqulodda qo‘ng‘iroq</h2>

            <ol className="mt-6 space-y-3 hidden sm:block lg:block" aria-live="polite">
              {lines.map((l, i) => {
                const state = step > i ? 'done' : step === i ? 'active' : 'wait';
                return (
                  <li key={i} className={`flex items-start gap-3 text-sm transition-opacity duration-300 ${state === 'wait' ? 'opacity-30' : 'opacity-100'}`}>
                    {state === 'done' ? (
                      <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-400" />
                    ) : state === 'active' ? (
                      <Loader2 className="w-5 h-5 shrink-0 text-cyan-300 animate-spin" />
                    ) : (
                      <span className="w-5 h-5 shrink-0 rounded-full border border-white/25" />
                    )}
                    <span>
                      <span className="block text-slate-400 text-xs">{l.label.replace('…', '')}</span>
                      <span className={`block font-semibold ${i === 4 && state === 'done' ? 'text-amber-200' : 'text-white'}`}>
                        {state === 'done' ? l.done : state === 'active' ? '…' : '—'}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ol>
            <p className="sm:hidden mt-2 inline-flex items-center gap-1.5 text-sm text-slate-300">
              <MapPin className="w-4 h-4 text-cyan-300" /> {step >= 3 ? district : 'Joylashuv aniqlanmoqda…'}
            </p>

            <div className="mt-7 min-h-[64px]">
              <AnimatePresence mode="wait">
                {step >= LAST ? (
                  <motion.button
                    key="accept"
                    type="button"
                    onClick={accept}
                    className="w-full flex items-center justify-center gap-3 px-8 py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-white text-lg font-bold shadow-[0_0_50px_rgba(16,185,129,0.55)] cursor-pointer"
                    initial={{ opacity: 0, y: 16, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: reduce ? 1 : [1, 1.04, 1] }}
                    transition={{ opacity: { duration: 0.35 }, y: { duration: 0.35 }, scale: { duration: 1.2, repeat: Infinity, delay: 0.4 } }}
                    whileTap={{ scale: 0.96 }}
                    autoFocus
                  >
                    <motion.span
                      animate={reduce ? undefined : { rotate: [0, -20, 20, -12, 12, 0] }}
                      transition={{ duration: 0.7, repeat: Infinity, repeatDelay: 0.6 }}
                    >
                      <Phone className="w-6 h-6" />
                    </motion.span>
                    Qabul qilish
                  </motion.button>
                ) : (
                  <motion.button
                    key="skip"
                    type="button"
                    onClick={() => setStep(LAST)}
                    className="w-full inline-flex items-center justify-center gap-2 py-4 rounded-2xl border border-white/15 text-slate-300 hover:bg-white/5 text-sm cursor-pointer"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    <SkipForward className="w-4 h-4" /> Aniqlashni o‘tkazib yuborish
                  </motion.button>
                )}
              </AnimatePresence>
            </div>
            <p className="text-xs text-slate-400 mt-4">Siz — navbatchi tergovchisiz. Qo‘ng‘iroqni qabul qiling va diqqat bilan tinglang.</p>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
