// Kirish va ro'yxatdan o'tish sahifasi.
import React, { useRef, useState } from 'react';
import { AnimatePresence, motion, useAnimationControls } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Fingerprint,
  GraduationCap,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Scale,
  ShieldCheck,
  Siren,
  Sparkles,
  User,
  Users,
} from 'lucide-react';
import { EPoligonLogo } from '../EPoligonLogo';
import { FACULTIES, login, loginDemo, passwordScore, register } from '../../auth/authStore';

type Mode = 'login' | 'register';

const FEATURES = [
  { icon: Siren, title: '102 xabaridan sud hukmigacha', text: 'Haqiqiy jinoyat ishi bo‘yicha bosqichma-bosqich marshrut' },
  { icon: Fingerprint, title: 'Real suratlardagi voqea joyi', text: 'Izlarni toping, suratga oling, to‘g‘ri qadoqlang' },
  { icon: Scale, title: 'Har xatoga — JPK moddasi', text: 'Prokuror va sud nazoratini AI bajaradi' },
];

export const AuthScreen: React.FC = () => {
  const [mode, setMode] = useState<Mode>('login');
  const [demoBusy, setDemoBusy] = useState(false);

  return (
    <div data-theme="dark" className="min-h-screen grid lg:grid-cols-[1.05fr_1fr] bg-ds-bg text-ds-fg">
      {/* Chap: brend paneli */}
      <aside className="relative hidden lg:flex flex-col justify-between overflow-hidden p-12 bg-[radial-gradient(ellipse_at_top_left,#1E3A8A_0%,#0B1530_50%,#070B14_100%)]">
        <motion.div
          className="absolute inset-0 opacity-[0.08] bg-[linear-gradient(rgba(255,255,255,1)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,1)_1px,transparent_1px)] bg-[size:48px_48px]"
          animate={{ backgroundPosition: ['0px 0px', '48px 48px'] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
        />
        <motion.div
          className="absolute -right-32 top-1/3 w-[420px] h-[420px] rounded-full bg-ds-accent/20 blur-[100px]"
          animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0.9, 0.5] }}
          transition={{ duration: 6, repeat: Infinity }}
        />
        <motion.div
          className="absolute -left-20 bottom-0 w-[360px] h-[360px] rounded-full bg-ds-accent-2/20 blur-[100px]"
          animate={{ scale: [1.1, 0.9, 1.1] }}
          transition={{ duration: 7, repeat: Infinity }}
        />

        <motion.div className="relative flex items-center gap-4" initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }}>
          <EPoligonLogo size="lg" />
          <div>
            <div className="text-2xl font-black tracking-tight text-white">E-Poligon</div>
            <div className="text-sm text-blue-200">Virtual tergov poligoni · HMQA</div>
          </div>
        </motion.div>

        <div className="relative">
          <motion.h1
            className="text-5xl font-black leading-[1.05] tracking-tight text-white"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            Tergovchi bo‘lishni
            <br />
            <span className="bg-gradient-to-r from-cyan-300 to-blue-400 bg-clip-text text-transparent">xavfsiz muhitda</span> o‘rganing
          </motion.h1>
          <ul className="mt-10 space-y-5">
            {FEATURES.map((f, i) => (
              <motion.li
                key={f.title}
                className="flex gap-4"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.25 + i * 0.1 }}
              >
                <span className="w-11 h-11 shrink-0 rounded-2xl bg-white/10 border border-white/10 flex items-center justify-center">
                  <f.icon className="w-5 h-5 text-cyan-300" />
                </span>
                <div>
                  <div className="font-bold text-white">{f.title}</div>
                  <div className="text-sm text-slate-300">{f.text}</div>
                </div>
              </motion.li>
            ))}
          </ul>
        </div>

        <div className="relative text-xs text-slate-400">O‘quv trenajyori: barcha ishlar o‘ylab topilgan, real tizimlarga ulanmagan.</div>
      </aside>

      {/* O'ng: forma */}
      <main className="flex items-center justify-center p-5 sm:p-10">
        <div className="w-full max-w-[460px]">
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <EPoligonLogo size="md" />
            <div>
              <div className="text-xl font-black">E-Poligon</div>
              <div className="text-xs text-ds-muted">Virtual tergov poligoni · HMQA</div>
            </div>
          </div>

          <div className="relative grid grid-cols-2 p-1 rounded-2xl bg-ds-surface border border-ds-border mb-7" role="tablist">
            {(['login', 'register'] as Mode[]).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => setMode(m)}
                className={`relative z-10 py-2.5 rounded-xl text-sm font-bold transition-colors cursor-pointer ${mode === m ? 'text-white' : 'text-ds-muted hover:text-ds-fg'}`}
              >
                {mode === m && (
                  <motion.span layoutId="auth-tab" className="absolute inset-0 -z-10 rounded-xl bg-gradient-to-r from-ds-primary to-[#0EA5E9]" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />
                )}
                {m === 'login' ? 'Kirish' : 'Ro‘yxatdan o‘tish'}
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={mode}
              initial={{ opacity: 0, x: mode === 'login' ? -24 : 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: mode === 'login' ? 24 : -24 }}
              transition={{ duration: 0.25 }}
            >
              {mode === 'login' ? <LoginForm onSwitch={() => setMode('register')} /> : <RegisterForm onSwitch={() => setMode('login')} />}
            </motion.div>
          </AnimatePresence>

          <div className="flex items-center gap-3 my-6 text-xs text-ds-muted">
            <span className="flex-1 h-px bg-ds-border" /> yoki <span className="flex-1 h-px bg-ds-border" />
          </div>
          <button
            type="button"
            disabled={demoBusy}
            onClick={async () => {
              setDemoBusy(true);
              await loginDemo();
            }}
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-2xl border border-ds-border bg-ds-surface hover:border-ds-accent/60 text-sm font-semibold cursor-pointer disabled:opacity-60"
          >
            {demoBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-ds-accent" />}
            {demoBusy ? 'Kirilmoqda…' : 'Demo-hisob bilan kirish'}
          </button>
          <p className="text-[11px] text-ds-muted text-center mt-3 leading-snug">
            Hisoblar faqat shu qurilmadagi brauzerda saqlanadi — bu o‘quv trenajyori.
          </p>
        </div>
      </main>
    </div>
  );
};

