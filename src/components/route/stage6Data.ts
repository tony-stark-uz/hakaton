// 6-bosqich ma'lumotlari: ayblov, ayblanuvchini so'roq qilish, sherik bo'yicha qaror, ish materiallari bilan tanishtirish,
// ayblov xulosasi va prokuror tekshiruvi (JK 164 ishi).
// Normalar (lex.uz, JPK mundarijasi bo'yicha): 46, 81, 88, 103, 109–110, 117, 332, 361, 362, 364, 372, 375–381, 384–385-moddalar.
// Barcha faktlar o'ylab topilgan; huquqiy havolalar huquqshunos tomonidan tekshirilishi kerak (HANDOVER #3).
import type { PetitionAnswer, RouteState, S6Gap, SplitChoice } from './routeStore';
import { QUAL_FEATURES, type QualFeature } from './stage4Data';
import { PERSONS } from './stage5Data';
import { availableEvidence } from './stage5Engine';
import { pressuredOf } from './stage5Protocol';
import { arrivals } from './expertiseClock';
import { SCENE_CASE } from './stage2Data';

export const S6_BASIS = 'JPK 361, 362, 332, 375–381, 384–385-moddalar';
/** Ayblov e'lon qilingan kun (ushlab turishdan keyin, 48 soat ichida) */
export const CHARGE_DATE = '2026-yil 5-dekabr';
/** Sherik bo'yicha materiallar ajratilgan kun */
export const SPLIT_DATE = '2026-yil 6-dekabr';
/** Barcha ekspertiza xulosalari kelgach — tergov tamomlanadi, tanishtirish va ayblov xulosasi */
export const END_DATE = '2027-yil 6-yanvar';
export const PREVENTIVE = 'qamoqqa olish (Yunusobod tumani jinoyat ishlari bo‘yicha sudining 2026-yil 5-dekabrdagi ajrimi)';

/** Sherik — ayblanuvchi iqroridan keyin aniqlanadigan ma'lumotlar */
export const JAVLON = {
  fio: 'Toshmatov Javlon Ilhomovich',
  born: '1996-yil',
  car: 'kumush rang Chevrolet «Cobalt», davlat raqami 01 A 777 KA',
  role: 'Karimov bilan oldindan til biriktirib, jinoyat rejasini tuzgan; voqea kechasi «Cobalt»da ko‘chada kutib turgan, pul solingan sumkani olib ketgan',
  where: 'qayerdaligi noma’lum, telefoni o‘chirilgan',
};

/** Ayblanuvchi iqror qilganmi: 5-bosqichda (bosimsiz) yoki 6-bosqich so'roqida */
export const confessedInStage5 = (r: RouteState) => {
  const p = r.s5.persons.gumon;
  return p.revealed.includes('s-sherik') && !pressuredOf(p);
};

// ------------------------------------------------------------------ 1. Ayblov uchun dalillar (JPK 81)

export interface ChargeEvidence {
  id: string;
  title: string;
  sub: string;
  /** ok — maqbul; bad — dalil emas yoki yo'l qo'yilmaydi */
  ok: boolean;
  /** Ob'ektiv (ekspertiza yoki moddiy) dalil */
  objective?: boolean;
  why: string;
  law: string;
}

