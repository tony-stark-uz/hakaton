// JK 164-modda (bosqinchilik) bo'yicha voqea joyini foto-ko'zdan kechirish ma'lumotlari.
// Rasmlar vaqtinchalik: sahnalashtirilgan o'z suratlaringiz bilan public/scene/razboy/ ichida almashtiring.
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
}

export interface SceneZone {
  id: string;
  name: string;
  img: string;
  note: string;
  evidence: SceneEvidence[];
}

export const SCENE_CASE = {
  article: 'JK 164-modda — Bosqinchilik',
  caseNumber: '102-2026/YUN-1164',
  address: 'Toshkent sh., Yunusobod tumani, Bodomzor ko‘chasi, 14-uy',
  call: '02:17 da 102 ga qo‘shni qo‘ng‘iroq qildi: uydan qichqiriq eshitilgan, uy egasi R. Aliyev pichoq bilan yaralangan, noma’lum shaxs seyfdagi pullarni olib qochgan.',
};

export const SCENE_ZONES: SceneZone[] = [
  {
    id: 'oshxona',
    name: 'Oshxona',
    img: '/scene/razboy/oshxona.jpg',
    note: 'Bosqinchi shu yerdan kirgan: tortmalar va yostiqlar ag‘darilgan.',
    evidence: [
      { id: 'pichoq', title: 'Pichoq', detail: 'Stol ustida, tort laganining chetida. Tig‘ida qizg‘ish dog‘.', x: 26, y: 72, pkg: 'karton', pkgWhy: 'O‘tkir buyum karton qutida mahkamlanadi — izlar o‘chmaydi, hech kim jarohatlanmaydi.' },
      { id: 'telefon', title: 'Smartfon', detail: 'Poldagi oq paket ichida. Jabrlanuvchiniki emas.', x: 45, y: 92, pkg: 'ekranlangan', pkgWhy: 'Telefon masofadan o‘chirilmasligi uchun tarmoqdan ajratilib, ekranlangan paketga solinadi.' },
      { id: 'sous', title: 'Sous shishasi', detail: 'Oshxona stoli ustida.', x: 65, y: 37, distractor: true },
    ],
  },
  {
    id: 'yotoqxona',
    name: 'Yotoqxona',
    img: '/scene/razboy/yotoqxona.jpg',
    note: 'Qimmatbaho buyumlar qidirilgan: kiyimlar polga sochilgan.',
    evidence: [
      { id: 'zargarlik', title: 'Ochiq zargarlik qutisi', detail: 'Karavot chetida, ichi bo‘sh. Sirtida qo‘l izlari bo‘lishi mumkin.', x: 9, y: 30, pkg: 'karton', pkgWhy: 'Izlari bor qattiq buyum karton qutida, sirtiga tegmasdan tashiladi.' },
      { id: 'tortma', title: 'Sug‘urib olingan tortma', detail: 'Javondan tortib chiqarilgan, chetida barmoq izlari.', x: 85, y: 72, pkg: 'qogoz', pkgWhy: 'Izlar daktiloskopik plyonkaga ko‘chiriladi va qog‘oz konvertda saqlanadi.' },
      { id: 'krujka', title: 'Choy krujkasi', detail: 'Javon tokchasida.', x: 66, y: 26, distractor: true },
    ],
  },
  {
    id: 'mehmonxona',
    name: 'Mehmonxona',
    img: '/scene/razboy/mehmonxona.jpg',
    note: 'Kurash shu yerda bo‘lgan. Konturda jabrlanuvchi tez yordam kelguncha yotgan joy belgilangan.',
    evidence: [
      { id: 'qon', title: 'Qon dog‘lari', detail: 'Gilam ustida, kontur yonida.', x: 64, y: 82, pkg: 'qogoz', pkgWhy: 'Qon namunasi tampon bilan olinadi, quritiladi va faqat qog‘ozga solinadi — plastikda chiriydi.' },
      { id: 'tutqich', title: 'Eshik tutqichi', detail: 'Tutqichda qonli barmoq izi.', x: 68, y: 49, pkg: 'qogoz', pkgWhy: 'Iz plyonkaga ko‘chiriladi, qog‘oz konvertda muhrlanadi.' },
      { id: 'oyoq-izi', title: 'Qonli oyoq izi', detail: 'UV nurida eshik tomon yo‘nalgan poyabzal izi ko‘rinadi.', x: 56, y: 70, uvOnly: true, pkg: 'qogoz', pkgWhy: 'Iz suratga olinadi, gilam bo‘lagi qog‘ozga o‘raladi.' },
      { id: 'kitob', title: 'Kitob javoni', detail: 'Eshik yonida.', x: 48, y: 58, distractor: true },
    ],
  },
  {
    id: 'yordamchi',
    name: 'Yordamchi xona',
    img: '/scene/razboy/yordamchi.jpg',
    note: 'Qochishdan oldin bosqinchi bu yerga kirgan.',
    evidence: [
      { id: 'kiyim', title: 'Qonli kiyimlar uyumi', detail: 'Polda tashlab ketilgan ko‘k ko‘ylak va mato.', x: 43, y: 73, pkg: 'qogoz', pkgWhy: 'Biologik izli kiyim faqat qog‘oz qopda: polietilenda namlik DNKni buzadi.' },
      { id: 'qolqop', title: 'Qora qo‘lqop', detail: 'Quritgich mashinasi ustida.', x: 19, y: 26, pkg: 'qogoz', pkgWhy: 'Ichki tomonida ter va DNK — qog‘oz konvertda saqlanadi.' },
      { id: 'tomchi', title: 'Qon tomchisi', detail: 'UV nurida polda kichik dog‘lar ko‘rinadi.', x: 28, y: 85, uvOnly: true, pkg: 'qogoz', pkgWhy: 'Tampon bilan olinadi, quritiladi, qog‘oz konvertga solinadi.' },
      { id: 'kukun', title: 'Kir yuvish kukuni qutisi', detail: 'Polda.', x: 73, y: 78, distractor: true },
    ],
  },
];
