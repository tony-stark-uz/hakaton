// Talaba profili va sozlamalari.
import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Camera,
  Download,
  HardDrive,
  Upload,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  LogOut,
  Moon,
  Palette,
  Phone,
  Save,
  Settings2,
  Sun,
  Trash2,
  Trophy,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  AVATAR_COLORS,
  FACULTIES,
  StudentProfile,
  changePassword,
  deleteAccount,
  logout,
  passwordScore,
  resizeAvatar,
  updateProfile,
} from '../../auth/authStore';
import { completedStages, useRouteStore } from '../route/routeStore';
import { buildProgressFile, downloadJson, removeUserData, restoreProgressFile } from '../../storage/storage';
import { isMuted, setMuted } from '../route/sfx';
import { UserAvatar } from './UserAvatar';

const Card: React.FC<{ title: string; icon: React.ComponentType<{ className?: string }>; children: React.ReactNode; delay?: number }> = ({ title, icon: Icon, children, delay = 0 }) => (
  <motion.section
    initial={{ opacity: 0, y: 18 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay, duration: 0.4 }}
    className="rounded-[28px] bg-ds-surface border border-ds-border p-5 sm:p-6"
  >
    <h2 className="font-bold text-ds-fg flex items-center gap-2 mb-4">
      <Icon className="w-5 h-5 text-ds-accent" /> {title}
    </h2>
    {children}
  </motion.section>
);

const inputCls =
  'w-full h-11 px-3.5 rounded-xl bg-ds-bg border border-ds-border text-sm text-ds-fg placeholder:text-ds-muted/70 focus:outline-none focus:border-ds-accent/60 focus:ring-4 focus:ring-ds-accent/10';

const Lbl: React.FC<{ label: string; children: React.ReactNode; className?: string }> = ({ label, children, className = '' }) => (
  <label className={`block ${className}`}>
    <span className="text-[13px] font-semibold text-ds-fg">{label}</span>
    <span className="block mt-1.5">{children}</span>
  </label>
);

type Toast = { kind: 'ok' | 'err'; text: string } | null;

