// «Ish papkasi» — talaba tuzgan va qabul qilingan hujjatlarni ko'rish va boshqarish.
// Jinoyat ishi qo'zg'atilgunga qadar — «Tekshiruv materiali» papkasi, keyin — «Jinoyat ishi» (FileIntoCase qoidasi bilan bir xil).
// Imkoniyatlar: ro'yxat (opis) avtomatik, varaq raqamlari, sudrab yoki ↑↓ bilan tartibni o'zgartirish, xronologik tartibni tiklash,
// A4 blankada ko'rish, chop etish. Tartib route.folderOrder'da saqlanadi.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowDown, ArrowUp, FileText, FlaskConical, FolderOpen, GripVertical, ListOrdered, MapPinned, Printer, RotateCcw, Send, X } from 'lucide-react';
import { useCurrentUser } from '../../auth/authStore';
import type { ExpertiseId, RouteStore } from './routeStore';
import { SHEET_CSS } from './blankCss';
import { CALL_TRANSCRIPT, CASE_164 } from './stage1Data';
import { SCENE_CASE } from './stage2Data';
import { PROTOCOL_DATE, STATIC, evidenceById } from './stage2Protocol';
import type { ProtocolFields } from './stage2Protocol';
import { Q_STATIC, assignedTypes, buildQarorSample, expertResults, expertiseInst, expertiseName, expertiseQuestions, expertiseTitle, mainType, objectLine, objectsFor, qarorCtx, type QFields } from './stage3Qaror';
import { PLANS, VICTIM_ID } from './stage3Data';
import { arrivals, useNow } from './expertiseClock';
import { ScenePlan } from './ScenePlan';
import { caseOpened } from './FileIntoCase';
import { Q4_STATIC, type Q4Fields } from './stage4Qaror';
import { P5_CAPTION, P5_LAYOUT, P5_TITLE, type P5Fields } from './stage5Protocol';
import { INTERROGATION_DATE, PERSONS } from './stage5Data';
import { S6_DOCS } from './stage6Docs';
import { CHARGE_DATE, END_DATE, SPLIT_DATE, accusedProtocolLines, familiarizationLines } from './stage6Data';
import { Stage6Sheet } from './Stage6Sheet';
import { initials } from './docEngine';

type DocId =
  | 'raport'
  | 'bayonnoma'
  | 'sxema'
  | 'qaror'
  | `qaror-${ExpertiseId}`
  | 'kuzatuv'
  | 'qozgatish'
  | 'soroq-guvoh'
  | 'soroq-jabrlanuvchi'
  | 'soroq-gumon'
  | `xulosa-${ExpertiseId}`
  | 's6-jalb'
  | 's6-soroq'
  | 's6-ajratish'
  | 's6-tanish'
  | 's6-xulosa';

interface FolderDoc {
  id: DocId;
  title: string;
  date: string;
  pages: number;
  icon: React.ComponentType<{ className?: string }>;
}

const lead = (v?: string) => (v ?? '').split(',')[0].trim();
/** Ko'p qatorli maydon — har bir qator alohida abzats (qizil qator, kenglik bo'yicha) */
const Paras: React.FC<{ text?: string }> = ({ text }) => (
  <>
    {(text ?? '')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l, i) => (
        <p key={i} className="bn-p">
          {l}
        </p>
      ))}
  </>
);

/** Xronologik tartib: avtomatik qarorlar asosiy qarordan keyin, ekspert xulosalari — kelish muddati bo'yicha oxirida */
const chronoOrder = (otherTypes: ExpertiseId[], arrivedTypes: ExpertiseId[]): DocId[] => [
  'raport',
  'bayonnoma',
  'sxema',
  'qaror',
  ...otherTypes.map((t) => `qaror-${t}` as DocId),
  'kuzatuv',
  'qozgatish',
  'soroq-guvoh',
  'soroq-jabrlanuvchi',
  'soroq-gumon',
  ...arrivedTypes.map((t) => `xulosa-${t}` as DocId),
  's6-jalb',
  's6-soroq',
  's6-ajratish',
  's6-tanish',
  's6-xulosa',
];

const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
/** Ko'zdan kechirish sanasidan (2026-yil 3-dekabr) N kun keyingi sana — xulosa sanasi */
const dateAfter = (days: number) => {
  const d = new Date(2026, 11, 3 + days);
  return `${d.getFullYear()}-yil ${d.getDate()}-${MONTHS[d.getMonth()]}`;
};

const P: React.FC<{ children: React.ReactNode; c?: boolean; b?: boolean; np?: boolean }> = ({ children, c, b, np }) => (
  <p className={c ? 'bn-c' : np ? 'bn-np' : 'bn-p'} style={{ fontWeight: b ? 700 : undefined, whiteSpace: 'pre-wrap' }}>
    {children}
  </p>
);

