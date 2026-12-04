// 5-bosqich ma'lumotlari: guvoh, jabrlanuvchi va gumon qilinuvchini so'roq qilish; gumon qilinuvchini ushlab turish.
// Normalar (lex.uz, JPK amaldagi tahriri): 88 (taqiqlar, 22:00–06:00), 96 (joy), 98–102 (shaxs, til, huquqlar, erkin hikoya,
// yo'naltiruvchi savol taqiqi), 103 (dalil ko'rsatish), 106 (bayonnoma), 107 (8 soat), 110–111 (gumon qilinuvchi so'rog'i),
// 116–117 (qarindoshlar, JK 238/240 ogohlantirish), 119 (munosabat), 221–226, 230 (ushlab turish).
// Barcha shaxslar va faktlar o'ylab topilgan. Huquqiy havolalar huquqshunos tomonidan tekshirilishi kerak (HANDOVER #3).
import type { ExpertiseId, PersonId } from './routeStore';

export interface PersonFact {
  id: string;
  /** Qisqa nom (aniqlangan holatlar ro'yxati va debrief uchun) */
  label: string;
  /** Savol mavzusi (oflayn dvigatel): normallashtirilgan matnda qidiriladigan regex */
  keys: string;
  /** Birinchi shaxsdagi javob */
  answer: string;
  /** Bayonnomada shu fakt yozilganini aniqlash uchun regex (uydirma tekshiruvi ham shu bilan) */
  pkeys: string;
  /** Erkin hikoyada aytiladi */
  inNarrative?: boolean;
  /** Faqat gumon qilinuvchi: ochilishi uchun kamida shuncha dalil ko'rsatilgan bo'lishi kerak */
  needEvidence?: number;
  /** Ushbu dalillardan biri ko'rsatilgan bo'lishi kerak */
  needAny?: string[];
  /** Namunaviy ochiq savol (demo) */
  ask?: string;
  /** Asosiy (debriefda «topilmadi» deb ko'rsatiladi) */
  key?: boolean;
  /** Javobga qo'shiladigan tabiiy tafsilot (boshqa faktlarni oshkor qilmaydi) */
  more?: string;
}

/** Ish uchun ahamiyatsiz, lekin shaxs biladigan narsalar — «bilmayman» o'rniga jonli javob */
export interface PersonExtra {
  keys: string;
  answer: string;
}

export interface PlaceOption {
  id: string;
  title: string;
  ok: boolean;
  why: string;
}

export interface Person {
  id: PersonId;
  fio: string;
  short: string;
  role: string;
  born: string;
  address: string;
  work: string;
  record: string;
  /** Huquqlar moddasi (bayonnoma tekshiruvi) */
  rightsLaw: string;
  places: PlaceOption[];
  /** Ssenariy bo'yicha so'roq vaqti (bayonnomaga yoziladi) */
  time: { start: string; end: string };
  narrative: string;
  facts: PersonFact[];
  /** Hech narsa mos kelmasa (ketma-ket takrorlanmaydi) */
  idle: string[];
  /** «Aldayapsiz», «yolg‘on» kabi ayblovga munosabat */
  accuse: string[];
  /** Fon: shaxs biladigan umumiy vaziyat (AI uchun) */
  scene: string;
  extras: PersonExtra[];
  /** AI uchun persona */
  persona: string;
  /** Shaxsni tasdiqlovchi hujjat va anketa (bayonnoma jadvali uchun; o'ylab topilgan) */
  card: PersonCard;
}

/** Bayonnoma anketasi uchun shaxs ma'lumotlari (hujjat bo'yicha aniqlanadi, JPK 98) */
export interface PersonCard {
  nation: string;
  citizen: string;
  edu: string;
  family: string;
  doc: string;
  phone: string;
  party: string;
  military: string;
  /** Rasmiy savolga javob: qaysi alifboda yozilsin */
  script: 'lotin' | 'kirill';
}

export const LAWYER = { fio: 'Raximova Nilufar Anvarovna', org: '«Yunusobod» advokatlik byurosi', order: '№ 0417' };
export const INTERROGATION_DATE = '2026-yil 3-dekabr';

