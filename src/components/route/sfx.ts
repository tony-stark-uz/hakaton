// Marshrut uchun qisqa sintez tovushlari (Web Audio, fayllarsiz). Ovozni o'chirish tanlovi eslab qolinadi.
// Uslub: yumshoq va quloqqa yoqimli — faqat sinus/uchburchak to'lqinlar, silliq hujum (attack),
// umumiy past chastotali filtr va kompressor orqali (keskin yuqori chastotalar kesiladi), past ovoz.
const KEY = 'epoligon-sfx-muted';
let ctx: AudioContext | null = null;
let bus: AudioNode | null = null;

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
    if (!ctx) {
      ctx = new AC();
      // Umumiy shina: yumshatuvchi filtr → kompressor → umumiy ovoz
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 3800;
      lp.Q.value = 0.5;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -24;
      comp.ratio.value = 3;
      const master = ctx.createGain();
      master.gain.value = 0.9;
      lp.connect(comp).connect(master).connect(ctx.destination);
      bus = lp;
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

type Wave = 'sine' | 'triangle';

/** Yumshoq nota: silliq kirish va eksponensial so'nish */
function tone(freq: number, start: number, dur: number, type: Wave, gain: number, endFreq?: number, attack = 0.012) {
  const a = audio();
  if (!a || !bus) return;
  const t0 = a.currentTime + start;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(bus);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

/** Qo'ng'iroqsimon nota (asosiy ton + jim oktava) — marimba/ksilofon kabi */
function bell(freq: number, start: number, dur: number, gain: number) {
  tone(freq, start, dur, 'sine', gain, undefined, 0.006);
  tone(freq * 2, start, dur * 0.45, 'sine', gain * 0.18, undefined, 0.004);
}

/** Filtrlangan shovqin (havo, shitirlash) */
function air(start: number, dur: number, gain: number, f0: number, f1: number) {
  const a = audio();
  if (!a || !bus) return;
  const t0 = a.currentTime + start;
  const len = Math.max(1, Math.floor(a.sampleRate * dur));
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = a.createBufferSource();
  src.buffer = buf;
  const bp = a.createBiquadFilter();
  bp.type = 'bandpass';
  bp.Q.value = 0.9;
  bp.frequency.setValueAtTime(f0, t0);
  bp.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + dur * 0.45);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(bp).connect(g).connect(bus);
  src.start(t0);
  src.stop(t0 + dur + 0.05);
}

/** Protsessual xato: past, yumshoq ikki notali "tum-tum" (chiyillamaydi) */
export function playError() {
  tone(392, 0, 0.22, 'triangle', 0.05, 370);
  tone(294, 0.14, 0.32, 'triangle', 0.05, 280);
}

/** Dalil topildi / to'g'ri harakat: iliq ikki notali qo'ng'iroqcha */
export function playSuccess() {
  bell(784, 0, 0.45, 0.045);
  bell(1175, 0.09, 0.6, 0.035);
}

/** Bosqichlar orasidagi o'tish: yengil havo to'lqini + yumshoq akkord */
export function playWhoosh() {
  air(0, 0.7, 0.05, 280, 1100);
  tone(523, 0.18, 1.1, 'sine', 0.025, undefined, 0.25);
  tone(659, 0.24, 1.1, 'sine', 0.02, undefined, 0.25);
  tone(784, 0.3, 1.2, 'sine', 0.018, undefined, 0.25);
}

/** Uzoqdan eshitiladigan yumshoq sirena: past ovoz, sekin to'lqin, sinus */
function siren(start: number, dur: number) {
  const a = audio();
  if (!a || !bus) return;
  const t0 = a.currentTime + start;
  const osc = a.createOscillator();
  const lfo = a.createOscillator();
  const lfoGain = a.createGain();
  const lp = a.createBiquadFilter();
  const g = a.createGain();
  osc.type = 'sine';
  osc.frequency.value = 620;
  lfo.type = 'sine';
  lfo.frequency.value = 0.7;
  lfoGain.gain.value = 110;
  lfo.connect(lfoGain).connect(osc.frequency);
  lp.type = 'lowpass';
  lp.frequency.value = 1400;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(0.022, t0 + 0.6);
  g.gain.setValueAtTime(0.022, t0 + dur - 0.8);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(lp).connect(g).connect(bus);
  osc.start(t0);
  lfo.start(t0);
  osc.stop(t0 + dur + 0.05);
  lfo.stop(t0 + dur + 0.05);
}

/** Telefon: yumshoq marimba arpedjiosi (keskin "trr-trr" o'rniga) */
function ring(start: number) {
  const notes = [659, 784, 988, 784];
  notes.forEach((f, i) => bell(f, start + i * 0.13, 0.5, 0.04));
}

/** 102 kiruvchi qo'ng'irog'i: qisqa yumshoq sirena, so'ng to'xtatilguncha jiringlash. Qaytaradi: stop() */
export function startIncomingCall(): () => void {
  siren(0, 2.4);
  let n = 0;
  const id = window.setInterval(() => {
    ring(0);
    n += 1;
    if (n > 20) window.clearInterval(id);
  }, 2200);
  const first = window.setTimeout(() => ring(0), 2400);
  return () => {
    window.clearInterval(id);
    window.clearTimeout(first);
  };
}

/** Oddiy telefon qo'ng'irog'i (sirenasiz) — to'xtatilguncha jiringlaydi. Qaytaradi: stop() */
export function startPhoneRing(): () => void {
  ring(0);
  let n = 0;
  const id = window.setInterval(() => {
    ring(0);
    n += 1;
    if (n > 20) window.clearInterval(id);
  }, 1800);
  return () => window.clearInterval(id);
}

/** Go'shakni ko'tarish: yumshoq ko'tariluvchi ikki nota */
export function playPickup() {
  bell(523, 0, 0.25, 0.04);
  bell(784, 0.08, 0.35, 0.035);
}

/** Yangi xabar (chat): pufakcha */
export function playBlip() {
  tone(740, 0, 0.12, 'sine', 0.022, 980, 0.008);
}

/** Fotoapparat zatvori: yumshoq "chik" */
export function playShutter() {
  air(0, 0.06, 0.05, 2200, 1600);
  tone(520, 0.04, 0.09, 'sine', 0.03, 380, 0.004);
}

/** Tugma bosilishi: juda yengil, deyarli sezilmas "tik" */
let lastTap = 0;
export function playTap() {
  const now = performance.now();
  if (now - lastTap < 60) return;
  lastTap = now;
  tone(1320, 0, 0.05, 'sine', 0.012, 1100, 0.003);
}

/** Kiruvchi xabar (ekspertiza xulosasi keldi): ikki marta yumshoq qo'ng'iroqcha */
export function playBell() {
  bell(1175, 0, 0.6, 0.04);
  bell(1568, 0.12, 0.7, 0.035);
  bell(1175, 0.42, 0.6, 0.03);
  bell(1568, 0.54, 0.8, 0.028);
}
