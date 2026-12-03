import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Download,
  FileSignature,
  FolderOpen,
  Gavel,
  Printer,
  RotateCcw,
  Scale,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import {
  CASE_FILE_SUMMARY,
  DEMO_INITIATION_TEXT,
  PRACTICE_CASE,
  PRACTICE_TASKS,
  PracticeMaterial,
  PracticeTask,
} from '../../data/practiceData';
import { printDocument } from '../../utils/practiceEngine';
import { DocumentEditor } from './DocumentEditor';
import { usePracticeStore } from './practiceStore';
import { ScoreRing, StatusChip, docStatus, formatDateTime } from './practiceUi';

interface PracticeViewProps {
  studentName: string;
  aiEngine: 'gemini' | 'claude';
}

// Talaba faqat tergovchi: ish allaqachon qo'zg'atilgan holda keladi.
type Tab = 'tergovchi' | 'jild';

export const PracticeView: React.FC<PracticeViewProps> = ({ studentName, aiEngine }) => {
  const { store, saveText, saveReview, submit, reset, exportCase, importCase } = usePracticeStore();
  const [tab, setTab] = useState<Tab>('tergovchi');
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const investigatorTasks = PRACTICE_TASKS.filter((t) => t.role === 'tergovchi');
  const invAccepted = investigatorTasks.filter((t) => store.docs[t.id]?.accepted).length;
  const overall = Math.round((invAccepted / investigatorTasks.length) * 100);

  // Ish qo'zg'atish haqidagi qaror tayyor holda beriladi — talaba undan boshlaydi.
  const initiationMaterial: PracticeMaterial = useMemo(
    () => ({
      id: 'c0',
      title: 'Jinoyat ishini qo‘zg‘atish haqida qaror',
      meta: 'Ish yurituvingizga topshirilgan',
      text: DEMO_INITIATION_TEXT,
    }),
    []
  );

  const activeTask = PRACTICE_TASKS.find((t) => t.id === activeTaskId) || null;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeTaskId]);

  if (activeTask) {
    const materials = [initiationMaterial, ...CASE_FILE_SUMMARY];
    return (
      <DocumentEditor
        task={activeTask}
        doc={store.docs[activeTask.id]}
        materials={materials}
        studentName={studentName}
        aiEngine={aiEngine}
        caseSent
        onChangeText={(text) => saveText(activeTask.id, text)}
        onReview={(r) => saveReview(activeTask.id, r)}
        onSubmit={(score, ok) => submit(activeTask.id, score, ok)}
        onSendCase={() => setActiveTaskId(null)}
        onBack={() => setActiveTaskId(null)}
      />
    );
  }

  const flow = [
    {
      n: 1,
      title: 'Ish qo‘zg‘atilgan',
      sub: 'Qaror ish materiallarida — avval o‘qing',
      done: true,
      stat: PRACTICE_CASE.caseNumber,
      icon: Gavel,
    },
    {
      n: 2,
      title: '16 ta tergov harakati',
      sub: 'JPK 11–24-boblar',
      done: invAccepted === investigatorTasks.length,
      stat: `${invAccepted}/16 hujjat`,
      icon: Scale,
    },
    {
      n: 3,
      title: 'Ish jildi',
      sub: 'Hujjatlar ro‘yxati, chop etish, eksport',
      done: invAccepted === investigatorTasks.length,
      stat: `${invAccepted}/${investigatorTasks.length} qabul qilingan`,
      icon: FolderOpen,
    },
  ];

  const renderTaskCard = (task: PracticeTask, locked = false) => {
    const doc = store.docs[task.id];
    const status = docStatus(doc);
    return (
      <button
        key={task.id}
        type="button"
        disabled={locked}
        onClick={() => setActiveTaskId(task.id)}
        className={`text-left surface-card-interactive rounded-2xl p-4 flex flex-col gap-2.5 min-h-[150px] cursor-pointer disabled:cursor-not-allowed disabled:opacity-55 ${
          status === 'accepted' ? 'ring-1 ring-ds-success/40' : status === 'returned' ? 'ring-1 ring-ds-danger/40' : ''
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <span className="font-mono text-2xl font-bold text-slate-300 leading-none tabular-nums">
            {String(task.order).padStart(2, '0')}
          </span>
          <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded-md bg-ds-primary/90 text-white">{task.docKind}</span>
        </div>
        <div className="text-[14px] font-bold text-ds-fg leading-snug">{task.action}</div>
        <div className="text-[11px] font-mono text-ds-muted leading-snug">{task.legalBasis}</div>
        <div className="mt-auto flex items-center justify-between gap-2">
          <StatusChip doc={doc} />
          {!locked && <ArrowRight className="w-4 h-4 text-ds-muted" />}
        </div>
      </button>
    );
  };

  const printAll = () => {
    const docs = investigatorTasks.filter((t) => store.docs[t.id]?.text?.trim());
    if (!docs.length) return;
    const text = docs
      .map(
        (t, i) =>
          `${i + 1}. ${t.docSubtitle} ${t.docTitle}\n(tergovchi; holati: ${
            store.docs[t.id]?.accepted ? 'qabul qilingan' : store.docs[t.id]?.submittedAt ? 'qaytarilgan' : 'qoralama'
          })\n\n${store.docs[t.id]!.text.trim()}\n\n────────────────────────────────────────`
      )
      .join('\n\n');
    printDocument({
      org: `${PRACTICE_CASE.prosecutorOffice} · ${PRACTICE_CASE.caseNumber}`,
      subtitle: PRACTICE_CASE.title,
      title: 'ISH JILDI',
      text,
      author: studentName,
    });
  };

  return (
    <div className="space-y-6">
      {/* Hero */}
      <section data-theme="dark" className="relative rounded-2xl overflow-hidden border border-ds-border bg-[#151F30] text-white shadow-lg">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(0,194,255,0.16),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(245,158,11,0.12),transparent_50%)]" />
        <div className="relative z-10 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-emerald-300">
              <FileSignature className="w-4 h-4" />
              <span>VIRTUAL AMALIYOT · HMQA</span>
              <span className="text-ds-muted">·</span>
              <span className="text-slate-300">{PRACTICE_CASE.caseNumber}</span>
            </div>
            <h1 className="font-editorial text-2xl sm:text-3xl lg:text-4xl font-semibold leading-tight">
              Tergovchi kabineti — haqiqiy hujjat bilan
            </h1>
            <p className="text-sm text-cyan-50/85 leading-relaxed">
              Jinoyat ishi qo‘zg‘atilgan va sizning yurituvingizda. JPKdagi 16 ta tergov harakatining har biri bo‘yicha
              bayonnoma, qaror yoki iltimosnomani o‘zingiz tuzasiz. Variant tanlanmaydi — hujjat yoziladi.
            </p>
            <div className="flex flex-wrap gap-2 text-[11.5px]">
              <span className="px-2.5 py-1 rounded-lg bg-[#090E18]/80 border border-ds-accent/35 text-cyan-100">
                Kazus: {PRACTICE_CASE.title}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-[#090E18]/80 border border-ds-accent/35 text-cyan-100">
                Obyekt: {PRACTICE_CASE.object}
              </span>
            </div>
            <p className="text-[11px] text-cyan-200/70">{PRACTICE_CASE.disclaimer}</p>
          </div>
          <div className="flex items-center gap-4 bg-[#090E18]/85 border border-ds-accent/35 rounded-2xl px-5 py-4 shrink-0">
            <ScoreRing value={overall} size={76} stroke={7} tone="dark" />
            <div className="space-y-1 text-xs">
              <div className="text-cyan-300 font-mono uppercase tracking-wider text-[11px]">Qabul qilingan hujjatlar</div>
              <div className="text-slate-200">
                Tergovchi: <b className="text-white">{invAccepted}/16</b>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Jarayon */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {flow.map((s) => (
          <div
            key={s.n}
            className={`surface-card rounded-2xl p-4 flex gap-3 items-start ${s.done ? 'border-ds-success/60' : ''}`}
          >
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                s.done ? 'bg-ds-success text-white' : 'bg-ds-primary text-white'
              }`}
            >
              {s.done ? <CheckCircle2 className="w-5 h-5" /> : <s.icon className="w-4.5 h-4.5" />}
            </div>
            <div className="min-w-0">
              <div className="text-[13.5px] font-bold text-ds-fg leading-snug">
                {s.n}. {s.title}
              </div>
              <div className="text-[11px] text-ds-muted leading-snug">{s.sub}</div>
              <div className="text-[11.5px] font-semibold text-ds-accent mt-1">{s.stat}</div>
            </div>
          </div>
        ))}
      </section>

      {notice && (
        <div className="rounded-xl border border-ds-success/30 bg-ds-success/10 text-ds-success text-sm px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4" /> {notice}
          </span>
          <button type="button" onClick={() => setNotice(null)} className="text-xs underline cursor-pointer">
            Yopish
          </button>
        </div>
      )}

      {/* Tablar */}
      <div className="flex flex-wrap gap-2" role="tablist">
        {(
          [
            ['tergovchi', 'Tergov harakatlari', `${invAccepted}/16`],
            ['jild', 'Ish jildi', `${invAccepted}/${investigatorTasks.length}`],
          ] as Array<[Tab, string, string]>
        ).map(([id, label, badge]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border cursor-pointer transition-colors ${
              tab === id
                ? 'bg-ds-primary text-white border-ds-primary'
                : 'bg-ds-surface/70 text-ds-fg/85 border-ds-border-strong hover:bg-ds-surface'
            }`}
          >
            {label}
            <span className={`text-[11px] font-mono px-1.5 py-0.5 rounded ${tab === id ? 'bg-ds-surface/15' : 'bg-ds-border-strong'}`}>
              {badge}
            </span>
          </button>
        ))}
      </div>

      {tab === 'tergovchi' && (
        <section className="space-y-4">
          <div className="surface-card rounded-2xl p-4 sm:p-5 text-[13px] text-ds-fg/85 leading-relaxed">
            <b className="text-ds-fg">Rolingiz:</b> {PRACTICE_CASE.prosecutorOffice} tergovchisi. Jinoyat ishi{' '}
            {PRACTICE_CASE.caseNumber} ({PRACTICE_CASE.jk}) yurituvingizda. Har bir tergov harakati uchun tegishli protsessual
            hujjatni tuzing: bayonnoma, qaror yoki sud ruxsatini talab qiladigan harakatlar uchun iltimosnoma qo‘zg‘atish haqida
            qaror.
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {investigatorTasks.map((t) => renderTaskCard(t))}
          </div>
        </section>
      )}

      {tab === 'jild' && (
        <section className="space-y-4">
          <div className="surface-card rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-ds-border flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-ds-fg">Jinoyat ishi {PRACTICE_CASE.caseNumber} — hujjatlar ro‘yxati</h2>
                <p className="text-xs text-ds-muted">{PRACTICE_CASE.title}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={printAll}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-ds-surface border border-ds-border-strong text-ds-fg/85 hover:bg-ds-surface-2 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> Jildni chop etish
                </button>
                <button
                  type="button"
                  onClick={() => exportCase(studentName)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-ds-surface border border-ds-border-strong text-ds-fg/85 hover:bg-ds-surface-2 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Yuklab olish (.json)
                </button>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-ds-surface border border-ds-border-strong text-ds-fg/85 hover:bg-ds-surface-2 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" /> Ish jildini ochish
                </button>
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-ds-surface border border-ds-danger/30 text-ds-danger hover:bg-ds-danger/10 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Tozalash
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-2 text-xs">
                    <span className="text-ds-danger">Barcha hujjatlar o‘chiriladi.</span>
                    <button
                      type="button"
                      onClick={() => {
                        reset();
                        setConfirmReset(false);
                        setTab('tergovchi');
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-ds-danger text-white font-semibold cursor-pointer"
                    >
                      Ha, tozalash
                    </button>
                    <button type="button" onClick={() => setConfirmReset(false)} className="underline cursor-pointer">
                      Bekor
                    </button>
                  </span>
                )}
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-[12.5px]">
                <thead className="bg-ds-surface-2/80 text-ds-muted text-left">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold w-10">№</th>
                    <th className="px-4 py-2.5 font-semibold">Hujjat</th>
                    <th className="px-4 py-2.5 font-semibold">Tuzuvchi</th>
                    <th className="px-4 py-2.5 font-semibold">Holati</th>
                    <th className="px-4 py-2.5 font-semibold">Topshirilgan</th>
                    <th className="px-4 py-2.5 font-semibold" />
                  </tr>
                </thead>
                <tbody>
                  {investigatorTasks.map((t, i) => {
                    const doc = store.docs[t.id];
                    const locked = false;
                    return (
                      <tr key={t.id} className="border-t border-ds-border">
                        <td className="px-4 py-2.5 font-mono text-ds-muted">{i + 1}</td>
                        <td className="px-4 py-2.5">
                          <div className="font-semibold text-ds-fg">
                            {t.docSubtitle} {t.docTitle.toLowerCase()}
                          </div>
                          <div className="text-[11px] font-mono text-ds-muted">{t.legalBasis}</div>
                        </td>
                        <td className="px-4 py-2.5 text-ds-muted">
                          Tergovchi
                        </td>
                        <td className="px-4 py-2.5">
                          <StatusChip doc={doc} />
                        </td>
                        <td className="px-4 py-2.5 font-mono text-ds-muted">{formatDateTime(doc?.submittedAt)}</td>
                        <td className="px-4 py-2.5 text-right">
                          <button
                            type="button"
                            disabled={locked}
                            onClick={() => setActiveTaskId(t.id)}
                            className="text-[12px] font-semibold text-ds-link hover:underline disabled:text-ds-muted disabled:no-underline cursor-pointer disabled:cursor-not-allowed"
                          >
                            {docStatus(doc) === 'empty' ? 'Yozish' : 'Ochish'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (!file) return;
          const err = await importCase(file);
          setNotice(err || 'Ish jildi ochildi: hujjatlar va ish holati yuklandi.');
          if (!err) setTab('tergovchi');
        }}
      />
    </div>
  );
};
