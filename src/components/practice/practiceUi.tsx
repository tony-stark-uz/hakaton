import React from 'react';
import type { PracticeDocState } from './practiceStore';
import { analyse } from '../../utils/practiceEngine';

export const ScoreRing: React.FC<{ value: number; size?: number; stroke?: number; tone?: 'light' | 'dark' }> = ({
  value,
  size = 64,
  stroke = 6,
  tone = 'light',
}) => {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));
  const color = v >= 70 ? '#059669' : v >= 45 ? '#D97706' : '#DC2626';
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={tone === 'dark' ? 'rgba(255,255,255,0.15)' : '#E2E8F0'} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (c * v) / 100}
          style={{ transition: 'stroke-dashoffset 400ms ease' }}
        />
      </svg>
      <span
        className={`absolute inset-0 flex items-center justify-center font-mono font-bold tabular-nums ${
          tone === 'dark' ? 'text-white' : 'text-ds-fg'
        }`}
        style={{ fontSize: size * 0.24 }}
      >
        {v}%
      </span>
    </div>
  );
};

export type DocStatus = 'empty' | 'draft' | 'returned' | 'accepted';

export function docStatus(doc?: PracticeDocState): DocStatus {
  if (!doc || !doc.text?.trim()) return 'empty';
  if (doc.submittedAt) return doc.accepted ? 'accepted' : 'returned';
  return 'draft';
}

export const StatusChip: React.FC<{ doc?: PracticeDocState }> = ({ doc }) => {
  const status = docStatus(doc);
  if (status === 'empty')
    return <span className="text-[11px] px-2 py-0.5 rounded-md bg-ds-border-strong/70 text-ds-muted">Yozilmagan</span>;
  if (status === 'draft')
    return (
      <span className="text-[11px] px-2 py-0.5 rounded-md bg-ds-warning/10 text-ds-warning">
        Qoralama · {analyse(doc!.text).words} so‘z
      </span>
    );
  if (status === 'returned')
    return (
      <span className="text-[11px] px-2 py-0.5 rounded-md bg-ds-danger/10 text-ds-danger">
        Qaytarildi · {doc!.score}%
      </span>
    );
  return (
    <span className="text-[11px] px-2 py-0.5 rounded-md bg-ds-success/10 text-ds-success">
      Qabul qilindi · {doc!.score}%
    </span>
  );
};

export function formatDateTime(ts?: number): string {
  if (!ts) return '—';
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
