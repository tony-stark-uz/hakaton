// 2-bosqich: voqea joyini real fotosuratlar asosida ko'zdan kechirish (JPK 135–141).
// Voqea joyida faqat 1-bosqichda olingan jihozlar bo'ladi.
import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  FileText,
  Flashlight,
  Lock,
  MapPin,
  Maximize2,
  Minimize2,
  Minus,
  Package,
  Plus,
  RotateCcw,
  ScanSearch,
  ShieldAlert,
  Ruler,
  Video,
  X,
} from 'lucide-react';
import { EVIDENCE_NOTES, PACKAGES, PackageKind, SCENE_CASE, SCENE_ZONES } from './stage2Data';
import { Mail, Package as PackageIcon, ShoppingBag, WifiOff, type LucideIcon } from 'lucide-react';
import { INITIAL_S2P, RouteStore, SeizedItem, Stage2State } from './routeStore';
import { Stage2Protocol } from './Stage2ProtocolEditor';
import { ChoiceIcon, IconTone } from './ChoiceIcon';
import { AnimatePresence, motion } from 'motion/react';
import { playShutter, playSuccess } from './sfx';
import { DemoSkip } from './DemoSkip';
import { demoSection } from './demoAutopass';
import { ScenePlan, roomAt } from './ScenePlan';
import { Stage2Debrief } from './Stage2Debrief';
import { panoAngle } from './panoMath';
import type { PanoOverlay } from './Pano360';

// three.js og'ir — 360° ko'ruvchi faqat kerak bo'lganda yuklanadi
const Pano360 = lazy(() => import('./Pano360'));

const UV_FILTER = 'grayscale(1) brightness(0.4) sepia(1) hue-rotate(215deg) saturate(3.5)';
/** Dalilni "topish" radiusi (gradus) */
const HIT_DEG = 5;

