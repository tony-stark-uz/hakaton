// 360° (equirectangular) panorama matematikasi. Koordinatalar — rasmning foizlarida:
// x: 0..100 (gorizont bo'ylab 360°), y: 0..100 (tepadan pastga 180°).

/** Panorama nuqtasini birlik vektorga aylantirish (Pano360 dagi sfera bilan bir xil yo'nalishda) */
export function panoToVec(x: number, y: number): [number, number, number] {
  const phi = (x / 100) * Math.PI * 2;
  const theta = (y / 100) * Math.PI;
  return [Math.cos(phi) * Math.sin(theta), Math.cos(theta), Math.sin(phi) * Math.sin(theta)];
}

/** Vektordan panorama koordinatalariga */
export function vecToPano(v: [number, number, number]): { x: number; y: number } {
  const [vx, vy, vz] = v;
  const len = Math.hypot(vx, vy, vz) || 1;
  const theta = Math.acos(Math.max(-1, Math.min(1, vy / len)));
  let phi = Math.atan2(vz, vx);
  if (phi < 0) phi += Math.PI * 2;
  return { x: (phi / (Math.PI * 2)) * 100, y: (theta / Math.PI) * 100 };
}

/** Ikki panorama nuqtasi orasidagi burchak (gradusda) */
export function panoAngle(x1: number, y1: number, x2: number, y2: number): number {
  const a = panoToVec(x1, y1);
  const b = panoToVec(x2, y2);
  const dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  return (Math.acos(Math.max(-1, Math.min(1, dot))) * 180) / Math.PI;
}