export const PERSONS: Record<PersonId, Person> = {
  guvoh: {
    id: 'guvoh',
    fio: 'Yusupov Bahodir Akramovich',
    short: 'B. Yusupov',
    role: 'Guvoh',
    born: '1971-yil 14-aprel, Toshkent shahri',
    address: 'Toshkent sh., Yunusobod tumani, Bodomzor ko‘chasi, 16-uy',
    work: 'xususiy taksi haydovchisi',
    record: 'sudlanmagan',
    rightsLaw: '66',
    places: [
      { id: 'iib', title: 'Yunusobod tumani IIB, tergovchi xonasi', ok: true, why: 'Guvoh chaqiruv qog‘ozi bilan tergov organiga chaqiriladi (JPK 96, 97).' },
      { id: 'uy', title: 'Guvohning uyida', ok: true, why: 'So‘roq shaxs turgan joyda ham o‘tkazilishi mumkin (JPK 96).' },
      { id: 'kocha', title: 'Ko‘chada, voqea joyi yonida, tez-tez', ok: false, why: 'Ko‘chada «tezda» so‘roq — huquqlar tushuntirilmaydi, bayonnoma tuzilmaydi; bunday ko‘rsatma dalil bo‘lmaydi (JPK 90, 100).' },
    ],
    time: { start: '09:10', end: '09:55' },
    narrative:
      '3-dekabr kechasi soat ikkilar atrofida qo‘shnim Rustam akaning uyidan qichqiriq eshitdim. Hovliga chiqsam, ularning darvozasidan qora kiyimli bir odam yugurib chiqib, Amir Temur ko‘chasi tomonga qochdi. Qo‘lida sumka bor edi. Keyin Rustam akaning uyiga kirsam, u polda yotgan, qo‘lidan qon oqayotgan edi. Darhol 102 ga qo‘ng‘iroq qildim.',
    facts: [
      { id: 'g-vaqt', more: 'Qichqiriqni eshitib, bir daqiqa o‘tmay tashqariga chiqdim.', ask: 'Bu soat nechada bo‘ldi?', label: 'Vaqti: soat 02:00 lar', keys: 'vaqt|soat|qachon|nechada', answer: 'Soat ikkidan o‘tgan edi, 102 ga 02:17 da qo‘ng‘iroq qildim — telefonimda yozilgan.', pkeys: '02.?1|ikki|02:', inNarrative: true },
      { id: 'g-yonalish', more: 'Muyulishdan burilib ko‘zdan g‘oyib bo‘ldi, ortidan quvishga yuragim betlamadi.', ask: 'U qaysi tomonga qochdi?', label: 'Amir Temur ko‘chasi tomonga qochgan', keys: 'qayer|tomon|yonalish|qoch|ketdi', answer: 'Katta yo‘l tomonga, Amir Temur ko‘chasi tarafga yugurdi.', pkeys: 'amir temur|katta yol', inNarrative: true },
      { id: 'g-sumka', more: 'Sumka ancha to‘la edi, yelkasiga osmagan, qo‘lida ko‘tarib yugurdi.', ask: 'Qo‘lida nima bor edi?', label: 'Qo‘lida sumka', keys: 'sumka|qolida|nima olib|narsa', answer: 'Qo‘lida qora sport sumka bor edi, og‘ir ko‘rinardi.', pkeys: 'sumka', inNarrative: true },
      { id: 'g-munosabat', more: 'To‘y-ma’rakalarda bir-birimiznikiga boramiz, oddiy qo‘shnichilik.', ask: 'Jabrlanuvchi bilan qanday munosabatdasiz?', label: 'Jabrlanuvchiga munosabati: 10 yillik qo‘shni', keys: 'munosabat|qarindosh|tanish|aloqa|adovat|qanday bilasiz|kim boladi', answer: 'Rustam aka bilan 10 yildan beri qo‘shnimiz. Qarindosh emasmiz, oramizda hech qanday adovat yo‘q.', pkeys: '10 yil|adovat|qarindosh emas', key: true },
      { id: 'g-boy', more: 'Harakatlari chaqqon edi, o‘ttiz yoshdan oshmagan bo‘lsa kerak.', ask: 'Qochgan odamning tashqi ko‘rinishini tasvirlab bering.', label: 'Bo‘yi 180–185 sm, ozg‘in', keys: 'boy|baland|gavda|tashqi|korinish|qiyofa|belgi|qanaqa odam|tasvir', answer: 'Bo‘yi baland, 180–185 santimetr chamasi, ozg‘in, yosh yigitga o‘xshardi — juda tez yugurdi.', pkeys: '18[0-5]|baland|ozgin', key: true },
      { id: 'g-kiyim', more: 'Kurtkasining orqasida hech qanday yozuv yoki rasm ko‘rmadim.', ask: 'U qanday kiyimda va poyabzalda edi?', label: 'Qora kapyushon, oq tagli qora krossovka', keys: 'kiyim|kiygan|oyoq|poyabzal|krossovka|kapyushon', answer: 'Qora kapyushonli kurtka, qora shim. Oyog‘ida qora krossovka, tagi oq edi — yugurganda yaltirab ko‘rindi.', pkeys: 'krossovka|oq tag', key: true },
      { id: 'g-yuz', more: 'Faqat ko‘zlari ochiq qolgan edi, lekin uzoqdan ularni ham aniq ko‘ra olmadim.', ask: 'Uning yuzini ko‘rdingizmi?', label: 'Yuzini ko‘rmagan', keys: 'yuz|tanid|taniy|kim ekan|kimligini|tanish odam|yuzini', answer: 'Yuzini ko‘rmadim — kapyushon tushirilgan, yuzi mato bilan yopilgan edi. Uni taniy olmayman.', pkeys: 'yuzini (ko.?rmad|yop)|taniy olmay', key: true },
      { id: 'g-yorug', more: 'Chiroq darvozaning tepasida, u aynan yorug‘ joydan o‘tdi.', ask: 'O‘sha joy qanchalik yorug‘ edi va siz qancha masofada edingiz?', label: 'Ko‘cha chirog‘i yongan, masofa ~15 m', keys: 'yorug|yorit|chiroq|masofa|qorongi|uzoq|qancha metr|aniq kor', answer: 'Darvoza tepasidagi ko‘cha chirog‘i yonib turgan edi. Men undan 15 metrcha narida edim.', pkeys: 'kocha chirog|15 met', key: true },
      { id: 'g-qol', more: 'Qo‘lida qon bor-yo‘qligini ko‘ra olmadim, lekin og‘riq sezayotgani aniq edi.', ask: 'Qochayotganda qo‘llari qanday holatda edi?', label: 'O‘ng qo‘lini ko‘kragiga bosib qochgan', keys: 'qol|jaroh|qon|yarador|ushlab', answer: 'Yugurayotganda o‘ng qo‘lini ko‘kragiga bosib olgan edi, xuddi og‘riyotgandek.', pkeys: 'ong qol|kokrag', key: true },
      { id: 'g-mashina', more: 'Qochish paytida u mashinani ko‘rmadim — boshqa joyda turgan bo‘lishi mumkin.', ask: 'O‘sha kecha yoki kechqurun ko‘chada boshqa nimani payqadingiz?', label: 'Kechqurun 23:00 da begona kumush «Cobalt», ichida yigit', keys: 'mashina|avtomobil|transport|kechqurun|oldin|shubhali|begona|boshqa narsa|yana nima|qoshimcha', answer: 'Esimga tushdi: kechqurun soat 11 larda ko‘chamizda begona kumush rang «Cobalt» turgan edi, ichida bir yigit o‘tirardi. Raqamining oxiri «777» edi.', pkeys: 'cobalt|777|kumush', key: true },
    ],
    idle: ['Buni aniq ayta olmayman — o‘zim ko‘rmagan narsani to‘qib aytmayman. Aniqroq so‘rang: qachon, qayerda, kimni yoki nimani ko‘rganim haqida — eslaganimni aytaman.', 'Bu haqda aniq bir narsa ayta olmayman, o‘sha payt boshqa tomonga qarab turgan edim. O‘zim ko‘rgan narsalar haqida so‘rasangiz, batafsil aytib beraman.', 'Savolingizni yaxshi tushunmadim. Aniqroq so‘rasangiz, bilganimni aytaman.', 'O‘ylab ko‘rdim, lekin bu haqda hech narsa esimga tushmayapti.'],
    accuse: ['Men ko‘rganimni aytyapman, birorta so‘zni to‘qib gapirmayapman.', 'Nega menga ishonmayapsiz? Ko‘rgan narsamni qanday bo‘lsa, shunday aytdim.'],
    scene: 'Bodomzor ko‘chasi 16-uyda oilasi bilan yashaydi. O‘sha kecha uyqusi kelmay hovlida choy ichib o‘tirgan. Jabrlanuvchining uyi qo‘shni, 14-uy. Qo‘ng‘iroqdan keyin patrul taxminan o‘n daqiqada, tezyordam keyinroq kelgan; u ular kelguncha jabrlanuvchining qo‘lini sochiq bilan bog‘lab turgan. Havo sovuq va quruq edi.',
    extras: [
      { keys: 'nima qilayotgan|uxla|uygoq|nega uyg|qanday eshit|hovlida|eshitdingiz', answer: 'Uyqum kelmay, hovlida choy ichib o‘tirgan edim. Atrof jim edi, shuning uchun qichqiriq aniq eshitildi — erkak ovozi, Rustam akaning ovozi edi.' },
      { keys: 'politsiya|militsiya|patrul|tezyordam|yordam ber|keyin nima|undan keyin', answer: 'Qo‘ng‘iroq qilganimdan keyin patrul taxminan o‘n daqiqada yetib keldi, tezyordam undan keyinroq. Ular kelguncha Rustam akaning qo‘lini sochiq bilan bog‘lab, yonida o‘tirdim.' },
      { keys: 'kim yasha|oila|boshqa qoshni|boshqa odam|yana kim|guvoh', answer: 'O‘sha kunlari Rustam akaning oilasi qishloqqa ketgan, u uyda yolg‘iz edi. Boshqa qo‘shnilar shovqindan keyin chiqishdi, lekin qochgan odamni men kabi yaqindan hech kim ko‘rmagan.' },
      { keys: '\\bhavo|ob.?havo|sovuq|yomgir|\\bqor\\b', answer: 'Havo sovuq, quruq edi, yomg‘ir ham, qor ham yo‘q edi.' },
      { keys: 'ozingiz haqingizda|kim bolib|ish joy|qayerda ishlay|kasbingiz', answer: 'Men taksida ishlayman, odatda kechgacha ishlab, kech yotaman. Bodomzor ko‘chasidagi 16-uyda oilam bilan yashayman.' },
      { keys: 'darvoza|eshik|qanday chiqdi|qayerdan chiqdi', answer: 'Darvozaning kichik eshigi ochiq qolgan edi. U o‘sha eshikdan chiqib, ortiga qaramay yugurdi.' },
      { keys: 'nima dedi|gapirdi|baqirdi|qichqir', answer: 'Qochgan odam hech narsa demadi, faqat tez yugurdi. Rustam aka esa «ushlanglar!» deb qichqirayotgan edi.' },
      { keys: 'rustam.*(ahvol|holat|qanday)|jabrlanuvchi.*(ahvol|holat)|qon ketayot', answer: 'Rustam aka polda o‘tirgan, chap qo‘lidan qon oqayotgan edi. Rangi oqarib ketgan, lekin hushida edi, «seyfni ochtirdi» deb takrorlardi.' },
    ],
    card: { nation: 'o‘zbek', citizen: 'O‘zbekiston Respublikasi', edu: 'o‘rta maxsus, haydovchi', family: 'uylangan, 3 nafar farzandi bor', doc: 'biometrik pasport AC 4417852, 2019-yil 21-mayda Yunusobod tumani IIB tomonidan berilgan', phone: '+998 90 314-27-55', party: 'partiyasiz', military: 'harbiy xizmatga majbur emas', script: 'lotin' },
    persona:
      'Siz — guvoh Yusupov Bahodir Akramovich, 55 yosh, taksi haydovchisi, jabrlanuvchining 10 yillik qo‘shnisi. Xotirjam, rostgo‘y, tafsilotlarni faqat aniq so‘ralganda aytadi. Bosqinchining yuzini ko‘rmagan va uni hech qachon «taniyman» demaydi. Yo‘naltiruvchi savolga «Bunday deya olmayman, ko‘rmaganman» deb javob beradi.',
  },
  jabrlanuvchi: {
    id: 'jabrlanuvchi',
    fio: 'Aliyev Rustam Shavkatovich',
    short: 'R. Aliyev',
    role: 'Jabrlanuvchi',
    born: '1979-yil 2-fevral, Toshkent shahri',
    address: 'Toshkent sh., Yunusobod tumani, Bodomzor ko‘chasi, 14-uy',
    work: '«Bodomzor Qurilish» MChJ direktori (qurilish mollari savdosi)',
    record: 'sudlanmagan',
    rightsLaw: '55',
    places: [
      { id: 'kasalxona', title: 'Yunusobod tuman tibbiyot birlashmasi, jarrohlik bo‘limi (shifokor ruxsati bilan)', ok: true, why: 'Jabrlanuvchi davolanmoqda — so‘roq u turgan joyda, shifokor ruxsati bilan o‘tkaziladi (JPK 96).' },
      { id: 'iib', title: 'IIBga chaqiruv qog‘ozi bilan chaqirish', ok: false, why: 'Jabrlanuvchi kasalxonada — uni chaqirish ham noinsoniy, ham so‘roqni kechiktiradi; so‘roq turgan joyda o‘tkaziladi (JPK 96).' },
      { id: 'telefon', title: 'Telefon orqali so‘rash', ok: false, why: 'Telefon suhbati so‘roq emas: bayonnoma, huquqlar va ogohlantirish yo‘q (JPK 90, 100, 117).' },
    ],
    time: { start: '11:00', end: '11:50' },
    narrative:
      'Kechasi ikkilarda oshxonada shovqin eshitib uyg‘onib ketdim. Mehmonxonaga chiqsam, qora kiyimli, yuzi niqobli odam qo‘lida oshxona pichog‘i bilan turgan ekan. U seyfni ochishni talab qildi. Qarshilik qildim, u pichoq bilan chap bilagimga urdi. Qo‘rqib, seyfni ochdim. U pullarni sumkaga solib, eshikdan qochib ketdi.',
    facts: [
      { id: 'j-hujum', more: 'Zarbadan keyin qo‘limni ushlab polga yiqildim.', ask: 'U qanday hujum qildi?', label: 'Pichoq bilan hujum, chap bilakka zarba', keys: 'hujum|pichoq|urdi|jaroh|qanday', answer: 'Oshxona pichog‘i bilan chap bilagimga urdi, qon ketdi.', pkeys: 'pichoq|bilag', inNarrative: true },
      { id: 'j-seyf', more: 'Kodni terayotganimda qo‘llarim qaltirab, ikki marta adashdim, u esa baqirib shoshiltirdi.', ask: 'Seyf bilan nima bo‘ldi?', label: 'Seyfni ochishga majburlagan', keys: 'seyf|ochdi|talab', answer: 'Seyfni ochishimni talab qildi, qo‘rqib ochdim.', pkeys: 'seyf', inNarrative: true },
      { id: 'j-munosabat', more: 'Uni ko‘chada ko‘rsam ham bilib olishimga ishonmayman.', ask: 'Hujum qilgan odamni avval ko‘rganmisiz, taniysizmi?', label: 'Bosqinchini avval ko‘rmagan (yuzini tanimaydi)', keys: 'munosabat|tanish|tanid|taniy|ilgari|avval|kim edi|tanimaysiz', answer: 'Yuzi niqobda edi, tanimadim. Ovozi notanish edi.', pkeys: 'tanimad|notanish', key: true },
      { id: 'j-summa', more: 'Pullar yuz minglik kupyuralarda, banderollangan dastalarda edi.', ask: 'Seyfda qancha pul bor edi?', label: 'Zarar: 230 000 000 so‘m', keys: 'summa|qancha|pul|miqdor|zarar|necha', answer: 'Seyfda 230 million so‘m naqd pul bor edi — do‘kon tushumi, 2-dekabrda bankka topshirishga ulgurmagan edim.', pkeys: '230', key: true },
      { id: 'j-ovoz', more: 'Toshkent shevasida, shoshib, asabiy gapirardi.', ask: 'U nima dedi, ovozi qanday edi?', label: 'Yosh yigit ovozi, 25–30 yosh', keys: 'ovoz|gapir|yosh|nima dedi|soz|til|sheva', answer: 'Yosh yigit ovozi edi, 25–30 yoshlarda. «Seyf yotoqxonada emas, shu yerda, bilaman» dedi.', pkeys: 'yosh yigit|25|30 yosh', key: true },
      { id: 'j-bilish', more: 'Begona odam bu shkafga e’tibor ham bermasdi — tashqaridan oddiy kiyim shkafiga o‘xshaydi.', ask: 'U seyf joyini qanday topdi?', label: 'Seyf joyini oldindan bilgan', keys: 'seyf.*(joy|qayer|bil)|qayerdan bil|qanday top|joyini', answer: 'U seyf qayerdaligini aniq bilardi — to‘g‘ri mehmonxonadagi shkafga bordi. Seyfning joyini faqat oila a’zolari va ustalar bilardi.', pkeys: 'bilar|joyini', key: true },
      { id: 'j-tamir', more: 'Brigada boshlig‘ining telefon raqami menda bor, kerak bo‘lsa beraman.', ask: 'So‘nggi paytda uyingizga kimlar kirgan?', label: '2 hafta oldin ta’mirda ishlagan ustalar, ular orasida Sardor', keys: 'usta|tamir|kim bil|begona|ishchi|gumon|dushman|kimdan shubha|kim kirgan|uyga kim', answer: 'Ikki hafta oldin uyda ta’mirlash ishlari bo‘ldi, uch kishilik ustalar brigadasi ishladi. Ular orasida Sardor degan baland bo‘yli yigit bor edi, mehmonxonada shkaf yasagan.', pkeys: 'tamir|sardor|brigada', key: true },
      { id: 'j-qon', more: 'U og‘riqdan so‘kinib, qo‘lini kurtkasiga artdi.', ask: 'Kurash paytida bosqinchi o‘zi ham jarohatlandimi?', label: 'Bosqinchi ham qo‘lini kesib olgan', keys: 'qon|kesil|ozi|bosqinchi.*jaroh|qolini', answer: 'Kurash paytida pichoq sirpanib, u o‘zining o‘ng kaftini kesib oldi, polga qon tomdi.', pkeys: 'kaft|ozini|kesib ol', key: true },
      { id: 'j-qolqop', more: 'Qo‘lqop qora, ip-gazlamadan bo‘lsa kerak.', ask: 'Uning qo‘llarida nima bor edi?', label: 'Bir qo‘lida qo‘lqop, ikkinchisi yalang‘och', keys: 'qolqop|barmoq|qollar', answer: 'Chap qo‘lida qo‘lqop bor edi, o‘ng qo‘li yalang‘och edi.', pkeys: 'qolqop', key: true },
    ],
    idle: ['Buni eslay olmayapman — o‘sha payt juda qo‘rqib ketgandim. Hujumchi nima qilgani, nima degani yoki uyda nima bo‘lgani haqida so‘rasangiz, eslashga harakat qilaman.', 'Bu haqda aniq bir narsa ayta olmayman, ko‘rmaganman. Boshqa tomondan so‘rab ko‘ring — bilganimni yashirmayman.', 'Savolingizni tushunmadim, aniqroq so‘rang.', 'Bilmadim… boshim hali ham og‘riyapti. Aniqroq so‘rasangiz, eslashga harakat qilaman.'],
    accuse: ['Men jabrlanuvchiman-ku! Nega menga ishonmayapsiz? Bo‘lganini qanday bo‘lsa, shunday aytyapman.', 'Bunday gaplar menga og‘ir botadi. Men hech narsani to‘qib gapirmayapman.'],
    scene: 'Uyda yolg‘iz bo‘lgan (oilasi Samarqandda). Kechasi uxlayotgan, shovqindan uyg‘ongan. Hujumchi qayerdan kirganini ko‘rmagan, keyin oshxona derazasi ochiq turganini bilgan. Hujumdan keyin qo‘shnisi Bahodir aka kirib, 102 ga qo‘ng‘iroq qilgan. Hozir kasalxonada, yarasi tikilgan, ahvoli qoniqarli.',
    extras: [
      { keys: 'uyda kim|oila|yolgiz|xotin|bolalar', answer: 'O‘sha kecha uyda yolg‘iz edim — xotinim bolalar bilan Samarqandga, ota-onasinikiga ketgan edi.' },
      { keys: 'qanday kirdi|qayerdan kirdi|deraza|eshik', answer: 'Qayerdan kirganini ko‘rmadim, men uxlab yotgan edim. Keyin qarasam, oshxona derazasi ochiq turgan ekan.' },
      { keys: 'ahvol|sogli|ogri|davola|shifokor|yara', answer: 'Ahvolim yaxshilanyapti, shifokorlar yaramni tikishdi, qon ko‘p ketgan ekan. Hali ham qo‘lim zirqirab og‘riydi.' },
      { keys: 'keyin nima|qochgandan keyin|kim yordam|102|politsiya|qongiroq', answer: 'U qochgach, qo‘shnim Bahodir aka yugurib kirdi, qo‘limni bog‘lab, 102 ga qo‘ng‘iroq qildi. Keyin politsiya va tezyordam keldi.' },
      { keys: 'qancha vaqt|necha daqiqa|davom etdi', answer: 'Hammasi besh-o‘n daqiqa davom etgandir, lekin menga juda uzoq tuyuldi.' },
      { keys: 'yana nima olib|boshqa narsa ol|nimalar yoqol|zargar|tilla|buyum', answer: 'Pul solingan sumkadan tashqari yotoqxonadagi tortmadan xotinimning zargarlik buyumlari ham yo‘qolgan — buni keyin bildim.' },
      { keys: 'kasbingiz|qayerda ishlay|dokon|biznes|firma', answer: 'Qurilish mollari savdosi bilan shug‘ullanaman, «Bodomzor Qurilish» firmasining rahbariman. Kunlik tushum ba’zan uyda qolib ketadi.' },
      { keys: 'qarz|janjal|yomon kor|nizo', answer: 'Hech kim bilan janjalim yo‘q, qarzim ham yo‘q. Kim bunday qilganini tasavvur ham qila olmayman.' },
      { keys: 'kiyim|kiyingan|niqob|qanday kiyin', answer: 'Boshdan-oyoq qora kiyimda edi, yuziga qora niqob tortib olgan, faqat ko‘zlari ko‘rinardi.' },
      { keys: 'nima his|qorqdi|qanday holat|hayajon', answer: 'Juda qo‘rqib ketdim, yuragim yorilib ketay dedi. Hozir ham ko‘zimni yumsam, o‘sha manzara ko‘z oldimga keladi.' },
    ],
    card: { nation: 'o‘zbek', citizen: 'O‘zbekiston Respublikasi', edu: 'oliy, muhandis-quruvchi', family: 'uylangan, 2 nafar farzandi bor', doc: 'biometrik pasport AB 9035114, 2018-yil 3-oktyabrda Yunusobod tumani IIB tomonidan berilgan', phone: '+998 93 571-08-62', party: 'partiyasiz', military: 'zaxirada', script: 'kirill' },
    persona:
      'Siz — jabrlanuvchi Aliyev Rustam Shavkatovich, 47 yosh, qurilish mollari do‘koni egasi, kasalxonada (ahvoli qoniqarli). Qo‘rqib ketgan, lekin hamkorlik qiladi. Bosqinchining yuzini ko‘rmagan, hech kimni aniq ayblamaydi; «Sardor» haqida faqat uyga kim kirgani yoki ustalar haqida so‘ralganda aytadi.',
  },
  gumon: {
    id: 'gumon',
    fio: 'Karimov Sardor Baxtiyorovich',
    short: 'S. Karimov',
    role: 'Gumon qilinuvchi',
    born: '1998-yil 9-iyul, Toshkent shahri',
    address: 'Toshkent sh., Chilonzor tumani, Qatortol ko‘chasi, 27-uy, 14-xonadon',
    work: 'vaqtincha ishsiz (ta’mirlash ustasi)',
    record: '2023-yilda JK 169-moddasi bilan sudlangan',
    rightsLaw: '46, 48',
    places: [
      { id: 'iib', title: 'Yunusobod tumani IIB, tergovchi xonasi (advokat ishtirokida)', ok: true, why: 'Ushlangan shaxs tergov organida, advokat ishtirokida so‘roq qilinadi (JPK 96, 111).' },
      { id: 'mashina', title: 'Ushlangan joyda, xizmat mashinasida', ok: false, why: 'Advokatsiz, huquqlar tushuntirilmasdan olingan ko‘rsatma — dalil sifatida yo‘l qo‘yilmaydi (JPK 88, 111).' },
      { id: 'kamera', title: 'Vaqtincha saqlash kamerasida, tungi soatda', ok: false, why: 'Tungi (22:00–06:00) tergov harakatlari taqiqlangan, kechiktirib bo‘lmaydigan holatlar bundan mustasno (JPK 88).' },
    ],
    time: { start: '15:30', end: '16:45' },
    narrative: 'Men hech narsa qilmaganman. O‘sha kecha uyda, Chilonzorda edim, onam tasdiqlaydi. Qo‘limni esa ishda, oynani o‘rnatayotganda kesib oldim.',
    facts: [
      { id: 's-alibi', more: 'Televizor ko‘rib, yarim tunda uxlaganman.', ask: '3-dekabr kechasi qayerda edingiz?', label: 'Alibi: kechasi uyda, Chilonzorda bo‘lganini da’vo qiladi', keys: 'qayerda|alibi|kecha|uyda', answer: 'Kechasi uyda edim, onam bilan. Hech qayerga chiqmaganman.', pkeys: 'uyda|chilonzor|onam', inNarrative: true },
      { id: 's-qol', more: 'Kesik chuqur emas, bint bilan o‘zim o‘rab qo‘ydim.', ask: 'Kaftingizdagi jarohat qanday paydo bo‘ldi?', label: 'Kaftdagi jarohatni «ishda kesdim» deb tushuntiradi', keys: 'qol|kaft|jaroh|kesil', answer: 'Qo‘limni ishda, oyna o‘rnatayotganda kesib oldim.', pkeys: 'oyna|ishda kes', inNarrative: true },
      { id: 's-tamir', more: 'Uch kishi edik, besh kun ishladik, hisob-kitob ham qilingan.', ask: 'Bodomzor ko‘chasidagi Aliyevning uyini bilasizmi?', label: 'Aliyevning uyida ta’mirda ishlaganini tan oladi', keys: 'aliyev|bodomzor|tamir|tanis|uyini bil|ishlaganmis|usta', answer: 'Ha, ikki hafta oldin o‘sha uyda ta’mirda ishlaganman, shkaf yasaganmiz. Bu jinoyat emas-ku.', pkeys: 'shkaf|ishlaganman', key: true },
      { id: 's-iz', more: 'O‘sha xonadonda hamma narsani ushlaganmiz, oshxonada ovqat ham qilganmiz.', ask: 'Pichoqdagi barmoq izlaringizni qanday izohlaysiz?', label: 'Barmoq izlarini «ta’mirda qolgan» deb izohlaydi', keys: 'barmoq|\\bizlar|\\biz\\b|pichoq', answer: 'Barmoq izlarim ta’mirda ishlaganimda qolgan bo‘lsa kerak.', pkeys: 'izlarim|tamirda qol', needAny: ['daktilo'], key: true },
      { id: 's-telefon', more: 'Yo‘qolganini hech qayerga e’lon qilmadim, eski telefon edi.', ask: 'Hovlida topilgan telefon kimniki?', label: 'Telefonini «yo‘qotgan» deb da’vo qiladi', keys: 'telefon|qongiroq|xarita|javlon', answer: 'Telefonimni bir hafta oldin yo‘qotganman, kim ishlatganini bilmayman.', pkeys: 'yoqotgan|telefonim', needAny: ['kompyuter', 'telefon'], key: true },
      { id: 's-sherik', more: 'Javlon bilan qamoqda tanishganman. Hozir qayerdaligini bilmayman, telefonini o‘chirib qo‘ygan.', ask: 'Kim bilan birga edingiz?', label: 'Tan oladi: Javlon «Cobalt»da kutgan, g‘oya Javlonniki', keys: 'sherik|javlon|kim bilan|yolgiz|mashina|cobalt|tan|rost', answer: 'Mayli, rostini aytaman… Javlon aytdi, uyda pul ko‘p deb. U «Cobalt»da ko‘chada kutib turdi. Pichoqni men olib kelmaganman, oshxonadan oldim. Urishni xohlamagandim.', pkeys: 'cobalt|kutib turdi|rostini', needEvidence: 2, key: true },
      { id: 's-pul', more: 'Menga ulush beraman degan edi, lekin hali bir so‘m ham bermadi.', ask: 'Pullar hozir qayerda?', label: 'Pullar Javlonda qolganini aytadi', keys: 'pul|qayerda|sumka|yashir', answer: 'Sumkani Javlonga berdim, pullar unda. Qayerga olib ketganini bilmayman.', pkeys: 'pullar|sumkani', needEvidence: 2, key: true },
    ],
    idle: ['Bu savolga hozir javob bermayman. Aniq nimani nazarda tutayotganingizni ayting.', 'Advokatim bilan maslahatlashmasdan bu haqda gapirmayman.', 'Savolingizni tushunmadim. Nima demoqchisiz — aniqroq so‘rang.', 'Men allaqachon aytdim: hech narsa qilmaganman. Yana nima bilmoqchisiz?', 'Bunga nima deyishni bilmayman. Aniq bir narsani so‘rang, javob beraman.'],
    accuse: ['Men rost gapiryapman! Dalilingiz bo‘lsa — ko‘rsating, bo‘lmasa meni bekorga ayblamang.', 'Ishonmasangiz, tekshiring. Lekin men yolg‘on gapirmayapman.', 'Meni aybdor qilib qo‘ymoqchimisiz? Advokatim ham eshitib turibdi — dalil ko‘rsating.'],
    scene: 'Ehtiyotkor, avval aybini rad etadi. Kunbay ishlaydigan ta’mirlash ustasi, Chilonzorda yashaydi, 2023-yilda sudlangan. Advokat yonida.',
    extras: [
      { keys: 'kasbingiz|qayerda ishlay|daromad|pul topa|nima ish', answer: 'Doimiy ishim yo‘q, kim chaqirsa, o‘sha yerda kunbay ishlayman: plitka, eshik o‘rnatish, mebel yig‘ish.' },
      { keys: 'sudlan|oldin.*(jinoyat|qamal)|qamalgan|169', answer: 'Ha, 2023-yilda sudlanganman, xato qilganman. Jazoni o‘tab chiqdim, endi bunday ishlarga aralashmayman.' },
      { keys: 'kim bilan yasha|uylan|oilangiz|xotin', answer: 'Uylanmaganman, otam vafot etgan, oilada yolg‘iz o‘g‘ilman.' },
      { keys: 'krossovka|oyoq kiyim|nike|poyabzal', answer: 'Krossovkani bozordan olganman, bunaqasini yarim shahar kiyadi. Bu hech narsani isbotlamaydi.' },
      { keys: 'montirovka|yukxona', answer: 'Montirovka — ish asbobim, g‘ildirak almashtirish uchun yukxonada yuradi.' },
      { keys: 'advokat|maslahat', answer: 'Advokatim shu yerda. Savollaringizga u bilan maslahatlashib javob beraman.' },
      { keys: 'nega.*ushla|nima uchun.*(ushla|olib kel)|nima gunoh|aybingiz', answer: 'Nega ushlaganingizni hali ham tushunmayapman. Meni uydan olib kelishdi, hech qanday qarshilik qilmadim.' },
    ],
    card: { nation: 'o‘zbek', citizen: 'O‘zbekiston Respublikasi', edu: 'o‘rta maxsus, duradgor', family: 'uylanmagan', doc: 'ID-karta AD 2761390, 2022-yil 15-avgustda Chilonzor tumani IIB tomonidan berilgan', phone: '+998 97 702-19-43', party: 'partiyasiz', military: 'harbiy xizmatni o‘tagan, zaxirada', script: 'lotin' },
    persona:
      'Siz — gumon qilinuvchi Karimov Sardor Baxtiyorovich, 28 yosh, ta’mirlash ustasi, 2023-yilda o‘g‘rilik uchun sudlangan. Ehtiyotkor, dastlab aybini rad etadi va alibi (onasi bilan uyda) da’vo qiladi. Faqat aniq dalil (barmoq izi, telefon ma’lumoti, DNK, poyabzal, montirovka) ko‘rsatilganda bosqichma-bosqich chekinadi. Kamida ikki xil dalil ko‘rsatilgandan keyingina sherigi Javlonni aytadi. Bosim yoki tahdid qilinsa — gapirishdan bosh tortadi (Konstitutsiyaviy huquqi).',
  },
};

