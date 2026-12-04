// O'zbekcha ovoz (ElevenLabs, server orqali): ovozlashtirish (TTS) va ovozli kiritish (STT).
// - Kalit faqat serverda; bu yerda faqat /api/voice/* chaqiriladi.
// - «Avto-ovoz» sozlamasi localStorage'da; umumiy «ovozsiz» rejim (sfx.isMuted) ham hurmat qilinadi.
// - Ovoz navbat bilan ijro etiladi (dialog satrlari ketma-ket), bir xil matn qayta so'ralmaydi (kesh).
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { isMuted } from '../route/sfx';
import { saidaSay } from '../route/expertiseClock';

export type VoiceRole = 'saida' | 'operator' | 'caller' | 'guvoh' | 'jabrlanuvchi' | 'gumon' | 'boss' | 'tezkor' | 'doctor' | 'narrator';

const AUTO_KEY = 'epoligon-voice-auto';

// ------------------------------------------------------------------ holat (mavjudlik + avto-ovoz)

let available: boolean | null = null;
let checking: Promise<boolean> | null = null;
let auto = (() => {
  try {
    return localStorage.getItem(AUTO_KEY) !== '0';
  } catch {
    return true;
  }
})();
let speaking = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Server ovoz xizmatini qo'llaydimi (bir marta tekshiriladi) */
export function checkVoice(): Promise<boolean> {
  if (available !== null) return Promise.resolve(available);
  if (!checking)
    checking = fetch('/api/voice/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => Boolean(d && d.voice))
      .catch(() => false)
      .then((v) => {
        available = v;
        emit();
        return v;
      });
  return checking;
}

export function setAutoVoice(on: boolean) {
  auto = on;
  try {
    localStorage.setItem(AUTO_KEY, on ? '1' : '0');
  } catch {
    /* e'tiborsiz */
  }
  if (!on) stopSpeaking();
  emit();
}

export function useVoice() {
  useEffect(() => {
    void checkVoice();
  }, []);
  const snap = useSyncExternalStore(subscribe, () => `${available}|${auto}|${speaking}`);
  const [a, au, sp] = snap.split('|');
  return { available: a === 'true', auto: au === 'true', speaking: sp === 'true' };
}

// ------------------------------------------------------------------ TTS

const cache = new Map<string, Promise<string | null>>();
type QueueItem = { text: string; role: VoiceRole; mood?: string; done: (played: boolean) => void };
const queue: QueueItem[] = [];

// ------------------------------------------------------------------ matn ↔ ovoz sinxronligi
// Har bir ovozlashtirilayotgan matn uchun: -1 — navbatda/yuklanmoqda, 0..1 — ijro ulushi.
// Ro'yxatda yo'q matn — to'liq ko'rsatiladi (ovoz yo'q, tugagan yoki xato).
const progress = new Map<string, number>();
const progListeners = new Set<() => void>();
const emitProg = () => progListeners.forEach((l) => l());
const setProg = (t: string, v: number | null) => {
  if (v === null) progress.delete(t);
  else progress.set(t, v);
  emitProg();
};

/** Matnning qancha qismi «aytildi»: null — to'liq ko'rsatish, -1 — hali boshlanmadi, 0..1 — ulush */
export function useSpokenProgress(text: string): number | null {
  const key = clean(text);
  return useSyncExternalStore(
    (l) => {
      progListeners.add(l);
      return () => progListeners.delete(l);
    },
    () => (progress.has(key) ? progress.get(key)! : null)
  );
}

/** Ijro tezligi (brauzerda, ohang saqlanadi). localStorage: epoligon-voice-rate */
function playbackRate(): number {
  try {
    const v = Number(localStorage.getItem('epoligon-voice-rate'));
    if (v >= 0.8 && v <= 1.6) return v;
  } catch {
    /* localStorage yo'q */
  }
  return 1.1;
}
let current: HTMLAudioElement | null = null;
let generation = 0;

/** Ovozlashtirishga yaroqli matn: belgilar, havolalar va ortiqcha bo'shliqlarsiz */
export const clean = (t: string) =>
  t
    .replace(/[«»"]/g, '')
    .replace(/\s*[—–]\s*/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();

function fetchAudio(text: string, role: VoiceRole, mood?: string): Promise<string | null> {
  const k = `${role}|${mood ?? ''}|${text}`;
  if (!cache.has(k))
    cache.set(
      k,
      fetch('/api/voice/tts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, role, mood }) })
        .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
        .then(({ ok, d }) => {
          if (!ok || !d.audio) throw new Error(String(d.detail || d.error || 'tts'));
          const bin = atob(d.audio);
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          return URL.createObjectURL(new Blob([bytes], { type: d.mime || 'audio/mpeg' }));
        })
        .catch((e) => {
          cache.delete(k);
          reportError(e instanceof Error ? e.message : String(e));
          return null;
        })
    );
  return cache.get(k)!;
}

/** Ovoz xatosini bir marta Saida orqali ko'rsatish (sababini aniqlash uchun) */
let reported = false;
function reportError(detail: string) {
  console.warn('[voice]', detail);
  if (reported) return;
  reported = true;
  saidaSay(`Ovoz ishlamadi: ${detail.slice(0, 220)}. Batafsil: http://localhost:3000/api/voice/test`, 'warn');
}

async function pump(gen: number) {
  if (speaking || gen !== generation) return;
  const next = queue.shift();
  if (!next) return;
  speaking = true;
  emit();
  const url = await fetchAudio(next.text, next.role, next.mood);
  if (gen !== generation || !url) {
    speaking = false;
    emit();
    setProg(next.text, null);
    next.done(false);
    if (gen === generation) void pump(gen);
    return;
  }
  const played = await new Promise<boolean>((resolve) => {
    const a = new Audio(url);
    a.preservesPitch = true;
    a.playbackRate = playbackRate();
    current = a;
    let raf = 0;
    const tick = () => {
      if (a.duration > 0 && Number.isFinite(a.duration)) setProg(next.text, Math.min(1, a.currentTime / a.duration));
      raf = requestAnimationFrame(tick);
    };
    const finish = (ok: boolean) => {
      cancelAnimationFrame(raf);
      setProg(next.text, null);
      resolve(ok);
    };
    a.onplaying = () => {
      cancelAnimationFrame(raf);
      tick();
    };
    a.onended = () => finish(true);
    a.onpause = () => {
      if (!a.ended) finish(false);
    };
    a.onerror = () => {
      reportError('audio fayl ijro etilmadi');
      finish(false);
    };
    a.play().catch((e) => {
      reportError(`brauzer ovozni bloklad: ${e instanceof Error ? e.message : e}`);
      finish(false);
    });
  });
  next.done(played);
  current = null;
  speaking = false;
  emit();
  if (gen === generation) void pump(gen);
}

/** Matnni ovozlashtirish. `force` — avto-ovoz o'chiq bo'lsa ham (masalan, karnay tugmasi bosilganda) */
/** `mood` — shu satr uchun hissiyot (inglizcha, masalan 'crying, scared'); berilmasa rolning odatiy ohangi */
/** Natija: true — ovoz oxirigacha eshitildi; false — ovoz yo'q/o'chiq/xato (matnni darhol ko'rsatish mumkin) */
export async function speak(
  text: string,
  role: VoiceRole = 'narrator',
  opts: { force?: boolean; interrupt?: boolean; mood?: string } = {}
): Promise<boolean> {
  const t = clean(text);
  if (!t || isMuted() || (!opts.force && !auto)) return false;
  if (opts.interrupt) stopSpeaking();
  // Ovoz tekshirilguncha ham matn yashirin turadi — keyin ovoz bilan birga ochiladi
  setProg(t, -1);
  if (!(await checkVoice())) {
    setProg(t, null);
    return false;
  }
  return new Promise<boolean>((done) => {
    queue.push({ text: t, role, mood: opts.mood, done });
    void pump(generation);
  });
}

export function stopSpeaking() {
  generation += 1;
  queue.splice(0).forEach((q) => q.done(false));
  const a = current;
  current = null;
  a?.pause();
  if (progress.size) {
    progress.clear();
    emitProg();
  }
  if (speaking) {
    speaking = false;
    emit();
  }
}

// ------------------------------------------------------------------ STT (mikrofon)

const toBase64 = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1] ?? '');
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });

export type MicState = 'idle' | 'recording' | 'busy' | 'error';

/** Mikrofondan yozib, matnga aylantirish. Bosish — yozishni boshlash, yana bosish — to'xtatish va tanib olish. */
export function useDictation(onText: (text: string) => void, maxSeconds = 60) {
  const [state, setState] = useState<MicState>('idle');
  const [error, setError] = useState('');
  const rec = useRef<MediaRecorder | null>(null);
  const timer = useRef<number>(0);
  const cb = useRef(onText);
  cb.current = onText;

  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      rec.current?.stream.getTracks().forEach((t) => t.stop());
    },
    []
  );

  const start = async () => {
    setError('');
    stopSpeaking();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find((m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)) || '';
      const r = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      r.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: r.mimeType || 'audio/webm' });
        if (blob.size < 1500) {
          setState('idle');
          return;
        }
        setState('busy');
        try {
          const res = await fetch('/api/voice/stt', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ audio: await toBase64(blob), mime: blob.type }),
          });
          const d = await res.json();
          if (!res.ok || typeof d.text !== 'string') throw new Error(d.error || 'stt');
          if (d.text) cb.current(d.text);
          setState('idle');
        } catch (e) {
          setError(e instanceof Error && e.message !== 'stt' ? e.message : 'Nutq aniqlanmadi');
          setState('error');
        }
      };
      rec.current = r;
      r.start();
      setState('recording');
      timer.current = window.setTimeout(() => r.state === 'recording' && r.stop(), maxSeconds * 1000);
    } catch {
      setError('Mikrofonga ruxsat berilmadi');
      setState('error');
    }
  };

  const toggle = () => {
    if (state === 'recording') {
      window.clearTimeout(timer.current);
      rec.current?.stop();
    } else if (state !== 'busy') void start();
  };

  return { state, error, toggle };
}

