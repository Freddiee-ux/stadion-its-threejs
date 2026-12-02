import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export async function createBlenderGrandstand() {
  const { scene } = await new GLTFLoader().loadAsync(new URL('../../models/tribun-blender.glb?v=overall-20261202', import.meta.url).href);
  scene.name = 'TribunBlender';
  const bounds = new THREE.Box3().setFromObject(scene);
  scene.position.set(-bounds.getCenter(new THREE.Vector3()).x, -bounds.min.y, -bounds.max.z);
  scene.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  return scene;
}
