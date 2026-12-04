// 5-bosqich: so'roq xonasi (bitta shaxs).
// 1) Tayyorgarlik: joy (JPK 96) va so'roqdan oldingi harakatlar (JPK 98–100, 111, 117, 230).
// 2) Erkin hikoya (JPK 101). 3) Erkin matnli savollar — AI rol o'ynaydi, oflayn dvigatel zaxirada;
//    yo'naltiruvchi savol (JPK 102) va tahdid (JPK 88) ball oladi. Gumon qilinuvchiga dalil ko'rsatish (JPK 103).
// 2–4 bitta ish stolida: chapda so'roq, o'ngda bayonnoma blankasi (Stage5ProtocolEditor) — talaba parallel yozadi.
// Yakunlash → yakuniy savollar, bayonnomani tekshirish ochiladi.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, AudioLines, CheckCircle2, CircleDot, FilePlus2, FileSearch, Keyboard, Loader2, MessageSquareText, Mic, MicOff, Send, ShieldAlert, SkipForward, Sparkles } from 'lucide-react';
import type { ChatTurn, PersonId, RouteStore, S5Person } from './routeStore';
import { FORMAL_TOPICS, LAWYER, MIN_QUESTIONS, PERSONS, PRE_ACTIONS, formalQA, matchFormal, type FormalId } from './stage5Data';
import { pressuredOf, type P5FieldId } from './stage5Protocol';
import { Stage5ProtocolEditor, type P5Insert } from './Stage5ProtocolEditor';
import { availableEvidence, factUnlocked, factsInReply, gradeQuestion, narrativeFacts, offlineAnswer } from './stage5Engine';
import { normalizeText } from '../../utils/practiceEngine';
import { useNow, saidaSay } from './expertiseClock';
import { DemoSkip } from './DemoSkip';
import { demoSection } from './demoAutopass';
import { playBlip, playError, playSuccess } from './sfx';
import { speak, stopSpeaking, useSpokenProgress, useVoice, useVoiceLoop } from '../voice/voice';
import { PersonPortrait } from './PersonPortrait';
import { MicButton, SpeakButton, SpokenText } from '../voice/VoiceUi';

/** Ochiq savol boshlanmalari (JPK 102: yo'naltiruvchi savol berilmaydi) */
const STARTERS = ['Batafsilroq aytib bering:', 'Qachon', 'Qayerda', 'Nimani ko‘rdingiz', 'Kim bilan', 'Qanday qilib', 'Nima uchun'];

/** Muloqot ishonchi: ochiq savollar oshiradi, yo'naltiruvchi va bosim pasaytiradi */
function rapportOf(p: S5Person, pid: PersonId): number {
  let v = p.narrative ? 55 : 50;
  p.chat.forEach((t) => {
    if (t.formal) return;
    if (t.ev) v += pid === 'gumon' ? 4 : 2;
    else v += t.light === 'green' ? 7 : t.light === 'yellow' ? -4 : -18;
  });
  if (p.silent) v = Math.min(v, 15);
  return Math.max(0, Math.min(100, v));
}

const LIGHT_CLS: Record<string, string> = {
  green: 'bg-emerald-500',
  yellow: 'bg-amber-400',
  red: 'bg-rose-500',
};

/** Javobni bayonnomaga qo'shish tugmasi */
const ToDoc: React.FC<{ onClick: () => void }> = ({ onClick }) => (
  <button type="button" onClick={onClick} title="Bayonnomaga qo‘shish" className="ml-1 inline-flex items-center gap-1 align-middle px-1.5 py-0.5 rounded-md text-[11px] font-semibold text-cyan-200/80 hover:text-cyan-100 hover:bg-white/10 cursor-pointer">
    <FilePlus2 className="w-3.5 h-3.5" /> Bayonnomaga
  </button>
);

