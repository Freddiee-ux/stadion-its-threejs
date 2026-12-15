import { Group } from 'three';
import { STADIUM_GLB_ASSETS } from '../registry.js';

export async function createStadium(onProgress = () => {}) {
  const stadium = new Group();
  stadium.name = 'StadionITS';
  let loaded = 0;
  const groups = await Promise.all(STADIUM_GLB_ASSETS.map(async (asset) => {
    const group = await asset.create();
    group.name = asset.label;
    group.userData.assetId = asset.id;
    onProgress(++loaded, STADIUM_GLB_ASSETS.length);
    return group;
  }));
  // All groups already use the same world coordinates in meters.
  stadium.add(...groups);
  return stadium;
}
