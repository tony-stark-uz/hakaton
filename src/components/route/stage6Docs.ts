// 6-bosqich hujjatlari (talaba blankada o'zi yozadi):
//  - «Shaxsni ayblanuvchi tariqasida ishtirok etishga jalb qilish to'g'risida QAROR» (JPK 361)
//  - «Jinoyat ishidan materiallarni alohida ish yuritishga ajratish to'g'risida QAROR» (JPK 332)
//  - «AYBLOV XULOSASI» (JPK 379, 380)
// Har bir hujjat: blanka shabloni (bloklar), maydon izohlari, tekshiruvlar va namuna. Tekshiruv qoidasi 2–4-bosqichlardagidek:
// muhim tekshiruv vazni 2, qabul — ≥70% va muhim kamchilik yo'q. Hujjat xatolari ballga ta'sir qilmaydi (egasining qarori).
import { common, normalizeText, re, type CheckFn, type NormDoc } from '../../utils/practiceEngine';
import { SCENE_CASE } from './stage2Data';
import { STOLEN_BHM, STOLEN_SUM, fmtSum } from './stage4Data';
import { LAWYER, PERSONS } from './stage5Data';
import { ALIBI_TEXT, CHARGE_DATE, END_DATE, JAVLON, PREVENTIVE, SPLIT_DATE } from './stage6Data';
import { runDocChecks as runEngine, type DocOutcome as EngineOutcome, type DocReport as EngineReport } from './docEngine';

export type S6DocId = 'jalb' | 'ajratish' | 'xulosa';
export type DocFields = Partial<Record<string, string>>;

/** Blanka satri bo'lagi: oddiy matn yoki maydon */
export type Seg = string | { f: string; w: string; cap?: boolean };
export type Block =
  | { k: 'title'; text: string }
  | { k: 'c'; text: string }
  | { k: 'gap' }
  | { k: 'row'; s: Seg[] }
  | { k: 'p'; s: Seg[]; np?: boolean }
  | { k: 'area'; f: string; rows: number }
  | { k: 'right'; lines: string[] }
  | { k: 'sign' };

export interface S6Ctx {
  student: string;
  /** Ayblanuvchi sherikni tan olgan (guruh belgisi) */
  confession: boolean;
  /** Onasi so'roq qilingan (alibi tekshirilgan) */
  alibiChecked: boolean;
  /** Fuqaroviy da'vo qo'shilgan */
  davo: boolean;
}

export interface DocCheck {
  id: string;
  label: string;
  norm: string;
  critical?: boolean;
  fields: string[];
  test: CheckFn;
}

export interface DocSpec {
  id: S6DocId;
  /** Blanka sarlavhasi ostidagi izoh (qavs ichida) */
  title: string;
  /** Ish stoli sarlavhasi */
  heading: string;
  short: string;
  basis: string;
  captions: Record<string, string>;
  blocks: Block[];
  checks: (ctx: S6Ctx) => DocCheck[];
  sample: (ctx: S6Ctx) => DocFields;
}

// ------------------------------------------------------------------ umumiy yordamchilar

const PART4 = /\b4\s*-?\s*(chi\s*)?qism|tortinchi\s*qism/;
const BAND_A = /"a"|\ba\s*-?\s*band|\ba\)|\(a\)/;
const CASE_DIGITS = '1164';
const surnameOf = (student: string) => normalizeText(student.split(' ')[0] ?? '');
const tergovchi = (student: string): CheckFn => (d) => re('tergovchi')(d) && (!surnameOf(student) || d.norm.includes(surnameOf(student)));
const karimov: CheckFn = (d) => /karimov/.test(d.norm) && /sardor/.test(d.norm) && /baxtiyor|bahtiyor/.test(d.norm);
const art164: CheckFn = (d) => /164/.test(d.norm) && PART4.test(d.norm) && BAND_A.test(d.norm);
const scene: CheckFn = (d) => re('bodomzor')(d) && re('pichoq', 'hujum')(d) && re('seyf', 'pul')(d);
const night: CheckFn = re('3.?dekabr', '03\\.12', '02.?00', '02.?17', 'tun', 'kechasi');
const sum230: CheckFn = (d) => d.digits.includes('230000000') || /230\s*(mln|million)/.test(d.norm);
const group: CheckFn = re('til biriktir', 'guruh', 'javlon', 'sherik');
/** Ayblovni tasdiqlovchi dalillar: kamida N xil manba */
const evidenceHits = (d: NormDoc) =>
  [/barmoq|daktilo/, /telefon|kompyuter/, /krossovka|trasolog|asbob izi|montirovka/, /dnk|biolog/, /kesik|kaft/, /guvoh|yusupov/, /jabrlanuvchi|aliyev/, /bayonnoma|kozdan kechir/].filter((r) => r.test(d.norm)).length;
