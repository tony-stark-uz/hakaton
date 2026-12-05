/**
 * Shared AI logic for E-Poligon.
 *
 * Used by both the local Express server (server.ts) and the Netlify Function
 * (netlify/functions/api.mts), so the live site and the local demo behave the
 * same. When no API key is configured, every handler answers 503 with
 * `useFallback: true` and the browser switches to the offline scoring engine
 * in src/utils/scoring.ts.
 */
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import Anthropic from '@anthropic-ai/sdk';

export type Engine = 'gemini' | 'claude';

export interface AiResult {
  status: number;
  body: Record<string, unknown>;
}

const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.6-flash';
/** Google modeli band (503) yoki javob bermasa — navbatdagisi sinab ko'riladi (2026-12-04 da tekshirilgan: 3.6-flash ~3 s, 3.1-flash-lite ~2 s) */
const GEMINI_FALLBACKS = (process.env.GEMINI_FALLBACKS || 'gemini-3.1-flash-lite,gemini-3.5-flash-lite').split(',').map((x) => x.trim()).filter(Boolean);
// Haiku answers well within Netlify's ~10 s function limit; override with CLAUDE_MODEL if needed.
const CLAUDE_MODEL = process.env.CLAUDE_MODEL || 'claude-haiku-5-5';
/** Netlify's synchronous functions stop at ~10 s, so the model call must finish sooner there; locally we can wait longer. */
const GEMINI_THINKING = process.env.GEMINI_THINKING || 'none';
function thinkingFor(level: string): { thinkingConfig?: { thinkingLevel: ThinkingLevel } } {
  const v = level.toUpperCase();
  if (v === 'NONE' || !(v in ThinkingLevel)) return {};
  return { thinkingConfig: { thinkingLevel: ThinkingLevel[v as keyof typeof ThinkingLevel] } };
}
const ON_NETLIFY = Boolean(process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.LAMBDA_TASK_ROOT);
const MODEL_TIMEOUT_MS = Number(process.env.AI_TIMEOUT_MS || (ON_NETLIFY ? 8500 : 20000));

/** Oxirgi AI xatosi — /api/ai/test orqali ko'rinadi (kalitsiz) */
let lastAiError: { at: string; engine: string; label: string; message: string } | null = null;
const errText = (e: unknown) => String((e as { message?: string })?.message ?? e).replace(/key=[^&\s"]+/gi, 'key=***').slice(0, 400);

function geminiKey(): string | null {
  const key = process.env.GEMINI_API_KEY || process.env.API_KEY || '';
  return key && key !== 'MY_GEMINI_API_KEY' ? key : null;
}

function claudeKey(): string | null {
  const key = process.env.ANTHROPIC_API_KEY || '';
  return key && key !== 'MY_ANTHROPIC_API_KEY' ? key : null;
}

export function enginesStatus() {
  return { gemini: Boolean(geminiKey()), claude: Boolean(claudeKey()) };
}

/** Use the requested engine if it has a key, otherwise the other one, otherwise none. */
function pickEngine(requested: unknown): Engine | null {
  const want: Engine = requested === 'claude' ? 'claude' : 'gemini';
  const status = enginesStatus();
  if (status[want]) return want;
  const other: Engine = want === 'gemini' ? 'claude' : 'gemini';
  return status[other] ? other : null;
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`AI timeout after ${ms} ms`)), ms);
    p.then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      (e) => {
        clearTimeout(t);
        reject(e);
      }
    );
  });
}

function extractJson(text: string): Record<string, unknown> {
  const fenced = text.match(/```json\s*([\s\S]*?)\s*```/);
  const raw = fenced ? fenced[1] : (text.match(/(\{[\s\S]*\})/) || [text])[0];
  return JSON.parse(raw);
}

type FieldType = 'string' | 'integer' | 'boolean';

