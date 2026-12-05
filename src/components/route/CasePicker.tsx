// Boshlashdan oldin ko'rib chiqiladigan jinoyatni (ssenariyni) tanlash ekrani.
import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { READY_STAGES, ROUTE_STAGES } from './routeStore';
import {
  ArrowRight,
  BadgeDollarSign,
  Car,
  Clock3,
  Fingerprint,
  Hammer,
  Home,
  Layers,
  Lock,
  type LucideIcon,
  ShoppingBag,
  Skull,
  Sparkles,
} from 'lucide-react';

type Status = 'ready' | 'soon' | 'dev';

interface CaseCard {
  id: string;
  article: string;
  title: string;
  plot: string;
  level: 'Boshlang‘ich' | 'O‘rta' | 'Murakkab';
  focus: string;
  icon: LucideIcon;
  status: Status;
  note?: string;
}

export const CASES: CaseCard[] = [
  {
    id: 'jk164',
    article: 'JK 164-modda',
    title: 'Bosqinchilik',
    plot: 'Tunda xususiy uyga bostirib kirildi: uy egasi pichoq bilan yaralangan, seyf va zargarlik buyumlari olib ketilgan. 102 ga qo‘shni qo‘ng‘iroq qildi.',
    level: 'O‘rta',
    focus: 'Voqea joyini ko‘zdan kechirish, izlar, ekspertizalar',
    icon: Home,
    status: 'ready',
  },
  {
    id: 'jk169',
    article: 'JK 169-modda',
    title: 'O‘g‘rilik',
    plot: 'Ish vaqtida do‘kon omboridan qimmatbaho texnika yashirincha olib ketilgan. Kamera yozuvlari va xodimlar ko‘rsatmalari.',
    level: 'Boshlang‘ich',
    focus: 'Videoyozuv, guvohlar, inventarizatsiya',
    icon: ShoppingBag,
    status: 'soon',
  },
  {
    id: 'jk166',
    article: 'JK 166-modda',
    title: 'Talonchilik',
    plot: 'Bekatda yo‘lovchining sumkasi ochiqdan-ochiq tortib olindi. Gumonlanuvchi skuterda qochib ketgan.',
    level: 'O‘rta',
    focus: 'Tezkor qidiruv, tanib olish, shaxsni aniqlash',
    icon: Hammer,
    status: 'soon',
  },
  {
    id: 'jk168',
    article: 'JK 168-modda',
    title: 'Firibgarlik (kiber)',
    plot: 'Pensionerga “bank xodimi” qo‘ng‘iroq qilib, karta ma’lumotlarini oldi. Hisobdan pul bir necha kartaga o‘tkazilgan.',
    level: 'O‘rta',
    focus: 'Raqamli dalillar, bank so‘rovlari, telefon',
    icon: BadgeDollarSign,
    status: 'soon',
  },
  {
    id: 'jk266',
    article: 'JK 266-modda',
    title: 'Yo‘l-transport hodisasi',
    plot: 'Piyodalar o‘tish joyida avtomobil odamni urib yubordi va joyidan qochdi. Yo‘lda tormoz izi va fara siniqlari qolgan.',
    level: 'O‘rta',
    focus: 'YTH sxemasi, avtotexnik ekspertiza',
    icon: Car,
    status: 'dev',
    note: '2027-yil bahori',
  },
  {
    id: 'jk97',
    article: 'JK 97-modda',
    title: 'Qasddan odam o‘ldirish',
    plot: 'Ko‘p qavatli uy yerto‘lasidan murda topildi. Shaxsi noma’lum, jarohat izlari bor.',
    level: 'Murakkab',
    focus: 'Murdani ko‘zdan kechirish, sud-tibbiy ekspertiza',
    icon: Skull,
    status: 'dev',
    note: 'Ssenariy yozilmoqda',
  },
];

const LEVEL_TONE: Record<CaseCard['level'], string> = {
  'Boshlang‘ich': 'text-ds-success bg-ds-success/10',
  'O‘rta': 'text-ds-warning bg-ds-warning/10',
  Murakkab: 'text-ds-danger bg-ds-danger/10',
};

const STATUS_LABEL: Record<Exclude<Status, 'ready'>, string> = {
  soon: 'Tez orada',
  dev: 'Ishlab chiqilmoqda',
};

