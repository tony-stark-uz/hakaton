// 5-bosqich: so'roq xonasi (bitta shaxs).
// 1) Tayyorgarlik: joy (JPK 96) va so'roqdan oldingi harakatlar (JPK 98–100, 111, 117, 230).
// 2) Erkin hikoya (JPK 101). 3) Erkin matnli savollar — AI rol o'ynaydi, oflayn dvigatel zaxirada;
//    yo'naltiruvchi savol (JPK 102) va tahdid (JPK 88) ball oladi. Gumon qilinuvchiga dalil ko'rsatish (JPK 103).
// 4) Yakunlash → bayonnoma (Stage5ProtocolEditor).
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, CheckCircle2, CircleDot, FileSearch, Loader2, MessageSquareText, Send, ShieldAlert, Sparkles, UserRound } from 'lucide-react';
import type { ChatTurn, PersonId, RouteStore, S5Person } from './routeStore';
import { LAWYER, MIN_QUESTIONS, PERSONS, PRE_ACTIONS } from './stage5Data';
import { availableEvidence, factUnlocked, gradeQuestion, narrativeFacts, offlineAnswer } from './stage5Engine';
import { useNow, saidaSay } from './expertiseClock';
import { DemoSkip } from './DemoSkip';
import { demoSection } from './demoAutopass';
import { playBlip, playError, playSuccess } from './sfx';
import { speak, stopSpeaking } from '../voice/voice';
import { MicButton, SpeakButton } from '../voice/VoiceUi';

