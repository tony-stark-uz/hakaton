// 360° panorama ko'ruvchi (three.js): sichqoncha bilan sudrab atrofga qarash, g'ildirak bilan yaqinlashtirish,
// bosilgan nuqtani panorama koordinatalarida qaytarish. Belgilar (overlays) har kadrda ekranga proyeksiyalanadi.
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { panoToVec, vecToPano } from './panoMath';

export interface PanoOverlay {
  key: string;
  x: number;
  y: number;
  /** center — nuqta markazda; bottom — element pastki chetidan nuqtaga tegadi (bayroqcha) */
  anchor?: 'center' | 'bottom';
  /** true — element bosiladi (masalan, raqamli belgi); aks holda bosish panoramaga o'tadi */
  interactive?: boolean;
  node: React.ReactNode;
}

interface Props {
  src: string;
  alt: string;
  /** Boshlang'ich qarash yo'nalishi (x, foizda) */
  initialX?: number;
  zoom: number;
  onZoom: (z: number) => void;
  /** CSS filter (masalan, UV rejimi) */
  filter?: string;
  onPick: (x: number, y: number) => void;
  overlays: PanoOverlay[];
  /** Ixtiyoriy: kamerani shu nuqtaga ravon burish (key o'zgarganda).
   *  sx/sy — nuqta ekranning qayerida turishi kerak (0..1, chapdan/yuqoridan); berilmasa — markazdan biroz yuqori. */
  focus?: { x: number; y: number; key: number; sx?: number; sy?: number };
  /** Dalil skaneri: true — panorama xiralashadi, shu nuqtalar atrofidagi buyumlar konturi yoritiladi */
  scan?: boolean;
  /** Skaner yoritadigan nuqtalar (panorama foizlarida) */
  scanPoints?: Array<{ x: number; y: number }>;
  /** true — g'ildirak doim yaqinlashtiradi (masalan, to'liq ekranda) */
  wheelAlways?: boolean;
}

const MAX_SCAN_PTS = 16;

