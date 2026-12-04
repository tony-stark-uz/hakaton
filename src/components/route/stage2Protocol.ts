// 2-bosqich: voqea joyini ko'zdan kechirish bayonnomasi — rasmiy blanka (65-namuna) asosida.
// Talaba faqat blankadagi bo'sh joylarni to'ldiradi; bosma matn (JPK moddalari, huquqlar tushuntirilgani) tayyor.
// Har bir maydon talabaning voqea joyida HAQIQATDA qilgan harakatlari bilan solishtiriladi.
// JPK havolalari huquqshunos tomonidan tekshirilishi kerak. Shaxslar va o'lchovlar o'quv maqsadida to'qilgan.
import { ACCEPT_THRESHOLD, analyse, common, normalizeText, re, type CheckFn, type NormDoc } from '../../utils/practiceEngine';
import { EVIDENCE_NOTES, PACKAGES, PackageKind, SCENE_CASE, SCENE_ZONES } from './stage2Data';
import type { KitId, RouteState, SeizedItem, TeamId } from './routeStore';

// ------------------------------------------------------------------ blanka maydonlari

export type FieldId =
  | 'sana'
  | 'hudud'
  | 'vaqt1'
  | 'vaqt2'
  | 'tuzuvchi'
  | 'xabar'
  | 'manzil'
  | 'mutaxassis'
  | 'xolis1'
  | 'xolis2'
  | 'video'
  | 'yoruglik'
  | 'havo'
  | 'harorat'
  | 'ozgarish'
  | 'aniqlandi'
  | 'oqildi'
  | 'mulohaza'
  | 'boshqalar';

export type ProtocolFields = Partial<Record<FieldId, string>>;

/** Blanka ostidagi izoh (65-namunadagidek) */
export const FIELD_CAPTION: Record<FieldId, string> = {
  sana: 'kun, oy, yil',
  hudud: 'hudud',
  vaqt1: 'soat, daqiqa',
  vaqt2: 'soat, daqiqa',
  tuzuvchi: 'bayonnoma tuzuvchining mansabi, unvoni va F.I.Sh.',
  xabar: 'kimning, qanday hodisa yoki holat',
  manzil: 'manzilgohi ko‘rsatiladi',
  mutaxassis: 'F.I.Sh.',
  xolis1: 'F.I.Sh., turar joyi',
  xolis2: 'F.I.Sh., turar joyi',
  video: 'videokamera rusumi yoki videotasvirga olinmagani',
  yoruglik: 'tabiiy yoki sun’iy',
  havo: 'ochiq yoki boshqa',
  harorat: 'C° ko‘rsatiladi',
  ozgarish: 'qanday harakatlar o‘tkazilgan-o‘tkazilmaganligi, hodisa joyini o‘zgargan-o‘zgarmaganligi to‘g‘risida ko‘rsatib o‘tiladi',
  aniqlandi:
    'ko‘zdan kechirish davomida topilgan barcha narsalar, ular qanday tartibda ko‘zdan kechirilgan bo‘lsa, xuddi shu tartibda, qanday holatda kuzatilgan bo‘lsa, xuddi shu holatda qayd etiladi; topilgan va olingan barcha izlar, narsalar va hujjatlar sanab o‘tiladi; qanday ilmiy-texnika vositalari qo‘llanilganligi va qanday natijalar olinganligi; qanday narsalar qay tartibda va qanday muhr bilan muhrlanganligi ko‘rsatilishi lozim',
  oqildi: 'o‘qib berildi, qatnashuvchilar tomonidan o‘qib chiqildi',
  mulohaza: 'mulohazalar',
  boshqalar: 'lavozimi, unvoni, F.I.Sh.',
};

export const PROTOCOL_DATE = '2026-yil 3-dekabr';
export const PROTOCOL_ORG = 'Toshkent shahar Yunusobod tumani IIB Tergov bo‘limi';
export const PROTOCOL_BASIS = 'JPK 135–141, 90–93-moddalar';

export const XOLISLAR = [
  { fio: 'Tursunov Akmal Rustamovich', born: '1979-yilda tug‘ilgan', addr: 'Bodomzor ko‘chasi, 9-uyda yashaydi', key: 'tursunov' },
  { fio: 'Yusupova Dilnoza Karimovna', born: '1985-yilda tug‘ilgan', addr: 'Bodomzor ko‘chasi, 18-uyda yashaydi', key: 'yusupova' },
];

