// 6-bosqich hujjatlari blankasi: DocSpec bloklarini rasmiy blanka (A4, BlankLine/BlankArea) ko'rinishida chizadi.
// Ish stolida (tahrirlash) ham, «Ish papkasi»da (faqat o'qish) ham bir xil ishlatiladi.
import React from 'react';
import { BlankArea, BlankLine } from './BlankField';
import type { DocFields, DocSpec, Seg } from './stage6Docs';
import { initials } from './docEngine';


export const Stage6Sheet: React.FC<{
  spec: DocSpec;
  fields: DocFields;
  student: string;
  readOnly?: boolean;
  onValue?: (id: string, v: string) => void;
  /** Xato maydonlar (qizil) */
  errors?: Set<string>;
  /** Maydon id prefiksi (bir sahifada bir nechta blanka bo'lsa) */
  prefix?: string;
  /** Blanka oxiridagi qo'shimcha (masalan, prokuror belgisi) */
  footer?: React.ReactNode;
}> = ({ spec, fields, student, readOnly, onValue, errors, prefix = 's6', footer }) => {
  const id = (f: string) => `${prefix}-${spec.id}-${f}`;
  const set = (f: string) => (v: string) => onValue?.(f, v);
  const err = (f: string) => Boolean(errors?.has(f));
  const seg = (s: Seg, i: number) =>
    typeof s === 'string' ? (
      <React.Fragment key={i}>{s}</React.Fragment>
    ) : (
      <BlankLine key={s.f} id={id(s.f)} value={fields[s.f] ?? ''} onValue={set(s.f)} label={spec.captions[s.f] ?? s.f} width={s.w} caption={s.cap !== false} readOnly={readOnly} error={err(s.f)} />
    );
  return (
    <>
      {spec.blocks.map((b, i) => {
        switch (b.k) {
          case 'title':
            return (
              <p key={i} className="bn-title bn-sp">
                {b.text}
              </p>
            );
          case 'c':
            return (
              <p key={i} className="bn-c">
                {b.text}
              </p>
            );
          case 'gap':
            return <div key={i} className="bn-gap" />;
          case 'row':
            return (
              <div key={i} className="bn-row">
                {b.s.map((s, j) => (typeof s === 'string' ? <span key={j}>{s}</span> : seg(s, j)))}
              </div>
            );
          case 'p':
            return (
              <p key={i} className={b.np ? 'bn-np' : 'bn-p'}>
                {b.s.map(seg)}
              </p>
            );
          case 'area': {
            const v = fields[b.f] ?? '';
            return (
              <div key={i} className={`bn-block${err(b.f) ? ' bn-err' : ''}`}>
                <BlankArea id={id(b.f)} name={id(b.f)} value={v} readOnly={readOnly} onValue={set(b.f)} aria-label={spec.captions[b.f] ?? b.f} rows={b.rows} style={{ minHeight: `${b.rows * 1.5}em` }} />
                {!v.trim() && <div className="bn-cap">({spec.captions[b.f] ?? b.f})</div>}
              </div>
            );
          }
          case 'right':
            return (
              <div key={i} style={{ marginLeft: 'auto', width: '45%', textAlign: 'center', marginBottom: '.75em' }}>
                {b.lines.map((l, j) => (
                  <p key={j} className="bn-c" style={{ fontWeight: j === 0 ? 700 : undefined }}>
                    {l}
                  </p>
                ))}
              </div>
            );
          case 'sign':
            return (
              <div key={i} className="bn-sign bn-b">
                <span>
                  Yunusobod tumani IIB
                  <br />
                  Tergov bo‘limi tergovchisi
                </span>
                <span className="bn-s">(imzo)</span>
                <span>{initials(student)}</span>
              </div>
            );
          default:
            return null;
        }
      })}
      {footer}
    </>
  );
};
