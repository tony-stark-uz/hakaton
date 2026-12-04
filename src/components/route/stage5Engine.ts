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

/** Oflayn javob */
export function offlineAnswer(pid: PersonId, q: string, p: S5Person, grade: Grade): Answer {
  const person = PERSONS[pid];
  if (grade.light === 'red') {
    if (pid === 'gumon') return { reply: 'Bunday ohangda gaplashmayman. Konstitutsiyaviy huquqimdan foydalanib, ko‘rsatma berishdan bosh tortaman.', revealed: [], silent: grade.law === 'JPK 88' };
    return { reply: pid === 'guvoh' ? 'Bunday deya olmayman — o‘zim ko‘rmagan narsani aytmayman.' : 'Bilmayman… Siz meni chalg‘ityapsiz shekilli.', revealed: [] };
  }
  if (p.silent) return { reply: 'Advokatim bilan maslahatlashmagunimcha hech narsa demayman.', revealed: [] };
  const n = normalizeText(q);
  const hits = person.facts.filter((f) => new RegExp(f.keys).test(n));
  const fresh = hits.filter((f) => !p.revealed.includes(f.id) && factUnlocked(f, p.presented));
  const pick = fresh[0] ?? hits.find((f) => p.revealed.includes(f.id));
  if (pick) return { reply: pick.answer, revealed: fresh[0] ? [pick.id] : [] };
  // Mavzu topilmadi: gumon qilinuvchi dalilsiz «bilmayman»
  const locked = hits.find((f) => !factUnlocked(f, p.presented));
  if (locked) return { reply: pid === 'gumon' ? 'Bu haqda hech narsa bilmayman. Isbotingiz bormi?' : person.idle[0], revealed: [] };
  return { reply: person.idle[p.chat.length % person.idle.length], revealed: [] };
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