type TeamPerson = { who: string; fio: string; key: string };
/** Jamoa a'zolari (1-bosqichda tanlanganlar bayonnomaga kiradi) */
export const TEAM_PEOPLE: Partial<Record<TeamId, TeamPerson>> = {
  kriminalist: { who: 'ekspert-kriminalist, katta leytenant Nazarov Jasur Olimovich (IIB Ekspert-kriminalistika markazi)', fio: 'Nazarov Jasur Olimovich', key: 'nazarov' },
  tezkor: { who: 'tezkor vakil, kapitan Ergashev Bobur Shavkatovich', fio: 'Ergashev Bobur Shavkatovich', key: 'ergashev' },
  kinolog: { who: 'kinolog, serjant Hamidov Sardor Alisherovich («Reks» laqabli xizmat iti bilan)', fio: 'Hamidov Sardor Alisherovich', key: 'hamidov' },
  uchastka: { who: 'profilaktika inspektori, kapitan Mirzayev Ulug‘bek Toirovich', fio: 'Mirzayev Ulug‘bek Toirovich', key: 'mirzayev' },
};

export const CONDITIONS =
  'Tungi vaqt. Havo bulutli, yog‘ingarchiliksiz, shamolsiz; tashqarida harorat +3 °C. Hovli ko‘cha chirog‘i va projektor bilan, xonalar elektr chiroqlari bilan yoritilgan; xonalarda harorat +19 °C.';

export const PRIOR_CHANGES =
  '02:26 dan patrul joyni qo‘riqlagan; 02:31 da tez tibbiy yordam brigadasi jabrlanuvchi R. Aliyevni mehmonxonadan olib chiqib, kasalxonaga olib ketgan; arizachi-qo‘shni hovliga kirgan, xonalarga kirmagan.';

const clock = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
/** 102 qabul qilingan vaqt (02:17) dan beri o'tgan daqiqalar bo'yicha yetib kelish vaqti */
export const arrivalMinutes = (minutes: number) => 2 * 60 + 17 + (minutes || 22);

const ALL = SCENE_ZONES.flatMap((z) => z.evidence.map((e) => ({ ...e, zoneId: z.id })));
export const evidenceById = (id: string) => ALL.find((e) => e.id === id)!;
const zoneName = (id: string) => SCENE_ZONES.find((z) => z.id === id)?.name ?? id;
export const pkgLabel = (p?: PackageKind) => PACKAGES.find((x) => x.id === p)?.label ?? '';
const PKG_TO: Record<PackageKind, string> = {
  qogoz: 'qog‘oz konvertga',
  karton: 'karton qutiga',
  polietilen: 'polietilen paketga',
  ekranlangan: 'ekranlangan (Faraday) paketga',
};

export interface ProtocolCtx {
  student: string;
  team: TeamId[];
  kit: KitId[];
  video: boolean;
  overview: string[];
  seized: SeizedItem[];
  start: string;
  end: string;
  uvUsed: boolean;
}

export function protocolCtx(route: RouteState, student: string): ProtocolCtx {
  const startMin = arrivalMinutes(route.minutes) + 5;
  const seized = [...route.s2.seized].sort((a, b) => a.no - b.no);
  return {
    student,
    team: route.team,
    kit: route.kit,
    video: route.s2.recAt !== null,
    overview: route.s2.overview ?? [],
    seized,
    start: clock(startMin),
    end: clock(startMin + 115),
    uvUsed: seized.some((s) => evidenceById(s.id).uvOnly),
  };
}

/** Qo'llangan ilmiy-texnika vositalari — faqat haqiqatda ishlatilganlari */
export function techUsed(ctx: ProtocolCtx): string[] {
  const t: string[] = [];
  if (ctx.video) t.push('videokamera');
  if (ctx.kit.includes('belgilar')) t.push('raqamli fotoapparat, masshtab chizg‘ichi va raqamli belgilar');
  if (ctx.uvUsed) t.push('UV-fonar (ultrabinafsha nur manbai)');
  if (ctx.kit.includes('chamadon')) t.push('kriminalistik chamadon (daktiloskopik kukun, plyonka, tamponlar)');
  t.push('o‘lchov ruletkasi');
  return t;
}