/** Hozir biror ovoz ijro etilyapti yoki navbatdami (ovozli so'roq aks-sadosini oldini olish uchun) */
export function isSpeakingNow(): boolean {
  return speaking || queue.length > 0;
}

export type LoopState = 'off' | 'listening' | 'hearing' | 'busy' | 'paused' | 'error';

/**
 * Qo'l tegmaydigan ovozli muloqot: mikrofon doim tinglaydi, gap boshlanishi va tugashini (sukut) o'zi aniqlaydi,
 * yozuvni matnga aylantirib onText ga beradi. `paused` — javob kutilayotganda; ovoz ijro etilayotganda ham tinglamaydi.
 */
export function useVoiceLoop(enabled: boolean, paused: boolean, onText: (text: string) => void) {
  const [state, setState] = useState<LoopState>('off');
  const [level, setLevel] = useState(0);
  const [error, setError] = useState('');
  const cb = useRef(onText);
  cb.current = onText;
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  useEffect(() => {
    if (!enabled) {
      setState('off');
      setLevel(0);
      return;
    }
    let alive = true;
    let stream: MediaStream | null = null;
    let ctx: AudioContext | null = null;
    let tick = 0;
    let rec: MediaRecorder | null = null;
    let chunks: Blob[] = [];
    let heard = false;
    let speechMs = 0;
    let silenceMs = 0;
    let idleMs = 0;
    let cooldown = 0;
    let sending = false;
    const STEP = 60;
    const THR = 0.035;
    const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find((m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)) || '';

    const startRec = () => {
      if (!stream) return;
      chunks = [];
      heard = false;
      speechMs = silenceMs = idleMs = 0;
      rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      rec.start(250);
    };
    const dropRec = () => {
      if (rec && rec.state !== 'inactive') {
        rec.onstop = null;
        rec.stop();
      }
      rec = null;
    };
    const send = () => {
      const r = rec;
      if (!r) return;
      rec = null;
      sending = true;
      setState('busy');
      r.onstop = async () => {
        const blob = new Blob(chunks, { type: r.mimeType || 'audio/webm' });
        try {
          if (blob.size < 2500) throw new Error('short');
          const res = await fetch('/api/voice/stt', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ audio: await toBase64(blob), mime: blob.type }),
          });
          const d = await res.json();
          if (!res.ok || typeof d.text !== 'string') throw new Error(d.error || 'Nutq aniqlanmadi');
          const t = d.text.replace(/\s+/g, ' ').trim();
          if (alive && t.length > 1) cb.current(t);
          setError('');
        } catch (e) {
          if (e instanceof Error && e.message !== 'short') setError(e.message);
        } finally {
          sending = false;
          cooldown = 500;
        }
      };
      r.stop();
    };

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      } catch {
        if (alive) {
          setError('Mikrofonga ruxsat berilmadi');
          setState('error');
        }
        return;
      }
      if (!alive) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      ctx = new AudioContext();
      const an = ctx.createAnalyser();
      an.fftSize = 1024;
      ctx.createMediaStreamSource(stream).connect(an);
      const buf = new Float32Array(an.fftSize);
      setState('listening');
      tick = window.setInterval(() => {
        an.getFloatTimeDomainData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
        const rms = Math.sqrt(sum / buf.length);
        setLevel(Math.min(1, rms * 8));
        // Javob kutilayotgan yoki ovoz ijro etilayotgan paytda tinglanmaydi
        if (sending) return;
        if (pausedRef.current || isSpeakingNow()) {
          dropRec();
          cooldown = 600;
          setState('paused');
          return;
        }
        if (cooldown > 0) {
          cooldown -= STEP;
          return;
        }
        if (!rec) {
          startRec();
          setState('listening');
          return;
        }
        if (rms > THR) {
          speechMs += STEP;
          silenceMs = 0;
          if (speechMs >= 180 && !heard) {
            heard = true;
            setState('hearing');
          }
        } else if (heard) {
          silenceMs += STEP;
          // 1,3 soniya sukut — gap tugadi
          if (silenceMs >= 1300) send();
        } else {
          speechMs = Math.max(0, speechMs - STEP);
          idleMs += STEP;
          // Uzoq sukut — yozuvni yangilaymiz (fayl kattalashmasin)
          if (idleMs > 10000) {
            dropRec();
            startRec();
          }
        }
        // Juda uzun gap — 45 soniyada majburan yuboriladi
        if (heard && speechMs + silenceMs > 45000) send();
      }, STEP);
    })();

    return () => {
      alive = false;
      window.clearInterval(tick);
      dropRec();
      stream?.getTracks().forEach((t) => t.stop());
      void ctx?.close().catch(() => undefined);
      setLevel(0);
    };
  }, [enabled]);

  return { state, level, error };
}

// ------------------------------------------------------------------ blankaga diktovka

let lastField: HTMLElement | null = null;
if (typeof document !== 'undefined') {
  document.addEventListener('focusin', (e) => {
    const el = e.target as HTMLElement | null;
    if (el && el.closest('.bn-page') && (el.tagName === 'TEXTAREA' || el.getAttribute('role') === 'textbox') && el.getAttribute('aria-readonly') !== 'true' && !(el as HTMLTextAreaElement).readOnly) lastField = el;
  });
}

/** Oxirgi tanlangan blanka maydoniga matn qo'shish (React holati ham yangilanadi) */
export function insertIntoLastField(text: string): boolean {
  const el = lastField;
  if (!el || !document.body.contains(el)) return false;
  if (el.tagName === 'TEXTAREA') {
    const ta = el as HTMLTextAreaElement;
    const sep = ta.value && !/\s$/.test(ta.value) ? ' ' : '';
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!;
    setter.call(ta, ta.value + sep + text);
    ta.dispatchEvent(new Event('input', { bubbles: true }));
  } else {
    const cur = el.textContent ?? '';
    el.textContent = cur + (cur && !/\s$/.test(cur) ? ' ' : '') + text;
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }
  el.focus();
  return true;
}
