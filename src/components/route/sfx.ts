// Marshrut uchun qisqa sintez tovushlari (Web Audio, fayllarsiz). Ovozni o'chirish tanlovi eslab qolinadi.
const KEY = 'epoligon-sfx-muted';
let ctx: AudioContext | null = null;

export function isMuted(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function setMuted(m: boolean) {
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
