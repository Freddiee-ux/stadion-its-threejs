// Alas tribun polos; fasad dan ruangan belum dimodelkan pada tahap ini.
import * as THREE from 'three';
import { C, box } from '../lib/common.js?v=field-20261202';

export const COLUMNS_X = [-30, -18, -6, 6, 18, 30];

export function createGroundFloor() {
  const G = new THREE.Group();
  G.name = 'LantaiDasar';
  G.add(box(62, 4.2, 10, C.cream, 0, 2.1, 0));
  return G;
}
