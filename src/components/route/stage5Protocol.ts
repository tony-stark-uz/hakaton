// 5-bosqich: so'roq bayonnomasi (guvoh / jabrlanuvchi / gumon qilinuvchi).
// Asosiy qoida (JPK 106): bayonnomaga faqat haqiqatda aytilgan ko'rsatma yoziladi — aytilmagan fakt «uydirma» hisoblanadi.
// Normalar: JPK 88, 90, 98, 100, 101, 103, 106, 107, 111, 117, 119. Huquqshunos tomonidan tekshirilishi kerak.
import { ACCEPT_THRESHOLD, analyse, common, normalizeText, re, type CheckFn, type NormDoc } from '../../utils/practiceEngine';
import type { PersonId, S5Person } from './routeStore';
import { INTERROGATION_DATE, LAWYER, PERSONS } from './stage5Data';
import { transcriptText } from './stage5Engine';

export type P5FieldId = 'sana' | 'joy' | 'vaqt' | 'tuzuvchi' | 'fio' | 'malumot' | 'huquq' | 'ogoh' | 'advokat' | 'gumon' | 'munosabat' | 'korsatma' | 'savollar' | 'dalil';
export type P5Fields = Partial<Record<P5FieldId, string>>;

export const P5_CAPTION: Record<P5FieldId, string> = {
  sana: 'kun, oy, yil',
  joy: 'so‘roq o‘tkazilgan joy',
  vaqt: 'boshlandi — tugadi (soat:daqiqa)',
  tuzuvchi: 'tergovchining mansabi, unvoni, F.I.Sh.',
  fio: 'so‘roq qilinuvchining F.I.Sh.',
  malumot: 'tug‘ilgan sana va joy, yashash joyi, ish joyi, sudlanganligi',
  huquq: 'qaysi moddalar bo‘yicha huquqlar tushuntirildi',
  ogoh: 'qaysi moddalar bo‘yicha javobgarlik haqida ogohlantirildi',
  advokat: 'himoyachining F.I.Sh., order raqami',
  gumon: 'qaysi qilmishda gumon qilinayotgani',
  munosabat: 'jabrlanuvchi / gumon qilinuvchiga munosabati',
  korsatma: 'ko‘rsatma — birinchi shaxs tilidan, imkon qadar so‘zma-so‘z',
  savollar: 'berilgan savollar va javoblar (berilish tartibida)',
  dalil: 'qanday dalil ko‘rsatildi va unga qanday javob berildi',
};

export const P5_TITLE: Record<PersonId, string> = {
  guvoh: 'Guvohni so‘roq qilish bayonnomasi',
  jabrlanuvchi: 'Jabrlanuvchini so‘roq qilish bayonnomasi',
  gumon: 'Gumon qilinuvchini so‘roq qilish bayonnomasi',
};

