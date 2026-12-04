// 3-bosqich: ekspertiza tayinlash to'g'risida QAROR — talaba bitta turini (asosan biologik/DNK) o'zi yozadi,
// qolgan turlar bo'yicha qarorlar uning saralashi asosida avtomatik tuziladi.
// Har bir maydon talabaning 2-bosqichdagi HAQIQIY harakatlari (nima olingan, qanday qadoqlangan) bilan solishtiriladi.
// JPK havolalari (22-bob, 172–187-moddalar; 68, 179, 180-moddalar) huquqshunos tomonidan tekshirilishi kerak.
import { ACCEPT_THRESHOLD, analyse, common, normalizeText, re, type CheckFn, type NormDoc } from '../../utils/practiceEngine';
import { EVIDENCE_NOTES, PackageKind, SCENE_CASE } from './stage2Data';
import { evidenceById, protocolCtx, PROTOCOL_DATE } from './stage2Protocol';
import { EXPERTISES, PLANS, VICTIM_ID } from './stage3Data';
import type { ExpertiseId, RouteState, SeizedItem } from './routeStore';

// ------------------------------------------------------------------ blanka maydonlari

export type QFieldId = 'sana' | 'hudud' | 'tuzuvchi' | 'ish' | 'aniqladi' | 'turi' | 'muassasa' | 'savollar' | 'obyektlar' | 'tanish';
export type QFields = Partial<Record<QFieldId, string>>;

export const Q_CAPTION: Record<QFieldId, string> = {
  sana: 'kun, oy, yil',
  hudud: 'joy',
  tuzuvchi: 'tergovchining mansabi, unvoni, F.I.Sh.',
  ish: 'tekshiruv materiali raqami',
  aniqladi: 'ish holatlari va ekspertiza tayinlash sabablari',
  turi: 'ekspertiza turi',
  muassasa: 'ekspertiza muassasasi',
  savollar: 'ekspert oldiga qo‘yiladigan savollar — aniq va raqamlangan',
  obyektlar: 'obyektlar: qachon, qayerda olingan, qanday qadoqlangan va muhrlangan',
  tanish: 'kim qaror bilan tanishtiriladi',
};

export const Q_BASIS = 'JPK 22-bob (172–187-moddalar)';
export const VICTIM_NAME = 'R. Aliyev';

