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
  const net = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 }));
  net.name = 'jaring';
  G.add(net);
  return G;
}
