// JK 164-modda (bosqinchilik) bo'yicha voqea joyini foto-ko'zdan kechirish ma'lumotlari.
// Rasmlar: public/scene/razboy/360/ — 360° (equirectangular, 2:1) panoramalar, AI yordamida sahnalashtirilgan.
// Koordinatalar — rasmning foizlarida (x: chapdan, y: tepadan).

export type PackageKind = 'qogoz' | 'karton' | 'polietilen' | 'ekranlangan';

export const PACKAGES: Array<{ id: PackageKind; label: string; hint: string }> = [
  { id: 'qogoz', label: 'Qog‘oz konvert / qop', hint: 'Biologik izlar, kiyim, plyonkadagi izlar' },
  { id: 'karton', label: 'Karton quti (mahkamlab)', hint: 'Pichoq va o‘tkir, qattiq buyumlar' },
  { id: 'polietilen', label: 'Polietilen paket', hint: 'Quruq, biologik bo‘lmagan buyumlar' },
  { id: 'ekranlangan', label: 'Ekranlangan (Faraday) paket', hint: 'Telefon va radio aloqali qurilmalar' },
];

export interface SceneEvidence {
  id: string;
  title: string;
  detail: string;
  x: number;
  y: number;
  /** Faqat UV-fonar rejimida ko'rinadi */
  uvOnly?: boolean;
  /** Ishga aloqasiz predmet — olib qo'yish xato */
  distractor?: boolean;
  pkg?: PackageKind;
  pkgWhy?: string;
  /** Topilmasa — ish uchun nima yo'qoladi (yakuniy tahlilda) */
  matters?: string;
}

export interface SceneZone {
  id: string;
  name: string;
  img: string;
  note: string;
  /** Boshlang'ich qarash yo'nalishi (panorama x, foizda) */
  view?: number;
  /** Surat manbasi (kadr burchagida ko'rsatiladi) */
  credit?: string;
  evidence: SceneEvidence[];
}

export const SCENE_CASE = {
  article: 'JK 164-modda — Bosqinchilik',
  caseNumber: '102-2026/YUN-1164',
  address: 'Toshkent sh., Yunusobod tumani, Bodomzor ko‘chasi, 14-uy',
  /** Bosqinchining yo'li: kirish va chiqish joylari (sxemada ko'rsatiladi) */
  entry: 'oshxona derazasi (hovli tomondan qisib ochilgan)',
  exit: 'mehmonxona eshigi → dahliz → hovli → darvoza',
  call: '02:17 da 102 ga qo‘shni qo‘ng‘iroq qildi: uydan qichqiriq eshitilgan, uy egasi R. Aliyev pichoq bilan yaralangan, noma’lum shaxs seyfdagi pullarni olib qochgan.',
};

// Zonalar bosqinchining yo'li tartibida: hovli (chiqish yo'li) → oshxona (kirish) → yotoqxona → mehmonxona (hujum, seyf).
// Koordinatalar — 360° panoramaning foizlarida (x: 0..100 gorizont bo'ylab, y: 0..100 tepadan pastga).
const AI_CREDIT = 'AI yordamida sahnalashtirilgan 360° panorama · o‘quv maqsadida';

