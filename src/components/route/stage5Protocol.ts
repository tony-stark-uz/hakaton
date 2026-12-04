// 5-bosqich: so'roq bayonnomasi (guvoh / jabrlanuvchi / gumon qilinuvchi).
// Asosiy qoida (JPK 106): bayonnomaga faqat haqiqatda aytilgan ko'rsatma yoziladi — aytilmagan fakt «uydirma» hisoblanadi.
// Normalar: JPK 88, 90, 98, 100, 101, 103, 106, 107, 111, 117, 119. Huquqshunos tomonidan tekshirilishi kerak.
import { ACCEPT_THRESHOLD, analyse, common, normalizeText, re, type CheckFn, type NormDoc } from '../../utils/practiceEngine';
import type { PersonId, S5Person } from './routeStore';
import { FORMAL_TOPICS, INTERROGATION_DATE, LAWYER, PERSONS, REL_ROWS, type FormalId } from './stage5Data';
import { transcriptText } from './stage5Engine';

export type P5FieldId =
  | 'sana' | 'hudud' | 'tuzuvchi' | 'joy' | 'ishtirok' | 'boshlandi' | 'tugadi'
  | 'fio' | 'tugilgan' | 'tjoy' | 'millat' | 'fuqaro' | 'malumot' | 'ish' | 'yashash' | 'oila' | 'hujjat' | 'sudlangan' | 'partiya' | 'harbiy' | 'rel1' | 'rel2'
  | 'huquq' | 'ogoh1' | 'ogoh2' | 'gumon'
  | FormalId
  | 'korsatma' | 'savollar' | 'dalil';
export type P5Fields = Partial<Record<P5FieldId, string>>;

/** Anketa jadvali (1–13-qatorlar; 14–15 — REL_ROWS) */
export const P5_TABLE: Array<{ id: P5FieldId; label: string }> = [
  { id: 'fio', label: 'Familiyasi, ismi, sharifi' },
  { id: 'tugilgan', label: 'Tug‘ilgan yili, oyi va kuni' },
  { id: 'tjoy', label: 'Tug‘ilgan joyi' },
  { id: 'millat', label: 'Millati' },
  { id: 'fuqaro', label: 'Fuqaroligi' },
  { id: 'malumot', label: 'Ma’lumoti, kasbi' },
  { id: 'ish', label: 'Ish joyi, lavozimi' },
  { id: 'yashash', label: 'Yashash joyi, telefon raqami' },
  { id: 'oila', label: 'Oilaviy ahvoli' },
  { id: 'hujjat', label: 'Shaxsini tasdiqlovchi hujjat' },
  { id: 'sudlangan', label: 'Sudlanganligi' },
  { id: 'partiya', label: 'Partiyaviyligi' },
  { id: 'harbiy', label: 'Harbiy xizmatga majburligi' },
];

const FORMAL_CAP: Record<FormalId, string> = {
  advokatJ: 'advokat xizmatidan foydalanish',
  til: 'ko‘rsatuv tili, tarjimon',
  kompyuter: 'kompyuterda rasmiylashtirish',
  alifbo: 'alifbo',
  xohish: 'o‘z xohishi bilanmi',
  tazyiq: 'tazyiq o‘tkazilganmi',
  qoshimcha: 'qo‘shimcha va tuzatishlar',
};

export const P5_CAPTION: Record<P5FieldId, string> = {
  sana: 'kun, oy, yil',
  hudud: 'hudud',
  tuzuvchi: 'tergovchining mansabi, unvoni, F.I.Sh.',
  joy: 'so‘roq o‘tkazilgan joy',
  ishtirok: 'ishtirokchilar, texnika vositalari',
  boshlandi: 'soat:daqiqa',
  tugadi: 'soat:daqiqa',
  ...(Object.fromEntries(P5_TABLE.map((r) => [r.id, r.label.toLowerCase()])) as Record<string, string>),
  rel1: 'tomonlarga aloqasi',
  rel2: 'gumon qilinuvchiga aloqasi',
  huquq: 'huquqlar tushuntirilgan JPK moddasi',
  ogoh1: 'yolg‘on ko‘rsatuv uchun JK moddasi',
  ogoh2: 'ko‘rsatuvdan bosh tortish uchun JK moddasi',
  gumon: 'gumon e’lon qilingan JK moddasi',
  ...FORMAL_CAP,
  korsatma: 'ko‘rsatuv — birinchi shaxs tilidan, imkon qadar so‘zma-so‘z',
  savollar: 'qo‘shimcha savollar va javoblar (berilish tartibida)',
  dalil: 'qanday dalil ko‘rsatildi va unga qanday javob berildi',
} as Record<P5FieldId, string>;

