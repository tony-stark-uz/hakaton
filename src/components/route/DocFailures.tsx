// Hujjat tekshiruvi natijasi: qaytarilgan hujjatdagi kamchiliklar ro'yxati (2–6-bosqich ish stollari uchun umumiy).
// Muhimlari birinchi; dastlab 4 tasi, qolgani «Yana N ta» bilan ochiladi. Bosilganda tegishli maydonga o'tadi.
import React, { useState } from 'react';
import { AlertTriangle } from 'lucide-react';

export interface FailureItem<F extends string = string> {
  id: string;
  label: string;
  norm: string;
  critical: boolean;
  fields: F[];
}

export function DocFailures<F extends string>({ score, failed, onFocus }: { score: number; failed: FailureItem<F>[]; onFocus: (f: F) => void }) {
  const [all, setAll] = useState(false);
  return (
    <>
      <div className="flex flex-wrap items-center gap-x-2 font-semibold text-ds-danger">
        <AlertTriangle className="w-4 h-4" /> Qayta ishlashga qaytarildi · {score}% · {failed.length} ta kamchilik
      </div>
      <ul className="mt-2 space-y-1">
        {(all ? failed : failed.slice(0, 4)).map((o) => (
          <li key={o.id}>
            <button type="button" onClick={() => onFocus(o.fields[0])} className="text-left text-ds-fg hover:text-ds-link cursor-pointer">
              {o.critical ? <b className="text-ds-danger">● </b> : <span className="text-ds-warning">○ </span>}
              {o.label} <span className="font-mono text-xs text-ds-muted">{o.norm}</span>
            </button>
          </li>
        ))}
      </ul>
      {failed.length > 4 && (
        <button type="button" onClick={() => setAll((v) => !v)} className="mt-1.5 text-[13px] font-semibold text-ds-link hover:underline cursor-pointer">
          {all ? 'Qisqartirish' : `Yana ${failed.length - 4} ta kamchilik`}
        </button>
      )}
    </>
  );
}
