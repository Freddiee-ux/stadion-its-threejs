// ASET: Tanah/rumput sekitar stadion (plane besar dengan tekstur berulang).
import * as THREE from 'three';
import { groundTexture } from '../lib/textures.js?v=overall-20261202';

export function createGround({ size = 700, repeat = 60 } = {}) {
  const tex = groundTexture().clone();
  tex.repeat.set(repeat * size / 700, repeat * size / 700);
  tex.needsUpdate = true;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }));
  m.name = 'TanahSekitar';
  m.rotation.x = -Math.PI / 2;
  m.receiveShadow = true;
  return m;
}
