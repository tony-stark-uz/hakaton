// 4-bosqich: «Jinoyat ishini qo'zg'atish va uni o'z ish yurituviga qabul qilish to'g'risida QAROR».
// Talaba o'zi yozadi; har bir maydon 1–3-bosqichlardagi faktlar va 2-qadamdagi kvalifikatsiya bilan solishtiriladi.
// Normalar: JPK 321, 322, 323, 329–331, 336-moddalar; JK 164-modda. Huquqshunos tomonidan tekshirilishi kerak.
import { ACCEPT_THRESHOLD, analyse, common, normalizeText, re, type CheckFn, type NormDoc } from '../../utils/practiceEngine';
import { SCENE_CASE } from './stage2Data';
import { PROTOCOL_DATE } from './stage2Protocol';
import { BHM, CORRECT_FORMULA, STOLEN_BHM, STOLEN_SUM, fmtSum } from './stage4Data';

export type Q4FieldId = 'sana' | 'hudud' | 'tuzuvchi' | 'material' | 'aniqladi' | 'sabab' | 'asos' | 'modda' | 'qabul' | 'prokuror' | 'xabar' | 'choralar';
export type Q4Fields = Partial<Record<Q4FieldId, string>>;

export const Q4_CAPTION: Record<Q4FieldId, string> = {
  sana: 'kun, oy, yil',
  hudud: 'joy',
  tuzuvchi: 'tergovchining mansabi, unvoni, F.I.Sh.',
  material: 'tekshiruv materiali raqami',
  aniqladi: 'qachon, qayerda, nima sodir bo‘lgan, qanday zarar yetkazilgan',
  sabab: 'ish qo‘zg‘atish uchun sabab',
  asos: 'jinoyat alomatlarini ko‘rsatuvchi yetarli ma’lumotlar',
  modda: 'JK moddasi, qismi va bandi',
  qabul: 'kimning ish yurituviga',
  prokuror: 'nazorat qiluvchi prokuror',
  xabar: 'kim xabardor qilinadi',
  choralar: 'dalillarni saqlash va jinoyatchini izlash bo‘yicha zudlik choralari',
};

export const Q4_TITLE = 'Jinoyat ishini qo‘zg‘atish va uni o‘z ish yurituviga qabul qilish to‘g‘risida qaror';
export const Q4_BASIS = 'JPK 321, 322, 329–331, 336-moddalar';
export const Q4_STATIC = {
  boshi: 'Yuqoridagilarga asoslanib, O‘zbekiston Respublikasi JPKning 321, 322, 329, 330, 331 va 336-moddalarini qo‘llab,',
};

export interface Q4Ctx {
  student: string;
  regNo: string;
}

export interface Q4Check {
  id: string;
  label: string;
  norm: string;
  critical?: boolean;
  fields: Q4FieldId[];
  test: CheckFn;
}

const SUSPECT = /karimov|sardor/;
const PART4 = /\b4\s*-?\s*(chi\s*)?qism|tortinchi\s*qism/;
const BAND_A = /"a"|\ba\s*-?\s*band|\ba\)|\(a\)/;

