import {
  ComputedMetrics,
  RankTitle,
  SimulationState,
  TrafficLight,
} from '../types/simulation';
import { CASE_02_KNIFE_NOTE, EVIDENCE_CLUES, resolveActiveCaseMeta } from '../data/caseData';

export function getRankTitle(score: number): RankTitle {
  if (score >= 130) return "O'ta muhim ishlar bo'yicha tergovchi";
  if (score >= 105) return 'Katta tergovchi';
  if (score >= 75) return 'Tergovchi';
  return 'Stajyor';
}

export function computeMetrics(state: SimulationState): ComputedMetrics {
  const deltaSum = state.timeline.reduce((acc, ev) => acc + ev.scoreDelta, 0);
  const totalScore = Math.max(0, state.baseScore + deltaSum);
  const rankTitle = getRankTitle(totalScore);

  const redViolationsCount = state.timeline.filter((t) => t.status === 'red').length;
  const yellowWarningsCount = state.timeline.filter((t) => t.status === 'yellow').length;
  const greenActionsCount = state.timeline.filter((t) => t.status === 'green').length;
  const totalActions = Math.max(1, state.timeline.length);

  const proceduralAccuracy = Math.max(
    18,
    Math.min(
      100,
      Math.round(
        state.timeline.length === 0
          ? 85
          : ((greenActionsCount * 100 + yellowWarningsCount * 65 + redViolationsCount * 15) /
              totalActions) -
              redViolationsCount * 5
      )
    )
  );

  const hoursRemaining = state.totalHoursBudget - state.hoursUsed;
  const isOverdue = hoursRemaining < 0;
  const deadlineCompliance = Math.max(
    10,
    Math.min(
      100,
      isOverdue
        ? Math.max(15, 60 + hoursRemaining * 3)
        : Math.round(100 - Math.max(0, state.hoursUsed - 24) * 0.9)
    )
  );

  const criticalClues = EVIDENCE_CLUES.filter((c) => c.isCritical);
  const distractorClues = EVIDENCE_CLUES.filter((c) => !c.isCritical);
  const forensicBonusIds = ['Dalil_Pichoq', 'Dalil_Xat'];

  const pinnedCriticalCount = criticalClues.filter((c) =>
    state.pinnedClueIds.includes(c.id)
  ).length;
  const pinnedForensicBonusCount = forensicBonusIds.filter((id) =>
    state.pinnedClueIds.includes(id)
  ).length;
  const pinnedDistractorCount = distractorClues.filter((c) =>
    state.pinnedClueIds.includes(c.id)
  ).length;

  const effectiveCriticalCount = Math.min(3, pinnedCriticalCount + pinnedForensicBonusCount);
  const requestBonus = Math.min(3, state.sentRequestIds.length) * 10;
  const alibiBonus = state.alibiConfronted ? 10 : 0;
  const evidenceStrength = Math.max(
    15,
    Math.min(
      100,
      Math.round(
        (effectiveCriticalCount / 3) * 65 +
          requestBonus +
          alibiBonus -
          pinnedDistractorCount * 8 +
          (state.decisionForm.auditPassed ? 10 : 0)
      )
    )
  );

  let cleanCourtRate = Math.round(
    proceduralAccuracy * 0.4 +
      deadlineCompliance * 0.2 +
      evidenceStrength * 0.3 +
      state.ethicsIndex * 0.1
  );
  if (state.courtSession.verdict === 'returned') {
    cleanCourtRate = Math.min(cleanCourtRate, 54);
  } else if (state.courtSession.verdict === 'approved') {
    cleanCourtRate = Math.max(cleanCourtRate, 84);
  }
  cleanCourtRate = Math.max(15, Math.min(100, cleanCourtRate));

  return {
    totalScore,
    rankTitle,
    proceduralAccuracy,
    deadlineCompliance,
    evidenceStrength,
    cleanCourtRate,
    hoursRemaining,
    isOverdue,
    redViolationsCount,
    yellowWarningsCount,
  };
}