/** Ayblov uchun tanlash mumkin bo'lgan ma'lumotlar: kelgan ekspertiza xulosalari, topilmalar, so'roqlar va tuzoqlar */
export function chargeEvidence(r: RouteState, now: number): ChargeEvidence[] {
  const ev = new Set(availableEvidence(r, now).map((e) => e.id));
  const s5 = r.s5.persons;
  const gumon = s5.gumon;
  const confessed = gumon.revealed.includes('s-sherik');
  const pressured = pressuredOf(gumon);
  const list: ChargeEvidence[] = [];
  if (ev.has('daktilo')) list.push({ id: 'daktilo', title: 'Daktiloskopik ekspertiza xulosasi', sub: 'Pichoq dastasi va eshik tutqichidagi izlar Karimov S.B.niki', ok: true, objective: true, why: 'Ekspert xulosasi — maqbul dalil.', law: 'JPK 81-modda' });
  if (ev.has('kompyuter')) list.push({ id: 'kompyuter', title: 'Kompyuter-texnik ekspertiza xulosasi', sub: 'Hovlidagi telefon Karimovniki; 01:52 «Bodomzor 14» qidirilgan, 02:24 «Javlon»ga qo‘ng‘iroq', ok: true, objective: true, why: 'Ekspert xulosasi — maqbul dalil.', law: 'JPK 81-modda' });
  if (ev.has('trasologik')) list.push({ id: 'trasologik', title: 'Trasologik ekspertiza xulosasi', sub: 'Romda 8 mm asbob izi; hovlidagi iz — «Nike Air Max», 43-o‘lcham', ok: true, objective: true, why: 'Ekspert xulosasi — maqbul dalil.', law: 'JPK 81-modda' });
  if (ev.has('biologik')) list.push({ id: 'biologik', title: 'Biologik (DNK) ekspertiza xulosasi', sub: 'Qo‘lqop va qon tomchisida jarohatlangan erkakning DNK profili', ok: true, objective: true, why: 'Ekspert xulosasi — maqbul dalil.', law: 'JPK 81-modda' });
  if (r.s5.det.done) list.push({ id: 'topilma', title: 'Ushlashda topilganlar', sub: 'O‘ng kaftida yangi kesik; «Nike Air Max» 43; yukxonada 8 mm montirovka', ok: true, objective: true, why: 'Ushlash bayonnomasida qayd etilgan moddiy izlar.', law: 'JPK 81-modda' });
  if (s5.guvoh.doc.accepted) list.push({ id: 'guvoh', title: `Guvoh ${PERSONS.guvoh.short} ko‘rsatmasi`, sub: 'Baland, ozg‘in, oq tagli qora krossovka; kechqurun «Cobalt»', ok: true, why: 'Guvoh ko‘rsatmasi — maqbul dalil.', law: 'JPK 81-modda' });
  if (s5.jabrlanuvchi.doc.accepted) list.push({ id: 'jabrlanuvchi', title: `Jabrlanuvchi ${PERSONS.jabrlanuvchi.short} ko‘rsatmasi`, sub: 'Pichoq bilan hujum, 230 mln so‘m; ta’mirda ishlagan «Sardor»', ok: true, why: 'Jabrlanuvchi ko‘rsatmasi — maqbul dalil.', law: 'JPK 81-modda' });
  if (confessed)
    list.push(
      pressured
        ? { id: 'iqror', title: 'Gumon qilinuvchining iqrori', sub: 'So‘roqda tahdid qilinganidan keyin olingan', ok: false, why: 'Tahdid yoki bosim bilan olingan ko‘rsatma dalil sifatida yo‘l qo‘yilmaydi.', law: 'JPK 88-modda' }
        : { id: 'iqror', title: 'Gumon qilinuvchining iqrori', sub: 'Javlon «Cobalt»da kutgan; pullar Javlonda', ok: true, why: 'Advokat ishtirokida, bosimsiz olingan ko‘rsatma — boshqa dalillar bilan tasdiqlangan holda maqbul.', law: 'JPK 81, 112-moddalar' }
    );
  list.push(
    { id: 'anonim', title: 'Anonim SMS', sub: '«Karimov ilgari ham o‘g‘ri edi, bu ham uning ishi»', ok: false, why: 'Manbasi noma’lum xabar dalil bo‘la olmaydi.', law: 'JPK 81-modda' },
    { id: 'tezkor', title: 'Tezkor ma’lumot', sub: '«Karimov tumanda shubhali shaxs sifatida hisobda turadi»', ok: false, why: 'Tezkor-qidiruv ma’lumoti protsessual yo‘l bilan rasmiylashtirilmaguncha dalil emas.', law: 'JPK 81-modda' },
    { id: 'sudlangan', title: 'Karimovning 2023-yildagi sudlanganligi', sub: 'JK 169-modda bo‘yicha hukm', ok: false, why: 'Shaxsni tavsiflovchi ma’lumot — ushbu qilmishni sodir etganini isbotlamaydi.', law: 'JPK 81-modda' }
  );
  return list;
}

// ------------------------------------------------------------------ 1. Ayblov kvalifikatsiyasi

export interface Q6Evidence {
  id: string;
  title: string;
  sub: string;
}