export function buildQ4Checks(ctx: Q4Ctx): Q4Check[] {
  const surname = normalizeText(ctx.student.split(' ')[0] ?? '');
  const regDigits = ctx.regNo.replace(/\D/g, '');
  const asosHits = (d: NormDoc) => [/jaroh/, /pichoq/, /deraza|rom/, /seyf|pul/, /\biz|qon/].filter((r) => r.test(d.norm)).length;
  return [
    { id: 'sana', label: 'Qaror sanasi (kun, oy, yil)', norm: 'JPK 331-modda', critical: true, fields: ['sana'], test: common.date().test },
    { id: 'hudud', label: 'Qaror chiqarilgan joy', norm: 'JPK 331-modda', fields: ['hudud'], test: re('toshkent', 'shahar', 'shahri', 'tuman') },
    { id: 'tuzuvchi', label: 'Tergovchining mansabi, unvoni va F.I.Sh.', norm: 'JPK 331-modda', critical: true, fields: ['tuzuvchi'], test: (d) => re('tergovchi')(d) && (!surname || d.norm.includes(surname)) },
    { id: 'material', label: `Tekshiruv materiali raqami (${ctx.regNo})`, norm: 'JPK 329-modda', fields: ['material'], test: (d) => (regDigits ? d.digits.includes(regDigits) : false) || re('m0126294')(d) },
    { id: 'holat', label: 'Ish holatlari: qayerda, nima sodir bo‘lgan (hujum, pichoq, seyfdagi pul)', norm: 'JPK 331-modda', critical: true, fields: ['aniqladi'], test: (d) => re('bodomzor')(d) && re('pichoq', 'hujum')(d) && re('seyf', 'pul')(d) },
    { id: 'vaqt', label: 'Sodir etilgan vaqt (3-dekabr, tungi soat)', norm: 'JPK 331-modda', fields: ['aniqladi'], test: re('3.?dekabr', '03\\.12', '02.?17', '0217') },
    { id: 'zarar', label: 'Yetkazilgan zarar miqdori (jabrlanuvchining tushuntirishi)', norm: 'JK 164-modda', fields: ['aniqladi', 'asos'], test: (d) => d.digits.includes('230000000') || /230\s*(mln|million)/.test(d.norm) },
    {
      id: 'fakt',
      label: 'Ish fakt bo‘yicha qo‘zg‘atiladi: gumon qilinuvchi hali aniqlanmagan, hech kim nomlanmagan',
      norm: 'JPK 331-modda',
      critical: true,
      fields: ['aniqladi', 'asos', 'modda', 'qabul', 'xabar', 'choralar'],
      // talabaning o'z familiyasi (masalan, «Karimova») gumondor deb hisoblanmasin
      test: (d) => !SUSPECT.test(surname ? d.norm.split(surname).join(' ') : d.norm),
    },
    { id: 'sabab', label: 'Ish qo‘zg‘atish sababi (102 xabari / raport / bevosita aniqlash)', norm: 'JPK 322-modda', critical: true, fields: ['sabab'], test: re('102', 'xabar', 'raport', 'ariza', 'bevosita') },
    { id: 'anonim', label: 'Anonim xabar sabab yoki asos sifatida ko‘rsatilmagan', norm: 'JPK 323-modda', fields: ['sabab', 'asos'], test: (d) => d.words > 0 && !/anonim|sms|imzosiz/.test(d.norm) },
    { id: 'asos', label: 'Asoslar: jinoyat alomatlarini ko‘rsatuvchi kamida ikkita aniq ma’lumot', norm: 'JPK 322-modda', critical: true, fields: ['asos'], test: (d) => asosHits(d) >= 2 },
    { id: 'modda', label: 'JK moddasi, qismi va bandi — oxirgi ma’lumotlarga ko‘ra to‘g‘ri kvalifikatsiya', norm: 'JPK 331-modda; JK 164-modda', critical: true, fields: ['modda'], test: (d) => /164/.test(d.norm) && PART4.test(d.norm) && BAND_A.test(d.norm) },
    { id: 'belgilar', label: 'Kvalifikatsiya belgilari bayon qilingan: qurol sifatidagi buyum, uyga kirish, zarar miqdori', norm: 'JK 164-modda', fields: ['aniqladi', 'asos', 'modda'], test: (d) => re('pichoq', 'qurol')(d) && re('uy', 'turar joy', 'kirib', 'deraza')(d) && re('juda kop', '230')(d) },
    { id: 'qabul', label: 'Ish o‘z ish yurituviga qabul qilingan', norm: 'JPK 331, 336-moddalar', critical: true, fields: ['qabul'], test: (d) => /\boz\b|tergovchi/.test(d.norm) || (!!surname && d.norm.includes(surname)) },
    { id: 'prokuror', label: 'Qaror nusxasi nazorat qiluvchi prokurorga yuboriladi', norm: 'JPK 331, 336-moddalar', critical: true, fields: ['prokuror'], test: re('prokuror') },
    { id: 'xabar', label: 'Jabrlanuvchi (arizachi) xabardor qilinadi', norm: 'JPK 331-modda', fields: ['xabar'], test: re('aliyev', 'jabrlanuvchi', 'arizachi', 'qoshni') },
    { id: 'choralar', label: 'Zudlik choralari: izlash, dalillarni saqlash, ekspertizalar', norm: 'JPK 331-modda', fields: ['choralar'], test: re('qidiruv', 'izla', 'ushla', 'tezkor', 'ekspertiza', 'saqla') },
  ];
}

export interface Q4Outcome {
  id: string;
  label: string;
  norm: string;
  critical: boolean;
  passed: boolean;
  fields: Q4FieldId[];
}
export interface Q4Report {
  score: number;
  outcomes: Q4Outcome[];
  criticalMissing: Q4Outcome[];
  accepted: boolean;
}

