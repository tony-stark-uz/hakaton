// 1-bosqich ma'lumotlari: 102 xabari va tergov-tezkor guruhni yig'ish (JK 164 — bosqinchilik).
// JPK havolalari huquqshunos tomonidan tekshirilishi kerak.
import { KitId, TeamId } from './routeStore';

export const CASE_164 = {
  article: 'JK 164-modda — Bosqinchilik',
  /** 102 xabarini ro'yxatga olish raqami prefiksi: M0126294/2026-<tartib raqami> */
  regPrefix: 'M0126294/2026',
  address: 'Toshkent sh., Yunusobod tumani, Bodomzor ko‘chasi, 14-uy (xususiy uy)',
  time: '02:17',
};

const REG_SEQ_KEY = 'epoligon-102-seq';

/** Navbatdagi ro'yxat raqami: M0126294/2026-1, -2, -3… (hisoblagich brauzerda saqlanadi) */
export function nextRegNo(): string {
  let n = 0;
  try {
    n = Number(localStorage.getItem(REG_SEQ_KEY)) || 0;
  } catch {
    /* e'tiborsiz */
  }
  n += 1;
  try {
    localStorage.setItem(REG_SEQ_KEY, String(n));
  } catch {
    /* e'tiborsiz */
  }
  return `${CASE_164.regPrefix}-${n}`;
}

// mood — ovoz uchun hissiyot (ElevenLabs Audio Tags): qo'shni vahimada, yig'lamsiragan holda qo'ng'iroq qiladi
export const CALL_TRANSCRIPT: Array<{ who: 'op' | 'caller'; text: string; mood?: string }> = [
  { who: 'op', text: '102, navbatchi operator. Nima sodir bo‘ldi?' },
  { who: 'caller', mood: 'panicked, out of breath, shouting, speaking very fast', text: 'Qo‘shnimning uyidan qichqiriq eshitildi! Hovliga chiqsam, qora kiyimli odam darvozadan yugurib chiqib ketdi, qo‘lida sumka bor edi.' },
  { who: 'op', text: 'Manzilni ayting. Uyda kimdir jarohatlanganmi?' },
  { who: 'caller', mood: 'crying, scared, voice shaking, urgent', text: 'Bodomzor ko‘chasi, 14-uy. Uy egasi Rustam aka polda yotibdi, qo‘lidan qon ketyapti. Seyf ochiq, “pichoq bilan pul so‘radi” deyapti.' },
  { who: 'op', text: 'U odam qaysi tomonga qochdi? Tashqi ko‘rinishi qanday?' },
  { who: 'caller', mood: 'anxious, catching breath, trying to stay calm', text: 'Katta yo‘l tomonga, Amir Temur ko‘chasi tarafga. Bo‘yi baland, qora kapyushon, yuzini yopgan edi.' },
  { who: 'op', mood: 'firm, reassuring, calm', text: 'Hech narsaga tegmang, uyga boshqalarni kiritmang. Yordam yo‘lda.' },
];

export const FIRST_ACTIONS = [
  { id: 'tezyordam', title: 'Tez tibbiy yordam chaqirish', why: 'Jabrlanuvchi pichoqdan yaralangan — inson hayoti birinchi o‘rinda.' },
  { id: 'patrul', title: 'Eng yaqin patrulni joyni qo‘riqlashga yuborish', why: 'Izlar buzilmasligi uchun joy darhol qo‘riqlanadi, begonalar kiritilmaydi.' },
  { id: 'qidiruv', title: 'Belgilar bo‘yicha qidiruv e’lon qilish', why: 'Bosqinchi bir necha daqiqa oldin qochgan: “issiq iz” bo‘yicha qidiruv eng samarali.' },
  { id: 'guruh', title: 'Tergov-tezkor guruhni yig‘ish', why: 'Guruh yo‘lga chiqquncha yuqoridagi harakatlar allaqachon bajarilayotgan bo‘lishi kerak.' },
];

