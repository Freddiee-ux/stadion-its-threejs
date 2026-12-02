// ASET: Pohon low-poly (kanopi icosahedron yang diacak + batang),
// plus versi hutan InstancedMesh (ratusan pohon hanya 2 draw call).
import * as THREE from 'three';
import { C, rng } from '../lib/common.js?v=overall-20261202';

function canopyGeometry(seed = 7) {
  const rnd = rng(seed);
  const g = new THREE.IcosahedronGeometry(1, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    p.setXYZ(i, p.getX(i) * (0.85 + rnd() * 0.3), p.getY(i) * (0.75 + rnd() * 0.2), p.getZ(i) * (0.85 + rnd() * 0.3));
  }
  g.computeVertexNormals();
  return g;
}
const trunkGeometry = () => new THREE.CylinderGeometry(0.25, 0.35, 1, 6);
const canopyMaterial = (color = 0xffffff) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.9 });
const trunkMaterial = () => new THREE.MeshStandardMaterial({ color: C.trunk, roughness: 0.9 });

// Satu pohon tunggal. Origin lokal: pangkal batang.
export function createTree({ seed = 7, size = 5, trunkHeight = 5, color = 0x3f7a2e } = {}) {
  const G = new THREE.Group();
  G.name = 'Pohon';
  const canopy = new THREE.Mesh(canopyGeometry(seed), canopyMaterial(color));
  canopy.name = 'kanopi';
  canopy.scale.set(size * 1.15, size, size * 1.15);
  canopy.position.y = trunkHeight + size * 0.6;
  const trunk = new THREE.Mesh(trunkGeometry(), trunkMaterial());
  trunk.name = 'batang';
  trunk.scale.y = trunkHeight + 1;
  trunk.position.y = (trunkHeight + 1) / 2;
  canopy.castShadow = trunk.castShadow = canopy.receiveShadow = true;
  G.add(canopy, trunk);
  return G;
}

// Hutan: posisi acak deterministik, menghindari zona tertentu.
// exclude: [(x,z) => boolean] — kembalikan true jika titik harus dilewati.
export function createForest({ count = 420, seed = 12345, area = [-160, 160, -110, 130], exclude = [] } = {}) {
  const rnd = rng(seed);
  const G = new THREE.Group();
  G.name = 'Pepohonan';
  const canopy = new THREE.InstancedMesh(canopyGeometry(), canopyMaterial(), count);
  const trunk = new THREE.InstancedMesh(trunkGeometry(), trunkMaterial(), count);
  canopy.name = 'kanopiInstanced'; trunk.name = 'batangInstanced';
  canopy.castShadow = trunk.castShadow = canopy.receiveShadow = true;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color(), e = new THREE.Euler();
  let n = 0, tries = 0;
  while (n < count && tries < 40000) {
    tries++;
    const x = area[0] + rnd() * (area[1] - area[0]);
    const z = area[2] + rnd() * (area[3] - area[2]);
    if (exclude.some((f) => f(x, z))) continue;
    if (z > 110 && rnd() < 0.6) continue;
    const s = 3.5 + rnd() * 3.5, th = 3 + rnd() * 4;
    q.setFromEuler(e.set(0, rnd() * Math.PI * 2, 0));
    m4.compose(new THREE.Vector3(x, th + s * 0.6, z), q, new THREE.Vector3(s * 1.15, s, s * 1.15));
    canopy.setMatrixAt(n, m4);
    m4.compose(new THREE.Vector3(x, th / 2 + 0.5, z), q, new THREE.Vector3(1, th + 1, 1));
    trunk.setMatrixAt(n, m4);
    canopy.setColorAt(n, col.setHSL(0.26 + rnd() * 0.07, 0.45 + rnd() * 0.2, 0.2 + rnd() * 0.1));
    n++;
  }
  canopy.count = trunk.count = n;
  G.add(canopy, trunk);
  G.userData.trees = n;
  return G;
}