// ------------------------------------------------------------------ so'roqqa tayyorgarlik (JPK 98–100, 111, 117, 230)

export interface PreAction {
  id: string;
  title: string;
  law: string;
  /** Har bir shaxs uchun: 'need' — shart, 'no' — xato, 'opt' — ixtiyoriy */
  rule: Record<PersonId, 'need' | 'no' | 'opt'>;
  why: string;
}

export const PRE_ACTIONS: PreAction[] = [
  { id: 'shaxs', title: 'Shaxsini hujjat bo‘yicha aniqlash', law: 'JPK 98', rule: { guvoh: 'need', jabrlanuvchi: 'need', gumon: 'need' }, why: 'So‘roqdan oldin shaxs hujjat bo‘yicha aniqlanadi.' },
  { id: 'til', title: 'Qaysi tilda ko‘rsatma berishini aniqlash', law: 'JPK 99', rule: { guvoh: 'need', jabrlanuvchi: 'need', gumon: 'need' }, why: 'Til bo‘yicha shubha bo‘lsa, tarjimon chaqiriladi.' },
  { id: 'huquq', title: 'Huquq va majburiyatlarini tushuntirish', law: 'JPK 64, 100', rule: { guvoh: 'need', jabrlanuvchi: 'need', gumon: 'need' }, why: 'Huquqlar tushuntirilmasdan olingan ko‘rsatma dalil bo‘lmaydi (JPK 88).' },
  { id: 'ogoh', title: 'JK 238, 240-moddalari bo‘yicha javobgarlik haqida ogohlantirish', law: 'JPK 117', rule: { guvoh: 'need', jabrlanuvchi: 'need', gumon: 'no' }, why: 'Guvoh va jabrlanuvchi ogohlantiriladi; gumon qilinuvchi ko‘rsatma berishdan bosh tortishga haqli — uni ogohlantirish mumkin emas.' },
  { id: 'gumon', title: 'Nimada gumon qilinayotganini e’lon qilish', law: 'JPK 111', rule: { guvoh: 'no', jabrlanuvchi: 'no', gumon: 'need' }, why: 'Gumon faqat gumon qilinuvchiga e’lon qilinadi.' },
  { id: 'advokat', title: 'Himoyachi (advokat) ishtirokini ta’minlash', law: 'JPK 111', rule: { guvoh: 'opt', jabrlanuvchi: 'opt', gumon: 'need' }, why: 'Gumon qilinuvchi birinchi so‘roqdan oldin himoyachi bilan ta’minlanadi; guvohning advokati ixtiyoriy (JPK 66¹).' },
  { id: 'uchrashuv', title: 'Advokat bilan yolg‘iz uchrashuvga imkon berish', law: 'JPK 225, 230', rule: { guvoh: 'opt', jabrlanuvchi: 'opt', gumon: 'need' }, why: 'Birinchi so‘roqdan oldin himoyachi bilan maxfiy uchrashuv ta’minlanadi.' },
  { id: 'telefon', title: 'Telefonini olib, yaqinlariga xabar bermaslik', law: 'JPK 217, 224', rule: { guvoh: 'no', jabrlanuvchi: 'no', gumon: 'no' }, why: 'Ushlangan shaxsning oilasiga darhol xabar beriladi; guvoh va jabrlanuvchining erkinligi cheklanmaydi.' },
  { id: 'majbur', title: 'Avval tan olish xati yozdirish, keyin so‘roq', law: 'JPK 88, 112', rule: { guvoh: 'no', jabrlanuvchi: 'no', gumon: 'no' }, why: 'Ko‘rsatmani majburlab olish taqiqlangan; tan olish boshqa dalillar bilan tasdiqlanishi shart.' },
];