export const TEAM: Array<{ id: TeamId; title: string; role: string; needed: boolean; why: string }> = [
  { id: 'tezkor', title: 'Tezkor vakil', role: 'Guvohlarni topadi, qidiruvni olib boradi', needed: true, why: 'Bosqinchini “issiq iz” bo‘yicha izlash va guvohlarni aniqlash uchun zarur.' },
  { id: 'kriminalist', title: 'Ekspert-kriminalist', role: 'Izlarni topadi, qayd etadi, olib qo‘yadi', needed: true, why: 'Barmoq, poyabzal izlari va biologik izlarni malakali olish faqat mutaxassis orqali.' },
  { id: 'kinolog', title: 'Kinolog xizmat iti bilan', role: 'Hid izi bo‘yicha qidiruv', needed: true, why: 'Bosqinchi yaqinda qochgan — hid izi hali yangi.' },
  { id: 'uchastka', title: 'Profilaktika inspektori', role: 'Hududni va aholini biladi', needed: true, why: 'Qo‘shnilar, kameralar va mahalladagi shubhali shaxslar haqida ma’lumot beradi.' },
  { id: 'sudtibbiyot', title: 'Sud-tibbiyot eksperti', role: 'Murda va tan jarohatlarini tekshiradi', needed: false, why: 'Jabrlanuvchi tirik va kasalxonaga olib ketildi: tan jarohati keyin ekspertiza tayinlash orqali aniqlanadi.' },
  { id: 'yongin', title: 'Yong‘in xavfsizligi inspektori', role: 'Yong‘in sabablarini aniqlaydi', needed: false, why: 'Yong‘in yo‘q — guruhga aloqasi yo‘q.' },
  { id: 'advokat', title: 'Advokat', role: 'Gumonlanuvchini himoya qiladi', needed: false, why: 'Gumonlanuvchi hali aniqlanmagan: voqea joyini ko‘zdan kechirishda advokat ishtirok etmaydi.' },
  { id: 'jurnalist', title: 'Jurnalist', role: 'Ommaviy axborot vositasi', needed: false, why: 'Dastlabki tergov ma’lumotlari oshkor qilinmaydi — begonalar voqea joyiga kiritilmaydi.' },
];

export const KIT: Array<{ id: KitId; title: string; role: string; needed: boolean; why: string }> = [
  { id: 'chamadon', title: 'Kriminalistik chamadon', role: 'Kukunlar, plyonkalar, tamponlar, cho‘tkalar', needed: true, why: 'Izlarni topish va olishning asosiy vositasi.' },
  { id: 'video', title: 'Videokamera', role: 'Ko‘zdan kechirishni to‘liq yozib olish', needed: true, why: 'O‘ta og‘ir jinoyat bo‘yicha voqea joyini ko‘zdan kechirish videoga olinishi shart.' },
  { id: 'uv', title: 'UV-fonar', role: 'Ko‘zga ko‘rinmaydigan izlarni ochadi', needed: true, why: 'Artilgan qon va biologik izlar faqat ultrabinafsha nurda ko‘rinadi.' },
  { id: 'belgilar', title: 'Raqamli belgilar va masshtab', role: 'Har bir dalilni raqamlash va o‘lchab suratga olish', needed: true, why: 'Masshtabsiz suratda dalilning o‘lchami va joyi isbotlanmaydi.' },
  { id: 'qadoq', title: 'Qadoqlash to‘plami', role: 'Qog‘oz konvert, karton quti, ekranlangan paket, muhr', needed: true, why: 'Har bir dalil o‘z turiga mos qadoqlanmasa, izlar buziladi.' },
  { id: 'himoya', title: 'Himoya vositalari', role: 'Qo‘lqop, bahila, niqob', needed: true, why: 'Tergovchi o‘z izlari va DNKsini qoldirmasligi kerak.' },
  { id: 'telefon', title: 'Shaxsiy telefon kamerasi', role: 'Tezkor suratga olish', needed: false, why: 'Rasmiy dalil shaxsiy qurilmada saqlanmaydi: rasmiy texnika ishlatiladi.' },
  { id: 'polietilen', title: 'Faqat polietilen paketlar', role: 'Hammasini bitta turdagi paketga', needed: false, why: 'Polietilenda namlik biologik izlarni buzadi — universal qadoq yo‘q.' },
];