export function teamPeople(ctx: ProtocolCtx) {
  return ctx.team.map((id) => TEAM_PEOPLE[id]).filter((p): p is TeamPerson => Boolean(p));
}
const otherPeople = (ctx: ProtocolCtx) => ctx.team.filter((t) => t !== 'kriminalist').map((id) => TEAM_PEOPLE[id]).filter((p): p is TeamPerson => Boolean(p));

// ------------------------------------------------------------------ tekshiruvlar (maydonlar bo'yicha)

const PKG_RE: Record<PackageKind, RegExp> = {
  qogoz: /qogoz/,
  karton: /karton/,
  polietilen: /polietilen|sellofan/,
  ekranlangan: /ekranlang|faraday/,
};
const numRe = (n: string) => new RegExp(`(^|[^0-9])${n.replace(/[.,]/, '[.,]')}([^0-9]|$)`);
const SEIZE_VERBS = /olib qoyil|muhrla|qadoqla|paketga|konvertga|qutiga|qopga/;
const NEG = /olinmadi|olinmagan|qilinmadi|yozilmadi|oshirilmadi|ishlatilmadi|qollanilmadi|bolmag|\byoq\b|siz\b/;

function itemDescribed(s: SeizedItem): CheckFn {
  const note = EVIDENCE_NOTES[s.id];
  return (d) => {
    const r = new RegExp(note.key, 'g');
    let m: RegExpExecArray | null;
    while ((m = r.exec(d.norm))) {
      const w = d.norm.slice(Math.max(0, m.index - 80), m.index + 500);
      if (note.nums.some((n) => numRe(n).test(w)) && (!s.pkg || PKG_RE[s.pkg].test(w))) return true;
      if (r.lastIndex === m.index) r.lastIndex++;
    }
    return false;
  };
}

function noFabrication(ctx: ProtocolCtx): CheckFn {
  const seizedIds = new Set(ctx.seized.map((s) => s.id));
  const others = Object.entries(EVIDENCE_NOTES).filter(([id]) => !seizedIds.has(id));
  return (d) => {
    const sentences = d.norm.split(/[.!?;]+/);
    return !others.some(([, note]) => {
      const k = new RegExp(note.key);
      return sentences.some((s) => k.test(s) && SEIZE_VERBS.test(s));
    });
  };
}

function inOrder(ctx: ProtocolCtx): CheckFn {
  return (d) => {
    let prev = -1;
    for (const s of ctx.seized) {
      const r = new RegExp(EVIDENCE_NOTES[s.id].key, 'g');
      const all: number[] = [];
      let m: RegExpExecArray | null;
      while ((m = r.exec(d.norm))) {
        all.push(m.index);
        if (r.lastIndex === m.index) r.lastIndex++;
      }
      if (all.length === 0) continue;
      const next = all.find((i) => i > prev);
      if (next === undefined) return false;
      prev = next;
    }
    return true;
  };
}

const filled: CheckFn = (d) => d.words > 0;
const has = (...keys: string[]): CheckFn => (d) => keys.every((k) => d.norm.includes(normalizeText(k)));
const timeIs = (t: string) => re(`(^|[^0-9])${t.replace(':', '\\s*[:.]\\s*')}([^0-9]|$)`);

export interface ProtocolCheck {
  id: string;
  label: string;
  norm: string;
  critical?: boolean;
  /** Qaysi maydon(lar) matni tekshiriladi — xato shu maydonda belgilanadi */
  fields: FieldId[];
  test: CheckFn;
}