const noBadEvidence: CheckFn = (d) => d.words > 0 && !/anonim|sms|tezkor malumot|hisobda turadi|shubhali shaxs/.test(d.norm);

export type DocOutcome = EngineOutcome<string>;
export type DocReport = EngineReport<string>;
export const runDocChecks = (fields: DocFields, checks: DocCheck[]): DocReport => runEngine<string>(fields, checks);

/** Hujjatning yaxlit matni (AI prokuror va papka uchun) */
export function assembleDocText(spec: DocSpec, f: DocFields): string {
  const v = (k: string) => (f[k] ?? '').trim() || '____';
  const seg = (s: Seg[]) => s.map((x) => (typeof x === 'string' ? x : v(x.f))).join('');
  return spec.blocks
    .map((b) => {
      if (b.k === 'title' || b.k === 'c') return b.text;
      if (b.k === 'row' || b.k === 'p') return seg(b.s);
      if (b.k === 'area') return v(b.f);
      if (b.k === 'right') return b.lines.join(' / ');
      return '';
    })
    .filter(Boolean)
    .join('\n');
}

const tuzuvchiSample = (student: string) => `Yunusobod tumani IIB Tergov bo‘limi tergovchisi, leytenant ${student}`;
const QUAL_TEXT = 'O‘zbekiston Respublikasi JKning 164-moddasi 4-qismi «a» bandi';

// ------------------------------------------------------------------ 1. Ayblanuvchi tariqasida jalb qilish to'g'risida qaror

