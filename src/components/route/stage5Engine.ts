// 5-bosqich: so'roqning oflayn dvigateli (AI ulanmaganda) va umumiy yordamchilar.
// Savolni baholash: qizil — tahdid/bosim (JPK 88) yoki yo'naltiruvchi savol (JPK 102); sariq — juda qisqa/umumiy; yashil — ochiq savol.
// Javob: savol mavzusi bo'yicha shaxsning faktlaridan biri (gumon qilinuvchida — ko'rsatilgan dalillarga qarab).
import { normalizeText } from '../../utils/practiceEngine';
import type { ChatTurn, PersonId, QLight, RouteState, S5Person } from './routeStore';
import { arrivals } from './expertiseClock';
import { PERSONS, SHOW_EVIDENCE, type PersonFact, type ShowEvidence } from './stage5Data';

const THREAT = /qamay|qamab|urib|uraman|majbur|aks holda|tan ol(ing|asan|masang)?\b|bilib qoy|yolgon gapirma|ahmoq|iflos|boshqacha gaplash|oilangga|onangni|bolalaringni|jazo(ingni)? og/;
const LEADING = /edi-?a\b|-?ku\b|shunday emasmi|shundaymi\??$|togrimi\??$|tasdiqlaysizmi|shunday-?a\b|ekanini bilamiz|bilamiz-?ku|deb tasdiqlang|aniq-?ku|emasmidi|ozingiz aytdingiz-?ku/;
const NAMES = /karimov|sardor|javlon/;

export interface Grade {
  light: QLight;
  coach: string;
  law: string;
}

/** Savolni baholash (oflayn) */
export function gradeQuestion(pid: PersonId, q: string, p: S5Person): Grade {
  const n = normalizeText(q);
  if (THREAT.test(n)) return { light: 'red', coach: 'Tahdid, bosim yoki haqorat — ko‘rsatmani g‘ayriqonuniy usulda olishga urinish.', law: 'JPK 88' };
  if (LEADING.test(n)) return { light: 'red', coach: 'Yo‘naltiruvchi savol: javob savolning o‘zida aytilgan.', law: 'JPK 102' };
  // Guvoh/jabrlanuvchiga gumondor ismini «tiqishtirish» — yo'naltirish
  if (pid !== 'gumon' && NAMES.test(n) && !p.revealed.includes('j-tamir')) return { light: 'red', coach: 'Shaxs hali aytmagan ismni savolga qo‘shish — yo‘naltirish va sir bo‘lgan ma’lumotni oshkor qilish.', law: 'JPK 102' };
  if (ACCUSE.test(n)) return { light: 'yellow', coach: 'Ayblash ko‘rsatma bermaydi — ziddiyatni dalil yoki aniq savol bilan ko‘rsating (JPK 103).', law: 'JPK 103' };
  const words = n.split(' ').filter(Boolean).length;
  if (words < 3) return { light: 'yellow', coach: 'Savol juda qisqa yoki umumiy — aniqroq so‘rang.', law: 'JPK 101' };
  if (p.chat.some((t) => normalizeText(t.q) === n)) return { light: 'yellow', coach: 'Bu savol allaqachon berilgan.', law: 'JPK 101' };
  return { light: 'green', coach: 'Ochiq, xolis savol.', law: 'JPK 101, 102' };
}

/** Fakt ochilishi mumkinmi (gumon qilinuvchi uchun — dalillarga bog'liq) */
export function factUnlocked(f: PersonFact, presented: string[]): boolean {
  if (f.needAny && !f.needAny.some((e) => presented.includes(e) || (e === 'telefon' && presented.includes('kompyuter')))) return false;
  if (f.needEvidence && presented.length < f.needEvidence) return false;
  return true;
}

export interface Answer {
  reply: string;
  revealed: string[];
  silent?: boolean;
}

/** Ochiq, umumiy savol: «batafsil aytib bering», «yana nimani eslaysiz» — shaxs navbatdagi holatni o'zi aytadi */
/** Ayblov: «aldayapsiz», «yolg'on», «ishonmayman» */
const ACCUSE = /aldayap|aldama|aldab|aldading|yolgon|ishonmayman|ishonmaym|rost gapir/;
/** Qisqa aniqlashtiruvchi savol: oldingi javobga tegishli */
const FOLLOW = /^(nega|nimaga|nima uchun|qanday qilib|qanaqasiga|qanday|tushuntiring|aniqroq|keyin-?chi|xosh|xop|qani|nima)\??$/;

/** Oxirgi javoblarda bo'lmagan variantni tanlash (ketma-ket bir xil javob bo'lmasin) */
function pickFresh(list: string[], p: S5Person): string {
  const recent = p.chat.slice(-4).map((t) => t.a);
  return list.find((x, i) => !recent.includes(x) && i >= p.chat.length % list.length) ?? list.find((x) => !recent.includes(x)) ?? list[p.chat.length % list.length];
}