/** Ekspertiza turiga xos ma'lumotlar: nomi (qarordagi), muassasa, savollar va tekshiruv kalitlari */
const TYPE_META: Record<ExpertiseId, { name: string; nameRe: string; inst: string; qKey: string; questions: string[] }> = {
  biologik: {
    name: 'sud-biologik (DNK-genetik)',
    nameRe: 'biolog|dnk|genetik',
    inst: 'O‘zbekiston Respublikasi IIV Ekspert-kriminalistika bosh markazi',
    qKey: 'qon|biolog|dnk|ter|soch',
    questions: [
      'Taqdim etilgan obyektlarda qon, ter yoki boshqa biologik izlar bormi?',
      'Aniqlangan izlar odamnikimi, agar odamniki bo‘lsa — qaysi jinsdagi shaxsga tegishli?',
      'Izlardan DNK profilini ajratib olish mumkinmi?',
      `Obyektlardagi biologik izlar jabrlanuvchi ${VICTIM_NAME}ning solishtirma qon namunasi bilan mos keladimi?`,
      'Turli obyektlardagi jabrlanuvchiga tegishli bo‘lmagan izlar bitta shaxsga tegishlimi?',
    ],
  },
  daktilo: {
    name: 'daktiloskopik',
    nameRe: 'daktilo',
    inst: 'O‘zbekiston Respublikasi IIV Ekspert-kriminalistika bosh markazi',
    qKey: 'iz|barmoq|kaft',
    questions: [
      'Taqdim etilgan obyektlarda qo‘l (barmoq, kaft) izlari bormi?',
      'Aniqlangan izlar shaxsni identifikatsiya qilish uchun yaroqlimi?',
      `Izlar jabrlanuvchi ${VICTIM_NAME}ning daktiloskopik kartasidagi izlar bilan mos keladimi?`,
      'Unga tegishli bo‘lmagan yaroqli izlar AFIS bazasidagi shaxslardan biriga tegishlimi?',
    ],
  },
  trasologik: {
    name: 'trasologik',
    nameRe: 'traso',
    inst: 'O‘zbekiston Respublikasi IIV Ekspert-kriminalistika bosh markazi',
    qKey: 'iz|poyabzal|asbob',
    questions: [
      'Obyektlarda qanday izlar (poyabzal, buzish asbobi) mavjud?',
      'Izlar qanday turdagi poyabzal yoki asbob bilan qoldirilgan, uning o‘lchami qanday?',
      'Izlar uni qoldirgan buyumni identifikatsiya qilish uchun yaroqlimi?',
    ],
  },
  sovuqqurol: {
    name: 'sovuq qurol',
    nameRe: 'sovuq qurol',
    inst: 'O‘zbekiston Respublikasi IIV Ekspert-kriminalistika bosh markazi',
    qKey: 'sovuq qurol|pichoq|buyum',
    questions: [
      'Taqdim etilgan pichoq sovuq qurol hisoblanadimi?',
      'Agar hisoblanmasa — u qanday turdagi buyum va qanday usulda tayyorlangan?',
    ],
  },
  kompyuter: {
    name: 'kompyuter-texnik',
    nameRe: 'kompyuter',
    inst: 'O‘zbekiston Respublikasi IIV Ekspert-kriminalistika bosh markazi',
    qKey: 'telefon|xotira|qongiroq|malumot',
    questions: [
      'Telefon xotirasida qanday ma’lumotlar (qo‘ng‘iroqlar, xabarlar, joylashuv tarixi) saqlangan?',
      '2026-yil 2–3-dekabr kunlari qanday qo‘ng‘iroq va xabarlar bo‘lgan?',
      'Qurilmadagi hisob qaydnomalari kimga tegishli?',
    ],
  },
  sudtibbiy: {
    name: 'sud-tibbiy',
    nameRe: 'sud.?tibbiy',
    inst: 'Toshkent shahar sud-tibbiy ekspertiza byurosi',
    qKey: 'jaroh|tan',
    questions: [
      `Jabrlanuvchi ${VICTIM_NAME}da qanday tan jarohatlari bor?`,
      'Jarohatlar qanday usulda va qanday buyum bilan yetkazilgan?',
      'Jarohatlar qachon yetkazilgan?',
      'Jarohatlar sog‘liqqa qanday darajada zarar yetkazgan?',
    ],
  },
  xatshunoslik: {
    name: 'xatshunoslik',
    nameRe: 'xatshunos',
    inst: 'O‘zbekiston Respublikasi IIV Ekspert-kriminalistika bosh markazi',
    qKey: 'qolyozma|imzo|matn',
    questions: ['Qo‘lyozma matn kim tomonidan bajarilgan?'],
  },
};

export const expertiseName = (t: ExpertiseId) => TYPE_META[t].name;
export const expertiseInst = (t: ExpertiseId) => TYPE_META[t].inst;
export const expertiseQuestions = (t: ExpertiseId) => TYPE_META[t].questions;
export const expertiseTitle = (t: ExpertiseId) => EXPERTISES.find((x) => x.id === t)?.title ?? t;

const PKG_TO: Record<PackageKind, string> = {
  qogoz: 'qog‘oz konvertga',
  karton: 'karton qutiga',
  polietilen: 'polietilen paketga',
  ekranlangan: 'ekranlangan (Faraday) paketga',
};
const PKG_RE: Record<PackageKind, RegExp> = {
  qogoz: /qogoz/,
  karton: /karton/,
  polietilen: /polietilen|sellofan/,
  ekranlangan: /ekranlang|faraday/,
};

