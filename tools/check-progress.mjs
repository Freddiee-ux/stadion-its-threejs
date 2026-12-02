import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Box3 } from 'three';
import { ASSETS } from '../src/registry.js';

globalThis.document = { createElement: () => ({ getContext: () => ({ fillRect() {} }) }) };
const track = new Box3().setFromObject(ASSETS.find(a => a.id === 'lintasan').create());
const dugout = ASSETS.find(a => a.id === 'dugout');
const [[, , standFront]] = ASSETS.find(a => a.id === 'tribun-blender').placements;
for (const [x, y, z, rotation] of dugout.placements) {
  const instance = dugout.create();
  instance.position.set(x, y, z);
  instance.rotation.y = rotation;
  const bounds = new Box3().setFromObject(instance);
  assert(bounds.max.z < track.min.z && bounds.min.z > standFront, 'Dugout must fit between the outer track edge and the grandstand');
}

const ids = ['tribun-blender', 'lapangan', 'lintasan', 'gawang', 'dugout', 'bola', 'hutan', 'tanah'];
assert.deepEqual(ASSETS.map(a => a.id), ids);
assert.equal(ASSETS.reduce((sum, a) => sum + a.placements.length, 0), 10);
for (const asset of ASSETS) {
  assert.equal(typeof asset.create, 'function');
  for (const placement of asset.placements) assert(placement.length === 4 && placement.every(Number.isFinite), asset.id);
  for (const file of [`models/${asset.id}.glb`, `thumbs/${asset.id}.jpg`]) {
    assert(fs.existsSync(new URL(`../${file}`, import.meta.url)), file);
  }
}
const report = JSON.parse(fs.readFileSync(new URL('../models/export_report.json', import.meta.url)));
assert.deepEqual(Object.keys(report).sort(), [...ids].sort());
const bytes = fs.readFileSync(new URL('../models/tribun-blender.glb', import.meta.url));
assert.equal(bytes.readUInt32LE(0), 0x46546c67);
const gltf = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString());
assert(gltf.asset.generator.includes('Blender'));
assert.equal(gltf.meshes.length, 214);
assert.equal(gltf.images.length, 20);
console.log('PASS: eight active asset types, ten scene instances, dugouts outside the track, exports, and original Blender model.');