export function runQ4Checks(fields: Q4Fields, checks: Q4Check[]): Q4Report {
  const cache = new Map<string, NormDoc>();
  const doc = (ids: Q4FieldId[]) => {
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

/** Namuna (qabul qilingandan keyin ko'rsatiladi) */
export function buildQ4Sample(ctx: Q4Ctx): Q4Fields {
  return {
    sana: PROTOCOL_DATE,
    hudud: 'Toshkent shahri',
    tuzuvchi: `Yunusobod tumani IIB Tergov bo‘limi tergovchisi, leytenant ${ctx.student}`,
    material: ctx.regNo,
    aniqladi:
      `${PROTOCOL_DATE} kuni soat 02:00 lar atrofida Toshkent shahri, Yunusobod tumani, Bodomzor ko‘chasi, 14-uyga noma’lum shaxs oshxona derazasini qisib ochib, g‘ayriqonuniy kirgan. ` +
      `U uy egasi R. Aliyevga pichoq bilan hujum qilib, chap bilagiga tan jarohati yetkazgan va seyfdagi ${fmtSum(STOLEN_SUM)} so‘m naqd pulni olib qochgan. ` +
      `Yetkazilgan zarar bazaviy hisoblash miqdorining ${STOLEN_BHM} baravarini, ya’ni juda ko‘p miqdorni tashkil etadi.`,
    sabab: `fuqaroning 102 xizmatiga qilgan xabari (${PROTOCOL_DATE}, soat 02:17, ro‘yxat № ${ctx.regNo}) va tergovchi tomonidan voqea joyida jinoyat alomatlarining bevosita aniqlanishi`,
    asos:
      'Hodisa joyini ko‘zdan kechirish bayonnomasi: oshxona derazasi romi qisib ochilgan, seyf ochiq, qonli pichoq, qon izlari va qo‘lqop olib qo‘yilgan; ' +
      `tez yordam ma’lumotnomasi: jabrlanuvchining bilagida kesilgan jarohat; jabrlanuvchining tushuntirishi: ${fmtSum(STOLEN_SUM)} so‘m olingan.`,
    modda: `O‘zbekiston Respublikasi JKning 164-moddasi 4-qismi «a» bandi (shuningdek, 2-qismi «a» bandi, 3-qismi «v» bandida nazarda tutilgan belgilar)`,
    qabul: 'o‘z',
    prokuror: 'Yunusobod tumani prokurori',
    xabar: 'jabrlanuvchi R. Aliyev va arizachi (qo‘shni)',
    choralar: 'Jinoyatni sodir etgan shaxsni aniqlash va qidirish bo‘yicha tezkor-qidiruv tadbirlari o‘tkazilsin, olib qo‘yilgan dalillar saqlansin, tayinlangan ekspertizalar xulosalari olinsin.',
  };
}

/** AI prokuror uchun hujjatning yaxlit matni */
export function assembleQ4Text(f: Q4Fields): string {
  const v = (k: Q4FieldId) => (f[k] ?? '').trim() || '____';
  return [
    'QAROR (jinoyat ishini qo‘zg‘atish va uni o‘z ish yurituviga qabul qilish to‘g‘risida)',
    `${v('sana')}, ${v('hudud')}`,
    `${v('tuzuvchi')}, № ${v('material')} tekshiruv materialini ko‘rib chiqib,`,
    'ANIQLADIM:',
    v('aniqladi'),
    `Ish qo‘zg‘atish uchun sabab: ${v('sabab')}.`,
    `Asoslar: ${v('asos')}`,
    Q4_STATIC.boshi,
    'QAROR QILDIM:',
    `1. Sodir etilgan qilmish yuzasidan ${v('modda')} alomatlari bo‘yicha jinoyat ishi qo‘zg‘atilsin.`,
    `2. Jinoyat ishi ${v('qabul')} ish yurituviga qabul qilinsin va dastlabki tergov boshlansin.`,
    `3. Qaror nusxasi ${v('prokuror')}ga darhol yuborilsin.`,
    `4. Ish qo‘zg‘atilgani haqida ${v('xabar')} xabardor qilinsin.`,
    `5. ${v('choralar')}`,
  ].join('\n');
}

export const Q4_FACTS = [
  `Material: 102 xabari, ${PROTOCOL_DATE}, 02:17; manzil: ${SCENE_CASE.address}`,
  'Hujum: pichoq bilan, jabrlanuvchi R. Aliyev bilagidan yengil jarohatlangan; seyf ochilgan',
  'Kirish: oshxona derazasi qisib ochilgan (turar joyga g‘ayriqonuniy kirish)',
  `Zarar: ${fmtSum(STOLEN_SUM)} so‘m (BHM ${fmtSum(BHM)} so‘m bo‘yicha ${STOLEN_BHM} baravar — juda ko‘p miqdor)`,
  'Gumon qilinuvchi aniqlanmagan — ish fakt bo‘yicha qo‘zg‘atiladi',
  `To‘g‘ri kvalifikatsiya: ${CORRECT_FORMULA}`,
];
