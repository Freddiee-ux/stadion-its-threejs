// ASET: Railing biru muda dengan bracing silang (X), seperti parapet & tangga di foto.
// Origin lokal: tengah bawah railing, memanjang di sumbu X.
import * as THREE from 'three';
import { C, V, strut } from '../lib/common.js?v=field-20261202';

export function createRailing({ length = 60, height = 1.1, bay = 3 } = {}) {
  const G = new THREE.Group();
  G.name = 'RailingX';
  const x0 = -length / 2;
  for (let x = x0; x < length / 2 - 1e-6; x += bay) {
    strut(V(x, 0, 0), V(x, height, 0), 0.05, C.rail, G);
    strut(V(x, 0, 0), V(x + bay, height, 0), 0.035, C.rail, G);
    strut(V(x, height, 0), V(x + bay, 0, 0), 0.035, C.rail, G);
  }
  strut(V(length / 2, 0, 0), V(length / 2, height, 0), 0.05, C.rail, G);
  strut(V(x0, height, 0), V(-x0, height, 0), 0.06, C.rail, G);
  strut(V(x0, 0, 0), V(-x0, 0, 0), 0.05, C.rail, G);
  return G;
}
