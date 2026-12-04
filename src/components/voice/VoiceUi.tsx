// Ovoz tugmalari: karnay (o'qib berish), mikrofon (ovozli kiritish), avto-ovoz almashtirgichi, blankaga diktovka.
// Server ovozni qo'llamasa (kalit yo'q) — tugmalar ko'rinmaydi, ilova avvalgidek ishlaydi.
import React, { useState } from 'react';
import { Loader2, Mic, MicOff, Square, Volume2, VolumeX } from 'lucide-react';
import { insertIntoLastField, setAutoVoice, speak, stopSpeaking, useDictation, useSpokenProgress, useVoice, type VoiceRole } from './voice';

/**
 * Ovoz bilan sinxron matn: so'zlar ovoz ijrosiga mos ravishda ochiladi.
 * Ovoz yo'q yoki tugagan bo'lsa — matn darhol to'liq. Qolgan so'zlar shaffof turadi (joy oldindan band, sakramaydi).
 */
export const SpokenText: React.FC<{ text: string; className?: string }> = ({ text, className }) => {
  const p = useSpokenProgress(text);
  if (p === null) return <span className={className}>{text}</span>;
  if (p < 0)
    return (
      <span className={className} aria-label="Gapirmoqda">
        <span className="inline-flex gap-1 align-middle py-1" aria-hidden="true">
          {[0, 1, 2].map((k) => (
            <span key={k} className="w-1.5 h-1.5 rounded-full bg-current opacity-50 animate-bounce" style={{ animationDelay: `${k * 0.15}s` }} />
          ))}
        </span>
      </span>
    );
  // Belgilar ulushi bo'yicha (uzun so'z uzoqroq aytiladi), so'z oxirigacha kesiladi.
  // Ovoz oxirida kichik sukut bo'ladi — ulushni biroz oldinga suramiz.
  let cut = Math.round(text.length * Math.min(1, p * 1.08 + 0.02));
  const sp = text.indexOf(' ', cut);
  cut = cut === 0 ? 0 : sp === -1 ? text.length : sp;
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.slice(0, cut)}
        <span className="opacity-0">{text.slice(cut)}</span>
      </span>
    </span>
  );
};

/** Bitta xabarni ovozlashtirish */
export const SpeakButton: React.FC<{ text: string; role: VoiceRole; className?: string }> = ({ text, role, className = '' }) => {
  const { available, speaking } = useVoice();
  if (!available) return null;
  return (
    <button
      type="button"
      onClick={() => (speaking ? stopSpeaking() : speak(text, role, { force: true, interrupt: true }))}
      aria-label={speaking ? 'Ovozni to‘xtatish' : 'Ovozli eshitish'}
      title={speaking ? 'To‘xtatish' : 'Eshitish'}
      className={`inline-flex items-center justify-center w-6 h-6 rounded-full opacity-60 hover:opacity-100 cursor-pointer transition-opacity ${className}`}
    >
      {speaking ? <Square className="w-3 h-3" /> : <Volume2 className="w-3.5 h-3.5" />}
    </button>
  );
};

/** Mikrofon: gapiring → matn onText ga beriladi */
export const MicButton: React.FC<{ onText: (t: string) => void; disabled?: boolean; className?: string; label?: string }> = ({ onText, disabled, className = '', label = 'Ovoz bilan kiritish' }) => {
  const { available } = useVoice();
  const { state, error, toggle } = useDictation(onText);
  if (!available) return null;
  const rec = state === 'recording';
  return (
    <span className="relative inline-flex">
      <button
        type="button"
        onClick={toggle}
        disabled={disabled || state === 'busy'}
        aria-label={rec ? 'Yozishni tugatish' : label}
        aria-pressed={rec}
        title={rec ? 'Tugatish — matnga aylantiriladi' : error || label}
        className={`inline-flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-default transition-colors ${rec ? 'bg-rose-500 text-white animate-pulse' : state === 'error' ? 'text-amber-400' : ''} ${className}`}
      >
        {state === 'busy' ? <Loader2 className="w-4 h-4 animate-spin" /> : state === 'error' ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
      </button>
    </span>
  );
};

/** Sarlavhadagi avto-ovoz almashtirgichi */
export const VoiceToggle: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { available, auto } = useVoice();
  if (!available) return null;
  return (
    <button
      type="button"
      onClick={() => setAutoVoice(!auto)}
      aria-pressed={auto}
      aria-label={auto ? 'Ovozli o‘qishni o‘chirish' : 'Ovozli o‘qishni yoqish'}
      title={auto ? 'O‘zbekcha ovoz: yoqilgan' : 'O‘zbekcha ovoz: o‘chirilgan'}
      className={`inline-flex items-center gap-1.5 h-9 px-2.5 rounded-lg border text-[12px] font-semibold cursor-pointer transition-colors ${auto ? 'border-ds-accent/50 text-ds-accent bg-ds-accent/10' : 'border-ds-border text-ds-muted hover:text-ds-fg'} ${className}`}
    >
      {auto ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />} Ovoz
    </button>
  );
};

/** Blankaga diktovka: avval maydonni bosing, keyin gapiring */
export const DictateButton: React.FC = () => {
  const { available } = useVoice();
  const [hint, setHint] = useState('');
  const { state, error, toggle } = useDictation((t) => {
    if (!insertIntoLastField(t)) setHint('Avval blankadagi maydonni bosing');
    else setHint('');
  });
  if (!available) return null;
  const rec = state === 'recording';
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={toggle}
      disabled={state === 'busy'}
      aria-pressed={rec}
      title={hint || error || 'Diktovka: maydonni tanlang va gapiring'}
      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-sm font-semibold cursor-pointer disabled:opacity-60 transition-colors ${rec ? 'border-rose-500 bg-rose-500 text-white animate-pulse' : 'border-ds-border-strong text-ds-fg hover:bg-ds-surface-2'}`}
    >
      {state === 'busy' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mic className="w-4 h-4" />}
      {rec ? 'Tugatish' : 'Diktovka'}
    </button>
  );
};