// ------------------------------------------------------------------ ushlab turish (JPK 221, 224–226, 230)

export const DETAIN_NEWS =
  'Tezkor guruh Karimov Sardor Baxtiyorovichni Chilonzordagi uyida aniqlab, soat 13:40 da Yunusobod tumani IIBga olib keldi. Qarshilik ko‘rsatmadi. O‘ng kaftida yangi kesilgan jarohat; oyog‘ida oq tagli qora «Nike Air Max» krossovka (43-o‘lcham); mashinasi yukxonasida 8 mm yassi montirovka.';

export const GROUNDS = [
  { id: 'g1', title: 'Jinoyat sodir etayotganda yoki sodir etgandan so‘ng darhol ushlangan', ok: false, why: 'U voqeadan 11 soat o‘tib uyida topilgan.' },
  { id: 'g2', title: 'Guvohlar, shu jumladan jabrlanuvchi, uni bevosita jinoyatchi deb ko‘rsatgan', ok: false, why: 'Na guvoh, na jabrlanuvchi bosqinchining yuzini ko‘rmagan.' },
  { id: 'g3', title: 'Uning o‘zida, kiyimida, yonida yoki uyida jinoyatning aniq izlari topilgan', ok: true, why: 'Kaftdagi yangi kesik, izlarga mos krossovka va montirovka — jinoyatning aniq izlari.' },
  { id: 'g4', title: 'Gumon uchun ma’lumot bor va u qochishga uringan yoki doimiy yashash joyi yo‘q', ok: false, why: 'U qochmagan, doimiy manzili bor.' },
];
export const GROUNDS_LAW = 'JPK 221-modda';

