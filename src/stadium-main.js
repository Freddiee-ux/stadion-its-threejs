// Scene keseluruhan mengikuti daftar aset aktif yang sama dengan galeri.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createStadium } from './assets/stadium.js?v=trackside-20261202';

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
let stadium = null;
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 2000);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI / 2 - 0.02;
const hemi = new THREE.HemisphereLight(0xdfe8f0, 0x8a8f70, 1.8);
const sun = new THREE.DirectionalLight(0xfff4e0, 2.4);
sun.position.set(-90, 150, 90);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -160, right: 160, top: 160, bottom: -160, near: 1, far: 500 });
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.04;
scene.add(hemi, sun, sun.target);

function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
}

function frameStadium() {
  const bounds = new THREE.Box3();
  if (stadium) {
    for (const child of stadium.children) {
      if (!['tanah', 'hutan'].includes(child.userData.assetId)) bounds.expandByObject(child);
    }
  } else {
    bounds.set(new THREE.Vector3(-66, 0, -70), new THREE.Vector3(66, 20, 110));
  }
  const radius = bounds.getSize(new THREE.Vector3()).length() / 2;
  camera.near = Math.max(radius / 100, 0.1);
  camera.far = radius * 30;
  camera.updateProjectionMatrix();
  const halfAngle = Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * Math.min(camera.aspect, 1));
  const distance = radius / Math.sin(halfAngle) * 1.1;
  controls.target.copy(bounds.getCenter(new THREE.Vector3()));
  camera.position.copy(controls.target).addScaledVector(new THREE.Vector3(0.8, 0.85, 1).normalize(), distance);
  controls.update();
}
addEventListener('resize', resize);
resize();
frameStadium();
renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});

const hud = document.getElementById('hud');
hud.textContent = 'Memuat stadion dan tribun Blender...';
try {
  stadium = await createStadium();
  scene.add(stadium);
  frameStadium();
  hud.textContent = 'Stadion ITS - tribun Blender dan aset pendukung\nTahan klik kiri lalu seret untuk memutar\nScroll untuk zoom | Di HP, seret dengan satu jari';
  window.__ready = true;
} catch (error) {
  console.error('Gagal memuat stadion:', error);
  hud.textContent = 'Gagal memuat stadion. Periksa file model tribun dan muat ulang halaman.';
}
