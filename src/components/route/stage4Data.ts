// 4-bosqich ma'lumotlari: jinoyat ishini qo'zg'atish (JK 164 ishi).
// Manbalar: O'zR JPK 321–336-moddalari (qo'zg'atish majburiyati, sabablar va asoslar, muddat, qaror turlari, tartib),
// O'zR JK 164-moddasi (lex.uz, amaldagi tahrir) va miqdor tushunchalari (ancha 100–300, ko'p 300–500, juda ko'p 500+ BHM).
// Barcha faktlar o'ylab topilgan; huquqiy havolalar huquqshunos tomonidan tekshirilishi kerak (HANDOVER #3).
import type { FactBin, OpeningDecision } from './routeStore';

/** O'quv hisob-kitobi uchun bazaviy hisoblash miqdori (BHM). Haqiqiy qiymat sana bo'yicha tekshirilsin. */
export const BHM = 412_000;
/** Jabrlanuvchi tushuntirishiga ko'ra seyfdan olingan naqd pul */
export const STOLEN_SUM = 230_000_000;
export const STOLEN_BHM = Math.floor(STOLEN_SUM / BHM);
export const fmtSum = (n: number) => n.toLocaleString('ru-RU').replace(/ /g, ' ');

// ------------------------------------------------------------------ 1. Tahlil: material faktlari

export interface CaseFact {
  id: string;
  text: string;
  /** Manba (qaysi hujjatdan) */
  src: string;
  bin: FactBin;
  /** Debriefda tushuntirish */
  why: string;
  law?: string;
}

export const FACTS: CaseFact[] = [
  { id: 'f-102', text: 'Qo‘shni 102 ga qo‘ng‘iroq qilib, uydan qichqiriq eshitilgani va noma’lum shaxs qochganini xabar qildi', src: '102 raporti', bin: 'sabab', why: 'Fuqaroning og‘zaki arizasi (xabari) — ish qo‘zg‘atish sababi.', law: 'JPK 322, 324-moddalar' },
  { id: 'f-raport', text: 'Navbatchi qism xabarni ro‘yxatga olish kitobiga qayd etib, raport tuzdi', src: 'Raport', bin: 'sabab', why: 'Mansabdor shaxsning xabari — sabablardan biri.', law: 'JPK 322-modda' },
  { id: 'f-bevosita', text: 'Tergovchi voqea joyida jinoyat alomatlarini o‘zi bevosita aniqladi', src: 'Ko‘zdan kechirish', bin: 'sabab', why: 'Jinoyat alomatlarini tergovchi tomonidan bevosita aniqlanishi ham sabab hisoblanadi.', law: 'JPK 322, 328-moddalar' },
  { id: 'f-jaroh', text: 'Jabrlanuvchi R. Aliyevning chap bilagida pichoq bilan yetkazilgan kesilgan jarohat', src: 'Tez yordam ma’lumotnomasi', bin: 'asos', why: 'Hayot yoki sog‘liq uchun xavfli zo‘rlik belgisi — jinoyat alomatini ko‘rsatuvchi ma’lumot.', law: 'JPK 322-modda' },
  { id: 'f-seyf', text: 'Seyf ochilgan, ichidagi naqd pullar yo‘q', src: 'Ko‘zdan kechirish bayonnomasi', bin: 'asos', why: 'Talon-toroj maqsadi — bosqinchilik alomati.', law: 'JPK 322-modda' },
  { id: 'f-deraza', text: 'Oshxona derazasi romi tashqaridan yassi asbob bilan qisib ochilgan', src: 'Ko‘zdan kechirish bayonnomasi', bin: 'asos', why: 'Uyga g‘ayriqonuniy kirib olinganini ko‘rsatadi.', law: 'JPK 322-modda' },
  { id: 'f-pichoq', text: 'Qonli pichoq, qon izlari va qo‘lqop olib qo‘yildi, muhrlandi', src: 'Ko‘zdan kechirish bayonnomasi', bin: 'asos', why: 'Jinoyat izlari — yetarli ma’lumotlar.', law: 'JPK 322-modda' },
  { id: 'f-havo', text: 'Kechasi havo harorati +3 °C, yog‘ingarchiliksiz bo‘lgan', src: 'Ko‘zdan kechirish bayonnomasi', bin: 'ahamiyatsiz', why: 'Ko‘zdan kechirish sharoiti — jinoyat alomati emas.' },
  { id: 'f-mish', text: 'Qo‘shnilar: «Rustam aka tadbirkor, uyda ko‘p pul saqlar edi» degan gap yuradi', src: 'Suhbat', bin: 'ahamiyatsiz', why: 'Mish-mish — tekshirilmagan ma’lumot, sabab ham, asos ham emas.' },
  { id: 'f-ariza', text: 'Jabrlanuvchi kasalxonada, hali yozma ariza bermagan', src: 'Kasalxona', bin: 'ahamiyatsiz', why: 'Bosqinchilik bo‘yicha ish jabrlanuvchining shikoyatini kutmasdan qo‘zg‘atiladi: shikoyat faqat qonunda alohida ko‘rsatilgan jinoyatlar uchun shart.', law: 'JPK 321, 325-moddalar' },
  { id: 'f-anonim', text: 'Anonim SMS: «Bularning hammasini Rustamning o‘zi uyushtirgan»', src: 'Navbatchi qism', bin: 'ahamiyatsiz', why: 'Imzosiz (anonim) xabar ish qo‘zg‘atish uchun sabab bo‘la olmaydi.', law: 'JPK 323-modda' },
];