export const DETAIN_ACTS = [
  { id: 'tanishtir', title: 'O‘zini tanishtirish, so‘ralsa — guvohnomani ko‘rsatish', ok: true, law: 'JPK 224' },
  { id: 'elon', title: 'Gumon qilinib ushlanayotganini aytish', ok: true, law: 'JPK 224' },
  { id: 'huquq', title: 'Huquqlarini tushuntirish: advokat, yaqin qarindoshga xabar berish, ko‘rsatma bermaslik', ok: true, law: 'JPK 224' },
  { id: 'ogoh', title: 'Aytganlari unga qarshi dalil sifatida ishlatilishi mumkinligini ogohlantirish', ok: true, law: 'JPK 224' },
  { id: 'oila', title: 'Oila a’zosiga darhol xabar berish', ok: true, law: 'JPK 217' },
  { id: 'jk238', title: 'JK 238-moddasi bo‘yicha yolg‘on ko‘rsatma uchun ogohlantirish', ok: false, law: 'JPK 117' },
  { id: 'keyin', title: 'Advokatni birinchi so‘roqdan keyin chaqirish', ok: false, law: 'JPK 111, 230' },
  { id: 'kishan', title: 'Tan olguncha telefon va yaqinlari bilan aloqasini taqiqlash', ok: false, law: 'JPK 88, 217' },
];