export function formatSimTime(hoursUsed: number): string {
  const baseMinutes = 14 * 60 + 42 + hoursUsed * 60;
  const dayOffset = Math.floor(baseMinutes / (24 * 60));
  const remMinutes = baseMinutes % (24 * 60);
  const hh = String(Math.floor(remMinutes / 60)).padStart(2, '0');
  const mm = String(remMinutes % 60).padStart(2, '0');
  const day = 19 + dayOffset;
  return `${day}.11.2026 ${hh}:${mm}`;
}

export interface FallbackInterrogationResult {
  trafficLight: TrafficLight;
  scoreDelta: number;
  coachTitle: string;
  coachExplanation: string;
  jpkReference: string;
  suspectReply: string;
  alibiContradicted: boolean;
}

interface CaseFallbackProfile {
  /** Keywords that show the investigator is confronting the suspect with concrete evidence. */
  evidence: string[];
  /** Subset of evidence that breaks the suspect's alibi. */
  alibi: string[];
  alibiCoach: string;
  alibiJpk: string;
  alibiReply: string;
  evidenceReply: string;
  openReply: string;
}

const COMMON_OPEN_KEYWORDS = [
  'qayerda',
  'qanday',
  'izohla',
  'nima',
  'kim',
  'qachon',
  'tushuntir',
  'sabab',
  'soat',
];