export const BINS: Array<{ id: FactBin; title: string; sub: string }> = [
  { id: 'sabab', title: 'Sabab', sub: 'qayerdan ma’lum bo‘ldi (JPK 322)' },
  { id: 'asos', title: 'Asos', sub: 'jinoyat alomatlari haqida yetarli ma’lumot' },
  { id: 'ahamiyatsiz', title: 'Ahamiyatsiz', sub: 'qo‘zg‘atish uchun ahamiyati yo‘q' },
];

export const DECISIONS: Array<{ id: OpeningDecision; title: string; law: string; why: string }> = [
  { id: 'qozgatish', title: 'Jinoyat ishini qo‘zg‘atish', law: 'JPK 330, 331-moddalar', why: 'Sabab va jinoyat alomatlarini ko‘rsatuvchi yetarli asoslar bor.' },
  { id: 'rad', title: 'Ish qo‘zg‘atishni rad etish', law: 'JPK 330, 333-moddalar', why: 'Rad etish faqat jinoyat alomatlari bo‘lmaganda yoki ishni istisno etuvchi holatlarda mumkin.' },
  { id: 'yuborish', title: 'Tergovga tegishliligi bo‘yicha yuborish', law: 'JPK 330, 335-moddalar', why: 'Bosqinchilik ishi IIB tergov bo‘linmasiga tegishli — yuborishga asos yo‘q.' },
];

/** Xabar ko'rib chiqilishining eng uzoq muddati */
export const REVIEW_TERM = '10 sutka (JPK 329-modda)';

// ------------------------------------------------------------------ 2. Kvalifikatsiya

export interface QualEvidence {
  id: string;
  title: string;
  sub: string;
  /** Faqat kasalxonadan qo'ng'iroqdan keyin paydo bo'ladi */
  afterEvent?: boolean;
}

export const QUAL_EVIDENCE: QualEvidence[] = [
  { id: 'jaroh', title: 'Bilakdagi kesilgan jarohat', sub: 'Tez yordam ma’lumotnomasi: yuzaki, hayot uchun xavf yo‘q' },
  { id: 'pichoq', title: 'Pichoq bilan tahdid va zarba', sub: '102 xabari + olib qo‘yilgan qonli pichoq' },
  { id: 'deraza', title: 'Qisib ochilgan deraza', sub: 'Bayonnoma: hovli tomondan, yassi asbob izi' },
  { id: 'seyf', title: 'Ochilgan seyf, pul yo‘q', sub: 'Bayonnoma: miqdori hali noma’lum' },
  { id: 'qoshni', title: 'Qo‘shnining guvohligi', sub: 'Darvozadan BITTA qora kiyimli odam qochgan' },
  { id: 'telefon', title: 'Hovlidagi begona telefon', sub: 'Egasi va aloqalari hali aniqlanmagan' },
  { id: 'summa', title: 'Jabrlanuvchining tushuntirishi', sub: `Seyfdan ${fmtSum(STOLEN_SUM)} so‘m naqd pul olingan`, afterEvent: true },
];

export interface QualFeature {
  id: string;
  part: 1 | 2 | 3 | 4;
  /** Band harfi (1-qism uchun yo'q) */
  letter?: string;
  title: string;
  /** Qaysi dalillar bu belgini tasdiqlaydi (bo'sh — bu ishda tasdiqlanmaydi) */
  valid: string[];
  /** Kerakmi: 'pre' — boshidan, 'post' — kasalxona xabaridan keyin, undefined — kerak emas */
  need?: 'pre' | 'post';
  /** Debriefdagi izoh */
  why: string;
}

