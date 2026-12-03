/**
 * Virtual amaliyot — hujjat matnini rekvizitlar bo‘yicha tekshirish mexanizmi.
 *
 * Talaba hujjatni lotin yoki kirill yozuvida yozishi mumkin: matn avval lotinga
 * o‘giriladi, kichik harflarga tushiriladi va tutuq belgilari olib tashlanadi.
 * Shundan so‘ng har bir rekvizit oddiy qoidalar (regex, modda raqamlari,
 * kazus faktlari) bilan tekshiriladi. Bu "test" emas: talaba hujjatni o‘zi
 * yozadi, mexanizm esa faqat majburiy qismlar bor-yo‘qligini ko‘rsatadi.
 */

const CYR: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y',
  к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f',
  х: 'x', ц: 's', ч: 'ch', ш: 'sh', щ: 'sh', ъ: '', ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya',
  ў: 'o', қ: 'q', ғ: 'g', ҳ: 'h',
};

const SUPERSCRIPT: Record<string, string> = { '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5' };

/** Lotin/kirill matnni solishtirish uchun yagona ko‘rinishga keltiradi. */
export function normalizeText(input: string): string {
  const lower = input.toLowerCase();
  let out = '';
  for (const ch of lower) {
    if (CYR[ch] !== undefined) out += CYR[ch];
    else if (SUPERSCRIPT[ch]) out += SUPERSCRIPT[ch];
    else out += ch;
  }
  return out
    .replace(/[‘’ʻʼ'`´]/g, '')
    .replace(/[«»“”"„]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface NormDoc {
  raw: string;
  norm: string;
  /** bo‘shliqlarsiz — "Q A R O R  Q I L D I M" kabi yozuvlar uchun */
  compact: string;
  /** faqat raqamlar va harflar, ajratkichlarsiz — summalar uchun */
  digits: string;
  words: number;
  articles: Set<number>;
  times: number;
}

/** "135-137-moddalari", "96 - 108-moddalar", "15, 321 va 331-moddalari" kabi yozuvlardan modda raqamlarini ajratadi. */
function extractArticles(norm: string): Set<number> {
  const found = new Set<number>();
  const re = /(\d{1,4}(?:\s*(?:-|,|va)\s*\d{1,4})*)\s*-?\s*(?:modda|m\.|-m\b)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(norm))) {
    const list = m[1];
    for (const piece of list.split(/\s*(?:,|va)\s*/)) {
      const range = piece.match(/^(\d{1,4})\s*-\s*(\d{1,4})$/);
      if (range) {
        const a = Number(range[1]);
        const b = Number(range[2]);
        if (b > a && b - a <= 40) for (let n = a; n <= b; n++) found.add(n);
        else {
          found.add(a);
          found.add(b);
        }
      } else if (/^\d{1,4}$/.test(piece.trim())) {
        found.add(Number(piece.trim()));
      }
    }
  }
  // 1581 / 1481 kabi (158¹) yozuvlar uchun asosiy moddani ham hisobga olamiz
  for (const n of Array.from(found)) if (n > 1000) found.add(Math.floor(n / 10));
  return found;
}

export function analyse(raw: string): NormDoc {
  const norm = normalizeText(raw);
  const timeMatches = norm.match(/\b([01]?\d|2[0-3])\s*[:.]\s*[0-5]\d\b(?!\s*[./]\s*\d{2,4})/g) || [];
  return {
    raw,
    norm,
    compact: norm.replace(/\s+/g, ''),
    digits: norm.replace(/[^a-z0-9]/g, ''),
    words: norm ? norm.split(' ').filter((w) => /[a-z0-9]/.test(w)).length : 0,
    articles: extractArticles(norm),
    times: timeMatches.length,
  };
}

export type CheckFn = (d: NormDoc) => boolean;

/** Kamida bitta ifoda topilsa — o‘tdi. */
export const re = (...sources: string[]): CheckFn => {
  const regs = sources.map((s) => new RegExp(s));
  return (d) => regs.some((r) => r.test(d.norm));
};

/** Har bir guruhdan kamida bittasi topilishi kerak. */
export const every = (...fns: CheckFn[]): CheckFn => (d) => fns.every((f) => f(d));
export const some = (...fns: CheckFn[]): CheckFn => (d) => fns.some((f) => f(d));

/** Ko‘rsatilgan moddalardan kamida bittasi tilga olingan. */
export const art = (...nums: number[]): CheckFn => (d) => nums.some((n) => d.articles.has(n));
/** Ko‘rsatilgan moddalarning hammasi tilga olingan. */
export const artAll = (...nums: number[]): CheckFn => (d) => nums.every((n) => d.articles.has(n));

/** Bo‘shliqlarsiz matnda qidiradi (A N I Q L A D I M kabi yozuvlar uchun). */
export const compact = (...subs: string[]): CheckFn => (d) => subs.some((s) => d.compact.includes(s));

/** Kazus faktlaridan kamida `min` tasi tilga olingan. */
export const facts = (min: number, ...tokens: string[]): CheckFn => {
  const norms = tokens.map((t) => normalizeText(t));
  const alnum = norms.map((t) => t.replace(/[^a-z0-9]/g, ''));
  return (d) => norms.filter((t, i) => d.norm.includes(t) || (alnum[i].length >= 3 && d.digits.includes(alnum[i]))).length >= min;
};

export const times = (min: number): CheckFn => (d) => d.times >= min;
export const words = (min: number): CheckFn => (d) => d.words >= min;

export interface RequisiteCheck {
  id: string;
  label: string;
  /** Huquqiy asos, masalan: "JPK 90-modda" */
  norm: string;
  critical?: boolean;
  test: CheckFn;
}

export interface CheckOutcome {
  id: string;
  label: string;
  norm: string;
  critical: boolean;
  passed: boolean;
}

export interface CheckReport {
  score: number;
  outcomes: CheckOutcome[];
  passed: number;
  total: number;
  criticalMissing: CheckOutcome[];
  words: number;
  accepted: boolean;
}

export const ACCEPT_THRESHOLD = 70;

export function runChecks(text: string, checks: RequisiteCheck[]): CheckReport {
  const d = analyse(text);
  let got = 0;
  let max = 0;
  const outcomes: CheckOutcome[] = checks.map((c) => {
    const weight = c.critical ? 2 : 1;
    let passed = false;
    try {
      passed = c.test(d);
    } catch {
      passed = false;
    }
    max += weight;
    if (passed) got += weight;
    return { id: c.id, label: c.label, norm: c.norm, critical: Boolean(c.critical), passed };
  });
  const score = max ? Math.round((got / max) * 100) : 0;
  const criticalMissing = outcomes.filter((o) => o.critical && !o.passed);
  return {
    score,
    outcomes,
    passed: outcomes.filter((o) => o.passed).length,
    total: outcomes.length,
    criticalMissing,
    words: d.words,
    accepted: score >= ACCEPT_THRESHOLD && criticalMissing.length === 0,
  };
}

// ------------------------------------------------------------------ umumiy rekvizitlar

const MONTHS =
  'yanvar|fevral|mart|aprel|may|iyun|iyul|avgust|sentabr|sentyabr|oktabr|oktyabr|noyabr|dekabr';

export const common = {
  date: (): RequisiteCheck => ({
    id: 'sana',
    label: 'Tuzilgan sana (kun, oy, yil)',
    norm: 'JPK 90-modda',
    test: re(`\\b\\d{1,2}\\s*[./-]\\s*\\d{1,2}\\s*[./-]\\s*\\d{2,4}\\b`, `\\b20\\d{2}\\s*-?\\s*yil`, `\\b(${MONTHS})`),
  }),
  place: (): RequisiteCheck => ({
    id: 'joy',
    label: 'Tuzilgan joy (hudud)',
    norm: 'JPK 90-modda',
    test: re('tuman', 'shahar', 'shahri', 'oqtepa', 'toshkent'),
  }),
  author: (who = 'tergovchi'): RequisiteCheck => ({
    id: 'tuzuvchi',
    label: who === 'tergovchi' ? 'Tuzuvchi: tergovchining lavozimi, unvoni, F.I.Sh.' : 'Tuzuvchi: prokuror (yordamchisi) lavozimi, unvoni, F.I.Sh.',
    norm: who === 'tergovchi' ? 'JPK 90-modda' : '«Prokuratura to‘g‘risida»gi Qonun 37-modda',
    critical: true,
    test: who === 'tergovchi' ? re('tergovchi') : re('prokuror'),
  }),
  timeRange: (): RequisiteCheck => ({
    id: 'vaqt',
    label: 'Boshlangan va tugagan vaqti (soat, daqiqa)',
    norm: 'JPK 90-modda',
    critical: true,
    test: every(times(2), re('boshlan'), re('tamom', 'tugad', 'yakunla')),
  }),
  participants: (): RequisiteCheck => ({
    id: 'ishtirokchilar',
    label: 'Ishtirokchilar to‘g‘risidagi ma’lumotlar',
    norm: 'JPK 90-modda',
    test: re('ishtirok', 'qatnash'),
  }),
  rights: (norm = 'JPK 90-modda'): RequisiteCheck => ({
    id: 'huquqlar',
    label: 'Ishtirokchilarga huquq va majburiyatlari tushuntirilgani',
    norm,
    critical: true,
    test: re('huquq[\\s\\S]{0,80}tushuntir', 'tushuntir[\\s\\S]{0,80}huquq'),
  }),
  xolis: (): RequisiteCheck => ({
    id: 'xolislar',
    label: 'Xolislar (kamida ikki nafar) va ularning 74-modda bo‘yicha huquqlari',
    norm: 'JPK 73, 74-moddalar',
    critical: true,
    test: every(re('xolis'), some(art(74), re('xolis[\\s\\S]{0,120}huquq', 'huquq[\\s\\S]{0,120}xolis'))),
  }),
  readBack: (): RequisiteCheck => ({
    id: 'tanishish',
    label: 'Bayonnoma o‘qib berilgani / tanishilgani, arz va mulohazalar',
    norm: 'JPK 92-modda',
    test: re('oqib (eshittir|beril|chiq)', 'tanishib chiq', 'tanishtiril', 'mulohaza', 'arz'),
  }),
  signatures: (): RequisiteCheck => ({
    id: 'imzolar',
    label: 'Ishtirokchilar va tuzuvchining imzolari',
    norm: 'JPK 92, 93-moddalar',
    test: re('imzo'),
  }),
  aniqladim: (): RequisiteCheck => ({
    id: 'aniqladim',
    label: 'Bayon qismi — «ANIQLADIM» (holatlar mazmuni)',
    norm: 'Protsessual qaror tuzilmasi',
    critical: true,
    test: compact('aniqladim', 'aniqlandi', 'aniqlangan'),
  }),
  qarorQildim: (): RequisiteCheck => ({
    id: 'qaror-qildim',
    label: 'Xulosa qismi — «QAROR QILDIM» (bandlar bilan)',
    norm: 'Protsessual qaror tuzilmasi',
    critical: true,
    test: compact('qarorqildim', 'qarorqilaman', 'qarorqilindi'),
  }),
  length: (min: number): RequisiteCheck => ({
    id: 'hajm',
    label: `Hujjat to‘liq yozilgan (kamida ${min} so‘z)`,
    norm: 'To‘liqlik',
    test: words(min),
  }),
};

// ------------------------------------------------------------------ mahalliy (oflayn) izoh

export interface ReviewResult {
  score: number;
  verdict: string;
  strengths: string;
  errors: string[];
  advice: string;
  source: 'gemini' | 'claude' | 'local';
}

export function localReview(report: CheckReport): ReviewResult {
  const missing = report.outcomes.filter((o) => !o.passed);
  const strengths = report.outcomes.filter((o) => o.passed).slice(0, 3).map((o) => o.label.toLowerCase());
  return {
    score: report.score,
    verdict: report.accepted ? 'Qabul qilindi' : 'Qayta ishlashga qaytarildi',
    strengths: strengths.length
      ? `Hujjatda ${strengths.join('; ')} aks ettirilgan.`
      : 'Hujjat hali majburiy rekvizitlarni o‘z ichiga olmaydi.',
    errors: missing.slice(0, 5).map((o) => `${o.label} — ${o.norm}`),
    advice: report.accepted
      ? 'Hujjat asosiy talablarga javob beradi. Faktlar aniqligini va imlo xatolarini yana bir bor tekshiring.'
      : 'Belgilangan kamchiliklarni to‘ldiring: avvalo qizil bilan ko‘rsatilgan majburiy rekvizitlarni.',
    source: 'local',
  };
}

// ------------------------------------------------------------------ chop etish

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function printDocument(opts: { title: string; subtitle?: string; org: string; text: string; author?: string }) {
  const w = window.open('', '_blank', 'width=900,height=1100');
  if (!w) return false;
  w.document.write(`<!DOCTYPE html><html lang="uz"><head><meta charset="utf-8"><title>${escapeHtml(opts.title)}</title>
<style>
@page { size: A4; margin: 20mm 15mm 20mm 25mm; }
body { font-family: "Times New Roman", Times, serif; font-size: 14pt; line-height: 1.45; color: #000; }
.org { text-align: right; font-size: 11pt; color: #333; }
h1 { text-align: center; font-size: 14pt; font-weight: normal; margin: 18px 0 2px; }
h2 { text-align: center; font-size: 15pt; letter-spacing: 4px; margin: 0 0 18px; }
.body { white-space: pre-wrap; text-align: justify; }
.stamp { margin-top: 28px; border-top: 1px solid #999; padding-top: 6px; font-family: Arial, sans-serif; font-size: 8.5pt; color: #666; text-align: center; letter-spacing: 1px; }
</style></head><body>
<div class="org">${escapeHtml(opts.org)}</div>
<h1>${escapeHtml(opts.subtitle || '')}</h1>
<h2>${escapeHtml(opts.title)}</h2>
<div class="body">${escapeHtml(opts.text)}</div>
<div class="stamp">E-POLIGON · O‘QUV SIMULYATORI HUJJATI — RASMIY KUCHGA EGA EMAS${opts.author ? ' · Tuzuvchi: ' + escapeHtml(opts.author) : ''}</div>
<script>window.onload = function(){ setTimeout(function(){ window.print(); }, 250); };</script>
</body></html>`);
  w.document.close();
  return true;
}