/* ---------------- Umumiy maydonlar ---------------- */

const Field: React.FC<{
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  error?: string;
  children: React.ReactNode;
}> = ({ label, icon: Icon, error, children }) => (
  <label className="block">
    <span className="text-[13px] font-semibold text-ds-fg">{label}</span>
    <span className="relative block mt-1.5">
      {Icon && <Icon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ds-muted pointer-events-none" />}
      {children}
    </span>
    <AnimatePresence>
      {error && (
        <motion.span
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="flex items-center gap-1 text-xs text-ds-danger mt-1"
          aria-live="polite"
        >
          <AlertCircle className="w-3.5 h-3.5" /> {error}
        </motion.span>
      )}
    </AnimatePresence>
  </label>
);

const inputCls = (hasIcon: boolean, error?: string) =>
  `w-full h-12 ${hasIcon ? 'pl-10' : 'pl-3.5'} pr-3.5 rounded-xl bg-ds-surface border text-sm text-ds-fg placeholder:text-ds-muted/70 focus:outline-none focus:ring-4 transition-colors ${
    error ? 'border-ds-danger/60 focus:ring-ds-danger/10' : 'border-ds-border focus:border-ds-accent/60 focus:ring-ds-accent/10'
  }`;

const PasswordInput: React.FC<{
  name: string;
  inputRef?: React.Ref<HTMLInputElement>;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  error?: string;
  autoComplete: string;
}> = ({ name, inputRef, value, onChange, placeholder, error, autoComplete }) => {
  const [show, setShow] = useState(false);
  return (
    <>
      <input
        ref={inputRef}
        name={name}
        type={show ? 'text' : 'password'}
        spellCheck={false}
        aria-invalid={Boolean(error)}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className={`${inputCls(true, error)} pr-11`}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? 'Parolni yashirish' : 'Parolni ko‘rsatish'}
        className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-ds-muted hover:text-ds-fg cursor-pointer"
      >
        {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </>
  );
};

const SubmitButton: React.FC<{ busy: boolean; children: React.ReactNode }> = ({ busy, children }) => (
  <motion.button
    type="submit"
    disabled={busy}
    whileTap={{ scale: 0.98 }}
    className="w-full inline-flex items-center justify-center gap-2 h-12 rounded-2xl bg-gradient-to-r from-ds-primary to-[#0EA5E9] text-white font-bold shadow-[0_12px_32px_-12px_rgba(37,99,235,0.9)] cursor-pointer disabled:opacity-70"
  >
    {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : children}
  </motion.button>
);

/* ---------------- Kirish ---------------- */

const LoginForm: React.FC<{ onSwitch: () => void }> = ({ onSwitch }) => {
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  // Xatoda forma silkinadi — qayta yaratilmaydi, shuning uchun fokus saqlanadi
  const controls = useAnimationControls();
  const shake = () => void controls.start({ x: [0, -10, 10, -6, 6, 0], transition: { duration: 0.4 } });
  const [forgot, setForgot] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const pwRef = useRef<HTMLInputElement>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !pw) {
      setError('Email va parolni kiriting.');
      (email.trim() ? pwRef : emailRef).current?.focus();
      shake();
      return;
    }
    setBusy(true);
    const r = await login(email, pw);
    if (!r.ok) {
      setBusy(false);
      setError(`${r.error} Tekshirib qayta kiriting yoki «Ro‘yxatdan o‘tish» orqali yangi hisob oching.`);
      shake();
      pwRef.current?.select();
    }
  };

  return (
    <motion.form onSubmit={submit} animate={controls} className="space-y-4" noValidate>
      <div>
        <h2 className="text-3xl font-black tracking-tight">Xush kelibsiz</h2>
        <p className="text-sm text-ds-muted mt-1">Kursant hisobingizga kiring va tergovni davom ettiring.</p>
      </div>
      <Field label="Email" icon={Mail}>
        <input ref={emailRef} type="email" name="email" inputMode="email" spellCheck={false} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ism@hmqa.uz…" autoComplete="username" className={inputCls(true)} />
      </Field>
      <Field label="Parol" icon={Lock}>
        <PasswordInput inputRef={pwRef} name="password" value={pw} onChange={setPw} placeholder="Parolingiz…" autoComplete="current-password" />
      </Field>
      <div className="flex justify-end -mt-1">
        <button type="button" onClick={() => setForgot((f) => !f)} className="text-xs text-ds-link hover:underline cursor-pointer">
          Parolni unutdingizmi?
        </button>
      </div>
      <AnimatePresence>
        {forgot && (
          <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="text-xs text-ds-muted rounded-xl bg-ds-surface border border-ds-border p-3">
            Parolni tiklash uchun guruh o‘qituvchisiga murojaat qiling yoki shu qurilmada yangi hisob oching.
          </motion.p>
        )}
      </AnimatePresence>
      {error && (
        <div className="flex items-center gap-2 text-sm text-ds-danger rounded-xl bg-ds-danger/10 border border-ds-danger/30 px-3 py-2.5" role="alert">
          <AlertCircle className="w-4 h-4 shrink-0" /> {error}
        </div>
      )}
      <SubmitButton busy={busy}>
        Kirish <ArrowRight className="w-4 h-4" />
      </SubmitButton>
      <p className="text-sm text-ds-muted text-center">
        Hisobingiz yo‘qmi?{' '}
        <button type="button" onClick={onSwitch} className="text-ds-link font-semibold hover:underline cursor-pointer">
          Ro‘yxatdan o‘ting
        </button>
      </p>
    </motion.form>
  );
};