// Panorama ustidagi shisha panel va ikonka-tugma uslubi
const GLASS = 'bg-black/45 backdrop-blur-xl border border-white/10 shadow-[0_8px_24px_rgba(0,0,0,0.35)]';
const TOOL = 'w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors hover:bg-white/10';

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
  // Dalil skaneri va to'liq ekran rejimi
  const [scan, setScan] = useState(false);
  const [isFull, setIsFull] = useState(false);
  const [callOpen, setCallOpen] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const callRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!callOpen) return;
    const onDown = (e: PointerEvent) => {
      if (!callRef.current?.contains(e.target as Node)) setCallOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCallOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [callOpen]);
  // Umumiy sarlavha kartochkasidagi joy (RouteView)
  const [headerSlot, setHeaderSlot] = useState<HTMLElement | null>(null);
  useEffect(() => setHeaderSlot(document.getElementById('route-header-slot')), []);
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
  const protocolRef = useRef<HTMLElement>(null);
  const protocolAccepted = store.route.s2p.accepted;
  const setFinished = (v: boolean) => store.patch({ stage2Done: v });

  const zone = SCENE_ZONES.find((z) => z.id === zoneId)!;
  // Skaner xonadagi barcha haqiqiy dalillar konturini yoritadi (olinganlari ham; chalg'ituvchilar — yo'q); UV-izlar faqat UV yoqilganda
  const scanPoints = zone.evidence
    .filter((e) => !e.distractor && (!e.uvOnly || uv))
    .map((e) => ({ x: e.x, y: e.y }));
  // To'liq ekran: ko'ruvchi portal orqali butun sahifa ustiga chiqadi (bosqich o'ramidagi CSS filter `fixed`ni buzmasligi uchun);
  // brauzer ruxsat bersa — tizim to'liq ekrani ham yoqiladi. Esc yoki tizim rejimidan chiqish — yopadi.
  const toggleFull = () => {
    if (isFull) {
      setIsFull(false);
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    } else {
      setIsFull(true);
      void document.documentElement.requestFullscreen?.().catch(() => undefined);
    }
  };
  useEffect(() => {
    if (!isFull) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFull(false);
    };
    const onFs = () => {
      if (!document.fullscreenElement) setIsFull(false);
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('fullscreenchange', onFs);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('fullscreenchange', onFs);
      document.body.style.overflow = prev;
    };
  }, [isFull]);
  const evById = (id: string) => ALL.find((e) => e.id === id)!;

  const addViolation = (v: Violation, cost = 5) => store.addViolation({ ...v, id: `s2-${v.id}`, stage: 2, cost });

  // Tanlangan dalil kartochkasi: boshqa joy bosilsa yopiladi; o'sha dalil qayta bosilsa — tanlov bekor
  const selCardRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!selected) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Element | null;
      if (!t || selCardRef.current?.contains(t) || t.closest('[data-ev-trigger]')) return;
      setSelected(null);
    };
    document.addEventListener('pointerdown', onDown, true);
    return () => document.removeEventListener('pointerdown', onDown, true);
  }, [selected]);
  // O'ng paneldan dalil tanlanganda — kamera unga buriladi va yaqinlashtiriladi (markazda ko'rinadi)
  const [focus, setFocus] = useState<{ x: number; y: number; key: number; sx: number; sy: number } | undefined>(undefined);
  const pickSeized = (x: { id: string; zoneId: string }) => {
    if (selected === x.id) {
      setSelected(null);
      setZoom(1);
      return;
    }
    focusEv(x);
  };
  /** Dalilni tanlash va kamerani unga qaratish (kartochka ichidagi almashtirish uchun ham) */
  const focusEv = (x: { id: string; zoneId: string }) => {
    if (x.zoneId !== zoneId) goZone(x.zoneId);
    setSelected(x.id);
    const ev = evById(x.id);
    setFocus((f) => ({ x: ev.x, y: ev.y, key: (f?.key ?? 0) + 1, sx: 0.5, sy: 0.5 }));
    setZoom(2.5);
    // Panorama ekrandan chiqib ketgan bo'lsa — unga yumshoq aylantiriladi
    const r = frame.current?.getBoundingClientRect();
    if (r && (r.top < 0 || r.bottom > window.innerHeight)) frame.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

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
    { label: 'Joyni qo‘riqlash', done: cordon },
    { label: 'Videoyozuv', done: recAt !== null },
    { label: `Umumiy suratlar ${overview.length}/${SCENE_ZONES.length}`, done: staticDone },
    { label: `Xonalar ${visited.length}/${SCENE_ZONES.length}`, done: visited.length === SCENE_ZONES.length },
    { label: `Dalillar ${realFound.length}/${REAL.length}`, done: realFound.length === REAL.length },
    { label: `Surat va muhr ${packedOk.length}/${REAL.length}`, done: packedOk.length === REAL.length },
    { label: `Sxema ${seized.filter(planOk).length}/${seized.length}`, done: planDone },
    { label: 'Bayonnoma', done: protocolAccepted },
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

  const reset = () => {
    setZoneId(SCENE_ZONES[0].id);
    store.patch({ s2: { visited: [SCENE_ZONES[0].id], cordon: false, recAt: null, seized: [], overview: [] }, s2p: INITIAL_S2P });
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
              data-ev-trigger=""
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

  // Ixcham sarlavha qatori: manzil, 102 xabari (bosilsa — matn), AI belgisi, qo'riqlash va REC
  const shortAddress = SCENE_CASE.address.split(', ').slice(-2).join(', ');
  const sceneBar = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-2 min-w-0">
        <MapPin className="w-4 h-4 text-ds-muted shrink-0 cursor-default" aria-hidden />
        <span className="text-[15px] font-semibold text-ds-fg cursor-default select-none" title={SCENE_CASE.address}>{shortAddress}</span>
        <div ref={callRef} className="relative">
          <button
            type="button"
            onClick={() => setCallOpen((v) => !v)}
            aria-expanded={callOpen}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[12px] font-mono cursor-pointer transition-colors ${callOpen ? 'border-ds-accent bg-ds-accent/10 text-ds-fg' : 'border-ds-border text-ds-muted hover:text-ds-fg'}`}
          >
            102 · {SCENE_CASE.call.slice(0, 5)}
          </button>
          <AnimatePresence>
            {callOpen && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.15 }}
                className="absolute left-0 top-[calc(100%+6px)] z-30 w-[min(420px,80vw)] rounded-2xl bg-ds-surface border border-ds-border shadow-2xl p-3.5 text-[13px] leading-snug text-ds-fg"
              >
                {SCENE_CASE.call}
                <div className="mt-2 text-[11px] text-ds-muted font-mono">JPK 135–141 · yetib keldingiz {arrival}</div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <span
          className="px-2.5 py-1 rounded-full border border-ds-border text-[12px] text-ds-muted cursor-default select-none"
          title="Voqea joyi AI yordamida sahnalashtirilgan 360° panoramalarda ko‘rsatilgan — faqat o‘quv maqsadida"
        >
          AI · 360°
        </span>
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setCordon(true)}
          disabled={cordon}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold border transition-colors cursor-pointer disabled:cursor-default ${cordon ? 'border-ds-success/40 bg-ds-success/10 text-ds-success' : 'border-ds-border-strong bg-ds-surface-2 text-ds-fg hover:border-ds-accent'}`}
        >
          <Lock className="w-3.5 h-3.5" /> {cordon ? 'Qo‘riqlanmoqda' : 'Qo‘riqlashga olish'}
        </button>
        <button
          type="button"
          onClick={() => setRecAt((v) => (v === null ? Date.now() : v))}
          disabled={!hasVideo}
          title={hasVideo ? undefined : 'Videokamera olinmagan'}
          className={`disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold border transition-colors cursor-pointer ${recAt !== null ? 'border-ds-danger/50 bg-ds-danger/10 text-ds-danger' : 'border-ds-border-strong bg-ds-surface-2 text-ds-fg hover:border-ds-accent'}`}
        >
          {recAt !== null ? <span className="w-2 h-2 rounded-full bg-ds-danger animate-pulse" /> : <Video className="w-3.5 h-3.5" />}
          {!hasVideo ? 'Kamera yo‘q' : recAt !== null ? 'REC' : 'Video yoqish'}
        </button>
      </div>
    </div>
  );

  // 360° ko'ruvchi (oddiy joyida yoki to'liq ekranda); boshqaruv — panorama ichidagi shisha panellarda
  const viewer = (
          <div
            ref={frame}
            role={isFull ? 'dialog' : undefined}
            aria-modal={isFull || undefined}
            aria-label={isFull ? `${zone.name} — to‘liq ekranda ko‘rish` : undefined}
            className={`overflow-hidden bg-black select-none ${isFull ? 'fixed inset-0 z-[80] overscroll-contain' : 'relative rounded-[28px] h-[62vh] min-h-[420px]'}`}
          >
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
                focus={focus}
                scan={scan}
                scanPoints={scanPoints}
                wheelAlways={isFull}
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
            {/* Umumiy surat tugmasi (faqat olinmagan bo'lsa; olingani — xona tugmasidagi yashil nuqta) */}
            {!overview.includes(zone.id) && (
              <div className="absolute right-3 top-3" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
                <motion.button
                  type="button"
                  onClick={takeOverview}
                  animate={{ boxShadow: ['0 0 0 0 rgba(0,194,255,0.7)', '0 0 0 12px rgba(0,194,255,0)'] }}
                  transition={{ duration: 1.4, repeat: Infinity }}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-ds-accent text-[#04121A] text-[13px] font-bold cursor-pointer"
                >
                  <Camera className="w-4 h-4" /> Umumiy surat
                </motion.button>
              </div>
            )}
            {/* Holat: REC, skaner */}
            {(recAt !== null || scan) && (
              <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-1.5">
                {recAt !== null && (
                  <span className={`${GLASS} h-7 px-2.5 rounded-full text-[11px] font-mono font-semibold text-red-300 flex items-center gap-1.5`}>
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />REC
                  </span>
                )}
                {scan && (
                  <span className="h-7 px-2.5 rounded-full bg-yellow-400/20 border border-yellow-300/50 backdrop-blur-xl text-[11px] font-mono font-bold text-yellow-200 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-yellow-300 animate-pulse" />
                    {scanPoints.length} ta dalil
                  </span>
                )}
              </div>
            )}

            {/* Pastki panel: xonalar (chapda) va asboblar (o'ngda) */}
            <div className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-wrap items-end justify-between gap-2">
              <div
                role="tablist"
                aria-label="Xonalar"
                className={`${GLASS} pointer-events-auto flex items-center gap-0.5 p-1 rounded-full`}
                onPointerDown={(e) => e.stopPropagation()}
                onPointerUp={(e) => e.stopPropagation()}
              >
                {SCENE_ZONES.map((z) => {
                  const active = z.id === zoneId;
                  const shot = overview.includes(z.id);
                  const miss = showMissed ? missed.filter((e) => e.zoneId === z.id).length : 0;
                  return (
                    <button
                      key={z.id}
                      role="tab"
                      aria-selected={active}
                      type="button"
                      onClick={() => goZone(z.id)}
                      title={shot ? 'Umumiy surat olingan' : visited.includes(z.id) ? 'Ko‘rilgan' : undefined}
                      className={`relative inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-[12px] font-semibold cursor-pointer transition-colors ${active ? 'bg-white text-[#0B1220]' : 'text-white/75 hover:text-white hover:bg-white/10'}`}
                    >
                      <span
                        aria-hidden
                        className={`w-1.5 h-1.5 rounded-full ${shot ? 'bg-emerald-400' : visited.includes(z.id) ? (active ? 'bg-slate-400' : 'bg-white/50') : active ? 'bg-slate-300' : 'bg-white/20'}`}
                      />
                      {z.name}
                      {miss > 0 && (
                        <span className="min-w-4 h-4 px-1 rounded-full bg-ds-danger text-white text-[10px] font-bold flex items-center justify-center">{miss}</span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div
                className={`${GLASS} pointer-events-auto flex items-center gap-0.5 p-1 rounded-full text-white`}
                onPointerDown={(e) => e.stopPropagation()}
                onPointerUp={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => setUv((v) => !v)}
                  disabled={!hasUV}
                  aria-pressed={uv}
                  aria-label={hasUV ? 'UV-fonar' : 'UV-fonar olinmagan'}
                  title={hasUV ? 'UV-fonar' : 'UV-fonar olinmagan'}
                  className={`${TOOL} disabled:opacity-35 disabled:cursor-not-allowed ${uv ? 'bg-violet-500/40 text-violet-100 shadow-[0_0_14px_rgba(139,92,246,0.6)]' : ''}`}
                >
                  <Flashlight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setScan((v) => !v)}
                  aria-pressed={scan}
                  aria-label="Dalil skaneri"
                  title="Dalil skaneri: dalillar konturini yoritadi"
                  className={`${TOOL} ${scan ? 'bg-yellow-400/30 text-yellow-100 shadow-[0_0_14px_rgba(250,204,21,0.55)]' : ''}`}
                >
                  <ScanSearch className="w-4 h-4" />
                </button>
                <span aria-hidden className="w-px h-5 bg-white/15 mx-1" />
                <button type="button" aria-label="Kichraytirish" onClick={() => setZoom((z) => Math.max(1, z - 0.5))} disabled={zoom <= 1} className={`${TOOL} disabled:opacity-35 disabled:cursor-not-allowed`}><Minus className="w-4 h-4" /></button>
                <span className="w-10 text-center text-[11px] font-mono text-white/70 tabular-nums">{Math.round(zoom * 100)}%</span>
                <button type="button" aria-label="Kattalashtirish" onClick={() => setZoom((z) => Math.min(4, z + 0.5))} disabled={zoom >= 4} className={`${TOOL} disabled:opacity-35 disabled:cursor-not-allowed`}><Plus className="w-4 h-4" /></button>
                <span aria-hidden className="w-px h-5 bg-white/15 mx-1" />
                <button
                  type="button"
                  onClick={toggleFull}
                  aria-label={isFull ? 'To‘liq ekrandan chiqish' : 'To‘liq ekran'}
                  title={isFull ? 'To‘liq ekrandan chiqish (Esc)' : 'To‘liq ekran'}
                  className={TOOL}
                >
                  {isFull ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>
  );

  return (
    <div className="space-y-4">
      {/* Voqea joyi qatori: umumiy sarlavha kartochkasi ichiga (RouteView) portal orqali chiqadi */}
      {headerSlot ? createPortal(sceneBar, headerSlot) : <section className="rounded-[28px] bg-ds-surface px-5 py-3">{sceneBar}</section>}

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-4 items-start">
        {/* Ko'ruvchi */}
        <section className="space-y-3">
          {/* Ko'zdan kechirish bosqichi: faqat joriy bosqich ko'rsatiladi (bajarilgani — kichik belgi) */}
          <AnimatePresence mode="wait" initial={false}>
            {!finished && (
              <motion.div
                key={staticDone ? 'dyn' : 'stat'}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="relative overflow-hidden rounded-2xl border border-ds-accent/50 bg-ds-accent/10 px-3.5 py-2.5 flex items-center gap-3"
                aria-label="Ko‘zdan kechirish bosqichi"
              >
                {staticDone && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-ds-success/15 text-ds-success text-[11px] font-semibold shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Statik
                  </span>
                )}
                <span className="text-sm font-bold text-ds-fg shrink-0">{staticDone ? 'Dinamik bosqich' : 'Statik bosqich'}</span>
                <span className="text-[13px] text-ds-muted truncate">
                  {staticDone ? 'Dalillarni toping, suratga oling va muhrlang' : `Hech narsaga tegmang — xonalarni umumiy suratga oling · ${overview.length}/${SCENE_ZONES.length}`}
                </span>
                <span className="ml-auto shrink-0 relative z-10">
                  {staticDone ? (
                    seized.filter((x) => x.sealed).length < REAL.filter((e) => !e.uvOnly || hasUV).length && (
                      <DemoSkip label="Demo: dalillar" onClick={() => { setSelected(null); store.patch((r) => demoSection.s2Seize(r)); }} />
                    )
                  ) : (
                    <DemoSkip label="Demo: statik" onClick={() => store.patch((r) => demoSection.s2Static(r))} />
                  )}
                </span>
                {!staticDone && (
                  <motion.span
                    className="absolute left-0 bottom-0 h-[3px] bg-ds-accent"
                    initial={false}
                    animate={{ width: `${(overview.length / SCENE_ZONES.length) * 100}%` }}
                  />
                )}
              </motion.div>
            )}
          </AnimatePresence>
          {isFull ? (
            <>
              <div className="rounded-[28px] bg-black/80 h-[62vh] min-h-[420px] flex items-center justify-center text-sm text-white/60">To‘liq ekran rejimi ochiq — Esc bilan chiqing</div>
              {createPortal(<div data-theme="dark">{viewer}</div>, document.body)}
            </>
          ) : (
            viewer
          )}

          {/* Protsessual xatolar — panorama ostida, bo'sh joyni to'ldiradi */}
          {violations.length > 0 && (
            <div className="rounded-[28px] border border-ds-danger/40 bg-ds-danger/10 p-4 space-y-3" aria-live="polite">
              <div className="text-sm font-semibold text-ds-danger flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4" /> Protsessual xatolar ({violations.length})
              </div>
              <div className="grid sm:grid-cols-2 gap-2">
                <AnimatePresence initial={false}>
                  {violations.map((v) => (
                    <motion.div
                      key={v.id}
                      layout
                      initial={{ opacity: 0, y: 10, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.97 }}
                      transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                      className="rounded-2xl bg-ds-surface/80 border border-ds-danger/25 px-3.5 py-2.5 text-[13px] text-ds-fg/90 leading-snug"
                    >
                      {v.text} <span className="font-mono text-[11px] text-ds-danger whitespace-nowrap">{v.law}</span>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          )}
        </section>

        {/* O'ng panel */}
        <aside className="space-y-3">
          {/* Tartib: bajarilganlar yig'iladi, keyingi qadam ajratib ko'rsatiladi */}
          <div className="rounded-[28px] bg-ds-surface p-4">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-semibold text-ds-muted">Tartib</span>
              <span className="text-xs font-mono text-ds-muted">{steps.filter((x) => x.done).length}/{steps.length}</span>
            </div>
            <div className="h-1 rounded-full bg-ds-border overflow-hidden mb-3">
              <motion.div className="h-full bg-ds-success" initial={false} animate={{ width: `${(steps.filter((x) => x.done).length / steps.length) * 100}%` }} />
            </div>
            {steps.some((x) => x.done) && (
              <button
                type="button"
                onClick={() => setShowDone((v) => !v)}
                aria-expanded={showDone}
                className="w-full flex items-center gap-2 text-[13px] text-ds-success mb-1.5 cursor-pointer hover:underline"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" /> {steps.filter((x) => x.done).length} ta bajarildi
                <span className="ml-auto text-[11px] text-ds-muted">{showDone ? 'yashirish' : 'ko‘rsatish'}</span>
              </button>
            )}
            <ol className="space-y-1.5">
              <AnimatePresence initial={false}>
                {steps.map((st, i) => {
                  if (st.done && !showDone) return null;
                  const next = i === steps.findIndex((x) => !x.done);
                  return (
                    <motion.li
                      key={i}
                      layout
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2 }}
                      className={`flex items-center gap-2 text-sm rounded-lg ${next ? 'text-ds-fg font-semibold bg-ds-accent/10 px-2 py-1 -mx-2' : st.done ? 'text-ds-muted' : 'text-ds-muted'}`}
                    >
                      {st.done ? <CheckCircle2 className="w-4 h-4 text-ds-success shrink-0" /> : <Circle className={`w-4 h-4 shrink-0 ${next ? 'text-ds-accent' : ''}`} />}
                      {st.label}
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ol>
          </div>

          {sel && selEv && (() => {
            const order = [...seized].sort((p, q) => p.no - q.no);
            const idx = order.findIndex((x) => x.id === sel.id);
            const go = (d: number) => focusEv(order[(idx + d + order.length) % order.length]);
            const note = EVIDENCE_NOTES[selEv.id];
            return (
              <div ref={selCardRef} className="rounded-[24px] border border-amber-400/40 bg-ds-surface p-3 space-y-2.5">
                {/* Dalillar orasida almashtirish */}
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => go(-1)} aria-label="Oldingi dalil" className="w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-ds-muted hover:text-ds-fg hover:bg-ds-surface-2 cursor-pointer transition-colors">
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <div className="flex-1 min-w-0 flex gap-1 overflow-x-auto [scrollbar-width:none] py-0.5" role="tablist" aria-label="Olib qo‘yilgan dalillar">
                    {order.map((x) => {
                      const on = x.id === sel.id;
                      return (
                        <button
                          key={x.id}
                          type="button"
                          role="tab"
                          aria-selected={on}
                          title={evById(x.id).title}
                          onClick={() => !on && focusEv(x)}
                          className={`w-7 h-7 shrink-0 rounded-lg text-[12px] font-mono font-bold flex items-center justify-center cursor-pointer transition-colors ${
                            on
                              ? 'bg-amber-400 text-[#1F1300]'
                              : x.sealed
                                ? 'bg-ds-success/12 text-ds-success hover:bg-ds-success/20'
                                : x.pkg
                                  ? 'bg-ds-warning/12 text-ds-warning hover:bg-ds-warning/20'
                                  : 'bg-ds-surface-2 text-ds-muted hover:text-ds-fg'
                          }`}
                        >
                          {x.no}
                        </button>
                      );
                    })}
                  </div>
                  <button type="button" onClick={() => go(1)} aria-label="Keyingi dalil" className="w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-ds-muted hover:text-ds-fg hover:bg-ds-surface-2 cursor-pointer transition-colors">
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button type="button" onClick={() => { setSelected(null); setZoom(1); }} aria-label="Yopish" className="w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-ds-muted hover:text-ds-fg hover:bg-ds-surface-2 cursor-pointer transition-colors">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <AnimatePresence mode="wait" initial={false}>
                  <motion.div key={sel.id} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} transition={{ duration: 0.15 }} className="space-y-2.5">
                    <div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-[11px] font-mono font-bold text-amber-500">№{sel.no}</span>
                        <span className="text-[15px] font-bold text-ds-fg leading-tight">{selEv.title}</span>
                        {sel.sealed && <Lock className="w-3.5 h-3.5 text-ds-success ml-auto shrink-0" aria-label="muhrlangan" />}
                      </div>
                      <div className="text-[12px] text-ds-muted leading-snug mt-0.5">{selEv.detail}</div>
                      {note && (
                        <div className="mt-1.5 flex gap-1.5 rounded-xl bg-ds-bg border border-ds-border px-2 py-1.5 text-[11.5px] leading-snug text-ds-fg/85" title="Dala daftariga yozildi (ruletka bilan o‘lchandi)">
                          <Ruler className="w-3.5 h-3.5 text-ds-accent shrink-0 mt-0.5" />
                          <span>
                            {note.pos} {note.size}
                          </span>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={sel.photographed || !hasScale}
                      onClick={() => update(sel.id, { photographed: true })}
                      className={`w-full inline-flex items-center justify-center gap-1.5 h-8 rounded-xl text-[12px] font-semibold border cursor-pointer disabled:cursor-default transition-colors ${sel.photographed ? 'border-ds-success/40 text-ds-success bg-ds-success/10' : 'border-ds-border-strong text-ds-fg bg-ds-surface-2 hover:border-ds-accent'}`}
                    >
                      <Camera className="w-3.5 h-3.5" /> {!hasScale ? 'Masshtab va belgilar olinmagan' : sel.photographed ? 'Masshtab bilan suratga olindi' : 'Masshtab bilan suratga olish'}
                    </button>

                    <div>
                      <div className="text-[11px] font-semibold text-ds-muted flex items-center gap-1 mb-1"><Package className="w-3 h-3" /> Qadoqlash</div>
                      {packOptions.length === 0 && <div className="text-[12px] text-ds-danger">Qadoqlash materiallari olinmagan.</div>}
                      <div className="grid grid-cols-2 gap-1.5">
                        {packOptions.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            disabled={sel.sealed}
                            onClick={() => choosePkg(sel.id, p.id)}
                            title={p.hint}
                            className={`group text-left px-2 py-1.5 rounded-xl border text-[12px] cursor-pointer disabled:cursor-default flex items-center gap-2 transition-colors ${sel.pkg === p.id ? 'border-ds-accent bg-ds-accent/10 text-ds-fg' : 'border-ds-border text-ds-fg/85 hover:border-ds-border-strong'} ${sel.sealed && sel.pkg !== p.id ? 'opacity-45' : ''}`}
                          >
                            <ChoiceIcon icon={PKG_ICONS[p.id].icon} tone={PKG_ICONS[p.id].tone} active={sel.pkg === p.id} size="sm" />
                            <span className="font-semibold leading-tight">{p.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!sel.pkg || sel.sealed}
                      onClick={() => sealedNotPhoto(sel.id)}
                      className={`w-full h-9 rounded-xl text-[13px] font-bold cursor-pointer disabled:cursor-not-allowed transition-colors ${sel.sealed ? 'bg-ds-success/12 text-ds-success' : 'bg-ds-primary hover:bg-ds-primary-hover text-white disabled:opacity-45'}`}
                    >
                      {sel.sealed ? 'Muhrlangan ✓' : 'Muhrlash va birkalash'}
                    </button>
                  </motion.div>
                </AnimatePresence>
              </div>
            );
          })()}

          {/* Olib qo'yilganlar: ixcham raqamlar qatori (holat rangi bilan). Dalil tanlanganda yashirinadi — xuddi shu qator kartochkada bor */}
          {!sel && (
            <div className="rounded-[24px] bg-ds-surface p-3">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-semibold text-ds-muted">Olib qo‘yilgan</span>
                {seized.length > 0 && (
                  <span className="flex items-center gap-2 text-[10px] text-ds-muted" aria-label="Holat belgilari">
                    <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-ds-muted/40" />qadoqsiz</span>
                    <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-ds-warning" />muhrsiz</span>
                    <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-ds-success" />muhrlangan</span>
                  </span>
                )}
              </div>
              {seized.length === 0 ? (
                <div className="text-sm text-ds-muted">Hali hech narsa topilmadi.</div>
              ) : (
                <div className="flex flex-wrap gap-1">
                  {[...seized]
                    .sort((p, q) => p.no - q.no)
                    .map((x) => (
                      <button
                        key={x.id}
                        type="button"
                        data-ev-trigger=""
                        onClick={() => pickSeized(x)}
                        title={`${evById(x.id).title} — ${x.sealed ? 'muhrlangan' : x.pkg ? 'muhr yo‘q' : 'qadoqlanmagan'}`}
                        aria-label={`${x.no}. ${evById(x.id).title}`}
                        className={`w-8 h-8 rounded-lg text-[12px] font-mono font-bold flex items-center justify-center cursor-pointer transition-colors ${
                          x.sealed
                            ? 'bg-ds-success/12 text-ds-success hover:bg-ds-success/20'
                            : x.pkg
                              ? 'bg-ds-warning/12 text-ds-warning hover:bg-ds-warning/20'
                              : 'bg-ds-surface-2 text-ds-fg hover:bg-ds-accent/15'
                        }`}
                      >
                        {x.no}
                      </button>
                    ))}
                </div>
              )}
            </div>
          )}

        </aside>
      </div>

      <ScenePlan
        items={seized.map((s) => ({ ...s, title: evById(s.id).title }))}
        onPlace={(id, pos) => update(id, { plan: pos })}
        readOnly={finished}
        extra={!finished && seized.length > 0 && <DemoSkip label="Demo: sxema" onClick={() => store.patch((r) => demoSection.s2Plan(r))} />}
      />

      {/* Yakunlash: sxemadan keyin — dalillar joylangach shu yerning o'zida bosiladi */}
      {(() => {
        const anySealed = seized.some((x) => x.sealed);
        const ready = anySealed && planDone;
        return (
          <section className={`rounded-[24px] px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3 transition-colors ${ready && !finished ? 'bg-ds-primary/10 border border-ds-primary/30' : 'bg-ds-surface'}`}>
            <div className="flex-1 min-w-0 text-[13px]">
              {finished ? (
                <span className="inline-flex items-center gap-1.5 text-ds-success font-semibold"><CheckCircle2 className="w-4 h-4" /> Ko‘zdan kechirish yakunlandi — bayonnomani pastda yozing</span>
              ) : !anySealed ? (
                <span className="text-ds-muted">Yakunlash uchun dalillarni toping, suratga oling, qadoqlang va muhrlang.</span>
              ) : !planDone ? (
                <span className="text-ds-muted">Barcha olib qo‘yilgan dalillarni sxemada to‘g‘ri xonaga joylashtiring.</span>
              ) : (
                <span className="text-ds-fg font-semibold">Hammasi tayyor — ko‘zdan kechirishni yakunlab, bayonnomaga o‘ting.</span>
              )}
            </div>
            <div className="flex gap-2 shrink-0">
              <button
                type="button"
                disabled={!ready}
                onClick={() => {
                  setFinished(true);
                  store.patch({ stage2Done: true });
                  setDebriefOpen(true);
                }}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-ds-primary hover:bg-ds-primary-hover text-white disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed transition-colors"
              >
                <FileText className="w-4 h-4" /> {finished ? 'Ko‘zdan kechirish yakunlandi' : 'Yakunlash va bayonnoma yozish'}
              </button>
              <button type="button" onClick={reset} aria-label="Voqea joyini qaytadan ko‘zdan kechirish" title="Qaytadan" className="px-3 rounded-xl border border-ds-border-strong text-ds-muted hover:text-ds-fg cursor-pointer transition-colors"><RotateCcw className="w-4 h-4" /></button>
            </div>
          </section>
        );
      })()}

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
        onWrite={() => {
          setDebriefOpen(false);
          window.setTimeout(() => protocolRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
        }}
      />

      {finished && <Stage2Protocol ref={protocolRef} store={store} />}
    </div>
  );
};