export const P5_TITLE: Record<PersonId, string> = {
  guvoh: 'Guvohni so‘roq qilish bayonnomasi',
  jabrlanuvchi: 'Jabrlanuvchini so‘roq qilish bayonnomasi',
  gumon: 'Gumon qilinuvchini so‘roq qilish bayonnomasi',
};

const HEAD: P5FieldId[] = ['sana', 'hudud', 'tuzuvchi', 'joy', 'ishtirok', 'boshlandi', 'tugadi'];
const TABLE_IDS = P5_TABLE.map((r) => r.id);
const OPEN: P5FieldId[] = ['advokatJ', 'til', 'kompyuter', 'alifbo'];
const CLOSE: P5FieldId[] = ['xohish', 'tazyiq', 'qoshimcha'];

/** Shaxs bo'yicha blankadagi maydonlar (tartib — blankadagidek) */
export const P5_LAYOUT: Record<PersonId, P5FieldId[]> = {
  guvoh: [...HEAD, ...TABLE_IDS, 'rel1', 'rel2', 'huquq', 'ogoh1', 'ogoh2', ...OPEN, 'korsatma', 'savollar', ...CLOSE],
  jabrlanuvchi: [...HEAD, ...TABLE_IDS, 'rel1', 'huquq', 'ogoh1', 'ogoh2', ...OPEN, 'korsatma', 'savollar', ...CLOSE],
  gumon: [...HEAD, ...TABLE_IDS, 'rel1', 'huquq', 'gumon', ...OPEN, 'korsatma', 'savollar', 'dalil', ...CLOSE],
};

/** Talaba so'ragan rasmiy savollar va shaxsning o'sha paytdagi javobi */
export function askedFormal(p: S5Person): Partial<Record<FormalId, string>> {
  const out: Partial<Record<FormalId, string>> = {};
  p.chat.forEach((t) => {
    if (t.formal && !out[t.formal as FormalId]) out[t.formal as FormalId] = t.a;
  });
  return out;
}
const FORMAL_IDS = FORMAL_TOPICS.map((t) => t.id);
const filled = (v?: string) => Boolean(v && v.trim());

/** Shaxs tazyiq/tahdid (JPK 88) ostida so'roq qilinganmi */
export const pressuredOf = (p: S5Person) => p.chat.some((t) => t.light === 'red' && t.law === 'JPK 88');

export interface P5Ctx {
  pid: PersonId;
  student: string;
  person: S5Person;
}

export interface P5Check {
  id: string;
  label: string;
  norm: string;
  critical?: boolean;
  fields: P5FieldId[];
  test: CheckFn;
  /** Har bir maydon alohida shu testdan o'tishi kerak */
  each?: boolean;
  /** Maydonlarni alohida-alohida ko'rish kerak bo'lgan tekshiruv */
  testFields?: (f: P5Fields) => boolean;
}

const toMin = (h: string, m: string) => Number(h) * 60 + Number(m);
/** Vaqt maydoni: ikki vaqt, tugash > boshlanish, ≤ 8 soat, tungi soat emas */
function timeOk(d: NormDoc): boolean {
  const ts = [...d.norm.matchAll(/\b([01]?\d|2[0-3])\s*[:.]\s*([0-5]\d)\b/g)].map((m) => toMin(m[1], m[2]));
  if (ts.length < 2) return false;
  const [a, b] = ts;
  const night = (t: number) => t >= 22 * 60 || t < 6 * 60;
  return b > a && b - a <= 8 * 60 && !night(a) && !night(b);
}