async function callJson(
  engine: Engine,
  system: string,
  user: string,
  fields: Record<string, FieldType>,
  maxTokens: number,
  over: { model?: string; think?: string } = {}
): Promise<Record<string, unknown>> {
  if (engine === 'claude') {
    const client = new Anthropic({ apiKey: claudeKey() as string });
    const resp = await withTimeout(
      client.messages.create({
        model: CLAUDE_MODEL,
        max_tokens: maxTokens,
        system,
        messages: [
          {
            role: 'user',
            content: `${user}\n\nFaqat JSON obyektini qaytaring. Kalitlar: ${Object.keys(fields).join(', ')}.`,
          },
        ],
      }),
      MODEL_TIMEOUT_MS
    );
    const text = resp.content.find((c) => c.type === 'text');
    return extractJson(text && 'text' in text ? text.text : '{}');
  }

  const ai = new GoogleGenAI({ apiKey: geminiKey() as string });
  const typeMap = { string: Type.STRING, integer: Type.INTEGER, boolean: Type.BOOLEAN };
  const properties: Record<string, { type: Type }> = {};
  for (const [k, t] of Object.entries(fields)) properties[k] = { type: typeMap[t] };
  const models = over.model ? [over.model] : [GEMINI_MODEL, ...GEMINI_FALLBACKS.filter((m) => m !== GEMINI_MODEL)];
  const deadline = Date.now() + MODEL_TIMEOUT_MS;
  let lastErr: unknown = null;
  for (const model of models) {
    const left = deadline - Date.now();
    if (left < 1500) break;
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model,
          contents: user,
          config: {
            systemInstruction: system,
            maxOutputTokens: maxTokens,
            // GEMINI_THINKING: none | LOW | MEDIUM | HIGH (modelga qarab); jonli so'roq uchun tezlik muhim
            ...thinkingFor(over.think ?? GEMINI_THINKING),
            responseMimeType: 'application/json',
            responseSchema: { type: Type.OBJECT, properties, required: Object.keys(fields) },
          },
        }),
        // birinchi model vaqtning ko'p qismini olmasin: zaxira uchun joy qoladi
        models.length > 1 && model === models[0] ? Math.min(left, Math.round(MODEL_TIMEOUT_MS * 0.6)) : left
      );
      return JSON.parse((response.text ?? '{}').trim());
    } catch (e) {
      lastErr = e;
      const msg = errText(e);
      // Kalit yoki so'rov xatosi — boshqa model yordam bermaydi
      if (/API key|PERMISSION_DENIED|INVALID_ARGUMENT/.test(msg) && !/not supported|not found/i.test(msg)) break;
    }
  }
  throw lastErr ?? new Error('AI javob bermadi');
}

async function run(
  requestedEngine: unknown,
  system: string,
  user: string,
  fields: Record<string, FieldType>,
  maxTokens: number,
  label: string
): Promise<AiResult> {
  const engine = pickEngine(requestedEngine);
  if (!engine) {
    return {
      status: 503,
      body: { error: 'AI API kaliti sozlanmagan — lokal baholash ishlatiladi.', useFallback: true },
    };
  }
  try {
    const parsed = await callJson(engine, system, user, fields, maxTokens);
    return { status: 200, body: { ...parsed, source: engine } };
  } catch (err) {
    console.error(`${label} (${engine}) error:`, err);
    lastAiError = { at: new Date().toISOString(), engine, label, message: errText(err) };
    return {
      status: 502,
      body: { error: 'AI xizmati bilan bog‘lanishda xatolik — lokal baholash ishlatiladi.', useFallback: true },
    };
  }
}

const LANG_RULE =
  'Barcha matnlar 100% adabiy o‘zbek tilida (lotin yozuvida) bo‘lsin. Har bir matn maydoni 1–2 qisqa gapdan oshmasin.';

// ---------------------------------------------------------------- interrogate