export const DETAIN_TERMS: Array<{ id: string; title: string; options: string[]; correct: string; law: string }> = [
  { id: 'prokuror', title: 'Prokurorga yozma xabar berish', options: ['3 soat', '12 soat', '24 soat', '48 soat'], correct: '12 soat', law: 'JPK 225' },
  { id: 'soroq', title: 'Gumon qilinuvchini so‘roq qilish', options: ['3 soat', '12 soat', '24 soat', '72 soat'], correct: '24 soat', law: 'JPK 110, 225' },
  { id: 'muddat', title: 'Ushlab turishning eng uzoq muddati', options: ['24 soat', '48 soat', '72 soat', '10 sutka'], correct: '48 soat', law: 'JPK 226 (sud yana 48 soatga uzaytirishi mumkin)' },
];

// ------------------------------------------------------------------ gumon qilinuvchiga ko'rsatiladigan dalillar (JPK 103)

export interface ShowEvidence {
  id: string;
  title: string;
  /** Qaysi ekspertiza xulosasi kelganda paydo bo'ladi (bo'lmasa — ushlashdagi topilma, doim bor) */
  expertise?: ExpertiseId;
  /** Shu ob'ekt bo'yicha (stage3 PLANS kaliti) */
  object?: string;
  text: string;
  reply: string;
}