const LIGHT_CLS: Record<string, string> = {
  green: 'bg-emerald-500',
  yellow: 'bg-amber-400',
  red: 'bg-rose-500',
};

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
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [p.chat.length, p.narrative, busy]);

  useEffect(() => () => stopSpeaking(), []);

  const askNarrative = () => {
    playBlip();
    void speak(meta.narrative, pid, { interrupt: true });
    setP((x) => ({ narrative: true, revealed: [...new Set([...x.revealed, ...narrativeFacts(pid)])] }));
  };

  const pushTurn = (turn: ChatTurn, revealed: string[], silent?: boolean) =>
    setP((x) => ({ chat: [...x.chat, turn], revealed: [...new Set([...x.revealed, ...revealed])], silent: silent ?? x.silent }));

  const ask = async () => {
    const text = q.trim();
    if (!text || busy) return;
    setQ('');
    setBusy(true);
    const local = gradeQuestion(pid, text, p);
    let turn: ChatTurn | null = null;
    let rev: string[] = [];
    let silent: boolean | undefined;
    try {
      const ctrl = new AbortController();
      const timer = window.setTimeout(() => ctrl.abort(), 12000);
      const res = await fetch('/api/route/interrogate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: ctrl.signal,
        body: JSON.stringify({
          engine: 'claude',
          role: meta.role,
          persona: meta.persona + (p.silent ? ' Hozir u ko‘rsatma berishdan bosh tortgan.' : ''),
          facts: [...(p.narrative ? [{ id: 'hikoya', answer: meta.narrative }] : []), ...meta.facts.map((f) => ({ id: f.id, answer: f.answer, locked: !factUnlocked(f, p.presented) }))],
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
    pushTurn(turn, rev, silent);
    void speak(turn.a, pid, { interrupt: true });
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
      revealed: [...new Set([...x.revealed, ...newly.map((f) => f.id)])],
    }));
    playSuccess();
    void speak(reply, pid, { interrupt: true });
  };

  const questions = p.chat.filter((t) => !t.ev).length;
  const finish = () => {
    setP(() => ({ finished: true }));
    try {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      /* e'tiborsiz */
    }
  };

  const found = meta.facts.filter((f) => p.revealed.includes(f.id));
  const lights = { green: 0, yellow: 0, red: 0 } as Record<string, number>;
  p.chat.filter((t) => !t.ev).forEach((t) => (lights[t.light] += 1));

  return (
    <div className="space-y-4">
      <section className="rounded-[28px] bg-ds-surface p-4 sm:p-5 flex flex-wrap items-center gap-3 ds-rise">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-ds-border text-sm text-ds-muted hover:text-ds-fg cursor-pointer">
          <ArrowLeft className="w-4 h-4" /> Doska
        </button>
        <span className="w-11 h-11 rounded-2xl bg-ds-primary/15 text-ds-primary flex items-center justify-center">
          <UserRound className="w-5 h-5" />
        </span>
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
        <div className="grid lg:grid-cols-[minmax(0,1fr)_300px] gap-4 items-start">
          <section data-theme="dark" className="rounded-[28px] bg-[#0B111C] border border-white/10 flex flex-col h-[min(72vh,720px)] min-h-[480px] overflow-hidden" aria-label="So‘roq">
            <div className="px-4 py-3 border-b border-white/10 flex items-center gap-2 text-white">
              <MessageSquareText className="w-4 h-4 text-ds-accent" />
              <span className="font-semibold text-sm">So‘roq · {meta.short}</span>
              {p.silent && <span className="ml-2 text-[11px] px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-200">ko‘rsatma berishdan bosh tortdi</span>}
              <span className="flex-1" />
              <DemoSkip label="Demo: savollar" onClick={() => patch((r) => demoSection.s5Ask(r, pid))} />
            </div>
            <div ref={listRef} className="flex-1 overflow-y-auto overscroll-contain p-4 space-y-3" aria-live="polite">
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
                  {meta.narrative} <SpeakButton text={meta.narrative} role={pid} className="align-middle text-white" />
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
                    {t.a} <SpeakButton text={t.a} role={pid} className="align-middle text-white" />
                  </div>
                </div>
              ))}
              {busy && (
                <div className="inline-flex items-center gap-2 px-3 py-2 rounded-2xl bg-white/[0.05] text-white/60 text-[12.5px]">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> javob bermoqda…
                </div>
              )}
            </div>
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
                  onKeyDown={(e) => e.key === 'Enter' && ask()}
                  disabled={!p.narrative || busy}
                  placeholder={p.narrative ? 'Savolingizni yozing…' : 'Avval erkin hikoyani oling'}
                  className="flex-1 min-w-0 h-11 rounded-xl bg-white/[0.06] border border-white/12 px-3.5 text-[14px] text-white placeholder:text-white/35 focus:outline-none focus:border-ds-accent disabled:opacity-50"
                />
                <MicButton onText={(t) => setQ((x) => (x ? `${x} ${t}` : t))} disabled={!p.narrative || busy} label="Savolni ovoz bilan berish" className="w-11 h-11 rounded-xl border border-white/15 text-white/80 hover:text-white" />
                <button type="button" onClick={ask} disabled={!p.narrative || busy || !q.trim()} aria-label="Yuborish" className="shrink-0 w-11 h-11 rounded-xl bg-ds-accent text-[#04121A] flex items-center justify-center cursor-pointer disabled:opacity-40">
                  <Send className="w-4 h-4" />
                </button>
              </div>
              {p.silent && (
                <button type="button" onClick={() => setP(() => ({ silent: false }))} className="text-[12px] text-ds-accent hover:underline cursor-pointer">
                  Tanaffus: gumon qilinuvchiga advokat bilan maslahatlashishga imkon berish (JPK 230)
                </button>
              )}
            </div>
          </section>

          <aside className="space-y-3 lg:sticky lg:top-4">
            <section className="rounded-[24px] bg-ds-surface p-3.5 space-y-2" aria-label="Aniqlangan holatlar">
              <div className="flex items-center justify-between">
                <div className="text-[12px] font-bold uppercase tracking-wider text-ds-muted">Aniqlangan holatlar</div>
                <span className="text-[12px] font-mono text-ds-muted">
                  {found.length}/{meta.facts.length}
                </span>
              </div>
              <ul className="space-y-1">
                {found.map((f) => (
                  <li key={f.id} className="flex items-start gap-1.5 text-[12.5px] text-ds-fg">
                    <CircleDot className="w-3.5 h-3.5 mt-0.5 text-ds-success shrink-0" /> {f.label}
                  </li>
                ))}
                {found.length < meta.facts.length && <li className="text-[12px] text-ds-muted">Yana {meta.facts.length - found.length} ta muhim holat bor — ochiq savollar bering.</li>}
              </ul>
            </section>
            <section className="rounded-[24px] bg-ds-surface p-3.5 space-y-1.5 text-[12.5px]" aria-label="Savollar sifati">
              <div className="text-[12px] font-bold uppercase tracking-wider text-ds-muted">Savollar</div>
              <div className="flex gap-3 text-ds-fg">
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> {lights.green}</span>
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> {lights.yellow}</span>
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> {lights.red}</span>
              </div>
              <p className="text-ds-muted leading-snug">Yo‘naltiruvchi savol −3, tahdid yoki bosim −10. Tergovchining har bir savoli bayonnomaga yoziladi (JPK 106).</p>
            </section>
            <button
              type="button"
              onClick={finish}
              disabled={questions < MIN_QUESTIONS}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-ds-primary hover:bg-ds-primary-hover text-white font-bold text-sm cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <ShieldAlert className="w-4 h-4" /> So‘roqni yakunlash
            </button>
            {questions < MIN_QUESTIONS && <p className="text-[12px] text-ds-muted text-center">Kamida {MIN_QUESTIONS} ta savol bering.</p>}
          </aside>
        </div>
      )}
    </div>
  );
};
