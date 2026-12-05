// Protsessual hujjatlar uchun umumiy dvigatel (2–6-bosqichlar):
// - tekshiruvlar ro'yxatini bajarish va ball hisoblash (muhim tekshiruv vazni 2; qabul — ≥70% va muhim kamchilik yo'q);
// - F.I.Sh.dan «I.O.Familiya» ko'rinishidagi imzo;
// - A4 varaqni panel kengligiga moslash (zoom).
// Har bir bosqich o'z tekshiruvlari va namunasini yozadi, hisoblash qoidasi esa faqat shu yerda.
import { useEffect, useState } from 'react';
import { ACCEPT_THRESHOLD, analyse, type CheckFn, type NormDoc } from '../../utils/practiceEngine';

export interface DocCheck<F extends string = string> {
  id: string;
  label: string;
  norm: string;
  critical?: boolean;
  fields: F[];
  test: CheckFn;
  /** Har bir maydon alohida shu testdan o'tishi kerak */
  each?: boolean;
  /** Maydonlarni xom holda ko'radigan tekshiruv (masalan, ikki maydonni solishtirish) */
  testFields?: (f: Partial<Record<F, string>>) => boolean;
}

export interface DocOutcome<F extends string = string> {
  id: string;
  label: string;
  norm: string;
  critical: boolean;
  passed: boolean;
  fields: F[];
}

export interface DocReport<F extends string = string> {
  score: number;
  outcomes: DocOutcome<F>[];
  /** O'tgan tekshiruvlar soni */
  passed: number;
  total: number;
  criticalMissing: DocOutcome<F>[];
  accepted: boolean;
}

/** Tekshiruvlarni bajaradi. Bir xil maydonlar to'plami bir marta tahlil qilinadi. */
export function runDocChecks<F extends string>(fields: Partial<Record<F, string>>, checks: DocCheck<F>[]): DocReport<F> {
  const cache = new Map<string, NormDoc>();
  const doc = (ids: F[]) => {
    const k = ids.join('+');
    if (!cache.has(k)) cache.set(k, analyse(ids.map((i) => fields[i] ?? '').join(' \n ')));
    return cache.get(k)!;
  };
  let got = 0;
  let max = 0;
  const outcomes = checks.map((c) => {
    let passed = false;
    try {
      passed = c.testFields ? c.testFields(fields) : c.each ? c.fields.every((f) => c.test(doc([f]))) : c.test(doc(c.fields));
    } catch {
      passed = false;
    }
    const w = c.critical ? 2 : 1;
    max += w;
    if (passed) got += w;
    return { id: c.id, label: c.label, norm: c.norm, critical: Boolean(c.critical), passed, fields: c.fields };
  });
  const score = max ? Math.round((got / max) * 100) : 0;
  const criticalMissing = outcomes.filter((o) => o.critical && !o.passed);
  return {
    score,
    outcomes,
    passed: outcomes.filter((o) => o.passed).length,
    total: outcomes.length,
    criticalMissing,
    accepted: score >= ACCEPT_THRESHOLD && criticalMissing.length === 0,
  };
}

/** «Qodirov Temur Baxromovich» → «T.B.Qodirov» (hujjat imzosi uchun) */
export function initials(fio: string): string {
  const [last, first, mid] = fio.trim().split(/\s+/);
  if (!last) return '';
  return `${first ? first[0] + '.' : ''}${mid ? mid[0] + '.' : ''}${last}`;
}

const A4_PX = (210 / 25.4) * 96;

/** A4 varaqni o'rab turgan blok kengligiga moslash: [ref o'rnatuvchi, zoom] */
export function useA4Zoom(): [(el: HTMLDivElement | null) => void, number] {
  const [wrap, setWrap] = useState<HTMLDivElement | null>(null);
  const [zoom, setZoom] = useState(1);
  useEffect(() => {
    if (!wrap || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([e]) => setZoom(Math.min(1, e.contentRect.width / (A4_PX + 8))));
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [wrap]);
  return [setWrap, zoom];
}
