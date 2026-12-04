/**
 * ElevenLabs ovoz xizmati (o'zbek tili): matnni ovozga (TTS) va ovozni matnga (STT).
 *
 * Kalit FAQAT serverda: ELEVENLABS_API_KEY (.env yoki Netlify environment variables).
 * Brauzer kalitni hech qachon ko'rmaydi — barcha so'rovlar /api/voice/* orqali o'tadi.
 * Kalit bo'lmasa — 503 { useFallback: true } va ilova ovozsiz ishlashda davom etadi.
 *
 * Ovozlar: har bir rol uchun ELEVENLABS_VOICE_<ROL> (masalan ELEVENLABS_VOICE_SAIDA) orqali berilishi mumkin.
 * Berilmagan bo'lsa — akkauntdagi ovozlar ro'yxatidan (GET /v1/voices) jinsi va yoshiga qarab avtomatik tanlanadi
 * (o'zbekcha belgili ovoz bo'lsa — u birinchi o'rinda).
 */
import { appendFile } from 'node:fs/promises';
import type { AiResult } from './ai-core';

/** Xatolar loyiha ildizidagi voice-debug.log ga yoziladi (git ga tushmaydi: *.log) */
async function logErr(where: string, detail: string) {
  console.error(`[voice] ${where}: ${detail}`);
  try {
    await appendFile('voice-debug.log', `${new Date().toISOString()} ${where}: ${detail}\n`);
  } catch {
    /* e'tiborsiz (masalan, Netlify) */
  }
}

/** Akkaunt ovozlar ro'yxatini o'qiy olmasa (kalit huquqi cheklangan) — ElevenLabs standart ovozlari */
const DEFAULT_VOICES: Record<string, string> = {
  female: 'EXAVITQu4vr4xnZQmeEo', // Sarah
  male: 'JBFqnCBsd6RMkjVDRZzb', // George
  young: 'TX3LPaxmHKxFdv7VOQHJ', // Liam
};

const API = 'https://api.elevenlabs.io/v1';
const TTS_MODEL = process.env.ELEVENLABS_TTS_MODEL || 'eleven_v4';
const STT_MODEL = process.env.ELEVENLABS_STT_MODEL || 'scribe_v2';
const LANG = 'uz';
const TIMEOUT_MS = Number(process.env.VOICE_TIMEOUT_MS || 9000);
/** Nutq tezligi (ElevenLabs: 0.7–1.2). Standart — biroz tezroq, jonli suhbatdek */
const SPEED = Math.min(1.2, Math.max(0.7, Number(process.env.ELEVENLABS_SPEED || 1.15)));
/** Hissiyot teglari (Audio Tags, v3/v4). ELEVENLABS_EMOTIONS=off — o'chirish */
const EMOTIONS = process.env.ELEVENLABS_EMOTIONS !== 'off';
let speedRejected = false;

/** Rollar: kim gapiradi */
export type VoiceRole = 'saida' | 'operator' | 'caller' | 'guvoh' | 'jabrlanuvchi' | 'gumon' | 'boss' | 'tezkor' | 'doctor' | 'narrator';

const ROLE_WANT: Record<VoiceRole, { gender: 'female' | 'male'; age?: 'young' | 'middle_aged' | 'old' }> = {
  saida: { gender: 'female', age: 'young' },
  operator: { gender: 'female' },
  narrator: { gender: 'female' },
  caller: { gender: 'male', age: 'middle_aged' },
  guvoh: { gender: 'male', age: 'middle_aged' },
  jabrlanuvchi: { gender: 'male', age: 'middle_aged' },
  gumon: { gender: 'male', age: 'young' },
  boss: { gender: 'male', age: 'old' },
  tezkor: { gender: 'male', age: 'young' },
  doctor: { gender: 'male', age: 'middle_aged' },
};

function key(): string | null {
  const k = process.env.ELEVENLABS_API_KEY || '';
  return k && !k.startsWith('MY_') ? k : null;
}

export function voiceStatus() {
  return { voice: Boolean(key()) };
}

async function call(url: string, init: RequestInit, ms = TIMEOUT_MS): Promise<Response> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal, headers: { 'xi-api-key': key() as string, ...(init.headers || {}) } });
  } finally {
    clearTimeout(t);
  }
}

// ------------------------------------------------------------------ ovozlarni tanlash (bir marta, keshda)

interface VoiceInfo {
  voice_id: string;
  name: string;
  labels?: Record<string, string>;
}
let voicesCache: VoiceInfo[] | null = null;
const roleCache = new Map<VoiceRole, string>();

