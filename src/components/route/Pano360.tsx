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
}

const BASE_FOV = 75;
const MAX_LAT = 1.45;

const Pano360: React.FC<Props> = ({ src, alt, initialX = 50, zoom, onZoom, filter, onPick, overlays }) => {
  const host = useRef<HTMLDivElement>(null);
  const canvasHost = useRef<HTMLDivElement>(null);
  const overlayEls = useRef(new Map<string, HTMLDivElement>());
  const view = useRef({ phi: (initialX / 100) * Math.PI * 2, lat: 0 });
  const camRef = useRef<THREE.PerspectiveCamera | null>(null);
  const drag = useRef<{ x: number; y: number; phi: number; lat: number; moved: boolean } | null>(null);
  const zoomRef = useRef(zoom);
  const overlaysRef = useRef(overlays);
  const onZoomRef = useRef(onZoom);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    zoomRef.current = zoom;
    overlaysRef.current = overlays;
    onZoomRef.current = onZoom;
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
    const mat = new THREE.MeshBasicMaterial();
    scene.add(new THREE.Mesh(geo, mat));

    let disposed = false;
    new THREE.TextureLoader().load(src, (tex) => {
      if (disposed) {
        tex.dispose();
        return;
      }
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      mat.map = tex;
      mat.needsUpdate = true;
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
      const { phi, lat } = view.current;
      const theta = Math.PI / 2 - lat;
      const fov = BASE_FOV / zoomRef.current;
      if (camera.fov !== fov) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
      dir.set(Math.cos(phi) * Math.sin(theta), Math.cos(theta), Math.sin(phi) * Math.sin(theta));
      camera.lookAt(dir);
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
      mat.map?.dispose();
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
      className="absolute inset-0 cursor-crosshair touch-none outline-none focus-visible:ring-4 focus-visible:ring-ds-accent/50"
      onPointerDown={(e) => {
        drag.current = { x: e.clientX, y: e.clientY, phi: view.current.phi, lat: view.current.lat, moved: false };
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
        if (d && !d.moved) pick(e.clientX, e.clientY);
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
