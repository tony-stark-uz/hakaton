// 2-bosqich: voqea joyini real fotosuratlar asosida ko'zdan kechirish (JPK 135–141).
// Voqea joyida faqat 1-bosqichda olingan jihozlar bo'ladi.
import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Circle,
  FileText,
  Flashlight,
  Lock,
  Minus,
  Package,
  Plus,
  RotateCcw,
  ShieldAlert,
  Video,
} from 'lucide-react';
import { PACKAGES, PackageKind, SCENE_CASE, SCENE_ZONES } from './stage2Data';
import { Mail, Package as PackageIcon, ShoppingBag, WifiOff, type LucideIcon } from 'lucide-react';
import { RouteStore, SeizedItem, Stage2State } from './routeStore';
import { ChoiceIcon, IconTone } from './ChoiceIcon';
import { AnimatePresence, motion } from 'motion/react';
import { playShutter, playSuccess } from './sfx';
import { ScenePlan, roomAt } from './ScenePlan';
import { Stage2Debrief } from './Stage2Debrief';
import { panoAngle } from './panoMath';
import type { PanoOverlay } from './Pano360';

// three.js og'ir — 360° ko'ruvchi faqat kerak bo'lganda yuklanadi
const Pano360 = lazy(() => import('./Pano360'));

const UV_FILTER = 'grayscale(1) brightness(0.4) sepia(1) hue-rotate(215deg) saturate(3.5)';
/** Dalilni "topish" radiusi (gradus) */
const HIT_DEG = 5;

const PKG_ICONS: Record<PackageKind, { icon: LucideIcon; tone: IconTone }> = {
  qogoz: { icon: Mail, tone: 'warning' },
  karton: { icon: PackageIcon, tone: 'primary' },
  polietilen: { icon: ShoppingBag, tone: 'accent' },
  ekranlangan: { icon: WifiOff, tone: 'violet' },
};

type Seized = SeizedItem;

interface Violation {
  id: string;
  text: string;
  law: string;
}

const ALL = SCENE_ZONES.flatMap((z) => z.evidence.map((e) => ({ ...e, zoneId: z.id })));
const REAL = ALL.filter((e) => !e.distractor);