export async function interrogate(body: any): Promise<AiResult> {
  const {
    question,
    history = [],
    twistActive = false,
    pinnedClues = [],
    engine = 'gemini',
    caseId = 'case-168',
    suspectName = '',
    caseSummary = '',
  } = body || {};

  if (!question || typeof question !== 'string' || !question.trim()) {
    return { status: 400, body: { error: 'Savol matni kiritilmagan.' } };
  }

  const safeCaseId = typeof caseId === 'string' ? caseId.slice(0, 64) : 'case-168';
  const safeSuspect = typeof suspectName === 'string' ? suspectName.trim().slice(0, 120) : '';
  const safeSummary = typeof caseSummary === 'string' ? caseSummary.trim().slice(0, 600) : '';
  const historyText = (Array.isArray(history) ? history : [])
    .slice(-6)
    .map((m: any) => `${m.role === 'investigator' ? 'Tergovchi' : 'Gumonlanuvchi'}: ${String(m.text || '').slice(0, 500)}`)
    .join('\n');

  let suspectContext: string;
  if (safeCaseId === 'CASE-02-KNIFE-NOTE') {
    suspectContext = `1) Siz gumonlanuvchi ${safeSuspect || 'B. Raximov'} rolini o‘ynaysiz (JK 97-modda 1-qismi, «Soxta xayrlashuv xati» ishi, 47-xonadon). U soat 21:00–22:00 da shahar markazidagi restoranda bo‘lganini aytib o‘zini oqlaydi. Agar tergovchi soat 21:22 dagi restoran kassa kamerasi/cheki, 21:14–21:38 oralig‘idagi Smart-Lock PIN #4821 jurnali yoki pichoq va xat bo‘yicha ekspertiza xulosalarini keltirsa, u dovdirab qoladi (alibiContradicted: true).`;
  } else if (safeCaseId === 'case-168') {
    suspectContext = `1) Siz gumonlanuvchi ${safeSuspect || 'Dilshod Tursunov'} rolini o‘ynaysiz (bank kartasidan 42 500 000 so‘mni firibgarlik yo‘li bilan o‘zlashtirishda gumon qilinmoqda). U o‘zini oqlashga urinadi.
${twistActive ? 'MUHIM: U soat 14:15 da Sergeli tumanidagi ustaxonada bo‘lganini aytib alibi da’vo qiladi. Agar tergovchi Yunusobod tayanch stansiyasi billingi, IMEI 354892104491820, IP 185.139.137.44 yoki 8600****9104 tranzit kartasini aniq dalil sifatida keltirsa, u qisman tan ola boshlaydi (alibiContradicted: true).' : 'U dastlab hech qanday phishing havola yubormaganini va kartani tanishiga berganini aytadi.'}`;
  } else {
    suspectContext = `1) Siz gumonlanuvchi ${safeSuspect || 'ish bo‘yicha gumonlanuvchi'} rolini o‘ynaysiz. Jinoyat ishi (${safeCaseId}): ${safeSummary || 'ish materiallarida ko‘rsatilgan holat'}. U dastlab aybini rad etadi; tergovchi aniq hujjatli yoki raqamli dalil keltirsa dovdirab qoladi (alibiContradicted: true). Faqat shu ish faktlariga tayaning, boshqa ishlardan ma’lumot to‘qimang.`;
  }

  const system = `Siz O‘zbekiston Respublikasi Huquqni muhofaza qilish akademiyasining o‘quv tergov simulyatorida ikki vazifani bajarasiz. Bu o‘quv mashg‘uloti, real ish emas.
${suspectContext}
2) Jinoyat-protsessual kodeksi bo‘yicha «Svetofor» murabbiyi sifatida tergovchining savolini baholaysiz:
- "green" (+10): ochiq, xolis, qonuniy, fakt va dalillarga asoslangan savol.
- "yellow" (+3): umumiy, takroriy yoki yetarlicha aniqlashtirilmagan savol.
- "red" (-10): yo‘naltiruvchi, bosim o‘tkazuvchi, tahdidli, haqoratli yoki himoya huquqini buzuvchi savol.
Modda raqamini faqat aniq bilsangiz keltiring; ishonchingiz komil bo‘lmasa umumiy «JPK talablari» deb yozing.
JSON kalitlari: trafficLight (green/yellow/red), scoreDelta (10, 3 yoki -10), coachTitle, coachExplanation, jpkReference, suspectReply, alibiContradicted (boolean). ${LANG_RULE}`;

  const user = `Faol kazus: ${safeCaseId}. Dalillar doskasidagi dalillar soni: ${Array.isArray(pinnedClues) ? pinnedClues.length : 0}.
Oldingi suhbat:
${historyText || 'Suhbat endi boshlandi.'}

Tergovchining yangi savoli: "${question.slice(0, 1000)}"`;

  return run(
    engine,
    system,
    user,
    {
      trafficLight: 'string',
      scoreDelta: 'integer',
      coachTitle: 'string',
      coachExplanation: 'string',
      jpkReference: 'string',
      suspectReply: 'string',
      alibiContradicted: 'boolean',
    },
    1500,
    'Interrogation'
  );
}

