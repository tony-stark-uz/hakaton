// Tanlov kartalari uchun ikonka-plitka (Lucide, yagona ikonka tizimi).
// Tinch holatda — yumshoq rangli "shisha", tanlanganda — ko'k→siyan gradient va nur.
import React from 'react';
import type { LucideIcon } from 'lucide-react';

export type IconTone = 'primary' | 'accent' | 'danger' | 'violet' | 'warning' | 'success';

const TONES: Record<IconTone, string> = {
  primary: 'bg-ds-primary/12 text-blue-300 light:text-blue-600 ring-ds-primary/25',
  accent: 'bg-ds-accent/10 text-ds-accent ring-ds-accent/25',
  danger: 'bg-ds-danger/12 text-rose-300 light:text-rose-600 ring-ds-danger/25',
  violet: 'bg-ds-accent-2/15 text-violet-300 light:text-violet-600 ring-ds-accent-2/30',
  warning: 'bg-ds-warning/12 text-amber-300 light:text-amber-600 ring-ds-warning/25',
  success: 'bg-ds-success/12 text-emerald-300 light:text-emerald-600 ring-ds-success/25',
};

export const ChoiceIcon: React.FC<{
  icon: LucideIcon;
  active?: boolean;
  tone?: IconTone;
  size?: 'sm' | 'md';
}> = ({ icon: Icon, active = false, tone = 'primary', size = 'md' }) => {
  const box = size === 'sm' ? 'w-9 h-9 rounded-xl' : 'w-11 h-11 rounded-2xl';
  const glyph = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';
  return (
    <span
      aria-hidden="true"
      className={`relative shrink-0 inline-flex items-center justify-center ring-1 transition-[color,background-color,border-color,box-shadow,transform,opacity] duration-300 group-hover:scale-105 group-hover:-rotate-3 ${box} ${
        active
          ? 'bg-gradient-to-br from-ds-primary via-[#3B82F6] to-ds-accent text-white ring-white/20 shadow-[0_8px_22px_-8px_rgba(0,194,255,0.75)]'
          : TONES[tone]
      }`}
    >
      {active && <span className={`absolute inset-0 ${box} bg-white/15 blur-[1px] opacity-0 group-hover:opacity-100 transition-opacity`} />}
      <Icon className={`relative ${glyph}`} strokeWidth={1.9} />
    </span>
  );
};
