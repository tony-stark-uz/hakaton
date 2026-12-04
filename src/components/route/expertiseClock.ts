// Ekspertiza xulosalari "o'yin vaqti"da keladi: 1 kun = DAY_MS (20 s). Har bir tur o'z muddatida.
import { useEffect, useState } from 'react';
import type { ExpertiseId, RouteState } from './routeStore';
import { DAY_MS, EXPERTISES } from './stage3Data';
import { assignedTypes } from './stage3Qaror';

export interface Arrival {
  type: ExpertiseId;
  title: string;
  days: number;
  /** Kelish vaqti (ms) */
  at: number;
  arrived: boolean;
  /** 0..1 */
  progress: number;
  /** Qolgan o'yin kunlari (yuqoriga yaxlitlangan) */
  daysLeft: number;
  /** Qolgan real vaqt (ms) */
  msLeft: number;
}

export function arrivals(route: RouteState, now: number): Arrival[] {
  const sent = route.s3.sentAt;
  if (!sent) return [];
  return assignedTypes(route)
    .map((type) => {
      const meta = EXPERTISES.find((e) => e.id === type)!;
      const total = meta.days * DAY_MS;
      const at = sent + total;
      const msLeft = Math.max(0, at - now);
      return {
        type,
        title: meta.title,
        days: meta.days,
        at,
        arrived: msLeft === 0,
        progress: Math.min(1, (now - sent) / total),
        daysLeft: Math.ceil(msLeft / DAY_MS),
        msLeft,
      };
    })
    .sort((a, b) => a.at - b.at);
}

/** Har soniyada yangilanadigan joriy vaqt (faqat kerak bo'lganda) */
export function useNow(active: boolean, every = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), every);
    return () => window.clearInterval(id);
  }, [active, every]);
  return now;
}

export const mmss = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** Saida chatiga xabar yuborish (SaidaMentor tinglaydi) */
export function saidaSay(text: string, tone?: 'warn' | 'task' | 'news') {
  window.dispatchEvent(new CustomEvent('saida-say', { detail: { text, tone } }));
}