/** Shaxs bo'yicha blankadagi maydonlar */
export const P5_LAYOUT: Record<PersonId, P5FieldId[]> = {
  guvoh: ['sana', 'joy', 'vaqt', 'tuzuvchi', 'fio', 'malumot', 'huquq', 'ogoh', 'munosabat', 'korsatma', 'savollar'],
  jabrlanuvchi: ['sana', 'joy', 'vaqt', 'tuzuvchi', 'fio', 'malumot', 'huquq', 'ogoh', 'munosabat', 'korsatma', 'savollar'],
  gumon: ['sana', 'joy', 'vaqt', 'tuzuvchi', 'fio', 'malumot', 'advokat', 'huquq', 'gumon', 'korsatma', 'savollar', 'dalil'],
};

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

  const checks: P5Check[] = [
    { id: 'sana', label: 'So‘roq sanasi', norm: 'JPK 90, 106', critical: true, fields: ['sana'], test: common.date().test },
    { id: 'joy', label: 'So‘roq o‘tkazilgan joy (haqiqiy joy)', norm: 'JPK 90, 96', fields: ['joy'], test: re(placeRe) },
    { id: 'vaqt', label: 'Boshlanish va tugash vaqti: 8 soatdan oshmaydi, tungi soat (22:00–06:00) emas', norm: 'JPK 88, 90, 107', critical: true, fields: ['vaqt'], test: timeOk },
    { id: 'tuzuvchi', label: 'Tergovchining mansabi, unvoni va F.I.Sh.', norm: 'JPK 90', critical: true, fields: ['tuzuvchi'], test: (d) => re('tergovchi')(d) && (!surname || d.norm.includes(surname)) },
    { id: 'fio', label: `So‘roq qilinuvchining F.I.Sh. (${meta.fio})`, norm: 'JPK 98', critical: true, fields: ['fio'], test: (d) => d.norm.includes(personSurname) },
    { id: 'malumot', label: 'Shaxsga oid ma’lumotlar: tug‘ilgan yili, yashash joyi, ish joyi', norm: 'JPK 98', fields: ['malumot'], test: (d) => /19\d\d/.test(d.norm) && re('kocha|tuman|uy')(d) },
    { id: 'huquq', label: `Huquqlar tushuntirilgani (JPK ${meta.rightsLaw}-modda)`, norm: 'JPK 100', critical: true, fields: ['huquq'], test: (d) => meta.rightsLaw.split(',').every((n) => d.norm.includes(n.trim())) },
  ];
  if (pid !== 'gumon') {
    checks.push(
      { id: 'ogoh', label: 'JK 238 va 240-moddalari bo‘yicha ogohlantirilgani', norm: 'JPK 117', critical: true, fields: ['ogoh'], test: (d) => /238/.test(d.norm) && /240/.test(d.norm) },
      { id: 'munosabat', label: 'Avval tomonlarga munosabati so‘ralgan', norm: 'JPK 119', fields: ['munosabat'], test: re('qoshni', 'munosabat', 'tanish', 'adovat', 'qarindosh', 'tanimay') }
    );
  } else {
    checks.push(
      { id: 'advokat', label: `Himoyachi ishtirok etgani (${LAWYER.fio}, order ${LAWYER.order})`, norm: 'JPK 111', critical: true, fields: ['advokat'], test: (d) => re('raximova', 'advokat', 'himoyachi')(d) && re('raximova')(d) },
      { id: 'gumon', label: 'Gumon e’lon qilingani (JK 164-modda)', norm: 'JPK 111', critical: true, fields: ['gumon'], test: (d) => /164/.test(d.norm) },
      { id: 'ogohyoq', label: 'Gumon qilinuvchi JK 238/240 bo‘yicha ogohlantirilmagan (ko‘rsatma berishdan bosh tortish huquqi)', norm: 'JPK 111, 117', fields: ['huquq', 'gumon', 'korsatma'], test: (d) => !/238|240/.test(d.norm) }
    );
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
      passed = c.test(doc(c.fields));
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
  const place = meta.places.find((x) => x.id === person.place && x.ok) ?? meta.places.find((x) => x.ok)!;
  const said = meta.facts.filter((f) => person.revealed.includes(f.id) && f.inNarrative).length ? meta.narrative : '';
  const f: P5Fields = {
    sana: INTERROGATION_DATE,
    joy: place.title,
    vaqt: `${meta.time.start} — ${meta.time.end}`,
    tuzuvchi: `Yunusobod tumani IIB Tergov bo‘limi tergovchisi, leytenant ${ctx.student}`,
    fio: meta.fio,
    malumot: `${meta.born}; yashash joyi: ${meta.address}; ish joyi: ${meta.work}; ${meta.record}.`,
    huquq: `O‘zbekiston Respublikasi JPKning ${meta.rightsLaw}-moddalarida nazarda tutilgan huquq va majburiyatlarim tushuntirildi.`,
    korsatma: said || '(erkin hikoya olinmagan)',
    savollar: transcriptText(person.chat.filter((t) => !t.ev)) || '—',
  };
  if (pid !== 'gumon') {
    f.ogoh = 'Ko‘rsatma berishdan bosh tortganlik uchun JK 240-moddasi va bila turib yolg‘on ko‘rsatma berganlik uchun JK 238-moddasi bo‘yicha javobgarlik haqida ogohlantirildim.';
    f.munosabat = person.revealed.includes(pid === 'guvoh' ? 'g-munosabat' : 'j-munosabat') ? meta.facts.find((x) => x.id === (pid === 'guvoh' ? 'g-munosabat' : 'j-munosabat'))!.answer : 'munosabati so‘ralmagan';
  } else {
    f.advokat = `${LAWYER.fio}, ${LAWYER.org}, order ${LAWYER.order}`;
    f.gumon = 'O‘zbekiston Respublikasi JKning 164-moddasida nazarda tutilgan bosqinchilikni sodir etishda gumon qilinayotganim e’lon qilindi.';
    f.dalil = person.chat.filter((t) => t.ev).map((t) => `Menga ${t.ev} ko‘rsatildi. Javobim: ${t.a}`).join('\n') || '—';
  }
  return f;
}

/** AI / chop etish uchun to'liq matn */
export function assembleP5Text(pid: PersonId, f: P5Fields): string {
  return P5_LAYOUT[pid].map((k) => `${P5_CAPTION[k]}: ${(f[k] ?? '').trim() || '____'}`).join('\n');
}