// ------------------------------------------------------------------ kontekst

export interface QarorObject {
  id: string;
  no?: number;
  title: string;
  item?: SeizedItem;
}

export interface QarorCtx {
  student: string;
  type: ExpertiseId;
  objects: QarorObject[];
  /** Muhrlangan, olib qo'yilgan barcha dalillar (soxtalikni tekshirish uchun) */
  seized: SeizedItem[];
  start: string;
  end: string;
  /** Tekshiruv materiali raqami (1-bosqichda ro'yxatga olingan) — ish hali qo'zg'atilmagan */
  regNo: string;
}

/** Ob'ektlar: muhrlangan dalillar + jabrlanuvchi; tayinlash bo'yicha guruhlanadi */
export function objectsFor(route: RouteState, type: ExpertiseId): QarorObject[] {
  const seized = [...route.s2.seized].filter((s) => s.sealed).sort((a, b) => a.no - b.no);
  const list: QarorObject[] = seized
    .filter((s) => (route.s3.assigned[s.id] ?? []).includes(type))
    .map((s) => ({ id: s.id, no: s.no, title: evidenceById(s.id).title, item: s }));
  if ((route.s3.assigned[VICTIM_ID] ?? []).includes(type)) list.push({ id: VICTIM_ID, title: `Jabrlanuvchi ${VICTIM_NAME}` });
  return list;
}

/** Tayinlangan turlar (kamida bitta ob'ekt bilan), qarorlar tartibida */
export function assignedTypes(route: RouteState): ExpertiseId[] {
  return EXPERTISES.map((x) => x.id).filter((t) => objectsFor(route, t).length > 0);
}

/** Talaba o'zi yozadigan qaror turi: biologik (eng ko'p ob'ekt, eng ibratli); bo'lmasa — eng ko'p ob'ektli tur */
export function mainType(route: RouteState): ExpertiseId | null {
  const types = assignedTypes(route);
  if (!types.length) return null;
  if (types.includes('biologik')) return 'biologik';
  return [...types].sort((a, b) => objectsFor(route, b).length - objectsFor(route, a).length)[0];
}

export function qarorCtx(route: RouteState, student: string, type: ExpertiseId): QarorCtx {
  const pc = protocolCtx(route, student);
  return { student, type, objects: objectsFor(route, type), seized: pc.seized, start: pc.start, end: pc.end, regNo: route.regNo ?? 'M0126294/2026-1' };
}

// ------------------------------------------------------------------ tekshiruvlar

function objectDescribed(o: QarorObject): CheckFn {
  if (o.id === VICTIM_ID) return re('aliyev|jabrlanuvchi');
  const note = EVIDENCE_NOTES[o.id];
  const s = o.item!;
  return (d) => {
    const r = new RegExp(note.key, 'g');
    let m: RegExpExecArray | null;
    while ((m = r.exec(d.norm))) {
      const w = d.norm.slice(Math.max(0, m.index - 60), m.index + 360);
      if ((!s.pkg || PKG_RE[s.pkg].test(w)) && /muhr/.test(w)) return true;
      if (r.lastIndex === m.index) r.lastIndex++;
    }
    return false;
  };
}

/** Olib qo'yilmagan yoki bu turga tayinlanmagan dalil ob'ekt sifatida ko'rsatilmasin */
function noFabrication(ctx: QarorCtx): CheckFn {
  const ok = new Set(ctx.objects.map((o) => o.id));
  const others = Object.entries(EVIDENCE_NOTES).filter(([id]) => !ok.has(id));
  return (d) => !others.some(([, note]) => new RegExp(note.key).test(d.norm));
}

const NO_LAW_QUESTIONS = /aybdor|aybli|jinoyat sodir|qasddan|jazo|javobgar/;
const questionCount = (d: NormDoc) => (d.raw.match(/\?/g) || []).length;

export interface QarorCheck {
  id: string;
  label: string;
  norm: string;
  critical?: boolean;
  fields: QFieldId[];
  test: CheckFn;
}

