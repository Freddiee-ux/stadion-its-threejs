import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createField } from '../src/assets/field.js';

const field = createField();
assert.equal(field.name, 'LapanganSepakBola');
assert.equal(field.children[0].castShadow, false, 'Ground must not cast self-shadows onto grass just above it');
assert.equal(field.children.filter(o => o.name.startsWith('Rumput_')).length, 14);
const grass = new THREE.Box3();
for (const stripe of field.children.filter(o => o.name.startsWith('Rumput_'))) {
  grass.union(new THREE.Box3().setFromObject(stripe));
}
const size = grass.getSize(new THREE.Vector3());
assert(Math.abs(size.x - 105) < 0.001);
assert(Math.abs(size.z - 68) < 0.001);
for (const name of ['BatasLapangan', 'GarisTengah', 'LingkaranTengah', 'TitikTengah']) {
  assert(field.getObjectByName(name), name);
}
assert.equal(field.children.filter(o => o.name.startsWith('KotakPenalti_')).length, 2);
assert.equal(field.children.filter(o => o.name.startsWith('KotakGawang_')).length, 2);
assert.equal(field.children.filter(o => o.name.startsWith('BusurPenalti_')).length, 2);
assert.equal(field.children.filter(o => o.name.startsWith('BusurSudut_')).length, 4);
field.traverse(o => {
  if (o.isMesh) {
    const positions = o.geometry.attributes.position.array;
    assert(positions.every(Number.isFinite), o.name);
  }
});
console.log('PASS: 105 x 68 m pitch, fourteen grass stripes, center/penalty/goal/corner markings.');
