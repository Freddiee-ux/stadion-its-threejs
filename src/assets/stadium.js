import * as THREE from 'three';
import { ASSETS } from '../registry.js?v=trackside-20261202';

export async function createStadium() {
  const stadium = new THREE.Group();
  stadium.name = 'StadionITS';
  for (const asset of ASSETS) {
    const prototype = await asset.create();
    for (const [x, y, z, rotation] of asset.placements) {
      // Pertahankan normalisasi lokal model Blender saat menambahkan posisi scene.
      const instance = new THREE.Group();
      instance.name = asset.label;
      instance.userData.assetId = asset.id;
      instance.position.set(x, y, z);
      instance.rotation.y = rotation;
      instance.add(prototype.clone(true));
      stadium.add(instance);
    }
  }
  return stadium;
}