export const Stage2Scene: React.FC<{ store: RouteStore }> = ({ store }) => {
  const kit = store.route.kit;
  const hasUV = kit.includes('uv');
  const hasVideo = kit.includes('video');
  const hasScale = kit.includes('belgilar');
  const hasGloves = kit.includes('himoya');
  const packOptions = PACKAGES.filter((p) => (kit.includes('qadoq') ? true : kit.includes('polietilen') && p.id === 'polietilen'));
  const arrival = (() => {
    const t = 2 * 60 + 17 + (store.route.minutes || 22);
    return `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
  })();
  const [zoneId, setZoneId] = useState(SCENE_ZONES[0].id);
  // Saqlanadigan holat (sahifa yangilansa ham qoladi)
  const s2 = store.route.s2;
  const setS2 =
    <K extends keyof Stage2State>(k: K) =>
    (v: Stage2State[K] | ((prev: Stage2State[K]) => Stage2State[K])) =>
      store.patch((r) => ({
        s2: { ...r.s2, [k]: typeof v === 'function' ? (v as (p: Stage2State[K]) => Stage2State[K])(r.s2[k]) : v },
      }));
  const visited = s2.visited;
  const setVisited = setS2('visited');
  const cordon = s2.cordon;
  const setCordon = setS2('cordon');
  const recAt = s2.recAt;
  const setRecAt = setS2('recAt');
  const [uv, setUv] = useState(false);
  const [zoom, setZoom] = useState(1);
  const seized = s2.seized;
  const overview = s2.overview ?? [];
  const setOverview = setS2('overview');
  const [flash, setFlash] = useState(0);
  const [debriefOpen, setDebriefOpen] = useState(false);
  const [showMissed, setShowMissed] = useState(false);
  const setSeized = setS2('seized');
  const [selected, setSelected] = useState<string | null>(null);
  const violations: Violation[] = store.route.violations.filter((v) => v.stage === 2);
  const [ping, setPing] = useState<{ x: number; y: number; hit: boolean; key: number } | null>(null);
  const finished = store.route.stage2Done;
  const frame = useRef<HTMLDivElement>(null);
  const setFinished = (v: boolean) => store.patch({ stage2Done: v });

  const zone = SCENE_ZONES.find((z) => z.id === zoneId)!;
  const evById = (id: string) => ALL.find((e) => e.id === id)!;

  const addViolation = (v: Violation, cost = 5) => store.addViolation({ ...v, id: `s2-${v.id}`, stage: 2, cost });

  const goZone = (id: string) => {
    setZoneId(id);
    setVisited((v) => (v.includes(id) ? v : [...v, id]));
    setZoom(1);
    setSelected(null);
  };

  // Statik bosqich: xona hech narsaga tegmasdan umumiy suratga olinadi
  const takeOverview = () => {
    if (overview.includes(zone.id)) return;
    playShutter();
    setFlash((f) => f + 1);
    setOverview((o) => [...(o ?? []), zone.id]);
  };
  const staticDone = overview.length === SCENE_ZONES.length;

  const realFound = seized.filter((s) => !evById(s.id).distractor);
  const missed = REAL.filter((e) => !seized.some((s) => s.id === e.id));
  const planOk = (s: Seized) => Boolean(s.plan && roomAt(s.plan.x, s.plan.y) === s.zoneId);
  const planDone = seized.length > 0 && seized.every(planOk);
  useEffect(() => {
    if (store.route.stage2Found !== realFound.length) store.patch({ stage2Found: realFound.length });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [realFound.length]);
  const packedOk = realFound.filter((s) => s.photographed && s.sealed && s.pkg === evById(s.id).pkg);
  const steps = [
    { label: 'Joyni qo‘riqlashga olish', done: cordon },
    { label: 'Videoyozuvni yoqish', done: recAt !== null },
    { label: `Statik: xonalarni umumiy suratga olish (${overview.length}/${SCENE_ZONES.length})`, done: staticDone },
    { label: 'Barcha xonalarni ko‘rish', done: visited.length === SCENE_ZONES.length },
    { label: `Dalillarni topish (${realFound.length}/${REAL.length})`, done: realFound.length === REAL.length },
    { label: `Suratga olish va muhrlash (${packedOk.length}/${REAL.length})`, done: packedOk.length === REAL.length },
    { label: `Sxemaga joylashtirish (${seized.filter(planOk).length}/${seized.length})`, done: planDone },
    { label: 'Bayonnomani tuzish', done: finished },
  ];

  // Panoramada bosilgan nuqta (x, y — rasm foizlarida); dalil burchak masofasi bo'yicha qidiriladi
  const onSearchClick = (x: number, y: number) => {
    if (!cordon) {
      addViolation({ id: 'cordon', text: 'Ko‘zdan kechirish joy qo‘riqlashga olinmasdan boshlandi — izlar buzilishi mumkin.', law: 'JPK 135–141' });
    }
    const hit = zone.evidence
      .filter((e) => (!e.uvOnly || uv) && !seized.some((s) => s.id === e.id))
      .map((e) => ({ e, d: panoAngle(e.x, e.y, x, y) }))
      .filter((c) => c.d < HIT_DEG)
      .sort((a, b) => a.d - b.d)[0]?.e;
    setPing({ x, y, hit: Boolean(hit), key: Date.now() });
    if (!hit) return;
    if (!overview.includes(zone.id)) {
      addViolation({ id: `static-${zone.id}`, text: `${zone.name}: dalil xona umumiy suratga olinmasdan ushlandi — dastlabki holati qayd etilmadi.`, law: 'JPK 135–141' });
    }
    if (!hasGloves) {
      addViolation({ id: 'gloves', text: 'Dalillar himoya qo‘lqoplarisiz ushlandi — tergovchining o‘z izlari va DNKsi qoldi.', law: 'JPK 135–141' });
    }
    if (recAt === null) {
      addViolation({ id: 'rec', text: 'Dalil videoyozuvsiz topildi. O‘ta og‘ir jinoyat bo‘yicha voqea joyini ko‘zdan kechirish videoga olinishi shart.', law: 'JPK 91-modda 4-qism' });
    }
    if (hit.distractor) {
      addViolation({ id: `dis-${hit.id}`, text: `«${hit.title}» ishga aloqasiz predmet sifatida olib qo‘yildi.`, law: 'JPK 81-modda' });
    }
    if (!hit.distractor) playSuccess();
    const no = seized.length + 1;
    setSeized((s) => [...s, { id: hit.id, zoneId: zone.id, no, photographed: false, sealed: false }]);
    setSelected(hit.id);
  };

  const update = (id: string, patch: Partial<Seized>) => setSeized((s) => s.map((x) => (x.id === id ? { ...x, ...patch } : x)));

  const choosePkg = (id: string, pkg: PackageKind) => {
    // Qayta bosish — qadoq tanlovini bekor qiladi (muhrlanmagan bo'lsa)
    const curItem = s2.seized.find((x) => x.id === id);
    if (curItem && !curItem.sealed && curItem.pkg === pkg) {
      update(id, { pkg: undefined });
      return;
    }
    const ev = evById(id);
    if (!ev.distractor && ev.pkg !== pkg) {
      addViolation({ id: `pkg-${id}`, text: `«${ev.title}» noto‘g‘ri qadoqlandi. ${ev.pkgWhy ?? ''}`, law: 'JPK 137-modda' });
    }
    update(id, { pkg });
  };

  const sealedNotPhoto = (id: string) => {
    const s = seized.find((x) => x.id === id)!;
    if (!s.photographed) {
      addViolation({ id: `photo-${id}`, text: `«${evById(id).title}» suratga olinmasdan muhrlandi — topilgan holati qayd etilmadi.`, law: 'JPK 137-modda' });
    }
    update(id, { sealed: true });
  };

  const protocol = useMemo(() => {
    const lines = seized
      .filter((s) => s.sealed)
      .map((s) => {
        const e = evById(s.id);
        const z = SCENE_ZONES.find((zz) => zz.id === s.zoneId)!;
        const p = PACKAGES.find((pp) => pp.id === s.pkg);
        return `${s.no}. ${e.title} — ${z.name.toLowerCase()}da topildi. ${e.detail} ${s.photographed ? 'Masshtab bilan suratga olindi.' : ''} ${p ? p.label.toLowerCase() + 'ga' : ''} joylandi va muhrlandi.`;
      });
    return lines;
  }, [seized]);

  const reset = () => {
    setZoneId(SCENE_ZONES[0].id);
    store.patch({ s2: { visited: [SCENE_ZONES[0].id], cordon: false, recAt: null, seized: [], overview: [] } });
    setShowMissed(false);
    setUv(false);
    setZoom(1);
    setSelected(null);
    store.patch((r) => ({ violations: r.violations.filter((v) => v.stage !== 2), stage2Done: false }));
    setFinished(false);
  };

  // Panorama ustidagi belgilar: UV izlari, raqamli belgilar, topilmaganlar, bosish izi
  const overlays: PanoOverlay[] = [
    ...(uv
      ? zone.evidence
          .filter((e) => e.uvOnly)
          .map((e) => ({
            key: `uv-${e.id}`,
            x: e.x,
            y: e.y,
            node: <span className="block w-12 h-7 rounded-full" style={{ background: 'radial-gradient(closest-side, rgba(190,255,120,0.85), rgba(120,255,200,0.25), transparent)', filter: 'blur(1px)' }} />,
          }))
      : []),
    ...seized
      .filter((s) => s.zoneId === zone.id)
      .map((s) => {
        const e = evById(s.id);
        return {
          key: `m-${s.id}`,
          x: e.x,
          y: e.y,
          anchor: 'bottom' as const,
          interactive: true,
          node: (
            <motion.button
              initial={{ y: -40, scale: 0, opacity: 0 }}
              animate={{ y: 0, scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 420, damping: 16 }}
              type="button"
              onPointerUp={(ev) => ev.stopPropagation()}
              onPointerDown={(ev) => ev.stopPropagation()}
              onClick={() => setSelected((cur) => (cur === s.id ? null : s.id))}
              className={`origin-bottom flex flex-col items-center cursor-pointer ${selected === s.id ? 'scale-110' : ''}`}
              aria-label={`${s.no}-dalil: ${e.title}`}
            >
              <span className={`px-1.5 py-0.5 rounded-t-md text-xs font-black font-mono shadow-lg ${selected === s.id ? 'bg-white text-[#1F1300]' : 'bg-amber-400 text-[#1F1300]'}`}>{s.no}</span>
              <span className="w-0 h-0 border-x-[7px] border-x-transparent border-t-[7px] border-t-amber-500" />
            </motion.button>
          ),
        };
      }),
    ...(showMissed
      ? missed
          .filter((e) => e.zoneId === zone.id)
          .map((e, i) => ({
            key: `miss-${e.id}`,
            x: e.x,
            y: e.y,
            node: (
              <motion.span
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: i * 0.12, type: 'spring' }}
                className="flex flex-col items-center"
              >
                <span className="w-12 h-12 rounded-full border-[3px] border-dashed border-red-500 bg-red-500/15 animate-pulse" />
                <span className="mt-1 px-2 py-0.5 rounded-md bg-red-600 text-white text-[11px] font-bold whitespace-nowrap shadow-lg">{e.title}</span>
              </motion.span>
            ),
          }))
      : []),
    ...(ping
      ? [{ key: `ping-${ping.key}`, x: ping.x, y: ping.y, node: <span className={`block w-10 h-10 rounded-full border-2 animate-ping ${ping.hit ? 'border-amber-300' : 'border-white/60'}`} /> }]
      : []),
  ];

  const sel = selected ? seized.find((s) => s.id === selected) : null;
  const selEv = selected ? evById(selected) : null;

  return (
    <div className="space-y-4">
      {/* Sarlavha */}
      <section className="rounded-[28px] bg-ds-surface p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="text-xs font-mono text-ds-accent">Voqea joyini ko‘zdan kechirish · JPK 135–141 · yetib keldingiz {arrival}</div>
          <h1 className="text-2xl font-extrabold text-ds-fg mt-1">{SCENE_CASE.address}</h1>
          <p className="text-sm text-ds-muted mt-1 max-w-3xl">{SCENE_CASE.call}</p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setCordon(true)}
            disabled={cordon}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-colors cursor-pointer disabled:cursor-default ${cordon ? 'border-ds-success/40 bg-ds-success/10 text-ds-success' : 'border-ds-border-strong bg-ds-surface-2 text-ds-fg hover:border-ds-accent'}`}
          >
            <Lock className="w-4 h-4" /> {cordon ? 'Joy qo‘riqlanmoqda' : 'Joyni qo‘riqlashga olish'}
          </button>
          <button
            type="button"
            onClick={() => setRecAt((v) => (v === null ? Date.now() : v))}
            disabled={!hasVideo}
            title={hasVideo ? undefined : 'Videokamera olinmagan'}
            className={`disabled:opacity-40 disabled:cursor-not-allowed ${`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-colors cursor-pointer ${recAt !== null ? 'border-ds-danger/50 bg-ds-danger/10 text-ds-danger' : 'border-ds-border-strong bg-ds-surface-2 text-ds-fg hover:border-ds-accent'}`}`}
          >
            {recAt !== null ? <span className="w-2.5 h-2.5 rounded-full bg-ds-danger animate-pulse" /> : <Video className="w-4 h-4" />}
            {!hasVideo ? 'Videokamera yo‘q' : recAt !== null ? 'REC · videoyozuv' : 'Videoyozuvni yoqish'}
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-4 items-start">
        {/* Ko'ruvchi */}
        <section className="space-y-3">
          {/* Ko'zdan kechirish bosqichlari: statik → dinamik */}
          <div className="grid sm:grid-cols-2 gap-2" aria-label="Ko‘zdan kechirish bosqichlari">
            {[
              { n: 1, t: 'Statik bosqich', d: `Hech narsaga tegmang — har bir xonani umumiy suratga oling (${overview.length}/${SCENE_ZONES.length})`, on: !staticDone && !finished, done: staticDone },
              { n: 2, t: 'Dinamik bosqich', d: 'Dalillarni toping, masshtab bilan suratga oling, qadoqlang va muhrlang', on: staticDone && !finished, done: finished },
            ].map((ph) => (
              <div
                key={ph.n}
                className={`relative overflow-hidden rounded-2xl border p-3 flex gap-3 transition-colors ${ph.on ? 'border-ds-accent bg-ds-accent/10' : ph.done ? 'border-ds-success/40 bg-ds-success/10' : 'border-ds-border bg-ds-surface'}`}
              >
                <span className={`w-8 h-8 shrink-0 rounded-xl flex items-center justify-center text-sm font-black ${ph.done ? 'bg-ds-success text-white' : ph.on ? 'bg-ds-accent text-[#04121A]' : 'bg-ds-bg text-ds-muted'}`}>
                  {ph.done ? <CheckCircle2 className="w-4 h-4" /> : ph.n}
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-ds-fg">{ph.t}</div>
                  <div className="text-[12px] text-ds-muted leading-snug">{ph.d}</div>
                </div>
                {ph.n === 1 && (
                  <motion.span
                    className="absolute left-0 bottom-0 h-[3px] bg-ds-success"
                    initial={false}
                    animate={{ width: `${(overview.length / SCENE_ZONES.length) * 100}%` }}
                  />
                )}
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Xonalar">
              {SCENE_ZONES.map((z) => (
                <button
                  key={z.id}
                  role="tab"
                  aria-selected={z.id === zoneId}
                  type="button"
                  onClick={() => goZone(z.id)}
                  className={`group relative w-28 h-16 rounded-xl overflow-hidden border-2 transition-[color,background-color,border-color,box-shadow,transform,opacity] cursor-pointer ${z.id === zoneId ? 'border-ds-accent' : 'border-transparent opacity-70 hover:opacity-100'}`}
                >
                  <img src={z.img} alt="" className="absolute inset-0 w-full h-full object-cover" />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                  <span className="absolute left-2 bottom-1 text-[11px] font-semibold text-white">{z.name}</span>
                  {overview.includes(z.id) ? (
                    <Camera className="absolute right-1.5 top-1.5 w-3.5 h-3.5 text-ds-success" aria-label="umumiy surat olingan" />
                  ) : visited.includes(z.id) ? (
                    <CheckCircle2 className="absolute right-1.5 top-1.5 w-3.5 h-3.5 text-white/70" />
                  ) : null}
                  {showMissed && missed.some((e) => e.zoneId === z.id) && (
                    <span className="absolute left-1.5 top-1.5 min-w-5 h-5 px-1 rounded-full bg-ds-danger text-white text-[10px] font-bold flex items-center justify-center">
                      {missed.filter((e) => e.zoneId === z.id).length}
                    </span>
                  )}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setUv((v) => !v)}
                disabled={!hasUV}
                title={hasUV ? undefined : 'UV-fonar olinmagan'}
                className={`disabled:opacity-40 disabled:cursor-not-allowed ${`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${uv ? 'border-violet-400/60 bg-ds-accent-2/25 text-violet-200 light:text-violet-700' : 'border-ds-border-strong bg-ds-surface text-ds-fg hover:border-ds-accent'}`}`}
              >
                <Flashlight className="w-4 h-4" /> {hasUV ? 'UV-fonar' : 'UV-fonar yo‘q'}
              </button>
              <button type="button" aria-label="Kichraytirish" onClick={() => setZoom((z) => Math.max(1, z - 0.5))} className="w-9 h-9 rounded-xl border border-ds-border-strong bg-ds-surface flex items-center justify-center text-ds-fg hover:border-ds-accent cursor-pointer"><Minus className="w-4 h-4" /></button>
              <span className="w-12 text-center text-xs font-mono text-ds-muted">{Math.round(zoom * 100)}%</span>
              <button type="button" aria-label="Kattalashtirish" onClick={() => setZoom((z) => Math.min(4, z + 0.5))} className="w-9 h-9 rounded-xl border border-ds-border-strong bg-ds-surface flex items-center justify-center text-ds-fg hover:border-ds-accent cursor-pointer"><Plus className="w-4 h-4" /></button>
            </div>
          </div>

          <div ref={frame} className="relative rounded-[28px] overflow-hidden bg-black select-none h-[62vh] min-h-[420px]">
            <Suspense fallback={<div className="absolute inset-0 flex items-center justify-center text-sm text-white/70">Panorama yuklanmoqda…</div>}>
              <Pano360
                key={zone.id}
                src={zone.img}
                alt={`${zone.name} — 360° panorama`}
                initialX={zone.view}
                zoom={zoom}
                onZoom={setZoom}
                filter={uv ? UV_FILTER : undefined}
                onPick={onSearchClick}
                overlays={overlays}
              />
            </Suspense>
            {/* Fotoapparat chaqnashi */}
            <AnimatePresence>
              {flash > 0 && (
                <motion.span
                  key={flash}
                  className="pointer-events-none absolute inset-0 bg-white"
                  initial={{ opacity: 0.9 }}
                  animate={{ opacity: 0 }}
                  transition={{ duration: 0.5 }}
                />
              )}
            </AnimatePresence>
            {/* Umumiy surat tugmasi */}
            <div className="absolute right-3 top-3" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
              {overview.includes(zone.id) ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-black/60 text-[12px] font-semibold text-emerald-300">
                  <CheckCircle2 className="w-4 h-4" /> Umumiy surat olingan
                </span>
              ) : (
                <motion.button
                  type="button"
                  onClick={takeOverview}
                  animate={{ boxShadow: ['0 0 0 0 rgba(0,194,255,0.7)', '0 0 0 12px rgba(0,194,255,0)'] }}
                  transition={{ duration: 1.4, repeat: Infinity }}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-ds-accent text-[#04121A] text-sm font-bold cursor-pointer"
                >
                  <Camera className="w-4 h-4" /> Umumiy surat (obzor)
                </motion.button>
              )}
            </div>
            <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2">
              {recAt !== null && <span className="px-2 py-1 rounded-md bg-black/60 text-[11px] font-mono text-red-300 flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />REC</span>}
              <span className="px-2 py-1 rounded-md bg-black/60 text-[11px] text-white">{zone.name}</span>
            </div>
            {zone.credit && (
              <span className="pointer-events-none absolute right-3 bottom-3 px-2 py-0.5 rounded bg-black/50 text-[10px] text-white/80">{zone.credit}</span>
            )}
          </div>
          <p className="text-[13px] text-ds-muted">
            <b className="text-ds-fg">{zone.name}:</b> {zone.note} 360°: sudrab atrofga qarang (yoki strelkalar) · g‘ildirak bilan
            yaqinlashtiring · dalil deb hisoblagan joyni bosing · yashirin izlar uchun UV-fonarni yoqing.
          </p>
        </section>

        {/* O'ng panel */}
        <aside className="space-y-3">
          <div className="rounded-[28px] bg-ds-surface p-4">
            <div className="text-xs font-semibold text-ds-muted mb-2">Ko‘zdan kechirish tartibi</div>
            <ol className="space-y-1.5">
              {steps.map((s, i) => (
                <li key={i} className={`flex items-center gap-2 text-sm ${s.done ? 'text-ds-fg' : 'text-ds-muted'}`}>
                  {s.done ? <CheckCircle2 className="w-4 h-4 text-ds-success shrink-0" /> : <Circle className="w-4 h-4 shrink-0" />}
                  {s.label}
                </li>
              ))}
            </ol>
          </div>

          {sel && selEv && (
            <div className="rounded-[28px] border border-amber-400/40 bg-ds-surface p-4 space-y-3">
              <div>
                <div className="text-[11px] font-mono text-amber-300 light:text-amber-600">{sel.no}-raqamli dalil</div>
                <div className="text-base font-bold text-ds-fg">{selEv.title}</div>
                <div className="text-xs text-ds-muted mt-0.5">{selEv.detail}</div>
              </div>
              <button
                type="button"
                disabled={sel.photographed || !hasScale}
                onClick={() => update(sel.id, { photographed: true })}
                className={`w-full inline-flex items-center justify-center gap-2 py-2 rounded-xl text-sm font-semibold border cursor-pointer disabled:cursor-default ${sel.photographed ? 'border-ds-success/40 text-ds-success bg-ds-success/10' : 'border-ds-border-strong text-ds-fg bg-ds-surface-2 hover:border-ds-accent'}`}
              >
                <Camera className="w-4 h-4" /> {!hasScale ? 'Masshtab va belgilar olinmagan' : sel.photographed ? 'Masshtab bilan suratga olindi' : 'Masshtab bilan suratga olish'}
              </button>
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-ds-muted flex items-center gap-1.5"><Package className="w-3.5 h-3.5" /> Qadoqlash</div>
                {packOptions.length === 0 && <div className="text-[12px] text-ds-danger">Qadoqlash materiallari olinmagan.</div>}
                {packOptions.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    disabled={sel.sealed}
                    onClick={() => choosePkg(sel.id, p.id)}
                    className={`group w-full text-left px-3 py-2.5 rounded-2xl border text-sm cursor-pointer disabled:cursor-default flex items-center gap-3 ${sel.pkg === p.id ? 'border-ds-accent bg-ds-accent/10 text-ds-fg' : 'border-ds-border text-ds-fg/85 hover:border-ds-border-strong'}`}
                  >
                    <ChoiceIcon icon={PKG_ICONS[p.id].icon} tone={PKG_ICONS[p.id].tone} active={sel.pkg === p.id} size="sm" />
                    <span className="min-w-0">
                      <span className="block font-semibold">{p.label}</span>
                      <span className="block text-[11px] text-ds-muted">{p.hint}</span>
                    </span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={!sel.pkg || sel.sealed}
                onClick={() => sealedNotPhoto(sel.id)}
                className="w-full py-2.5 rounded-xl text-sm font-bold bg-ds-primary hover:bg-ds-primary-hover text-white disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
              >
                {sel.sealed ? 'Muhrlangan ✓' : 'Muhrlash va birkalash'}
              </button>
            </div>
          )}

          <div className="rounded-[28px] bg-ds-surface p-4">
            <div className="text-xs font-semibold text-ds-muted mb-2">Olib qo‘yilganlar ({seized.length})</div>
            {seized.length === 0 && <div className="text-sm text-ds-muted">Hali hech narsa topilmadi.</div>}
            <ul className="space-y-1">
              {seized.map((s) => {
                const e = evById(s.id);
                return (
                  <li key={s.id}>
                    <button type="button" onClick={() => { goZone(s.zoneId); setSelected(s.id); }} className="w-full flex items-center justify-between gap-2 text-sm py-1 text-left cursor-pointer hover:text-ds-accent">
                      <span className="truncate"><b className="font-mono text-amber-300 light:text-amber-600 mr-1.5">{s.no}</b>{e.title}</span>
                      <span className="text-[11px] shrink-0 text-ds-muted">{s.sealed ? 'muhrlangan' : s.pkg ? 'qadoqlangan' : 'ochiq'}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {violations.length > 0 && (
            <div className="rounded-[28px] border border-ds-danger/40 bg-ds-danger/10 p-4 space-y-2">
              <div className="text-xs font-semibold text-ds-danger flex items-center gap-1.5"><ShieldAlert className="w-4 h-4" /> Protsessual xatolar ({violations.length})</div>
              {violations.map((v) => (
                <div key={v.id} className="text-[13px] text-ds-fg/90 leading-snug">
                  {v.text} <span className="font-mono text-[11px] text-ds-danger">{v.law}</span>
                </div>
              ))}
            </div>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              disabled={!seized.some((s) => s.sealed) || !planDone}
              onClick={() => {
                setFinished(true);
                store.patch({ stage2Done: true });
                setDebriefOpen(true);
              }}
              className="flex-1 inline-flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold bg-ds-primary hover:bg-ds-primary-hover text-white disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
            >
              <FileText className="w-4 h-4" /> Bayonnomani tuzish
            </button>
            <button type="button" onClick={reset} aria-label="Voqea joyini qaytadan ko‘zdan kechirish" title="Qaytadan" className="px-3 rounded-xl border border-ds-border-strong text-ds-muted hover:text-ds-fg cursor-pointer"><RotateCcw className="w-4 h-4" /></button>
          </div>
        </aside>
      </div>

      {!finished && seized.length > 0 && !planDone && (
        <p className="text-[13px] text-ds-muted -mt-1">Bayonnoma tuzish uchun barcha olib qo‘yilgan dalillarni pastdagi sxemaga to‘g‘ri xonaga joylashtiring.</p>
      )}

      <ScenePlan
        items={seized.map((s) => ({ ...s, title: evById(s.id).title }))}
        onPlace={(id, pos) => update(id, { plan: pos })}
        readOnly={finished}
      />

      {finished && missed.length > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => setDebriefOpen(true)} className="px-4 py-2 rounded-xl border border-ds-border text-sm font-semibold text-ds-fg hover:border-ds-accent/60 cursor-pointer transition-colors">
            2-bosqich yakunini ochish
          </button>
          <button
            type="button"
            onClick={() => setShowMissed((v) => !v)}
            aria-pressed={showMissed}
            className={`px-4 py-2 rounded-xl border text-sm font-semibold cursor-pointer transition-colors ${showMissed ? 'border-ds-danger/50 bg-ds-danger/10 text-ds-danger' : 'border-ds-border text-ds-fg hover:border-ds-danger/50'}`}
          >
            {showMissed ? 'Topilmaganlarni yashirish' : `Topilmaganlarni ko‘rsatish (${missed.length})`}
          </button>
        </div>
      )}

      <Stage2Debrief
        open={debriefOpen}
        found={REAL.filter((e) => seized.some((s) => s.id === e.id))}
        missed={missed}
        packedOk={packedOk.length}
        violations={store.route.violations.filter((v) => v.stage === 2)}
        onShowMissed={() => {
          setDebriefOpen(false);
          setShowMissed(true);
          const z = missed[0]?.zoneId;
          if (z) setZoneId(z);
          frame.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }}
        onClose={() => setDebriefOpen(false)}
      />

      {finished && (
        <section data-theme="light" className="rounded-[28px] bg-ds-surface text-ds-fg p-6 sm:p-8 space-y-3 font-serif">
          <div className="text-center">
            <div className="text-xs uppercase tracking-widest text-ds-muted">Jinoyat ishi № {SCENE_CASE.caseNumber}</div>
            <h2 className="text-xl font-bold mt-1">Voqea sodir bo‘lgan joyni ko‘zdan kechirish bayonnomasi (loyiha)</h2>
          </div>
          <p className="text-sm leading-relaxed">
            Tergovchi tergov-tezkor guruh tarkibida JPK 135–141-moddalariga muvofiq {SCENE_CASE.address} manzilidagi voqea joyini
            ko‘zdan kechirdi. Ko‘zdan kechirish {recAt !== null ? 'videoyozuv orqali qayd etildi' : 'VIDEOYOZUVSIZ o‘tkazildi'}. Statik
            bosqichda {overview.length} ta joy (hovli va xonalar) umumiy suratga olindi{overview.length < SCENE_ZONES.length ? ` (${SCENE_ZONES.length - overview.length} tasi olinmadi)` : ''}.
            Bosqinchining kirish joyi — {SCENE_CASE.entry}; chiqish yo‘li — {SCENE_CASE.exit}.
            Dinamik bosqichda quyidagilar topildi va olib qo‘yildi (joylashuvi ilova qilingan sxemada ko‘rsatilgan):
          </p>
          <ol className="text-sm leading-relaxed list-none space-y-1">
            {protocol.map((l, i) => <li key={i}>{l}</li>)}
          </ol>
          <p className="text-xs text-ds-muted font-sans">
            Topilmagan dalillar: {REAL.length - realFound.length} ta · Bu bosqichdagi protsessual xatolar: {violations.length} ta. Keyingi bosqichda
            bayonnomani o‘zingiz to‘ldirasiz, AI rekvizitlarni tekshiradi.
          </p>
        </section>
      )}
    </div>
  );
};