export function qualEvidence6(confession: boolean): Q6Evidence[] {
  return [
    { id: 'jaroh', title: 'Bilakdagi kesilgan jarohat', sub: 'Tez yordam ma’lumotnomasi, jabrlanuvchi ko‘rsatmasi' },
    { id: 'pichoq', title: 'Pichoq bilan hujum', sub: 'Jabrlanuvchi ko‘rsatmasi + daktiloskopik xulosa' },
    { id: 'deraza', title: 'Qisib ochilgan deraza', sub: 'Bayonnoma + trasologik xulosa (8 mm asbob)' },
    { id: 'summa', title: 'Zarar miqdori', sub: '230 000 000 so‘m — 558 BHM' },
    { id: 'seyf', title: 'Ochilgan seyf', sub: 'Ko‘zdan kechirish bayonnomasi' },
    { id: 'telefon', title: '02:24 da «Javlon»ga qo‘ng‘iroq', sub: 'Kompyuter-texnik xulosa — faqat aloqa fakti' },
    ...(confession ? [{ id: 'sherik', title: 'Ayblanuvchi iqrori: Javlon bilan kelishuv', sub: 'Reja oldindan tuzilgan, Javlon «Cobalt»da kutgan' }] : []),
  ];
}

/** 6-bosqichda belgini tasdiqlovchi dalillar (4-bosqichdan farqi: sherik haqidagi iqror paydo bo'ladi) */
const VALID6: Record<string, string[]> = { q2b: ['sherik'] };
/** Huquqshunos tekshiruvisiz baho berilmaydigan belgi (tanlansa ham, tanlanmasa ham jarima yo'q) */
const NEUTRAL6 = new Set(['q3a']);

export const valid6 = (f: QualFeature) => VALID6[f.id] ?? f.valid;
export const supported6 = (f: QualFeature, linked: string[]) => linked.some((e) => valid6(f).includes(e));
export const needed6 = (f: QualFeature, confession: boolean) => f.need === 'pre' || f.need === 'post' || (f.id === 'q2b' && confession);
export const neutral6 = (f: QualFeature) => NEUTRAL6.has(f.id);

export function why6(f: QualFeature, confession: boolean): string {
  if (f.id === 'q2b') return confession ? 'Ayblanuvchi iqroriga ko‘ra jinoyat Javlon bilan oldindan til biriktirib sodir etilgan; 02:24 dagi qo‘ng‘iroq buni tasdiqlaydi.' : 'Sherik bilan oldindan kelishuv hali isbotlanmagan: telefon ma’lumoti faqat aloqa faktini ko‘rsatadi.';
  if (f.id === 'q3a') return 'Sudlanganlik ma’lumoti (JK 169, 2023) bo‘yicha takrorlik masalasi huquqshunos bilan tekshirilishi kerak — o‘quv ishida baholanmaydi.';
  return f.why;
}

export const QUALS = QUAL_FEATURES;

// ------------------------------------------------------------------ 2. Ayblov e'lon qilish va ayblanuvchini so'roq qilish

export interface AnnounceAct {
  id: string;
  title: string;
  ok: boolean;
  law: string;
  why: string;
  cost?: number;
}

