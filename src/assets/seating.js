// ASET: Dudukan dan dinding tribun, dengan bukaan tengah untuk akses tangga.
import * as THREE from 'three';
import { C, box } from '../lib/common.js?v=field-20261202';

export function createSeating({ rows = 10, rise = 0.5, tread = 0.85 } = {}) {
  const G = new THREE.Group();
  G.name = 'TempatDuduk';
  const base = 4.2, back = -5;
  for (let i = 0; i < rows; i++) {
    const top = base + (i + 1) * rise, zf = 3.8 - i * tread, d = zf - back;
    const step = box(60, top - base, d, i % 2 ? C.seat : C.seat2, 0, base + (top - base) / 2, back + d / 2);
    step.name = `undakan_${i + 1}`;
    G.add(step);
  }
  G.add(box(62, 7, 0.5, C.cream, 0, 7.7, -5.3));   // dinding belakang
  // Bukaan tengah menghubungkan bordes tangga ke dudukan tribun.
  for (const x of [-18, 18]) G.add(box(26, 1.1, 0.4, C.cream, x, 4.75, 4.4));
  return G;
}
