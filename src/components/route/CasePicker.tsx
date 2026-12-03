// Boshlashdan oldin ko'rib chiqiladigan jinoyatni (ssenariyni) tanlash ekrani.
import React, { useState } from 'react';
import { motion } from 'motion/react';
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

  return (
    <div className="space-y-6">
      <motion.header initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        <div className="text-xs font-mono tracking-widest text-ds-accent">ISH YO‘LI · JINOYATNI TANLASH</div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-ds-fg mt-1">Qaysi jinoyatni ko‘rib chiqasiz?</h1>
        <p className="text-ds-muted mt-2 max-w-2xl">
          Har bir jinoyat — 102 xabaridan sud hukmigacha bo‘lgan to‘liq marshrut. Bittasini tanlang: tanlovingiz, xatolaringiz va ballingiz shu jinoyat bo‘yicha saqlanadi.
        </p>
      </motion.header>

      {/* Faol ish */}
      <motion.article
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.55, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
        data-theme="dark"
        className="relative overflow-hidden rounded-[28px] min-h-[320px] flex"
      >
        <img src="/scene/razboy/v2/mehmonxona.jpg" alt="" width={1920} height={1280} fetchPriority="high" decoding="async" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-[linear-gradient(100deg,rgba(9,14,24,0.96)_0%,rgba(9,14,24,0.85)_45%,rgba(30,58,138,0.45)_100%)]" />
        <motion.div
          className="absolute -right-24 -top-24 w-80 h-80 rounded-full bg-ds-accent/25 blur-3xl"
          animate={{ scale: [1, 1.15, 1], opacity: [0.6, 1, 0.6] }}
          transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
        />
        <div className="relative p-6 sm:p-8 flex flex-col justify-between gap-6 max-w-2xl">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full bg-ds-success text-white">
                <span className="relative flex w-2 h-2">
                  <span className="absolute inset-0 rounded-full bg-white animate-ping opacity-75" />
                  <span className="relative w-2 h-2 rounded-full bg-white" />
                </span>
                Mavjud
              </span>
              <span className="text-xs font-mono text-cyan-200">{featured.article}</span>
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${LEVEL_TONE[featured.level]}`}>{featured.level}</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-white mt-3 flex items-center gap-3">
              <span className="w-12 h-12 rounded-2xl bg-gradient-to-br from-ds-primary to-ds-accent flex items-center justify-center shadow-[0_0_30px_rgba(0,194,255,0.45)]">
                <featured.icon className="w-6 h-6 text-white" />
              </span>
              {featured.title}
            </h2>
            <p className="text-slate-300 mt-3 leading-relaxed">{featured.plot}</p>
            <div className="flex flex-wrap gap-x-5 gap-y-2 mt-4 text-sm text-slate-300">
              <span className="inline-flex items-center gap-1.5"><Layers className="w-4 h-4 text-ds-accent" /> 8 bosqich · 3 tasi tayyor</span>
              <span className="inline-flex items-center gap-1.5"><Clock3 className="w-4 h-4 text-ds-accent" /> ~40 daqiqa</span>
              <span className="inline-flex items-center gap-1.5"><Fingerprint className="w-4 h-4 text-ds-accent" /> {featured.focus}</span>
            </div>
          </div>
          <motion.button
            type="button"
            onClick={() => onPick(featured.id)}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="self-start inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-ds-primary to-[#0EA5E9] text-white font-bold shadow-[0_12px_40px_-10px_rgba(37,99,235,0.9)] cursor-pointer"
          >
            Ko‘rib chiqishni boshlash <ArrowRight className="w-5 h-5" />
          </motion.button>
        </div>
      </motion.article>

      {/* Keyingi ishlar */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-ds-fg">Keyingi jinoyatlar</h3>
          <span className="text-xs text-ds-muted">{rest.length} ta ssenariy tayyorlanmoqda</span>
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
              className="group relative text-left rounded-[24px] bg-ds-surface border border-ds-border p-5 overflow-hidden cursor-not-allowed"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="w-11 h-11 rounded-2xl bg-ds-surface-2 text-ds-muted flex items-center justify-center group-hover:text-ds-accent transition-colors">
                  <c.icon className="w-5 h-5" />
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full ${c.status === 'soon' ? 'bg-ds-primary/10 text-ds-link' : 'bg-ds-accent-2/10 text-ds-accent-2'}`}
                >
                  {c.status === 'soon' ? <Sparkles className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                  {STATUS_LABEL[c.status as Exclude<Status, 'ready'>]}
                </span>
              </div>
              <div className="text-xs font-mono text-ds-muted mt-4">{c.article}</div>
              <div className="text-lg font-extrabold text-ds-fg mt-0.5">{c.title}</div>
              <p className="text-sm text-ds-muted mt-2 leading-relaxed line-clamp-3">{c.plot}</p>
              <div className="flex flex-wrap items-center gap-2 mt-4">
                <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${LEVEL_TONE[c.level]}`}>{c.level}</span>
                <span className="text-[11px] text-ds-muted">{c.focus}</span>
              </div>
              {c.note && <div className="text-[11px] font-mono text-ds-muted mt-3">{c.note}</div>}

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