export function buildQarorChecks(ctx: QarorCtx): QarorCheck[] {
  const meta = TYPE_META[ctx.type];
  const surname = normalizeText(ctx.student.split(' ')[0] ?? '');
  const minQ = Math.min(3, meta.questions.length);
  const checks: QarorCheck[] = [
    { id: 'sana', label: 'Qaror sanasi (kun, oy, yil)', norm: 'JPK 180-modda', critical: true, fields: ['sana'], test: common.date().test },
    { id: 'hudud', label: 'Qaror chiqarilgan joy', norm: 'JPK 180-modda', fields: ['hudud'], test: re('toshkent', 'shahar', 'shahri', 'tuman') },
    { id: 'tuzuvchi', label: 'Tergovchining mansabi, unvoni va F.I.Sh.', norm: 'JPK 180-modda', critical: true, fields: ['tuzuvchi'], test: (d) => re('tergovchi')(d) && (!surname || d.norm.includes(surname)) },
    { id: 'ish', label: `Tekshiruv materiali raqami (${ctx.regNo})`, norm: 'JPK 180-modda', fields: ['ish'], test: (d) => { const g = ctx.regNo.replace(/\D/g, ''); return (g ? d.digits.includes(g) : false) || re('m0126294')(d); } },
    { id: 'holat', label: 'Ish holatlari: qachon, qayerda, nima sodir bo‘lgan', norm: 'JPK 180-modda', critical: true, fields: ['aniqladi'], test: (d) => re('bodomzor')(d) && re('bosqin', 'hujum', 'pichoq', 'jaroh')(d) },
    { id: 'kozdan', label: 'Obyektlar hodisa joyini ko‘zdan kechirishda olingani (3-dekabr)', norm: 'JPK 180-modda', fields: ['aniqladi', 'obyektlar'], test: (d) => re('kozdan kechir')(d) && re('3.?dekabr', '03\\.12', '3 dekabr')(d) },
    { id: 'sabab', label: 'Ekspertiza tayinlash sababi (maxsus bilim zarurligi)', norm: 'JPK 172-modda', fields: ['aniqladi'], test: re('maxsus bilim', 'zarur', 'aniqlash maqsad', 'sabab') },
    { id: 'turi', label: `Ekspertiza turi saralashga mos: ${meta.name}`, norm: 'JPK 172, 180-moddalar', critical: true, fields: ['turi'], test: re(meta.nameRe) },
    { id: 'muassasa', label: 'Ekspertiza muassasasi nomi', norm: 'JPK 180, 182-moddalar', critical: true, fields: ['muassasa'], test: (d) => /ekspert/.test(d.norm) && /markaz|byuro|bolim|muassasa/.test(d.norm) },
    { id: 'savollar', label: `Kamida ${minQ} ta aniq savol (savol belgisi bilan)`, norm: 'JPK 180-modda', critical: true, fields: ['savollar'], test: (d) => questionCount(d) >= minQ },
    { id: 'savol-mazmun', label: 'Savollar ekspert vakolatida: obyektlar va izlar haqida', norm: 'JPK 180-modda', critical: true, fields: ['savollar'], test: re(meta.qKey) },
    { id: 'savol-huquq', label: 'Huquqiy savollar yo‘q (aybdorlik, qasd — tergovchi va sud hal qiladi)', norm: 'JPK 68, 180-moddalar', critical: true, fields: ['savollar'], test: (d) => d.words > 0 && !NO_LAW_QUESTIONS.test(d.norm) },
    {
      id: 'gumon',
      label: 'Gumon qilinuvchi hali aniqlanmagan — qarorda biror shaxs gumondor deb nomlanmagan',
      norm: 'JPK 22, 180-moddalar',
      critical: true,
      fields: ['aniqladi', 'savollar', 'obyektlar', 'tanish'],
      test: (d) => !/karimov|sardor/.test(d.norm),
    },
  ];
  if (ctx.type === 'biologik' || ctx.type === 'daktilo') {
    checks.push({ id: 'solishtirma', label: `Solishtirish uchun jabrlanuvchi ${VICTIM_NAME} namunasi (qon / barmoq izlari)`, norm: 'JPK 187-modda', fields: ['savollar', 'obyektlar'], test: re('aliyev', 'jabrlanuvchi') });
  }
  for (const o of ctx.objects) {
    checks.push({
      id: `obyekt-${o.id}`,
      label: o.item
        ? `№${o.no} «${o.title}»: ${o.item.pkg ? `${PKG_TO[o.item.pkg]} qadoqlangani, ` : ''}muhrlangani`
        : `${o.title} — ekspertiza obyekti`,
      norm: 'JPK 180-modda',
      critical: true,
      fields: ['obyektlar'],
      test: objectDescribed(o),
    });
  }
  checks.push(
    { id: 'soxta', label: 'Faqat olib qo‘yilgan va shu ekspertizaga tayinlangan obyektlar ko‘rsatilgan', norm: 'JPK 180-modda', critical: true, fields: ['obyektlar'], test: noFabrication(ctx) },
    { id: 'tanish', label: `Jabrlanuvchi ${VICTIM_NAME} qaror bilan tanishtiriladi`, norm: 'JPK 179-modda', fields: ['tanish'], test: re('aliyev', 'jabrlanuvchi') }
  );
  return checks;
}