export const CaseFolder: React.FC<{ store: RouteStore; open: boolean; onClose: () => void }> = ({ store, open, onClose }) => {
  const { route, patch } = store;
  const user = useCurrentUser();
  const student = user ? `${user.lastName} ${user.firstName} ${user.middleName}`.trim() : 'Talaba';
  const mode = caseOpened(route) ? 'sew' : 'folder';

  // Ekspertiza: asosiy qaror (talaba yozgan) + qolgan turlar bo'yicha avtomatik qarorlar; xulosalar o'yin vaqtida keladi
  const types = assignedTypes(route);
  const main = mainType(route);
  const otherTypes = types.filter((t) => t !== main);
  const otherKey = otherTypes.join();
  const pre = route.s3.sentAt ? arrivals(route, Date.now()) : [];
  useNow(open && pre.some((a) => !a.arrived)); // papka ochiq bo'lsa — yangi xulosa kelganda qayta chiziladi
  const arrivedList = pre.filter((a) => a.arrived);
  const arrivedKey = arrivedList.map((a) => a.type).join();

  // Mavjud hujjatlar (qabul qilinganlari)
  const available = useMemo(() => {
    const list: FolderDoc[] = [];
    if (route.registered) list.push({ id: 'raport', title: '102 xabari bo‘yicha raport', date: `${PROTOCOL_DATE}, 02:17`, pages: 1, icon: FileText });
    if (route.s2p.accepted) {
      list.push({ id: 'bayonnoma', title: 'Hodisa joyini ko‘zdan kechirish bayonnomasi', date: PROTOCOL_DATE, pages: 2, icon: FileText });
      list.push({ id: 'sxema', title: 'Voqea joyi sxemasi (bayonnomaga ilova)', date: PROTOCOL_DATE, pages: 1, icon: MapPinned });
    }
    if (route.s3.dec.accepted) {
      list.push({ id: 'qaror', title: main ? `${expertiseTitle(main)} ekspertiza tayinlash to‘g‘risida qaror` : 'Ekspertiza tayinlash to‘g‘risida qaror', date: PROTOCOL_DATE, pages: 1, icon: FileText });
      otherTypes.forEach((t) => list.push({ id: `qaror-${t}`, title: `${expertiseTitle(t)} ekspertiza tayinlash to‘g‘risida qaror`, date: PROTOCOL_DATE, pages: 1, icon: FileText }));
    }
    if (route.s3.sentAt) list.push({ id: 'kuzatuv', title: 'Kuzatuv xati (ekspertiza markaziga)', date: PROTOCOL_DATE, pages: 1, icon: Send });
    if (route.s4.done) list.push({ id: 'qozgatish', title: 'Jinoyat ishini qo‘zg‘atish to‘g‘risida qaror', date: PROTOCOL_DATE, pages: 1, icon: FileText });
    (['guvoh', 'jabrlanuvchi', 'gumon'] as const).forEach((k) => {
      if (route.s5.persons[k].doc.accepted) list.push({ id: `soroq-${k}`, title: `${P5_TITLE[k]} (${PERSONS[k].short})`, date: INTERROGATION_DATE, pages: 2, icon: FileText });
    });
    arrivedList.forEach((a) => list.push({ id: `xulosa-${a.type}`, title: `Ekspert xulosasi — ${a.title} ekspertiza`, date: dateAfter(a.days), pages: 2, icon: FlaskConical }));
    const s6 = route.s6;
    if (s6.jalb.accepted || s6.announced) list.push({ id: 's6-jalb', title: 'Ayblanuvchi tariqasida jalb qilish to‘g‘risida qaror', date: CHARGE_DATE, pages: 1, icon: FileText });
    if (s6.announced) list.push({ id: 's6-soroq', title: `Ayblanuvchini so‘roq qilish bayonnomasi (${PERSONS.gumon.short})`, date: CHARGE_DATE, pages: 1, icon: FileText });
    if (s6.ajratish.accepted) list.push({ id: 's6-ajratish', title: 'Materiallarni alohida ish yuritishga ajratish to‘g‘risida qaror', date: SPLIT_DATE, pages: 1, icon: FileText });
    if (s6.familiarized) list.push({ id: 's6-tanish', title: 'Ish materiallari bilan tanishtirish bayonnomasi', date: END_DATE, pages: 1, icon: FileText });
    if (s6.done) list.push({ id: 's6-xulosa', title: 'Ayblov xulosasi', date: END_DATE, pages: 2, icon: FileText });
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.registered, route.s2p.accepted, route.s3.dec.accepted, route.s3.sentAt, route.s4.done, route.s5.persons, route.s6, main, otherKey, arrivedKey]);
  const CHRONO = useMemo(() => chronoOrder(otherTypes, arrivedList.map((a) => a.type)), [otherKey, arrivedKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Talaba tartibi + yangi qo'shilganlar (xronologik)
  const docs = useMemo(() => {
    const byId = new Map(available.map((d) => [d.id, d] as const));
    const saved = route.folderOrder.filter((id): id is DocId => byId.has(id as DocId));
    const rest = CHRONO.filter((id) => byId.has(id) && !saved.includes(id));
    return [...saved, ...rest].map((id) => byId.get(id)!);
  }, [available, route.folderOrder, CHRONO]);

  // Varaq raqamlari: 1-varaq — ro'yxat (opis)
  const sheets = useMemo(() => {
    let p = 2;
    return docs.map((d) => {
      const from = p;
      p += d.pages;
      return { id: d.id, from, to: p - 1 };
    });
  }, [docs]);
  const pagesOf = (id: DocId) => {
    const s = sheets.find((x) => x.id === id)!;
    return s.from === s.to ? `${s.from}` : `${s.from}–${s.to}`;
  };

  const [sel, setSel] = useState<'opis' | DocId>('opis');
  useEffect(() => {
    if (sel !== 'opis' && !docs.some((d) => d.id === sel)) setSel('opis');
  }, [docs, sel]);

  const setOrder = (ids: DocId[]) => patch({ folderOrder: ids });
  const move = (id: DocId, d: -1 | 1) => {
    const ids = docs.map((x) => x.id);
    const i = ids.indexOf(id);
    const j = i + d;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    setOrder(ids);
  };
  const [drag, setDrag] = useState<DocId | null>(null);
  const [over, setOver] = useState<DocId | null>(null);
  const dropOn = (target: DocId) => {
    if (!drag || drag === target) return;
    const ids = docs.map((x) => x.id).filter((x) => x !== drag);
    ids.splice(ids.indexOf(target), 0, drag);
    setOrder(ids);
  };
  const chrono = docs.map((d) => d.id).join() === CHRONO.filter((id) => docs.some((d) => d.id === id)).join();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  // Varaqni panel kengligiga moslash
  const viewRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(0.8);
  useEffect(() => {
    if (!open) return;
    const el = viewRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setZoom(Math.min(1, Math.max(0.4, (el.clientWidth - 32) / 794))));
    ro.observe(el);
    return () => ro.disconnect();
  }, [open]);

  const label = mode === 'sew' ? `Jinoyat ishi № ${SCENE_CASE.caseNumber}` : `Tekshiruv materiali № ${route.regNo ?? '—'}`;

  // ---------------------------------------------------------------- hujjatlar matni
  // Ekspertiza tayinlash to'g'risida qaror (asosiy — talaba yozgan; qolganlari — saralash asosida avtomatik)
  const renderQaror = (f: QFields) => {
    const fv = (k: keyof QFields) => (f[k] ?? '').trim() || '________';
    return page(
        <>
          <P c b>
            Q A R O R
          </P>
          <P c>(ekspertiza tayinlash to‘g‘risida)</P>
          <div className="bn-gap" />
          <div className="bn-row">
            <span>{fv('sana')}</span>
            <span>{fv('hudud')}</span>
          </div>
          <div className="bn-gap" />
          <P>
            {fv('tuzuvchi')} № {fv('ish')} tekshiruv materialini ko‘rib chiqib,
          </P>
          <P c b>
            A N I Q L A D I M :
          </P>
          <Paras text={f.aniqladi} />
          <P>{Q_STATIC.boshi('')}</P>
          <P c b>
            Q A R O R &nbsp;Q I L D I M :
          </P>
          <P>1. {fv('turi')} ekspertizasi tayinlansin.</P>
          <P>2. Ekspertizani o‘tkazish {fv('muassasa')}ga topshirilsin.</P>
          <P>3. Ekspert oldiga quyidagi savollar qo‘yilsin:</P>
          <Paras text={f.savollar} />
          <P>4. Ekspert ixtiyoriga quyidagi obyektlar taqdim etilsin:</P>
          <Paras text={f.obyektlar} />
          <P>5. {Q_STATIC.ogoh}</P>
          <P>6. Qaror bilan {fv('tanish')} tanishtirilsin.</P>
          <div className="bn-gap" />
          <P np>Yunusobod tumani IIB Tergov bo‘limi tergovchisi ____________ {student}</P>
        </>
      
    );
  };

  // Ekspert xulosasi — har bir tayinlangan tur bo'yicha bittadan, kelgan paytda papkaga tushadi
  const renderXulosa = (t: ExpertiseId) => {
    const meta = arrivedList.find((a) => a.type === t);
    const objs = objectsFor(route, t);
    const res = expertResults(route).filter((r) => r.exp === t);
    const questions = t === main ? (route.s3.dec.fields.savollar ?? '').trim() : expertiseQuestions(t).map((q, i) => `${i + 1}. ${q}`).join('\n');
    const no = types.indexOf(t) + 1;
    return (
      <div className="space-y-6">
        {page(
          <>
            <P np>{expertiseInst(t)}</P>
            <div className="bn-gap" />
            <P c b>
              E K S P E R T &nbsp;X U L O S A S I &nbsp;№ {no}
            </P>
            <P c>({expertiseName(t)} ekspertizasi)</P>
            <div className="bn-gap" />
            <div className="bn-row">
              <span>{meta ? dateAfter(meta.days) : '________'}</span>
              <span>Toshkent shahri</span>
            </div>
            <div className="bn-gap" />
            <P>
              Yunusobod tumani IIB Tergov bo‘limi tergovchisi {student}ning {PROTOCOL_DATE}dagi ekspertiza tayinlash to‘g‘risidagi qaroriga asosan № {route.regNo ?? '—'} tekshiruv materiali bo‘yicha {expertiseName(t)} ekspertizasi o‘tkazildi.
            </P>
            <P>
              Ekspertga O‘zbekiston Respublikasi JPKning 68-moddasida nazarda tutilgan huquq va majburiyatlari tushuntirildi, bila turib yolg‘on xulosa berganlik uchun jinoiy javobgarlik haqida ogohlantirildi.
            </P>
            <P np>Ekspert ____________ (imzo)</P>
            <div className="bn-gap" />
            <P b>Ekspertizaga taqdim etilgan obyektlar:</P>
            {objs.map((o, i) => (
              <P key={o.id}>
                {i + 1}) {objectLine(o)}
              </P>
            ))}
            <P>Obyektlar muhrlangan qadoqlarda, butunligi buzilmagan holda kelib tushdi.</P>
            <div className="bn-gap" />
            <P b>Ekspert oldiga qo‘yilgan savollar:</P>
            <Paras text={questions} />
          </>
        )}
        {page(
          <>
            <P c b>
              T A D Q I Q O T &nbsp;N A T I J A L A R I
            </P>
            <div className="bn-gap" />
            {objs.map((o, i) => {
              const r = res.find((x) => x.objId === o.id);
              const name = o.id === VICTIM_ID ? o.title : `№${o.no} ${o.title.toLowerCase()}`;
              const text = r?.text || (PLANS[o.id] ? 'Ushbu ekspertiza turi bo‘yicha obyektda tadqiqot uchun yaroqli izlar aniqlanmadi.' : 'Obyekt ishga aloqador izlarga ega emas — savollarga javob berish imkoni yo‘q.');
              return (
                <P key={o.id}>
                  {i + 1}. {name}: {text}
                </P>
              );
            })}
            <div className="bn-gap" />
            <P c b>
              X U L O S A :
            </P>
            {res.length === 0 ? (
              <P>Taqdim etilgan obyektlarda qo‘yilgan savollarga javob berish uchun yetarli izlar aniqlanmadi.</P>
            ) : (
              res.map((r, i) => (
                <P key={r.objId}>
                  {i + 1}) {r.spoiled ? 'Biologik namuna yaroqsiz holga kelgan — DNK profilini aniqlashning imkoni bo‘lmadi.' : r.text}
                </P>
              ))
            )}
            <div className="bn-gap" />
            <P np>Ilova: obyektlar qayta muhrlangan holda qaytarilmoqda.</P>
            <div className="bn-gap" />
            <P np>Ekspert ____________ (imzo)</P>
            <P np>Muhr o‘rni</P>
          </>
        )}
      </div>
    );
  };

  const page = (body: React.ReactNode) => <div className="bn-page shadow-[0_8px_30px_rgba(0,0,0,0.25)]">{body}</div>;
  const renderDoc = (id: 'opis' | DocId) => {
    if (id === 'opis')
      return page(
        <>
          <P c b>
            ISH MATERIALLARI RO‘YXATI
          </P>
          <P c>{label}</P>
          <div className="bn-gap" />
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12pt' }}>
            <thead>
              <tr>
                {['№', 'Hujjat nomi', 'Sana', 'Varaq'].map((h) => (
                  <th key={h} style={{ border: '1px solid #000', padding: '4px 6px', textAlign: 'center' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ border: '1px solid #000', padding: '4px 6px', textAlign: 'center' }}>—</td>
                <td style={{ border: '1px solid #000', padding: '4px 6px' }}>Ish materiallari ro‘yxati</td>
                <td style={{ border: '1px solid #000', padding: '4px 6px' }}>{PROTOCOL_DATE}</td>
                <td style={{ border: '1px solid #000', padding: '4px 6px', textAlign: 'center' }}>1</td>
              </tr>
              {docs.map((d, i) => (
                <tr key={d.id}>
                  <td style={{ border: '1px solid #000', padding: '4px 6px', textAlign: 'center' }}>{i + 1}</td>
                  <td style={{ border: '1px solid #000', padding: '4px 6px' }}>{d.title}</td>
                  <td style={{ border: '1px solid #000', padding: '4px 6px' }}>{d.date}</td>
                  <td style={{ border: '1px solid #000', padding: '4px 6px', textAlign: 'center' }}>{pagesOf(d.id)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="bn-gap" />
          <P np>Jami varaqlar: {1 + docs.reduce((n, d) => n + d.pages, 0)}</P>
          <div className="bn-gap" />
          <P np>Yunusobod tumani IIB Tergov bo‘limi tergovchisi ____________ {student}</P>
        </>
      );
    if (id === 'raport')
      return page(
        <>
          <P np>Toshkent shahar Yunusobod tumani IIB navbatchi qismi boshlig‘iga</P>
          <div className="bn-gap" />
          <P c b>
            R A P O R T
          </P>
          <div className="bn-gap" />
          <P>
            {PROTOCOL_DATE} kuni soat {CASE_164.time} da 102 xizmatiga quyidagi xabar kelib tushdi: {SCENE_CASE.call}
          </P>
          <P>Qo‘ng‘iroq yozuvi:</P>
          {CALL_TRANSCRIPT.map((l, i) => (
            <P key={i} np>
              — {l.who === 'op' ? 'Operator' : 'Arizachi'}: {l.text}
            </P>
          ))}
          <div className="bn-gap" />
          <P>
            Xabar Jinoyatlar va hodisalar to‘g‘risidagi xabarlarni ro‘yxatga olish kitobida № {route.regNo ?? '—'} raqami bilan ro‘yxatga olindi. Voqea joyiga tergov-tezkor guruh yuborildi.
          </P>
          <div className="bn-gap" />
          <P np>Navbatchi qism navbatchisi ____________</P>
        </>
      );
    if (id === 'bayonnoma') {
      const pf = route.s2p.fields as Record<string, string | undefined>;
      const v = (k: string) => (pf[k] ?? '').trim() || '________';
      return (
        <div className="space-y-6">
          {page(
            <>
              <p className="bn-r" style={{ fontSize: '12pt' }}>65-namuna</p>
              <div className="bn-gap" />
              <p className="bn-title">Hodisa joyini ko‘zdan kechirish to‘g‘risida</p>
              <p className="bn-title bn-sp">BAYONNOMA</p>
              <div className="bn-gap" />
              <div className="bn-row">
                <span>{v('sana')}</span>
                <span>{v('hudud')}</span>
              </div>
              <div className="bn-gap" />
              <p className="bn-c">
                Ko‘zdan kechirish soat {v('vaqt1')} da boshlandi va soat {v('vaqt2')} da tamomlandi.
              </p>
              <p className="bn-p">
                {v('tuzuvchi')}, {v('xabar')} to‘g‘risidagi xabariga ko‘ra, hodisa sodir bo‘lgan joy {v('manzil')}ga keldim, O‘zbekiston Respublikasi JPKning 135–137-moddalariga rioya qilib, mutaxassis {v('mutaxassis')} ishtirokida, xolislar {v('xolis1')} va {v('xolis2')} lar qatnashuvida, {v('video')} hodisa joyini ko‘zdan kechirdim va ushbu haqda O‘zbekiston Respublikasi JPKning 141-moddasiga asosan mazkur bayonnomani tuzdim.
              </p>
              <p className="bn-p">{STATIC.monelik}</p>
              <p className="bn-p">{STATIC.tushuntirildi}</p>
              <div className="bn-gap" />
              <p className="bn-p">
                Xolislar {lead(pf.xolis1) || '________'} va {lead(pf.xolis2) || '________'} ga O‘zbekiston Respublikasi JPKning 74-moddasida nazarda tutilgan huquq va majburiyatlari tushuntirildi.
              </p>
              <div className="bn-row" style={{ padding: '0.4em 1.25cm' }}>
                <span>
                  1.________ {initials(lead(pf.xolis1))}
                  <span className="bn-cap" style={{ display: 'block', textAlign: 'left', paddingLeft: '1.5em' }}>(imzo)</span>
                </span>
                <span>
                  2.________ {initials(lead(pf.xolis2))}
                  <span className="bn-cap" style={{ display: 'block', textAlign: 'left', paddingLeft: '1.5em' }}>(imzo)</span>
                </span>
              </div>
              <p className="bn-p">
                O‘zbekiston Respublikasi JPKning 70-moddasiga binoan, ekspert-kriminalist {lead(pf.mutaxassis) || '________'}ning huquq va majburiyatlari tushuntirilib, u o‘zining majburiyatlarini bajarishdan bo‘yin tovlaganligi uchun javobgarlikka tortilishi haqida ogohlantirildi.
              </p>
              <p className="bn-r">
                ___________ {initials(lead(pf.mutaxassis))}
                <span className="bn-cap" style={{ display: 'block', textAlign: 'right' }}>(imzosi)</span>
              </p>
              <p className="bn-p">
                Ko‘zdan kechirish {v('yoruglik')} yorug‘likda, {v('havo')} havoda, harorati {v('harorat')} sharoitda o‘tkazildi.
              </p>
            </>
          )}
          {page(
            <>
              <p className="bn-p">Ko‘zdan kechirishdan avval, hodisa joyida {(pf.ozgarish ?? '').split('\n')[0]}</p>
              <Paras text={(pf.ozgarish ?? '').split('\n').slice(1).join('\n')} />
              <p className="bn-p" style={{ marginTop: '.5em' }}>Ko‘zdan kechirishda quyidagilar aniqlandi:</p>
              <Paras text={pf.aniqlandi} />
              <p className="bn-p" style={{ marginTop: '.5em' }}>
                Bayonnoma qatnashuvchilarga {v('oqildi')}.
              </p>
              <p className="bn-p">{STATIC.mulohazaHaqi}</p>
              <Paras text={pf.mulohaza} />
              <div className="bn-gap" />
              <div className="bn-sign">
                <span>Xolislar</span>
                <span className="bn-s">(imzo)</span>
                <span>{initials(lead(pf.xolis1)) || '(F.I.Sh.)'}</span>
                <span />
                <span className="bn-s">(imzo)</span>
                <span>{initials(lead(pf.xolis2)) || '(F.I.Sh.)'}</span>
                <span style={{ marginTop: '.6em' }}>Mutaxassis</span>
                <span className="bn-s">(imzo)</span>
                <span>{initials(lead(pf.mutaxassis)) || '(F.I.Sh.)'}</span>
                <span style={{ marginTop: '.6em' }}>Boshqa qatnashuvchilar</span>
                <span className="bn-s">(imzo)</span>
                <span />
              </div>
              <Paras text={pf.boshqalar} />
              <div className="bn-gap" />
              <div className="bn-sign bn-b">
                <span>
                  Yunusobod tumani IIB
                  <br />
                  Tergov bo‘limi tergovchisi
                </span>
                <span className="bn-s">(imzo)</span>
                <span>{initials(student)}</span>
              </div>
            </>
          )}
        </div>
      );
    }
    if (id === 'sxema')
      return (
        <div className="rounded-2xl bg-white p-3 shadow-[0_8px_30px_rgba(0,0,0,0.25)]" data-theme="light">
          <ScenePlan items={route.s2.seized.map((s) => ({ ...s, title: evidenceById(s.id).title }))} onPlace={() => undefined} readOnly />
        </div>
      );
    if (id === 'qaror') return renderQaror(route.s3.dec.fields as QFields);
    if (id.startsWith('qaror-')) {
      const t = id.slice(6) as ExpertiseId;
      return renderQaror(buildQarorSample(qarorCtx(route, student, t)));
    }
    if (id.startsWith('xulosa-')) return renderXulosa(id.slice(7) as ExpertiseId);
    if (id.startsWith('soroq-')) {
      const k = id.slice(6) as 'guvoh' | 'jabrlanuvchi' | 'gumon';
      const q = route.s5.persons[k].doc.fields as P5Fields;
      return page(
        <>
          <P c b>
            S O‘ R O Q &nbsp;B A Y O N N O M A S I
          </P>
          <P c>({P5_TITLE[k].replace(' bayonnomasi', '').toLowerCase()})</P>
          <div className="bn-gap" />
          {P5_LAYOUT[k].map((f) =>
            f === 'korsatma' || f === 'savollar' || f === 'dalil' || f === 'malumot' ? (
              <React.Fragment key={f}>
                <P>{P5_CAPTION[f][0].toUpperCase() + P5_CAPTION[f].slice(1)}:</P>
                <Paras text={q[f]} />
              </React.Fragment>
            ) : (
              <P key={f}>
                {P5_CAPTION[f][0].toUpperCase() + P5_CAPTION[f].slice(1)}: {(q[f] ?? '').trim() || '________'}
              </P>
            )
          )}
          <div className="bn-gap" />
          <P np>Bayonnoma men bilan o‘qib chiqildi, ko‘rsatmalarim to‘g‘ri yozilgan. ____________ ({PERSONS[k].short})</P>
          <P np>Yunusobod tumani IIB Tergov bo‘limi tergovchisi ____________ {student}</P>
        </>
      );
    }
    if (id === 's6-jalb' || id === 's6-ajratish' || id === 's6-xulosa') {
      const key = id.slice(3) as 'jalb' | 'ajratish' | 'xulosa';
      return page(<Stage6Sheet spec={S6_DOCS[key]} fields={route.s6[key].fields} student={student} readOnly prefix="folder" />);
    }
    if (id === 's6-soroq' || id === 's6-tanish') {
      const lines = id === 's6-soroq' ? accusedProtocolLines(route, student) : familiarizationLines(route, student);
      return page(
        <>
          <P c b>
            {id === 's6-soroq' ? 'AYBLANUVCHINI SO‘ROQ QILISH BAYONNOMASI' : 'ISH MATERIALLARI BILAN TANISHTIRISH BAYONNOMASI'}
          </P>
          <div className="bn-gap" />
          {lines.map((l, i) => (
            <P key={i}>{l}</P>
          ))}
          <div className="bn-gap" />
          <P np>Yunusobod tumani IIB Tergov bo‘limi tergovchisi ____________ {student}</P>
        </>
      );
    }
    if (id === 'qozgatish') {
      const q = route.s4.dec.fields as Q4Fields;
      const qv = (k: keyof Q4Fields) => (q[k] ?? '').trim() || '________';
      return page(
        <>
          <P c b>
            Q A R O R
          </P>
          <P c>(jinoyat ishini qo‘zg‘atish va uni o‘z ish yurituviga qabul qilish to‘g‘risida)</P>
          <div className="bn-gap" />
          <div className="bn-row">
            <span>{qv('sana')}</span>
            <span>{qv('hudud')}</span>
          </div>
          <div className="bn-gap" />
          <P>
            {qv('tuzuvchi')}, № {qv('material')} tekshiruv materialini ko‘rib chiqib,
          </P>
          <P c b>
            A N I Q L A D I M :
          </P>
          <Paras text={q.aniqladi} />
          <P>Jinoyat ishini qo‘zg‘atish uchun sabab: {qv('sabab')}.</P>
          <P>Jinoyat alomatlarini ko‘rsatuvchi asoslar:</P>
          <Paras text={q.asos} />
          <P>{Q4_STATIC.boshi}</P>
          <P c b>
            Q A R O R &nbsp;Q I L D I M :
          </P>
          <P>1. Sodir etilgan qilmish yuzasidan {qv('modda')} alomatlari bo‘yicha jinoyat ishi qo‘zg‘atilsin.</P>
          <P>2. Jinoyat ishi {qv('qabul')} ish yurituviga qabul qilinsin va dastlabki tergov boshlansin.</P>
          <P>3. Qaror nusxasi {qv('prokuror')}ga darhol yuborilsin.</P>
          <P>4. Jinoyat ishi qo‘zg‘atilgani haqida {qv('xabar')} xabardor qilinsin.</P>
          <P>5. Zudlik choralari:</P>
          <Paras text={q.choralar} />
          <div className="bn-gap" />
          <P np>Yunusobod tumani IIB Tergov bo‘limi tergovchisi ____________ {student}</P>
          <P np>Qaror nusxasini oldim. Yunusobod tumani prokurori ____________</P>
        </>
      );
    }
    // kuzatuv xati
    return page(
      <>
        <P np>IIV Ekspert-kriminalistika markazi boshlig‘iga</P>
        <div className="bn-gap" />
        <P c b>
          K U Z A T U V &nbsp;X A T I
        </P>
        <div className="bn-gap" />
        <P>
          Sizga № {route.regNo ?? '—'} tekshiruv materiali bo‘yicha {types.length} ta ekspertiza ({types.map(expertiseTitle).join(', ')}) tayinlash to‘g‘risidagi qaror(lar) va tekshiruv obyektlari qadoqlangan, muhrlangan holda yuborilmoqda.
        </P>
        <P>Ekspertiza xulosalarini qonunda belgilangan muddatda taqdim etishingizni so‘rayman.</P>
        <P>Ilova: qaror(lar), obyektlar — muhrlangan qadoqlarda.</P>
        <div className="bn-gap" />
        <P np>Yunusobod tumani IIB Tergov bo‘limi tergovchisi ____________ {student}</P>
      </>
    );
  };

  const print = () => {
    const src = document.getElementById('case-folder-doc');
    if (!src) return;
    const w = window.open('', '_blank', 'width=900,height=1100');
    if (!w) return;
    w.document.write(
      `<!DOCTYPE html><html lang="uz"><head><meta charset="utf-8"><title>${label}</title><style>@page{size:A4;margin:0}body{margin:0}${SHEET_CSS}</style></head><body>${src.innerHTML}<script>window.onload=function(){setTimeout(function(){window.print()},250)}<\/script></body></html>`
    );
    w.document.close();
  };

  const selTitle = sel === 'opis' ? 'Ish materiallari ro‘yxati' : docs.find((d) => d.id === sel)?.title ?? '';

  const ui = (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[78] flex justify-end" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.15 } }}>
          <div className="absolute inset-0 bg-black/50" onClick={onClose} />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Ish papkasi"
            className="relative h-full w-[min(1120px,100vw)] bg-ds-bg border-l border-ds-border flex flex-col shadow-2xl"
            initial={{ x: 60 }}
            animate={{ x: 0 }}
            exit={{ x: 60 }}
            transition={{ type: 'spring', stiffness: 300, damping: 32 }}
          >
            <style>{SHEET_CSS}</style>
            {/* Sarlavha */}
            <header className="flex items-center gap-3 px-5 py-3 border-b border-ds-border">
              <span className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
                <FolderOpen className="w-5 h-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-mono tracking-wider text-ds-muted uppercase">{mode === 'sew' ? 'Jinoyat ishi' : 'Tekshiruv materiali (ish qo‘zg‘atilgunga qadar)'}</div>
                <div className="font-bold text-ds-fg truncate">{label}</div>
              </div>
              <span className="text-xs font-mono text-ds-muted">{docs.length} hujjat · {1 + docs.reduce((n, d) => n + d.pages, 0)} varaq</span>
              <button type="button" onClick={onClose} aria-label="Yopish" className="w-9 h-9 rounded-full flex items-center justify-center text-ds-muted hover:text-ds-fg hover:bg-ds-surface-2 cursor-pointer transition-colors">
                <X className="w-4 h-4" />
              </button>
            </header>

            <div className="flex-1 min-h-0 grid md:grid-cols-[320px_minmax(0,1fr)]">
              {/* Ro'yxat */}
              <div className="border-r border-ds-border flex flex-col min-h-0">
                <div className="flex-1 overflow-y-auto overscroll-contain p-3 space-y-1.5">
                  <button
                    type="button"
                    onClick={() => setSel('opis')}
                    className={`w-full flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left cursor-pointer transition-colors ${sel === 'opis' ? 'border-ds-accent bg-ds-accent/10' : 'border-ds-border hover:bg-ds-surface-2'}`}
                  >
                    <ListOrdered className="w-4 h-4 text-ds-accent shrink-0" />
                    <span className="flex-1 min-w-0">
                      <span className="block text-[13px] font-semibold text-ds-fg">Ish materiallari ro‘yxati</span>
                      <span className="block text-xs text-ds-muted">avtomatik · varaq 1</span>
                    </span>
                  </button>
                  {docs.length === 0 && <div className="text-[13px] text-ds-muted p-3">Papka hali bo‘sh. Hujjatlar qabul qilingach shu yerga tushadi.</div>}
                  {docs.map((d, i) => {
                    const Icon = d.icon;
                    return (
                      <div
                        key={d.id}
                        draggable
                        onDragStart={(e) => {
                          setDrag(d.id);
                          e.dataTransfer.setData('text/plain', d.id);
                          e.dataTransfer.effectAllowed = 'move';
                        }}
                        onDragEnd={() => {
                          setDrag(null);
                          setOver(null);
                        }}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setOver(d.id);
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          dropOn(d.id);
                          setDrag(null);
                          setOver(null);
                        }}
                        onClick={() => setSel(d.id)}
                        className={`group flex items-center gap-2 rounded-xl border px-2 py-2 cursor-pointer transition-colors ${
                          sel === d.id ? 'border-ds-accent bg-ds-accent/10' : 'border-ds-border hover:bg-ds-surface-2'
                        } ${over === d.id && drag && drag !== d.id ? 'ring-2 ring-amber-400' : ''} ${drag === d.id ? 'opacity-50' : ''}`}
                      >
                        <GripVertical className="w-4 h-4 text-ds-muted shrink-0 cursor-grab" aria-hidden />
                        <span className="w-6 h-6 rounded-md bg-ds-surface-2 text-xs font-mono font-bold text-ds-fg flex items-center justify-center shrink-0">{i + 1}</span>
                        <Icon className="w-4 h-4 text-ds-muted shrink-0" />
                        <span className="flex-1 min-w-0">
                          <span className="block text-[13px] font-semibold text-ds-fg leading-tight">{d.title}</span>
                          <span className="block text-xs text-ds-muted">varaq {pagesOf(d.id)}</span>
                        </span>
                        <span className="flex flex-col opacity-60 group-hover:opacity-100 transition-opacity">
                          <button type="button" aria-label="Yuqoriga" disabled={i === 0} onClick={(e) => (e.stopPropagation(), move(d.id, -1))} className="w-6 h-5 flex items-center justify-center rounded text-ds-muted hover:text-ds-fg disabled:opacity-30 cursor-pointer disabled:cursor-default">
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" aria-label="Pastga" disabled={i === docs.length - 1} onClick={(e) => (e.stopPropagation(), move(d.id, 1))} className="w-6 h-5 flex items-center justify-center rounded text-ds-muted hover:text-ds-fg disabled:opacity-30 cursor-pointer disabled:cursor-default">
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="p-3 border-t border-ds-border flex items-center justify-between gap-2 text-xs text-ds-muted">
                  <span>Sudrang yoki ↑↓ — tartib o‘zgaradi</span>
                  <button type="button" onClick={() => setOrder([])} disabled={chrono} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-ds-border hover:text-ds-fg disabled:opacity-40 cursor-pointer disabled:cursor-default">
                    <RotateCcw className="w-3 h-3" /> Xronologik
                  </button>
                </div>
              </div>

              {/* Ko'rish */}
              <div className="flex flex-col min-h-0">
                <div className="flex items-center gap-2 px-4 py-2 border-b border-ds-border">
                  <span className="text-[13px] font-semibold text-ds-fg truncate flex-1">{selTitle}</span>
                  {sel !== 'sxema' && (
                    <button type="button" onClick={print} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-ds-border text-xs text-ds-fg hover:border-ds-accent cursor-pointer transition-colors">
                      <Printer className="w-3.5 h-3.5" /> Chop etish
                    </button>
                  )}
                </div>
                <div ref={viewRef} className="flex-1 overflow-auto overscroll-contain bg-ds-surface-2/50 p-4" data-theme="light">
                  <AnimatePresence mode="wait">
                    <motion.div key={sel} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
                      <div id="case-folder-doc" className={sel === 'sxema' ? '' : 'mx-auto w-max'} style={sel === 'sxema' ? undefined : ({ zoom } as React.CSSProperties)}>
                        {renderDoc(sel)}
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
  return createPortal(ui, document.body);
};
