// 5-bosqich: so'roqlar doskasi — guvoh, jabrlanuvchi, ushlab turish, gumon qilinuvchi.
// Gumon qilinuvchi «Karimov ushlandi» xabaridan va ushlab turish rasmiylashtirilgandan keyin ochiladi.
// Xabar keladi: Karimovga ishora qiluvchi ekspertiza xulosasi kelganda yoki jabrlanuvchi ustalar haqida aytganda
// yoki guvoh va jabrlanuvchi so'roqlari tugaganda (stage5Engine.detainReady).
import React, { useEffect, useState } from 'react';
import { CheckCircle2, ChevronRight, FileText, Lock, MessageSquareText, Radio, ShieldAlert, UserRound } from 'lucide-react';
import type { PersonId, RouteStore } from './routeStore';
import { PERSONS } from './stage5Data';
import { detainReady } from './stage5Engine';
import { Stage5Room } from './Stage5Room';
import { PersonPortrait } from './PersonPortrait';
import { Stage5Detention } from './Stage5Detention';
import { PhoneCall } from './PhoneCall';
import { useNow, saidaSay } from './expertiseClock';

const ORDER: Array<PersonId | 'ushlash'> = ['guvoh', 'jabrlanuvchi', 'ushlash', 'gumon'];

export const Stage5Interrogations: React.FC<{ store: RouteStore }> = ({ store }) => {
  const { route, patch } = store;
  const s5 = route.s5;
  const now = useNow(!s5.detainEvent, 2000);
  const [call, setCall] = useState(false);

  useEffect(() => {
    if (!s5.detainEvent && detainReady(route, now)) {
      patch((r) => ({ s5: { ...r.s5, detainEvent: true } }));
      setCall(true);
    }
  }, [s5.detainEvent, route, now, patch]);

  // 5-bosqich yakuni: uchala so'roq bayonnomasi qabul qilingan va ushlab turish rasmiylashtirilgan
  const allDone = s5.det.done && (['guvoh', 'jabrlanuvchi', 'gumon'] as const).every((k) => s5.persons[k].doc.accepted);
  useEffect(() => {
    if (allDone && !s5.done) {
      patch((r) => ({ s5: { ...r.s5, done: true } }));
      saidaSay('Barcha so‘roqlar rasmiylashtirildi. Keyingi bosqich — ayblov va ayblov xulosasi.', 'news');
    }
  }, [allDone, s5.done, patch]);

  const open = (id: PersonId | 'ushlash' | null) => {
    patch((r) => ({ s5: { ...r.s5, active: id } }));
    try {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      /* e'tiborsiz */
    }
  };

  const status = (id: PersonId | 'ushlash') => {
    if (id === 'ushlash') return !s5.detainEvent ? { t: 'Kutilmoqda', lock: true } : s5.det.done ? { t: 'Rasmiylashtirildi', done: true } : { t: 'Qaror kutilmoqda', now: true };
    const p = s5.persons[id];
    if (id === 'gumon' && !s5.det.done) return { t: s5.detainEvent ? 'Avval ushlab turish' : 'Shaxs aniqlanmagan', lock: true };
    if (p.doc.accepted) return { t: 'Bayonnoma tikildi', done: true };
    if (p.finished) return { t: 'Bayonnoma yozilmoqda', now: true };
    if (p.preDone) return { t: 'So‘roq davom etmoqda', now: true };
    return { t: 'Boshlanmagan' };
  };

  const phone = (
    <PhoneCall<'ok'>
        open={call}
        caller="Kapitan Ergashev D."
        role="Tezkor vakil, Yunusobod tumani IIB"
        icon={Radio}
        voice="tezkor"
        lines={[
          'Tergovchi, xushxabar: gumondorni topdik!',
          'Karimov Sardor Baxtiyorovich, 1998-yilda tug‘ilgan, Chilonzorda yashaydi. Ilgari o‘g‘rilik uchun sudlangan.',
          'Uyidan olib keldik, qarshilik qilmadi. O‘ng kaftida yangi kesik, oyog‘ida «Nike» krossovka, yukxonada montirovka. Ushlab turish bo‘yicha qaroringiz kerak.',
        ]}
        okText="Ushlab turishga o‘tish"
        onDone={() => {
          setCall(false);
          saidaSay('Gumon qilinuvchi olib kelindi. Ushlash asosini JPK 221 bo‘yicha aniq belgilang: barcha asoslar ham to‘g‘ri kelavermaydi.', 'news');
          open('ushlash');
        }}
      />
  );

  if (s5.active === 'ushlash')
    return (
      <>
        <Stage5Detention store={store} onBack={() => open(null)} />
        {phone}
      </>
    );
  if (s5.active)
    return (
      <>
        <Stage5Room store={store} pid={s5.active} onBack={() => open(null)} />
        {phone}
      </>
    );

  return (
    <div className="space-y-4">
      <section className="rounded-[28px] bg-ds-surface px-5 py-4 ds-rise">
        <h2 className="text-lg font-bold text-ds-fg flex items-center gap-2"><MessageSquareText className="w-5 h-5 text-ds-accent" /> So‘roqlar doskasi</h2>
        <p className="text-[13px] text-ds-muted mt-1">
          Har bir shaxsni alohida so‘roq qiling: tayyorgarlik → erkin hikoya va savollar, bayonnomani shu payt parallel yozasiz. Tartibni o‘zingiz tanlaysiz; gumon qilinuvchi ushlangandan keyin 24 soat ichida so‘roq qilinadi (JPK 110).
        </p>
      </section>

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {ORDER.map((id) => {
          const st = status(id);
          const title = id === 'ushlash' ? 'Ushlab turish' : PERSONS[id].role;
          const name = id === 'ushlash' ? 'Karimov S.B.' : PERSONS[id].fio;
          const Icon = id === 'ushlash' ? ShieldAlert : st.done ? FileText : UserRound;
          return (
            <button
              key={id}
              type="button"
              disabled={st.lock}
              onClick={() => open(id)}
              className={`text-left rounded-[24px] p-4 border-2 transition-colors ${st.lock ? 'border-ds-border bg-ds-surface opacity-60 cursor-not-allowed' : st.done ? 'border-ds-success/40 bg-ds-surface cursor-pointer' : st.now ? 'border-ds-accent bg-ds-accent/5 cursor-pointer' : 'border-ds-border bg-ds-surface hover:border-ds-border-strong cursor-pointer'}`}
            >
              <div className="flex items-center gap-2">
                {id === 'ushlash' ? (
                  <span className={`w-10 h-10 rounded-2xl flex items-center justify-center ${st.done ? 'bg-ds-success/15 text-ds-success' : 'bg-ds-primary/12 text-ds-primary'}`}>
                    {st.lock ? <Lock className="w-4 h-4" /> : <Icon className="w-5 h-5" />}
                  </span>
                ) : (
                  <span className="relative">
                    <PersonPortrait pid={id} size="sm" concealed={st.lock} />
                    {(st.lock || st.done) && (
                      <span className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center ring-2 ring-ds-surface ${st.done ? 'bg-ds-success text-white' : 'bg-ds-surface-2 text-ds-muted'}`}>
                        {st.lock ? <Lock className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                      </span>
                    )}
                  </span>
                )}
                <span className="text-xs font-bold uppercase tracking-wider text-ds-accent">{title}</span>
                {!st.lock && <ChevronRight className="w-4 h-4 ml-auto text-ds-muted" />}
              </div>
              <div className="mt-2 font-bold text-ds-fg leading-tight">{name}</div>
              <div className={`mt-1 text-[13px] flex items-center gap-1 ${st.done ? 'text-ds-success' : 'text-ds-muted'}`}>
                {st.done && <CheckCircle2 className="w-3.5 h-3.5" />}
                {st.t}
              </div>
            </button>
          );
        })}
      </div>
      {phone}
    </div>
  );
};
