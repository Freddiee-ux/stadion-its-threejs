// ASET: Bola sepak (tekstur prosedural). Origin: pusat bola.
import * as THREE from 'three';
import { ballTexture } from '../lib/textures.js?v=overall-20261202';

export function createBall({ radius = 0.66 } = {}) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 16),
    new THREE.MeshStandardMaterial({ map: ballTexture(), roughness: 0.4 }));
  m.name = 'Bola';
  m.castShadow = true;
  return m;
}