export function buildP5Checks(ctx: P5Ctx): P5Check[] {
  const { pid, person } = ctx;
  const meta = PERSONS[pid];
  const surname = normalizeText(ctx.student.split(' ')[0] ?? '');
  const personSurname = normalizeText(meta.fio.split(' ')[0]);
  const revealed = meta.facts.filter((f) => person.revealed.includes(f.id));
  const hidden = meta.facts.filter((f) => !person.revealed.includes(f.id));
  const placeRe = pid === 'jabrlanuvchi' ? 'kasalxona|tibbiyot|shifoxona|palata' : pid === 'guvoh' && person.place === 'uy' ? 'uy|bodomzor' : 'iib|ichki ishlar|tergov';
  const body: P5FieldId[] = ['korsatma', 'savollar', 'dalil'];
  const recorded = (d: NormDoc) => revealed.filter((f) => new RegExp(f.pkeys).test(d.norm)).length;
  const need = Math.max(1, Math.ceil(revealed.length * 0.6));

  const tables = [...TABLE_IDS, ...REL_ROWS[pid].map((r) => r.id)];
  const asked = askedFormal(person);

  const checks: P5Check[] = [
    { id: 'sana', label: 'So‘roq sanasi', norm: 'JPK 90, 106', critical: true, fields: ['sana'], test: common.date().test },
    { id: 'tuzuvchi', label: 'Tergovchining mansabi, unvoni va F.I.Sh.', norm: 'JPK 90', critical: true, fields: ['tuzuvchi'], test: (d) => re('tergovchi')(d) && (!surname || d.norm.includes(surname)) },
    { id: 'joy', label: 'So‘roq o‘tkazilgan joy (haqiqiy joy)', norm: 'JPK 90, 96', fields: ['joy'], test: re(placeRe) },
    { id: 'vaqt', label: 'Boshlanish va tugash vaqti: 8 soatdan oshmaydi, tungi soat (22:00–06:00) emas', norm: 'JPK 88, 90, 107', critical: true, fields: ['boshlandi', 'tugadi'], test: timeOk },
    { id: 'fio', label: `So‘roq qilinuvchining F.I.Sh. (${meta.fio})`, norm: 'JPK 98', critical: true, fields: ['fio'], test: (d) => d.norm.includes(personSurname) },
    { id: 'malumot', label: 'Hujjat bo‘yicha ma’lumotlar: tug‘ilgan yili, yashash joyi, hujjat raqami', norm: 'JPK 98', fields: ['tugilgan', 'yashash', 'hujjat'], test: (d) => /19\d\d/.test(d.norm) && re('kocha|tuman|uy')(d) && /\d{7}/.test(d.norm) },
    { id: 'anketa', label: 'Anketaning barcha qatorlari to‘ldirilgan', norm: 'JPK 98', fields: tables, each: true, test: (d) => d.norm.trim().length > 0 },
    { id: 'huquq', label: `Huquqlar tushuntirilgani (JPK ${meta.rightsLaw}-modda)`, norm: 'JPK 100', critical: true, fields: ['huquq'], test: (d) => meta.rightsLaw.split(',').every((n) => d.norm.includes(n.trim())) },
    {
      id: 'rasmiy',
      label: 'Rasmiy savollar: so‘ralganining javobi yozilgan, so‘ralmaganiga javob to‘qilmagan',
      norm: 'JPK 99, 106',
      fields: FORMAL_IDS,
      test: () => true,
      testFields: (f) => FORMAL_IDS.every((id) => (asked[id] ? filled(f[id]) : !filled(f[id]))),
    },
  ];
  if (pid !== 'gumon') {
    checks.push(
      { id: 'ogoh', label: 'JK 238 va 240-moddalari bo‘yicha ogohlantirilgani', norm: 'JPK 117', critical: true, fields: ['ogoh1', 'ogoh2'], test: (d) => /238/.test(d.norm) && /240/.test(d.norm) },
      { id: 'munosabat', label: 'Tomonlarga aloqasi (munosabati) yozilgan', norm: 'JPK 119', fields: ['rel1', 'rel2'], test: re('qoshni', 'munosabat', 'tanish', 'adovat', 'qarindosh', 'tanimay', 'aloqa') }
    );
  } else {
    checks.push(
      { id: 'advokat', label: `Himoyachi ishtirok etgani (${LAWYER.fio}, order ${LAWYER.order})`, norm: 'JPK 111', critical: true, fields: ['ishtirok', 'advokatJ'], test: re('raximova') },
      { id: 'gumon', label: 'Gumon e’lon qilingani (JK 164-modda)', norm: 'JPK 111', critical: true, fields: ['gumon'], test: (d) => /164/.test(d.norm) },
      { id: 'ogohyoq', label: 'Gumon qilinuvchi JK 238/240 bo‘yicha ogohlantirilmagan (ko‘rsatuv berishdan bosh tortish huquqi)', norm: 'JPK 111, 117', fields: ['huquq', 'gumon', 'korsatma'], test: (d) => !/238|240/.test(d.norm) }
    );
  }
  if (asked.til && asked.alifbo) {
    checks.push({ id: 'alifbo', label: `Til va alifbo shaxs aytganidek yozilgan (${meta.card.script} alifbosi)`, norm: 'JPK 99', fields: ['til', 'alifbo'], test: (d) => re('ozbek')(d) && re(meta.card.script)(d) });
  }
  if (asked.tazyiq) {
    const said = normalizeText(asked.tazyiq);
    const yes = /bosim|qorqit|baqir/.test(said);
    checks.push({
      id: 'yakuniy',
      label: 'Tazyiq haqidagi savolga shaxsning haqiqiy javobi yozilgan',
      norm: 'JPK 88, 106',
      critical: yes,
      fields: ['tazyiq'],
      test: (d) => (yes ? re('bosim|qorqit|baqir')(d) && !re('otkazilmadi')(d) : re('yoq|otkazilmadi')(d)),
    });
  }
  checks.push(
    { id: 'birinchi', label: 'Ko‘rsatma birinchi shaxs tilidan yozilgan («men … ko‘rdim»)', norm: 'JPK 106', critical: true, fields: ['korsatma'], test: (d) => /\bmen\b|\bmeni\b|(di|ga)m\b/.test(d.norm) && d.words >= 15 },
    { id: 'tola', label: `Aniqlangan holatlar yozilgan (kamida ${need} ta / ${revealed.length})`, norm: 'JPK 106', critical: true, fields: body, test: (d) => recorded(d) >= need },
    {
      id: 'uydirma',
      label: 'Faqat haqiqatda aytilgan narsa yozilgan — so‘roqda aytilmagan fakt yo‘q',
      norm: 'JPK 106',
      critical: true,
      // Savollar ustunidan faqat javob qatorlari olinadi: tergovchining savoli (hatto noto'g'ri bo'lsa ham) bayonnomaga yoziladi
      fields: ['korsatma', 'dalil', 'savollar'],
      test: (d) => {
        const text = d.raw
          .split('\n')
          .filter((l) => !/\?\s*$/.test(l.trim()) && !/^\s*(savol|s\s*[:.-])/i.test(l))
          .join(' ');
        const n = normalizeText(text);
        return !hidden.some((f) => new RegExp(f.pkeys).test(n));
      },
    },
    { id: 'savol', label: 'Savollar berilish tartibida, javoblari bilan yozilgan', norm: 'JPK 106', fields: ['savollar'], test: (d) => re('savol')(d) && re('javob')(d) }
  );
  if (pid === 'gumon' && person.presented.length) {
    checks.push({ id: 'dalil', label: 'Ko‘rsatilgan dalillar va javobi qayd etilgan', norm: 'JPK 103', fields: ['dalil'], test: re('xulosa', 'korsatil', 'tanishtiril', 'dalil', 'topilgan') });
  }
  return checks;
}