export const ANNOUNCE_ACTS: AnnounceAct[] = [
  { id: 'advokat', title: `Advokat Raximova N.A. ishtirokini ta’minlash`, ok: true, law: 'JPK 46, 111', why: 'Ayblov himoyachi ishtirokida e’lon qilinadi — himoya huquqi kafolati.' },
  { id: 'shaxs', title: 'Ayblanuvchining shaxsini aniqlash', ok: true, law: 'JPK 98', why: 'So‘roq shaxsni aniqlashdan boshlanadi.' },
  { id: 'elon', title: 'Qarorni e’lon qilish va ayblov mohiyatini tushuntirish', ok: true, law: 'JPK 361', why: 'Ayblanuvchi nimada ayblanayotganini aniq bilishi kerak.' },
  { id: 'huquq', title: 'Huquqlarini tushuntirish (ko‘rsatma bermaslik huquqi ham)', ok: true, law: 'JPK 46', why: 'Huquqlar tushuntirilmasa, so‘roq natijasi dalil bo‘la olmaydi.' },
  { id: 'nusxa', title: 'Qaror nusxasini ayblanuvchiga topshirish', ok: true, law: 'JPK 361', why: 'Ayblanuvchi qaror nusxasini olishga haqli.' },
  { id: 'jk238', title: 'JK 238-moddasi bo‘yicha yolg‘on ko‘rsatma uchun ogohlantirish', ok: false, law: 'JPK 117', why: 'Ayblanuvchi yolg‘on ko‘rsatma uchun ogohlantirilmaydi: ko‘rsatma berish — uning huquqi, majburiyati emas.' },
  { id: 'vada', title: '«Tan olsangiz, ehtiyot chorasini yumshatamiz» deb va’da berish', ok: false, cost: 10, law: 'JPK 88', why: 'Va’da va aldov bilan ko‘rsatma olish taqiqlangan — bunday iqror dalil bo‘lmaydi.' },
  { id: 'tun', title: 'Vaqtni tejash uchun so‘roqni soat 23:30 da boshlash', ok: false, law: 'JPK 88', why: 'Tungi vaqtda (22:00–06:00) so‘roq kechiktirib bo‘lmaydigan holatlardan tashqari o‘tkazilmaydi.' },
];

/** So'roqqa dalil ko'rsatish yetarli: kamida ikkita */
export const MIN_PRESENT = 2;

export function accusedAnswer(opts: { confession: boolean; tainted: boolean; already: boolean }): string {
  if (opts.tainted) return 'Advokat e’tiroz bildirdi: va’da evaziga ko‘rsatma olish taqiqlangan. Ayblanuvchi Konstitutsiyaviy huquqidan foydalanib, ko‘rsatma berishdan bosh tortdi.';
  if (!opts.confession) return 'Ayblovni tushundim, lekin aybimni tan olmayman. Boshqa ko‘rsatma bermayman.';
  return `${opts.already ? 'Avvalgi ko‘rsatmamni tasdiqlayman. ' : ''}Aybimni tan olaman. Bu ishni ${JAVLON.fio} bilan oldindan kelishib qildik: uyda pul ko‘pligini ta’mirda bilib oldim, Javlonga aytdim. U ${JAVLON.car}da ko‘chada kutib turdi. Pichoqni oshxonadan oldim, urmoqchi emasdim. Sumkani Javlonga berdim — pullar unda. Hozir u qayerdaligini bilmayman.`;
}

// ------------------------------------------------------------------ 3. Sherik bo'yicha qaror

export const SPLIT_OPTIONS: Array<{ id: SplitChoice; title: string; ok: boolean; cost: number; law: string; why: string }> = [
  { id: 'ajratish', title: 'Javlonga nisbatan materiallarni alohida ish yuritishga ajratish va uni qidiruvga berish', ok: true, cost: 0, law: 'JPK 332', why: 'Sherikning qayerdaligi noma’lum: materiallarni ajratish Karimov ishini kechiktirmaydi va sherikni izlashni davom ettiradi.' },
  { id: 'toxtatish', title: 'Javlon topilguncha butun ish bo‘yicha tergovni to‘xtatib turish', ok: false, cost: 5, law: 'JPK 364', why: 'Karimovga nisbatan dalillar to‘plangan; sherik topilmagani ayblanuvchi ishini to‘xtatishga asos emas — qamoqda saqlash muddati behuda o‘tadi.' },
  { id: 'sirtdan', title: 'Javlonni ham ayblov xulosasiga ayblanuvchi sifatida kiritish', ok: false, cost: 10, law: 'JPK 361, 379', why: 'Javlonga ayblov e’lon qilinmagan va u so‘roq qilinmagan — jalb qilinmagan shaxs ayblov xulosasida ayblanuvchi bo‘la olmaydi.' },
  { id: 'etibor', title: 'Javlon haqidagi ma’lumotni e’tiborsiz qoldirish', ok: false, cost: 5, law: 'JPK 22', why: 'Ish holatlari har tomonlama va to‘liq tekshirilishi shart: sherik va o‘g‘irlangan pul izlanmasa, zarar qoplanmaydi.' },
];

// ------------------------------------------------------------------ 4. Ish materiallari bilan tanishtirish (JPK 375–378)

