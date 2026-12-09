import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { ASSETS } from '../src/registry.js';

export function assetDocument(id) {
  const bytes = readFileSync(new URL('../models/' + id + '.glb', import.meta.url));
  assert.equal(bytes.readUInt32LE(0), 0x46546c67);
  assert.equal(bytes.readUInt32LE(4), 2);
  assert.equal(bytes.readUInt32LE(8), bytes.length);
  return JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString());
}

const ids = ['tribun-blender', 'lapangan', 'lintasan', 'gawang', 'dugout', 'tanah'];
assert.deepEqual(ASSETS.map(asset => asset.id), ids);
const report = JSON.parse(readFileSync(new URL('../models/export_report.json', import.meta.url)));
assert.deepEqual(Object.keys(report).sort(), [...ids].sort());

for (const asset of ASSETS) {
  const doc = assetDocument(asset.id);
  assert(doc.asset.generator.includes('Blender'));
  assert.equal(doc.nodes.filter(node => node.mesh !== undefined).length, report[asset.id].objects);
  assert.equal(doc.images?.length ?? 0, report[asset.id].textures);
  assert((doc.images ?? []).every(image => image.bufferView !== undefined && !image.uri));
  assert(doc.nodes.every(node => !/^(bola|pohon|hutan|tree|rumpun)/i.test(node.name ?? '')));
  assert(existsSync(new URL('../thumbs/' + asset.id + '.jpg', import.meta.url)));
}

const benches = assetDocument('dugout').nodes.filter(node => /^Bench pemain biru [|]/.test(node.name ?? ''));
assert.equal(benches.length, 2);
assert(benches.some(node => node.translation[0] < -25) && benches.some(node => node.translation[0] >= 25));
assert(benches.every(node => node.translation[2] > 15 && node.translation[2] < 17));
assert.equal(assetDocument('gawang').nodes.filter(node => /^Gawang.*bukaan/.test(node.name ?? '')).length, 2);
for (const id of ['bola', 'hutan']) assert(!existsSync(new URL('../models/' + id + '.glb', import.meta.url)));

const colliders = assetDocument('tribun-blender').nodes.filter(node => node.extras?.walkCollider);
assert(colliders.some(node => node.name.startsWith('Tangga kembar')));
assert(colliders.some(node => node.name.startsWith('Dinding')));
console.log('PASS: enam aset Blender, tekstur tertanam, posisi bench, dua gawang, dinding dan tangga.');