const JALB: DocSpec = {
  id: 'jalb',
  title: 'shaxsni ayblanuvchi tariqasida ishtirok etishga jalb qilish to‘g‘risida',
  heading: 'Qaror yozing: ayblanuvchi tariqasida jalb qilish',
  short: 'Qaror · ayblanuvchi',
  basis: 'JPK 361-modda',
  captions: {
    sana: 'kun, oy, yil',
    hudud: 'joy',
    tuzuvchi: 'tergovchining mansabi, unvoni, F.I.Sh.',
    ish: 'jinoyat ishi raqami',
    aniqladi: 'ayblanuvchi qachon, qayerda, kim bilan, qanday usulda nima qilgani va oqibati',
    dalillar: 'aybni tasdiqlovchi dalillar',
    fio: 'ayblanuvchining F.I.Sh., tug‘ilgan yili',
    modda: 'JK moddasi, qismi, bandi',
    advokat: 'himoyachi',
    prokuror: 'nazorat qiluvchi prokuror',
  },
  blocks: [
    { k: 'title', text: 'QAROR' },
    { k: 'c', text: '(shaxsni ayblanuvchi tariqasida ishtirok etishga jalb qilish to‘g‘risida)' },
    { k: 'gap' },
    { k: 'row', s: [{ f: 'sana', w: '16em' }, { f: 'hudud', w: '13em' }] },
    { k: 'gap' },
    { k: 'p', s: [{ f: 'tuzuvchi', w: '100%' }, ', № ', { f: 'ish', w: '14em', cap: false }, ' jinoyat ishi materiallarini ko‘rib chiqib,'] },
    { k: 'gap' },
    { k: 'title', text: 'ANIQLADIM:' },
    { k: 'area', f: 'aniqladi', rows: 6 },
    { k: 'p', s: ['Ayblanuvchining aybini tasdiqlovchi yetarli dalillar:'] },
    { k: 'area', f: 'dalillar', rows: 3 },
    { k: 'p', s: ['Yuqoridagilarga asoslanib, O‘zbekiston Respublikasi JPKning 361-moddasini qo‘llab,'] },
    { k: 'gap' },
    { k: 'title', text: 'QAROR QILDIM:' },
    { k: 'p', s: ['1. ', { f: 'fio', w: '100%' }, ' ayblanuvchi tariqasida ishtirok etishga jalb qilinsin va unga ', { f: 'modda', w: '100%' }, ' bilan ayblov e’lon qilinsin.'] },
    { k: 'p', s: ['2. Ayblov ', { f: 'advokat', w: '15em' }, ' ishtirokida e’lon qilinsin, ayblanuvchiga JPKning 46-moddasida nazarda tutilgan huquqlari tushuntirilsin.'] },
    { k: 'p', s: ['3. Qaror nusxasi ayblanuvchiga topshirilsin va ', { f: 'prokuror', w: '15em' }, 'ga yuborilsin.'] },
    { k: 'gap' },
    { k: 'sign' },
  ],
  checks: (ctx) => [
    { id: 'sana', label: 'Qaror sanasi (kun, oy, yil)', norm: 'JPK 361-modda', critical: true, fields: ['sana'], test: common.date().test },
    { id: 'hudud', label: 'Qaror chiqarilgan joy', norm: 'JPK 361-modda', fields: ['hudud'], test: re('toshkent', 'shahar', 'shahri', 'tuman') },
    { id: 'tuzuvchi', label: 'Tergovchining mansabi va F.I.Sh.', norm: 'JPK 361-modda', critical: true, fields: ['tuzuvchi'], test: tergovchi(ctx.student) },
    { id: 'ish', label: `Jinoyat ishi raqami (${SCENE_CASE.caseNumber})`, norm: 'JPK 361-modda', fields: ['ish'], test: (d) => d.digits.includes(CASE_DIGITS) },
    { id: 'holat', label: 'Qilmish holatlari: joy, pichoq bilan hujum, seyfdagi pul', norm: 'JPK 361-modda', critical: true, fields: ['aniqladi'], test: scene },
    { id: 'vaqt', label: 'Sodir etilgan vaqt (3-dekabr kechasi)', norm: 'JPK 361-modda', fields: ['aniqladi'], test: night },
    { id: 'zarar', label: `Zarar miqdori (${fmtSum(STOLEN_SUM)} so‘m — juda ko‘p miqdor)`, norm: 'JK 164-modda', fields: ['aniqladi'], test: sum230 },
    { id: 'kirish', label: 'Turar joyga deraza orqali g‘ayriqonuniy kirish', norm: 'JK 164-modda', fields: ['aniqladi'], test: re('deraza', 'kirib', 'turar joy') },
    ...(ctx.confession
      ? [{ id: 'guruh', label: 'Sherik bilan oldindan til biriktirib sodir etilgani (Javlon)', norm: 'JK 164-modda 2-qism «b»', critical: true, fields: ['aniqladi'], test: group }]
      : []),
    { id: 'dalillar', label: 'Kamida uch xil manbadan dalillar', norm: 'JPK 81, 361-moddalar', critical: true, fields: ['dalillar'], test: (d) => evidenceHits(d) >= 3 },
    { id: 'maqbul', label: 'Dalil bo‘lmagan ma’lumot (anonim SMS, tezkor ma’lumot) ko‘rsatilmagan', norm: 'JPK 81-modda', critical: true, fields: ['dalillar'], test: noBadEvidence },
    { id: 'fio', label: 'Ayblanuvchining to‘liq F.I.Sh.: Karimov Sardor Baxtiyorovich', norm: 'JPK 361-modda', critical: true, fields: ['fio'], test: karimov },
    { id: 'yil', label: 'Ayblanuvchining tug‘ilgan yili (1998)', norm: 'JPK 361-modda', fields: ['fio'], test: re('1998') },
    { id: 'modda', label: 'JK 164-moddasi 4-qismi «a» bandi', norm: 'JPK 361-modda; JK 164-modda', critical: true, fields: ['modda'], test: art164 },
    { id: 'advokat', label: 'Ayblov himoyachi ishtirokida e’lon qilinadi', norm: 'JPK 46, 361-moddalar', critical: true, fields: ['advokat'], test: re('raximova', 'rahimova', 'advokat', 'himoyachi') },
    { id: 'prokuror', label: 'Nusxasi nazorat qiluvchi prokurorga yuboriladi', norm: 'JPK 361-modda', fields: ['prokuror'], test: re('prokuror') },
  ],
  sample: (ctx) => ({
    sana: CHARGE_DATE,
    hudud: 'Toshkent shahri',
    tuzuvchi: tuzuvchiSample(ctx.student),
    ish: SCENE_CASE.caseNumber,
    aniqladi:
      `${PERSONS.gumon.fio} ${ctx.confession ? `${JAVLON.fio} bilan oldindan til biriktirib, ` : ''}2026-yil 3-dekabr kuni soat 02:00 lar atrofida Toshkent shahri, Yunusobod tumani, Bodomzor ko‘chasi, 14-uyga oshxona derazasini qisib ochib, g‘ayriqonuniy kirgan. ` +
      `U uy egasi R. Aliyevga oshxona pichog‘i bilan hujum qilib, chap bilagiga tan jarohati yetkazgan va seyfdagi ${fmtSum(STOLEN_SUM)} so‘m naqd pulni talon-toroj qilgan. ` +
      `Zarar bazaviy hisoblash miqdorining ${STOLEN_BHM} baravarini, ya’ni juda ko‘p miqdorni tashkil etadi.${ctx.confession ? ' Javlon «Cobalt» avtomobilida ko‘chada kutib turgan, pul solingan sumkani olib ketgan.' : ''}`,
    dalillar:
      'Daktiloskopik ekspertiza xulosasi (pichoq va eshik tutqichidagi barmoq izlari), kompyuter-texnik ekspertiza xulosasi (hovlidagi telefon), trasologik ekspertiza xulosasi (krossovka izi, 8 mm asbob izi), ushlashda aniqlangan kaftdagi kesik, guvoh B. Yusupov va jabrlanuvchi R. Aliyev ko‘rsatmalari, hodisa joyini ko‘zdan kechirish bayonnomasi.',
    fio: `${PERSONS.gumon.fio}, 1998-yilda tug‘ilgan`,
    modda: QUAL_TEXT,
    advokat: `advokat ${LAWYER.fio}`,
    prokuror: 'Yunusobod tumani prokurori',
  }),
};