function getFallbackProfile(caseId?: string, suspectName?: string): CaseFallbackProfile {
  const id = caseId || 'case-168';

  if (id === 'CASE-02-KNIFE-NOTE') {
    return {
      evidence: ['21:22', '21:14', '21:38', '4821', 'smart-lock', 'smart lock', 'restoran', 'pichoq', 'xat', 'kamera', 'chek', 'gps', 'bts', 'ekspertiza', '2026/11-418', '2026/11-419'],
      alibi: ['21:22', '21:14', '21:38', '4821', 'smart-lock', 'smart lock', '2026/11-418', '2026/11-419'],
      alibiCoach:
        'A’lo darajadagi yuzlashtirish! Soat 21:22 dagi restoran kassa kamerasi, 21:14–21:38 oralig‘idagi Smart-Lock #4821 jurnali va ekspertiza xulosalari gumonlanuvchining alibisini barbod qildi.',
      alibiJpk: 'O‘zR JPK 105, 112-moddalar',
      alibiReply:
        'To‘xtab turing... Smart-Lock #4821 kodi faqat menda bor edi, lekin soat 21:22 dagi restoran to‘lovini tanishimga qildirgan edim... Ha, 21:14 da 47-xonadonga kirganman, lekin himoyachim ishtirokisiz boshqa tafsilot bermayman.',
      evidenceReply:
        'Pichoq oshxonadagi oddiy pichoq, unda mening izlarim bo‘lishi tabiiy — men u xonadonda avval ham bo‘lganman. Xatni esa marhumning o‘zi yozgan bo‘lsa kerak.',
      openReply:
        'Men o‘sha kuni soat 21:00 dan 22:00 gacha shahar markazidagi restoranda kechki ovqatda edim. 47-xonadonga bormaganman.',
    };
  }

  if (id === 'case-104') {
    return {
      evidence: ['kamera', 'video', 'guvoh', 'ekspertiza', 'jarohat', 'sud-tibbiy', '23:00', '23:20', 'kafe', 'pichoq', 'tig‘'],
      alibi: ['kamera', 'video', 'sud-tibbiy', 'jarohat mexanizmi'],
      alibiCoach:
        'To‘g‘ri yuzlashtirish! Kafe tashqi kamerasi yozuvi va sud-tibbiy ekspertiza xulosasi «o‘zini himoya qildim» degan versiyani rad etadi.',
      alibiJpk: 'O‘zR JPK 105, 112-moddalar',
      alibiReply:
        'Kamerada hammasi ko‘rinib turgan bo‘lsa... Ha, birinchi bo‘lib men urganman, lekin u meni haqorat qilgan edi. Qolganini himoyachim ishtirokida aytaman.',
      evidenceReply:
        'Guvohlar o‘sha paytda ichgan edi, ular aniq ko‘rmagan. Jarohat qanday paydo bo‘lganini eslolmayman, hammasi juda tez bo‘ldi.',
      openReply:
        'Kafedan chiqayotganimda u o‘zi menga tegishdi. Men faqat o‘zimni himoya qildim, qasddan hech narsa qilmaganman.',
    };
  }

  if (id === 'case-210') {
    return {
      evidence: ['kupyura', 'kimyoviy', 'kukun', 'audio', 'yozuv', 'konvert', 'tezkor tadbir', 'bayonnoma', '12 000', 'dollar', 'ruxsatnoma'],
      alibi: ['kimyoviy', 'kukun', 'audio', 'yozuv'],
      alibiCoach:
        'To‘g‘ri taktika! Qo‘ldagi maxsus kimyoviy belgilar va audioyozuv «konvertda nima borligini bilmaganman» degan versiyani rad etadi.',
      alibiJpk: 'O‘zR JPK 105, 112-moddalar',
      alibiReply:
        'Audioyozuvda gaplashganimiz bor... ha, pul haqida gap bo‘lgan, lekin men buni sovg‘a deb tushungan edim. Himoyachimsiz boshqa izoh bermayman.',
      evidenceReply:
        'Konvertni u stolimga o‘zi qo‘yib ketdi, ichida nima borligini bilmasdim. Ruxsatnoma esa hujjatlar to‘liq bo‘lmagani uchun to‘xtatilgan edi.',
      openReply:
        'Tadbirkor bilan faqat xizmat masalasida maslahatlashganman. Hech qanday mukofot talab qilmaganman.',
    };
  }

  if (id !== 'case-168') {
    const who = suspectName && suspectName.trim() ? suspectName.trim() : 'Gumonlanuvchi';
    return {
      evidence: ['hujjat', 'log', 'to‘lov', 'ekspertiza', 'kamera', 'guvoh', 'bayonnoma', 'yozuv', 'chek', 'hisob'],
      alibi: ['ekspertiza', 'log', 'kamera'],
      alibiCoach:
        'To‘g‘ri yuzlashtirish! Hujjatli va raqamli dalillar gumonlanuvchining versiyasidagi ziddiyatni ochib berdi.',
      alibiJpk: 'O‘zR JPK 105, 112-moddalar',
      alibiReply: `${who}: Bu yozuvlar... ha, ba’zi narsalarni boshqacha aytgan edim. Qolganini himoyachim ishtirokida izohlayman.`,
      evidenceReply: `${who}: Bu hujjatlar noto‘g‘ri talqin qilinmoqda, men qonunbuzarlik qilmaganman.`,
      openReply: `${who}: Men o‘zimga qo‘yilayotgan gumonni rad etaman, hammasini himoyachim ishtirokida tushuntiraman.`,
    };
  }

  return {
    evidence: ['imei', '185.139', 'ip', 'yunusobod', 'billing', 'tayanch', 'stansiya', 'atm', '412', 'bankomat', '9104', 'kamera', '14:15', '14:19', 'sergeli', 'phishing', 'orion_verify_bot', 'telegram', 'faradey', 'xesh', 'sha-256', 'havola', 'ekspertiza'],
    alibi: ['185.139', 'orion_verify_bot', '412', 'imei', '354892104491820', 'yunusobod', 'billing', 'tayanch'],
    alibiCoach:
      'Ajoyib taktika! Siz gumonlanuvchining yolg‘on alibisini aniq raqamli dalillar — IP 185.139.137.44, @orion_verify_bot loglari, IMEI billingi va ATM #412 yozuvi bilan fosh etdingiz.',
    alibiJpk: 'O‘zR JPK 105, 112-moddalar',
    alibiReply:
      'To‘xtab turing... ha, rostini aytaman: soat 14:15 da Yunusobodda edim, Sergeliga keyinroq borganman. Phishing sahifasi va @orion_verify_bot ham mening tizimimdan boshqarilgan.',
    evidenceReply:
      'Ha, 8600****9104 karta mening nomimda, lekin telefonim ba’zan tanishlarim qo‘lida ham qolardi. Yunusobod bankomati oldidan o‘tgan bo‘lishim mumkin, aniq eslolmayapman.',
    openReply:
      'Men o‘sha kuni kunduzi shaxsiy ishlarim bilan yurgan edim. Jabrlanuvchini umuman tanimayman va uning kartasidan pul yechib olishga aloqam yo‘q.',
  };
}