export const SHOW_EVIDENCE: ShowEvidence[] = [
  { id: 'daktilo', title: 'Daktiloskopik ekspertiza xulosasi', expertise: 'daktilo', text: 'Pichoq dastasida va eshik tutqichidagi qonli izda barmoq izlari Karimov S.B.niki bilan mos keladi.', reply: 'Izlarim… ta’mirda ishlaganimda qolgandir. Men o‘sha uyda ishlaganman.' },
  { id: 'kompyuter', title: 'Kompyuter-texnik ekspertiza xulosasi', expertise: 'kompyuter', text: 'Hovlida topilgan telefon egasi — Karimov S.B.; 01:52 da xaritada «Bodomzor 14» qidirilgan, 02:24 da «Javlon»ga qo‘ng‘iroq.', reply: 'Telefonimni bir hafta oldin yo‘qotganman… kim ishlatganini bilmayman.' },
  { id: 'biologik', title: 'Biologik (DNK) ekspertiza xulosasi', expertise: 'biologik', text: 'Qo‘lqop ichidagi va hovlidagi qon tomchisidagi DNK profili №1 — erkak; jarohatlangan bosqinchiniki.', reply: '(uzoq jim turadi) …Bu DNK meniki ekanini hali isbotlamadingiz.' },
  { id: 'trasologik', title: 'Trasologik ekspertiza xulosasi', expertise: 'trasologik', text: 'Romda 8 mm yassi asbob izi; hovlidagi iz — «Nike Air Max», 43-o‘lcham.', reply: 'Bunday krossovka hammada bor.' },
  { id: 'topilma', title: 'Ushlashda topilganlar', text: 'O‘ng kaftida yangi kesik; oyog‘ida «Nike Air Max» 43-o‘lcham; yukxonada 8 mm montirovka.', reply: 'Montirovka ish quroli. Kaftimni oyna kesgan, aytdim-ku.' },
];

/** So'roqni yakunlash uchun eng kam savollar soni */
export const MIN_QUESTIONS = 3;

// ------------------------------------------------------------------ bayonnoma blankasidagi rasmiy savollar (guvohni so'roq qilish bayonnomasi namunasi)

export type FormalId = 'advokatJ' | 'til' | 'kompyuter' | 'alifbo' | 'xohish' | 'tazyiq' | 'qoshimcha';
export interface FormalQA {
  id: FormalId;
  q: string;
  a: string;
}

/** So'roq oldidan (ochilish) va oxirida (yakuniy) beriladigan rasmiy savollar va shaxsning javoblari.
 *  Tahdid yoki bosim (JPK 88) bo'lgan bo'lsa, shaxs buni yakuniy savolda aytadi — bayonnomaga shunday yoziladi. */
