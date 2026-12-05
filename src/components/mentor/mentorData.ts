// AI Prokuror Saida: bosqichlar bo'yicha vazifa va yo'naltiruvchi maslahatlar.
// Qoida: Saida to'g'ri javobni aytmaydi — tamoyil, savol va norma orqali yo'naltiradi.
// Huquqiy havolalar huquqshunos tomonidan tekshirilishi kerak (HANDOVER #3).

export interface MentorHint {
  q: string;
  a: string;
  /** Oflayn javob uchun kalit so'zlar (normallashtirilgan, lotin) */
  keys: string[];
}

export interface MentorStage {
  task: string;
  hints: MentorHint[];
}

export const SAIDA_NAME = 'AI Prokuror Saida';

export const SAIDA_GREETING =
  'Salom! Men — AI Prokuror Saida. Har bir xatoni modda bilan ko‘rsataman va qanday tuzatishni o‘rgataman. Tayyor javob bermayman — to‘g‘ri yo‘lni o‘zingiz topasiz.';

export const MENTOR_STAGES: Record<number, MentorStage> = {
  0: {
    task: 'Ko‘rib chiqiladigan jinoyatni tanlang. Hozircha JK 164 — Bosqinchilik ishi to‘liq tayyor.',
    hints: [
      {
        q: 'Qanday ishlaydi?',
        a: 'Har bir ish — 102 xabaridan sudgacha bo‘lgan marshrut. Siz tergovchisiz: qaror qabul qilasiz, hujjat yozasiz. Men har bir qadamni qonun bo‘yicha tekshiraman.',
        keys: ['qanday', 'ishlaydi', 'nima', 'boshlash'],
      },
      {
        q: 'Ball qanday hisoblanadi?',
        a: 'Boshlanishda 100 ball. Har bir protsessual xato ball oladi va sababi modda bilan ko‘rsatiladi. Hujjatlarni esa cheksiz qayta topshirishingiz mumkin.',
        keys: ['ball', 'baho', 'xato', 'hisob'],
      },
    ],
  },
  1: {
    task: '102 xabarini qabul qiling va ro‘yxatga oling, birinchi harakatlar tartibini belgilang, tergov-tezkor guruh va jihozlarni tanlang.',
    hints: [
      {
        q: 'Nimadan boshlash kerak?',
        a: 'Qo‘ng‘iroqni oxirigacha diqqat bilan o‘qing — unda keyingi qarorlar uchun barcha belgilar bor. Xabar ro‘yxatga olinmasa, keyingi harakatlar hujjatsiz qoladi. O‘zingizga savol bering: hozir kimning hayoti xavf ostida?',
        keys: ['boshlash', 'birinchi', 'qayerdan', 'royxat', 'xabar'],
      },
      {
        q: 'Harakatlar tartibi qanday bo‘ladi?',
        a: 'Tartibni ikki mezon bilan tekshiring: birinchi — inson hayoti, keyin — izlar saqlanishi va “issiq iz”. Guruh yig‘ilguncha joyni kim qo‘riqlaydi? Bosqinchi qochib ketayotgan daqiqalarda nima qilinishi kerak?',
        keys: ['tartib', 'harakat', 'navbat', 'avval', 'keyin'],
      },
      {
        q: 'Guruhga kimni olish kerak?',
        a: 'Har bir a’zo uchun so‘rang: voqea joyida uning aniq vazifasi nima? Qon, barmoq izi, it hidlay oladigan iz, hududni biladigan odam… Vazifasi bo‘lmagan kishi faqat izlarni buzadi.',
        keys: ['guruh', 'kim', 'tarkib', 'kriminalist', 'kinolog', 'advokat', 'jurnalist'],
      },
      {
        q: 'Qaysi jihozlar kerak?',
        a: 'Voqea joyida faqat olganingiz bo‘ladi. O‘ylang: ko‘zdan kechirish qanday qayd etiladi (JPK 91-modda 4-qism)? Ko‘zga ko‘rinmaydigan izlar-chi? Qon va kiyimni qanday qadoqlaysiz?',
        keys: ['jihoz', 'asbob', 'kamera', 'uv', 'fonar', 'qadoq', 'paket'],
      },
    ],
  },
  2: {
    task: 'Voqea joyini qo‘riqlang va videoyozuvni yoqing, statik bosqichda xonalarni suratga oling, so‘ng dalillarni toping, qadoqlang, muhrlang, sxemaga joylang va 65-namuna bayonnomasini yozing.',
    hints: [
      {
        q: 'Ko‘zdan kechirish qanday boshlanadi?',
        a: 'Avval joy qo‘riqlanadi va qayd etish yoqiladi. Keyin statik bosqich: hech narsaga tegmay, har bir xonaning umumiy holatini qayd eting. Narsaga qo‘l tekkizsangiz, uning dastlabki holati yo‘qoladi. Asos: JPK 135–141.',
        keys: ['boshlan', 'statik', 'dinamik', 'surat', 'obzor', 'qoriql'],
      },
      {
        q: 'Dalillarni qanday topaman?',
        a: 'Bosqinchining yo‘lini xayolan qayta tiklang: qayerdan kirdi, nimaga tegdi, nimani qoldirdi, qayerdan chiqdi? Kirish va chiqish joylariga alohida e’tibor bering. Ba’zi izlar oddiy yorug‘likda ko‘rinmaydi.',
        keys: ['dalil', 'topa', 'qidir', 'iz', 'qayerda', 'topilmadi'],
      },
      {
        q: 'Dalilni qanday qadoqlash kerak?',
        a: 'Obyektning tabiatidan kelib chiqing: biologik izlar havo o‘tkazmaydigan qadoqda nima bo‘ladi? O‘tkir buyum qadoqni teshmasligi kerak. Har bir qadoq muhrlanadi va xolislar imzosi bilan birka qo‘yiladi.',
        keys: ['qadoq', 'paket', 'konvert', 'muhr', 'polietilen', 'quti'],
      },
      {
        q: 'Bayonnomani qanday yozaman?',
        a: 'Faqat ko‘rganingiz va qilganingizni yozing: har bir dalilning joyi (ruletka bilan o‘lchangan masofa), o‘lchami, belgilari, qadoq va muhr. Olinmagan narsani “olindi” deb yozmang, video olinmagan bo‘lsa — shuni ko‘rsating. Asos: JPK 135–141.',
        keys: ['bayonnoma', 'protokol', 'yozish', 'yoz', 'namuna', 'blanka'],
      },
    ],
  },
  3: {
    task: 'Olingan dalillarni ekspertizalar bo‘yicha saralang, asosiy ekspertiza tayinlash to‘g‘risida qaror yozing va ekspert xulosalarini oling.',
    hints: [
      {
        q: 'Qaysi ekspertizani tanlash kerak?',
        a: 'Har bir obyekt uchun so‘rang: undan qanday ma’lumot olish mumkin — barmoq izi, DNK, iz shakli, qurol turi, raqamli ma’lumot? Bitta obyekt bir nechta ekspertizaga yuborilishi mumkin. Taqqoslash namunasi kerakmi?',
        keys: ['ekspertiza', 'qaysi', 'saral', 'tanla', 'turi'],
      },
      {
        q: 'Qarorda nimalar bo‘lishi kerak?',
        a: 'Qaror tuzilmasi: kirish qismi, ANIQLADIM (ish holatlari), QAROR QILDIM — ekspertiza turi, muassasa, savollar, obyektlar (qadoq va muhri bilan), ekspertni ogohlantirish (JPK 68-modda) va tanishtirish.',
        keys: ['qaror', 'tuzilma', 'qism', 'nima', 'yozish'],
      },
      {
        q: 'Ekspertga qanday savol beriladi?',
        a: 'Savol ekspert vakolatida bo‘lsin: “bu iz kimga tegishli bo‘lishi mumkin?” — to‘g‘ri; “u aybdormi?” — yo‘q, bu huquqiy savol va uni faqat tergov hamda sud hal qiladi.',
        keys: ['savol', 'ekspert', 'aybdor', 'huquqiy'],
      },
      {
        q: 'Gumonlanuvchini yozamanmi?',
        a: 'Hozircha shaxs noma’lum — bor narsaga asoslaning, taxminni fakt sifatida yozmang. Uydirma obyekt yoki ism qarorni yaroqsiz qiladi.',
        keys: ['gumonlanuvchi', 'karimov', 'shaxs', 'ism', 'kim'],
      },
    ],
  },
  4: {
    task: 'Tekshiruv materialini tahlil qiling (sabab va asoslar), material bo‘yicha qaror qabul qiling, qilmishni JK 164 bo‘yicha dalillar asosida kvalifikatsiya qiling va ish qo‘zg‘atish to‘g‘risida qaror yozing.',
    hints: [
      {
        q: 'Sabab va asosning farqi nima?',
        a: 'Sabab — jinoyat haqida qayerdan bilib oldingiz (manba). Asos — jinoyat alomatlarini ko‘rsatuvchi yetarli ma’lumotlar (mazmun). JPK 322-moddasini o‘qing: sabablar ro‘yxati yopiq. Anonim xabar haqida 323-modda nima deydi?',
        keys: ['sabab', 'asos', 'farq', 'povod', 'anonim'],
      },
      {
        q: 'Jabrlanuvchi ariza bermagan — ish qo‘zg‘atsa bo‘ladimi?',
        a: 'O‘zingizdan so‘rang: bosqinchilik faqat jabrlanuvchining shikoyati bilan qo‘zg‘atiladigan ishlar qatoriga kiradimi (JPK 325)? Tergovchining JPK 321-moddasidagi majburiyatini ham eslang.',
        keys: ['ariza', 'shikoyat', 'jabrlanuvchi', 'yozmagan'],
      },
      {
        q: 'Rahbar ish qo‘zg‘atmaslikni aytdi. Nima qilaman?',
        a: 'Tergovchi protsessual qarorlarda faqat qonunga bo‘ysunadi. Jinoyat alomatlari bo‘lsa, ish qo‘zg‘atish — majburiyat. Ko‘rsatkich uchun jinoyatni hisobdan yashirish esa o‘zi huquqbuzarlik.',
        keys: ['rahbar', 'boshliq', 'bosim', 'statistika', 'korsatkich', 'mayor'],
      },
      {
        q: 'Kvalifikatsiyani qanday tanlayman?',
        a: 'Har bir belgi uchun so‘rang: uni qaysi dalil tasdiqlaydi? Dalil yo‘q — belgi yo‘q. Bir nechta qismdagi belgilar bo‘lsa, kvalifikatsiya eng og‘ir qism bo‘yicha beriladi. Shaxs aniqlanmagan bo‘lsa, takrorlik yoki retsidiv haqida gapirish mumkinmi?',
        keys: ['kvalifikatsiya', 'qism', 'band', 'belgi', 'modda', '164'],
      },
      {
        q: 'Zarar miqdorini qanday baholayman?',
        a: 'Zarar summasini bazaviy hisoblash miqdoriga bo‘ling va ma’lumotnomadagi chegaralar bilan solishtiring: ancha, ko‘p yoki juda ko‘p miqdor. Natija qaysi qismga olib boradi?',
        keys: ['miqdor', 'zarar', 'bhm', 'summa', 'pul', 'kop'],
      },
      {
        q: 'Qarorda gumondorni yozamanmi?',
        a: 'Shaxs hali qonuniy tartibda aniqlanmagan. Bunday holatda ish kimga nisbatan emas, nima bo‘yicha qo‘zg‘atiladi? Qarorda faqat isbotlangan faktlar bo‘lsin.',
        keys: ['gumon', 'karimov', 'shaxs', 'kimga', 'fakt'],
      },
    ],
  },
  5: {
    task: 'Guvoh, jabrlanuvchi va gumon qilinuvchini so‘roq qiling: tayyorgarlik, erkin hikoya, ochiq savollar, bayonnoma. Gumon qilinuvchini ushlab turishni qonuniy rasmiylashtiring.',
    hints: [
      {
        q: 'So‘roqni nimadan boshlash kerak?',
        a: 'Shaxsni aniqlang, tilni so‘rang, huquqlarni tushuntiring (JPK 98–100). Guvoh va jabrlanuvchini kim ogohlantiradi va qaysi moddalar bo‘yicha (JPK 117)? Gumon qilinuvchi uchun-chi — unga nimalar kerak (JPK 111)?',
        keys: ['boshla', 'tayyor', 'huquq', 'ogoh', 'avval'],
      },
      {
        q: 'Qanday savol to‘g‘ri?',
        a: 'Avval erkin hikoya (JPK 101). Keyin ochiq savollar: «qanday», «qayerda», «nima ko‘rdingiz». Javob savolning ichida bo‘lsa — bu yo‘naltiruvchi savol (JPK 102). O‘zingizga savol bering: men unga javobni aytib qo‘ymadimmi?',
        keys: ['savol', 'yonaltir', 'qanday sora', 'togri'],
      },
      {
        q: 'Guvoh hamma narsani aytmayapti',
        a: 'U faqat so‘ralgan narsani aytadi. Tashqi ko‘rinish, kiyim, yorug‘lik va masofa, qo‘llar, kechqurun ko‘chada payqagan narsalar haqida so‘raganmisiz? Avval munosabatini ham so‘rang (JPK 119).',
        keys: ['guvoh', 'aytmay', 'bilmay', 'yana', 'boshqa'],
      },
      {
        q: 'Gumon qilinuvchi tan olmayapti',
        a: 'Tan olish shart emas — u boshqa dalillar bilan tasdiqlanishi kerak (JPK 112). Unga ekspertiza xulosalari va topilmalarni ko‘rsating (JPK 103). Bosim va tahdid — taqiqlangan (JPK 88).',
        keys: ['tan', 'gumon', 'rad', 'alibi', 'karimov', 'dalil'],
      },
      {
        q: 'Ushlab turish asosi qaysi?',
        a: 'JPK 221-moddadagi to‘rt asosni faktlar bilan solishtiring: u jinoyat ustida ushlandimi? Uni kimdir yuzidan tanidimi? Uning o‘zida yoki yonida nima topildi?',
        keys: ['ushla', 'asos', '221', 'muddat', 'soat'],
      },
      {
        q: 'Bayonnomaga nimalarni yozaman?',
        a: 'Faqat so‘roqda aytilganini, birinchi shaxs tilidan (JPK 106). Boshqa dalillardan bilganingizni ko‘rsatmaga qo‘shmang — bu uydirma bo‘ladi.',
        keys: ['bayonnoma', 'yoz', 'protokol'],
      },
    ],
  },
  6: {
    task: 'Ayblov uchun maqbul dalillarni tanlang, qilmishni kvalifikatsiya qiling va ayblanuvchi tariqasida jalb qilish qarorini yozing; ayblovni qonuniy e’lon qiling, sherik bo‘yicha qaror qabul qiling, ish materiallari bilan tanishtiring va ayblov xulosasini prokurorga yuboring.',
    hints: [
      {
        q: 'Qaysi ma’lumot dalil bo‘ladi?',
        a: 'Har bir ma’lumotga savol bering: manbasi ma’lummi, qonuniy yo‘l bilan olinganmi, qilmishga taalluqlimi (JPK 81)? Bosim bilan olingan ko‘rsatma-chi (JPK 88)?',
        keys: ['dalil', 'maqbul', 'anonim', 'tezkor', 'sudlan'],
      },
      {
        q: 'Ayblovni qanday e’lon qilaman?',
        a: 'Kim ishtirok etishi shart (JPK 46)? Ayblanuvchi nimani bilishi va olishi kerak (JPK 361)? Uni JK 238 bo‘yicha ogohlantirish kerakmi — u guvoh emas-ku?',
        keys: ['elon', 'ayblanuvchi', 'soroq', 'advokat', 'huquq'],
      },
      {
        q: 'Yangi fakt chiqdi — nima qilaman?',
        a: 'Ayblov yangi holatga mos kelmasa, uni o‘zgartirish yoki to‘ldirish va qayta e’lon qilish kerak (JPK 362). Qaysi belgi qo‘shiladi va qaysi dalil uni tasdiqlaydi?',
        keys: ['yangi', 'toldir', 'sherik', 'guruh', '362'],
      },
      {
        q: 'Sherik topilmadi — nima qilaman?',
        a: 'Ayblanuvchi ishini sherik topilguncha ushlab tursangiz nima bo‘ladi? JPK 332-moddadagi imkoniyatni o‘ylab ko‘ring.',
        keys: ['javlon', 'sherik', 'ajrat', 'toxtat', 'qidiruv'],
      },
      {
        q: 'Iltimosni qondirish kerakmi?',
        a: 'Iltimos ish uchun ahamiyatli holatni aniqlashga qaratilganmi (JPK 377)? Alibi tekshirilmasa, prokuror nima deydi?',
        keys: ['iltimos', 'alibi', 'onasi', 'davo', 'tanishtir'],
      },
      {
        q: 'Ayblov xulosasiga nimalar yoziladi?',
        a: 'JPK 379 tuzilmasini eslang: mohiyat, dalillar, ayblanuvchi munosabati, himoya dalillari va ularning tekshirilishi, holatlar, zarar, xulosa qismi. Ilovalarda nima bo‘ladi (JPK 380)? Ayblanuvchi kim — faqat jalb qilingan shaxsmi?',
        keys: ['xulosa', 'ayblov xulosasi', 'ilova', 'prokuror', '379'],
      },
    ],
  },
};

export function mentorStage(stage: number): MentorStage {
  return MENTOR_STAGES[stage] ?? {
    task: 'Bu bosqich hali ishlab chiqilmoqda.',
    hints: [],
  };
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[‘’ʻʼ'`]/g, '')
    .replace(/[^a-z0-9а-яёўқғҳ\s]/gi, ' ');

/** Oflayn javob: savolni bosqich maslahatlari bilan kalit so'zlar bo'yicha solishtiradi */
export function offlineAnswer(stage: number, question: string): string {
  const q = norm(question);
  const pool = [...mentorStage(stage).hints, ...(stage !== 0 ? MENTOR_STAGES[0].hints : [])];
  let best: MentorHint | null = null;
  let bestScore = 0;
  for (const h of pool) {
    const score = h.keys.reduce((n, k) => n + (q.includes(k) ? 1 : 0), 0);
    if (score > bestScore) {
      best = h;
      bestScore = score;
    }
  }
  if (best) return best.a;
  return 'Bu savolga hozir aniq javob bera olmayman (AI ulanmagan). Pastdagi tayyor maslahatlardan birini tanlang yoki savolni shu bosqich vazifasiga bog‘lab bering.';
}