/** Har bir rolning odatiy ohangi; mijoz alohida satr uchun `mood` yuborib, uni almashtirishi mumkin */
const ROLE_MOOD: Partial<Record<VoiceRole, string>> = {
  caller: 'frightened, urgent, speaking fast, out of breath',
  operator: 'calm, professional, brisk',
  guvoh: 'nervous, a little hesitant',
  jabrlanuvchi: 'shaken, emotional, voice trembling',
  gumon: 'defensive, irritated, guarded',
  boss: 'stern, impatient, pressing',
  tezkor: 'energetic, brisk, focused',
  doctor: 'tired, matter-of-fact',
  saida: 'warm, encouraging, lively',
};
const cleanMood = (m: unknown) =>
  String(m ?? '')
    .replace(/[^a-zA-Z ,'-]/g, '')
    .trim()
    .slice(0, 80);

async function listVoices(): Promise<VoiceInfo[]> {
  if (voicesCache) return voicesCache;
  const res = await call(`${API}/voices`, { method: 'GET' });
  if (!res.ok) throw new Error(`voices ${res.status} ${(await res.text()).slice(0, 200)}`);
  const data = (await res.json()) as { voices?: VoiceInfo[] };
  voicesCache = data.voices ?? [];
  return voicesCache;
}

async function voiceFor(role: VoiceRole): Promise<string> {
  const envId = process.env[`ELEVENLABS_VOICE_${role.toUpperCase()}`];
  if (envId) return envId;
  const cached = roleCache.get(role);
  if (cached) return cached;
  const want = ROLE_WANT[role] ?? ROLE_WANT.narrator;
  let voices: VoiceInfo[] = [];
  try {
    voices = await listVoices();
  } catch (e) {
    await logErr('voices', `${e instanceof Error ? e.message : e} — standart ovoz ishlatiladi (kalitga «Voices: Read» huquqini bering)`);
  }
  if (!voices.length) {
    const id = want.gender === 'female' ? DEFAULT_VOICES.female : want.age === 'young' ? DEFAULT_VOICES.young : DEFAULT_VOICES.male;
    roleCache.set(role, id);
    return id;
  }
  const score = (v: VoiceInfo) => {
    const l = Object.fromEntries(Object.entries(v.labels ?? {}).map(([k, x]) => [k, String(x).toLowerCase()]));
    let s = 0;
    if (/uzbek|o.?zbek/.test(`${l.language ?? ''} ${l.accent ?? ''} ${v.name.toLowerCase()}`)) s += 10;
    if (l.gender === want.gender) s += 5;
    if (want.age && (l.age ?? '').replace(/[\s-]/g, '_') === want.age) s += 2;
    return s;
  };
  // Har xil rollar uchun turli ovozlar: allaqachon olinganlariga kichik jarima
  const used = new Set(roleCache.values());
  const adj = (v: VoiceInfo) => score(v) - (used.has(v.voice_id) ? 1 : 0);
  const best = [...voices].sort((a, b) => adj(b) - adj(a))[0];
  if (!best) throw new Error('no voices');
  roleCache.set(role, best.voice_id);
  return best.voice_id;
}

// ------------------------------------------------------------------ TTS

export async function voiceTts(body: any): Promise<AiResult> {
  if (!key()) return { status: 503, body: { error: 'Ovoz xizmati sozlanmagan.', useFallback: true } };
  const text = String(body?.text ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 1200);
  if (!text) return { status: 400, body: { error: 'Matn bo‘sh.' } };
  const role = (Object.keys(ROLE_WANT).includes(body?.role) ? body.role : 'narrator') as VoiceRole;
  const mood = EMOTIONS ? cleanMood(body?.mood) || ROLE_MOOD[role] || '' : '';
  const spoken = mood ? `[${mood}] ${text}` : text;
  let withSpeed = SPEED !== 1 && !speedRejected;
  // Uzun javob yaratish ko'proq vaqt oladi — kutish muddati matn uzunligiga qarab (javob chala qolmasin)
  const ttsTimeout = Math.min(30000, Math.max(TIMEOUT_MS, 8000 + spoken.length * 25));
  try {
    const voiceId = await voiceFor(role);
    const tts = (model: string) =>
      call(`${API}/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
        body: JSON.stringify({
          text: spoken,
          model_id: model,
          language_code: LANG,
          ...(withSpeed ? { voice_settings: { speed: SPEED } } : {}),
        }),
      }, ttsTimeout);
    let res = await tts(TTS_MODEL);
    if (!res.ok && withSpeed && res.status >= 400 && res.status < 500) {
      // Model tezlik sozlamasini qabul qilmasa — sozlamasiz qayta urinish
      const d0 = `${res.status} ${(await res.text()).slice(0, 300)}`;
      if (/speed|voice_settings/i.test(d0)) {
        await logErr(`tts speed=${SPEED} rad etildi`, d0);
        withSpeed = false;
        speedRejected = true;
        res = await tts(TTS_MODEL);
      } else {
        await logErr(`tts ${TTS_MODEL} voice=${voiceId}`, d0);
        return { status: 502, body: { error: 'Ovoz yaratilmadi.', detail: d0, useFallback: true } };
      }
    }
    if (!res.ok) {
      const detail = `${res.status} ${(await res.text()).slice(0, 300)}`;
      await logErr(`tts ${TTS_MODEL} voice=${voiceId}`, detail);
      if (res.status === 404) roleCache.delete(role);
      // Model mavjud bo'lmasa yoki tarifda yopiq bo'lsa — zaxira model
      if (TTS_MODEL !== 'eleven_v3' && /model/i.test(detail)) {
        res = await tts('eleven_v3');
        if (!res.ok) {
          const d2 = `${res.status} ${(await res.text()).slice(0, 300)}`;
          await logErr('tts eleven_v3 (zaxira)', d2);
          return { status: 502, body: { error: 'Ovoz yaratilmadi.', detail: d2, useFallback: true } };
        }
      } else {
        return { status: 502, body: { error: 'Ovoz yaratilmadi.', detail, useFallback: true } };
      }
    }
    const audio = Buffer.from(await res.arrayBuffer()).toString('base64');
    return { status: 200, body: { audio, mime: 'audio/mpeg' } };
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    await logErr('tts', detail);
    return { status: 502, body: { error: 'Ovoz xizmati bilan bog‘lanib bo‘lmadi.', detail, useFallback: true } };
  }
}

// ------------------------------------------------------------------ STT

export async function voiceStt(body: any): Promise<AiResult> {
  if (!key()) return { status: 503, body: { error: 'Ovoz xizmati sozlanmagan.', useFallback: true } };
  const b64 = String(body?.audio ?? '');
  if (b64.length < 200) return { status: 400, body: { error: 'Audio juda qisqa.' } };
  if (b64.length > 5_500_000) return { status: 413, body: { error: 'Audio juda uzun (1 daqiqagacha yozing).' } };
  const mime = /^audio\/[\w.+-]+(;.*)?$/.test(String(body?.mime ?? '')) ? String(body.mime).split(';')[0] : 'audio/webm';
  const ext = mime.includes('mp4') ? 'mp4' : mime.includes('ogg') ? 'ogg' : mime.includes('wav') ? 'wav' : 'webm';
  try {
    const form = new FormData();
    form.append('model_id', STT_MODEL);
    form.append('language_code', LANG);
    form.append('tag_audio_events', 'false');
    form.append('file', new Blob([Buffer.from(b64, 'base64')], { type: mime }), `nutq.${ext}`);
    const res = await call(`${API}/speech-to-text`, { method: 'POST', body: form });
    if (!res.ok) {
      const detail = `${res.status} ${(await res.text()).slice(0, 300)}`;
      await logErr('stt', detail);
      return { status: 502, body: { error: 'Nutq aniqlanmadi.', detail, useFallback: true } };
    }
    const data = (await res.json()) as { text?: string };
    return { status: 200, body: { text: String(data.text ?? '').trim() } };
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    await logErr('stt', detail);
    return { status: 502, body: { error: 'Ovoz xizmati bilan bog‘lanib bo‘lmadi.', detail, useFallback: true } };
  }
}

// ------------------------------------------------------------------ tekshiruv: http://localhost:3000/api/voice/test

export async function voiceTest(): Promise<AiResult> {
  const out: Record<string, unknown> = { key: Boolean(key()), ttsModel: TTS_MODEL, sttModel: STT_MODEL, node: process.version };
  if (!key()) return { status: 200, body: { ...out, xulosa: 'ELEVENLABS_API_KEY topilmadi (.env)' } };
  try {
    const voices = await listVoices();
    out.voices = voices.length;
    out.voiceSample = voices.slice(0, 5).map((v) => `${v.name} (${v.labels?.gender ?? '?'})`);
  } catch (e) {
    out.voices = `XATO: ${e instanceof Error ? e.message : e}`;
  }
  const r = await voiceTts({ text: 'Assalomu alaykum! Bu E-Poligon ovoz tekshiruvi.', role: 'saida' });
  out.tts = r.status === 200 ? `OK (${String((r.body as { audio?: string }).audio ?? '').length} bayt base64)` : `XATO: ${(r.body as { detail?: string }).detail ?? r.status}`;
  return { status: 200, body: out };
}
