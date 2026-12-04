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
const queue: Array<{ text: string; role: VoiceRole }> = [];
let current: HTMLAudioElement | null = null;
let generation = 0;

/** Ovozlashtirishga yaroqli matn: belgilar, havolalar va ortiqcha bo'shliqlarsiz */
const clean = (t: string) =>
  t
    .replace(/[«»"]/g, '')
    .replace(/\s*[—–]\s*/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();

function fetchAudio(text: string, role: VoiceRole): Promise<string | null> {
  const k = `${role}|${text}`;
  if (!cache.has(k))
    cache.set(
      k,
      fetch('/api/voice/tts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, role }) })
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
  const url = await fetchAudio(next.text, next.role);
  if (gen !== generation || !url) {
    speaking = false;
    emit();
    if (gen === generation) void pump(gen);
    return;
  }
  await new Promise<void>((resolve) => {
    const a = new Audio(url);
    current = a;
    a.onended = () => resolve();
    a.onerror = () => {
      reportError('audio fayl ijro etilmadi');
      resolve();
    };
    a.play().catch((e) => {
      reportError(`brauzer ovozni bloklad: ${e instanceof Error ? e.message : e}`);
      resolve();
    });
  });
  current = null;
  speaking = false;
  emit();
  if (gen === generation) void pump(gen);
}

/** Matnni ovozlashtirish. `force` — avto-ovoz o'chiq bo'lsa ham (masalan, karnay tugmasi bosilganda) */
export async function speak(text: string, role: VoiceRole = 'narrator', opts: { force?: boolean; interrupt?: boolean } = {}) {
  const t = clean(text);
  if (!t || isMuted() || (!opts.force && !auto)) return;
  if (!(await checkVoice())) return;
  if (opts.interrupt) stopSpeaking();
  queue.push({ text: t, role });
  void pump(generation);
}

export function stopSpeaking() {
  generation += 1;
  queue.length = 0;
  current?.pause();
  current = null;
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