export function formalQA(pid: PersonId, pressured: boolean): { open: FormalQA[]; close: FormalQA[] } {
  const p = PERSONS[pid];
  const as = pid === 'guvoh' ? 'Guvoh' : pid === 'jabrlanuvchi' ? 'Jabrlanuvchi' : 'Gumon qilinuvchi';
  const alifbo = p.card.script === 'lotin' ? 'Lotin alifbosida yozilishini xohlayman.' : 'Kirill alifbosida yozilishini xohlayman.';
  return {
    open: [
      {
        id: 'advokatJ',
        q: `${as} tariqasida ko‘rsatuv berish jarayonida advokat xizmatidan foydalanasizmi?`,
        a: pid === 'gumon' ? `Ha, advokat ${LAWYER.fio} ishtirokida ko‘rsatuv beraman.` : 'O‘z huquqimni o‘zim himoya qila olaman, advokat xizmatidan foydalanmayman.',
      },
      { id: 'til', q: 'Qaysi tilda ko‘rsatuv berishni xohlaysiz va tarjimon xizmatiga muhtojmisiz?', a: 'O‘zbek tilida beraman, tarjimonga muhtoj emasman.' },
      { id: 'kompyuter', q: 'Ko‘rsatuvlaringiz kompyuter texnika vositasida rasmiylashtirilishiga qarshi emasmisiz? Yoki o‘zingiz yozib berasizmi?', a: 'Kompyuterda rasmiylashtirilishiga qarshi emasman.' },
      { id: 'alifbo', q: 'Ko‘rsatuvlaringiz o‘zbek tilining qaysi alifbosida — lotin yoki kirill alifbosida yozilishini xohlaysiz?', a: alifbo },
    ],
    close: [
      { id: 'xohish', q: 'Yuqoridagi ko‘rsatuvlaringizni o‘z xohishingiz bilan bayon qildingizmi?', a: pressured ? 'Yo‘q, bosim ostida gapirdim.' : 'Ha, o‘z xohishim bilan bayon qildim.' },
      { id: 'tazyiq', q: 'Tergov davomida Sizga biror shaxs tomonidan jismoniy yoki ruhiy tazyiq o‘tkazildimi?', a: pressured ? 'Ha, tergovchi menga baqirib, qo‘rqitdi — ruhiy bosim o‘tkazildi.' : 'Yo‘q, hech qanday tazyiq o‘tkazilmadi.' },
      { id: 'qoshimcha', q: 'Yuqorida bayon qilgan ko‘rsatuvlaringizga qo‘shimcha yoki tuzatishlaringiz bormi?', a: 'Yo‘q, qo‘shimcha va tuzatishlarim yo‘q.' },
    ],
  };
}

/** Rasmiy savollar mavzulari: talaba o'zi so'raydi; so'ralmagani so'roq yakunida −2 ball.
 *  keys — normallashtirilgan savol matnida qidiriladi (savol mazmuni bo'yicha, so'zma-so'z emas). Huquqshunos tekshirishi kerak. */
export const FORMAL_TOPICS: Array<{ id: FormalId; label: string; when: 'open' | 'close'; law: string; keys: RegExp }> = [
  { id: 'advokatJ', label: 'Advokat', when: 'open', law: 'JPK 66¹, 111', keys: /advokat|himoyachi/ },
  { id: 'til', label: 'Til, tarjimon', when: 'open', law: 'JPK 99', keys: /tarjimon|ona til|til(da|ida)\b.*(korsatuv|korsatma|xohla|bera|gapir.*xohla)|(korsatuv|korsatma)\w* .*\btil/ },
  { id: 'kompyuter', label: 'Kompyuterda yozish', when: 'open', law: 'JPK 106', keys: /kompyuter|texnika vosita|(ozingiz|qolda|qolingiz bilan) yoz/ },
  { id: 'alifbo', label: 'Alifbo', when: 'open', law: 'JPK 99', keys: /alifbo|lotin|kirill/ },
  { id: 'xohish', label: 'O‘z xohishi', when: 'close', law: 'JPK 106', keys: /xohish|ixtiyor/ },
  { id: 'tazyiq', label: 'Tazyiq', when: 'close', law: 'JPK 88', keys: /tazyiq|bosim otkaz|jismoniy|ruhiy|majbur\w*mi\b/ },
  { id: 'qoshimcha', label: 'Qo‘shimcha, tuzatish', when: 'close', law: 'JPK 106', keys: /tuzatish|qoshimchangiz|qoshimchalaringiz|(korsatuv|korsatma)\w*ga qoshimcha/ },
];

/** Savol rasmiy savollardan birimi (normallashtirilgan matn) */
export function matchFormal(norm: string): FormalId | null {
  return FORMAL_TOPICS.find((t) => t.keys.test(norm))?.id ?? null;
}

/** Anketa jadvalining 14–15-qatorlari (shaxsning maqomiga qarab) */
export const REL_ROWS: Record<PersonId, Array<{ id: 'rel1' | 'rel2'; label: string }>> = {
  guvoh: [
    { id: 'rel1', label: 'Jabrlanuvchiga aloqasi' },
    { id: 'rel2', label: 'Gumon qilinuvchiga aloqasi' },
  ],
  jabrlanuvchi: [{ id: 'rel1', label: 'Gumon qilinuvchiga aloqasi' }],
  gumon: [{ id: 'rel1', label: 'Jabrlanuvchiga aloqasi' }],
};

/** JPK 66 (guvohning huquq va majburiyatlari) — rasmiy blankadagi matn. Boshqa shaxslar uchun qisqa formula. */
export const RIGHTS_TEXT: Record<PersonId, string[]> = {
  guvoh: [
    'Guvoh: advokatning yuridik yordamidan foydalanish; tergov harakatlarida advokat bilan birga ishtirok etish; so‘roq yuritilayotgan tilni bilmasa yoki yetarlicha bilmasa, o‘z ona tilida ko‘rsatuvlar berish va bu holda tarjimon xizmatidan foydalanish; uning so‘roq qilinishida ishtirok etuvchi tarjimonni rad qilish; ko‘rsatuvlarini o‘z qo‘li bilan yozib berish; o‘ziga qarshi ko‘rsatuv bermaslik; ko‘rsatuvlar berishda yozma belgilar va hujjatlardan foydalanish; so‘roq bayonnomasi bilan tanishish, unga qo‘shimcha va o‘zgartishlar kiritish; o‘z manfaatlarini himoya qilish uchun surishtiruvchining, tergovchining, prokurorning va sudning harakatlari hamda qarorlari ustidan shikoyatlar keltirish huquqiga ega.',
    'Guvoh: surishtiruvchi, tergovchi, prokuror va sudning chaqiruviga binoan hozir bo‘lishi; ish bo‘yicha o‘ziga ma’lum hamma narsa haqida haqqoniy so‘zlab berishi; berilgan savollarga javob qaytarishi; ish bo‘yicha o‘ziga ma’lum bo‘lgan holatlarni so‘roq qiluvchining ruxsatisiz oshkor etmasligi; ishning tergovi va sud majlisi vaqtida tartibga rioya etishi shart.',
  ],
  jabrlanuvchi: ['Jabrlanuvchining protsessual huquq va majburiyatlari menga tushuntirildi, ularning mazmuni tushunarli.'],
  gumon: ['Gumon qilinuvchining protsessual huquqlari, shu jumladan himoyachiga ega bo‘lish va ko‘rsatuv berishdan bosh tortish huquqi menga tushuntirildi.'],
};