export function evaluateInterrogationFallback(
  question: string,
  twistActive: boolean,
  caseId?: string,
  suspectName?: string
): FallbackInterrogationResult {
  const q = question.toLowerCase();
  const profile = getFallbackProfile(caseId, suspectName);

  const coerciveKeywords = [
    'tan ol',
    'qamalasan',
    "bo'yningga ol",
    'bo‘yningga ol',
    'aldama',
    "yolg'onchi",
    'yolg‘onchi',
    'advokatsiz',
    'majbur',
    'jinoyatchi',
    'uraman',
    "o'zing qilgansan",
    'o‘zing qilgansan',
    "iqror bo'l",
    'iqror bo‘l',
  ];

  const isCoercive = coerciveKeywords.some((kw) => q.includes(kw));
  const citesEvidence = profile.evidence.some((kw) => q.includes(kw));
  const breaksAlibi = profile.alibi.some((kw) => q.includes(kw));
  const isOpenQuestion = COMMON_OPEN_KEYWORDS.some((kw) => q.includes(kw)) && q.trim().length > 22;

  if (isCoercive) {
    return {
      trafficLight: 'red',
      scoreDelta: -10,
      coachTitle: 'Qizil (JPK xavfi!)',
      coachExplanation:
        'Savolda bosim o‘tkazish yoki yo‘naltiruvchi ohang mavjud. Tergovchi aybsizlik prezumpsiyasiga amal qilishi va faktlarga tayangan xolis savol berishi shart.',
      jpkReference: 'O‘zR JPK 17, 23, 102-moddalar',
      suspectReply:
        'Menga bosim o‘tkazmang! Himoyachim ishtirokida gapiraman, men hali aybdor deb topilmaganman va bunday ayblovni rad etaman.',
      alibiContradicted: false,
    };
  }

  if (citesEvidence && (breaksAlibi || twistActive)) {
    return {
      trafficLight: 'green',
      scoreDelta: 10,
      coachTitle: 'Yashil (Alibi dalil bilan fosh etildi!)',
      coachExplanation: profile.alibiCoach,
      jpkReference: profile.alibiJpk,
      suspectReply: profile.alibiReply,
      alibiContradicted: true,
    };
  }

  if (citesEvidence) {
    return {
      trafficLight: 'green',
      scoreDelta: 10,
      coachTitle: 'Yashil (To‘g‘ri taktika)',
      coachExplanation:
        'Dalillarga asoslangan aniq va qonuniy savol berildi. Bunday taktika gumonlanuvchini faktlar oldida izoh berishga undaydi.',
      jpkReference: 'O‘zR JPK 105-modda',
      suspectReply: profile.evidenceReply,
      alibiContradicted: false,
    };
  }

  if (isOpenQuestion) {
    return {
      trafficLight: 'green',
      scoreDelta: 10,
      coachTitle: 'Yashil (To‘g‘ri taktika)',
      coachExplanation:
        'Ochiq va xolis tergov savoli. Gumonlanuvchining o‘z versiyasini batafsil bayon qilishi keyinchalik qarama-qarshiliklarni fosh etishga yordam beradi.',
      jpkReference: 'O‘zR JPK 101-modda',
      suspectReply: profile.openReply,
      alibiContradicted: false,
    };
  }

  return {
    trafficLight: 'yellow',
    scoreDelta: 3,
    coachTitle: 'Sariq (Aniqlashtirish kerak)',
    coachExplanation:
      'Savol juda qisqa yoki umumiy berildi. Vaqt, joy va dalillarga bog‘lab aniqroq savol tuzing.',
    jpkReference: 'O‘zR JPK 101, 102-moddalar',
    suspectReply:
      'Savolingizni uncha tushunmadim, aniqroq so‘rasangiz javob beraman. Men hech qanday noqonuniy ish qilmaganman.',
    alibiContradicted: false,
  };
}

