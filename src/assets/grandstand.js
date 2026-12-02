// Progress tribun: struktur utama, tangga akses, dan railing depan.
import * as THREE from 'three';
import { createGroundFloor } from './groundFloor.js?v=field-20261202';
import { createSeating } from './seating.js?v=field-20261202';
import { createStructureFrame } from './structureFrame.js?v=field-20261202';
import { createRoof } from './roof.js?v=field-20261202';
import { createStairs } from './stairs.js?v=field-20261202';
import { createRailing } from './railing.js?v=field-20261202';

export function createGrandstand() {
  const G = new THREE.Group();
  G.name = 'TribunStadionITS';
  G.add(createGroundFloor(), createSeating(), createStructureFrame(), createStairs());
  const roof = createRoof();
  roof.position.set(0, 14.6, -0.5);
  G.add(roof);
  for (const x of [-18, 18]) {
    const rail = createRailing({ length: 24 });
    rail.position.set(x, 5.3, 4.4);
    G.add(rail);
  }
  return G;
}
