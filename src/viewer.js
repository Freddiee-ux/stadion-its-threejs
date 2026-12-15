// Viewer aset terpisah: viewer.html?asset=<id>
// Fitur: orbit kamera, wireframe, auto-rotate, unduh .glb
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import GUI from 'three/addons/libs/lil-gui.module.min.js';
import { ASSETS } from './registry.js';
import { countTriangles } from './lib/common.js?v=overall-20261202';

const params = new URLSearchParams(location.search);
const CAPTURE = params.has('capture');

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: CAPTURE });
renderer.setPixelRatio(CAPTURE ? 1 : Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x2a3345);
const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.05, 5000);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

const hemi = new THREE.HemisphereLight(0xe6eef8, 0x5b6470, 1.5);
const sun = new THREE.DirectionalLight(0xfff4e0, 2.6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
scene.add(hemi, sun, sun.target);

const floor = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshStandardMaterial({ color: 0x3a4456, roughness: 1 }));
floor.rotation.x = -Math.PI / 2; floor.position.y = -0.01; floor.receiveShadow = true;
const grid = new THREE.GridHelper(1, 20, 0x7f8ea8, 0x4a5568);
scene.add(floor, grid);

let pivot = null, current = null, loadRequest = 0, readyRequest = 0;
let rotateAroundTarget = false;
const info = document.getElementById('info');
const state = { aset: params.get('asset') || ASSETS[0].id, wireframe: false, autoRotate: !CAPTURE, grid: true };

function disposeTree(obj) {
  obj.traverse((o) => { o.geometry?.dispose?.(); });
}

async function loadAsset(id) {
  const request = ++loadRequest;
  window.__ready = false;
  const def = ASSETS.find((a) => a.id === id) || ASSETS[0];
  info.textContent = 'Memuat ' + def.label + '...';
  let obj;
  try {
    obj = await def.create();
  } catch (error) {
    if (request === loadRequest) info.textContent = 'Gagal memuat ' + def.label + '. Muat ulang atau pilih aset lain.';
    console.error(error);
    return;
  }
  if (request !== loadRequest) { disposeTree(obj); return; }
  current = def;
  if (pivot) { scene.remove(pivot); disposeTree(pivot); }
  pivot = new THREE.Group();
  pivot.name = def.id;
  pivot.add(obj);
  obj.updateMatrixWorld(true);

  // Normalisasi: tengah alas aset dipindah ke titik (0,0,0)
  const box = new THREE.Box3().setFromObject(obj);
  const center = box.getCenter(new THREE.Vector3());
  const previewBox = new THREE.Box3();
  if (def.id === 'gawang' || def.id === 'dugout') {
    for (const part of obj.children) {
      if (part.name.includes('selatan')) previewBox.expandByObject(part);
    }
  }
  obj.position.x -= center.x; obj.position.z -= center.z; obj.position.y -= box.min.y;
  scene.add(pivot);

  const size = box.getSize(new THREE.Vector3());
  const r = Math.max(size.x, size.y, size.z);

  // Kamera & lampu menyesuaikan ukuran aset
  // Jarak kamera agar seluruh bounding box masuk frame (cek arah vertikal & horizontal)
  const vf = THREE.MathUtils.degToRad(camera.fov) / 2;
  const hf = Math.atan(Math.tan(vf) * camera.aspect);
  rotateAroundTarget = !previewBox.isEmpty();
  const frame = rotateAroundTarget ? previewBox : box;
  const frameSize = frame.getSize(new THREE.Vector3());
  const frameCenter = frame.getCenter(new THREE.Vector3()).sub(center);
  const horiz = Math.hypot(frameSize.x, frameSize.z) * 0.5, vert = Math.max(frameSize.y, horiz * 0.6) * 0.5;
  const margin = rotateAroundTarget ? 1.4 : 1.25;
  const dist = Math.max(vert / Math.tan(vf), horiz / Math.tan(hf)) * margin + horiz * 0.35;
  const dir = new THREE.Vector3(def.id === 'gawang' ? 1.45 : 0.75, 0.5, 1).normalize();
  controls.target.set(frameCenter.x, frame.min.y - box.min.y + frameSize.y * 0.42, frameCenter.z);
  camera.position.copy(controls.target).addScaledVector(dir, dist);
  camera.near = r / 100; camera.far = r * 30; camera.updateProjectionMatrix();
  controls.update();

  sun.position.set(-r * 0.8, r * 1.4, r * 1.0);
  Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: r * 0.1, far: r * 5 });
  sun.shadow.camera.updateProjectionMatrix();
  floor.scale.setScalar(Math.max(size.x, size.z) * 0.62 + 0.5);
  floor.position.y = -Math.max(0.05, r * 0.002);
  grid.scale.setScalar(Math.max(size.x, size.z) * 1.1 + 1);

  applyWireframe();
  readyRequest = request;
  frames = 0;

  let meshes = 0; const mats = new Set();
  pivot.traverse((o) => { if (o.isMesh || o.isLine) { meshes++; [].concat(o.material).forEach((m) => mats.add(m)); } });
  const fmt = (v) => v.toLocaleString('id-ID', { maximumFractionDigits: 2 });
  const srcLabel = def.source || ('models/' + def.file);
  info.innerHTML = `<b>${def.label}</b><br>
    <span class="k">Kategori</span> ${def.group} &nbsp;·&nbsp; <span class="k">Sumber</span> ${srcLabel}<br>
    <span class="k">Ukuran</span> ${fmt(size.x)} × ${fmt(size.y)} × ${fmt(size.z)} m<br>
    <span class="k">Mesh</span> ${meshes} &nbsp;·&nbsp; <span class="k">Material</span> ${mats.size} &nbsp;·&nbsp; <span class="k">Segitiga</span> ${fmt(countTriangles(pivot))}`;
  history.replaceState(null, '', `?asset=${def.id}${CAPTURE ? '&capture' : ''}`);
}