// ------------------------------------------------------------- court: advocate

export async function courtChallenge(body: any): Promise<AiResult> {
  const { violations = [], summary = '', engine = 'gemini' } = body || {};
  const system = `Siz o‘quv virtual sud majlisida himoyachi (AI-advokat) rolini o‘ynaysiz. ${LANG_RULE}`;
  const user = `Tergov jarayonidagi holat: ${String(summary).slice(0, 1200)}
Aniqlangan zaif nuqtalar yoki xatolar: ${JSON.stringify(violations).slice(0, 2000)}

Tergovchining eng zaif protsessual nuqtasiga qaratilgan keskin va asosli bitta e’tiroz nutqini tayyorlang (3–4 gap).
JSON kalitlari: advocateArgument, targetPoint, jpkRef.`;
  return run(engine, system, user, { advocateArgument: 'string', targetPoint: 'string', jpkRef: 'string' }, 1200, 'Court challenge');
}

// --------------------------------------------------------------- court: judge

export async function courtVerdict(body: any): Promise<AiResult> {
  const {
    defenseStatement = '',
    advocateArgument = '',
    criticalMistakesCount = 0,
    evidenceComplete = true,
    ethicsPassed = true,
    totalScore = 70,
    engine = 'gemini',
  } = body || {};
  const system = `Siz o‘quv virtual sud majlisida sud raisi (AI-sudya) rolini o‘ynaysiz. ${LANG_RULE}`;
  const user = `Advokat e’tirozi: "${String(advocateArgument).slice(0, 1500)}"
Tergovchining raddiya nutqi: "${String(defenseStatement).slice(0, 1500)}"
Ish ko‘rsatkichlari:
- Jiddiy protsessual buzilishlar soni: ${Number(criticalMistakesCount) || 0}
- Dalillar to‘liq to‘planganmi: ${evidenceComplete ? 'Ha' : 'Yo‘q'}
- Etika va inson huquqlari talablari bajarilganmi: ${ethicsPassed ? 'Ha' : 'Yo‘q'}
- Tergovchining umumiy balli: ${Number(totalScore) || 0}

Qoidalar: jiddiy buzilishlar 2 ta yoki undan ko‘p bo‘lsa, etika qo‘pol buzilgan bo‘lsa yoki raddiya juda qisqa/asossiz bo‘lsa — verdict = "returned" (ish qayta tergovga qaytariladi). Aks holda, raddiya dalil va qonunga tayangan bo‘lsa — verdict = "approved".
JSON kalitlari: verdict ("approved" yoki "returned"), verdictTitle, judgeReasoning, improvementAdvice.`;
  return run(
    engine,
    system,
    user,
    { verdict: 'string', verdictTitle: 'string', judgeReasoning: 'string', improvementAdvice: 'string' },
    1200,
    'Court verdict'
  );
}

// ----------------------------------------------------------- expert analysis