export function buildProtocolChecks(ctx: ProtocolCtx): ProtocolCheck[] {
  const surname = normalizeText(ctx.student.split(' ')[0] ?? '');
  const others = otherPeople(ctx);
  const specialist = ctx.team.includes('kriminalist');
  const checks: ProtocolCheck[] = [
    { id: 'sana', label: 'Tuzilgan sana (kun, oy, yil)', norm: 'JPK 90-modda', critical: true, fields: ['sana'], test: common.date().test },
    { id: 'hudud', label: 'Tuzilgan joy (hudud)', norm: 'JPK 90-modda', fields: ['hudud'], test: re('tuman', 'shahar', 'shahri', 'toshkent', 'yunusobod') },
    { id: 'vaqt', label: 'Boshlangan va tamomlangan vaqt (soat, daqiqa)', norm: 'JPK 90-modda', critical: true, fields: ['vaqt1', 'vaqt2'], test: (d) => d.times >= 2 },
    { id: 'vaqt-aniq', label: `Vaqt dala daftaridagi bilan mos: ${ctx.start} – ${ctx.end}`, norm: 'JPK 90-modda', fields: ['vaqt1', 'vaqt2'], test: (d) => timeIs(ctx.start)(d) && timeIs(ctx.end)(d) },
    { id: 'tuzuvchi', label: 'Tuzuvchi: tergovchining mansabi, unvoni, F.I.Sh.', norm: 'JPK 90-modda', critical: true, fields: ['tuzuvchi'], test: (d) => re('tergovchi')(d) && (!surname || d.norm.includes(surname)) },
    { id: 'xabar', label: 'Ko‘zdan kechirish asosi — kimning qanday xabari', norm: 'JPK 135-modda', fields: ['xabar'], test: re('102', 'xabar', 'bosqin', 'aliyev', 'qoshni', 'hujum', 'pichoq') },
    { id: 'manzil', label: 'Hodisa joyining manzili', norm: 'JPK 90-modda', critical: true, fields: ['manzil'], test: has('bodomzor', '14') },
    specialist
      ? { id: 'mutaxassis', label: 'Mutaxassis: ekspert-kriminalist F.I.Sh.', norm: 'JPK 69, 70-moddalar', fields: ['mutaxassis'], test: has('nazarov') }
      : { id: 'mutaxassis', label: 'Mutaxassis ishtirok etmagani ko‘rsatilgan (guruhda yo‘q edi)', norm: 'JPK 69, 70-moddalar', fields: ['mutaxassis'], test: (d) => filled(d) && !d.norm.includes('nazarov') },
    { id: 'xolislar', label: 'Ikki xolisning F.I.Sh. va turar joyi', norm: 'JPK 73, 74-moddalar', critical: true, fields: ['xolis1', 'xolis2'], test: (d) => has('tursunov', 'yusupova')(d) && /bodomzor/.test(d.norm) },
    ctx.video
      ? { id: 'video', label: 'Videotasvirga olingani (kamera rusumi)', norm: 'JPK 91-modda 4-qism', critical: true, fields: ['video'], test: (d) => re('video', 'kamera')(d) && !NEG.test(d.norm) }
      : { id: 'video', label: 'Videotasvirga olinmagani haqiqatga mos ko‘rsatilgan (videokamera yo‘q edi)', norm: 'JPK 91-modda 4-qism', critical: true, fields: ['video'], test: (d) => filled(d) && NEG.test(d.norm) },
    { id: 'yoruglik', label: 'Yoritish: sun’iy (tungi vaqt)', norm: 'JPK 141-modda 3-qism', critical: true, fields: ['yoruglik'], test: re('suniy', 'elektr', 'chiroq', 'projektor') },
    { id: 'havo', label: 'Ob-havo', norm: 'JPK 141-modda 3-qism', fields: ['havo'], test: filled },
    { id: 'harorat', label: 'Harorat (°C)', norm: 'JPK 141-modda 3-qism', critical: true, fields: ['harorat'], test: re('(^|[^0-9])3([^0-9]|$)', '19') },
    { id: 'ozgarish', label: 'Ko‘zdan kechirishgacha joyda bo‘lgan o‘zgarishlar', norm: 'JPK 141-modda', fields: ['ozgarish'], test: re('tez (tibbiy )?yordam', 'olib ketil', 'patrul', 'ozgar') },
  ];

  if (ctx.overview.length > 0) {
    checks.push({ id: 'statik', label: 'Avval joyning umumiy ko‘rinishi suratga olingani (statik bosqich)', norm: 'JPK 135–141', fields: ['aniqlandi'], test: re('umumiy (surat|foto|korinish|plan)', 'obzor', 'orientir') });
  }
  for (const s of ctx.seized) {
    const e = evidenceById(s.id);
    checks.push({
      id: `dalil-${s.id}`,
      label: `№${s.no} «${e.title}»: joyi o‘lchov bilan${s.pkg ? `, ${PKG_TO[s.pkg]} qadoqlangani` : ''}`,
      norm: 'JPK 141-modda 2-qism',
      critical: true,
      fields: ['aniqlandi'],
      test: itemDescribed(s),
    });
  }
  if (ctx.seized.length > 1) {
    checks.push({ id: 'tartib', label: 'Dalillar topilgan (raqamlangan) tartibda', norm: 'JPK 141-modda 2-qism', fields: ['aniqlandi'], test: inOrder(ctx) });
  }
  checks.push(
    { id: 'soxta', label: 'Faqat haqiqatda olib qo‘yilgan narsalar «olib qo‘yildi / qadoqlandi» deb yozilgan', norm: 'JPK 90, 92-moddalar', critical: true, fields: ['aniqlandi'], test: noFabrication(ctx) },
    { id: 'texnika', label: 'Qo‘llangan ilmiy-texnika vositalari', norm: 'JPK 141-modda 3-qism', fields: ['aniqlandi'], test: re('ruletka', 'olchov', 'olchan', 'foto', 'kukun') },
    { id: 'muhr', label: 'Olingan narsalar muhrlangani', norm: 'JPK 141-modda', fields: ['aniqlandi'], test: re('muhrla') },
    { id: 'ilovalar', label: `Ilovalar: fototablitsa, sxema${ctx.video ? ', videoyozuv' : ''}`, norm: 'JPK 90-modda', fields: ['aniqlandi'], test: (d) => re('ilova')(d) && re('sxema')(d) && (!ctx.video || re('video')(d)) },
    { id: 'oqildi', label: 'Bayonnoma o‘qib berilgani yoki o‘qib chiqilgani', norm: 'JPK 92-modda', fields: ['oqildi'], test: re('oqib', 'oqildi', 'eshittir', 'tanish') },
    { id: 'mulohaza', label: 'Arz va mulohazalar (bo‘lmasa — «kelib tushmadi»)', norm: 'JPK 92-modda', fields: ['mulohaza'], test: filled }
  );
  if (others.length) {
    checks.push({ id: 'boshqalar', label: 'Boshqa qatnashuvchilar (tergov-tezkor guruh a’zolari)', norm: 'JPK 90-modda', fields: ['boshqalar'], test: has(...others.map((p) => p.key)) });
  }
  return checks;
}

