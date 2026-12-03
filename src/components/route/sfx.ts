// Marshrut uchun qisqa sintez tovushlari (Web Audio, fayllarsiz). Ovozni o'chirish tanlovi eslab qolinadi.
const KEY = 'epoligon-sfx-muted';
let ctx: AudioContext | null = null;

// Har tovushda localStorage o'qilmasin — qiymat bir marta o'qilib, xotirada saqlanadi
// (vercel-react-best-practices: js-cache-storage)
let mutedCache: boolean | null = null;

export function isMuted(): boolean {
  if (mutedCache !== null) return mutedCache;
  try {
    mutedCache = localStorage.getItem(KEY) === '1';
  } catch {
    mutedCache = false;
  }
  return mutedCache;
}

export function setMuted(m: boolean) {
  mutedCache = m;
  try {
    localStorage.setItem(KEY, m ? '1' : '0');
  } catch {
    /* e'tiborsiz */
  }
}

function audio(): AudioContext | null {
  if (isMuted()) return null;
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = ctx ?? new AC();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, start: number, dur: number, type: OscillatorType, gain: number, endFreq?: number) {
  const a = audio();
  if (!a) return;
  const t0 = a.currentTime + start;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

/** Protsessual xato: ikki pastlovchi "buzz" */
export function playError() {
  tone(220, 0, 0.14, 'square', 0.05, 180);
  tone(165, 0.13, 0.2, 'square', 0.05, 120);
}

/** Dalil topildi / to'g'ri harakat: yumshoq ikki notali chime */
export function playSuccess() {
  tone(880, 0, 0.16, 'sine', 0.06);
  tone(1320, 0.08, 0.22, 'sine', 0.05);
}

/** Bosqichlar orasidagi o'tish: ko'tariluvchi "whoosh" */
export function playWhoosh() {
  tone(180, 0, 0.5, 'sawtooth', 0.025, 900);
  tone(360, 0.05, 0.45, 'triangle', 0.03, 1400);
}

/** Sirena: ko'tarilib-tushuvchi "wail" (sekundlar) */
function siren(start: number, dur: number) {
  const a = audio();
  if (!a) return;
  const t0 = a.currentTime + start;
  const osc = a.createOscillator();
  const lfo = a.createOscillator();
  const lfoGain = a.createGain();
  const g = a.createGain();
  osc.type = 'triangle';
  osc.frequency.value = 880;
  lfo.type = 'sine';
  lfo.frequency.value = 1.6;
  lfoGain.gain.value = 280;
  lfo.connect(lfoGain).connect(osc.frequency);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(0.045, t0 + 0.25);
  g.gain.setValueAtTime(0.045, t0 + dur - 0.4);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t0);
  lfo.start(t0);
  osc.stop(t0 + dur + 0.05);
  lfo.stop(t0 + dur + 0.05);
}

/** Telefon jiringlashi: ikki tonli qisqa "trr-trr" */
function ring(start: number) {
  for (let k = 0; k < 2; k++) {
    const s = start + k * 0.45;
    tone(440, s, 0.38, 'sine', 0.05);
    tone(480, s, 0.38, 'sine', 0.05);
  }
}

/** 102 kiruvchi qo'ng'irog'i: avval sirena, so'ng to'xtatilguncha jiringlash. Qaytaradi: stop() */
export function startIncomingCall(): () => void {
  siren(0, 2.6);
  let n = 0;
  const id = window.setInterval(() => {
    ring(0);
    n += 1;
    if (n > 20) window.clearInterval(id);
  }, 2000);
  const first = window.setTimeout(() => ring(0), 2700);
  return () => {
    window.clearInterval(id);
    window.clearTimeout(first);
  };
}

/** Go'shakni ko'tarish */
export function playPickup() {
  tone(1200, 0, 0.06, 'square', 0.03);
  tone(700, 0.07, 0.08, 'sine', 0.04);
}

/** Yangi xabar (chat) */
export function playBlip() {
  tone(1046, 0, 0.07, 'sine', 0.025);
}

/** Fotoapparat zatvori (umumiy surat) */
export function playShutter() {
  tone(2400, 0, 0.025, 'square', 0.03);
  tone(1200, 0.05, 0.04, 'square', 0.025);
}
