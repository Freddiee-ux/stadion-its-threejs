// ASET: Tangga ganda di depan tribun, lengkap dengan pegangan biru.
import * as THREE from 'three';
import { C, V, box, strut } from '../lib/common.js?v=field-20261202';

export function createStairs({ steps = 10, rise = 0.42, run = 0.75 } = {}) {
  const G = new THREE.Group();
  G.name = 'TanggaGanda';
  const landing = box(10, 0.4, 4, C.cream, 0, 4.0, 5.8);
  landing.name = 'BordesTangga';
  G.add(landing);
  for (const sx of [-1, 1]) {
    for (let i = 0; i < steps; i++) {
      const h = (i + 1) * rise;
      const s = box(2.4, h, run, C.cream, sx * 3.4, h / 2, 14.4 - i * run);
      s.name = 'anakTangga';
      G.add(s);
    }
    for (const x of [sx * 4.7, sx * 2.1]) strut(V(x, 1.0, 14.6), V(x, 5.2, 7.2), 0.05, C.rail, G);
  }
  return G;
}
