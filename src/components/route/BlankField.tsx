// Rasmiy blanka maydonlari (barcha protsessual hujjatlar uchun umumiy dvigatel).
// - Bo'sh maydon: chiziq + ostida izoh (masalan "(kun, oy, yil)").
// - To'ldirilgan maydon: abzats matnining bir qismi bo'lib oqadi (chiziqsiz, izohsiz, kenglik bo'yicha tekislanadi),
//   xuddi qo'lda chiroyli yozilgan hujjatdagidek; sig'masa — keyingi qatorga o'tadi.
// - Ko'p qatorli blok (BlankArea): to'ldirilgach chiziqlar yo'qoladi, balandlik matnga qarab o'sadi.
import React, { useLayoutEffect, useRef } from 'react';

const FIELD_SIZING = typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('field-sizing', 'content');

type LineProps = {
  id: string;
  value: string;
  onValue: (v: string) => void;
  /** Bo'sh maydon ostidagi izoh (aria-label ham shu) */
  label: string;
  /** Bo'sh holatdagi chiziq uzunligi */
  width: string;
  caption?: boolean;
  readOnly?: boolean;
  error?: boolean;
};

/** Qatordagi bo'sh joy. To'ldirilgach matn abzatsga qo'shilib ketadi. */
export function BlankLine({ id, value, onValue, label, width, caption = true, readOnly, error }: LineProps) {
  const ref = useRef<HTMLSpanElement>(null);
  // Boshqariladigan contentEditable: DOM faqat qiymat tashqaridan o'zgarsa yangilanadi (kursor sakramaydi)
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && el.textContent !== value) el.textContent = value;
  }, [value]);
  const filled = value.trim().length > 0;
  const read = () => {
    const el = ref.current;
    if (!el) return;
    const raw = el.textContent ?? '';
    const clean = raw.replace(/\s*\n\s*/g, ' ');
    if (clean !== raw) el.textContent = clean;
    onValue(clean);
  };
  return (
    <span className={`bn-f${filled ? ' bn-filled' : ''}${error ? ' bn-err' : ''}`} style={{ width }}>
      <span
        ref={ref}
        id={id}
        role="textbox"
        aria-label={label}
        aria-readonly={readOnly || undefined}
        tabIndex={readOnly ? -1 : 0}
        className="bn-in"
        contentEditable={readOnly ? false : 'plaintext-only'}
        suppressContentEditableWarning
        spellCheck={false}
        onInput={read}
        onBlur={read}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.preventDefault();
        }}
      />
      {caption && !filled && <span className="bn-cap">({label})</span>}
    </span>
  );
}

type AreaProps = Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'value' | 'onChange'> & {
  value: string;
  onValue: (v: string) => void;
};

/** Ko'p qatorli chiziqli blok */
export function BlankArea({ value, onValue, ...rest }: AreaProps) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || FIELD_SIZING) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);
  return <textarea {...rest} ref={ref} placeholder=" " value={value} onChange={(e) => onValue(e.target.value)} />;
}

/** Chop etish uchun: blanka klonidagi maydonlarni oddiy matnga aylantiradi */
export function flattenBlankFields(root: HTMLElement) {
  root.querySelectorAll('.bn-in').forEach((el) => {
    el.removeAttribute('contenteditable');
    el.removeAttribute('role');
    el.removeAttribute('tabindex');
    if (!(el.textContent ?? '').trim()) el.textContent = ' ';
  });
  root.querySelectorAll('textarea').forEach((el) => {
    const d = document.createElement('div');
    d.className = 'bn-text';
    d.textContent = (el as HTMLTextAreaElement).value;
    el.replaceWith(d);
  });
}