export const QUAL_FEATURES: QualFeature[] = [
  { id: 'q1', part: 1, title: 'Hayot yoki sog‘liq uchun xavfli zo‘rlik ishlatib (yoki tahdid qilib) mulkni talon-toroj qilish maqsadida hujum', valid: ['jaroh', 'pichoq', 'seyf'], need: 'pre', why: 'Asosiy tarkib: pichoq bilan hujum va seyfdagi pul — talon-toroj maqsadidagi xavfli zo‘rlik.' },
  { id: 'q2a', part: 2, letter: 'a', title: 'Qurol yoki qurol sifatida foydalaniladigan boshqa buyumlarni ishlatib', valid: ['pichoq', 'jaroh'], need: 'pre', why: 'Oshxona pichog‘i qurol sifatida ishlatilgan buyum.' },
  { id: 'q2b', part: 2, letter: 'b', title: 'Bir guruh shaxslar tomonidan oldindan til biriktirib', valid: [], why: 'Guvoh bitta shaxsni ko‘rgan; telefon egasi hali noma’lum — guruh haqida ma’lumot yo‘q.' },
  { id: 'q2v', part: 2, letter: 'v', title: 'Ancha miqdorda (100–300 BHM)', valid: [], why: `Zarar ${STOLEN_BHM} BHM — bu ancha emas, juda ko‘p miqdor.` },
  { id: 'q3a', part: 3, letter: 'a', title: 'Takroran, xavfli retsidivist tomonidan yoki 242-moddada nazarda tutilgan jinoyatni sodir etgan shaxs tomonidan', valid: [], why: 'Shaxs hali aniqlanmagan — takrorlik yoki retsidiv haqida gapirish mumkin emas.' },
  { id: 'q3b', part: 3, letter: 'b', title: 'Ko‘p miqdorda (300–500 BHM)', valid: [], why: `Zarar ${STOLEN_BHM} BHM — 500 dan oshadi, ya’ni juda ko‘p miqdor.` },
  { id: 'q3v', part: 3, letter: 'v', title: 'Turar joy, omborxona yoki boshqa xonaga g‘ayriqonuniy kirib', valid: ['deraza'], need: 'pre', why: 'Deraza qisib ochilib, turar joyga g‘ayriqonuniy kirilgan.' },
  { id: 'q3g', part: 3, letter: 'g', title: 'Badanga og‘ir shikast yetkazib', valid: [], why: 'Tibbiy ma’lumotga ko‘ra jarohat yuzaki; og‘irligini sud-tibbiy ekspertiza belgilaydi.' },
  { id: 'q4a', part: 4, letter: 'a', title: 'Juda ko‘p miqdorda (500 BHM va undan ortiq)', valid: ['summa'], need: 'post', why: `${fmtSum(STOLEN_SUM)} so‘m ÷ ${fmtSum(BHM)} so‘m = ${STOLEN_BHM} BHM — juda ko‘p miqdor.` },
  { id: 'q4b', part: 4, letter: 'b', title: 'O‘ta xavfli retsidivist tomonidan', valid: [], why: 'Shaxs aniqlanmagan.' },
  { id: 'q4v', part: 4, letter: 'v', title: 'Uyushgan guruh tomonidan yoki uning manfaatlarini ko‘zlab', valid: [], why: 'Uyushgan guruh haqida hech qanday ma’lumot yo‘q.' },
];

export const PART_NAME: Record<number, string> = { 1: '1-qism', 2: '2-qism', 3: '3-qism', 4: '4-qism' };
export const featureLabel = (f: QualFeature) => (f.letter ? `${f.part}-qism «${f.letter}»` : '1-qism');

/** Belgi tasdiqlanganmi: kamida bitta bog'langan dalil mos keladi */
export const supported = (f: QualFeature, linked: string[]) => linked.some((e) => f.valid.includes(e));

/** Talaba tanlagan belgilar bo'yicha kvalifikatsiya formulasi: eng og'ir qism + uning bandlari */
export function formula(qual: Record<string, string[]>): string {
  const chosen = QUAL_FEATURES.filter((f) => qual[f.id]);
  if (!chosen.length) return '—';
  const top = Math.max(...chosen.map((f) => f.part));
  const letters = chosen.filter((f) => f.part === top && f.letter).map((f) => `«${f.letter}»`);
  return `JK 164-moddasi ${top}-qismi${letters.length ? ` ${letters.join(', ')} band${letters.length > 1 ? 'lari' : 'i'}` : ''}`;
}

/** To'g'ri yakuniy kvalifikatsiya */
export const CORRECT_FORMULA = 'JK 164-moddasi 4-qismi «a» bandi';