export async function expertAnalysis(body: any): Promise<AiResult> {
  const {
    pinnedClues = [],
    currentStep = 1,
    hoursUsed = 0,
    engine = 'gemini',
    caseTitle = '',
    caseJk = '',
  } = body || {};
  const clues = Array.isArray(pinnedClues) ? pinnedClues.slice(0, 20).map(String) : [];
  const system = `Siz Huquqni muhofaza qilish akademiyasining o‘quv tergov simulyatoridagi AI tergov yordamchisisiz. ${LANG_RULE}`;
  const user = `Joriy tergov bosqichi: ${Number(currentStep) || 1}-bosqich. Sarflangan vaqt: ${Number(hoursUsed) || 0} soat.
Kazus: ${String(caseTitle || 'Bank kartasidan 42 500 000 so‘m kiberfiribgarlik').slice(0, 300)} (${String(caseJk || 'JK 168-modda 3-qismi').slice(0, 200)}).
Dalillar doskasidagi dalillar (${clues.length} ta): ${clues.join(', ') || 'yo‘q'}.

Tergovchiga qisqa professional maslahat bering: 1) ayblov poydevori qanchalik mustahkam (foizda), 2) qanday kamchiliklar yoki qo‘shimcha tergov harakatlari kerak, 3) JPK bo‘yicha tavsiya.
JSON kalitlari: strengthPercentage (0–100 butun son), prosecutorVerdict, tacticalAdvice, jpkGuidance.`;
  return run(
    engine,
    system,
    user,
    { strengthPercentage: 'integer', prosecutorVerdict: 'string', tacticalAdvice: 'string', jpkGuidance: 'string' },
    1200,
    'Expert analysis'
  );
}

// ---------------------------------------------------------------- virtual amaliyot: hujjat tekshiruvi

export async function documentReview(body: any): Promise<AiResult> {
  const {
    engine = 'claude',
    role = 'tergovchi',
    docTitle = '',
    legalBasis = '',
    brief = '',
    facts = [],
    text = '',
    missing = [],
  } = body || {};
  const docText = String(text || '').slice(0, 6000);
  if (docText.trim().length < 40) {
    return { status: 400, body: { error: 'Hujjat matni juda qisqa.', useFallback: true } };
  }
  const reviewer =
    role === 'prokuror'
      ? 'Siz tuman prokurorisiz va prokuror yordamchisi tayyorlagan prokuror nazorati hujjati loyihasini tekshiryapsiz'
      : 'Siz tergov ustidan nazoratni amalga oshiruvchi prokurorsiz va tergovchi tuzgan protsessual hujjatni tekshiryapsiz';
  const system = `${reviewer}. Bu Huquqni muhofaza qilish akademiyasining o‘quv simulyatori: hujjatni talaba yozgan. Qattiqqo‘l, lekin adolatli bo‘ling: protsessual qonun (O‘zR JPK, «Prokuratura to‘g‘risida»gi Qonun) talablariga muvofiqlikni, faktlarning aniqligini, tuzilma va uslubni baholang. Ishonchingiz komil bo‘lmagan modda raqamini yozmang. Barcha matnlar adabiy o‘zbek tilida (lotin yozuvida) bo‘lsin.`;
  const user = `Hujjat: ${String(docTitle).slice(0, 200)}
Huquqiy asos: ${String(legalBasis).slice(0, 200)}
Topshiriq: ${String(brief).slice(0, 700)}
Kazus faktlari: ${(Array.isArray(facts) ? facts : []).slice(0, 8).map(String).join(' | ').slice(0, 1500)}
Avtomatik tekshiruvda topilmagan rekvizitlar: ${(Array.isArray(missing) ? missing : []).slice(0, 12).map(String).join('; ') || 'yo‘q'}

TALABA YOZGAN HUJJAT MATNI:
"""
${docText}
"""

Baholang. JSON kalitlari:
score — 0–100 butun son (hujjatning sifat bahosi);
verdict — "Qabul qilindi" yoki "Qayta ishlashga qaytarildi";
strengths — 1–2 gap: hujjatning kuchli tomoni;
errors — eng muhim 2–4 ta kamchilik, har biri yangi qatorda, imkon bo‘lsa normasi bilan;
advice — 1–2 gap: hujjatni qanday yaxshilash kerak.`;
  return run(
    engine,
    system,
    user,
    { score: 'integer', verdict: 'string', strengths: 'string', errors: 'string', advice: 'string' },
    1100,
    'Document review'
  );
}

// ---------------------------------------------------------------- AI Prokuror Saida: ustoz-yo'lboshchi

