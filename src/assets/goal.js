// ASET: Gawang sepak bola standar (7.32 × 2.44 m).
// Origin lokal: tengah garis gawang; jaring ke arah +X (belakang gawang).
import * as THREE from 'three';
import { C, V, strut } from '../lib/common.js?v=overall-20261202';

export function createGoal({ width = 7.32, height = 2.44, depth = 1.8 } = {}) {
  const G = new THREE.Group();
  G.name = 'Gawang';
  const z = width / 2, o = { metalness: 0.3, roughness: 0.4 };
  strut(V(0, 0, -z), V(0, height, -z), 0.07, C.white, G, o);
  strut(V(0, 0, z), V(0, height, z), 0.07, C.white, G, o);
  strut(V(0, height, -z), V(0, height, z), 0.07, C.white, G, o);
  strut(V(0, height, -z), V(depth, 0, -z), 0.04, C.white, G, o);
  strut(V(0, height, z), V(depth, 0, z), 0.04, C.white, G, o);
  strut(V(depth, 0, -z), V(depth, 0, z), 0.04, C.white, G, o);
  // jaring sederhana (garis-garis)
  const pts = [];
  for (let i = 0; i <= 12; i++) {
    const zz = -z + (i / 12) * width;
    pts.push(V(0, height, zz), V(depth, 0, zz));
  }
  for (let j = 1; j < 6; j++) {
    const t = j / 6;
    pts.push(V(depth * t, height * (1 - t), -z), V(depth * t, height * (1 - t), z));
  }
  // jaring samping kiri & kanan (segitiga antara tiang depan dan penyangga belakang)
  for (const sideZ of [-z, z]) {
    pts.push(V(0, 0, sideZ), V(depth, 0, sideZ));
    for (let j = 1; j < 6; j++) {
      const t = j / 6;
      const y = height * (1 - t);
      pts.push(V(0, y, sideZ), V(depth * t, y, sideZ));
    }
    for (let k = 1; k < 6; k++) {
      const u = k / 6;
      const x = depth * u;
      pts.push(V(x, 0, sideZ), V(x, height * (1 - u), sideZ));
    }
  }
  const net = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 }));
  net.name = 'jaring';
  G.add(net);
  return G;
}