export interface QarorOutcome {
  id: string;
  label: string;
  norm: string;
  critical: boolean;
  passed: boolean;
  fields: QFieldId[];
}
export interface QarorReport {
  score: number;
  outcomes: QarorOutcome[];
  criticalMissing: QarorOutcome[];
  accepted: boolean;
}

export function runQarorChecks(fields: QFields, checks: QarorCheck[]): QarorReport {
  const cache = new Map<string, NormDoc>();
  const doc = (ids: QFieldId[]) => {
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

// ------------------------------------------------------------------ namuna (va boshqa turlar uchun tayyor qarorlar)

export const Q_STATIC = {
  boshi: (n: string) =>
    `Ish uchun ahamiyatli holatlarni aniqlash maxsus bilimlarni talab qilishini e’tiborga olib, O‘zbekiston Respublikasi JPKning 172, 173, 180-moddalarini qo‘llab,`,
  ogoh: 'Ekspertga O‘zbekiston Respublikasi JPKning 68-moddasida nazarda tutilgan huquq va majburiyatlarini tushuntirish, bila turib yolg‘on xulosa berganlik uchun jinoiy javobgarlik haqida ogohlantirish ekspertiza muassasasi rahbariga topshirilsin.',
};

export function objectLine(o: QarorObject): string {
  if (!o.item) return `Jabrlanuvchi ${VICTIM_NAME} (ko‘rikka keltiriladi), tibbiy hujjatlari bilan.`;
  const s = o.item;
  const pack = s.pkg ? `${PKG_TO[s.pkg]} joylangan` : 'qadoqlanmagan';
  return `№${s.no} ${o.title.toLowerCase()} — ${PROTOCOL_DATE} kuni hodisa joyini ko‘zdan kechirishda olingan, ${pack}, muhrlangan, xolislar imzosi bilan birka qo‘yilgan.`;
}

export function buildQarorSample(ctx: QarorCtx): QFields {
  const meta = TYPE_META[ctx.type];
  const comp =
    ctx.type === 'biologik'
      ? `\nSolishtirish uchun: jabrlanuvchi ${VICTIM_NAME}dan olingan qon namunasi, qog‘oz konvertda, muhrlangan.`
      : ctx.type === 'daktilo'
        ? `\nSolishtirish uchun: jabrlanuvchi ${VICTIM_NAME}ning daktiloskopik kartasi.`
        : '';
  return {
    sana: PROTOCOL_DATE,
    hudud: 'Toshkent shahri',
    tuzuvchi: `Yunusobod tumani IIB Tergov bo‘limi tergovchisi, leytenant ${ctx.student}`,
    ish: ctx.regNo,
    aniqladi:
      `${PROTOCOL_DATE} kuni soat 02:17 da 102 xizmatiga Toshkent shahri, Yunusobod tumani, Bodomzor ko‘chasi, 14-uyda noma’lum shaxs uy egasi ${VICTIM_NAME}ga pichoq bilan hujum qilib, sog‘lig‘iga zarar yetkazgani va seyfdagi pullarni olib qochgani haqida xabar kelib tushdi. ` +
      `Shu kuni soat ${ctx.start} dan ${ctx.end} gacha o‘tkazilgan hodisa joyini ko‘zdan kechirishda jinoyat izlari bo‘lgan buyumlar olib qo‘yildi, qadoqlandi va muhrlandi. ` +
      `Izlarning kelib chiqishi va kimga tegishliligini aniqlash maxsus bilimlarni talab qiladi, shu sababli ${meta.name} ekspertizasini tayinlash zarur.`,
    turi: meta.name,
    muassasa: meta.inst,
    savollar: meta.questions.map((q, i) => `${i + 1}. ${q}`).join('\n'),
    obyektlar: ctx.objects.map((o, i) => `${i + 1}) ${objectLine(o)}`).join('\n') + comp,
    tanish: `jabrlanuvchi ${VICTIM_NAME} (gumon qilinuvchi hozircha aniqlanmagan)`,
  };
}

/** Ob'ekt qarorda qanday aks etgan: yo'q / tilga olingan / to'liq (qadoq va muhr bilan) */
export type ObjStatus = 'none' | 'mentioned' | 'complete';
export function objectStatus(text: string | undefined, o: QarorObject): ObjStatus {
  const d = analyse(text ?? '');
  if (objectDescribed(o)(d)) return 'complete';
  const key = o.item ? EVIDENCE_NOTES[o.id].key : 'aliyev|jabrlanuvchi';
  return new RegExp(key).test(d.norm) ? 'mentioned' : 'none';
}

export const PKG_LABEL_TO = PKG_TO;

// ------------------------------------------------------------------ ekspert xulosalari (Stage3Experts va «Ish papkasi» uchun yagona manba)

export const SPOILED_TEXT = 'Namuna yaroqsiz: noto‘g‘ri qadoqlangani sababli biologik iz buzilgan, DNK aniqlab bo‘lmadi.';

export interface ExpertResult {
  objId: string;
  exp: ExpertiseId;
  text: string;
  spoiled: boolean;
  clue?: string;
}

/** Yuborilgan ekspertizalar natijalari: muhrlangan, ishga aloqador, zarur/ruxsat etilgan tur bo'yicha */
export function expertResults(route: RouteState): ExpertResult[] {
  if (!route.s3.sentAt) return [];
  const objs = [...route.s2.seized]
    .sort((a, b) => a.no - b.no)
    .filter((s) => s.sealed)
    .map((s) => {
      const e = evidenceById(s.id);
      return { id: s.id, distractor: Boolean(e.distractor), badPackage: Boolean(e.pkg && s.pkg && s.pkg !== e.pkg) };
    });
  objs.push({ id: VICTIM_ID, distractor: false, badPackage: false });
  return objs
    .filter((o) => !o.distractor && PLANS[o.id])
    .flatMap((o) => {
      const plan = PLANS[o.id];
      const chosen = (route.s3.assigned[o.id] ?? []).filter((c) => plan.needed.includes(c) || (plan.optional ?? []).includes(c));
      return chosen.map((c) => {
        const spoiled = Boolean(c === 'biologik' && plan.biologicalSensitive && o.badPackage);
        return { objId: o.id, exp: c, text: spoiled ? SPOILED_TEXT : plan.result[c] ?? '', spoiled, clue: spoiled ? undefined : plan.clue?.[c] };
      });
    });
}