export interface ProtocolOutcome {
  id: string;
  label: string;
  norm: string;
  critical: boolean;
  passed: boolean;
  fields: FieldId[];
}
export interface ProtocolReport {
  score: number;
  outcomes: ProtocolOutcome[];
  passed: number;
  total: number;
  criticalMissing: ProtocolOutcome[];
  accepted: boolean;
}

export function runProtocolChecks(fields: ProtocolFields, checks: ProtocolCheck[]): ProtocolReport {
  const cache = new Map<string, NormDoc>();
  const doc = (ids: FieldId[]) => {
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
  return {
    score,
    outcomes,
    passed: outcomes.filter((o) => o.passed).length,
    total: outcomes.length,
    criticalMissing,
    accepted: score >= ACCEPT_THRESHOLD && criticalMissing.length === 0,
  };
}

// ------------------------------------------------------------------ to'liq matn (chop etish, AI uchun)

const lead = (v?: string) => (v ?? '').split(',')[0].trim();

export function assembleText(f: ProtocolFields, ctx: ProtocolCtx): string {
  const v = (k: FieldId) => (f[k] ?? '').trim() || '________';
  return [
    `${v('sana')}                                        ${v('hudud')}`,
    '',
    `Ko‘zdan kechirish soat ${v('vaqt1')} da boshlandi va soat ${v('vaqt2')} da tamomlandi.`,
    '',
    `${v('tuzuvchi')} ${v('xabar')} to‘g‘risidagi xabariga ko‘ra, hodisa sodir bo‘lgan joy ${v('manzil')}ga keldim, O‘zbekiston Respublikasi JPKning 135–137-moddalariga rioya qilib, mutaxassis ${v('mutaxassis')} ishtirokida, xolislar ${v('xolis1')} va ${v('xolis2')} lar qatnashuvida, ${v('video')}, hodisa joyini ko‘zdan kechirdim va ushbu haqda O‘zbekiston Respublikasi JPKning 141-moddasiga asosan mazkur bayonnomani tuzdim.`,
    `    ${STATIC.monelik}`,
    `    ${STATIC.tushuntirildi}`,
    `    Xolislar ${lead(f.xolis1) || '________'} va ${lead(f.xolis2) || '________'} ga O‘zbekiston Respublikasi JPKning 74-moddasida nazarda tutilgan huquq va majburiyatlari tushuntirildi.`,
    `    O‘zbekiston Respublikasi JPKning 70-moddasiga binoan, ekspert-kriminalist ${lead(f.mutaxassis) || '________'}ning huquq va majburiyatlari tushuntirilib, u o‘zining majburiyatlarini bajarishdan bo‘yin tovlaganligi uchun javobgarlikka tortilishi haqida ogohlantirildi.`,
    `    Ko‘zdan kechirish ${v('yoruglik')} yorug‘likda, ${v('havo')} havoda, harorati ${v('harorat')} sharoitda o‘tkazildi.`,
    `    Ko‘zdan kechirishdan avval, hodisa joyida ${v('ozgarish')}`,
    `    Ko‘zdan kechirishda quyidagilar aniqlandi:`,
    v('aniqlandi'),
    `    Bayonnoma qatnashuvchilarga ${v('oqildi')}.`,
    `    ${STATIC.mulohazaHaqi}`,
    v('mulohaza'),
    '',
    `Xolislar:              (imzo)   ${lead(f.xolis1)}`,
    `                       (imzo)   ${lead(f.xolis2)}`,
    `Mutaxassis:            (imzo)   ${lead(f.mutaxassis)}`,
    `Boshqa qatnashuvchilar: ${f.boshqalar ?? ''}`,
    '',
    `Yunusobod tumani IIB Tergov bo‘limi tergovchisi   (imzo)   ${ctx.student}`,
  ].join('\n');
}

/** Blankadagi bosma (o'zgarmas) matnlar — 65-namuna */
export const STATIC = {
  monelik:
    'Ko‘zdan kechirishda O‘zbekiston Respublikasi JPKning 78-moddasida ko‘rsatilgan ishtirok etuvchilarning ishda ishtirok etishiga monelik qiladigan holatlar mavjud emasligi aniqlandi.',
  tushuntirildi:
    'Hodisa joyini ko‘zdan kechirishdan oldin, yuqorida nomlari ko‘rsatilgan shaxslarga, ko‘zdan kechirish jarayonida o‘tkazilishi lozim bo‘lgan barcha harakatlar davomida ularning ishtiroklari lozimligi, ko‘zdan kechirish bayonnomasiga kiritilishi lozim bo‘lgan arz va mulohazalarini bayon qilishlari mumkinligi tushuntirildi. Shuningdek, ularga ko‘zdan kechirish vaqtida hodisa joyi foto va videotasvirga tushirilishi, hodisa joyidan zarur bo‘lgan jinoyat izlari olinishi va texnika vositalaridan foydalanilishi haqida ma’lum qilindi.',
  mulohazaHaqi:
    'Ularga O‘zbekiston Respublikasi JPKning 92-moddasiga asosan ushbu bayonnomaga kiritilishi lozim bo‘lgan o‘z mulohazalarini aytishga haqli ekanliklari tushuntirildi.',
};

// ------------------------------------------------------------------ namuna (qabul qilingandan keyin ko'rsatiladi)

export function buildSample(ctx: ProtocolCtx): ProtocolFields {
  const specialist = ctx.team.includes('kriminalist');
  const byZone = SCENE_ZONES.map((z) => ({ z, items: ctx.seized.filter((s) => s.zoneId === z.id) })).filter((g) => g.items.length);
  const aniqlandi = [
    ctx.overview.length
      ? `Ko‘zdan kechirish statik bosqichdan boshlandi: ${ctx.overview.map(zoneName).join(', ').toLowerCase()} hech narsaga tegilmasdan umumiy ko‘rinishda suratga olindi. Ko‘zdan kechirilayotgan joy — bir qavatli xususiy uy va hovli; hovli darvozasi ko‘cha tomonda, uy eshigi ayvon orqali hovliga chiqadi.`
      : 'Ko‘zdan kechirilayotgan joy — bir qavatli xususiy uy va hovli; hovli darvozasi ko‘cha tomonda, uy eshigi ayvon orqali hovliga chiqadi.',
    ...byZone.map(
      (g) =>
        `${g.z.name}. ` +
        g.items
          .map((s) => {
            const e = evidenceById(s.id);
            const n = EVIDENCE_NOTES[s.id];
            const pack = s.pkg ? `${PKG_TO[s.pkg]} joylandi${s.sealed ? ', muhrlandi va xolislar imzosi bilan birka qo‘yildi' : ''}` : 'qadoqlanmadi';
            return `№${s.no} raqamli belgi bilan belgilandi: ${e.title.toLowerCase()}. ${n.pos} ${n.size} ${n.signs} ${s.photographed ? 'Masshtab bilan suratga olindi,' : 'Suratga olinmadi,'} ${pack}.`;
          })
          .join(' ')
    ),
    `Ko‘zdan kechirishda ${techUsed(ctx).join('; ')} qo‘llanildi.`,
    `Bayonnomaga ilova qilinadi: fototablitsa, voqea joyi sxemasi${ctx.video ? ', videoyozuv (DVD-R disk)' : ''}.`,
  ].join('\n');

  return {
    sana: PROTOCOL_DATE,
    hudud: 'Toshkent shahri',
    vaqt1: ctx.start,
    vaqt2: ctx.end,
    tuzuvchi: `Yunusobod tumani IIB Tergov bo‘limi tergovchisi, leytenant ${ctx.student}`,
    xabar: 'Bodomzor ko‘chasi, 9-uyda yashovchi qo‘shnining 02:17 da 102 xizmatiga kelib tushgan R. Aliyevning uyiga bosqinchilik hujumi',
    manzil: SCENE_CASE.address.replace('Toshkent sh., ', ''),
    mutaxassis: specialist ? 'Nazarov Jasur Olimovich' : 'ishtirok etmadi',
    xolis1: `${XOLISLAR[0].fio}, ${XOLISLAR[0].addr.replace(' yashaydi', '')}`,
    xolis2: `${XOLISLAR[1].fio}, ${XOLISLAR[1].addr.replace(' yashaydi', '')}`,
    video: ctx.video ? '«Sony» rusumli videokamera yordamida videotasvirga olgan holda' : 'videokamera bo‘lmaganligi sababli videotasvirga olinmagan holda',
    yoruglik: 'sun’iy (elektr chiroqlari, projektor)',
    havo: 'bulutli, yog‘ingarchiliksiz',
    harorat: 'tashqarida +3 °C, xonalarda +19 °C',
    ozgarish: PRIOR_CHANGES,
    aniqlandi,
    oqildi: 'ovoz chiqarib o‘qib berildi',
    mulohaza: 'Arz va mulohazalar kelib tushmadi.',
    boshqalar: otherPeople(ctx)
      .map((p) => p.who.split(', ').slice(0, 2).join(', ').replace(/\s*\(.*\)$/, ''))
      .join('; '),
  };
}

/** Dalil bayonnomada qanday aks etgan: yo'q / tilga olingan / to'liq (o'lchov va qadoq bilan) */
export type ItemStatus = 'none' | 'mentioned' | 'complete';
export function itemStatus(text: string | undefined, s: SeizedItem): ItemStatus {
  if (!text?.trim()) return 'none';
  const d = analyse(text);
  if (itemDescribed(s)(d)) return 'complete';
  return new RegExp(EVIDENCE_NOTES[s.id].key).test(d.norm) ? 'mentioned' : 'none';
}

/** Matndan o'lchovlarni ajratish: "4,2 m", "12 × 4 mm", "45 × 38 × 12 sm" */
export function measures(text: string): string[] {
  return Array.from(text.matchAll(/\d+(?:[,.]\d+)?(?:\s?[×x]\s?\d+(?:[,.]\d+)?)*\s?(?:mm|sm|m)\b/g)).map((m) => m[0]);
}