export const SCENE_ZONES: SceneZone[] = [
  {
    id: 'hovli',
    name: 'Hovli',
    img: '/scene/razboy/360/hovli.jpg',
    view: 55,
    credit: AI_CREDIT,
    note: 'Chiqish yo‘li: bosqinchi uy eshigidan chiqib, hovli orqali darvozaga yugurgan. Uyning chap qismidagi ochiq deraza — oshxona, kirish joyi.',
    evidence: [
      { id: 'telefon', title: 'Smartfon', detail: 'Hovlida, darvozaga boradigan yo‘lda yuzi pastga yotibdi. Jabrlanuvchiniki emas.', x: 47.5, y: 84.8, pkg: 'ekranlangan', pkgWhy: 'Telefon masofadan o‘chirilmasligi uchun tarmoqdan ajratilib, ekranlangan paketga solinadi.', matters: 'Jabrlanuvchiniki emas — egasi aniqlansa, gumonlanuvchiga to‘g‘ridan-to‘g‘ri yo‘l ochiladi.' },
      { id: 'kiyim', title: 'Qonli latta', detail: 'Tok tagida tashlab ketilgan: kesilgan qo‘lga o‘ralgan mato.', x: 41.3, y: 78.1, pkg: 'qogoz', pkgWhy: 'Biologik izli mato faqat qog‘oz qopda: polietilenda namlik DNKni buzadi.', matters: 'Lattadagi bosqinchining qoni va teri DNKsi uning voqea joyida bo‘lganini isbotlaydi.' },
      { id: 'tomchi', title: 'Qon tomchilari', detail: 'UV nurida uy eshigidan darvoza tomon cho‘zilgan tomchilar zanjiri ko‘rinadi.', x: 69.9, y: 85.7, uvOnly: true, pkg: 'qogoz', pkgWhy: 'Tampon bilan olinadi, quritiladi, qog‘oz konvertga solinadi.', matters: 'Bosqinchi ham jarohatlangan — uning qoni DNK beradi va qochish yo‘nalishini ko‘rsatadi.' },
      { id: 'kukun', title: 'Plastik chelaklar', detail: 'Ayvon zinasida, uy egasiniki.', x: 62.7, y: 58.9, distractor: true },
    ],
  },
  {
    id: 'oshxona',
    name: 'Oshxona',
    img: '/scene/razboy/360/oshxona.jpg',
    view: 55,
    credit: AI_CREDIT,
    note: 'Kirish joyi: bosqinchi hovli tomondagi derazani qisib ochib kirgan, tortmadan pichoq olgan va axlat chelagini ag‘darib yuborgan.',
    evidence: [
      { id: 'deraza', title: 'Derazadagi buzish izlari', detail: 'Deraza ochiq: rom zulfin yonida yassi asbob bilan qisilgan, zulfin singan.', x: 66.6, y: 41.7, pkg: 'karton', pkgWhy: 'Iz silikon pasta bilan nusxalanadi; singan zulfin bilan birga karton qutida, sirtiga tegmasdan tashiladi.', matters: 'Asbob izi kirish usulini isbotlaydi va gumonlanuvchida topilgan asbob bilan solishtiriladi.' },
      { id: 'tortma', title: 'Pichoqlar tortmasi', detail: 'Sug‘urib olinib polga tashlangan, qoshiq-sanchqilar sochilgan, katta pichoq joyi bo‘sh. Chetida qo‘l izlari.', x: 26.2, y: 81.7, pkg: 'qogoz', pkgWhy: 'Izlar daktiloskopik plyonkaga ko‘chiriladi va qog‘oz konvertda saqlanadi.', matters: 'Pichoq shu tortmadan olingani — qurol oldindan emas, uyda tanlanganini ko‘rsatadi.' },
      { id: 'sous', title: 'Sous shishasi', detail: 'Polda, ag‘darilgan axlat chelagi yonida.', x: 57.8, y: 86.2, distractor: true },
    ],
  },
  {
    id: 'yotoqxona',
    name: 'Yotoqxona',
    img: '/scene/razboy/360/yotoqxona.jpg',
    view: 40,
    credit: AI_CREDIT,
    note: 'Bosqinchi qo‘lqopda qimmatbaho buyumlarni qidirgan: shkaf ochiq, kiyimlar polda, tortma karavotga tashlangan. Shu paytda uy egasi uyg‘ongan.',
    evidence: [
      { id: 'zargarlik', title: 'Ochiq zargarlik qutisi', detail: 'Karavot ustida, ichi bo‘sh. Sirtida qo‘l izlari bo‘lishi mumkin.', x: 29.6, y: 76.7, pkg: 'karton', pkgWhy: 'Izlari bor qattiq buyum karton qutida, sirtiga tegmasdan tashiladi.', matters: 'Sirtidagi qo‘l izlari o‘g‘irlangan buyumlarga kim tekkanini ko‘rsatadi.' },
      { id: 'krujka', title: 'Choy krujkasi', detail: 'Deraza tokchasida.', x: 7.3, y: 56.4, distractor: true },
    ],
  },
  {
    id: 'mehmonxona',
    name: 'Mehmonxona',
    img: '/scene/razboy/360/mehmonxona.jpg',
    view: 55,
    credit: AI_CREDIT,
    note: 'Kurash shu yerda bo‘lgan: stul va stol ag‘darilgan, stenkadagi seyf ochiq va bo‘sh. Bosqinchi dahlizga chiqadigan eshikdan qochgan.',
    evidence: [
      { id: 'qon', title: 'Qon dog‘lari', detail: 'Gilam o‘rtasida, ag‘darilgan stul yonida.', x: 71.1, y: 83.4, pkg: 'qogoz', pkgWhy: 'Qon namunasi tampon bilan olinadi, quritiladi va faqat qog‘ozga solinadi — plastikda chiriydi.', matters: 'Jabrlanuvchi qoni zo‘rlik ishlatilganini tasdiqlaydi — bosqinchilikning asosiy belgisi.' },
      { id: 'pichoq', title: 'Pichoq', detail: 'Gilam ustida, qon dog‘i yonida. Tig‘ida qon.', x: 73.6, y: 87.8, pkg: 'karton', pkgWhy: 'O‘tkir buyum karton qutida mahkamlanadi — izlar o‘chmaydi, hech kim jarohatlanmaydi.', matters: 'Jarohat yetkazilgan qurol: tig‘idagi qon va dastadagi izlar hujumchini jabrlanuvchi bilan bog‘laydi.' },
      { id: 'qolqop', title: 'Qora qo‘lqop', detail: 'Divan ustida tashlab ketilgan, ichi qonli: qo‘li kesilgach bosqinchi uni yechgan.', x: 19.4, y: 71.0, pkg: 'qogoz', pkgWhy: 'Ichki tomonida ter va DNK — qog‘oz konvertda saqlanadi.', matters: 'Qo‘lqop ichidagi ter va DNK — izlar nega yo‘qligini tushuntiradi va egasini aniqlaydi.' },
      { id: 'tutqich', title: 'Eshik tutqichi', detail: 'Dahlizga chiqadigan eshik tutqichi yonida qonli barmoq izi.', x: 93.5, y: 58.1, pkg: 'qogoz', pkgWhy: 'Iz plyonkaga ko‘chiriladi, qog‘oz konvertda muhrlanadi.', matters: 'Qonli barmoq izi: bosqinchi jarohat yetkazgandan keyin eshikni ochgan.' },
      { id: 'oyoq-izi', title: 'Qonli oyoq izi', detail: 'UV nurida dahliz eshigi tomon yo‘nalgan poyabzal izi ko‘rinadi.', x: 84.6, y: 78.9, uvOnly: true, pkg: 'qogoz', pkgWhy: 'Iz suratga olinadi, gilam bo‘lagi qog‘ozga o‘raladi.', matters: 'Poyabzal izi qochish yo‘nalishini va gumonlanuvchining oyoq kiyimini ko‘rsatadi.' },
      { id: 'kitob', title: 'Kitob javoni', detail: 'Mebel stenkasida, televizor yonida.', x: 60.0, y: 37.8, distractor: true },
    ],
  },
];