function applyWireframe() {
  pivot?.traverse((o) => { if (o.isMesh) [].concat(o.material).forEach((m) => { if ('wireframe' in m) m.wireframe = state.wireframe; }); });
}

// GUI
if (!CAPTURE) {
  const gui = new GUI({ title: 'Asset Viewer — Stadion ITS' });
  const options = Object.fromEntries(ASSETS.map((a) => [`${a.group}: ${a.label}`, a.id]));
  gui.add(state, 'aset', options).name('Aset').onChange(loadAsset);
  gui.add(state, 'wireframe').name('Wireframe').onChange(applyWireframe);
  gui.add(state, 'autoRotate').name('Putar otomatis');
  gui.add(state, 'grid').name('Grid').onChange((v) => (grid.visible = v));
  gui.add({ unduh: () => downloadGLB() }, 'unduh').name('⬇ Unduh .glb');
}

// Ekspor GLB (dipakai tombol & skrip ekspor otomatis)
async function exportGLB() {
  const exporter = new GLTFExporter();
  const wasWire = state.wireframe;
  if (wasWire) { state.wireframe = false; applyWireframe(); }
  const buf = await exporter.parseAsync(pivot, { binary: true, onlyVisible: true });
  if (wasWire) { state.wireframe = true; applyWireframe(); }
  return buf;
}
async function downloadGLB() {
  const buf = await exportGLB();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([buf], { type: 'model/gltf-binary' }));
  a.download = `${current.id}.glb`;
  a.click();
}
window.exportGLBBase64 = async () => {
  const bytes = new Uint8Array(await exportGLB());
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

loadAsset(state.aset);
let frames = 0;
let lastLoopTime = 0;
renderer.setAnimationLoop((time) => {
  const dt = Math.min(Math.max(0, (time - (lastLoopTime || time)) / 1000), 0.05);
  lastLoopTime = time;
  if (dt > 0 && pivot) {
    pivot.traverse((o) => o.userData?.onUpdate?.(dt));
  }
  controls.autoRotate = state.autoRotate && rotateAroundTarget;
  if (state.autoRotate && pivot && !rotateAroundTarget) pivot.rotation.y += 0.004;
  controls.update();
  renderer.render(scene, camera);
  if (pivot && readyRequest === loadRequest && ++frames === 3) window.__ready = true;
});