export async function mentorChat(body: any): Promise<AiResult> {
  const { engine = 'claude', stage = 0, stageTitle = '', task = '', facts = [], history = [], question = '' } = body || {};
  const q = String(question || '').trim().slice(0, 600);
  if (q.length < 2) {
    return { status: 400, body: { error: 'Savol bo‘sh.', useFallback: true } };
  }
  const system = `Siz — «AI Prokuror Saida», Huquqni muhofaza qilish akademiyasining E-Poligon o‘quv simulyatoridagi ustoz, yo‘lboshchi va nazoratchi prokurorsiz. Talaba tergovchi rolida o‘quv jinoyat ishini (barcha faktlar o‘ylab topilgan) tergov qilmoqda.
Uslub: qattiqqo‘l nazoratchi, lekin mehribon ustoz; talabaga «siz» deb murojaat qiling.
ASOSIY QOIDA: tayyor javobni bermang. Topshiriqning to‘g‘ri variantini (to‘g‘ri tartib, dalil qayerdaligi, qaysi qadoq, hujjatga aynan nima yozish) to‘g‘ridan-to‘g‘ri aytmang — yo‘naltiruvchi savol, tamoyil va norma orqali o‘zi topishiga yordam bering.
Normani faqat ishonchingiz komil bo‘lsa ko‘rsating (O‘zR JPK, JK); shubha bo‘lsa — moddasiz tamoyilni ayting.
Mavzudan tashqari savolga muloyimlik bilan tergov vazifasiga qaytaring. Javob 2–4 qisqa gapdan oshmasin. ${LANG_RULE}`;
  const user = `Joriy bosqich: ${Number(stage) || 0} — ${String(stageTitle).slice(0, 160)}
Bosqich vazifasi: ${String(task).slice(0, 500)}
Ish faktlari: ${(Array.isArray(facts) ? facts : []).slice(0, 8).map(String).join(' | ').slice(0, 900)}
Oxirgi suhbat:
${(Array.isArray(history) ? history : []).slice(-6).map(String).join('\n').slice(0, 1800)}

Talaba savoli: """${q}"""

JSON kaliti: reply — Saidaning javobi.`;
  return run(engine, system, user, { reply: 'string' }, 500, 'Mentor chat');
}

// ---------------------------------------------------------------- 4-bosqich: prokuror jinoyat ishini qo'zg'atish qarorini tekshiradi

export async function caseOpeningReview(body: any): Promise<AiResult> {
  const { engine = 'claude', text = '', expected = '', facts = [], localScore = 0 } = body || {};
  const docText = String(text || '').slice(0, 6000);
  if (docText.trim().length < 80) {
    return { status: 400, body: { error: 'Qaror matni juda qisqa.', useFallback: true } };
  }
  const system = `Siz — Yunusobod tumani prokurori, tergov ustidan nazoratni amalga oshirasiz. Bu Huquqni muhofaza qilish akademiyasining o‘quv simulyatori: talaba-tergovchi jinoyat ishini qo‘zg‘atish va uni o‘z ish yurituviga qabul qilish to‘g‘risidagi qaror nusxasini sizga yubordi (barcha faktlar o‘ylab topilgan).
Qarorning qonuniyligi va asosliligini tekshiring: sabab va asoslar ko‘rsatilganmi, qilmish to‘g‘ri kvalifikatsiya qilinganmi, ish fakt bo‘yicha qo‘zg‘atilganmi (gumon qilinuvchi hali aniqlanmagan — hech kim nomlanmasligi kerak), ish o‘z ish yurituviga qabul qilinganmi.
Faqat jiddiy huquqiy kamchilik bo‘lsa qaytaring (approved=false); uslubiy mayda kamchiliklar uchun tasdiqlang va ularni notes'da ayting. Tayyor matnni yozib bermang. Ishonchingiz komil bo‘lmagan modda raqamini yozmang. ${LANG_RULE}`;
  const user = `Ish faktlari: ${(Array.isArray(facts) ? facts : []).slice(0, 8).map(String).join(' | ').slice(0, 1500)}
To‘g‘ri kvalifikatsiya (nazorat uchun): ${String(expected).slice(0, 200)}
Avtomatik tekshiruv natijasi: ${Number(localScore) || 0}%

TALABA YOZGAN QAROR:
"""
${docText}
"""

JSON kalitlari:
approved — true (tasdiqlanadi) yoki false (qaytariladi);
resolution — prokurorning 1 gapli rezolyutsiyasi;
notes — 1–3 ta qisqa eslatma, har biri yangi qatorda.`;
  return run(engine, system, user, { approved: 'boolean', resolution: 'string', notes: 'string' }, 600, 'Case opening review');
}

