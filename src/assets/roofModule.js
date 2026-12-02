// ASET: Modul atap limas + rangka space-frame (1 dari 5 modul atap tribun).
// Origin lokal: tengah alas atap (y = 0 pada tepi bawah atap).
import * as THREE from 'three';
import { C, V, mat, strut } from '../lib/common.js?v=field-20261202';

export function createRoofModule({ hx = 6.15, hz = 8.6, height = 3.6 } = {}) {
  const G = new THREE.Group();
  G.name = 'ModulAtap';

  // Limas segi empat = ConeGeometry 4 sisi, diputar 45° lalu di-scale
  const g = new THREE.ConeGeometry(1, 1, 4, 1, true);
  g.rotateY(Math.PI / 4);
  g.scale(hx / Math.SQRT1_2, height, hz / Math.SQRT1_2);
  const roof = new THREE.Mesh(g, mat(C.roof, { side: THREE.DoubleSide, metalness: 0.5, roughness: 0.55 }));
  roof.name = 'penutupAtap';
  roof.position.y = height / 2;
  roof.castShadow = roof.receiveShadow = true;
  G.add(roof);

  // Rangka space-frame di bawah penutup atap
  const frame = new THREE.Group(); frame.name = 'rangkaSpaceFrame';
  const apex = V(0, height - 0.15, 0);
  const cs = [V(-hx, 0, -hz), V(hx, 0, -hz), V(hx, 0, hz), V(-hx, 0, hz)];
  const mids = [V(0, 0, -hz), V(hx, 0, 0), V(0, 0, hz), V(-hx, 0, 0)];
  const inner = cs.map((p) => V(p.x * 0.5, height * 0.5 - 0.15, p.z * 0.5));
  for (let k = 0; k < 4; k++) {
    strut(apex, cs[k], 0.09, C.truss, frame);
    strut(apex, mids[k], 0.06, C.truss, frame);
    strut(cs[k], cs[(k + 1) % 4], 0.08, C.truss, frame);
    strut(inner[k], inner[(k + 1) % 4], 0.06, C.truss, frame);
    strut(inner[k], mids[k], 0.05, C.truss, frame);
    strut(inner[k], mids[(k + 3) % 4], 0.05, C.truss, frame);
  }
  G.add(frame);
  return G;
}
