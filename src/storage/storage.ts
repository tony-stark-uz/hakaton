// Saqlash qatlami (variant C): talabaning progressi shu yerdan o'tadi.
// - Hozir: brauzer localStorage (adapter almashtiriladigan: keyin server adapteri ulanadi, bosqichlar o'zgarmaydi).
// - Har bir talaba uchun alohida kalit: epoligon:v2:<userId>:<nom>.
// - Yozuv konvert ichida: { v, savedAt, data } — versiya va oxirgi saqlangan vaqt (o'qituvchi paneli uchun).
// - Saqlab bo'lmasa (joy tugadi, maxfiy rejim) — ilova ogohlantiradi ('epoligon-storage-error' hodisasi).
// - Eski umumiy kalitlar (v1) birinchi kirgan talabaga ko'chiriladi va o'chiriladi.

export interface StorageAdapter {
  read(key: string): string | null;
  /** true — yozildi */
  write(key: string, value: string): boolean;
  remove(key: string): void;
  keys(): string[];
}

export const localAdapter: StorageAdapter = {
  read(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  write(key, value) {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  },
  remove(key) {
    try {
      localStorage.removeItem(key);
    } catch {
      /* e'tiborsiz */
    }
  },
  keys() {
    try {
      return Object.keys(localStorage);
    } catch {
      return [];
    }
  },
};

let adapter: StorageAdapter = localAdapter;
/** Kelajakda: server adapteri (sinxronlash) shu yerdan ulanadi */
export function setStorageAdapter(a: StorageAdapter) {
  adapter = a;
}

export const SCHEMA = 2;
const PREFIX = `epoligon:v${SCHEMA}:`;

/** Talabaning ma'lumot kaliti (progress turi: 'route', 'practice') */
export const userKey = (userId: string, name: string) => `${PREFIX}${userId}:${name}`;

export interface Envelope<T> {
  v: number;
  savedAt: number;
  data: T;
}

export const STORAGE_ERROR_EVENT = 'epoligon-storage-error';
let lastErrorAt = 0;
function reportError() {
  const now = Date.now();
  if (now - lastErrorAt < 10_000) return; // ogohlantirish 10 soniyada bir martadan ko'p emas
  lastErrorAt = now;
  try {
    window.dispatchEvent(new Event(STORAGE_ERROR_EVENT));
  } catch {
    /* e'tiborsiz */
  }
}

/** Konvertli yozuvni o'qiydi; eski (konvertsiz) formatni ham qabul qiladi */
export function readEnvelope<T>(key: string): Envelope<T> | null {
  const raw = adapter.read(key);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && 'v' in parsed && 'data' in parsed) return parsed as Envelope<T>;
    return { v: 1, savedAt: 0, data: parsed as T };
  } catch {
    return null;
  }
}

export function saveData<T>(key: string, data: T): boolean {
  const ok = adapter.write(key, JSON.stringify({ v: SCHEMA, savedAt: Date.now(), data } satisfies Envelope<T>));
  if (!ok) reportError();
  return ok;
}

export const removeData = (key: string) => adapter.remove(key);

/** Eski umumiy kalitdagi progressni joriy talabaga ko'chiradi (agar unda hali ma'lumot bo'lmasa) */
export function migrateLegacy(legacyKey: string, key: string) {
  const old = adapter.read(legacyKey);
  if (old === null) return;
  if (adapter.read(key) === null) {
    try {
      const data = JSON.parse(old);
      if (!saveData(key, data)) return; // ko'chira olmadik — eskisini o'chirmaymiz
    } catch {
      /* buzilgan eski yozuv */
    }
  }
  adapter.remove(legacyKey);
}

/** Talabaning barcha progress yozuvlarini o'chirish (hisob o'chirilganda) */
export function removeUserData(userId: string) {
  adapter
    .keys()
    .filter((k) => k.startsWith(`${PREFIX}${userId}:`))
    .forEach((k) => adapter.remove(k));
}

/** Shu qurilmada qaysi talabalarda shu turdagi progress bor (o'qituvchi paneli uchun) */
export function usersWith(name: string): string[] {
  const suffix = `:${name}`;
  return adapter
    .keys()
    .filter((k) => k.startsWith(PREFIX) && k.endsWith(suffix))
    .map((k) => k.slice(PREFIX.length, -suffix.length));
}

/** Boshqa tabda shu kalit o'zgarganini kuzatish */
export function onExternalChange(key: () => string, cb: () => void): () => void {
  const h = (e: StorageEvent) => {
    if (e.key === key()) cb();
  };
  window.addEventListener('storage', h);
  return () => window.removeEventListener('storage', h);
}

// ------------------------------------------------------------------ eksport / import (zaxira nusxa)

export const EXPORT_TYPE = 'e-poligon-progress';

export interface ProgressFile {
  type: typeof EXPORT_TYPE;
  version: number;
  exportedAt: string;
  student: { lastName: string; firstName: string; middleName: string; group: string; login: string };
  items: Record<string, unknown>;
}

/** Talabaning barcha progressini bitta faylga yig'adi */
export function buildProgressFile(userId: string, student: ProgressFile['student']): ProgressFile {
  const items: Record<string, unknown> = {};
  const p = `${PREFIX}${userId}:`;
  adapter
    .keys()
    .filter((k) => k.startsWith(p))
    .forEach((k) => {
      const env = readEnvelope<unknown>(k);
      if (env) items[k.slice(p.length)] = env.data;
    });
  return { type: EXPORT_TYPE, version: SCHEMA, exportedAt: new Date().toISOString(), student, items };
}

export function downloadJson(name: string, payload: unknown) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Fayldagi progressni joriy talabaga yozadi. Xato bo'lsa — matn, aks holda null */
export async function restoreProgressFile(userId: string, file: File): Promise<string | null> {
  let parsed: ProgressFile;
  try {
    parsed = JSON.parse(await file.text());
  } catch {
    return 'Fayl o‘qilmadi: bu JSON fayl emas.';
  }
  if (parsed?.type !== EXPORT_TYPE || typeof parsed.items !== 'object' || !parsed.items) return 'Bu fayl E-Poligon progress fayli emas.';
  if (parsed.version > SCHEMA) return 'Fayl ilovaning yangiroq versiyasida yaratilgan — avval ilovani yangilang.';
  const names = Object.keys(parsed.items).filter((n) => /^[a-z0-9-]+$/.test(n));
  if (!names.length) return 'Faylda progress yo‘q.';
  for (const n of names) if (!saveData(userKey(userId, n), parsed.items[n])) return 'Saqlab bo‘lmadi: brauzer xotirasi to‘lgan.';
  try {
    window.dispatchEvent(new Event(PROGRESS_RESTORED_EVENT));
  } catch {
    /* e'tiborsiz */
  }
  return null;
}

/** Progress fayldan tiklanganda — do'konlar qayta o'qiydi */
export const PROGRESS_RESTORED_EVENT = 'epoligon-progress-restored';