// Sfera sheyderi: oddiy rejimda — teksturaning o'zi; skaner rejimida — Sobel bilan topilgan konturlar
// (dalillar atrofida kuchli, qolgan joyda xira) + aylanma skaner chizig'i.
const VERT = `
varying vec2 vUv;
varying vec3 vDir;
void main() {
  vUv = uv;
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const FRAG = `
uniform sampler2D map;
uniform float uHasMap;
uniform float uScan;
uniform float uTime;
uniform vec2 uTexel;
uniform vec3 uPts[${16}];
uniform int uN;
varying vec2 vUv;
varying vec3 vDir;
float lum(vec2 o) { return dot(texture2D(map, vUv + o * uTexel).rgb, vec3(0.299, 0.587, 0.114)); }
void main() {
  vec3 col = uHasMap > 0.5 ? texture2D(map, vUv).rgb : vec3(0.0);
  if (uScan > 0.001 && uN > 0) {
    vec3 d = normalize(vDir);
    float near = 0.0;
    for (int i = 0; i < ${16}; i++) {
      if (i >= uN) break;
      // ~4.5° gacha — dalil hududi
      near = max(near, smoothstep(0.9969, 0.9986, dot(d, uPts[i])));
    }
    if (near > 0.001) {
      float tl = lum(vec2(-1.0, 1.0)), t = lum(vec2(0.0, 1.0)), tr = lum(vec2(1.0, 1.0));
      float l = lum(vec2(-1.0, 0.0)), r = lum(vec2(1.0, 0.0));
      float bl = lum(vec2(-1.0, -1.0)), b = lum(vec2(0.0, -1.0)), br = lum(vec2(1.0, -1.0));
      float gx = -tl - 2.0 * l - bl + tr + 2.0 * r + br;
      float gy = -tl - 2.0 * t - tr + bl + 2.0 * b + br;
      float edge = smoothstep(0.12, 0.35, length(vec2(gx, gy)));
      vec3 neon = vec3(1.0, 0.93, 0.18);
      float a = edge * near * uScan * (0.85 + 0.15 * sin(uTime * 5.0));
      col = mix(col, neon, a) + neon * a * 0.35;
    }
  }
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

const BASE_FOV = 75;
const MAX_LAT = 1.52;

const Pano360: React.FC<Props> = ({ src, alt, initialX = 50, zoom, onZoom, filter, onPick, overlays, focus, scan = false, scanPoints, wheelAlways = false }) => {
  const host = useRef<HTMLDivElement>(null);
  const canvasHost = useRef<HTMLDivElement>(null);
  const overlayEls = useRef(new Map<string, HTMLDivElement>());
  const view = useRef({ phi: (initialX / 100) * Math.PI * 2, lat: 0 });
  const camRef = useRef<THREE.PerspectiveCamera | null>(null);
  const drag = useRef<{ x: number; y: number; phi: number; lat: number; moved: boolean; wasArmed: boolean } | null>(null);
  const zoomRef = useRef(zoom);
  const overlaysRef = useRef(overlays);
  const onZoomRef = useRef(onZoom);
  const wheelAlwaysRef = useRef(wheelAlways);
  const [loaded, setLoaded] = useState(false);
  // G'ildirak bilan yaqinlashtirish faqat panorama bosilgandan keyin (aks holda sahifa aylanadi)
  // Panorama "ushlangan"mi: bosilgandan keyin — g'ildirak yaqinlashtiradi, kursor nishon; tashqariga bosilsa — qo'yib yuboriladi
  const armed = useRef(false);
  const [isArmed, setIsArmed] = useState(false);
  const setArmed = (v: boolean) => {
    armed.current = v;
    setIsArmed(v);
  };
  useEffect(() => {
    if (!isArmed) return;
    const onDown = (e: PointerEvent) => {
      if (!host.current?.contains(e.target as Node)) {
        armed.current = false;
        setIsArmed(false);
      }
    };
    document.addEventListener('pointerdown', onDown, true);
    return () => document.removeEventListener('pointerdown', onDown, true);
  }, [isArmed]);
  const scanRef = useRef({ on: scan, pts: scanPoints ?? [] });
  /** Fokus: nuqta (phi, lat) va u ekranda turishi kerak bo'lgan joy (NDC, -1..1). Kamera burchagi har kadrda hisoblanadi —
   *  zoom yoki o'lcham o'zgarsa ham nuqta kerakli joyga tushadi. */
  const target = useRef<{ phi: number; lat: number; nx: number; ny: number } | null>(null);

  useEffect(() => {
    if (!focus) return;
    const want = (focus.x / 100) * Math.PI * 2;
    // Eng qisqa yo'l bilan burish
    const cur = view.current.phi;
    const d = ((((want - cur) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
    target.current = {
      phi: cur + d,
      lat: Math.PI / 2 - (focus.y / 100) * Math.PI,
      nx: focus.sx === undefined ? 0 : focus.sx * 2 - 1,
      // Standart: nuqta markazdan biroz yuqorida — pastdagi kartochka uni yopmaydi
      ny: focus.sy === undefined ? 0.4 : 1 - focus.sy * 2,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus?.key]);

  useEffect(() => {
    zoomRef.current = zoom;
    overlaysRef.current = overlays;
    scanRef.current = { on: scan, pts: scanPoints ?? [] };
    onZoomRef.current = onZoom;
    wheelAlwaysRef.current = wheelAlways;
  });

  useEffect(() => {
    const el = canvasHost.current;
    if (!el) return;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(BASE_FOV, 1, 0.1, 100);
    camRef.current = camera;
    // Sfera ichidan ko'riladi: x o'qi bo'yicha aks ettiriladi
    const geo = new THREE.SphereGeometry(50, 96, 64);
    geo.scale(-1, 1, 1);
    const uPts = Array.from({ length: MAX_SCAN_PTS }, () => new THREE.Vector3());
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: {
        map: { value: null },
        uHasMap: { value: 0 },
        uScan: { value: 0 },
        uTime: { value: 0 },
        uTexel: { value: new THREE.Vector2(1 / 4096, 1 / 2048) },
        uPts: { value: uPts },
        uN: { value: 0 },
      },
    });
    scene.add(new THREE.Mesh(geo, mat));

    let disposed = false;
    new THREE.TextureLoader().load(src, (tex) => {
      if (disposed) {
        tex.dispose();
        return;
      }
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      mat.uniforms.map.value = tex;
      mat.uniforms.uHasMap.value = 1;
      const img = tex.image as { width?: number; height?: number } | undefined;
      // Kontur qalinligi: ~1.5 piksel
      if (img?.width && img?.height) mat.uniforms.uTexel.value.set(1.5 / img.width, 1.5 / img.height);
      setLoaded(true);
    });

    const resize = () => {
      const w = el.clientWidth || 1;
      const h = el.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();

    const dir = new THREE.Vector3();
    const p = new THREE.Vector3();
    let raf = 0;
    const tick = () => {
      const t = target.current;
      if (t) {
        // Nuqtani ekrandagi (nx, ny) joyga qo'yadigan kamera burchaklari
        const tv = Math.tan(((BASE_FOV / zoomRef.current) * Math.PI) / 360);
        const wantPhi = t.phi - Math.atan(t.nx * tv * camera.aspect);
        const wantLat = Math.max(-MAX_LAT, Math.min(MAX_LAT, t.lat - Math.atan(t.ny * tv)));
        view.current.phi += (wantPhi - view.current.phi) * 0.12;
        view.current.lat += (wantLat - view.current.lat) * 0.12;
        if (Math.abs(wantPhi - view.current.phi) < 0.002 && Math.abs(wantLat - view.current.lat) < 0.002) target.current = null;
      }
      const { phi, lat } = view.current;
      const theta = Math.PI / 2 - lat;
      const fov = BASE_FOV / zoomRef.current;
      if (camera.fov !== fov) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
      dir.set(Math.cos(phi) * Math.sin(theta), Math.cos(theta), Math.sin(phi) * Math.sin(theta));
      camera.lookAt(dir);
      // Skaner: ravon yoqish/o'chirish va nuqtalarni uzatish
      const sc = scanRef.current;
      const u = mat.uniforms;
      u.uScan.value += ((sc.on ? 1 : 0) - u.uScan.value) * 0.12;
      if (u.uScan.value > 0.001) {
        u.uTime.value = performance.now() / 1000;
        const n = Math.min(MAX_SCAN_PTS, sc.pts.length);
        for (let i = 0; i < n; i++) uPts[i].set(...panoToVec(sc.pts[i].x, sc.pts[i].y));
        u.uN.value = n;
      }
      renderer.render(scene, camera);
      // Belgilarni ekranga joylash
      const w = el.clientWidth;
      const h = el.clientHeight;
      for (const o of overlaysRef.current) {
        const node = overlayEls.current.get(o.key);
        if (!node) continue;
        p.set(...panoToVec(o.x, o.y));
        const front = p.dot(dir) > 0.05;
        p.project(camera);
        if (!front || Math.abs(p.x) > 1.3 || Math.abs(p.y) > 1.3) {
          node.style.visibility = 'hidden';
          continue;
        }
        node.style.visibility = 'visible';
        node.style.transform = `translate(${((p.x + 1) / 2) * w}px, ${((1 - p.y) / 2) * h}px)`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      geo.dispose();
      (mat.uniforms.map.value as THREE.Texture | null)?.dispose();
      mat.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      camRef.current = null;
    };
  }, [src]);

  // G'ildirak: sahifa aylanmasligi uchun passiv bo'lmagan tinglovchi
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      // To'liq ekranda doim; oddiy rejimda — faqat panorama bosilgandan keyin
      // Ushlanmagan bo'lsa — sahifa odatdagidek aylanadi
      if (!armed.current && !wheelAlwaysRef.current) return;
      e.preventDefault();
      onZoomRef.current(Math.min(4, Math.max(1, zoomRef.current - e.deltaY * 0.0015)));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const pick = (clientX: number, clientY: number) => {
    const cam = camRef.current;
    const el = canvasHost.current;
    if (!cam || !el) return;
    const r = el.getBoundingClientRect();
    const v = new THREE.Vector3(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1, 0.5).unproject(cam);
    const { x, y } = vecToPano([v.x, v.y, v.z]);
    onPick(x, y);
  };

  const rotate = (dPhi: number, dLat: number) => {
    view.current.phi += dPhi;
    view.current.lat = Math.max(-MAX_LAT, Math.min(MAX_LAT, view.current.lat + dLat));
  };

  return (
    <div
      ref={host}
      tabIndex={0}
      role="application"
      aria-label={`${alt}. Atrofga qarash uchun sudrang yoki strelka tugmalaridan foydalaning.`}
      className={`absolute inset-0 touch-none outline-none focus-visible:ring-4 focus-visible:ring-ds-accent/50 ${isArmed || wheelAlways ? 'cursor-crosshair' : 'cursor-default'}`}
      onPointerDown={(e) => {
        const wasArmed = armed.current || wheelAlwaysRef.current;
        if (e.button === 0 && !armed.current) setArmed(true);
        target.current = null;
        drag.current = { x: e.clientX, y: e.clientY, phi: view.current.phi, lat: view.current.lat, moved: false, wasArmed };
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        const cam = camRef.current;
        if (!d || !cam) return;
        const dx = e.clientX - d.x;
        const dy = e.clientY - d.y;
        if (Math.abs(dx) + Math.abs(dy) > 5) d.moved = true;
        if (!d.moved) return;
        const k = ((cam.fov * Math.PI) / 180) / (canvasHost.current?.clientHeight || 1);
        view.current.phi = d.phi - dx * k;
        view.current.lat = Math.max(-MAX_LAT, Math.min(MAX_LAT, d.lat + dy * k));
      }}
      onPointerUp={(e) => {
        const d = drag.current;
        drag.current = null;
        // Birinchi bosish faqat panoramani "ushlaydi" — qidiruv hisoblanmaydi
        if (d && !d.moved && d.wasArmed) pick(e.clientX, e.clientY);
      }}
      onPointerCancel={() => {
        drag.current = null;
      }}
      onKeyDown={(e) => {
        const step = 0.08 / zoomRef.current;
        if (e.key === 'ArrowLeft') rotate(-step, 0);
        else if (e.key === 'ArrowRight') rotate(step, 0);
        else if (e.key === 'ArrowUp') rotate(0, step);
        else if (e.key === 'ArrowDown') rotate(0, -step);
        else return;
        e.preventDefault();
      }}
    >
      <div ref={canvasHost} className="absolute inset-0 transition-[filter] duration-500" style={{ filter: filter ?? 'none' }} />
      {!loaded && <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-white/70">Panorama yuklanmoqda…</div>}
      {/* Ushlangan holat belgisi */}
      {isArmed && !wheelAlways && <div className="pointer-events-none absolute inset-0 ring-2 ring-inset ring-ds-accent/60 rounded-[inherit]" />}
      {overlays.map((o) => (
        <div
          key={o.key}
          ref={(n) => {
            if (n) overlayEls.current.set(o.key, n);
            else overlayEls.current.delete(o.key);
          }}
          className="pointer-events-none absolute left-0 top-0"
          style={{ visibility: 'hidden' }}
        >
          <div className={`${o.interactive ? 'pointer-events-auto' : ''} ${o.anchor === 'bottom' ? '-translate-x-1/2 -translate-y-full' : '-translate-x-1/2 -translate-y-1/2'}`}>{o.node}</div>
        </div>
      ))}
    </div>
  );
};

export default Pano360;
