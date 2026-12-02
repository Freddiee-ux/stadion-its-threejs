// Tribun Blender dipadukan dengan lapangan yang dibuat melalui kode Three.js.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createField } from './assets/field.js?v=field-20261202';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdde6ee);
scene.add(createField());
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 2000);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI / 2 - 0.02;
const hemi = new THREE.HemisphereLight(0xdfe8f0, 0x8a8f70, 1.8);
const sun = new THREE.DirectionalLight(0xfff4e0, 2.4);
sun.position.set(-65, 100, 60);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -100, right: 100, top: 100, bottom: -100, near: 1, far: 350 });
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.04;
scene.add(hemi, sun, sun.target);

function resize() {
  camera.aspect = innerWidth / innerHeight;
  const bounds = new THREE.Box3().setFromObject(scene);
  const radius = bounds.getSize(new THREE.Vector3()).length() / 2;
  camera.near = Math.max(radius / 100, 0.1);
  camera.far = radius * 30;
  camera.updateProjectionMatrix();
  const halfAngle = Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * Math.min(camera.aspect, 1));
  const distance = radius / Math.sin(halfAngle) * 1.1;
  controls.target.copy(bounds.getCenter(new THREE.Vector3()));
  camera.position.copy(controls.target).addScaledVector(new THREE.Vector3(0.8, 0.85, 1).normalize(), distance);
  renderer.setSize(innerWidth, innerHeight);
  controls.update();
}
addEventListener('resize', resize);
resize();
renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});

const hud = document.getElementById('hud');
hud.textContent = 'Memuat tribun Blender...';
try {
  const gltf = await new GLTFLoader().loadAsync(new URL('../models/tribun-blender.glb?v=field-20261202', import.meta.url).href);
  const stand = gltf.scene;
  stand.name = 'TribunBlender';
  const bounds = new THREE.Box3().setFromObject(stand);
  // Bagian depan model menghadap +Z; sisakan 10 m dari garis samping lapangan.
  stand.position.set(-bounds.getCenter(new THREE.Vector3()).x, -bounds.min.y, -34 - 10 - bounds.max.z);
  stand.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  scene.add(stand);
  resize();
  hud.textContent = 'Tribun Blender + lapangan 105 x 68 m\nGeser mouse: putar kamera | Scroll: zoom';
  window.__ready = true;
} catch (error) {
  console.error('Gagal memuat tribun Blender:', error);
  hud.textContent = 'Gagal memuat tribun Blender. Pastikan models/tribun-blender.glb tersedia, lalu muat ulang halaman.';
}
