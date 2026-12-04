// 3-bosqich ma'lumotlari: olib qo'yilgan dalillarga ekspertiza tayinlash va xulosalar (JK 164 ishi).
// Ekspertlar xulosasi dalil qanday qadoqlangani va suratga olinganiga bog'liq.
// Huquqiy atamalar va moddalar huquqshunos tomonidan tekshirilishi kerak.
import { ExpertiseId } from './routeStore';

/** O'yin vaqti: 1 ekspertiza kuni = 20 soniya (30 kun ≈ 10 daqiqa) */
export const DAY_MS = 20_000;

export const EXPERTISES: Array<{ id: ExpertiseId; title: string; what: string; days: number }> = [
  { id: 'daktilo', title: 'Daktiloskopik', what: 'Barmoq va qo‘l izlari, AFIS bazasi bilan solishtirish', days: 15 },
  { id: 'biologik', title: 'Biologik (DNK)', what: 'Qon, ter, so‘lak — DNK profili', days: 30 },
  { id: 'trasologik', title: 'Trasologik', what: 'Poyabzal, asbob va buzish izlari', days: 20 },
  { id: 'sovuqqurol', title: 'Sovuq qurol', what: 'Buyum sovuq qurolmi yoki yo‘qmi', days: 20 },
  { id: 'kompyuter', title: 'Kompyuter-texnik', what: 'Telefon xotirasi, qo‘ng‘iroqlar, joylashuv', days: 25 },
  { id: 'sudtibbiy', title: 'Sud-tibbiy', what: 'Tirik shaxsdagi tan jarohati og‘irligi', days: 15 },
  { id: 'xatshunoslik', title: 'Xatshunoslik', what: 'Qo‘lyozma muallifi', days: 25 },
];

/** Har bir ob'ekt uchun: qaysi ekspertizalar zarur, qaysilari ortiqcha emas (ruxsat), va xulosalar */
export interface ExpertPlan {
  /** Albatta tayinlanishi kerak */
  needed: ExpertiseId[];
  /** Mantiqan mumkin, lekin shart emas */
  optional?: ExpertiseId[];
  /** Xulosa matni har bir ekspertiza bo'yicha */
  result: Partial<Record<ExpertiseId, string>>;
  /** Noto'g'ri qadoqlansa — biologik namuna buziladi */
  biologicalSensitive?: boolean;
  /** Ushbu ekspertiza gumonlanuvchi haqida qanday belgini ochadi */
  clue?: Partial<Record<ExpertiseId, string>>;
}

export const VICTIM_ID = 'jabrlanuvchi';

export const PLANS: Record<string, ExpertPlan> = {
  pichoq: {
    needed: ['daktilo', 'biologik', 'sovuqqurol'],
    biologicalSensitive: true,
    result: {
      daktilo: 'Dastada 2 ta barmoq izi. Biri jabrlanuvchiniki. Ikkinchisi AFIS bazasida topildi: Karimov Sardor Baxtiyorovich, 1998 y.t., 2023-yilda o‘g‘rilik uchun sudlangan.',
      biologik: 'Tig‘idagi qon jabrlanuvchi R. Aliyevniki.',
      sovuqqurol: 'Oshxona pichog‘i, sovuq qurol hisoblanmaydi. Ammo hujumda qurol sifatida ishlatilgan buyum.',
    },
    clue: { daktilo: 'Barmoq izi: Karimov S.B. (AFIS)', sovuqqurol: 'Qurol sifatida ishlatilgan buyum' },
  },
  telefon: {
    needed: ['kompyuter'],
    optional: ['daktilo'],
    result: {
      kompyuter: 'Telefon egasi — Karimov S.B. 01:52 da xaritada “Bodomzor 14” qidirilgan. 02:24 da “Javlon” kontaktiga 40 soniyalik qo‘ng‘iroq.',
      daktilo: 'Ekranda Karimov S.B.ning barmoq izlari.',
    },
    clue: { kompyuter: 'Sherik ehtimoli: “Javlon”, voqeadan keyin qo‘ng‘iroq' },
  },
  deraza: {
    needed: ['trasologik'],
    optional: ['daktilo'],
    result: {
      trasologik: 'Romda kengligi 8 mm yassi asbob (montirovka yoki katta otvertka) izi. Deraza tashqaridan, hovli tomondan qisib ochilgan.',
      daktilo: 'Barmoq izi yo‘q — mato qo‘lqop izlari.',
    },
    clue: { trasologik: 'Asbob: 8 mm yassi montirovka' },
  },
  zargarlik: {
    needed: ['daktilo'],
    result: { daktilo: 'Barmoq izi yo‘q — mato qo‘lqop izlari. Bosqinchi bir qismida qo‘lqopda ishlagan.' },
  },
  tortma: {
    needed: ['daktilo'],
    result: { daktilo: 'Izlar surtilgan, identifikatsiyaga yaroqsiz.' },
  },
  qon: {
    needed: ['biologik'],
    biologicalSensitive: true,
    result: { biologik: 'Qon jabrlanuvchi R. Aliyevniki.' },
  },
  tutqich: {
    needed: ['daktilo'],
    optional: ['biologik'],
    biologicalSensitive: true,
    result: {
      daktilo: 'Qonli barmoq izi Karimov S.B.niki bilan mos keladi.',
      biologik: 'Izdagi qon jabrlanuvchiniki.',
    },
    clue: { daktilo: 'Qonli iz: Karimov S.B.' },
  },
  'oyoq-izi': {
    needed: ['trasologik'],
    result: { trasologik: 'Sport poyabzali, 43-o‘lcham, taglik naqshi “Nike Air Max” modeliga xos.' },
    clue: { trasologik: 'Poyabzal: sport, 43-o‘lcham' },
  },
  kiyim: {
    needed: ['biologik'],
    biologicalSensitive: true,
    result: { biologik: 'Lattada jabrlanuvchining qoni hamda noma’lum erkakning qoni va ter izlari (DNK profili №1).' },
    clue: { biologik: 'DNK profili №1 (erkak)' },
  },
  qolqop: {
    needed: ['biologik'],
    biologicalSensitive: true,
    result: { biologik: 'Qo‘lqop ichida DNK profili №1 — ko‘ylakdagi bilan bir xil.' },
    clue: { biologik: 'DNK №1 qo‘lqopda ham' },
  },
  tomchi: {
    needed: ['biologik'],
    biologicalSensitive: true,
    result: { biologik: 'Qon jabrlanuvchiniki emas: DNK profili №1. Bosqinchi o‘zi ham jarohatlangan.' },
    clue: { biologik: 'Bosqinchi jarohatlangan (qo‘lida kesik bo‘lishi mumkin)' },
  },
  [VICTIM_ID]: {
    needed: ['sudtibbiy'],
    result: { sudtibbiy: 'Chap bilakda kesilgan jarohat, o‘tkir tig‘li buyum bilan yetkazilgan. Sog‘liqqa yengil zarar.' },
    clue: { sudtibbiy: 'Hayot va sog‘liq uchun xavfli zo‘rlik' },
  },
};

/** Distraktorlar (noto'g'ri olib qo'yilgan) — ekspertizaga yuborish mantiqsiz */
export const DISTRACTOR_NOTE = 'Ishga aloqasiz predmet — ekspertiza vaqt va resursni behuda sarflaydi.';