export interface P5Outcome {
  id: string;
  label: string;
  norm: string;
  critical: boolean;
  passed: boolean;
  fields: P5FieldId[];
}
export interface P5Report {
  score: number;
  outcomes: P5Outcome[];
  criticalMissing: P5Outcome[];
  accepted: boolean;
}

export function runP5Checks(fields: P5Fields, checks: P5Check[]): P5Report {
  const cache = new Map<string, NormDoc>();
  const doc = (ids: P5FieldId[]) => {
    const k = ids.join('+');
    if (!cache.has(k)) cache.set(k, analyse(ids.map((i) => fields[i] ?? '').join(' \n ')));
    return cache.get(k)!;
  };
  let got = 0;
  let max = 0;
  const outcomes = checks.map((c) => {
    let passed = false;
    try {
      passed = c.testFields ? c.testFields(fields) : c.each ? c.fields.every((f) => c.test(doc([f]))) : c.test(doc(c.fields));
    } catch {
      passed = false;
    }
    const w = c.critical ? 2 : 1;
    max += w;
    if (passed) got += w;
    return { id: c.id, label: c.label, norm: c.norm, critical: Boolean(c.critical), passed, fields: c.fields };
  });
  const score = max ? Math.round((got / max) * 100) : 0;
  const criticalMissing = outcomes.filter((o) => o.critical && !o.passed);
  return { score, outcomes, criticalMissing, accepted: score >= ACCEPT_THRESHOLD && criticalMissing.length === 0 };
}

