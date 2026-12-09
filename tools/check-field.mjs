import assert from 'node:assert/strict';
import { assetDocument } from './check-progress.mjs';

const doc = assetDocument('lapangan');
const markings = doc.nodes.find(node => node.name === 'Marka lapangan 102 x 70 m');
assert(markings);
const attributes = doc.meshes[markings.mesh].primitives.map(primitive => doc.accessors[primitive.attributes.POSITION]);
for (const [axis, size] of [[0, 102], [2, 70]]) {
  const low = Math.min(...attributes.map(accessor => accessor.min[axis]));
  const high = Math.max(...attributes.map(accessor => accessor.max[axis]));
  assert(Math.abs(high - low - .105 - size) < .004, 'Dimensi marka lapangan berbeda');
}
const terrain = doc.nodes.find(node => node.name === 'Lapangan rumput dan apron oval');
assert(terrain);
const grass = doc.materials[doc.meshes[terrain.mesh].primitives[0].material];
assert(grass.pbrMetallicRoughness.baseColorTexture);
assert(grass.normalTexture);
console.log('PASS: lapangan 102 × 70 m dan tekstur rumput dari Blender.');