export const CasePicker: React.FC<{ onPick: (id: string) => void }> = ({ onPick }) => {
  const [nudge, setNudge] = useState<string | null>(null);
  const featured = CASES.find((c) => c.status === 'ready')!;
  const rest = CASES.filter((c) => c.status !== 'ready');
  const still = useReducedMotion();

  return (
    <div className="space-y-5">
      <motion.header initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        <div className="text-xs font-mono tracking-widest text-ds-accent">ISH MAYDONI · JINOYATNI TANLASH</div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-ds-fg mt-1">Qaysi jinoyatni ko‘rib chiqasiz?</h1>
        <p className="text-sm text-ds-muted mt-1 max-w-2xl">102 xabaridan sud hukmigacha to‘liq marshrut. Ball va xatolar har bir jinoyat bo‘yicha alohida saqlanadi.</p>
      </motion.header>

      {/* Faol ish */}
      <motion.article
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.55, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
        data-theme="dark"
        className="group relative overflow-hidden rounded-[28px] bg-[#070B14] ring-1 ring-white/10"
      >
        {/* Jonli fon: 360° panorama sekin aylanadi (kamera buriladi) */}
        <motion.div
          aria-hidden="true"
          className="absolute inset-0 bg-cover"
          style={{ backgroundImage: 'url(/scene/razboy/360/hovli.jpg)', backgroundSize: 'auto 135%', backgroundPosition: '0% 50%' }}
          animate={still ? undefined : { backgroundPosition: ['0% 50%', '100% 50%'] }}
          transition={{ duration: 90, ease: 'linear', repeat: Infinity, repeatType: 'mirror' }}
        />
        <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(95deg,rgba(7,11,20,0.97)_0%,rgba(7,11,20,0.88)_38%,rgba(7,11,20,0.45)_70%,rgba(7,11,20,0.25)_100%)]" />
        {/* Nurli dog'lar */}
        <motion.div
          aria-hidden="true"
          className="absolute -left-20 -bottom-28 w-96 h-96 rounded-full bg-ds-primary/30 blur-3xl"
          animate={still ? undefined : { x: [0, 60, 0], y: [0, -30, 0], opacity: [0.55, 0.85, 0.55] }}
          transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          aria-hidden="true"
          className="absolute right-[18%] -top-32 w-80 h-80 rounded-full bg-ds-accent/25 blur-3xl"
          animate={still ? undefined : { x: [0, -50, 0], y: [0, 40, 0], opacity: [0.5, 0.9, 0.5] }}
          transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          aria-hidden="true"
          className="absolute -right-16 bottom-0 w-72 h-72 rounded-full bg-ds-accent-2/25 blur-3xl"
          animate={still ? undefined : { x: [0, -40, 0], opacity: [0.4, 0.75, 0.4] }}
          transition={{ duration: 13, repeat: Infinity, ease: 'easeInOut' }}
        />
        {/* Nozik to'r va skaner chizig'i */}
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(rgba(255,255,255,1)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,1)_1px,transparent_1px)] [background-size:32px_32px] [mask-image:linear-gradient(90deg,transparent,black_55%,black)]"
        />
        {!still && (
          <motion.div
            aria-hidden="true"
            className="absolute inset-y-0 w-40 bg-[linear-gradient(90deg,transparent,rgba(0,194,255,0.12),transparent)]"
            initial={{ left: '-15%' }}
            animate={{ left: ['-15%', '110%'] }}
            transition={{ duration: 6, repeat: Infinity, repeatDelay: 3, ease: 'easeInOut' }}
          />
        )}

        <div className="relative p-5 sm:p-6 grid md:grid-cols-[1fr_auto] items-end gap-5">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold px-2 py-0.5 rounded-full bg-ds-success/90 text-white">
                <span className="relative flex w-1.5 h-1.5">
                  <span className="absolute inset-0 rounded-full bg-white animate-ping opacity-75" />
                  <span className="relative w-1.5 h-1.5 rounded-full bg-white" />
                </span>
                Mavjud
              </span>
              <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-white/10 text-cyan-200 backdrop-blur">{featured.article}</span>
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${LEVEL_TONE[featured.level]}`}>{featured.level}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white mt-2.5 flex items-center gap-2.5">
              <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-ds-primary to-ds-accent flex items-center justify-center shadow-[0_0_26px_rgba(0,194,255,0.45)]">
                <featured.icon className="w-5 h-5 text-white" />
              </span>
              {featured.title}
            </h2>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed max-w-xl">{featured.plot}</p>
            <div className="flex flex-wrap gap-1.5 mt-3 text-xs text-slate-200">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/8 border border-white/10 backdrop-blur"><Layers className="w-3.5 h-3.5 text-ds-accent" /> {ROUTE_STAGES.length} bosqich · {READY_STAGES.length} tayyor</span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/8 border border-white/10 backdrop-blur"><Clock3 className="w-3.5 h-3.5 text-ds-accent" /> ~40 daq</span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/8 border border-white/10 backdrop-blur"><Fingerprint className="w-3.5 h-3.5 text-ds-accent" /> {featured.focus}</span>
            </div>
          </div>
          <motion.button
            type="button"
            onClick={() => onPick(featured.id)}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="justify-self-start md:justify-self-end inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-ds-primary to-[#0EA5E9] text-white text-sm font-bold shadow-[0_12px_40px_-10px_rgba(37,99,235,0.9)] cursor-pointer"
          >
            Ko‘rib chiqishni boshlash <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
          </motion.button>
        </div>
      </motion.article>

      {/* Keyingi ishlar */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-ds-fg">Keyingi jinoyatlar</h3>
          <span className="text-xs text-ds-muted">{rest.length} ta jinoyat ishi tayyorlanmoqda</span>
        </div>
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {rest.map((c, i) => (
            <motion.button
              key={c.id}
              type="button"
              onClick={() => {
                setNudge(c.id);
                setTimeout(() => setNudge((n) => (n === c.id ? null : n)), 2200);
              }}
              initial={{ opacity: 0, y: 24 }}
              animate={nudge === c.id ? { opacity: 1, y: 0, x: [0, -8, 8, -5, 5, 0] } : { opacity: 1, y: 0, x: 0 }}
              transition={nudge === c.id ? { duration: 0.45 } : { delay: 0.2 + i * 0.07, duration: 0.45 }}
              whileHover={{ y: -4 }}
              aria-disabled="true"
              className="group relative text-left rounded-[24px] bg-ds-surface border border-ds-border p-4 sm:p-5 overflow-hidden cursor-not-allowed"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="w-11 h-11 rounded-2xl bg-ds-surface-2 text-ds-muted flex items-center justify-center group-hover:text-ds-accent transition-colors">
                  <c.icon className="w-5 h-5" />
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full ${c.status === 'soon' ? 'bg-ds-primary/10 text-ds-link' : 'bg-ds-accent-2/10 text-ds-accent-2'}`}
                >
                  {c.status === 'soon' ? <Sparkles className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                  {STATUS_LABEL[c.status as Exclude<Status, 'ready'>]}
                </span>
              </div>
              <div className="text-xs font-mono text-ds-muted mt-3 sm:mt-4">{c.article}</div>
              <div className="text-lg font-extrabold text-ds-fg mt-0.5">{c.title}</div>
              <p className="hidden sm:block text-sm text-ds-muted mt-2 leading-relaxed line-clamp-3">{c.plot}</p>
              <div className="hidden sm:flex flex-wrap items-center gap-2 mt-4">
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${LEVEL_TONE[c.level]}`}>{c.level}</span>
                <span className="text-xs text-ds-muted">{c.focus}</span>
              </div>
              {c.note && <div className="hidden sm:block text-xs font-mono text-ds-muted mt-3">{c.note}</div>}

              {/* Bosilganda: qisqa izoh */}
              <motion.div
                initial={false}
                animate={{ opacity: nudge === c.id ? 1 : 0, y: nudge === c.id ? 0 : 12 }}
                className="pointer-events-none absolute inset-x-3 bottom-3 rounded-xl bg-ds-fg text-ds-bg text-xs font-semibold px-3 py-2 text-center"
              >
                Bu jinoyat hali yopiq — hozircha «Bosqinchilik»ni ko‘rib chiqing
              </motion.div>
            </motion.button>
          ))}
        </div>
      </div>
    </div>
  );
};

export const caseById = (id: string | null) => CASES.find((c) => c.id === id) ?? null;