/** Namuna — talabaning o'z stenogrammasidan (JPK 106: aytilgan so'zlar) */
export function buildP5Sample(ctx: P5Ctx): P5Fields {
  const { pid, person } = ctx;
  const meta = PERSONS[pid];
  const c = meta.card;
  const place = meta.places.find((x) => x.id === person.place && x.ok) ?? meta.places.find((x) => x.ok)!;
  const said = meta.facts.filter((f) => person.revealed.includes(f.id) && f.inNarrative).length ? meta.narrative : '';
  const [bDate, ...bPlace] = meta.born.split(', ');
  const asked = askedFormal(person);
  const rel = (id: string, fallback: string) => (person.revealed.includes(id) ? meta.facts.find((x) => x.id === id)!.answer : fallback);
  const f: P5Fields = {
    sana: INTERROGATION_DATE,
    hudud: 'Toshkent shahri',
    tuzuvchi: `Yunusobod tumani IIB Tergov bo‘limi tergovchisi, leytenant ${ctx.student}`,
    joy: place.title,
    ishtirok: pid === 'gumon' ? `himoyachi ${LAWYER.fio} (order ${LAWYER.order}) ishtirokida` : '',
    boshlandi: meta.time.start,
    tugadi: meta.time.end,
    fio: meta.fio,
    tugilgan: bDate,
    tjoy: bPlace.join(', ') || '—',
    millat: c.nation,
    fuqaro: c.citizen,
    malumot: c.edu,
    ish: meta.work,
    yashash: `${meta.address}, tel. ${c.phone}`,
    oila: c.family,
    hujjat: c.doc,
    sudlangan: meta.record,
    partiya: c.party,
    harbiy: c.military,
    huquq: meta.rightsLaw,
    korsatma: said || '(erkin hikoya olinmagan)',
    savollar: transcriptText(person.chat.filter((t) => !t.ev && !t.formal)) || '—',
  };
  FORMAL_IDS.forEach((id) => {
    if (asked[id]) f[id] = asked[id];
  });
  if (pid === 'guvoh') {
    f.rel1 = rel('g-munosabat', 'aloqasi so‘ralmagan');
    f.rel2 = 'tanimaydi, aloqasi yo‘q';
  } else if (pid === 'jabrlanuvchi') {
    f.rel1 = rel('j-munosabat', 'aloqasi so‘ralmagan');
  } else {
    f.rel1 = rel('s-tamir', 'aloqasi so‘ralmagan');
  }
  if (pid !== 'gumon') {
    f.ogoh1 = '238';
    f.ogoh2 = '240';
  } else {
    f.gumon = '164';
    f.dalil = person.chat.filter((t) => t.ev).map((t) => `Menga ${t.ev} ko‘rsatildi. Javobim: ${t.a}`).join('\n') || '—';
  }
  return f;
}

/** AI / chop etish uchun to'liq matn */
export function assembleP5Text(pid: PersonId, f: P5Fields): string {
  return P5_LAYOUT[pid].map((k) => `${P5_CAPTION[k]}: ${(f[k] ?? '').trim() || '____'}`).join('\n');
}
