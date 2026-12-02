// Utilitas bersama untuk semua aset Stadion ITS.
import * as THREE from 'three';

// Palet warna, diambil dari foto lapangan
export const C = {
  cream: 0xe6e0c8, green: 0x3fb98c, rail: 0x9ccbe6,
  roof: 0x6e6a62, truss: 0xc9b98a, seat: 0x6e4a32, seat2: 0x523726,
};

export const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Material di-cache per (warna + opsi) supaya tidak membuat ratusan material kembar
const matCache = new Map();
export function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!matCache.has(key)) {
    matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...opts }));
  }
  return matCache.get(key);
}

// Box dengan posisi; otomatis cast & receive shadow
export function box(w, h, d, color, x = 0, y = 0, z = 0, opts) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, opts));
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}

// Batang silinder dari titik a ke titik b (rangka, railing, balok miring)
const UP = new THREE.Vector3(0, 1, 0);
export function strut(a, b, r, color, parent, opts = { metalness: 0.4, roughness: 0.5 }) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 6), mat(color, opts));
  m.position.copy(a).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(UP, dir.normalize());
  m.castShadow = true;
  if (parent) parent.add(m);
  return m;
}

// Hitung jumlah segitiga sebuah objek (memperhitungkan InstancedMesh)
export function countTriangles(obj) {
  let t = 0;
  obj.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry;
    const tris = (g.index ? g.index.count : g.attributes.position.count) / 3;
    t += tris * (o.isInstancedMesh ? o.count : 1);
  });
  return Math.round(t);
}
