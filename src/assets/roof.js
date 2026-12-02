// ASET: Atap tribun lengkap = 5 modul atap limas berjajar (siluet bergerigi).
import * as THREE from 'three';
import { createRoofModule } from './roofModule.js?v=field-20261202';

export function createRoof({ count = 5, spacing = 12 } = {}) {
  const G = new THREE.Group();
  G.name = 'AtapTribun';
  for (let i = 0; i < count; i++) {
    const m = createRoofModule();
    m.name = `ModulAtap_${i + 1}`;
    m.position.x = (i - (count - 1) / 2) * spacing;
    G.add(m);
  }
  return G;
}