export const Stage5Room: React.FC<{ store: RouteStore; pid: PersonId; onBack: () => void }> = ({ store, pid, onBack }) => {
  const { route, patch, addViolation } = store;
  const p = route.s5.persons[pid];
  const meta = PERSONS[pid];
  const now = useNow(pid === 'gumon', 3000);
  const evidence = useMemo(() => (pid === 'gumon' ? availableEvidence(route, now) : []), [pid, route, now]);

  const setP = (fn: (x: S5Person) => Partial<S5Person>) =>
    patch((r) => ({ s5: { ...r.s5, persons: { ...r.s5.persons, [pid]: { ...r.s5.persons[pid], ...fn(r.s5.persons[pid]) } } } }));

  // ------------------------------------------------------------------ 1. tayyorgarlik
  const togglePre = (id: string) => setP((x) => ({ pre: x.pre.includes(id) ? x.pre.filter((a) => a !== id) : [...x.pre, id] }));
  const startInterrogation = () => {
    let errs = 0;
    const place = meta.places.find((x) => x.id === p.place);
    if (place && !place.ok) {
      addViolation({ id: `s5-${pid}-place`, stage: 5, cost: 3, text: `${meta.role}: so‘roq joyi noto‘g‘ri — ${place.why}`, law: 'JPK 96' });
      errs++;
    }
    PRE_ACTIONS.forEach((a) => {
      const r = a.rule[pid];
      const on = p.pre.includes(a.id);
      if (r === 'need' && !on) {
        addViolation({ id: `s5-${pid}-pre-${a.id}`, stage: 5, cost: a.id === 'advokat' || a.id === 'huquq' ? 5 : 3, text: `${meta.role}: «${a.title}» bajarilmadi. ${a.why}`, law: a.law });
        errs++;
      }
      if (r === 'no' && on) {
        addViolation({ id: `s5-${pid}-pre-${a.id}`, stage: 5, cost: a.id === 'majbur' || a.id === 'telefon' ? 5 : 3, text: `${meta.role}: «${a.title}» — noto‘g‘ri. ${a.why}`, law: a.law });
        errs++;
      }
    });
    if (errs) playError();
    else playSuccess();
    setP(() => ({ preDone: true }));
  };

  // ------------------------------------------------------------------ 2–3. so'roq
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [showEv, setShowEv] = useState(false);
  // Ovozli so'roq: mikrofon doim tinglaydi, savol tugagach o'zi yuboriladi, javob ovoz bilan beriladi
  const { available: voiceOk, speaking } = useVoice();
  const [voiceMode, setVoiceMode] = useState(false);
  // Mikrofonni vaqtincha o'chirish (ovozli rejimdan chiqmasdan): qurilma butunlay bo'shatiladi
  const [micOff, setMicOff] = useState(false);
  const [heard, setHeard] = useState('');
  // Javob ovozi oxirigacha eshitilishi uchun: oxirgi javob (yoki erkin hikoya) hali o'qilayotgan bo'lsa, keyingi savol kutadi
  const lastAnswer = p.chat.length ? p.chat[p.chat.length - 1].a : p.narrative ? meta.narrative : '';
  const answering = useSpokenProgress(lastAnswer) !== null;
  const waiting = busy || answering;
  const [queued, setQueued] = useState(false);
  useEffect(() => {
    if (queued && !waiting) {
      setQueued(false);
      void ask();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queued, waiting]);
  const loop = useVoiceLoop(voiceMode && p.preDone && !micOff, waiting, (t) => {
    setHeard(t);
    if (!p.narrative) askNarrative();
    else void ask(t);
  });
  // So'roq paneli bo'limlar almashganda qayta yaratiladi — callback ref bilan oxiriga aylantiriladi
  const [list, setList] = useState<HTMLDivElement | null>(null);
  useEffect(() => {
    list?.scrollTo({ top: list.scrollHeight, behavior: 'smooth' });
  }, [list, p.chat.length, p.narrative, p.finished, busy]);

  // Bayonnomaga matn qo'shish (Stage5ProtocolEditor ro'yxatdan o'tkazadi)
  const insertRef = useRef<P5Insert | null>(null);
  const toDoc = (id: P5FieldId, text: string) => insertRef.current?.(id, text);
  const askedIds = new Set(p.chat.filter((t) => t.formal).map((t) => t.formal as FormalId));

  useEffect(() => () => stopSpeaking(), []);

  const askNarrative = () => {
    if (!askedIds.has('til') || !askedIds.has('advokatJ'))
      saidaSay('Ko‘rsatuv olishdan oldin rasmiy savollarni bering: advokat, ko‘rsatuv tili, kompyuterda yozish va alifbo. Ular bayonnomaga yoziladi.', 'warn');
    playBlip();
    void speak(meta.narrative, pid, { interrupt: true });
    setP((x) => ({ narrative: true, revealed: [...new Set([...x.revealed, ...narrativeFacts(pid)])] }));
  };

  const pushTurn = (turn: ChatTurn, revealed: string[], silent?: boolean) =>
    setP((x) => ({ chat: [...x.chat, turn], revealed: [...new Set([...x.revealed, ...revealed])], silent: silent ?? x.silent }));

  const ask = async (spoken?: string) => {
    const text = (spoken ?? q).trim();
    if (!text || busy) return;
    // Yozilgan savol javob ovozi tugaguncha navbatda turadi
    if (answering && spoken === undefined) {
      setQueued(true);
      return;
    }
    if (spoken === undefined) setQ('');
    setBusy(true);
    const local = gradeQuestion(pid, text, p);
    // Rasmiy savol (advokat, til, kompyuter, alifbo, xohish, tazyiq, qo'shimcha) — javob shaxs ma'lumotidan, AI'siz
    const norm = normalizeText(text);
    const m = matchFormal(norm);
    // «Sizni majburlashdimi?» — tazyiq haqidagi so'roq, tahdid emas (savol shaklida, haqoratsiz)
    const fid = m && (local.light !== 'red' || (m === 'tazyiq' && /\?\s*$/.test(text) && !/qama|urib|uraman|aks holda|ahmoq|iflos|tan ol/.test(norm))) ? m : null;
    if (fid) {
      const all = formalQA(pid, pressuredOf(p));
      const a = [...all.open, ...all.close].find((x) => x.id === fid)!.a;
      const topic = FORMAL_TOPICS.find((t) => t.id === fid)!;
      const again = askedIds.has(fid);
      setBusy(false);
      pushTurn({ q: text, a, light: again ? 'yellow' : 'green', formal: fid, coach: again ? 'Bu rasmiy savol allaqachon berilgan.' : `Rasmiy savol: «${topic.label}» — javobni bayonnomaning shu bandiga yozing.`, law: topic.law }, []);
      void speak(a, pid, { interrupt: true });
      if (!again) playSuccess();
      return;
    }
    let turn: ChatTurn | null = null;
    let rev: string[] = [];
    let silent: boolean | undefined;
    try {
      const ctrl = new AbortController();
      const timer = window.setTimeout(() => ctrl.abort(), 25000);
      const res = await fetch('/api/route/interrogate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: ctrl.signal,
        body: JSON.stringify({
          engine: 'claude',
          role: meta.role,
          persona: meta.persona + (p.silent ? ' Hozir u ko‘rsatma berishdan bosh tortgan.' : ''),
          facts: [...(p.narrative ? [{ id: 'hikoya', answer: meta.narrative }] : []), ...meta.facts.map((f) => ({ id: f.id, answer: f.more ? `${f.answer} ${f.more}` : f.answer, locked: !factUnlocked(f, p.presented) }))],
          background: [meta.scene, ...meta.extras.map((e) => e.answer)].join(' '),
          revealed: p.revealed,
          presented: p.presented,
          history: p.chat.slice(-8),
          question: text,
        }),
      });
      window.clearTimeout(timer);
      const data = await res.json();
      if (!res.ok || data.useFallback || !data.reply) throw new Error('fallback');
      const aiLight = ['green', 'yellow', 'red'].includes(data.light) ? data.light : 'green';
      const light = local.light === 'red' ? 'red' : aiLight;
      const valid = new Set(meta.facts.filter((f) => factUnlocked(f, p.presented)).map((f) => f.id));
      rev = String(data.revealed || '')
        .split(/[,\s]+/)
        .map((s) => s.trim())
        .filter((s) => valid.has(s));
      turn = { q: text, a: String(data.reply), light, coach: local.light === 'red' ? local.coach : String(data.coach || ''), law: local.light === 'red' ? local.law : String(data.law || '') };
      silent = pid === 'gumon' && Boolean(data.refuse) && light === 'red' ? true : undefined;
    } catch {
      const ans = offlineAnswer(pid, text, p, local);
      turn = { q: text, a: ans.reply, light: local.light, coach: local.coach, law: local.law };
      rev = ans.revealed;
      silent = ans.silent;
    }
    setBusy(false);
    // Javobda haqiqatda aytilgan holatlar ham «aniqlangan» hisoblanadi
    rev = [...new Set([...rev, ...factsInReply(pid, turn.a, p.presented)])];
    pushTurn(turn, rev, silent);
    // Noto'g'ri (qizil) savolga — norozilik bilan javob
    void speak(turn.a, pid, { interrupt: true, mood: turn.light === 'red' ? 'offended, upset, raising voice' : undefined });
    if (turn.light === 'red') {
      const threat = turn.law === 'JPK 88';
      addViolation({ id: `s5-${pid}-q${p.chat.length + 1}`, stage: 5, cost: threat ? 10 : 3, text: `${meta.role}: «${text.slice(0, 80)}» — ${turn.coach}`, law: turn.law || (threat ? 'JPK 88' : 'JPK 102') });
      playError();
      if (threat) saidaSay('Tahdid va bosim bilan olingan ko‘rsatma dalil bo‘la olmaydi (JPK 88). Bunday usul tergovni buzadi va javobgarlikka olib keladi.', 'warn');
    } else if (rev.length) playSuccess();
  };

  const present = (id: string) => {
    const e = evidence.find((x) => x.id === id);
    if (!e || p.presented.includes(id)) return;
    setShowEv(false);
    const presented = [...p.presented, id];
    // Dalil ko'rsatilgach ochiladigan faktlar (avval yopiq edi, endi ochiq); pul haqida — faqat so'ralsa
    const newly = meta.facts.filter((f) => f.id !== 's-pul' && !p.revealed.includes(f.id) && !factUnlocked(f, p.presented) && factUnlocked(f, presented));
    const reply = newly.find((f) => f.id === 's-sherik') ? `${e.reply} …${meta.facts.find((f) => f.id === 's-sherik')!.answer}` : e.reply;
    setP((x) => ({
      presented,
      silent: false,
      chat: [...x.chat, { q: `${e.title}: ${e.text}`, a: reply, light: 'green', ev: e.title.toLowerCase(), coach: 'Dalil ko‘rsatildi va bayonnomaga yoziladi.', law: 'JPK 103' }],
      revealed: [...new Set([...x.revealed, ...newly.map((f) => f.id), ...factsInReply(pid, reply, presented)])],
    }));
    playSuccess();
    // Dalil ko'rsatilganda: gumonlanuvchi sarosimaga tushadi, boshqalar esa eslab qoladi
    void speak(reply, pid, { interrupt: true, mood: pid === 'gumon' ? 'caught off guard, nervous, hesitant' : 'surprised, remembering' });
  };

  const questions = p.chat.filter((t) => !t.ev && !t.formal).length;
  const finish = () => {
    stopSpeaking();
    const missing = FORMAL_TOPICS.filter((t) => !askedIds.has(t.id));
    missing.forEach((t) =>
      addViolation({ id: `s5-${pid}-formal-${t.id}`, stage: 5, cost: 2, text: `${meta.role}: rasmiy savol berilmadi — «${t.label}». Bayonnomaning bu bandi bo‘sh qoladi.`, law: t.law })
    );
    if (missing.length) playError();
    setP(() => ({ finished: true }));
    saidaSay('So‘roq yakunlandi. Yakuniy savollarning javoblarini bayonnomaga yozing, so‘ng «Tekshirish»ni bosing.', 'news');
  };

  const found = meta.facts.filter((f) => p.revealed.includes(f.id));
  const lights = { green: 0, yellow: 0, red: 0 } as Record<string, number>;
  p.chat.filter((t) => !t.ev && !t.formal).forEach((t) => (lights[t.light] += 1));

  const chatPanel = (
    <>
            <div className="px-3 py-2 border-b border-white/10 flex items-center gap-2 text-white min-h-[40px]">
              <div className="flex flex-wrap items-center gap-1 min-w-0" title="Rasmiy savollarni o‘zingiz bering: advokat, til, kompyuter, alifbo — ko‘rsatuvdan oldin; xohish, tazyiq, qo‘shimcha — oxirida. Berilmagan har biri −2 ball.">
                <span className="text-[11px] font-bold uppercase tracking-wider text-white/50 mr-1">Rasmiy {askedIds.size}/{FORMAL_TOPICS.length}</span>
                {FORMAL_TOPICS.map((t, i) => (
                  <React.Fragment key={t.id}>
                    {i > 0 && FORMAL_TOPICS[i - 1].when !== t.when && <span className="w-px h-4 bg-white/15 mx-0.5" />}
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] border ${askedIds.has(t.id) ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-200' : p.finished ? 'border-rose-400/40 text-rose-200/80' : 'border-white/12 text-white/55'}`}>
                      {askedIds.has(t.id) && <CheckCircle2 className="w-3 h-3" />}
                      {t.label}
                    </span>
                  </React.Fragment>
                ))}
              </div>
              {p.silent && <span className="text-[11px] px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-200">ko‘rsatma berishdan bosh tortdi</span>}
              <span className="flex-1" />
              {!p.finished && <DemoSkip label="Demo: savollar" onClick={() => patch((r) => demoSection.s5Ask(r, pid))} />}
            </div>
            <div ref={setList} className="flex-1 overflow-y-auto overscroll-contain p-4 space-y-3" aria-live="polite">
              <div className="text-center text-[11.5px] text-white/45">Shaxs aniqlandi, huquqlar tushuntirildi{pid !== 'gumon' ? ', JK 238/240 bo‘yicha ogohlantirildi' : ', himoyachi ishtirokida'}.</div>
              {!p.narrative ? (
                <div className="flex flex-col items-center gap-2 py-6">
                  <p className="text-[13px] text-white/65 text-center max-w-sm">Avval shaxsga voqea haqida bilganlarini erkin hikoya qilishni taklif qiling, keyin aniqlashtiruvchi savollar bering.</p>
                  <button type="button" onClick={askNarrative} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-ds-accent text-[#04121A] font-bold text-sm cursor-pointer">
                    <Sparkles className="w-4 h-4" /> Erkin hikoya qilishni taklif qilish <span className="font-mono text-[11px]">JPK 101</span>
                  </button>
                </div>
              ) : (
                <div className="max-w-[88%] rounded-2xl rounded-tl-md bg-white/[0.07] px-3.5 py-2.5 text-[13.5px] text-white/90 leading-snug">
                  <div className="text-[10.5px] font-bold uppercase tracking-wider text-ds-accent mb-0.5">Erkin hikoya</div>
                  <SpokenText text={meta.narrative} /> <SpeakButton text={meta.narrative} role={pid} className="align-middle text-white" />
                  <ToDoc onClick={() => toDoc('korsatma', meta.narrative)} />
                </div>
              )}
              {p.chat.map((t, i) => (
                <div key={i} className="space-y-1.5">
                  <div className="ml-auto max-w-[88%] w-fit rounded-2xl rounded-tr-md bg-ds-primary px-3.5 py-2 text-[13.5px] text-white">
                    {t.ev && <FileSearch className="inline w-3.5 h-3.5 mr-1 -mt-0.5" />}
                    {t.q}
                  </div>
                  {!t.ev && (
                    <div className="flex justify-end items-center gap-1.5 text-[11px] text-white/55">
                      <span className={`w-2 h-2 rounded-full ${LIGHT_CLS[t.light]}`} /> {t.coach} {t.law && <span className="font-mono">{t.law}</span>}
                    </div>
                  )}
                  <div className="max-w-[88%] w-fit rounded-2xl rounded-tl-md bg-white/[0.07] px-3.5 py-2.5 text-[13.5px] text-white/90 leading-snug">
                    <SpokenText text={t.a} /> <SpeakButton text={t.a} role={pid} className="align-middle text-white" />
                    <ToDoc onClick={() => (t.formal ? toDoc(t.formal as FormalId, t.a) : t.ev ? toDoc('dalil', `Menga ${t.ev} ko‘rsatildi. Javobim: ${t.a}`) : toDoc('savollar', `Savol: ${t.q}\nJavob: ${t.a}`))} />
                  </div>
                </div>
              ))}
              {busy && (
                <div className="inline-flex items-center gap-2 px-3 py-2 rounded-2xl bg-white/[0.05] text-white/60 text-[12.5px]">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> javob bermoqda…
                </div>
              )}
            </div>
            {p.finished ? null : (
            <div className="border-t border-white/10 p-3 space-y-2">
              <AnimatePresence>
                {showEv && (
                  <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="grid sm:grid-cols-2 gap-1.5">
                    {evidence.length === 0 && <div className="text-[12.5px] text-white/55">Hozircha ko‘rsatish mumkin bo‘lgan dalil yo‘q — ekspertiza xulosalarini kuting.</div>}
                    {evidence.map((e) => (
                      <button
                        key={e.id}
                        type="button"
                        disabled={p.presented.includes(e.id)}
                        onClick={() => present(e.id)}
                        className="text-left rounded-xl border border-white/12 bg-white/[0.03] hover:border-ds-accent px-3 py-2 text-[12.5px] text-white/85 cursor-pointer disabled:opacity-40 disabled:cursor-default"
                      >
                        <b className="block text-white">{e.title}</b>
                        {e.text}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
              {voiceMode ? (
                <div className="flex items-center gap-3">
                {pid === 'gumon' && (
                  <button type="button" onClick={() => setShowEv((v) => !v)} disabled={!p.narrative} title="Dalil ko‘rsatish (JPK 103)" className="shrink-0 inline-flex items-center gap-1.5 h-11 px-3 rounded-xl border border-white/15 text-white/80 hover:text-white text-[13px] cursor-pointer disabled:opacity-40">
                    <FileSearch className="w-4 h-4" /> Dalil
                  </button>
                )}
                  {/* Ovozli rejim: mikrofon darajasi va holat */}
                  <div className="flex-1 min-w-0 flex items-center gap-3 h-14 rounded-2xl bg-white/[0.05] border border-white/12 px-3">
                    <span className="relative w-10 h-10 shrink-0 flex items-center justify-center">
                      <span
                        className={`absolute inset-0 rounded-full transition-transform duration-75 ${loop.state === 'hearing' ? 'bg-rose-500/35' : 'bg-cyan-400/20'}`}
                        style={{ transform: `scale(${micOff ? 1 : 1 + loop.level * 0.9})` }}
                      />
                      <span className={`relative w-9 h-9 rounded-full flex items-center justify-center ${micOff ? 'bg-white/10 text-white/50' : loop.state === 'hearing' ? 'bg-rose-500 text-white' : waiting || loop.state === 'busy' ? 'bg-white/15 text-white/70' : 'bg-cyan-400 text-[#04121A]'}`}>
                        {micOff ? <MicOff className="w-4 h-4" /> : loop.state === 'busy' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mic className="w-4 h-4" />}
                      </span>
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] font-semibold text-white">
                        {micOff
                          ? 'Mikrofon o‘chirilgan'
                          : loop.state === 'error'
                          ? loop.error || 'Mikrofon ishlamadi'
                          : loop.state === 'hearing'
                            ? 'Eshitilmoqda… gapni tugatsangiz, savol o‘zi yuboriladi'
                            : loop.state === 'busy'
                              ? 'Nutq matnga aylantirilmoqda…'
                              : busy
                                ? `${meta.short} o‘ylanmoqda…`
                                : answering
                                  ? `${meta.short} javob bermoqda — oxirigacha tinglang`
                                  : p.narrative
                                    ? 'Tinglayapman — savolingizni ayting'
                                    : 'Tinglayapman — erkin hikoya qilishni taklif qiling'}
                      </div>
                      <div className="text-[11.5px] text-white/50 truncate">{heard ? `Oxirgi savol: «${heard}»` : 'Mikrofonga aniq, oddiy tezlikda gapiring. Sukut 1,3 soniya — savol tugadi.'}</div>
                      {loop.error && loop.state !== 'error' && <div className="text-[11px] text-rose-300 truncate">{loop.error}</div>}
                    </div>
                  </div>
                  {answering && (
                    <button
                      type="button"
                      onClick={() => stopSpeaking()}
                      title="Javob ovozini o‘tkazib yuborish"
                      aria-label="Javob ovozini o‘tkazib yuborish"
                      className="shrink-0 w-11 h-11 rounded-xl border border-white/15 text-white/80 hover:text-white flex items-center justify-center cursor-pointer"
                    >
                      <SkipForward className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setMicOff((v) => !v)}
                    aria-pressed={micOff}
                    title={micOff ? 'Mikrofonni yoqish' : 'Mikrofonni o‘chirish'}
                    aria-label={micOff ? 'Mikrofonni yoqish' : 'Mikrofonni o‘chirish'}
                    className={`shrink-0 w-11 h-11 rounded-xl flex items-center justify-center cursor-pointer transition-colors ${micOff ? 'bg-rose-500 text-white' : 'border border-white/15 text-white/80 hover:text-white'}`}
                  >
                    {micOff ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setVoiceMode(false)}
                    title="Matnli rejimga o‘tish"
                    className="shrink-0 inline-flex items-center gap-1.5 h-11 px-3 rounded-xl border border-white/15 text-white/80 hover:text-white text-[13px] cursor-pointer"
                  >
                    <Keyboard className="w-4 h-4" /> Matn
                  </button>
                </div>
              ) : (
                <>
                  {p.narrative && !busy && (
                    <div className="flex gap-1.5 overflow-x-auto [scrollbar-width:none]" aria-label="Ochiq savol boshlanmalari">
                      {STARTERS.map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => {
                            // Savol boshlanmasini qo'yadi (oldingi boshlanma almashtiriladi, yozilgan matn saqlanadi) va maydonga fokus
                            setQ((x) => {
                              const rest = STARTERS.reduce((t, b) => (t.startsWith(b) ? t.slice(b.length) : t), x).trimStart();
                              return `${st} ${rest}`;
                            });
                            window.setTimeout(() => {
                              const el = document.getElementById(`q-${pid}`) as HTMLInputElement | null;
                              el?.focus();
                              el?.setSelectionRange(el.value.length, el.value.length);
                            }, 0);
                          }}
                          className="shrink-0 px-2.5 py-1 rounded-full border border-white/12 text-[11.5px] text-white/70 hover:text-white hover:border-ds-accent cursor-pointer"
                        >
                          {st}…
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="flex gap-2">
                {pid === 'gumon' && (
                  <button type="button" onClick={() => setShowEv((v) => !v)} disabled={!p.narrative} title="Dalil ko‘rsatish (JPK 103)" className="shrink-0 inline-flex items-center gap-1.5 h-11 px-3 rounded-xl border border-white/15 text-white/80 hover:text-white text-[13px] cursor-pointer disabled:opacity-40">
                    <FileSearch className="w-4 h-4" /> Dalil
                  </button>
                )}
                <label className="sr-only" htmlFor={`q-${pid}`}>Savol</label>
                <input
                  id={`q-${pid}`}
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && void ask()}
                  disabled={!p.narrative || busy}
                  placeholder={!p.narrative ? 'Avval erkin hikoyani oling' : answering ? 'Javob tugashini kuting…' : 'Savolingizni yozing…'}
                  className="flex-1 min-w-0 h-11 rounded-xl bg-white/[0.06] border border-white/12 px-3.5 text-[14px] text-white placeholder:text-white/35 focus:outline-none focus:border-ds-accent disabled:opacity-50"
                />
                <MicButton onText={(t) => setQ((x) => (x ? `${x} ${t}` : t))} disabled={!p.narrative || busy} label="Savolni ovoz bilan berish" className="w-11 h-11 rounded-xl border border-white/15 text-white/80 hover:text-white" />
                <button type="button" onClick={() => void ask()} disabled={!p.narrative || busy || queued || !q.trim()} aria-label="Yuborish" className="shrink-0 w-11 h-11 rounded-xl bg-ds-accent text-[#04121A] flex items-center justify-center cursor-pointer disabled:opacity-40">
                  <Send className="w-4 h-4" />
                </button>
                    {voiceOk && (
                      <button
                        type="button"
                        onClick={() => {
                          stopSpeaking();
                          setVoiceMode(true);
                        }}
                        title="Ovozli so‘roq: gapiring — javob ovoz bilan"
                        className="shrink-0 inline-flex items-center gap-1.5 h-11 px-3 rounded-xl bg-cyan-400/15 border border-cyan-300/40 text-cyan-100 hover:bg-cyan-400/25 text-[13px] font-semibold cursor-pointer"
                      >
                        <AudioLines className="w-4 h-4" /> Ovozli
                      </button>
                    )}
                  </div>
                </>
              )}
              {!voiceMode && answering && (
                <div className="flex items-center gap-2 text-[11.5px] text-white/55">
                  <span className="inline-flex gap-0.5 items-end h-3" aria-hidden="true">
                    {[0, 1, 2].map((k) => (
                      <span key={k} className="w-0.5 h-full bg-cyan-300 rounded-full animate-eq-bar" style={{ animationDelay: `${k * 0.12}s` }} />
                    ))}
                  </span>
                  {queued ? 'Savolingiz navbatda — javob tugashi bilan yuboriladi.' : `${meta.short} javob bermoqda — savolni yozib, yuborishingiz mumkin: javob tugagach ketadi.`}
                  <button type="button" onClick={() => stopSpeaking()} className="ml-auto inline-flex items-center gap-1 text-ds-accent hover:underline cursor-pointer">
                    <SkipForward className="w-3 h-3" /> O‘tkazish
                  </button>
                </div>
              )}
              {p.silent && (
                <button type="button" onClick={() => setP(() => ({ silent: false }))} className="text-[12px] text-ds-accent hover:underline cursor-pointer">
                  Tanaffus: gumon qilinuvchiga advokat bilan maslahatlashishga imkon berish (JPK 230)
                </button>
              )}
              {/* So'roqni yakunlash — savol maydoni ostida, holat bilan birga */}
              <div className="flex items-center gap-3 pt-2 border-t border-white/10">
                <div className="min-w-0 flex-1 text-[12px] leading-snug">
                  <div className="text-white/70">
                    Savollar: <b className={questions >= MIN_QUESTIONS ? 'text-emerald-300' : 'text-amber-300'}>{questions}</b>
                    {questions < MIN_QUESTIONS && <span className="text-white/45"> (kamida {MIN_QUESTIONS})</span>} · Rasmiy:{' '}
                    <b className={askedIds.size === FORMAL_TOPICS.length ? 'text-emerald-300' : 'text-amber-300'}>
                      {askedIds.size}/{FORMAL_TOPICS.length}
                    </b>
                  </div>
                  <div className="text-white/45 truncate">
                    {askedIds.size < FORMAL_TOPICS.length ? `Berilmagan rasmiy savol — har biri −2 ball` : 'Yakunlagach bayonnomani tekshirish ochiladi'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={finish}
                  disabled={questions < MIN_QUESTIONS}
                  title={questions < MIN_QUESTIONS ? `Kamida ${MIN_QUESTIONS} ta savol bering` : 'So‘roqni tugatish: bayonnomani tekshirish ochiladi'}
                  className="shrink-0 inline-flex items-center gap-2 px-4 h-10 rounded-xl bg-ds-primary hover:bg-ds-primary-hover text-white text-[13px] font-bold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <ShieldAlert className="w-4 h-4" /> So‘roqni yakunlash
                </button>
              </div>
            </div>
            )}
            {p.finished && (
              <div className="border-t border-white/10 px-3 py-2.5 flex items-center gap-2 text-[12.5px] text-emerald-200">
                <CheckCircle2 className="w-4 h-4 shrink-0" /> So‘roq yakunlandi — bayonnomani to‘ldirib, «Tekshirish»ni bosing.
              </div>
            )}
    </>
  );

  const dossier = (
    <section className="rounded-[24px] bg-ds-surface p-3 space-y-3" aria-label="Shaxs dosyesi">
      <div className="grid grid-cols-[128px_minmax(0,1fr)] gap-3 items-start">
        <PersonPortrait pid={pid} size="lg" speaking={speaking} editable />
        <div className="min-w-0 space-y-1.5 pt-0.5">
          <span className={`inline-block px-2 py-0.5 rounded-full text-[10.5px] font-bold uppercase tracking-wider ${pid === 'gumon' ? 'bg-rose-500/12 text-rose-500' : pid === 'jabrlanuvchi' ? 'bg-amber-500/12 text-amber-600' : 'bg-ds-primary/12 text-ds-primary'}`}>
            {meta.role}
          </span>
          <div className="text-[14px] font-bold text-ds-fg leading-tight">{meta.fio}</div>
          <div className="text-[11.5px] text-ds-muted leading-snug">{meta.born}</div>
          <div className="text-[11.5px] text-ds-muted leading-snug">{meta.work}</div>
          <div className="text-[11px] text-ds-muted font-mono">{`Huquqlar: JPK ${meta.rightsLaw}`}{pid === 'gumon' ? ' · himoyachi bilan' : ' · JK 238/240'}</div>
        </div>
      </div>
      {pid === 'gumon' && (
        <div className="flex items-center gap-2.5 rounded-2xl bg-ds-surface-2 px-2.5 py-2">
          <PersonPortrait pid="advokat" size="sm" />
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-wider text-ds-muted">Himoyachi</div>
            <div className="text-[12.5px] font-semibold text-ds-fg leading-tight truncate">{LAWYER.fio}</div>
            <div className="text-[11px] text-ds-muted truncate">{LAWYER.org} · order {LAWYER.order}</div>
          </div>
        </div>
      )}
      {(() => {
        const v = rapportOf(p, pid);
        const tone = v < 30 ? 'bg-rose-500' : v < 60 ? 'bg-amber-400' : 'bg-emerald-500';
        const label = p.silent ? 'Ko‘rsatma bermayapti' : v < 30 ? 'Yopiq — bosimni to‘xtating' : v < 60 ? 'Ehtiyotkor' : 'Ochiq — samarali muloqot';
        return (
          <div title="Ochiq savollar ishonchni oshiradi; yo‘naltiruvchi savol, bosim va tahdid — pasaytiradi">
            <div className="flex items-center justify-between text-[11.5px] mb-1">
              <span className="font-semibold text-ds-muted">Muloqot ishonchi</span>
              <span className="text-ds-fg font-semibold">{label}</span>
            </div>
            <div className="h-1.5 rounded-full bg-ds-border overflow-hidden">
              <motion.div className={`h-full ${tone}`} initial={false} animate={{ width: `${v}%` }} transition={{ duration: 0.5 }} />
            </div>
          </div>
        );
      })()}
    </section>
  );

  return (
    <div className="space-y-3">
      <section className="rounded-[28px] bg-ds-surface px-4 py-3 sm:px-5 flex flex-wrap items-center gap-3 ds-rise">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-ds-border text-sm text-ds-muted hover:text-ds-fg cursor-pointer">
          <ArrowLeft className="w-4 h-4" /> Doska
        </button>
        <PersonPortrait pid={pid} size="md" speaking={speaking} />
        <div className="min-w-0 mr-auto">
          <div className="text-[12px] font-bold uppercase tracking-wider text-ds-accent">{meta.role}</div>
          <div className="text-lg font-extrabold text-ds-fg leading-tight">{meta.fio}</div>
          <div className="text-[12.5px] text-ds-muted">
            {meta.born} · {meta.work}
          </div>
        </div>
        <div className="text-right text-[12.5px] text-ds-muted">
          So‘roq vaqti: <b className="text-ds-fg font-mono">{meta.time.start} — {meta.time.end}</b>
          {pid === 'gumon' && <div>Himoyachi: {LAWYER.fio}</div>}
        </div>
        {p.preDone && (
          <div className="flex items-center gap-3 text-[12.5px]">
            <span className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-xl bg-ds-surface-2 text-ds-fg font-semibold" title="Aniqlangan holatlar">
              <CircleDot className="w-3.5 h-3.5 text-ds-success" /> {found.length}/{meta.facts.length}
            </span>
            <span className="inline-flex items-center gap-2 px-2.5 h-8 rounded-xl bg-ds-surface-2 text-ds-fg" title="Savollar sifati: yo‘naltiruvchi −3, tahdid −10">
              <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" />{lights.green}</span>
              <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-400" />{lights.yellow}</span>
              <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-500" />{lights.red}</span>
            </span>
            {p.finished ? (
              <span className="inline-flex items-center gap-1.5 px-3 h-9 rounded-xl bg-ds-success/12 text-ds-success font-semibold"><CheckCircle2 className="w-4 h-4" /> So‘roq yakunlandi</span>
            ) : null}
          </div>
        )}
      </section>

      {!p.preDone ? (
        <section className="rounded-[28px] bg-ds-surface p-4 sm:p-5 space-y-4" aria-label="So‘roqqa tayyorgarlik">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-ds-fg">So‘roqqa tayyorgarlik</h2>
            <span className="flex-1" />
            <DemoSkip label="Demo: tayyorgarlik" onClick={() => patch((r) => demoSection.s5Pre(r, pid))} />
          </div>
          <div>
            <div className="text-[12px] font-bold uppercase tracking-wider text-ds-muted mb-2">Qayerda so‘roq qilasiz? <span className="font-mono normal-case">JPK 96</span></div>
            <div className="grid sm:grid-cols-3 gap-2">
              {meta.places.map((pl) => (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => setP(() => ({ place: pl.id }))}
                  aria-pressed={p.place === pl.id}
                  className={`text-left rounded-2xl border-2 p-3 text-[13.5px] cursor-pointer transition-colors ${p.place === pl.id ? 'border-ds-accent bg-ds-accent/10 text-ds-fg' : 'border-ds-border text-ds-fg hover:border-ds-border-strong'}`}
                >
                  {pl.title}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="text-[12px] font-bold uppercase tracking-wider text-ds-muted mb-2">So‘roqdan oldin nima qilasiz?</div>
            <div className="grid md:grid-cols-2 gap-2">
              {PRE_ACTIONS.map((a) => {
                const on = p.pre.includes(a.id);
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => togglePre(a.id)}
                    aria-pressed={on}
                    className={`flex items-start gap-2.5 text-left rounded-2xl border p-3 cursor-pointer transition-colors ${on ? 'border-ds-accent/60 bg-ds-accent/5' : 'border-ds-border hover:border-ds-border-strong'}`}
                  >
                    <span className={`mt-0.5 w-5 h-5 rounded-md border-2 shrink-0 flex items-center justify-center ${on ? 'bg-ds-accent border-ds-accent text-[#04121A]' : 'border-ds-border-strong'}`}>{on && <CheckCircle2 className="w-3.5 h-3.5" />}</span>
                    <span className="text-[13.5px] text-ds-fg leading-snug">{a.title}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex justify-end">
            <button type="button" onClick={startInterrogation} disabled={!p.place} className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-ds-primary hover:bg-ds-primary-hover text-white font-bold text-sm cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed">
              <MessageSquareText className="w-4 h-4" /> So‘roqni boshlash
            </button>
          </div>
        </section>
      ) : (
        <Stage5ProtocolEditor store={store} pid={pid} chat={chatPanel} dossier={dossier} finished={p.finished} insertRef={insertRef} />
      )}
    </div>
  );
};
