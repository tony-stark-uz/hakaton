// AI Prokuror Saida — yo'lboshchi, hamroh va ustoz. Ekran burchagida suzib yuradi;
// bosilsa panel ochiladi: joriy bosqich vazifasi, tayyor maslahatlar va AI-chat.
// AI server (/api/mentor) bo'lmasa — oflayn maslahatlar ishlaydi. Saida yo'naltiradi, tayyor javob bermaydi.
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Lightbulb, Send, X } from 'lucide-react';
import { SaidaAvatar } from './SaidaAvatar';
import { speak } from '../voice/voice';
import { MicButton, SpeakButton, SpokenText } from '../voice/VoiceUi';
import { SAIDA_GREETING, SAIDA_NAME, mentorStage, offlineAnswer } from './mentorData';
import type { RouteViolation } from '../route/routeStore';

interface Msg {
  id: number;
  who: 'saida' | 'me';
  text: string;
  tone?: 'warn' | 'task' | 'news';
}

let seq = 0;
const msg = (who: Msg['who'], text: string, tone?: Msg['tone']): Msg => ({ id: ++seq, who, text, tone });

export const SaidaMentor: React.FC<{
  /** 0 — jinoyatni tanlash ekrani */
  stage: number;
  stageTitle: string;
  violations?: RouteViolation[];
  /** AI uchun qisqa kontekst (ish faktlari) */
  facts?: string[];
}> = ({ stage, stageTitle, violations = [], facts = [] }) => {
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(1);
  const [msgs, setMsgs] = useState<Msg[]>(() => [msg('saida', SAIDA_GREETING)]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [online, setOnline] = useState<boolean | null>(null);
  // Yopiq panelda qisqa bulutcha (yangi xabar)
  const [peek, setPeek] = useState<string | null>(null);
  const peekTimer = useRef<number | undefined>(undefined);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const info = mentorStage(stage);

  // Bosqich o'zgarganda — yangi vazifa
  const lastStage = useRef<number | null>(null);
  useEffect(() => {
    if (lastStage.current === stage) return;
    lastStage.current = stage;
    setMsgs((m) => [...m, msg('saida', `${stage > 0 ? `${stage}-bosqich · ${stageTitle}. ` : ''}${info.task}`, 'task')]);
    setUnread((n) => n + 1);
  }, [stage, stageTitle, info.task]);

  // Yangi (jonli) xato — Saida izohi
  const seen = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!seen.current) {
      seen.current = new Set(violations.map((v) => v.id));
      return;
    }
    const fresh = violations.filter((v) => !seen.current!.has(v.id));
    fresh.forEach((v) => seen.current!.add(v.id));
    const live = fresh.filter((v) => !v.silent);
    if (!live.length) return;
    setMsgs((m) => [
      ...m,
      ...live.map((v) => msg('saida', `${v.text} (${v.law}). O‘ylab ko‘ring: bu xatoni qanday oldini olish mumkin edi? Savol bo‘lsa — yozing.`, 'warn')),
    ]);
    if (!open) setUnread((n) => n + live.length);
  }, [violations, open]);

  // Ilovaning boshqa qismlari Saida orqali xabar beradi (masalan, ekspertiza xulosasi keldi)
  useEffect(() => {
    const onSay = (e: Event) => {
      const d = (e as CustomEvent<{ text: string; tone?: Msg['tone'] }>).detail;
      if (!d?.text) return;
      setMsgs((m) => [...m, msg('saida', d.text, d.tone)]);
      setUnread((n) => n + 1);
      if (d.tone === 'news') {
        setPeek(d.text.split('.')[0] + '!');
        window.clearTimeout(peekTimer.current);
        peekTimer.current = window.setTimeout(() => setPeek(null), 7000);
      }
    };
    window.addEventListener('saida-say', onSay);
    return () => window.removeEventListener('saida-say', onSay);
  }, []);

  // AI holati: panel birinchi ochilganda bir marta tekshiriladi
  useEffect(() => {
    if (!open || online !== null) return;
    let alive = true;
    fetch('/api/ai/engines')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => alive && setOnline(Boolean(d && (d.claude || d.gemini))))
      .catch(() => alive && setOnline(false));
    return () => {
      alive = false;
    };
  }, [open, online]);

  useEffect(() => {
    if (!open) return;
    setUnread(0);
    const el = listRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [open, msgs.length, busy]);

  // Esc yoki panel/tugmadan tashqariga bosish — panel yopiladi
  const rootRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown, true);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown, true);
    };
  }, [open]);

  const ask = async (question: string, preset?: string) => {
    const q = question.trim();
    if (!q || busy) return;
    setMsgs((m) => [...m, msg('me', q)]);
    setInput('');
    if (preset) {
      setMsgs((m) => [...m, msg('saida', preset)]);
      void speak(preset, 'saida', { interrupt: true });
      return;
    }
    if (online === false) {
      const a = offlineAnswer(stage, q);
      setMsgs((m) => [...m, msg('saida', a)]);
      void speak(a, 'saida', { interrupt: true });
      return;
    }
    setBusy(true);
    try {
      const ctrl = new AbortController();
      const t = window.setTimeout(() => ctrl.abort(), 12000);
      const history = msgs.slice(-6).map((m) => `${m.who === 'me' ? 'Talaba' : 'Saida'}: ${m.text}`);
      const res = await fetch('/api/mentor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: ctrl.signal,
        body: JSON.stringify({ engine: 'claude', stage, stageTitle, task: info.task, facts, history, question: q }),
      });
      window.clearTimeout(t);
      const data = await res.json();
      if (!res.ok || data.useFallback || !data.reply) throw new Error('fallback');
      setOnline(true);
      setMsgs((m) => [...m, msg('saida', String(data.reply))]);
      void speak(String(data.reply), 'saida', { interrupt: true });
    } catch {
      setOnline(false);
      const a = offlineAnswer(stage, q);
      setMsgs((m) => [...m, msg('saida', a)]);
      void speak(a, 'saida', { interrupt: true });
    }
    setBusy(false);
  };

  const ui = (
    <div ref={rootRef} data-theme="dark" className="fixed bottom-4 right-3 sm:bottom-20 sm:right-5 z-[75] flex flex-col items-end gap-3 pointer-events-none">
      <AnimatePresence>
        {open && (
          <motion.section
            key="panel"
            role="dialog"
            aria-label={SAIDA_NAME}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97, transition: { duration: 0.16 } }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            style={{ transformOrigin: 'bottom right' }}
            className="pointer-events-auto w-[min(380px,calc(100vw-2.5rem))] h-[min(560px,calc(100vh-7rem))] flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#0B1A1F]/95 backdrop-blur-xl shadow-[0_24px_60px_-12px_rgba(0,0,0,0.6)] text-slate-100"
          >
            {/* Sarlavha */}
            <header className="flex items-center gap-3 px-4 py-3 border-b border-white/10 bg-[linear-gradient(120deg,rgba(29,75,68,0.55),rgba(11,26,31,0))]">
              <SaidaAvatar size={40} />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold leading-tight">{SAIDA_NAME}</div>
                <div className="text-xs text-slate-400 flex items-center gap-1.5">
                  <span className={`w-1.5 h-1.5 rounded-full ${online === false ? 'bg-amber-400' : 'bg-emerald-400'}`} />
                  {online === false ? 'Oflayn maslahatlar' : 'Ustoz · nazoratchi prokuror'}
                </div>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Yopish" className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer transition-colors">
                <X className="w-4 h-4" />
              </button>
            </header>

            {/* Xabarlar */}
            <div ref={listRef} className="flex-1 overflow-y-auto overscroll-contain px-3 py-3 space-y-2" aria-live="polite">
              {msgs.map((m) =>
                m.who === 'me' ? (
                  <div key={m.id} className="flex justify-end">
                    <div className="max-w-[82%] rounded-2xl rounded-br-md bg-[#2563EB] px-3 py-1.5 text-[13px] leading-snug">{m.text}</div>
                  </div>
                ) : (
                  <div key={m.id} className="flex items-end gap-2">
                    <SaidaAvatar size={22} ring={false} className="shrink-0" />
                    <div
                      className={`max-w-[85%] rounded-2xl rounded-bl-md px-3 py-1.5 text-[13px] leading-snug ${
                        m.tone === 'warn'
                          ? 'bg-rose-500/12 border border-rose-400/30 text-rose-50'
                          : m.tone === 'news'
                            ? 'bg-emerald-500/12 border border-emerald-400/35'
                          : m.tone === 'task'
                            ? 'bg-[#C9A24A]/12 border border-[#C9A24A]/35'
                            : 'bg-white/8 border border-white/5'
                      }`}
                    >
                      {m.tone === 'task' && <div className="text-xs font-mono uppercase tracking-wider text-[#E2C77A] mb-0.5">Vazifa</div>}
                      {m.tone === 'warn' && <div className="text-xs font-mono uppercase tracking-wider text-rose-300 mb-0.5">Xato bo‘ldi</div>}
                      {m.tone === 'news' && <div className="text-xs font-mono uppercase tracking-wider text-emerald-300 mb-0.5">Yangi xabar</div>}
                      <SpokenText text={m.text} /> <SpeakButton text={m.text} role="saida" className="align-middle text-slate-200" />
                    </div>
                  </div>
                )
              )}
              {busy && (
                <div className="flex items-end gap-2">
                  <SaidaAvatar size={22} ring={false} className="shrink-0" />
                  <div className="rounded-2xl rounded-bl-md bg-white/8 px-3 py-2.5 flex gap-1" aria-label="Yozmoqda">
                    {[0, 1, 2].map((k) => (
                      <motion.span key={k} className="w-1.5 h-1.5 rounded-full bg-slate-400" animate={{ y: [0, -3, 0], opacity: [0.4, 1, 0.4] }} transition={{ duration: 0.8, repeat: Infinity, delay: k * 0.15 }} />
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Tayyor maslahatlar */}
            {info.hints.length > 0 && (
              <div className="px-3 pt-2 flex gap-1.5 overflow-x-auto [scrollbar-width:none]">
                {info.hints.map((h) => (
                  <button
                    key={h.q}
                    type="button"
                    onClick={() => ask(h.q, h.a)}
                    disabled={busy}
                    className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#C9A24A]/35 bg-[#C9A24A]/10 text-xs text-[#F1DFA6] hover:bg-[#C9A24A]/20 cursor-pointer disabled:opacity-50 transition-colors"
                  >
                    <Lightbulb className="w-3 h-3" /> {h.q}
                  </button>
                ))}
              </div>
            )}

            {/* Savol */}
            <form
              className="p-3 flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void ask(input);
              }}
            >
              <input
                ref={inputRef}
                name="saida-question"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Saidaga savol bering…"
                autoComplete="off"
                className="flex-1 min-w-0 h-10 px-3.5 rounded-full bg-white/8 border border-white/10 text-[13px] text-white placeholder:text-slate-500 outline-none focus:border-[#C9A24A]/60"
              />
              <MicButton onText={(t) => setInput((x) => (x ? `${x} ${t}` : t))} disabled={busy} label="Saidaga ovoz bilan savol berish" className="w-10 h-10 rounded-full border border-white/15 text-slate-200 hover:text-white" />
              <button
                type="submit"
                disabled={!input.trim() || busy}
                aria-label="Yuborish"
                className="w-10 h-10 shrink-0 rounded-full bg-gradient-to-br from-[#C9A24A] to-[#E2C77A] text-[#1A1405] flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-opacity"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Yangi xabar bulutchasi */}
      <AnimatePresence>
        {peek && !open && (
          <motion.button
            type="button"
            key="peek"
            onClick={() => {
              setPeek(null);
              setOpen(true);
            }}
            initial={{ opacity: 0, y: 10, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.95, transition: { duration: 0.15 } }}
            transition={{ type: 'spring', stiffness: 380, damping: 24 }}
            style={{ transformOrigin: 'bottom right' }}
            className="pointer-events-auto max-w-[260px] text-left rounded-2xl rounded-br-md border border-emerald-400/40 bg-[#0B1A1F]/95 backdrop-blur-xl px-3.5 py-2.5 shadow-[0_12px_30px_-8px_rgba(16,185,129,0.45)] cursor-pointer"
          >
            <div className="text-xs font-mono uppercase tracking-wider text-emerald-300">📬 Saida</div>
            <div className="text-[13px] leading-snug text-white">{peek}</div>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Suzuvchi tugma */}
      <motion.button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          window.setTimeout(() => inputRef.current?.focus(), 250);
        }}
        aria-label={open ? `${SAIDA_NAME} — yopish` : `${SAIDA_NAME} — ustozdan yordam`}
        aria-expanded={open}
        title={SAIDA_NAME}
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.95 }}
        className="pointer-events-auto relative rounded-full shadow-[0_10px_30px_-6px_rgba(0,0,0,0.55)] cursor-pointer"
      >
        {!open && unread > 0 && (
          <motion.span
            aria-hidden="true"
            className="absolute inset-0 rounded-full border-2 border-[#E2C77A]"
            animate={{ scale: [1, 1.35], opacity: [0.7, 0] }}
            transition={{ duration: 1.8, repeat: Infinity }}
          />
        )}
        <span className="block max-sm:[&>*]:!w-12 max-sm:[&>*]:!h-12">
          <SaidaAvatar size={60} />
        </span>
        <span className="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-400 border-2 border-[#0B1A1F]" aria-hidden="true" />
        {!open && unread > 0 && (
          <span className="absolute -top-1 -left-1 min-w-5 h-5 px-1 rounded-full bg-rose-500 text-white text-[11px] font-bold flex items-center justify-center border-2 border-[#0B1A1F]">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </motion.button>
    </div>
  );

  return createPortal(ui, document.body);
};

export default SaidaMentor;