export function buildFallbackCourtChallenge(state: SimulationState): {
  advocateArgument: string;
  targetPoint: string;
  jpkRef: string;
} {
  const hasKnifeNote3DEvidence =
    state.activeCaseId === 'CASE-02-KNIFE-NOTE' ||
    state.pinnedClueIds.includes('Dalil_Pichoq') ||
    state.pinnedClueIds.includes('Dalil_Xat');

  const redEvents = state.timeline.filter((t) => t.status === 'red');
  if (redEvents.length > 0) {
    const worst = redEvents[0];
    return {
      advocateArgument: `Hurmatli sud raisi! Tergov organi «${worst.stepLabel}» bosqichida jiddiy qonunbuzarlikka yo'l qo'ygan: ${worst.title}. ${worst.jpkRef} talablari buzilgani sababli ushbu dalil nomaqbul deb topilishi va jinoyat ishi qayta tergovga qaytarilishini so'rayman!`,
      targetPoint: worst.title,
      jpkRef: worst.jpkRef,
    };
  }

  if (hasKnifeNote3DEvidence) {
    return CASE_02_KNIFE_NOTE.virtualCourt.advocateChallenge;
  }

  const meta = resolveActiveCaseMeta(state.activeCaseId, state.customCases);
  if (!meta.isDefaultCase) {
    return state.alibiConfronted
      ? {
          advocateArgument: `Hurmatli sud raisi! Himoyam ostidagi ${meta.suspectName} ning ishtiroki to‘plangan dalillar bilan to‘liq isbotlanmagan. Dalillarning olinish tartibi va kvalifikatsiyaning to‘g‘riligini tergovchi asoslab berishini talab qilaman.`,
          targetPoint: 'Dalillar zanjiri va kvalifikatsiya asoslanganligi',
          jpkRef: 'JPK 95-modda',
        }
      : {
          advocateArgument: `Hurmatli sud! Himoyam ostidagi ${meta.suspectName} o‘z versiyasini bildirgan, biroq tergovchi so‘roq davomida uni hujjatli va raqamli dalillar bilan yuzlashtirmagan. Shu bois ayblov yetarlicha isbotlanmagan deb hisoblayman.`,
          targetPoint: 'Gumonlanuvchining versiyasi dalillar bilan rad etilmagan',
          jpkRef: 'JPK 95, 112-moddalar',
        };
  }

  if (!state.alibiConfronted) {
    return {
      advocateArgument:
        "Hurmatli sud! Himoyam ostidagi D.Tursunov voqea vaqtida Sergeli tumanida bo'lganini bildirgan, biroq tergovchi so'roq davomida bu alibini tayanch stansiya billingi va IMEI yozuvlari bilan to'liq yuzlashtirmagan. Shu bois ayblov yetarlicha isbotlanmagan deb hisoblayman.",
      targetPoint: "Gumonlanuvchining Sergeli alibisi to'liq rad etilmagan",
      jpkRef: 'JPK 95, 112-moddalar',
    };
  }

  return {
    advocateArgument:
      "Hurmatli sud raisi! Tergov materiallarida keltirilgan IP manzil va bank tranzaksiyalari D.Tursunovning shaxsan o'zi tomonidan amalga oshirilgani shubha ostida — qurilmadan uchinchi shaxs foydalangan bo'lishi mumkin. Tergovchidan raqamli dalillar zanjiri va kvalifikatsiyaning qonuniyligini isbotlab berishini talab qilaman.",
    targetPoint: "Raqamli dalillar zanjiri va shaxsiy ishtirok isboti",
    jpkRef: 'JPK 81, 95-moddalar',
  };
}

