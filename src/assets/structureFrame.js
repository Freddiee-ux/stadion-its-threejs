// ASET: Kolom & balok hijau penopang atap (balok berbentuk trapesium di antara kolom).
import * as THREE from 'three';
import { C, V, box, strut } from '../lib/common.js?v=field-20261202';
import { COLUMNS_X } from './groundFloor.js?v=field-20261202';

export function createStructureFrame({ cols = COLUMNS_X } = {}) {
  const G = new THREE.Group();
  G.name = 'StrukturKolomBalok';
  const solid = { metalness: 0, roughness: 0.85 };
  for (const x of cols) {
    G.add(box(0.8, 10, 0.8, C.green, x, 9.2, 3.8));   // kolom depan
    G.add(box(0.8, 3.2, 0.8, C.green, x, 12.6, -5.2)); // kolom belakang
  }
  for (let i = 0; i < cols.length - 1; i++) {
    const a = cols[i], b = cols[i + 1];
    for (const [z, r] of [[3.8, 0.35], [-5.2, 0.3]]) {
      const p = [V(a, 13.6, z), V(a + 3, 14.6, z), V(b - 3, 14.6, z), V(b, 13.6, z)];
      for (let k = 0; k < 3; k++) strut(p[k], p[k + 1], r, C.green, G, solid);
    }
  }
  for (const x of cols) strut(V(x, 13.9, 3.8), V(x, 13.9, -5.2), 0.3, C.green, G, solid);
  return G;
}