// ------------------------------------------------------------------ 2. Materiallarni alohida ish yuritishga ajratish to'g'risida qaror

const AJRATISH: DocSpec = {
  id: 'ajratish',
  title: 'jinoyat ishidan materiallarni alohida ish yuritishga ajratish to‘g‘risida',
  heading: 'Qaror yozing: sherik bo‘yicha materiallarni ajratish',
  short: 'Qaror · ajratish',
  basis: 'JPK 332-modda',
  captions: {
    sana: 'kun, oy, yil',
    tuzuvchi: 'tergovchining mansabi, unvoni, F.I.Sh.',
    ish: 'jinoyat ishi raqami',
    aniqladi: 'sherikning jinoyatdagi roli va u haqidagi ma’lumotlar',
    shaxs: 'sherik: F.I.Sh. (ma’lum bo‘lsa), tug‘ilgan yili, belgilari',
    asos: 'nima uchun materiallar ajratiladi',
    qidiruv: 'sherikni aniqlash va qidirish choralari',
    prokuror: 'nazorat qiluvchi prokuror',
  },
  blocks: [
    { k: 'title', text: 'QAROR' },
    { k: 'c', text: '(jinoyat ishidan materiallarni alohida ish yuritishga ajratish to‘g‘risida)' },
    { k: 'gap' },
    { k: 'row', s: [{ f: 'sana', w: '16em' }, 'Toshkent shahri'] },
    { k: 'gap' },
    { k: 'p', s: [{ f: 'tuzuvchi', w: '100%' }, ', № ', { f: 'ish', w: '14em', cap: false }, ' jinoyat ishi materiallarini ko‘rib chiqib,'] },
    { k: 'gap' },
    { k: 'title', text: 'ANIQLADIM:' },
    { k: 'area', f: 'aniqladi', rows: 5 },
    { k: 'p', s: ['Sherik haqidagi ma’lumot: ', { f: 'shaxs', w: '100%' }, '.'] },
    { k: 'p', s: ['Materiallarni ajratish asosi: ', { f: 'asos', w: '100%' }, '.'] },
    { k: 'p', s: ['Yuqoridagilarga asoslanib, O‘zbekiston Respublikasi JPKning 332-moddasini qo‘llab,'] },
    { k: 'gap' },
    { k: 'title', text: 'QAROR QILDIM:' },
    { k: 'p', s: ['1. Ushbu jinoyat ishidan sherikka nisbatan materiallar alohida ish yuritishga ajratilsin va ajratilgan ishga alohida raqam berilsin.'] },
    { k: 'p', s: ['2. Sherikni aniqlash va qidirish bo‘yicha:'] },
    { k: 'area', f: 'qidiruv', rows: 2 },
    { k: 'p', s: ['3. Qaror nusxasi ', { f: 'prokuror', w: '15em' }, 'ga yuborilsin.'] },
    { k: 'gap' },
    { k: 'sign' },
  ],
  checks: (ctx) => [
    { id: 'sana', label: 'Qaror sanasi', norm: 'JPK 332-modda', critical: true, fields: ['sana'], test: common.date().test },
    { id: 'tuzuvchi', label: 'Tergovchining mansabi va F.I.Sh.', norm: 'JPK 332-modda', critical: true, fields: ['tuzuvchi'], test: tergovchi(ctx.student) },
    { id: 'ish', label: `Jinoyat ishi raqami (${SCENE_CASE.caseNumber})`, norm: 'JPK 332-modda', fields: ['ish'], test: (d) => d.digits.includes(CASE_DIGITS) },
    { id: 'rol', label: 'Sherikning roli: avtomobilda kutib turgan, til biriktirgan', norm: 'JPK 332-modda', critical: true, fields: ['aniqladi'], test: (d) => re('javlon')(d) && re('cobalt', 'mashina', 'avtomobil', 'kutib', 'til biriktir')(d) },
    { id: 'pul', label: 'O‘g‘irlangan pul sherikda qolgani', norm: 'JPK 22-modda', fields: ['aniqladi'], test: re('pul', 'sumka') },
    { id: 'shaxs', label: ctx.confession ? `Sherikning F.I.Sh.: ${JAVLON.fio}` : 'Sherik haqidagi ma’lum ma’lumot («Javlon», telefon aloqasi)', norm: 'JPK 332-modda', critical: true, fields: ['shaxs'], test: ctx.confession ? re('toshmatov') : re('javlon') },
    { id: 'asos', label: 'Ajratish asosi: sherikning qayerdaligi noma’lum, Karimov ishini kechiktirmaslik', norm: 'JPK 332-modda', critical: true, fields: ['asos'], test: re('nomalum', 'topilmagan', 'aniqlanmagan', 'yashiringan', 'qochgan', 'qidiruv') },
    { id: 'qidiruv', label: 'Qidiruv choralari (tezkor xizmatga topshiriq, qidiruv e’lon qilish)', norm: 'JPK 332-modda', critical: true, fields: ['qidiruv'], test: re('qidiruv', 'tezkor', 'izla') },
    { id: 'prokuror', label: 'Nusxasi prokurorga yuboriladi', norm: 'JPK 332-modda', fields: ['prokuror'], test: re('prokuror') },
  ],
  sample: (ctx) => ({
    sana: SPLIT_DATE,
    tuzuvchi: tuzuvchiSample(ctx.student),
    ish: SCENE_CASE.caseNumber,
    aniqladi: ctx.confession
      ? `Ayblanuvchi ${PERSONS.gumon.fio}ning ko‘rsatmasi va kompyuter-texnik ekspertiza xulosasiga ko‘ra, jinoyat ${JAVLON.fio} bilan oldindan til biriktirib sodir etilgan: Javlon ${JAVLON.car} avtomobilida ko‘chada kutib turgan va ${fmtSum(STOLEN_SUM)} so‘m pul solingan sumkani olib ketgan. Hozirda uning ${JAVLON.where}.`
      : `Kompyuter-texnik ekspertiza xulosasiga ko‘ra, Karimovning telefonidan 02:24 da «Javlon» nomli abonentga qo‘ng‘iroq qilingan; guvoh kechqurun ko‘chada kumush rang «Cobalt» avtomobilini ko‘rgan. «Javlon»ning jinoyatdagi roli va pul solingan sumkaning taqdiri aniqlanmagan, uning qayerdaligi noma’lum.`,
    shaxs: ctx.confession ? `${JAVLON.fio}, ${JAVLON.born}da tug‘ilgan, ${JAVLON.car}` : '«Javlon» ismli shaxs, telefon abonenti, kumush rang «Cobalt» avtomobilidan foydalanadi',
    asos: 'sherikning qayerdaligi noma’lum, uni qidirish ayblanuvchi Karimov S.B. ishini tergov qilishni kechiktiradi, ajratish ish holatlarini har tomonlama tekshirishga to‘sqinlik qilmaydi',
    qidiruv: 'Yunusobod tumani IIB tezkor xizmatiga sherikni aniqlash va qidirish, «Cobalt» avtomobili va pullarni izlash bo‘yicha topshiriq berilsin; qidiruv e’lon qilinsin.',
    prokuror: 'Yunusobod tumani prokurori',
  }),
};