export const ProfileView: React.FC<{
  user: StudentProfile;
  onResetProgress: () => void;
  /** Saqlangandan keyin: sozlamalar yopiladi, bosh sahifaga o'tiladi */
  onSaved: () => void;
  onClose: () => void;
}> = ({ user, onResetProgress, onSaved, onClose }) => {
  const { route } = useRouteStore();
  const [toast, setToast] = useState<Toast>(null);
  const show = (t: Toast) => {
    setToast(t);
    window.setTimeout(() => setToast(null), 2800);
  };

  /* --- Shaxsiy ma'lumotlar --- */
  const pick = (u: StudentProfile) => ({
    lastName: u.lastName,
    firstName: u.firstName,
    middleName: u.middleName,
    group: u.group,
    course: u.course,
    faculty: u.faculty,
    phone: u.phone,
    email: u.email,
    bio: u.bio,
  });
  const [form, setForm] = useState(() => pick(user));
  const dirty = JSON.stringify(form) !== JSON.stringify(pick(user));
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  // Saqlanmagan o'zgarishlar bilan sahifani yopishdan oldin ogohlantirish
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const lastNameRef = useRef<HTMLInputElement>(null);
  const firstNameRef = useRef<HTMLInputElement>(null);
  const [nameErr, setNameErr] = useState<{ last?: string; first?: string }>({});
  const save = () => {
    const err = {
      last: form.lastName.trim().length < 2 ? 'Familiyani kiriting — kamida 2 harf' : undefined,
      first: form.firstName.trim().length < 2 ? 'Ismni kiriting — kamida 2 harf' : undefined,
    };
    setNameErr(err);
    if (err.last || err.first) {
      // Birinchi xatoli maydonga fokus
      (err.last ? lastNameRef : firstNameRef).current?.focus();
      return;
    }
    updateProfile({ ...form, lastName: form.lastName.trim(), firstName: form.firstName.trim(), group: form.group.trim().toUpperCase() });
    onSaved();
  };

  /* --- Avatar --- */
  const fileRef = useRef<HTMLInputElement>(null);
  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      show({ kind: 'err', text: 'Faqat rasm fayli (JPG, PNG).' });
      return;
    }
    try {
      updateProfile({ avatar: await resizeAvatar(file) });
      show({ kind: 'ok', text: 'Rasm yangilandi' });
    } catch {
      show({ kind: 'err', text: 'Rasmni yuklab bo‘lmadi.' });
    }
  };

  /* --- Parol --- */
  const [pw, setPw] = useState({ old: '', next: '', confirm: '' });
  const [showPw, setShowPw] = useState(false);
  const [pwErr, setPwErr] = useState('');
  const savePw = async () => {
    if (pw.next.length < 8) return setPwErr('Yangi parol kamida 8 ta belgi bo‘lsin.');
    if (pw.next !== pw.confirm) return setPwErr('Yangi parollar mos emas.');
    const r = await changePassword(pw.old, pw.next);
    if (!r.ok) return setPwErr(r.error);
    setPw({ old: '', next: '', confirm: '' });
    setPwErr('');
    show({ kind: 'ok', text: 'Parol o‘zgartirildi' });
  };

  /* --- Sozlamalar --- */
  const [theme, setTheme] = useState<'light' | 'dark'>(() => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'));
  const applyTheme = (t: 'light' | 'dark') => {
    setTheme(t);
    window.dispatchEvent(new CustomEvent('epoligon-set-theme', { detail: t }));
  };
  const [muted, setMutedState] = useState(isMuted);

  const [confirm, setConfirm] = useState<null | 'reset' | 'delete' | 'restore'>(null);
  const [restoreFile, setRestoreFile] = useState<File | null>(null);
  const backupRef = useRef<HTMLInputElement>(null);
  const exportProgress = () => {
    const file = buildProgressFile(user.id, { lastName: user.lastName, firstName: user.firstName, middleName: user.middleName, group: user.group, login: user.login });
    const date = new Date().toISOString().slice(0, 10);
    downloadJson(`e-poligon-${user.lastName || 'talaba'}-${date}.json`.replace(/[^\w.-]+/g, '-'), file);
    show({ kind: 'ok', text: 'Progress faylga saqlandi' });
  };
  const doRestore = async () => {
    if (!restoreFile) return;
    const err = await restoreProgressFile(user.id, restoreFile);
    setRestoreFile(null);
    show(err ? { kind: 'err', text: err } : { kind: 'ok', text: 'Progress fayldan tiklandi' });
  };

  /* --- Statistika --- */
  const score = Math.max(0, 100 - route.violations.reduce((s, v) => s + v.cost, 0));
  const stagesDone = completedStages(route);
  const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
  const jd = new Date(user.createdAt);
  const joined = `${jd.getDate()}-${MONTHS[jd.getMonth()]}, ${jd.getFullYear()}`;

  return (
    <div className="space-y-5 pb-24">
      {/* Bosh karta */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        data-theme="dark"
        className="relative overflow-hidden rounded-[28px] p-6 sm:p-8 bg-[radial-gradient(ellipse_at_top_right,#1D4ED8_0%,#111C33_55%,#0B1220_100%)] text-white"
      >
        <motion.div className="absolute -right-24 -top-24 w-80 h-80 rounded-full bg-ds-accent/25 blur-3xl" animate={{ scale: [1, 1.15, 1] }} transition={{ duration: 6, repeat: Infinity }} />
        <button
          type="button"
          onClick={onClose}
          aria-label="Sozlamalarni yopish"
          title="Yopish"
          className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center cursor-pointer transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
        <div className="relative flex flex-col sm:flex-row sm:items-center gap-6 sm:pr-12">
          <div className="relative w-fit">
            <UserAvatar user={user} size="lg" className="ring-4 ring-white/15" />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              aria-label="Rasmni almashtirish"
              className="absolute bottom-0 right-0 w-10 h-10 rounded-full bg-ds-primary border-4 border-[#111C33] flex items-center justify-center hover:scale-110 transition-transform cursor-pointer"
            >
              <Camera className="w-4 h-4" />
            </button>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFile} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-mono tracking-widest text-cyan-200">TALABA PROFILI</div>
            <h1 className="text-3xl font-black tracking-tight mt-1 truncate">
              {user.lastName} {user.firstName}
            </h1>
            <div className="text-slate-300 text-sm mt-1">{user.middleName}</div>
            <div className="flex flex-wrap gap-2 mt-3 text-xs">
              <span className="px-2.5 py-1 rounded-full bg-white/10 border border-white/10 font-mono">{user.group}</span>
              <span className="px-2.5 py-1 rounded-full bg-white/10 border border-white/10">{user.course}-kurs</span>
              <span className="px-2.5 py-1 rounded-full bg-white/10 border border-white/10">{user.faculty}</span>
              <span className="px-2.5 py-1 rounded-full bg-white/10 border border-white/10">A’zo: {joined}</span>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:w-[320px]">
            {[
              { v: score, l: 'ball' },
              { v: `${stagesDone}/8`, l: 'bosqich' },
              { v: route.violations.length, l: 'xato' },
            ].map((s, i) => (
              <motion.div
                key={s.l}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.2 + i * 0.08, type: 'spring' }}
                className="rounded-2xl bg-white/10 border border-white/10 p-3 text-center"
              >
                <div className="text-2xl font-black tabular-nums">{s.v}</div>
                <div className="text-xs text-slate-300">{s.l}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.section>

      <div className="grid lg:grid-cols-[1.4fr_1fr] gap-5 items-start">
        <div className="space-y-5">
          <Card title="Shaxsiy ma’lumotlar" icon={User} delay={0.05}>
            <div className="grid sm:grid-cols-2 gap-4">
              <Lbl label="Familiya">
                <input ref={lastNameRef} name="lastName" value={form.lastName} onChange={(e) => set('lastName', e.target.value)} className={inputCls} autoComplete="family-name" aria-invalid={Boolean(nameErr.last)} aria-describedby={nameErr.last ? 'err-last' : undefined} />
                {nameErr.last && <span id="err-last" className="block text-xs text-ds-danger mt-1" aria-live="polite">{nameErr.last}</span>}
              </Lbl>
              <Lbl label="Ism">
                <input ref={firstNameRef} name="firstName" value={form.firstName} onChange={(e) => set('firstName', e.target.value)} className={inputCls} autoComplete="given-name" aria-invalid={Boolean(nameErr.first)} aria-describedby={nameErr.first ? 'err-first' : undefined} />
                {nameErr.first && <span id="err-first" className="block text-xs text-ds-danger mt-1" aria-live="polite">{nameErr.first}</span>}
              </Lbl>
              <Lbl label="Otasining ismi">
                <input name="middleName" value={form.middleName} onChange={(e) => set('middleName', e.target.value)} className={inputCls} autoComplete="additional-name" />
              </Lbl>
              <Lbl label="Telefon">
                <span className="relative block">
                  <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ds-muted" />
                  <input type="tel" inputMode="tel" name="phone" value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="+998 90 123 45 67…" className={`${inputCls} pl-10`} autoComplete="tel" />
                </span>
              </Lbl>
              <Lbl label="Email (aloqa uchun)" className="sm:col-span-2">
                <input type="email" name="email" value={form.email} onChange={(e) => set('email', e.target.value)} className={inputCls} autoComplete="email" spellCheck={false} />
                <span className="block text-xs text-ds-muted mt-1">Kirish logini o‘zgarmaydi: {user.login}</span>
              </Lbl>
              <Lbl label="O‘zim haqimda" className="sm:col-span-2">
                <textarea
                  value={form.bio}
                  onChange={(e) => set('bio', e.target.value.slice(0, 240))}
                  rows={3}
                  name="bio"
                  autoComplete="off"
                  placeholder="Masalan: kiberjinoyatlar tergoviga qiziqaman…"
                  className={`${inputCls} h-auto py-2.5 resize-none`}
                />
                <span className="block text-xs text-ds-muted text-right mt-1">{form.bio.length}/240</span>
              </Lbl>
            </div>
          </Card>

          <Card title="O‘qish joyi" icon={GraduationCap} delay={0.1}>
            <div className="grid sm:grid-cols-[1fr_140px] gap-4">
              <Lbl label="Guruh">
                <input name="group" value={form.group} onChange={(e) => set('group', e.target.value)} placeholder="HMQA-302…" autoComplete="off" spellCheck={false} className={`${inputCls} uppercase font-mono`} />
              </Lbl>
              <Lbl label="Kurs">
                <select name="course" value={form.course} onChange={(e) => set('course', Number(e.target.value))} className={`${inputCls} cursor-pointer`}>
                  {[1, 2, 3, 4, 5].map((c) => (
                    <option key={c} value={c}>{c}-kurs</option>
                  ))}
                </select>
              </Lbl>
              <Lbl label="Fakultet" className="sm:col-span-2">
                <select name="faculty" value={form.faculty} onChange={(e) => set('faculty', e.target.value)} className={`${inputCls} cursor-pointer`}>
                  {FACULTIES.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </Lbl>
            </div>
          </Card>

          <Card title="Xavfsizlik" icon={KeyRound} delay={0.15}>
            <div className="grid sm:grid-cols-3 gap-4">
              {(
                [
                  ['old', 'Joriy parol', 'current-password'],
                  ['next', 'Yangi parol', 'new-password'],
                  ['confirm', 'Yangisini tasdiqlang', 'new-password'],
                ] as const
              ).map(([k, l, ac]) => (
                <Lbl key={k} label={l}>
                  <input
                    type={showPw ? 'text' : 'password'}
                    value={pw[k]}
                    onChange={(e) => {
                      setPw((p) => ({ ...p, [k]: e.target.value }));
                      setPwErr('');
                    }}
                    name={k === 'old' ? 'current-password' : `new-password-${k}`}
                    autoComplete={ac}
                    className={inputCls}
                  />
                </Lbl>
              ))}
            </div>
            {pw.next && (
              <div className="grid grid-cols-4 gap-1 mt-3 max-w-xs">
                {[0, 1, 2, 3].map((k) => (
                  <span key={k} className={`h-1.5 rounded-full ${k < passwordScore(pw.next) ? (passwordScore(pw.next) >= 3 ? 'bg-ds-success' : 'bg-ds-warning') : 'bg-ds-border'}`} />
                ))}
              </div>
            )}
            {pwErr && <p className="text-sm text-ds-danger mt-3">{pwErr}</p>}
            <div className="flex flex-wrap items-center gap-3 mt-4">
              <button
                type="button"
                onClick={savePw}
                disabled={!pw.old || !pw.next}
                className="px-5 py-2.5 rounded-xl bg-ds-primary hover:bg-ds-primary-hover text-white text-sm font-bold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                Parolni o‘zgartirish
              </button>
              <button type="button" onClick={() => setShowPw((s) => !s)} className="inline-flex items-center gap-1.5 text-sm text-ds-muted hover:text-ds-fg cursor-pointer">
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />} {showPw ? 'Yashirish' : 'Ko‘rsatish'}
              </button>
            </div>
          </Card>
        </div>

        <div className="space-y-5">
          <Card title="Avatar" icon={Palette} delay={0.1}>
            <div className="flex items-center gap-4">
              <UserAvatar user={user} size="md" />
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => fileRef.current?.click()} className="px-3.5 py-2 rounded-xl border border-ds-border text-sm font-semibold text-ds-fg hover:border-ds-accent/60 cursor-pointer">
                  Rasm yuklash
                </button>
                {user.avatar && (
                  <button type="button" onClick={() => updateProfile({ avatar: null })} className="px-3.5 py-2 rounded-xl text-sm text-ds-muted hover:text-ds-danger cursor-pointer">
                    Olib tashlash
                  </button>
                )}
              </div>
            </div>
            <div className="text-[13px] font-semibold text-ds-fg mt-5 mb-2">Bosh harflar rangi</div>
            <div className="flex flex-wrap gap-2.5">
              {AVATAR_COLORS.map((c, i) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => updateProfile({ color: i })}
                  aria-label={`Rang ${i + 1}`}
                  aria-pressed={user.color === i}
                  className={`w-9 h-9 rounded-full bg-gradient-to-br ${c} cursor-pointer transition-transform hover:scale-110 ${user.color === i ? 'ring-4 ring-ds-accent/50 scale-110' : ''}`}
                />
              ))}
            </div>
          </Card>

          <Card title="Sozlamalar" icon={Settings2} delay={0.15}>
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-ds-fg">Mavzu</div>
                  <div className="text-xs text-ds-muted">Interfeys ko‘rinishi</div>
                </div>
                <div className="grid grid-cols-2 p-1 rounded-xl bg-ds-bg border border-ds-border">
                  {(['light', 'dark'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => applyTheme(t)}
                      aria-pressed={theme === t}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${theme === t ? 'bg-ds-primary text-white' : 'text-ds-muted hover:text-ds-fg'}`}
                    >
                      {t === 'light' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                      {t === 'light' ? 'Yorug‘' : 'Qorong‘i'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-ds-fg">Ovoz effektlari</div>
                  <div className="text-xs text-ds-muted">Sirena, xato va topilma ovozlari</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={!muted}
                  onClick={() => {
                    setMuted(!muted);
                    setMutedState(!muted);
                  }}
                  className={`relative w-14 h-8 rounded-full transition-colors cursor-pointer ${muted ? 'bg-ds-border' : 'bg-ds-success'}`}
                >
                  <motion.span layout className={`absolute top-1 w-6 h-6 rounded-full bg-white flex items-center justify-center ${muted ? 'left-1' : 'left-7'}`}>
                    {muted ? <VolumeX className="w-3.5 h-3.5 text-slate-500" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-600" />}
                  </motion.span>
                </button>
              </div>
            </div>
          </Card>

          <Card title="Zaxira nusxa" icon={HardDrive} delay={0.18}>
            <p className="text-[13px] text-ds-muted mb-3">Natijalar shu brauzerda saqlanadi. Boshqa kompyuterga o‘tish yoki o‘qituvchiga topshirish uchun faylga saqlang.</p>
            <div className="space-y-2">
              <button type="button" onClick={exportProgress} className="w-full inline-flex items-center gap-3 px-4 py-3 rounded-2xl border border-ds-border text-sm font-semibold text-ds-fg hover:bg-ds-surface-2 cursor-pointer">
                <Download className="w-4 h-4 text-ds-accent" /> Progressni faylga saqlash
              </button>
              <button type="button" onClick={() => backupRef.current?.click()} className="w-full inline-flex items-center gap-3 px-4 py-3 rounded-2xl border border-ds-border text-sm font-semibold text-ds-fg hover:bg-ds-surface-2 cursor-pointer">
                <Upload className="w-4 h-4 text-ds-accent" /> Fayldan tiklash
              </button>
              <input
                ref={backupRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) {
                    setRestoreFile(f);
                    setConfirm('restore');
                  }
                }}
              />
            </div>
          </Card>

          <Card title="Hisob" icon={Trophy} delay={0.2}>
            <div className="space-y-2">
              <button type="button" onClick={logout} className="w-full inline-flex items-center gap-3 px-4 py-3 rounded-2xl border border-ds-border text-sm font-semibold text-ds-fg hover:bg-ds-surface-2 cursor-pointer">
                <LogOut className="w-4 h-4 text-ds-accent" /> Tizimdan chiqish
              </button>
              <button type="button" onClick={() => setConfirm('reset')} className="w-full inline-flex items-center gap-3 px-4 py-3 rounded-2xl border border-ds-border text-sm font-semibold text-ds-fg hover:bg-ds-surface-2 cursor-pointer">
                <AlertTriangle className="w-4 h-4 text-ds-warning" /> Natijalarni nolga tushirish
              </button>
              <button type="button" onClick={() => setConfirm('delete')} className="w-full inline-flex items-center gap-3 px-4 py-3 rounded-2xl border border-ds-danger/30 text-sm font-semibold text-ds-danger hover:bg-ds-danger/10 cursor-pointer">
                <Trash2 className="w-4 h-4" /> Hisobni o‘chirish
              </button>
            </div>
          </Card>
        </div>
      </div>

      {/* Saqlash paneli */}
      <AnimatePresence>
        {dirty && (
          <motion.div
            initial={{ y: 90, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 90, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 28 }}
            role="region"
            aria-label="Saqlanmagan o‘zgarishlar"
            className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-40 flex items-center gap-3 pl-5 pr-2 py-2 rounded-2xl bg-ds-surface border border-ds-border shadow-2xl"
          >
            <span className="text-sm text-ds-fg">Saqlanmagan o‘zgarishlar bor</span>
            <button type="button" onClick={() => setForm(pick(user))} className="px-3 py-2 rounded-xl text-sm text-ds-muted hover:text-ds-fg cursor-pointer">
              Bekor qilish
            </button>
            <button type="button" onClick={save} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-ds-primary hover:bg-ds-primary-hover text-white text-sm font-bold cursor-pointer">
              <Save className="w-4 h-4" /> Profilni saqlash
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bildirishnoma */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed top-20 right-5 z-50 inline-flex items-center gap-2 px-4 py-3 rounded-2xl text-sm font-semibold shadow-2xl ${toast.kind === 'ok' ? 'bg-ds-success text-white' : 'bg-ds-danger text-white'}`}
            role="status"
            aria-live="polite"
          >
            {toast.kind === 'ok' ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
            {toast.text}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tasdiqlash */}
      <AnimatePresence>
        {confirm && (
          <motion.div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overscroll-contain" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true">
            <motion.div initial={{ scale: 0.92, y: 20 }} animate={{ scale: 1, y: 0 }} className="w-full max-w-sm rounded-[28px] bg-ds-surface border border-ds-border p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="font-bold text-ds-fg text-lg">{confirm === 'delete' ? 'Hisobni o‘chirasizmi?' : confirm === 'restore' ? 'Progress fayldan tiklansinmi?' : 'Natijalarni o‘chirasizmi?'}</div>
                <button type="button" onClick={() => setConfirm(null)} aria-label="Yopish" className="text-ds-muted hover:text-ds-fg cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-sm text-ds-muted">
                {confirm === 'delete'
                  ? 'Profil shu qurilmadan butunlay o‘chiriladi va siz tizimdan chiqasiz. Buni qaytarib bo‘lmaydi.'
                  : confirm === 'restore'
                  ? `Joriy progress «${restoreFile?.name ?? ''}» faylidagi bilan almashtiriladi.`
                  : 'Ish maydoni va amaliyotdagi barcha natijalar, ball va xatolar o‘chiriladi. Profil saqlanib qoladi.'}
              </p>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setConfirm(null)} className="px-4 py-2 rounded-xl border border-ds-border text-ds-fg text-sm cursor-pointer">
                  Bekor qilish
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (confirm === 'restore') {
                      void doRestore();
                    } else if (confirm === 'delete') {
                      onResetProgress();
                      removeUserData(user.id);
                      deleteAccount();
                    } else {
                      onResetProgress();
                      show({ kind: 'ok', text: 'Natijalar tozalandi' });
                    }
                    setConfirm(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-ds-danger text-white text-sm font-semibold cursor-pointer"
                >
                  {confirm === 'delete' ? 'Ha, o‘chirish' : confirm === 'restore' ? 'Ha, tiklash' : 'Ha, tozalash'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
