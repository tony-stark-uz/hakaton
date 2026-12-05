// Talaba hisoblari: ro'yxatdan o'tish, kirish, profil.
// DIQQAT: bu o'quv trenajyori — hisoblar faqat shu brauzerda (localStorage) saqlanadi,
// parol SHA-256 xeshi bilan yoziladi. Haqiqiy server autentifikatsiyasi emas.
import { useSyncExternalStore } from 'react';

export interface StudentProfile {
  id: string;
  login: string; // email yoki talaba ID raqami (kichik harflarda)
  passHash: string;
  lastName: string;
  firstName: string;
  middleName: string;
  group: string;
  course: number;
  faculty: string;
  phone: string;
  email: string;
  avatar: string | null; // kichraytirilgan rasm (data URL)
  color: number; // AVATAR_COLORS indeksi
  bio: string;
  createdAt: number;
  lastLoginAt: number;
}

interface AuthData {
  users: StudentProfile[];
  sessionId: string | null;
}

const KEY = 'epoligon-auth-v1';
/** Kirish faqat shu tab ochiq turguncha saqlanadi (sessionStorage): sayt yangidan ochilganda — login sahifasi.
 *  Hisoblar va natijalar localStorage'da qoladi. */
const SESSION_KEY = 'epoligon-auth-session-v1';

function readSession(): string | null {
  try {
    return sessionStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export const FACULTIES = [
  'Tergov fakulteti',
  'Huquqni muhofaza qilish fakulteti',
  'Kiberxavfsizlik va raqamli kriminalistika',
  'Malaka oshirish fakulteti',
];

export const AVATAR_COLORS = [
  'from-[#2563EB] to-[#7C3AED]',
  'from-[#0891B2] to-[#2563EB]',
  'from-[#059669] to-[#0891B2]',
  'from-[#F59E0B] to-[#EF4444]',
  'from-[#DB2777] to-[#7C3AED]',
  'from-[#334155] to-[#0F172A]',
];

export const DEMO_LOGIN = 'demo@hmqa.uz';
export const DEMO_PASSWORD = 'demo2026';

const empty: AuthData = { users: [], sessionId: null };
let data: AuthData = read();
const listeners = new Set<() => void>();

function read(): AuthData {
  try {
    const raw = localStorage.getItem(KEY);
    // Eski versiyada sessionId localStorage'da edi — e'tiborga olinmaydi
    if (raw) return { ...empty, ...JSON.parse(raw), sessionId: readSession() };
  } catch {
    /* e'tiborsiz */
  }
  return { ...empty, sessionId: readSession() };
}

function write(next: AuthData) {
  data = next;
  try {
    localStorage.setItem(KEY, JSON.stringify({ users: next.users, sessionId: null }));
    if (next.sessionId) sessionStorage.setItem(SESSION_KEY, next.sessionId);
    else sessionStorage.removeItem(SESSION_KEY);
  } catch {
    /* joy tugagan bo'lishi mumkin (katta avatar) */
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      // Boshqa tabda hisob o'zgardi — foydalanuvchilar yangilanadi, bu tabning kirishi saqlanadi
      data = { ...read(), sessionId: data.sessionId };
      l();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener('storage', onStorage);
  };
}

export async function hashPassword(pw: string): Promise<string> {
  try {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`epoligon:${pw}`));
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  } catch {
    // crypto.subtle faqat https/localhost'da ishlaydi — zaxira (kuchsiz) xesh
    let h = 0;
    for (const c of `epoligon:${pw}`) h = (h * 31 + c.charCodeAt(0)) | 0;
    return `w${h}`;
  }
}