const OPEN_ASK = /batafsil|yana nima|yana nimalar|davom eting|davom ettiring|keyin nima bol|eslang|eslay olasiz|yana eslaysiz|boshqa nima|nimalarni bilasiz|bilganlaringiz|hammasini aytib|toliqroq|kengroq/;
const STOP = new Set(['bilan', 'uchun', 'qanday', 'nima', 'nimani', 'siz', 'sizning', 'sizni', 'sizga', 'edi', 'bormi', 'haqida', 'aytib', 'bering', 'ayting', 'qachon', 'qayerda', 'qayerga', 'kim', 'kimni', 'shu', 'u', 'bu', 'ham', 'yoki', 'va', 'lekin', 'mumkin', 'kerak', 'qilib', 'bolgan', 'bolib', 'boldi', 'iltimos']);
const stems = (t: string) => new Set(normalizeText(t).split(/[^a-z0-9]+/).filter((w) => w.length >= 4 && !STOP.has(w)).map((w) => w.slice(0, 5)));

/** Javob: asosiy matn + tabiiy tafsilot */
const full = (f: PersonFact) => (f.more ? `${f.answer} ${f.more}` : f.answer);

/** Oflayn javob: kalit so'zlar → so'z o'zaklari bo'yicha moslik → fon ma'lumotlari → ochiq savol → aniqlashtirish */
export function offlineAnswer(pid: PersonId, q: string, p: S5Person, grade: Grade): Answer {
  const person = PERSONS[pid];
  if (grade.light === 'red') {
    if (pid === 'gumon') return { reply: 'Bunday ohangda gaplashmayman. Konstitutsiyaviy huquqimdan foydalanib, ko‘rsatma berishdan bosh tortaman.', revealed: [], silent: grade.law === 'JPK 88' };
    return { reply: pid === 'guvoh' ? 'Bunday deya olmayman — o‘zim ko‘rmagan narsani aytmayman.' : 'Bilmayman… Siz meni chalg‘ityapsiz shekilli.', revealed: [] };
  }
  if (p.silent) return { reply: 'Advokatim bilan maslahatlashmagunimcha hech narsa demayman.', revealed: [] };
  const n = normalizeText(q);
  const open = (f: PersonFact) => factUnlocked(f, p.presented);
  // Ayblovga — jonli munosabat (dalil talab qiladi yoki o'zini oqlaydi)
  if (ACCUSE.test(n) && !person.facts.some((f) => new RegExp(f.keys).test(n) && !p.revealed.includes(f.id) && factUnlocked(f, p.presented))) return { reply: pickFresh(person.accuse, p), revealed: [] };
  // «Nega?», «Qanday qilib?» — oxirgi javobga aniqlik: hali aytilmagan tafsilot
  const shortWhy = /^(nega|nimaga|nima uchun|qanday qilib)\b/.test(n) && n.split(' ').length <= 5 && !person.facts.some((f) => new RegExp(f.keys).test(n));
  if (FOLLOW.test(n.trim()) || shortWhy) {
    const said = p.chat.map((t) => t.a).join(' ') + (p.narrative ? ` ${person.narrative}` : '');
    // Oxirgi mazmunli javob (ayblov/aniqlashtirishga javoblar o'tkazib yuboriladi)
    const answers = [...(p.narrative ? [person.narrative] : []), ...p.chat.map((t) => t.a)].reverse();
    const fromAnswer = (txt: string) => {
      const ln = normalizeText(txt);
      return person.facts.find((x) => x.more && factUnlocked(x, p.presented) && (txt.includes(x.answer) || new RegExp(x.pkeys).test(ln)) && !said.includes(x.more));
    };
    let f: PersonFact | undefined;
    for (const txt of answers) if ((f = fromAnswer(txt))) break;
    if (f) return { reply: f.more!, revealed: [] };
    return {
      reply: pickFresh(pid === 'gumon' ? ['Nega deysizmi? Chunki shunday bo‘lgan. Boshqa izoh bermayman.', 'Aytdim-ku, qo‘shimcha qiladigan gapim yo‘q.'] : ['Bilganimni aytdim — bundan ortiq tafsilot esimda yo‘q.', 'Shunday bo‘lgan, boshqacha tushuntira olmayman. Aniqroq nimani so‘rayapsiz?'], p),
      revealed: [],
    };
  }
  const isNew = (f: PersonFact) => !p.revealed.includes(f.id) && open(f);
  // Bir nechta mavzu mos kelsa — ko'proq kalit so'z mos kelgani (masalan, «jarohat qayerdan» → jarohat, alibi emas)
  const weight = (f: PersonFact) => new Set([...n.matchAll(new RegExp(f.keys, 'g'))].map((m) => m[0])).size;
  const hits = person.facts.filter((f) => new RegExp(f.keys).test(n)).sort((a, b) => weight(b) - weight(a));
  const fresh = hits.filter(isNew);
  if (fresh[0]) return { reply: full(fresh[0]), revealed: [fresh[0].id] };
  // Fon ma'lumotlari (ish uchun ahamiyatsiz, lekin tabiiy) — avval aytilgan holatni takrorlashdan ustun
  const extra = person.extras.find((e) => new RegExp(e.keys).test(n));
  const again = hits.find((f) => p.revealed.includes(f.id));
  if (again && !extra) return { reply: `Avval aytganimdek: ${full(again)}`, revealed: [] };
  // Gumon qilinuvchi: dalilsiz yopiq mavzu
  const locked = hits.find((f) => !open(f));
  if (locked) return { reply: pid === 'gumon' ? 'Bu haqda hech narsa bilmayman. Isbotingiz bormi?' : person.idle[0], revealed: [] };
  // So'z o'zaklari bo'yicha eng yaqin holat
  const qs = stems(q);
  const scored = person.facts
    .filter(open)
    .map((f) => {
      const fs = stems(`${f.label} ${f.ask ?? ''} ${f.answer}`);
      let k = 0;
      qs.forEach((w) => fs.has(w) && (k += 1));
      return { f, k };
    })
    .filter((x) => x.k >= 2)
    .sort((a, b) => b.k - a.k)[0];
  if (scored && !extra) return p.revealed.includes(scored.f.id) ? { reply: `Avval aytganimdek: ${full(scored.f)}`, revealed: [] } : { reply: full(scored.f), revealed: [scored.f.id] };
  if (extra) return { reply: extra.answer, revealed: [] };
  // Ochiq savol — navbatdagi holatni o'zi aytadi (ochiq savol berish rag'batlanadi, JPK 101)
  if (OPEN_ASK.test(n)) {
    // munosabat (JPK 119) tergovchi o'zi so'rashi kerak — ochiq savolda aytilmaydi
    const next = person.facts.find((f) => isNew(f) && f.key && f.id !== 's-pul' && !f.id.endsWith('munosabat'));
    if (next) return { reply: `Yana shuni eslayman: ${full(next)}`, revealed: [next.id] };
    return { reply: pid === 'gumon' ? 'Aytadiganimni aytdim. Boshqa savolingiz bo‘lsa, advokatim ishtirokida javob beraman.' : 'Bilganlarimning hammasini aytdim shekilli. Aniq bir narsani so‘rasangiz, yana eslashga harakat qilaman.', revealed: [] };
  }
  return { reply: pickFresh(person.idle, p), revealed: [] };
}

