// ASET: Dugout (bangku cadangan) — cangkang setengah silinder biru transparan.
// Origin lokal: tengah lantai dugout, sisi terbuka menghadap +Z.
import * as THREE from 'three';
import { C, box } from '../lib/common.js?v=overall-20261202';

export function createDugout({ length = 4.5, radius = 1.8 } = {}) {
  const G = new THREE.Group();
  G.name = 'Dugout';
  const shell = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, length, 32, 1, true, Math.PI / 2 - 0.5, Math.PI / 2 + 0.8),
    new THREE.MeshPhysicalMaterial({ color: C.glass, transparent: true, opacity: 0.75, roughness: 0.2, side: THREE.DoubleSide, clearcoat: 1 }));
  shell.name = 'cangkangAkrilik';
  shell.rotation.z = Math.PI / 2;
  shell.position.y = 0.45;
  shell.castShadow = true;
  G.add(shell);
  G.add(box(length - 0.2, 0.12, 0.5, C.wood, 0, 0.5, -0.6));
  for (const x of [-1.8, 0, 1.8]) G.add(box(0.1, 0.45, 0.1, 0x555555, x, 0.22, -0.6));
  return G;
}
