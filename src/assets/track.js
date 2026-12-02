// ASET: Lintasan lari tanah merah (ShapeGeometry berlubang) + kerb beton belang.
import * as THREE from 'three';
import { V, roundedRect, strut } from '../lib/common.js?v=overall-20261202';
import { trackTexture } from '../lib/textures.js?v=overall-20261202';

export function createTrack({ outer = [66, 43, 20], inner = [57, 37, 13] } = {}) {
  const G = new THREE.Group();
  G.name = 'LintasanTanahMerah';
  const shape = roundedRect(...outer);
  shape.holes.push(roundedRect(...inner));
  const geo = new THREE.ShapeGeometry(shape, 24);
  geo.rotateX(-Math.PI / 2);
  const track = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: trackTexture(), roughness: 1 }));
  track.name = 'permukaanLintasan';
  track.position.y = 0.03;
  track.receiveShadow = true;
  G.add(track);

  const kerb = new THREE.Group(); kerb.name = 'kerb';
  const pts = roundedRect(...inner).getPoints(60);
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    strut(V(a.x, 0.1, -a.y), V(b.x, 0.1, -b.y), 0.12, i % 2 ? 0xd8d0a0 : 0x707070, kerb, { roughness: 0.9 }).castShadow = false;
  }
  G.add(kerb);
  return G;
}