export const TANISH_ACTS: AnnounceAct[] = [
  { id: 'ayblanuvchi', title: 'Ayblanuvchi va advokatni tergov tamomlangani haqida xabardor qilib, barcha materiallar bilan tanishtirish', ok: true, law: 'JPK 375, 376', why: 'Ayblanuvchi va himoyachi ishning barcha materiallari bilan tanishishga haqli.' },
  { id: 'jabrlanuvchi', title: 'Jabrlanuvchini materiallar bilan tanishtirish', ok: true, law: 'JPK 375', why: 'Jabrlanuvchi ham ish materiallari bilan tanishish huquqiga ega.' },
  { id: 'qisman', title: 'Ayblanuvchiga faqat ayblovni tasdiqlovchi hujjatlarni ko‘rsatish', ok: false, law: 'JPK 376', why: 'Materiallar to‘liq — tikilgan va raqamlangan holda taqdim etiladi; tanlab ko‘rsatish himoya huquqini buzadi.' },
  { id: 'muddat', title: 'Tanishish vaqtini 1 soat bilan cheklash', ok: false, law: 'JPK 376', why: 'Tanishish vaqti tergovchi tomonidan o‘zboshimchalik bilan cheklanmaydi.' },
  { id: 'guvoh', title: 'Guvoh B. Yusupovni ish materiallari bilan tanishtirish', ok: false, law: 'JPK 375', why: 'Guvoh — ish taraf emas: u materiallar bilan tanishtirilmaydi.' },
];

export interface Petition {
  id: string;
  from: string;
  text: string;
  correct: PetitionAnswer;
  cost: number;
  why: string;
  /** Qondirilganda nima bo'ladi */
  result?: string;
}

export const PETITIONS: Petition[] = [
  {
    id: 'alibi',
    from: 'Advokat Raximova N.A.',
    text: 'Ayblanuvchining onasi Karimova Dilorom Ergashevnani guvoh sifatida so‘roq qilish: u 3-dekabr kechasi o‘g‘li uyda bo‘lganini tasdiqlaydi.',
    correct: 'qondirish',
    cost: 5,
    why: 'Iltimos ish uchun ahamiyatli holat — alibini tekshirishga qaratilgan: bunday iltimos qondirilishi kerak.',
    result: ALIBI_RESULT(),
  },
  {
    id: 'toxtat',
    from: 'Advokat Raximova N.A.',
    text: 'Javlon topilguncha ishni to‘xtatib turish: asosiy aybdor u, Karimov faqat yordamchi.',
    correct: 'rad',
    cost: 3,
    why: 'Sherikka nisbatan materiallar ajratilgan; ayblanuvchiga nisbatan dalillar yetarli — to‘xtatishga asos yo‘q.',
  },
  {
    id: 'davo',
    from: 'Jabrlanuvchi R. Aliyev',
    text: 'Meni fuqaroviy da’vogar deb topish va 230 000 000 so‘m zararni undirish to‘g‘risidagi da’voni ishga qo‘shish.',
    correct: 'qondirish',
    cost: 3,
    why: 'Jinoyatdan mulkiy zarar ko‘rgan shaxs fuqaroviy da’vo bildirishga haqli — iltimos asosli.',
    result: 'Jabrlanuvchi fuqaroviy da’vogar deb topildi: 230 000 000 so‘m undirish to‘g‘risidagi da’vo ishga qo‘shildi.',
  },
];

function ALIBI_RESULT() {
  return 'Guvoh Karimova D.E.: «O‘g‘lim soat 23:00 da uyda edi, keyin men uxlab qoldim. Kechasi u uydami-yo‘qmi — bilmayman. Ertalab soat 7 da uyda edi.» Alibi tasdiqlanmadi.';
}
export const ALIBI_TEXT = ALIBI_RESULT();
export const PETITION_LAW = 'JPK 377, 378-moddalar';

/** Tanishtirish uchun barcha ekspertiza xulosalari kelgan bo'lishi kerak (tergov tamomlanmagan) */
export function pendingExpertise(r: RouteState, now: number) {
  return arrivals(r, now).filter((a) => !a.arrived);
}

// ------------------------------------------------------------------ 5. Prokuror: qo'shimcha tergov uchun qaytarish asoslari