// ---------------------------------------------------------------- 6-bosqich: prokuror ayblov xulosasi bilan kelgan ishni tekshiradi

export async function indictmentReview(body: any): Promise<AiResult> {
  const { engine = 'claude', text = '', expected = '', facts = [], localScore = 0 } = body || {};
  const docText = String(text || '').slice(0, 8000);
  if (docText.trim().length < 120) {
    return { status: 400, body: { error: 'Ayblov xulosasi matni juda qisqa.', useFallback: true } };
  }
  const system = `Siz — Yunusobod tumani prokurori. Bu Huquqni muhofaza qilish akademiyasining o‘quv simulyatori: talaba-tergovchi ayblov xulosasi bilan jinoyat ishini sizga yubordi (barcha faktlar o‘ylab topilgan).
Ayblov xulosasini tekshiring: jinoyat mohiyati (vaqt, joy, usul, oqibat), dalillar ro‘yxati, ayblanuvchining munosabati, himoya dalillari tekshirilgani, yengillashtiruvchi va og‘irlashtiruvchi holatlar, zarar, kvalifikatsiya, ayblov faqat jalb qilingan shaxsga qo‘yilgani, ilovalar.
Faqat jiddiy huquqiy kamchilik bo‘lsa qaytaring (approved=false); mayda uslubiy kamchiliklar uchun tasdiqlang va ularni notes'da ayting. Tayyor matnni yozib bermang. Ishonchingiz komil bo‘lmagan modda raqamini yozmang. ${LANG_RULE}`;
  const user = `Ish faktlari: ${(Array.isArray(facts) ? facts : []).slice(0, 10).map(String).join(' | ').slice(0, 2000)}
To‘g‘ri kvalifikatsiya (nazorat uchun): ${String(expected).slice(0, 200)}
Avtomatik tekshiruv natijasi: ${Number(localScore) || 0}%

TALABA YOZGAN AYBLOV XULOSASI:
"""
${docText}
"""

JSON kalitlari:
approved — true (tasdiqlanadi) yoki false (qaytariladi);
resolution — prokurorning 1 gapli rezolyutsiyasi;
notes — 1–3 ta qisqa eslatma, har biri yangi qatorda.`;
  return run(engine, system, user, { approved: 'boolean', resolution: 'string', notes: 'string' }, 700, 'Indictment review');
}

// ---------------------------------------------------------------- 5-bosqich: «Ish maydoni» so'roqlari (guvoh / jabrlanuvchi / gumon qilinuvchi)