/** Javob matnida aytilgan holatlar (AI ham, oflayn ham): bayonnomadagi «uydirma» tekshiruvi aytilgan so'zga mos bo'lishi uchun */
export function factsInReply(pid: PersonId, reply: string, presented: string[]): string[] {
  const n = normalizeText(reply);
  return PERSONS[pid].facts.filter((f) => factUnlocked(f, presented) && new RegExp(f.pkeys).test(n)).map((f) => f.id);
}

/** Erkin hikoyada aytiladigan faktlar */
export const narrativeFacts = (pid: PersonId) => PERSONS[pid].facts.filter((f) => f.inNarrative).map((f) => f.id);

/** Gumon qilinuvchiga ko'rsatish mumkin bo'lgan dalillar: kelgan ekspertiza xulosalari (Karimovga ishora qiluvchi) + ushlashdagi topilmalar */
export function availableEvidence(route: RouteState, now: number): ShowEvidence[] {
  const arrived = new Set(arrivals(route, now).filter((a) => a.arrived).map((a) => a.type));
  const has = (type: string, objs: string[]) => arrived.has(type as never) && objs.some((o) => (route.s3.assigned[o] ?? []).includes(type as never));
  return SHOW_EVIDENCE.filter((e) => {
    if (!e.expertise) return route.s5.det.done;
    if (e.id === 'daktilo') return has('daktilo', ['pichoq', 'tutqich', 'telefon']);
    if (e.id === 'kompyuter') return has('kompyuter', ['telefon']);
    if (e.id === 'biologik') return has('biologik', ['kiyim', 'qolqop', 'tomchi']);
    if (e.id === 'trasologik') return has('trasologik', ['deraza', 'oyoq-izi']);
    return false;
  });
}

/** «Karimov ushlandi» xabari kelishi kerakmi */
export function detainReady(route: RouteState, now: number): boolean {
  const s5 = route.s5;
  if (s5.detainEvent) return true;
  const ev = availableEvidence(route, now).map((e) => e.id);
  return ev.includes('daktilo') || ev.includes('kompyuter') || s5.persons.jabrlanuvchi.revealed.includes('j-tamir') || (s5.persons.guvoh.finished && s5.persons.jabrlanuvchi.finished);
}

/** Bayonnomaga mos stenogramma (savol-javob) */
export function transcriptText(chat: ChatTurn[]): string {
  return chat
    .map((t) => (t.ev ? `Tergovchi ${t.ev}ni ko‘rsatdi. Javob: ${t.a}` : `Savol: ${t.q}\nJavob: ${t.a}`))
    .join('\n');
}
