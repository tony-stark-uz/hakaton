// Voqea joyi sxemasi: talaba topilgan dalillarni uy rejasiga o'zi joylashtiradi.
import React, { useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, MapPinned, MousePointerClick, TriangleAlert } from 'lucide-react';
import { SCENE_ZONES } from './stage2Data';
import { SeizedItem } from './routeStore';

/** Xonalar rejada (viewBox 0 0 400 260) */
export const PLAN_ROOMS: Record<string, { x: number; y: number; w: number; h: number }> = {
  oshxona: { x: 0, y: 0, w: 120, h: 140 },
  yotoqxona: { x: 120, y: 0, w: 130, h: 140 },
  mehmonxona: { x: 250, y: 0, w: 150, h: 140 },
  /** Hovli — uy oldidagi ochiq maydon, darvoza pastki devorda */
  hovli: { x: 0, y: 140, w: 400, h: 120 },
};

export const roomAt = (x: number, y: number) =>
  Object.keys(PLAN_ROOMS).find((id) => {
    const r = PLAN_ROOMS[id];
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }) ?? null;

const zoneName = (id: string) => SCENE_ZONES.find((z) => z.id === id)?.name ?? id;

export const ScenePlan: React.FC<{
  items: Array<SeizedItem & { title: string }>;
  onPlace: (id: string, pos: { x: number; y: number }) => void;
  readOnly?: boolean;
  /** Sarlavha yonidagi qo'shimcha element (masalan, demo tugmasi) */
  extra?: React.ReactNode;
}> = ({ items, onPlace, readOnly, extra }) => {
  const [active, setActive] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const placed = items.filter((i) => i.plan);
  const wrong = placed.filter((i) => i.plan && roomAt(i.plan.x, i.plan.y) !== i.zoneId);
  const left = items.filter((i) => !i.plan);

  const toPlan = (e: React.MouseEvent<SVGSVGElement>) => {
    const svg = e.currentTarget;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const m = svg.getScreenCTM();
    if (!m) return null;
    const p = pt.matrixTransform(m.inverse());
    return { x: Math.max(6, Math.min(394, p.x)), y: Math.max(6, Math.min(254, p.y)) };
  };

  const onClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (readOnly || !active) return;
    const p = toPlan(e);
    if (!p) return;
    onPlace(active, p);
    // Keyingi joylashtirilmagan dalilga avtomatik o'tish
    const next = items.find((i) => !i.plan && i.id !== active);
    setActive(next ? next.id : null);
  };

  return (
    <section className="rounded-[28px] bg-ds-surface p-5 space-y-4" aria-labelledby="plan-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="plan-title" className="font-bold text-ds-fg flex items-center gap-2">
            <MapPinned className="w-5 h-5 text-ds-accent" /> Voqea joyi sxemasi
          </h2>
          <p className="text-[13px] text-ds-muted mt-0.5">
            Dalilni tanlang va uni rejada topilgan joyiga qo‘ying. Sxema bayonnomaga ilova qilinadi.
            <span className="block mt-0.5"><span className="text-ds-accent font-semibold">Ko‘k</span> — bosqinchining kirish joyi, <span className="text-ds-danger font-semibold">qizil</span> — chiqish yo‘li.</span>
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs">
          {extra}
          <span className="inline-flex items-center gap-1 text-ds-success"><CheckCircle2 className="w-4 h-4" /> {placed.length - wrong.length}/{items.length} joyida</span>
          {wrong.length > 0 && <span className="inline-flex items-center gap-1 text-ds-danger"><TriangleAlert className="w-4 h-4" /> {wrong.length} ta noto‘g‘ri xonada</span>}
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_240px] gap-4 items-start">
          <svg
            viewBox="0 0 400 260"
            className={`w-full max-w-[640px] rounded-2xl bg-ds-bg border border-ds-border ${active && !readOnly ? 'cursor-crosshair' : ''}`}
            onClick={onClick}
            onMouseMove={(e) => {
              const p = toPlan(e);
              setHover(p ? roomAt(p.x, p.y) : null);
            }}
            onMouseLeave={() => setHover(null)}
            role="img"
            aria-label="Uy rejasi: oshxona, yotoqxona, mehmonxona va hovli. Kirish — oshxona derazasi, chiqish — kirish eshigi va darvoza"
          >
            <defs>
              <pattern id="plan-grid" width="10" height="10" patternUnits="userSpaceOnUse">
                <path d="M10 0H0V10" fill="none" stroke="currentColor" strokeOpacity="0.06" />
              </pattern>
            </defs>
            <rect width="400" height="260" fill="url(#plan-grid)" className="text-ds-fg" />
            {Object.entries(PLAN_ROOMS).map(([id, r]) => (
              <g key={id}>
                <rect
                  x={r.x + 2}
                  y={r.y + 2}
                  width={r.w - 4}
                  height={r.h - 4}
                  rx="6"
                  className={`transition-[fill] duration-150 ${hover === id && active ? 'fill-ds-accent/15' : 'fill-transparent'}`}
                  stroke="currentColor"
                  strokeOpacity="0.55"
                  strokeWidth="3"
                  strokeDasharray={id === 'hovli' ? '6 5' : undefined}
                />
                <text x={r.x + 10} y={r.y + 20} className="fill-ds-muted text-[11px] font-semibold" style={{ fontSize: 11 }}>
                  {zoneName(id)}
                </text>
              </g>
            ))}
            {/* Ichki eshiklar */}
            <rect x="117" y="55" width="6" height="30" className="fill-ds-bg" />
            <rect x="247" y="55" width="6" height="30" className="fill-ds-bg" />
            {/* Kirish: oshxona derazasi (hovli tomondan) */}
            <g className="pointer-events-none">
              <rect x="34" y="136" width="52" height="8" className="fill-ds-bg" />
              <path d="M34 138.5H86M34 141.5H86" strokeWidth="2" className="stroke-ds-accent" />
              <path d="M60 196V152" strokeWidth="2.5" strokeDasharray="5 4" className="stroke-ds-accent" />
              <polygon points="53,156 67,156 60,146" className="fill-ds-accent" />
              <text x="72" y="182" style={{ fontSize: 9 }} className="fill-ds-accent font-mono font-bold">KIRISH · deraza</text>
            </g>
            {/* Chiqish: kirish eshigi → hovli → darvoza */}
            <g className="pointer-events-none">
              <rect x="300" y="136" width="36" height="8" className="fill-ds-bg" />
              <path d="M300 140H336" strokeWidth="4" className="stroke-ds-danger" />
              <path d="M318 146V188L221 240" fill="none" strokeWidth="2.5" strokeDasharray="5 4" className="stroke-ds-danger" />
              <polygon points="212,245 223,245 219,236" className="fill-ds-danger" />
              <text x="324" y="172" style={{ fontSize: 9 }} className="fill-ds-danger font-mono font-bold">CHIQISH · eshik</text>
              <rect x="180" y="255" width="50" height="5" className="fill-ds-danger" />
              <text x="236" y="252" style={{ fontSize: 9 }} className="fill-ds-danger font-mono font-bold">DARVOZA</text>
            </g>
            {/* Joylashtirilgan dalillar */}
            {placed.map((i) => {
              const ok = roomAt(i.plan!.x, i.plan!.y) === i.zoneId;
              return (
                <motion.g
                  key={i.id}
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1, x: i.plan!.x, y: i.plan!.y }}
                  transition={{ type: 'spring', stiffness: 380, damping: 20 }}
                  style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                  onClick={(e) => {
                    if (readOnly) return;
                    e.stopPropagation();
                    setActive((a) => (a === i.id ? null : i.id));
                  }}
                  className={readOnly ? '' : 'cursor-pointer'}
                >
                  <circle r="11" className={ok ? 'fill-amber-400' : 'fill-ds-danger'} stroke={active === i.id ? 'white' : 'none'} strokeWidth="2.5" />
                  <text textAnchor="middle" dy="4" style={{ fontSize: 11 }} className={`font-black font-mono ${ok ? 'fill-[#1F1300]' : 'fill-white'}`}>
                    {i.no}
                  </text>
                </motion.g>
              );
            })}
          </svg>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-ds-muted flex items-center gap-1.5">
              <MousePointerClick className="w-3.5 h-3.5" /> {readOnly ? 'Dalillar' : active ? 'Endi rejaga bosing' : 'Dalilni tanlang'}
            </div>
            {items.length === 0 && (
              <p className="text-sm text-ds-muted rounded-2xl border border-dashed border-ds-border p-4 text-center">Avval voqea joyida dalillarni toping — ular shu yerda paydo bo‘ladi.</p>
            )}
            <ul className="space-y-1.5 max-h-[260px] overflow-y-auto pr-1">
              {items.map((i) => {
                const isWrong = i.plan && roomAt(i.plan.x, i.plan.y) !== i.zoneId;
                return (
                  <li key={i.id}>
                    <button
                      type="button"
                      disabled={readOnly}
                      onClick={() => setActive((a) => (a === i.id ? null : i.id))}
                      aria-pressed={active === i.id}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl border text-left text-sm transition-colors cursor-pointer disabled:cursor-default ${
                        active === i.id ? 'border-ds-accent bg-ds-accent/10' : isWrong ? 'border-ds-danger/40 bg-ds-danger/10' : 'border-ds-border hover:border-ds-border-strong'
                      }`}
                    >
                      <span className={`w-6 h-6 shrink-0 rounded-md flex items-center justify-center text-xs font-black font-mono ${isWrong ? 'bg-ds-danger text-white' : 'bg-amber-400 text-[#1F1300]'}`}>{i.no}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-ds-fg">{i.title}</span>
                        <span className={`block text-[11px] ${isWrong ? 'text-ds-danger' : 'text-ds-muted'}`}>
                          {!i.plan ? 'rejada yo‘q' : isWrong ? `Bu dalil — ${zoneName(i.zoneId).toLowerCase()}da topilgan` : zoneName(i.zoneId)}
                        </span>
                      </span>
                      {i.plan && !isWrong && <CheckCircle2 className="w-4 h-4 text-ds-success shrink-0" />}
                    </button>
                  </li>
                );
              })}
            </ul>
            {left.length > 0 && !readOnly && <p className="text-[11px] text-ds-muted">Rejaga qo‘yilmagan: {left.length} ta</p>}
          </div>
        </div>
    </section>
  );
};