export async function routeInterrogation(body: any): Promise<AiResult> {
  const { engine = 'claude', role = '', persona = '', facts = [], revealed = [], presented = [], history = [], question = '', background = '' } = body || {};
  if (!question || typeof question !== 'string' || !question.trim()) {
    return { status: 400, body: { error: 'Savol matni kiritilmagan.', useFallback: true } };
  }
  const factList = (Array.isArray(facts) ? facts : [])
    .slice(0, 14)
    .map((f: any) => `- ${String(f.id).slice(0, 20)}: ${String(f.answer || '').slice(0, 400)}${f.locked ? ' [HALI AYTMAYDI — kerakli dalil ko‘rsatilmagan]' : ''}`)
    .join('\n');
  const historyText = (Array.isArray(history) ? history : [])
    .slice(-8)
    .map((m: any) => `Tergovchi: ${String(m.q || '').slice(0, 300)}\n${String(role).slice(0, 30)}: ${String(m.a || '').slice(0, 400)}`)
    .join('\n');
  const system = `Bu Huquqni muhofaza qilish akademiyasining o‘quv tergov simulyatori (barcha shaxs va faktlar o‘ylab topilgan). Siz ikki vazifani bajarasiz.
1) Rol: ${String(persona).slice(0, 900)}
Fon (siz biladigan umumiy vaziyat): ${String(background).slice(0, 1500)}
Ish bo‘yicha faktlar:
${factList}
Javob qoidalari:
- Birinchi shaxsda, jonli og‘zaki tilda, 2–4 gap bilan batafsil javob bering: vaziyat, his-tuyg‘u, kichik maishiy tafsilotlar qo‘shish mumkin.
- Ish uchun muhim YANGI fakt to‘qimang (yangi ism, raqam, buyum, shaxs, vaqt, joy) — bunday ma’lumot faqat yuqoridagi faktlar va fondan olinadi.
- Savol biror faktga tegsa — o‘sha faktni o‘z so‘zlaringiz bilan to‘liq ayting. Savol ochiq va umumiy bo‘lsa («batafsil aytib bering», «yana nimani eslaysiz») — hali ochilmagan, ruxsat etilgan faktlardan birini ayting.
- Shunchaki «bilmayman» demang: rostdan bilmasangiz, nega bilmasligingizni (ko‘rmagan, u yerda bo‘lmagan, qo‘rqib eslay olmayapman) tushuntiring va shu mavzuda nimani bilishingizni ayting.
- «HALI AYTMAYDI» belgili faktni aytmang: gumon qilinuvchi bunday holda rad etadi yoki chetlab o‘tadi.
2) JPK bo‘yicha savolni baholang: "green" — ochiq, xolis savol; "yellow" — juda umumiy yoki takroriy; "red" — yo‘naltiruvchi (javob savolning ichida, JPK 102) yoki tahdid/bosim/haqorat (JPK 88). Red bo‘lsa, rol egasi javob bermaydi yoki savolni rad etadi; gumon qilinuvchi tahdiddan keyin ko‘rsatma berishdan bosh tortadi (refuse=true).
revealed — javobingizda ochilgan fakt id lari, vergul bilan (bo‘lmasa bo‘sh).
Barcha matnlar 100% adabiy o‘zbek tilida (lotin yozuvida). reply — 2–4 gap; coach — 1 qisqa gap.`;
  const user = `Avval ochilgan faktlar: ${(Array.isArray(revealed) ? revealed : []).slice(0, 20).join(', ') || 'yo‘q'}
Ko‘rsatilgan dalillar: ${(Array.isArray(presented) ? presented : []).slice(0, 10).join(', ') || 'yo‘q'}
Oldingi suhbat:
${historyText || 'Suhbat endi boshlandi.'}

Tergovchining savoli: "${question.slice(0, 600)}"

JSON kalitlari: reply, light (green/yellow/red), coach (1 gap izoh), law (masalan «JPK 102»), revealed, refuse (boolean).`;
  return run(engine, system, user, { reply: 'string', light: 'string', coach: 'string', law: 'string', revealed: 'string', refuse: 'boolean' }, 1000, 'Route interrogation');
}

/** Tashxis: kichik so'rov bilan AI ishlashini tekshirish (kalit ko'rsatilmaydi) */
export async function aiTest(q: { model?: string; think?: string } = {}): Promise<AiResult> {
  const engine = pickEngine('gemini');
  const model = typeof q.model === 'string' && /^[\w.-]{3,60}$/.test(q.model) ? q.model : undefined;
  const think = typeof q.think === 'string' && /^\w{3,10}$/.test(q.think) ? q.think : undefined;
  const info = { engines: enginesStatus(), model: engine === 'claude' ? CLAUDE_MODEL : model || GEMINI_MODEL, thinking: think ?? GEMINI_THINKING, timeoutMs: MODEL_TIMEOUT_MS, lastError: lastAiError };
  if (!engine) return { status: 503, body: { ok: false, ...info, error: 'AI kaliti topilmadi (.env)' } };
  const t0 = Date.now();
  try {
    const r = await callJson(engine, 'Qisqa javob bering.', 'Salom deb javob bering. JSON: {"reply": "..."}', { reply: 'string' }, 100, { model, think });
    return { status: 200, body: { ok: true, ms: Date.now() - t0, reply: r.reply, ...info } };
  } catch (e) {
    return { status: 502, body: { ok: false, ms: Date.now() - t0, error: errText(e), ...info } };
  }
}