// ------------------------------------------------------------------ 3. Ayblov xulosasi

const XULOSA: DocSpec = {
  id: 'xulosa',
  title: 'ayblov xulosasi',
  heading: 'Ayblov xulosasini yozing',
  short: 'Ayblov xulosasi',
  basis: 'JPK 379, 380-moddalar',
  captions: {
    modda: 'JK moddasi, qismi, bandi',
    fio: 'ayblanuvchining F.I.Sh.',
    ish: 'jinoyat ishi raqami',
    holat: 'jinoyat mohiyati: vaqt, joy, usul, sherik, oqibat va zarar',
    dalillar: 'ayblovni tasdiqlovchi dalillar ro‘yxati',
    korsatma: 'ayblanuvchining ayblovga munosabati va ko‘rsatmasi',
    himoya: 'himoya dalillari (alibi) va ularning tekshirilishi',
    holatlar: 'javobgarlikni yengillashtiruvchi va og‘irlashtiruvchi holatlar',
    zarar: 'zarar, uni qoplash choralari, fuqaroviy da’vo',
    ajratilgan: 'boshqa ishtirokchi bo‘yicha ajratilgan materiallar',
    xulosa: 'kim, qaysi modda bilan ayblanadi',
    ilova: 'chaqiriladigan shaxslar ro‘yxati, ashyoviy dalillar, ehtiyot chorasi',
    sana: 'kun, oy, yil',
    tuzuvchi: 'tergovchining mansabi, F.I.Sh.',
  },
  blocks: [
    { k: 'right', lines: ['«TASDIQLAYMAN»', 'Yunusobod tumani prokurori', '_______________', '«___» __________ 20__ y.'] },
    { k: 'title', text: 'AYBLOV XULOSASI' },
    { k: 'p', s: ['O‘zbekiston Respublikasi JKning ', { f: 'modda', w: '100%' }, ' bilan ayblangan ', { f: 'fio', w: '100%' }, 'ga nisbatan № ', { f: 'ish', w: '14em', cap: false }, ' jinoyat ishi bo‘yicha'] },
    { k: 'gap' },
    { k: 'p', s: ['Dastlabki tergov natijasida quyidagilar aniqlandi:'] },
    { k: 'area', f: 'holat', rows: 6 },
    { k: 'p', s: ['Ayblanuvchining aybi quyidagi dalillar bilan tasdiqlanadi:'] },
    { k: 'area', f: 'dalillar', rows: 4 },
    { k: 'p', s: ['Ayblanuvchi ayblovga munosabati bo‘yicha:'] },
    { k: 'area', f: 'korsatma', rows: 2 },
    { k: 'p', s: ['Himoya dalillari va ularning tekshirilishi:'] },
    { k: 'area', f: 'himoya', rows: 2 },
    { k: 'p', s: ['Javobgarlikni yengillashtiruvchi va og‘irlashtiruvchi holatlar:'] },
    { k: 'area', f: 'holatlar', rows: 2 },
    { k: 'p', s: ['Yetkazilgan zarar va uni qoplash:'] },
    { k: 'area', f: 'zarar', rows: 2 },
    { k: 'p', s: ['Jinoyatning boshqa ishtirokchisi:'] },
    { k: 'area', f: 'ajratilgan', rows: 2 },
    { k: 'p', s: ['Yuqoridagilarga asoslanib:'] },
    { k: 'area', f: 'xulosa', rows: 2 },
    { k: 'p', s: ['Jinoyat ishi JPKning 381-moddasiga muvofiq prokurorga yuborilsin.'] },
    { k: 'p', s: ['Ilova (JPK 380-modda):'] },
    { k: 'area', f: 'ilova', rows: 2 },
    { k: 'gap' },
    { k: 'row', s: [{ f: 'sana', w: '16em' }, { f: 'tuzuvchi', w: '18em' }] },
  ],
  checks: (ctx) => [
    { id: 'modda', label: 'Kirish qismida JK 164-moddasi 4-qismi «a» bandi', norm: 'JPK 379-modda', critical: true, fields: ['modda'], test: art164 },
    { id: 'fio', label: 'Ayblanuvchi: Karimov Sardor Baxtiyorovich', norm: 'JPK 379-modda', critical: true, fields: ['fio'], test: karimov },
    { id: 'ish', label: `Jinoyat ishi raqami (${SCENE_CASE.caseNumber})`, norm: 'JPK 379-modda', fields: ['ish'], test: (d) => d.digits.includes(CASE_DIGITS) },
    { id: 'holat', label: 'Jinoyat mohiyati: joy, pichoq bilan hujum, seyfdagi pul', norm: 'JPK 379-modda', critical: true, fields: ['holat'], test: scene },
    { id: 'vaqt', label: 'Sodir etilgan vaqt (3-dekabr kechasi)', norm: 'JPK 379-modda', fields: ['holat'], test: night },
    { id: 'kirish', label: 'Deraza orqali turar joyga kirish', norm: 'JK 164-modda', fields: ['holat'], test: re('deraza', 'kirib', 'turar joy') },
    { id: 'jaroh', label: 'Jabrlanuvchiga yetkazilgan jarohat', norm: 'JPK 379-modda', fields: ['holat'], test: re('jaroh', 'bilak') },
    ...(ctx.confession ? [{ id: 'guruh', label: 'Sherik bilan oldindan til biriktirib (Javlon)', norm: 'JK 164-modda 2-qism «b»', critical: true, fields: ['holat'], test: group }] : []),
    { id: 'dalillar', label: 'Dalillar ro‘yxati: kamida to‘rt xil manba', norm: 'JPK 379-modda', critical: true, fields: ['dalillar'], test: (d) => evidenceHits(d) >= 4 },
    { id: 'maqbul', label: 'Dalil bo‘lmagan ma’lumot ko‘rsatilmagan', norm: 'JPK 81-modda', critical: true, fields: ['dalillar'], test: noBadEvidence },
    {
      id: 'korsatma',
      label: ctx.confession ? 'Ayblanuvchining munosabati: aybini tan olgani' : 'Ayblanuvchining munosabati: aybini tan olmagani',
      norm: 'JPK 379-modda',
      fields: ['korsatma'],
      test: ctx.confession ? re('tan ol', 'iqror', 'aybini') : re('tan olmad', 'rad', 'bosh tort', 'korsatma bermad'),
    },
    { id: 'himoya', label: ctx.alibiChecked ? 'Alibi tekshirildi: onasi tasdiqlamadi' : 'Himoya dalillari (alibi) va ularning tekshirilishi', norm: 'JPK 379-modda', fields: ['himoya'], test: ctx.alibiChecked ? (d) => re('alibi', 'onasi', 'karimova')(d) && re('tasdiqlanmad', 'tasdiqlamad', 'bilmay', 'uxla')(d) : re('alibi', 'onasi') },
    { id: 'holatlar', label: 'Yengillashtiruvchi va og‘irlashtiruvchi holatlar', norm: 'JPK 379-modda', fields: ['holatlar'], test: re('yengillashtir', 'ogirlashtir', 'aniqlanmad', 'mavjud emas') },
    { id: 'zarar', label: `Zarar (${fmtSum(STOLEN_SUM)} so‘m) va qoplanishi`, norm: 'JPK 379-modda', fields: ['zarar'], test: (d) => sum230(d) && re('qoplanmag', 'undiril', 'davo', 'qidiruv', 'topilmag')(d) },
    ...(ctx.davo ? [{ id: 'davo', label: 'Fuqaroviy da’vo (jabrlanuvchi fuqaroviy da’vogar)', norm: 'JPK 379-modda', fields: ['zarar'], test: re('davo', 'fuqaroviy') }] : []),
    { id: 'ajratilgan', label: 'Sherikka nisbatan materiallar alohida ish yuritishga ajratilgani', norm: 'JPK 332, 379-moddalar', critical: true, fields: ['ajratilgan'], test: (d) => re('ajratil', 'alohida')(d) && re('javlon', 'sherik')(d) },
    { id: 'xulosa', label: 'Xulosa: Karimov JK 164-moddasi 4-qismi «a» bandi bilan ayblanadi', norm: 'JPK 379-modda', critical: true, fields: ['xulosa'], test: (d) => /karimov/.test(d.norm) && art164(d) },
    { id: 'faqat', label: 'Ayblov faqat jalb qilingan shaxsga: Javlon ayblanuvchi sifatida ko‘rsatilmagan', norm: 'JPK 361, 379-moddalar', critical: true, fields: ['xulosa'], test: (d) => d.words > 0 && !/javlon|toshmatov/.test(d.norm) },
    { id: 'ilova', label: 'Ilova: chaqiriladigan shaxslar ro‘yxati, ashyoviy dalillar, ehtiyot chorasi (kamida ikkitasi)', norm: 'JPK 380-modda', fields: ['ilova'], test: (d) => [/royxat|chaqiril/, /ashyoviy|dalil/, /ehtiyot|qamoq/].filter((r) => r.test(d.norm)).length >= 2 },
    { id: 'sana', label: 'Tuzilgan sana', norm: 'JPK 379-modda', critical: true, fields: ['sana'], test: common.date().test },
    { id: 'tuzuvchi', label: 'Tergovchining mansabi va F.I.Sh.', norm: 'JPK 379-modda', critical: true, fields: ['tuzuvchi'], test: tergovchi(ctx.student) },
  ],
  sample: (ctx) => ({
    modda: '164-moddasi 4-qismi «a» bandi',
    fio: PERSONS.gumon.fio,
    ish: SCENE_CASE.caseNumber,
    holat:
      `Ayblanuvchi ${PERSONS.gumon.fio} ${ctx.confession ? `${JAVLON.fio} bilan oldindan til biriktirib, ` : ''}2026-yil 3-dekabr kuni soat 02:00 lar atrofida Toshkent shahri, Yunusobod tumani, Bodomzor ko‘chasi, 14-uyga oshxona derazasini yassi asbob bilan qisib ochib, turar joyga g‘ayriqonuniy kirgan. ` +
      `U uy egasi R. Aliyevga oshxona pichog‘i bilan hujum qilib, chap bilagiga tan jarohati yetkazgan, seyfni ochishga majburlab, ${fmtSum(STOLEN_SUM)} so‘m naqd pulni talon-toroj qilgan (${STOLEN_BHM} BHM — juda ko‘p miqdor).` +
      (ctx.confession ? ' Javlon «Cobalt» avtomobilida ko‘chada kutib turgan va pul solingan sumkani olib ketgan.' : ''),
    dalillar:
      'Hodisa joyini ko‘zdan kechirish bayonnomasi; daktiloskopik ekspertiza xulosasi (pichoq va eshik tutqichidagi barmoq izlari Karimovniki); kompyuter-texnik ekspertiza xulosasi (hovlidagi telefon Karimovniki); trasologik ekspertiza xulosasi (krossovka izi, 8 mm asbob izi); ushlashda aniqlangan kaftdagi kesik; guvoh B. Yusupov va jabrlanuvchi R. Aliyev ko‘rsatmalari.',
    korsatma: ctx.confession ? 'Ayblanuvchi advokat ishtirokida aybini tan oldi va sherigi Javlonning rolini ko‘rsatdi.' : 'Ayblanuvchi aybini tan olmadi, ko‘rsatma berishdan bosh tortdi.',
    himoya: ctx.alibiChecked ? `Ayblanuvchining alibisi tekshirildi: onasi Karimova D.E. so‘roq qilindi, u kechasi o‘g‘li uyda bo‘lganini tasdiqlamadi (uxlab qolgan). Alibi tasdiqlanmadi.` : 'Ayblanuvchi alibi (onasi bilan uyda) da’vo qildi.',
    holatlar: 'Javobgarlikni yengillashtiruvchi holat: aybini tan olgani. Og‘irlashtiruvchi holatlar aniqlanmadi (sudlanganlik masalasi sud tomonidan baholanadi).',
    zarar: `Yetkazilgan zarar — ${fmtSum(STOLEN_SUM)} so‘m, qoplanmagan; pullar sherikda qolgan, qidiruv davom etmoqda.${ctx.davo ? ' Jabrlanuvchi fuqaroviy da’vogar deb topilgan, da’vo ishga qo‘shilgan.' : ''}`,
    ajratilgan: `Sherik ${ctx.confession ? JAVLON.fio : '«Javlon»'}ga nisbatan materiallar ${SPLIT_DATE} kuni alohida ish yuritishga ajratilgan, u qidiruvga berilgan.`,
    xulosa: `${PERSONS.gumon.fio} O‘zbekiston Respublikasi JKning 164-moddasi 4-qismi «a» bandida nazarda tutilgan jinoyatni sodir etishda ayblanadi.`,
    ilova: `Sudga chaqiriladigan shaxslar ro‘yxati; ashyoviy dalillar (pichoq, qo‘lqop, telefon, krossovka, montirovka) ro‘yxati; ehtiyot chorasi — ${PREVENTIVE}.`,
    sana: END_DATE,
    tuzuvchi: tuzuvchiSample(ctx.student),
  }),
};

