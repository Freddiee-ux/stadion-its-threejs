import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ASSETS } from '../src/registry.js';
import { createGrandstand } from '../src/assets/grandstand.js';

assert.deepEqual(ASSETS.map(a => a.id), [
  'atap', 'struktur', 'tempat-duduk', 'lantai-dasar', 'tangga', 'railing', 'tribun', 'lapangan',
]);
for (const asset of ASSETS) {
  assert(asset.create().isObject3D, asset.id);
  for (const file of [`models/${asset.id}.glb`, `thumbs/${asset.id}.jpg`]) {
    assert(fs.existsSync(new URL(`../${file}`, import.meta.url)), file);
  }
}

const stand = createGrandstand();
for (const name of ['AtapTribun', 'StrukturKolomBalok', 'TempatDuduk', 'LantaiDasar', 'TanggaGanda']) {
  assert(stand.getObjectByName(name), name);
}
for (const name of ['BlokTengahVIP', 'PapanNama', 'LampuSorot', 'Dugout', 'jalusi']) {
  assert(!stand.getObjectByName(name), `${name} is outside this progress`);
}
assert.equal(stand.children.filter(o => o.name === 'RailingX').length, 2);
assert.equal(stand.getObjectByName('LantaiDasar').children.length, 1);

const report = JSON.parse(fs.readFileSync(new URL('../models/export_report.json', import.meta.url)));
assert.deepEqual(Object.keys(report).sort(), ASSETS.map(a => a.id).sort());
const exported = fs.readFileSync(new URL('../models/tribun.glb', import.meta.url));
const loaded = await new GLTFLoader().parseAsync(exported.buffer.slice(exported.byteOffset, exported.byteOffset + exported.byteLength), '');
assert(loaded.scene.getObjectByName('BordesTangga'), 'Download includes the new stair landing');
for (const name of ['BlokTengahVIP', 'PapanNama', 'LampuSorot', 'Dugout', 'jalusi']) {
  assert(!loaded.scene.getObjectByName(name), `Download must not include ${name}`);
}

const landing = new THREE.Box3().setFromObject(stand.getObjectByName('BordesTangga'));
const topStep = stand.getObjectByName('TanggaGanda').children.filter(o => o.name === 'anakTangga')[9];
const stepBox = new THREE.Box3().setFromObject(topStep);
const seating = new THREE.Box3().setFromObject(stand.getObjectByName('undakan_1'));
assert(Math.abs(landing.max.y - stepBox.max.y) < 0.001, 'Top step meets landing height');
assert(landing.max.z >= stepBox.min.z, 'Landing reaches stairs');
assert(landing.min.z <= seating.max.z + 0.001, 'Landing reaches seating');
console.log('PASS: eight registered assets, unfinished assembly, front railings, and connected stair landing.');