export const GAP_TEXT: Record<S6Gap, { title: string; task: string; law: string }> = {
  alibi: {
    title: 'Ayblanuvchining alibisi tekshirilmagan: himoyachining onasini so‘roq qilish haqidagi iltimosi asossiz rad etilgan',
    task: 'Karimova D.E.ni guvoh sifatida so‘roq qilish',
    law: 'JPK 22, 377-moddalar',
  },
  sherik: {
    title: 'Sherikning roli aniqlanmagan: telefonda 02:24 da «Javlon»ga qo‘ng‘iroq bor, lekin kelishuv va pullarning taqdiri tekshirilmagan',
    task: 'Ayblanuvchini qonuniy tartibda qayta so‘roq qilish va dalillarni ko‘rsatish',
    law: 'JPK 22, 103-moddalar',
  },
};

/** Ayblov xulosasi bilan kelgan ishda prokuror qaytaradigan tergov bo'shliqlari */
export function indictmentGaps(r: RouteState): S6Gap[] {
  const gaps: S6Gap[] = [];
  if (!r.s6.alibiChecked) gaps.push('alibi');
  if (!r.s6.confession) gaps.push('sherik');
  return gaps;
}

// ------------------------------------------------------------------ ish papkasi uchun avtomatik hujjatlar (talaba yozmaydi)

/** Ayblanuvchini so'roq qilish bayonnomasi (qisqa) — tanlangan harakatlar va javobdan */
export function accusedProtocolLines(r: RouteState, student: string): string[] {
  const s6 = r.s6;
  const acts = ANNOUNCE_ACTS.filter((a) => s6.acts.includes(a.id) && a.ok).map((a) => a.title.toLowerCase());
  const tainted = s6.acts.includes('vada');
  return [
    `${CHARGE_DATE}, Toshkent shahri, Yunusobod tumani IIB, tergovchi xonasi.`,
    `Yunusobod tumani IIB Tergov bo‘limi tergovchisi ${student} ayblanuvchi ${PERSONS.gumon.fio} (${PERSONS.gumon.born})ni JPKning 109, 110-moddalariga muvofiq so‘roq qildi.`,
    acts.length ? `So‘roqdan oldin: ${acts.join('; ')}.` : 'So‘roqdan oldingi majburiy harakatlar qayd etilmagan.',
    `Ayblov mohiyati: O‘zbekiston Respublikasi JKning 164-moddasi 4-qismi «a» bandi.`,
    `Ayblanuvchining ko‘rsatmasi: «${accusedAnswer({ confession: s6.confession, tainted, already: confessedInStage5(r) })}»`,
    'Bayonnoma o‘qib berildi, ayblanuvchi va himoyachi tomonidan imzolandi.',
  ];
}

/** Ish materiallari bilan tanishtirish bayonnomasi (JPK 376) */
export function familiarizationLines(r: RouteState, student: string): string[] {
  const s6 = r.s6;
  const pet = PETITIONS.map((p) => `${p.from}: «${p.text}» — ${s6.petitions[p.id] === 'qondirish' ? 'qondirildi' : s6.petitions[p.id] === 'rad' ? 'rad etildi' : 'ko‘rib chiqilmagan'}.`);
  return [
    `${END_DATE}, Toshkent shahri.`,
    `Yunusobod tumani IIB Tergov bo‘limi tergovchisi ${student} JPKning 375, 376-moddalariga muvofiq ayblanuvchi ${PERSONS.gumon.fio} va uning himoyachisi advokat Raximova N.A.ga № ${SCENE_CASE.caseNumber} jinoyat ishi bo‘yicha dastlabki tergov tamomlanganini e’lon qildi.`,
    'Ish materiallari tikilgan va raqamlangan holda to‘liq taqdim etildi; ashyoviy dalillar ko‘rsatildi.',
    'Iltimoslar:',
    ...pet,
    s6.alibiChecked ? 'Qondirilgan iltimos bo‘yicha qo‘shimcha tergov harakatlari o‘tkazilib, ayblanuvchi va himoyachi yangi materiallar bilan qayta tanishtirildi (JPK 378).' : '',
  ].filter(Boolean);
}

export const PETITION_LABEL: Record<PetitionAnswer, string> = { qondirish: 'Qondirish', rad: 'Rad etish' };