export function evaluateFallbackVerdict(
  state: SimulationState,
  defenseStatement: string
): {
  verdict: 'approved' | 'returned';
  verdictTitle: string;
  judgeReasoning: string;
  improvementAdvice: string;
} {
  const hasKnifeNote3DEvidence =
    state.activeCaseId === 'CASE-02-KNIFE-NOTE' ||
    state.pinnedClueIds.includes('Dalil_Pichoq') ||
    state.pinnedClueIds.includes('Dalil_Xat');
  const forensicBonusIds = ['Dalil_Pichoq', 'Dalil_Xat'];
  const redCount = state.timeline.filter((t) => t.status === 'red').length;
  const ethicsFailed = state.ethicsState.answered && state.ethicsState.lawful === false;
  const criticalCluesPinned =
    EVIDENCE_CLUES.filter((c) => c.isCritical && state.pinnedClueIds.includes(c.id)).length +
    forensicBonusIds.filter((id) => state.pinnedClueIds.includes(id)).length;
  const hasGoodDefense = defenseStatement.trim().length >= 35;

  if (ethicsFailed || redCount >= 2 || criticalCluesPinned < 2 || !hasGoodDefense) {
    if (hasKnifeNote3DEvidence) {
      return CASE_02_KNIFE_NOTE.virtualCourt.verdicts.returned;
    }
    return {
      verdict: 'returned',
      verdictTitle: 'Ayblov tasdiqlanmadi — ish qayta tergovga qaytarildi',
      judgeReasoning:
        "Sud majlisida himoyachining e'tirozi qisman asosli deb topildi. Tergov jarayonida yo'l qo'yilgan protsessual xatolar, himoya huquqiga doir kamchiliklar yoki dalillar bazasining yetarli mustahkamlanmaganligi sababli ayblov xulosasini tasdiqlash imkonsiz.",
      improvementAdvice:
        "Kelgusi ishlarda har bir raqamli dalilni ekspertiza va rasmiy so'rov bilan mustahkamlang, himoya huquqiga (JPK 48-modda) qat'iy rioya qiling va so'roqda bosim o'tkazishdan saqlaning.",
    };
  }

  if (hasKnifeNote3DEvidence) {
    return CASE_02_KNIFE_NOTE.virtualCourt.verdicts.approved;
  }

  const meta = resolveActiveCaseMeta(state.activeCaseId, state.customCases);
  if (!meta.isDefaultCase) {
    return {
      verdict: 'approved',
      verdictTitle: 'Ayblov tasdiqlandi — Sud hukmi e’lon qilindi',
      judgeReasoning: `Tergov organi tomonidan to‘plangan dalillar o‘zaro uyg‘un va JPK talablariga muvofiq rasmiylashtirilgan. Tergovchining suddagi raddiyasi asosli deb topilib, ${meta.expectedJkLabel} bo‘yicha ayblov tasdiqlandi.`,
      improvementAdvice:
        'Yuksak protsessual intizom! Keyingi kazuslarda idoralararo so‘rovlar muddatini yanada optimallashtirish tavsiya etiladi.',
    };
  }

  return {
    verdict: 'approved',
    verdictTitle: 'Ayblov tasdiqlandi — Sud hukmi e’lon qilindi',
    judgeReasoning:
      "Tergov organi tomonidan to'plangan raqamli dalillar (bank ko'chirmasi, phishing yozishmasi, IMEI va Yunusobod tayanch stansiyasi billingi hamda ATM #412 tasviri) o'zaro uyg'un va JPK talablariga muvofiq rasmiylashtirilgan. Tergovchining suddagi raddiyasi asosli deb topilib, JK 168-modda 3-qismi bo'yicha ayblov tasdiqlandi.",
    improvementAdvice:
      "Yuksak protsessual intizom! Keyingi murakkab kazuslarda idoralararo so'rovlar muddatini yanada optimallashtirish tavsiya etiladi.",
  };
}
