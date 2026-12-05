import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Download,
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
        className={`group text-left rounded-[24px] bg-ds-surface border p-4 flex flex-col gap-2 min-h-[150px] cursor-pointer transition-[border-color,transform] hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-55 ${
          status === 'accepted' ? 'border-ds-success/40' : status === 'returned' ? 'border-ds-danger/40' : 'border-ds-border hover:border-ds-border-strong'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <span className="w-8 h-8 rounded-xl bg-ds-surface-2 text-ds-muted text-sm font-bold tabular-nums flex items-center justify-center">{task.order}</span>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-ds-primary/10 text-ds-link">{task.docKind}</span>
        </div>
        <div className="text-[15px] font-bold text-ds-fg leading-snug">{task.action}</div>
        <div className="text-[13px] text-ds-muted leading-snug">{task.legalBasis}</div>
        <div className="mt-auto flex items-center justify-between gap-2">
          <StatusChip doc={doc} />
          {!locked && <ArrowRight className="w-4 h-4 text-ds-muted transition-transform group-hover:translate-x-0.5" />}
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
      {/* Sarlavha — «Ish maydoni» bilan bir xil uslub */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 ds-rise">
        <div className="max-w-2xl">
          <div className="text-xs font-semibold uppercase tracking-wider text-ds-accent">Virtual amaliyot · {PRACTICE_CASE.caseNumber}</div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-ds-fg mt-1">Tergovchi kabineti</h1>
          <p className="text-ds-muted mt-1">16 ta tergov harakati — har biri bo‘yicha hujjatni o‘zingiz yozasiz.</p>
          <div className="flex flex-wrap gap-2 mt-3 text-[13px]">
            <span className="px-3 py-1 rounded-full bg-ds-surface border border-ds-border text-ds-fg">{PRACTICE_CASE.title}</span>
            <span className="px-3 py-1 rounded-full bg-ds-surface border border-ds-border text-ds-muted">{PRACTICE_CASE.object}</span>
          </div>
        </div>
        <div className="flex items-center gap-4 rounded-[24px] bg-ds-surface px-5 py-4 shrink-0">
          <ScoreRing value={overall} size={68} stroke={6} />
          <div>
            <div className="text-[13px] text-ds-muted">Qabul qilingan</div>
            <div className="text-2xl font-extrabold tabular-nums text-ds-fg">
              {invAccepted}
              <span className="text-base text-ds-muted">/16</span>
            </div>
          </div>
        </div>
      </header>

      {/* Jarayon */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {flow.map((s) => (
          <div key={s.n} className="rounded-[24px] bg-ds-surface p-4 flex gap-3 items-center">
            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${s.done ? 'bg-ds-success/15 text-ds-success' : 'bg-ds-primary/10 text-ds-primary'}`}>
              {s.done ? <CheckCircle2 className="w-5 h-5" /> : <s.icon className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-ds-fg leading-snug">{s.title}</div>
              <div className="text-[13px] text-ds-muted leading-snug">{s.stat}</div>
            </div>
          </div>
        ))}
      </section>

      {notice && (
        <div className="rounded-2xl bg-ds-success/10 text-ds-success text-sm px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4" /> {notice}
          </span>
          <button type="button" onClick={() => setNotice(null)} className="text-xs underline cursor-pointer">
            Yopish
          </button>
        </div>
      )}

      {/* Tablar */}
      <div className="inline-flex rounded-2xl bg-ds-surface p-1 gap-1" role="tablist" aria-label="Bo‘limlar">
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
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer transition-colors ${
              tab === id ? 'bg-ds-primary text-white' : 'text-ds-muted hover:text-ds-fg'
            }`}
          >
            {label}
            <span className={`text-xs tabular-nums ${tab === id ? 'text-white/80' : 'text-ds-muted'}`}>{badge}</span>
          </button>
        ))}
      </div>

      {tab === 'tergovchi' && (
        <section className="space-y-4">
          <p className="text-[13px] text-ds-muted px-1">
            Siz — {PRACTICE_CASE.prosecutorOffice} tergovchisi, ish {PRACTICE_CASE.caseNumber} ({PRACTICE_CASE.jk}) yurituvingizda. Harakatni tanlang va hujjatni tuzing.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {investigatorTasks.map((t) => renderTaskCard(t))}
          </div>
        </section>
      )}

      {tab === 'jild' && (
        <section className="space-y-4">
          <div className="rounded-[24px] bg-ds-surface overflow-hidden">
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
              <table className="w-full text-[13px]">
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
                          <div className="text-xs font-mono text-ds-muted">{t.legalBasis}</div>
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
                            className="text-xs font-semibold text-ds-link hover:underline disabled:text-ds-muted disabled:no-underline cursor-pointer disabled:cursor-not-allowed"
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