const norm = (s: string) => s.trim().toLowerCase();
const uid = () => `u-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

/** Shu qurilmadagi barcha hisoblar (o'qituvchi paneli uchun; parol xeshi tashqariga chiqarilmaydi) */
export const listUsers = (): Array<Omit<StudentProfile, 'passHash'>> => data.users.map(({ passHash: _p, ...u }) => u);

export const getCurrentUser = (): StudentProfile | null => data.users.find((u) => u.id === data.sessionId) ?? null;

export function useCurrentUser(): StudentProfile | null {
  return useSyncExternalStore(subscribe, getCurrentUser, getCurrentUser);
}

export const displayName = (u: StudentProfile) => `${u.lastName} ${u.firstName}`.trim();
export const initialsOf = (u: StudentProfile) => `${u.lastName[0] ?? ''}${u.firstName[0] ?? ''}`.toUpperCase();

export type RegisterInput = Pick<StudentProfile, 'lastName' | 'firstName' | 'middleName' | 'group' | 'course' | 'faculty' | 'email'> & {
  password: string;
};

export async function register(input: RegisterInput): Promise<{ ok: true } | { ok: false; field: string; error: string }> {
  const login = norm(input.email);
  if (data.users.some((u) => u.login === login)) {
    return { ok: false, field: 'email', error: 'Bu email bilan hisob allaqachon mavjud — «Kirish» bo‘limidan foydalaning.' };
  }
  const now = Date.now();
  const user: StudentProfile = {
    id: uid(),
    login,
    passHash: await hashPassword(input.password),
    lastName: input.lastName.trim(),
    firstName: input.firstName.trim(),
    middleName: input.middleName.trim(),
    group: input.group.trim().toUpperCase(),
    course: input.course,
    faculty: input.faculty,
    phone: '',
    email: input.email.trim(),
    avatar: null,
    color: data.users.length % AVATAR_COLORS.length,
    bio: '',
    createdAt: now,
    lastLoginAt: now,
  };
  write({ users: [...data.users, user], sessionId: user.id });
  return { ok: true };
}

export async function login(loginOrEmail: string, password: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const l = norm(loginOrEmail);
  const user = data.users.find((u) => u.login === l);
  if (!user || user.passHash !== (await hashPassword(password))) {
    return { ok: false, error: 'Login yoki parol noto‘g‘ri.' };
  }
  write({
    users: data.users.map((u) => (u.id === user.id ? { ...u, lastLoginAt: Date.now() } : u)),
    sessionId: user.id,
  });
  return { ok: true };
}

/** Hakamlar va taqdimot uchun: tayyor demo-hisob bilan kirish */
export async function loginDemo() {
  if (!data.users.some((u) => u.login === DEMO_LOGIN)) {
    const now = Date.now();
    const demo: StudentProfile = {
      id: 'u-demo',
      login: DEMO_LOGIN,
      passHash: await hashPassword(DEMO_PASSWORD),
      lastName: 'Qodirov',
      firstName: 'Temur',
      middleName: 'Baxtiyorovich',
      group: 'HMQA-302',
      course: 3,
      faculty: FACULTIES[0],
      phone: '',
      email: DEMO_LOGIN,
      avatar: null,
      color: 0,
      bio: '',
      createdAt: now,
      lastLoginAt: now,
    };
    write({ users: [...data.users, demo], sessionId: demo.id });
    return;
  }
  await login(DEMO_LOGIN, DEMO_PASSWORD);
}

export function logout() {
  write({ ...data, sessionId: null });
}

export function updateProfile(patch: Partial<Omit<StudentProfile, 'id' | 'login' | 'passHash' | 'createdAt'>>) {
  const id = data.sessionId;
  if (!id) return;
  write({ ...data, users: data.users.map((u) => (u.id === id ? { ...u, ...patch } : u)) });
}

export async function changePassword(oldPw: string, newPw: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const me = getCurrentUser();
  if (!me) return { ok: false, error: 'Avval tizimga kiring.' };
  if (me.passHash !== (await hashPassword(oldPw))) return { ok: false, error: 'Joriy parol noto‘g‘ri.' };
  const passHash = await hashPassword(newPw);
  write({ ...data, users: data.users.map((u) => (u.id === me.id ? { ...u, passHash } : u)) });
  return { ok: true };
}

export function deleteAccount() {
  const id = data.sessionId;
  write({ users: data.users.filter((u) => u.id !== id), sessionId: null });
}

/** Parol kuchi: 0..4 */
export function passwordScore(pw: string): number {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-ZА-Я]/.test(pw) && /[a-zа-я]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9А-Яа-я]/.test(pw) || pw.length >= 12) s++;
  return s;
}

/** Rasmni kvadrat qilib kesib, 192px JPEG ga kichraytiradi */
export function resizeAvatar(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const size = 192;
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const ctx = c.getContext('2d');
      if (!ctx) return reject(new Error('canvas'));
      const s = Math.min(img.naturalWidth, img.naturalHeight);
      ctx.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Rasmni o‘qib bo‘lmadi'));
    };
    img.src = url;
  });
}