export const S6_DOCS: Record<S6DocId, DocSpec> = { jalb: JALB, ajratish: AJRATISH, xulosa: XULOSA };

/** Ish faktlari (chap panel va AI prokuror uchun) */
export function s6Facts(ctx: S6Ctx): string[] {
  return [
    `Ish № ${SCENE_CASE.caseNumber}; ${SCENE_CASE.address}; 2026-yil 3-dekabr, 02:00 lar`,
    `Ayblanuvchi: ${PERSONS.gumon.fio}, ${PERSONS.gumon.born}; ${PERSONS.gumon.record}`,
    `Hujum: oshxona pichog‘i, R. Aliyevning chap bilagi jarohatlangan; kirish — oshxona derazasi qisib ochilgan`,
    `Zarar: ${fmtSum(STOLEN_SUM)} so‘m (${STOLEN_BHM} BHM — juda ko‘p miqdor), qoplanmagan`,
    ctx.confession ? `Sherik: ${JAVLON.fio} — ${JAVLON.role}; ${JAVLON.where}` : 'Sherik: telefonda 02:24 da «Javlon»ga qo‘ng‘iroq; kelishuv isbotlanmagan',
    ctx.alibiChecked ? `Alibi: ${ALIBI_TEXT}` : 'Alibi: ayblanuvchi kechasi onasi bilan uyda bo‘lganini da’vo qiladi',
    `Ehtiyot chorasi: ${PREVENTIVE}`,
    `Himoyachi: advokat ${LAWYER.fio} (${LAWYER.org}, order ${LAWYER.order})`,
  ];
}
