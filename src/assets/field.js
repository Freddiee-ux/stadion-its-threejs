import * as THREE from 'three';
import { box, mat } from '../lib/common.js?v=overall-20261202';

export function createField() {
  const field = new THREE.Group();
  field.name = 'LapanganSepakBola';
  const ground = box(115, 0.1, 78, 0x477b36, 0, -0.05, 0);
  ground.castShadow = false;
  field.add(ground);
  for (let i = 0; i < 14; i++) {
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 68), mat(i % 2 ? 0x4e8e3d : 0x5a9b45));
    grass.name = `Rumput_${i + 1}`;
    grass.rotation.x = -Math.PI / 2;
    grass.position.set(-52.5 + (i + 0.5) * 7.5, 0.04, 0);
    grass.receiveShadow = true;
    field.add(grass);
  }

  const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  function line(width, depth, x = 0, z = 0) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, 0.012, depth), white);
    mesh.position.set(x, 0.065, z);
    return mesh;
  }
  function rectangle(name, width, depth, x = 0) {
    const group = new THREE.Group();
    group.name = name;
    group.add(line(width, 0.12, x, -depth / 2), line(width, 0.12, x, depth / 2));
    group.add(line(0.12, depth, x - width / 2), line(0.12, depth, x + width / 2));
    field.add(group);
  }
  function arc(name, radius, x = 0, z = 0, start = 0, angle = Math.PI * 2) {
    const mesh = new THREE.Mesh(new THREE.RingGeometry(radius - 0.06, radius + 0.06, 96, 1, start, angle), white);
    mesh.name = name;
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.075, z);
    field.add(mesh);
  }
  function spot(name, x) {
    const mesh = new THREE.Mesh(new THREE.CircleGeometry(0.16, 24), white);
    mesh.name = name;
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.075, 0);
    field.add(mesh);
  }

  rectangle('BatasLapangan', 105, 68);
  const halfway = line(0.12, 68);
  halfway.name = 'GarisTengah';
  field.add(halfway);
  arc('LingkaranTengah', 9.15);
  spot('TitikTengah', 0);
  const penaltyAngle = Math.acos(5.5 / 9.15);
  for (const side of [-1, 1]) {
    rectangle(`KotakPenalti_${side}`, 16.5, 40.32, side * 44.25);
    rectangle(`KotakGawang_${side}`, 5.5, 18.32, side * 49.75);
    spot(`TitikPenalti_${side}`, side * 41.5);
    arc(`BusurPenalti_${side}`, 9.15, side * 41.5, 0, (side === -1 ? 0 : Math.PI) - penaltyAngle, penaltyAngle * 2);
  }
  for (const [x, z, start] of [[-52.5, -34, -Math.PI / 2], [-52.5, 34, 0], [52.5, -34, Math.PI], [52.5, 34, Math.PI / 2]]) {
    arc(`BusurSudut_${x}_${z}`, 1, x, z, start, Math.PI / 2);
  }
  return field;
}