/* ---------------- Ro'yxatdan o'tish ---------------- */

const STRENGTH = [
  { label: 'Juda kuchsiz', cls: 'bg-ds-danger' },
  { label: 'Kuchsiz', cls: 'bg-ds-danger' },
  { label: 'O‘rtacha', cls: 'bg-ds-warning' },
  { label: 'Yaxshi', cls: 'bg-ds-success' },
  { label: 'Kuchli', cls: 'bg-ds-success' },
];

const RegisterForm: React.FC<{ onSwitch: () => void }> = ({ onSwitch }) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [f, setF] = useState({
    lastName: '',
    firstName: '',
    middleName: '',
    group: '',
    course: 1,
    faculty: FACULTIES[0],
    email: '',
    password: '',
    confirm: '',
    agree: false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  // Xato chiqqanda — birinchi xatoli maydonga fokus
  const focusFirstError = (e: Record<string, string>) => {
    const first = Object.keys(e).find((k) => e[k]);
    if (!first) return;
    window.requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus());
  };
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => {
    setF((p) => ({ ...p, [k]: v }));
    setErrors((e) => ({ ...e, [k]: '' }));
  };
  const score = passwordScore(f.password);

  const validate1 = () => {
    const e: Record<string, string> = {};
    if (f.lastName.trim().length < 2) e.lastName = 'Familiyani kiriting';
    if (f.firstName.trim().length < 2) e.firstName = 'Ismni kiriting';
    if (!f.group.trim()) e.group = 'Guruhni kiriting (masalan, HMQA-302)';
    setErrors(e);
    focusFirstError(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (step === 1) {
      if (validate1()) setStep(2);
      return;
    }
    const e: Record<string, string> = {};
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) e.email = 'Email noto‘g‘ri — masalan: ism@hmqa.uz';
    if (f.password.length < 8) e.password = 'Kamida 8 ta belgi kiriting — harf va raqam aralashtiring';
    if (f.confirm !== f.password) e.confirm = 'Parollar mos emas — ikkala maydonga bir xil parol yozing';
    if (!f.agree) e.agree = 'Qoidalarga rozilik bering';
    setErrors(e);
    if (Object.keys(e).length) {
      focusFirstError(e);
      return;
    }
    setBusy(true);
    const r = await register(f);
    if (!r.ok) {
      setBusy(false);
      setErrors({ [r.field]: r.error });
      focusFirstError({ [r.field]: r.error });
    }
  };

  return (
    <form ref={formRef} onSubmit={submit} className="space-y-4" noValidate>
      <div>
        <h2 className="text-3xl font-black tracking-tight">Yangi kursant</h2>
        <p className="text-sm text-ds-muted mt-1">Hisob yarating — natijalaringiz va reytingingiz saqlanadi.</p>
      </div>

      {/* Qadamlar */}
      <div className="flex items-center gap-2 text-xs font-semibold">
        {[
          { n: 1, t: 'Shaxsiy ma’lumot', icon: User },
          { n: 2, t: 'Hisob', icon: KeyRound },
        ].map((s, i) => (
          <React.Fragment key={s.n}>
            {i > 0 && <span className={`flex-1 h-0.5 rounded-full ${step >= 2 ? 'bg-ds-accent' : 'bg-ds-border'}`} />}
            <button
              type="button"
              onClick={() => (s.n === 1 ? setStep(1) : validate1() && setStep(2))}
              className={`inline-flex items-center gap-2 cursor-pointer ${step === s.n ? 'text-ds-fg' : 'text-ds-muted'}`}
            >
              <span className={`w-7 h-7 rounded-full flex items-center justify-center ${step > s.n ? 'bg-ds-success text-white' : step === s.n ? 'bg-ds-primary text-white' : 'bg-ds-surface border border-ds-border'}`}>
                {step > s.n ? <CheckCircle2 className="w-4 h-4" /> : <s.icon className="w-3.5 h-3.5" />}
              </span>
              {s.t}
            </button>
          </React.Fragment>
        ))}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {step === 1 ? (
          <motion.div key="s1" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Familiya" error={errors.lastName}>
                <input name="lastName" value={f.lastName} onChange={(e) => set('lastName', e.target.value)} placeholder="Qodirov…" aria-invalid={Boolean(errors.lastName)} autoComplete="family-name" className={inputCls(false, errors.lastName)} />
              </Field>
              <Field label="Ism" error={errors.firstName}>
                <input name="firstName" value={f.firstName} onChange={(e) => set('firstName', e.target.value)} placeholder="Temur…" aria-invalid={Boolean(errors.firstName)} autoComplete="given-name" className={inputCls(false, errors.firstName)} />
              </Field>
            </div>
            <Field label="Otasining ismi (ixtiyoriy)">
              <input name="middleName" value={f.middleName} onChange={(e) => set('middleName', e.target.value)} placeholder="Baxtiyorovich…" autoComplete="additional-name" className={inputCls(false)} />
            </Field>
            <div className="grid grid-cols-[1fr_120px] gap-3">
              <Field label="Guruh" icon={Users} error={errors.group}>
                <input name="group" autoComplete="off" spellCheck={false} aria-invalid={Boolean(errors.group)} value={f.group} onChange={(e) => set('group', e.target.value)} placeholder="HMQA-302…" className={`${inputCls(true, errors.group)} uppercase`} />
              </Field>
              <Field label="Kurs">
                <select name="course" value={f.course} onChange={(e) => set('course', Number(e.target.value))} className={`${inputCls(false)} cursor-pointer`}>
                  {[1, 2, 3, 4, 5].map((c) => (
                    <option key={c} value={c}>{c}-kurs</option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Fakultet" icon={GraduationCap}>
              <select name="faculty" value={f.faculty} onChange={(e) => set('faculty', e.target.value)} className={`${inputCls(true)} cursor-pointer`}>
                {FACULTIES.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </Field>
            <SubmitButton busy={false}>
              Davom etish <ArrowRight className="w-4 h-4" />
            </SubmitButton>
          </motion.div>
        ) : (
          <motion.div key="s2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="space-y-4">
            <Field label="Email" icon={Mail} error={errors.email}>
              <input type="email" name="email" inputMode="email" spellCheck={false} aria-invalid={Boolean(errors.email)} value={f.email} onChange={(e) => set('email', e.target.value)} placeholder="ism@hmqa.uz…" autoComplete="email" className={inputCls(true, errors.email)} />
            </Field>
            <Field label="Parol" icon={Lock} error={errors.password}>
              <PasswordInput name="password" value={f.password} onChange={(v) => set('password', v)} placeholder="Kamida 8 ta belgi…" error={errors.password} autoComplete="new-password" />
            </Field>
            {f.password && (
              <div className="-mt-2">
                <div className="grid grid-cols-4 gap-1">
                  {[0, 1, 2, 3].map((k) => (
                    <motion.span
                      key={k}
                      className={`h-1.5 rounded-full ${k < score ? STRENGTH[score].cls : 'bg-ds-border'}`}
                      initial={false}
                      animate={{ scaleX: k < score ? 1 : 0.92 }}
                    />
                  ))}
                </div>
                <div className="text-[11px] text-ds-muted mt-1">Parol: {STRENGTH[score].label}</div>
              </div>
            )}
            <Field label="Parolni tasdiqlang" icon={ShieldCheck} error={errors.confirm}>
              <PasswordInput name="confirm" value={f.confirm} onChange={(v) => set('confirm', v)} placeholder="Parolni qayta kiriting…" error={errors.confirm} autoComplete="new-password" />
            </Field>
            <label className="flex items-start gap-2.5 text-sm text-ds-muted cursor-pointer">
              <input type="checkbox" name="agree" checked={f.agree} onChange={(e) => set('agree', e.target.checked)} className="mt-0.5 w-4 h-4 accent-[var(--ds-primary)] cursor-pointer" />
              <span>
                O‘quv trenajyori qoidalariga roziman: barcha ishlar o‘ylab topilgan va faqat ta’lim maqsadida.
                {errors.agree && <span className="block text-xs text-ds-danger mt-0.5">{errors.agree}</span>}
              </span>
            </label>
            <div className="grid grid-cols-[auto_1fr] gap-3">
              <button type="button" onClick={() => setStep(1)} className="h-12 px-5 rounded-2xl border border-ds-border text-sm font-semibold text-ds-fg cursor-pointer hover:bg-ds-surface">
                Orqaga
              </button>
              <SubmitButton busy={busy}>
                Hisob yaratish <CheckCircle2 className="w-4 h-4" />
              </SubmitButton>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <p className="text-sm text-ds-muted text-center">
        Hisobingiz bormi?{' '}
        <button type="button" onClick={onSwitch} className="text-ds-link font-semibold hover:underline cursor-pointer">
          Kirish
        </button>
      </p>
    </form>
  );
};
