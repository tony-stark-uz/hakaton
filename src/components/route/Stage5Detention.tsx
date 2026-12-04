// 5-bosqich: gumon qilinuvchini ushlab turish (JPK 221, 224–226, 230).
// Ushlab turish bayonnomasini navbatchi tuzadi (JPK 225) — tergovchi asos, harakatlar va muddatlar bo'yicha qaror qabul qiladi.
import React from 'react';
import { ArrowLeft, CheckCircle2, Clock3, Handshake, Scale, ShieldCheck } from 'lucide-react';
import type { RouteStore, Stage5State } from './routeStore';
import { DETAIN_ACTS, DETAIN_NEWS, DETAIN_TERMS, GROUNDS, GROUNDS_LAW } from './stage5Data';
import { DemoSkip } from './DemoSkip';
import { demoSection } from './demoAutopass';
import { saidaSay } from './expertiseClock';
import { playError, playSuccess } from './sfx';

export const Stage5Detention: React.FC<{ store: RouteStore; onBack: () => void }> = ({ store, onBack }) => {
  const { route, patch, addViolation } = store;
  const det = route.s5.det;
  const locked = det.done;
  const setDet = (fn: (d: Stage5State['det']) => Partial<Stage5State['det']>) => patch((r) => ({ s5: { ...r.s5, det: { ...r.s5.det, ...fn(r.s5.det) } } }));
  const toggle = (key: 'grounds' | 'acts', id: string) => !locked && setDet((d) => ({ [key]: d[key].includes(id) ? d[key].filter((x) => x !== id) : [...d[key], id] }));

  const confirm = () => {
    let errs = 0;
    GROUNDS.forEach((g) => {
      const on = det.grounds.includes(g.id);
      if (g.ok !== on) {
        addViolation({ id: `s5-det-${g.id}`, stage: 5, cost: g.ok ? 5 : 3, text: `Ushlash asosi: «${g.title}» — ${g.ok ? 'ko‘rsatilmadi' : 'noto‘g‘ri'}. ${g.why}`, law: GROUNDS_LAW });
        errs++;
      }
    });
    DETAIN_ACTS.forEach((a) => {
      const on = det.acts.includes(a.id);
      if (a.ok !== on) {
        addViolation({ id: `s5-det-${a.id}`, stage: 5, cost: a.ok ? 3 : 5, text: `Ushlashdagi harakat: «${a.title}» — ${a.ok ? 'bajarilmadi' : 'qonunga zid'}.`, law: a.law });
        errs++;
      }
    });
    DETAIN_TERMS.forEach((t) => {
      if (det.terms[t.id] !== t.correct) {
        addViolation({ id: `s5-det-term-${t.id}`, stage: 5, cost: 3, text: `${t.title}: muddat — ${t.correct} (siz: ${det.terms[t.id] ?? '—'}).`, law: t.law });
        errs++;
      }
    });
    if (errs) playError();
    else playSuccess();
    setDet(() => ({ done: true }));
    saidaSay(
      errs ? 'Ushlab turishda kamchiliklar bor — xatolar ro‘yxatini ko‘ring. Endi advokat bilan uchrashuvdan so‘ng gumon qilinuvchini 24 soat ichida so‘roq qiling.' : 'Ushlab turish qonuniy rasmiylashtirildi. Endi advokat bilan uchrashuvdan so‘ng 24 soat ichida so‘roq qiling.',
      errs ? 'warn' : 'task'
    );
    onBack();
  };

  const ready = det.grounds.length > 0 && det.acts.length > 0 && DETAIN_TERMS.every((t) => det.terms[t.id]);

  return (
    <div className="space-y-4">
      <section className="rounded-[28px] bg-ds-surface p-4 sm:p-5 flex flex-wrap items-center gap-3 ds-rise">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-ds-border text-sm text-ds-muted hover:text-ds-fg cursor-pointer">
          <ArrowLeft className="w-4 h-4" /> Doska
        </button>
        <div className="min-w-0 mr-auto">
          <div className="text-[12px] font-bold uppercase tracking-wider text-ds-accent">Ushlab turish · JPK 221–226</div>
          <div className="text-lg font-extrabold text-ds-fg leading-tight">Karimov Sardor Baxtiyorovich</div>
        </div>
        {!locked && <DemoSkip label="Demo: ushlash" onClick={() => patch((r) => demoSection.s5Detain(r))} />}
      </section>

      <section className="rounded-[28px] p-5 text-white bg-[linear-gradient(140deg,#7C2D12_0%,#B45309_60%,#D97706_100%)]">
        <div className="text-[12px] text-amber-100 font-semibold">Tezkor ma’lumot · 13:40</div>
        <p className="mt-1 text-[14.5px] leading-snug">{DETAIN_NEWS}</p>
        <p className="mt-2 text-[12px] text-amber-100/90">Ushlab turish bayonnomasini navbatchi rahbar topshirig‘i bilan darhol tuzadi (JPK 225). Sizning vazifangiz — asosni, ushlashdagi harakatlarni va muddatlarni to‘g‘ri belgilash.</p>
      </section>

      <section className="rounded-[28px] bg-ds-surface p-4 sm:p-5 space-y-3">
        <h2 className="text-base font-bold text-ds-fg flex items-center gap-2"><Scale className="w-5 h-5 text-ds-accent" /> Ushlash asosi <span className="text-[12px] font-mono text-ds-muted font-normal">{GROUNDS_LAW}</span></h2>
        <div className="grid md:grid-cols-2 gap-2">
          {GROUNDS.map((g) => {
            const on = det.grounds.includes(g.id);
            const ok = locked && g.ok === on;
            return (
              <button key={g.id} type="button" onClick={() => toggle('grounds', g.id)} aria-pressed={on} disabled={locked} className={`text-left rounded-2xl border-2 p-3 transition-colors ${on ? 'border-ds-accent bg-ds-accent/10' : 'border-ds-border'} ${locked ? 'cursor-default' : 'cursor-pointer hover:border-ds-border-strong'}`}>
                <div className="text-[13.5px] text-ds-fg leading-snug">{g.title}</div>
                {locked && <div className={`text-[12px] mt-1 ${ok ? 'text-ds-success' : 'text-ds-danger'}`}>{g.why}</div>}
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-[28px] bg-ds-surface p-4 sm:p-5 space-y-3">
        <h2 className="text-base font-bold text-ds-fg flex items-center gap-2"><Handshake className="w-5 h-5 text-ds-accent" /> Ushlash paytidagi harakatlar <span className="text-[12px] font-mono text-ds-muted font-normal">JPK 217, 224</span></h2>
        <div className="grid md:grid-cols-2 gap-2">
          {DETAIN_ACTS.map((a) => {
            const on = det.acts.includes(a.id);
            return (
              <button key={a.id} type="button" onClick={() => toggle('acts', a.id)} aria-pressed={on} disabled={locked} className={`flex items-start gap-2.5 text-left rounded-2xl border p-3 transition-colors ${on ? 'border-ds-accent/60 bg-ds-accent/5' : 'border-ds-border'} ${locked ? 'cursor-default' : 'cursor-pointer hover:border-ds-border-strong'}`}>
                <span className={`mt-0.5 w-5 h-5 rounded-md border-2 shrink-0 flex items-center justify-center ${on ? 'bg-ds-accent border-ds-accent text-[#04121A]' : 'border-ds-border-strong'}`}>{on && <CheckCircle2 className="w-3.5 h-3.5" />}</span>
                <span className="text-[13.5px] text-ds-fg leading-snug">
                  {a.title}
                  {locked && <span className={`block text-[12px] mt-0.5 ${a.ok === on ? 'text-ds-success' : 'text-ds-danger'}`}>{a.ok ? 'shart' : 'qonunga zid'} · {a.law}</span>}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-[28px] bg-ds-surface p-4 sm:p-5 space-y-3">
        <h2 className="text-base font-bold text-ds-fg flex items-center gap-2"><Clock3 className="w-5 h-5 text-ds-accent" /> Muddatlar</h2>
        <div className="grid md:grid-cols-3 gap-3">
          {DETAIN_TERMS.map((t) => (
            <label key={t.id} className="rounded-2xl border border-ds-border p-3 space-y-2 block">
              <span className="block text-[13.5px] font-semibold text-ds-fg">{t.title}</span>
              <select
                value={det.terms[t.id] ?? ''}
                disabled={locked}
                onChange={(e) => setDet((d) => ({ terms: { ...d.terms, [t.id]: e.target.value } }))}
                className="w-full h-10 rounded-xl border border-ds-border-strong bg-ds-bg px-3 text-[14px] text-ds-fg"
              >
                <option value="" disabled>
                  tanlang…
                </option>
                {t.options.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
              {locked && <span className={`block text-[12px] ${det.terms[t.id] === t.correct ? 'text-ds-success' : 'text-ds-danger'}`}>to‘g‘ri: {t.correct} · {t.law}</span>}
            </label>
          ))}
        </div>
      </section>

      {!locked && (
        <section className="rounded-[28px] bg-ds-surface px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-sm text-ds-muted">{ready ? 'Tayyor bo‘lsa — ushlab turishni tasdiqlang.' : 'Asos, harakatlar va barcha muddatlarni belgilang.'}</div>
          <button type="button" onClick={confirm} disabled={!ready} className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-ds-primary hover:bg-ds-primary-hover text-white font-bold text-sm cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed">
            <ShieldCheck className="w-4 h-4" /> Ushlab turishni tasdiqlash
          </button>
        </section>
      )}
    </div>
  );
};
