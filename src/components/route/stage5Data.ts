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
  /** Hech narsa mos kelmasa */
  idle: string[];
  /** AI uchun persona */
  persona: string;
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
      { id: 'g-vaqt', ask: 'Bu soat nechada bo‘ldi?', label: 'Vaqti: soat 02:00 lar', keys: 'vaqt|soat|qachon|nechada', answer: 'Soat ikkidan o‘tgan edi, 102 ga 02:17 da qo‘ng‘iroq qildim — telefonimda yozilgan.', pkeys: '02.?1|ikki|02:', inNarrative: true },
      { id: 'g-yonalish', ask: 'U qaysi tomonga qochdi?', label: 'Amir Temur ko‘chasi tomonga qochgan', keys: 'qayer|tomon|yonalish|qoch|ketdi', answer: 'Katta yo‘l tomonga, Amir Temur ko‘chasi tarafga yugurdi.', pkeys: 'amir temur|katta yol', inNarrative: true },
      { id: 'g-sumka', ask: 'Qo‘lida nima bor edi?', label: 'Qo‘lida sumka', keys: 'sumka|qolida|nima olib|narsa', answer: 'Qo‘lida qora sport sumka bor edi, og‘ir ko‘rinardi.', pkeys: 'sumka', inNarrative: true },
      { id: 'g-munosabat', ask: 'Jabrlanuvchi bilan qanday munosabatdasiz?', label: 'Jabrlanuvchiga munosabati: 10 yillik qo‘shni', keys: 'munosabat|qarindosh|tanish|aloqa|adovat|qanday bilasiz|kim boladi', answer: 'Rustam aka bilan 10 yildan beri qo‘shnimiz. Qarindosh emasmiz, oramizda hech qanday adovat yo‘q.', pkeys: '10 yil|adovat|qarindosh emas', key: true },
      { id: 'g-boy', ask: 'Qochgan odamning tashqi ko‘rinishini tasvirlab bering.', label: 'Bo‘yi 180–185 sm, ozg‘in', keys: 'boy|baland|gavda|tashqi|korinish|qiyofa|belgi|qanaqa odam|tasvir', answer: 'Bo‘yi baland, 180–185 santimetr chamasi, ozg‘in, yosh yigitga o‘xshardi — juda tez yugurdi.', pkeys: '18[0-5]|baland|ozgin', key: true },
      { id: 'g-kiyim', ask: 'U qanday kiyimda va poyabzalda edi?', label: 'Qora kapyushon, oq tagli qora krossovka', keys: 'kiyim|kiygan|oyoq|poyabzal|krossovka|kapyushon', answer: 'Qora kapyushonli kurtka, qora shim. Oyog‘ida qora krossovka, tagi oq edi — yugurganda yaltirab ko‘rindi.', pkeys: 'krossovka|oq tag', key: true },
      { id: 'g-yuz', ask: 'Uning yuzini ko‘rdingizmi?', label: 'Yuzini ko‘rmagan', keys: 'yuz|tanid|taniy|kim ekan|kimligini|tanish odam|yuzini', answer: 'Yuzini ko‘rmadim — kapyushon tushirilgan, yuzi mato bilan yopilgan edi. Uni taniy olmayman.', pkeys: 'yuzini (ko.?rmad|yop)|taniy olmay', key: true },
      { id: 'g-yorug', ask: 'O‘sha joy qanchalik yorug‘ edi va siz qancha masofada edingiz?', label: 'Ko‘cha chirog‘i yongan, masofa ~15 m', keys: 'yorug|chiroq|masofa|qorongi|uzoq|qancha metr|aniq kor', answer: 'Darvoza tepasidagi ko‘cha chirog‘i yonib turgan edi. Men undan 15 metrcha narida edim.', pkeys: 'kocha chirog|15 met', key: true },
      { id: 'g-qol', ask: 'Qochayotganda qo‘llari qanday holatda edi?', label: 'O‘ng qo‘lini ko‘kragiga bosib qochgan', keys: 'qol|jaroh|qon|yarador|ushlab', answer: 'Yugurayotganda o‘ng qo‘lini ko‘kragiga bosib olgan edi, xuddi og‘riyotgandek.', pkeys: 'ong qol|kokrag', key: true },
      { id: 'g-mashina', ask: 'O‘sha kecha yoki kechqurun ko‘chada boshqa nimani payqadingiz?', label: 'Kechqurun 23:00 da begona kumush «Cobalt», ichida yigit', keys: 'mashina|avtomobil|transport|kechqurun|oldin|shubhali|begona|boshqa narsa|yana nima|qoshimcha', answer: 'Esimga tushdi: kechqurun soat 11 larda ko‘chamizda begona kumush rang «Cobalt» turgan edi, ichida bir yigit o‘tirardi. Raqamining oxiri «777» edi.', pkeys: 'cobalt|777|kumush', key: true },
    ],
    idle: ['Bu haqda boshqa narsa bilmayman.', 'Aniq ayta olmayman, ko‘rmaganman.'],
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
      { id: 'j-hujum', ask: 'U qanday hujum qildi?', label: 'Pichoq bilan hujum, chap bilakka zarba', keys: 'hujum|pichoq|urdi|jaroh|qanday', answer: 'Oshxona pichog‘i bilan chap bilagimga urdi, qon ketdi.', pkeys: 'pichoq|bilag', inNarrative: true },
      { id: 'j-seyf', ask: 'Seyf bilan nima bo‘ldi?', label: 'Seyfni ochishga majburlagan', keys: 'seyf|ochdi|talab', answer: 'Seyfni ochishimni talab qildi, qo‘rqib ochdim.', pkeys: 'seyf', inNarrative: true },
      { id: 'j-munosabat', ask: 'Hujum qilgan odamni avval ko‘rganmisiz, taniysizmi?', label: 'Bosqinchini avval ko‘rmagan (yuzini tanimaydi)', keys: 'munosabat|tanish|tanid|taniy|ilgari|avval|kim edi|tanimaysiz', answer: 'Yuzi niqobda edi, tanimadim. Ovozi notanish edi.', pkeys: 'tanimad|notanish', key: true },
      { id: 'j-summa', ask: 'Seyfda qancha pul bor edi?', label: 'Zarar: 230 000 000 so‘m', keys: 'summa|qancha|pul|miqdor|zarar|necha', answer: 'Seyfda 230 million so‘m naqd pul bor edi — do‘kon tushumi, 2-dekabrda bankka topshirishga ulgurmagan edim.', pkeys: '230', key: true },
      { id: 'j-ovoz', ask: 'U nima dedi, ovozi qanday edi?', label: 'Yosh yigit ovozi, 25–30 yosh', keys: 'ovoz|gapir|yosh|nima dedi|soz|til|sheva', answer: 'Yosh yigit ovozi edi, 25–30 yoshlarda. «Seyf yotoqxonada emas, shu yerda, bilaman» dedi.', pkeys: 'yosh yigit|25|30 yosh', key: true },
      { id: 'j-bilish', ask: 'U seyf joyini qanday topdi?', label: 'Seyf joyini oldindan bilgan', keys: 'seyf.*(joy|qayer|bil)|qayerdan bil|qanday top|joyini', answer: 'U seyf qayerdaligini aniq bilardi — to‘g‘ri mehmonxonadagi shkafga bordi. Seyfning joyini faqat oila a’zolari va ustalar bilardi.', pkeys: 'bilar|joyini', key: true },
      { id: 'j-tamir', ask: 'So‘nggi paytda uyingizga kimlar kirgan?', label: '2 hafta oldin ta’mirda ishlagan ustalar, ular orasida Sardor', keys: 'usta|tamir|kim bil|begona|ishchi|gumon|dushman|kimdan shubha|kim kirgan|uyga kim', answer: 'Ikki hafta oldin uyda ta’mirlash ishlari bo‘ldi, uch kishilik ustalar brigadasi ishladi. Ular orasida Sardor degan baland bo‘yli yigit bor edi, mehmonxonada shkaf yasagan.', pkeys: 'tamir|sardor|brigada', key: true },
      { id: 'j-qon', ask: 'Kurash paytida bosqinchi o‘zi ham jarohatlandimi?', label: 'Bosqinchi ham qo‘lini kesib olgan', keys: 'qon|kesil|ozi|bosqinchi.*jaroh|qolini', answer: 'Kurash paytida pichoq sirpanib, u o‘zining o‘ng kaftini kesib oldi, polga qon tomdi.', pkeys: 'kaft|ozini|kesib ol', key: true },
      { id: 'j-qolqop', ask: 'Uning qo‘llarida nima bor edi?', label: 'Bir qo‘lida qo‘lqop, ikkinchisi yalang‘och', keys: 'qolqop|barmoq|qollar', answer: 'Chap qo‘lida qo‘lqop bor edi, o‘ng qo‘li yalang‘och edi.', pkeys: 'qolqop', key: true },
    ],
    idle: ['Bilmayman, eslay olmayapman — juda qo‘rqib ketgandim.', 'Bu haqda aniq bir narsa ayta olmayman.'],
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
      { id: 's-alibi', ask: '3-dekabr kechasi qayerda edingiz?', label: 'Alibi: kechasi uyda, Chilonzorda bo‘lganini da’vo qiladi', keys: 'qayerda|alibi|kecha|uyda', answer: 'Kechasi uyda edim, onam bilan. Hech qayerga chiqmaganman.', pkeys: 'uyda|chilonzor|onam', inNarrative: true },
      { id: 's-qol', ask: 'Kaftingizdagi jarohat qanday paydo bo‘ldi?', label: 'Kaftdagi jarohatni «ishda kesdim» deb tushuntiradi', keys: 'qol|kaft|jaroh|kesil', answer: 'Qo‘limni ishda, oyna o‘rnatayotganda kesib oldim.', pkeys: 'oyna|ishda kes', inNarrative: true },
      { id: 's-tamir', ask: 'Bodomzor ko‘chasidagi Aliyevning uyini bilasizmi?', label: 'Aliyevning uyida ta’mirda ishlaganini tan oladi', keys: 'aliyev|bodomzor|tamir|tanis|uyini bil|ishlaganmis|usta', answer: 'Ha, ikki hafta oldin o‘sha uyda ta’mirda ishlaganman, shkaf yasaganmiz. Bu jinoyat emas-ku.', pkeys: 'shkaf|ishlaganman', key: true },
      { id: 's-iz', ask: 'Pichoqdagi barmoq izlaringizni qanday izohlaysiz?', label: 'Barmoq izlarini «ta’mirda qolgan» deb izohlaydi', keys: 'barmoq|\\bizlar|\\biz\\b|pichoq', answer: 'Barmoq izlarim ta’mirda ishlaganimda qolgan bo‘lsa kerak.', pkeys: 'izlarim|tamirda qol', needAny: ['daktilo'], key: true },
      { id: 's-telefon', ask: 'Hovlida topilgan telefon kimniki?', label: 'Telefonini «yo‘qotgan» deb da’vo qiladi', keys: 'telefon|qongiroq|xarita|javlon', answer: 'Telefonimni bir hafta oldin yo‘qotganman, kim ishlatganini bilmayman.', pkeys: 'yoqotgan|telefonim', needAny: ['kompyuter', 'telefon'], key: true },
      { id: 's-sherik', ask: 'Kim bilan birga edingiz?', label: 'Tan oladi: Javlon «Cobalt»da kutgan, g‘oya Javlonniki', keys: 'sherik|javlon|kim bilan|yolgiz|mashina|cobalt|tan|rost', answer: 'Mayli, rostini aytaman… Javlon aytdi, uyda pul ko‘p deb. U «Cobalt»da ko‘chada kutib turdi. Pichoqni men olib kelmaganman, oshxonadan oldim. Urishni xohlamagandim.', pkeys: 'cobalt|kutib turdi|rostini', needEvidence: 2, key: true },
      { id: 's-pul', ask: 'Pullar hozir qayerda?', label: 'Pullar Javlonda qolganini aytadi', keys: 'pul|qayerda|sumka|yashir', answer: 'Sumkani Javlonga berdim, pullar unda. Qayerga olib ketganini bilmayman.', pkeys: 'pullar|sumkani', needEvidence: 2, key: true },
    ],
    idle: ['Bu savolga javob bermayman.', 'Bilmayman. Advokatim bilan maslahatlashib olay.'],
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
