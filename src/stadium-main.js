import { createStadium } from './assets/stadium.js';
import { createLightingSystem } from './scene/lighting.js';
import { createEnvironment } from './scene/environment.js';
import { createTourSystem } from './features/tour.js';
import { createInteractionSystem } from './features/interactions.js';

const $ = id => document.getElementById(id);
const viewport = $('viewport');
const panel = $('panel');
const panelTitle = $('panelTitle');
const panelText = $('panelText');
const progress = $('loadingProgress');
const startOptions = $('startOptions');
const notice = $('notice');
const walkMode = $('walkMode');
const mapMode = $('mapMode');
const orthoMode = $('orthoMode');
const tourMode = $('tourMode');
const tourCard = $('tourCard');
const tourTitle = $('tourTitle');
const tourBadge = $('tourBadge');
const tourDesc = $('tourDesc');
const tourDots = $('tourDots');
const tourAuto = $('tourAuto');
const tourPrev = $('tourPrev');
const tourNext = $('tourNext');
const tourClose = $('tourClose');
const interactHint = $('interactHint');
const lightToggle = $('lightToggle');
const lightPanel = $('lightPanel');
const timeLabel = $('timeLabel');
const timeSlider = $('timeSlider');
const autoCycle = $('autoCycle');
const sunSlider = $('sunSlider');
const sunVal = $('sunVal');
const floodMode = $('floodMode');
const shadowToggle = $('shadowToggle');
const presetButtons = [...lightPanel.querySelectorAll('[data-time]')];
const mapHud = $('mapHud');
const legend = $('legend');
const aim = $('aim');
const touch = $('touch');
const coarse = matchMedia('(pointer: coarse)').matches;
const spawnPoints = {
  front: { feet: [0, 0, 22], target: [0, 3.4, 0] },
  stand: { feet: [0, 5.8, -2.4], target: [0, 2.5, 60] },
  field: { feet: [-13, 0, 59], target: [0, 3.9, 0] },
  rear: { feet: [0, 0, -20], target: [0, 2.1, -7] }
};
const groundLevel = -0.005;
const radius = 0.25;
const stepHeight = 0.30;
const pressed = new Set();
let noticeTimeout;

function showNotice(message) {
  notice.textContent = message;
  notice.hidden = false;
  clearTimeout(noticeTimeout);
  noticeTimeout = setTimeout(() => { notice.hidden = true; }, 4400);
}

async function initialize() {
  const [T, { OrbitControls }, { Octree }, { Capsule }] = await Promise.all([
    import('three'),
    import('three/addons/controls/OrbitControls.js'),
    import('three/addons/math/Octree.js'),
    import('three/addons/math/Capsule.js')
  ]);

  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  viewport.append(renderer.domElement);
  const canvas = renderer.domElement;
  canvas.tabIndex = -1;
  canvas.setAttribute('aria-label', 'Tampilan simulasi stadion');
  const scene = new T.Scene();

  const model = await createStadium((loaded, total) => {
    progress.max = total;
    progress.value = loaded;
    if (loaded === total) panelText.textContent = 'Menyiapkan kontrol dan tabrakan…';
  });
  scene.add(model);
  model.updateWorldMatrix(true, true);

  const lighting = createLightingSystem({ THREE: T, renderer, scene, model });
  const environment = createEnvironment({ THREE: T, scene, model });
  const interactions = createInteractionSystem({ THREE: T, model, environment, showNotice });

  const collider = new T.Group();
  const mapFeatures = Object.create(null);
  const wanted = new Map([
    ['Fondasi gedung', 'tribune'],
    ['Jalur lari oval tanah merah', 'track'],
    ['Marka lapangan 102 x 70 m', 'field'],
    ['Tanah dasar area Stadion ITS', 'ground'],
    ['Bench pemain biru | utara', 'northBench'],
    ['Bench pemain biru | selatan', 'southBench']
  ].map(([key, value]) => [key.replace(/[^a-z0-9]+/gi, '').toLowerCase(), value]));
  function inheritedOption(obj, key) {
    for (let node = obj; node && node !== model.parent; node = node.parent) {
      if (key in node.userData) return node.userData[key];
    }
    return false;
  }
  model.traverse(obj => {
    const key = obj.name.replace(/[^a-z0-9]+/gi, '').toLowerCase();
    if (wanted.has(key)) mapFeatures[wanted.get(key)] = new T.Box3().setFromObject(obj);
    if (!obj.isMesh) return;
    obj.receiveShadow = true;
    obj.castShadow = inheritedOption(obj, 'walkShadow');
    if (inheritedOption(obj, 'walkCollider') && !key.startsWith('kanstin')) {
      const proxy = new T.Mesh(obj.geometry, obj.material);
      proxy.matrixAutoUpdate = false;
      proxy.matrix.copy(obj.matrixWorld);
      collider.add(proxy);
    }
  });
  if (!collider.children.length) throw new Error('Geometri tabrakan belum tersedia pada model ini.');
  const world = new Octree().fromGraphNode(collider);
  const site = new T.Box3().setFromObject(model);
  const area = mapFeatures.ground || site;
  const siteCenter = site.getCenter(new T.Vector3());
  const sphere = site.getBoundingSphere(new T.Sphere());
  const walkCamera = new T.PerspectiveCamera(64, 1, 0.05, 1200);
  const mapCamera = new T.PerspectiveCamera(43, 1, 0.15, 1600);
  const orthoCamera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 1600);
  const orbit = new OrbitControls(mapCamera, canvas);
  orbit.enableDamping = true;
  orbit.maxPolarAngle = Math.PI * 0.48;
  orbit.minDistance = 14;
  orbit.maxDistance = 650;
  orbit.enabled = false;
  orbit.target.copy(siteCenter).setY(0);

  const orthoOrbit = new OrbitControls(orthoCamera, canvas);
  orthoOrbit.enableDamping = true;
  orthoOrbit.maxPolarAngle = Math.PI * 0.47;
  orthoOrbit.minZoom = 0.45;
  orthoOrbit.maxZoom = 6;
  orthoOrbit.enabled = false;
  orthoOrbit.target.copy(siteCenter).setY(0);

  let mode = 'ready';
  let begun = false;
  let grounded = true;
  let verticalSpeed = 0;
  let fitMap = true;
  let fitOrtho = true;
  let wasLocked = false;
  let lookPointer = null;
  let lastTime = 0;

  const euler = new T.Euler(0, 0, 0, 'YXZ');
  const forward = new T.Vector3();
  const right = new T.Vector3();
  const movement = new T.Vector3();
  const lift = new T.Vector3();
  const position = new T.Vector3();
  const capsule = new Capsule(new T.Vector3(), new T.Vector3(), radius);
  const original = new Capsule();
  const trial = new Capsule();

  function resetSpawn(key) {
    const { feet, target } = spawnPoints[key];
    capsule.start.set(feet[0], feet[1] + radius, feet[2]);
    capsule.end.set(feet[0], feet[1] + 1.44, feet[2]);
    verticalSpeed = 0;
    grounded = true;
    cameraAtPlayer();
    walkCamera.lookAt(...target);
  }

  function cameraAtPlayer() {
    walkCamera.position.copy(capsule.start);
    walkCamera.position.y += 1.64 - radius;
  }

  function resize() {
    const width = Math.max(1, viewport.clientWidth);
    const height = Math.max(1, viewport.clientHeight);
    const aspect = width / height;
    renderer.setSize(width, height, false);
    for (const camera of [walkCamera, mapCamera]) {
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
    }
    const halfH = sphere.radius * 0.85;
    const halfW = halfH * aspect;
    Object.assign(orthoCamera, { left: -halfW, right: halfW, top: halfH, bottom: -halfH });
    orthoCamera.updateProjectionMatrix();

    if (fitMap) {
      const vertical = T.MathUtils.degToRad(mapCamera.fov / 2);
      const horizontal = Math.atan(Math.tan(vertical) * mapCamera.aspect);
      const distance = 1.04 * sphere.radius / Math.sin(Math.min(vertical, horizontal));
      mapCamera.position.copy(orbit.target).addScaledVector(new T.Vector3(-.70, 1.0, .75).normalize(), distance);
      orbit.update();
    }
    if (fitOrtho) {
      orthoCamera.position.copy(orthoOrbit.target).addScaledVector(new T.Vector3(-.70, 1.0, .75).normalize(), 240);
      orthoOrbit.update();
    }
  }

  const tour = createTourSystem({
    THREE: T,
    camera: mapCamera,
    controls: orbit,
    onStopChange(stop, idx, total) {
      tourTitle.textContent = stop.title;
      tourBadge.textContent = `${idx + 1} / ${total}`;
      tourDesc.textContent = stop.desc;
      for (const [i, dot] of [...tourDots.children].entries()) {
        dot.setAttribute('aria-current', String(i === idx));
      }
    }
  });

  tour.stops.forEach((stop, idx) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.setAttribute('aria-label', stop.title);
    dot.addEventListener('click', () => {
      fitMap = false;
      tour.goTo(idx);
    });
    tourDots.append(dot);
  });

  function setMode(next) {
    if (mode === 'tour' && next !== 'tour') tour.stop();
    mode = next;
    document.body.dataset.mode = mode;
    pressed.clear();
    const isOrbit = mode === 'map' || mode === 'tour';
    const isOrtho = mode === 'ortho';
    orbit.enabled = isOrbit;
    orthoOrbit.enabled = isOrtho;
    scene.fog = (isOrbit || isOrtho) ? null : lighting.getFog();
    panel.hidden = mode !== 'ready';
    tourCard.hidden = mode !== 'tour';
    if (mode !== 'walk') interactHint.hidden = true;
    mapHud.dataset.obscured = String(!panel.hidden);
    walkMode.setAttribute('aria-pressed', String(mode === 'walk' || mode === 'ready'));
    mapMode.setAttribute('aria-pressed', String(mode === 'map'));
    orthoMode.setAttribute('aria-pressed', String(mode === 'ortho'));
    tourMode.setAttribute('aria-pressed', String(mode === 'tour'));
    aim.hidden = mode !== 'walk';
    legend.hidden = mode === 'ready';
    legend.dataset.kind = mode;
    touch.hidden = mode !== 'walk' || !coarse;
    if (isOrtho) {
      legend.innerHTML = '<span>Seret · Putar</span><span>Gulir · Zum</span><span><kbd>L</kbd> Cahaya</span><span><kbd>O</kbd> Kembali</span>';
    } else if (mode === 'tour') {
      legend.innerHTML = '<span><kbd>←</kbd><kbd>→</kbd> Pindah titik</span><span>Seret · Lihat</span><span><kbd>L</kbd> Cahaya</span><span><kbd>T</kbd> Tutup</span>';
    } else if (mode === 'map') {
      legend.innerHTML = '<span>Seret · Putar</span><span>Gulir · Zum</span><span><kbd>L</kbd> Cahaya</span><span><kbd>M</kbd> Kembali</span>';
    } else {
      legend.innerHTML = '<span><kbd>WASD</kbd> Jalan</span><span>Mouse · Lihat</span><span><kbd>Shift</kbd> Lari</span><span><kbd>F</kbd> Interaksi</span><span><kbd>L</kbd> Cahaya</span><span><kbd>Esc</kbd> Jeda</span>';
    }
    if (mode === 'ready') {
      panelTitle.textContent = begun ? 'Jelajah dijeda' : 'Jelajahi stadion';
      panelText.textContent = coarse
        ? 'Seret layar untuk melihat sekeliling. Tombol panah untuk berjalan.'
        : 'Lihat sekeliling dengan mouse. Jalan dengan WASD, lari dengan Shift.';
      $('start').textContent = begun ? 'Lanjutkan' : 'Mulai berjalan';
    }
  }

  function unlock() {
    if (document.pointerLockElement === canvas) document.exitPointerLock();
  }

  function openMap() {
    const next = mode === 'map' ? 'ready' : 'map';
    setMode(next);
    unlock();
  }

  function openOrtho() {
    const next = mode === 'ortho' ? 'ready' : 'ortho';
    setMode(next);
    unlock();
  }

  function openTour() {
    if (mode === 'tour') {
      setMode('ready');
      return;
    }
    fitMap = false;
    setMode('tour');
    unlock();
    tour.start(tour.index);
  }

  function startWalk() {
    setMode('walk');
    begun = true;
    canvas.focus({ preventScroll: true });
    if (!coarse && canvas.requestPointerLock) {
      try {
        const lock = canvas.requestPointerLock();
        lock?.catch(() => showNotice('Seret layar untuk melihat sekeliling.'));
      } catch {
        showNotice('Seret layar untuk melihat sekeliling.');
      }
    }
  }

  function look(deltaX, deltaY, sensitivity) {
    euler.setFromQuaternion(walkCamera.quaternion);
    euler.y -= deltaX * sensitivity;
    euler.x = T.MathUtils.clamp(euler.x - deltaY * sensitivity, -1.48, 1.48);
    walkCamera.quaternion.setFromEuler(euler);
  }

  function tryStep(delta, hit) {
    if (!grounded || hit.normal.y > .60 || hit.normal.y < -.55) return false;
    trial.copy(original);
    lift.set(0, stepHeight, 0);
    trial.translate(lift);
    if (world.capsuleIntersect(trial)) return false;
    // Reach onto the tread before sweeping down, so the rounded foot
    // can find support instead of catching on a riser's upper corner.
    trial.translate(lift.copy(delta).setLength(delta.length() + .13));
    if (world.capsuleIntersect(trial)) return false;
    lift.set(0, -.04, 0);
    for (let i = 0; i < 10; i++) {
      trial.translate(lift);
      const step = world.capsuleIntersect(trial);
      if (!step) continue;
      if (step.normal.y < .40) return false;
      trial.translate(lift.copy(step.normal).multiplyScalar(step.depth + .001));
      if (trial.start.y - original.start.y < .055) return false;
      capsule.copy(trial);
      return true;
    }
    return false;
  }

  function movePlayer(dt) {
    const advance = Number(pressed.has('KeyW') || pressed.has('ArrowUp'))
      - Number(pressed.has('KeyS') || pressed.has('ArrowDown'));
    const lateral = Number(pressed.has('KeyD')) - Number(pressed.has('KeyA'));
    const turn = Number(pressed.has('ArrowRight') || pressed.has('KeyE'))
      - Number(pressed.has('ArrowLeft') || pressed.has('KeyQ'));
    if (turn) look(turn * dt, 0, 2.0);
    walkCamera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();
    right.crossVectors(forward, walkCamera.up).normalize();
    movement.copy(forward).multiplyScalar(advance).addScaledVector(right, lateral);
    if (movement.lengthSq()) {
      const speed = pressed.has('ShiftLeft') || pressed.has('ShiftRight') ? 5.5 : 2.35;
      movement.normalize().multiplyScalar(speed * dt);
      original.copy(capsule);
      capsule.translate(movement);
      const wall = world.capsuleIntersect(capsule);
      if (wall && !tryStep(movement, wall)) {
        for (let i = 0; i < 3; i++) {
          const hit = world.capsuleIntersect(capsule);
          if (!hit) break;
          capsule.translate(lift.copy(hit.normal).multiplyScalar(hit.depth + .0002));
        }
      }
    }

    verticalSpeed = Math.max(-14, verticalSpeed - 18 * dt);
    capsule.translate(lift.set(0, verticalSpeed * dt, 0));
    grounded = false;
    for (let i = 0; i < 3; i++) {
      const hit = world.capsuleIntersect(capsule);
      if (!hit) break;
      capsule.translate(lift.copy(hit.normal).multiplyScalar(hit.depth + .0002));
      if (hit.normal.y > .42 && verticalSpeed <= 0) {
        verticalSpeed = 0;
        grounded = true;
      } else if (hit.normal.y < -.42 && verticalSpeed > 0) {
        verticalSpeed = 0;
      }
    }

    const correction = position.set(
      T.MathUtils.clamp(capsule.start.x, area.min.x + .4, area.max.x - .4) - capsule.start.x,
      Math.max(0, groundLevel + radius - capsule.start.y),
      T.MathUtils.clamp(capsule.start.z, area.min.z + .4, area.max.z - .4) - capsule.start.z
    );
    if (correction.y > 0) { verticalSpeed = 0; grounded = true; }
    capsule.translate(correction);
    cameraAtPlayer();
  }

  const mini = $('mini');
  const ink = mini.getContext('2d');
  const miniW = mini.width;
  const miniH = mini.height;
  const scale = Math.min((miniW - 28) / (area.max.z - area.min.z), (miniH - 24) / (area.max.x - area.min.x));
  const mapOriginX = (area.min.z + area.max.z) * .5;
  const mapOriginY = (area.min.x + area.max.x) * .5;
  function pixel(x, z) {
    return [miniW * .5 + (z - mapOriginX) * scale, miniH * .5 - (x - mapOriginY) * scale];
  }
  function block(name, fill, stroke, round = 0) {
    const box = mapFeatures[name];
    if (!box) return;
    const [x, y] = pixel(box.max.x, box.min.z);
    const [endX, endY] = pixel(box.min.x, box.max.z);
    ink.beginPath();
    ink.roundRect(x, y, endX - x, endY - y, round);
    if (fill) { ink.fillStyle = fill; ink.fill(); }
    if (stroke) { ink.strokeStyle = stroke; ink.lineWidth = 2; ink.stroke(); }
  }
  function drawMap() {
    ink.clearRect(0, 0, miniW, miniH);
    block('track', '#ad795d', null, 46);
    const track = mapFeatures.track;
    if (track) {
      const [x, y] = pixel(track.max.x, track.min.z);
      const [ex, ey] = pixel(track.min.x, track.max.z);
      ink.fillStyle = '#576f51';
      ink.beginPath();
      ink.roundRect(x + 7, y + 7, ex - x - 14, ey - y - 14, 39);
      ink.fill();
    }
    block('field', null, '#aec49d');
    block('tribune', '#70afa8', null, 3);
    block('northBench', '#64b6fb', null, 2);
    block('southBench', '#64b6fb', null, 2);
    const [x, y] = pixel(capsule.start.x, capsule.start.z);
    walkCamera.getWorldDirection(forward);
    ink.save();
    ink.translate(x,y);
    ink.rotate(Math.atan2(-forward.x, forward.z) + Math.PI / 2);
    ink.beginPath();
    ink.moveTo(0,-11);
    ink.lineTo(7,7);
    ink.lineTo(0,4);
    ink.lineTo(-7,7);
    ink.closePath();
    ink.strokeStyle = '#123249';
    ink.lineWidth = 3;
    ink.stroke();
    ink.fillStyle = '#d8f5ff';
    ink.fill();
    ink.restore();
  }

  function formatClock(hours) {
    const h = Math.floor(hours) % 24;
    const m = Math.round((hours - Math.floor(hours)) * 60) % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  function syncTimeUI(hours) {
    timeLabel.textContent = formatClock(hours);
    timeSlider.value = String(hours);
    for (const btn of presetButtons) {
      btn.setAttribute('aria-pressed', String(Math.abs(Number(btn.dataset.time) - hours) < 0.15));
    }
  }

  function toggleLightPanel(force) {
    const open = force !== undefined ? force : lightPanel.hidden;
    lightPanel.hidden = !open;
    lightToggle.setAttribute('aria-expanded', String(open));
    if (open && mode === 'walk') unlock();
  }

  lightToggle.addEventListener('click', () => toggleLightPanel());
  lightPanel.addEventListener('pointerdown', event => event.stopPropagation());
  for (const btn of presetButtons) {
    btn.addEventListener('click', () => {
      const h = Number(btn.dataset.time);
      lighting.setTime(h);
      syncTimeUI(h);
    });
  }
  timeSlider.addEventListener('input', event => {
    const h = Number(event.target.value);
    lighting.setTime(h);
    syncTimeUI(h);
  });
  autoCycle.addEventListener('change', event => {
    lighting.setAutoCycle(event.target.checked);
  });
  sunSlider.addEventListener('input', event => {
    const v = Number(event.target.value);
    lighting.setSunMultiplier(v);
    sunVal.textContent = `${v.toFixed(2).replace(/\.00$/, '.0')}×`;
  });
  floodMode.addEventListener('change', event => {
    lighting.setFloodlights(event.target.value);
  });
  shadowToggle.addEventListener('change', event => {
    lighting.setShadows(event.target.checked);
  });

  $('start').addEventListener('click', startWalk);
  walkMode.addEventListener('click', startWalk);
  mapMode.addEventListener('click', openMap);
  orthoMode.addEventListener('click', openOrtho);
  tourMode.addEventListener('click', openTour);
  tourCard.addEventListener('pointerdown', event => event.stopPropagation());
  tourPrev.addEventListener('click', () => { fitMap = false; tour.prev(); });
  tourNext.addEventListener('click', () => { fitMap = false; tour.next(); });
  tourClose.addEventListener('click', () => setMode('ready'));
  tourAuto.addEventListener('change', event => tour.setAutoPlay(event.target.checked));
  $('spawn').addEventListener('change', event => resetSpawn(event.target.value));
  orbit.addEventListener('start', () => { fitMap = false; });
  orthoOrbit.addEventListener('start', () => { fitOrtho = false; });
  document.addEventListener('pointerlockchange', () => {
    const locked = document.pointerLockElement === canvas;
    if (wasLocked && !locked && mode === 'walk') setMode('ready');
    wasLocked = locked;
  });
  document.addEventListener('mousemove', event => {
    if (mode === 'walk' && document.pointerLockElement === canvas) look(event.movementX, event.movementY, .0021);
  });
  canvas.addEventListener('pointerdown', event => {
    if (mode !== 'walk' || document.pointerLockElement === canvas || event.button > 0) return;
    lookPointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (mode !== 'walk' || lookPointer?.id !== event.pointerId) return;
    look(event.clientX - lookPointer.x, event.clientY - lookPointer.y, .0045);
    lookPointer.x = event.clientX;
    lookPointer.y = event.clientY;
  });
  for (const eventName of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(eventName, () => { lookPointer = null; });
  }
  for (const button of touch.querySelectorAll('button')) {
    button.addEventListener('pointerdown', event => {
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      pressed.add(button.dataset.key);
    });
    for (const type of ['pointerup','pointercancel','lostpointercapture']) {
      button.addEventListener(type, () => pressed.delete(button.dataset.key));
    }
  }
  const keys = new Set(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight']);
  window.addEventListener('keydown', event => {
    // Panah kiri/kanan tetap berfungsi di tur walau fokus ada di tombol/checkbox (bukan select/slider)
    const tourArrow = mode === 'tour' && (event.code === 'ArrowRight' || event.code === 'ArrowLeft')
      && !event.target.matches?.('select,input:not([type=checkbox])');
    if (event.target.matches?.('select,input,button') && !tourArrow) return;
    if (event.code === 'KeyM' && !event.repeat) openMap();
    if (event.code === 'KeyO' && !event.repeat) openOrtho();
    if (event.code === 'KeyT' && !event.repeat) openTour();
    if (event.code === 'KeyL' && !event.repeat) toggleLightPanel();
    if (event.code === 'KeyR' && !event.repeat) resetSpawn($('spawn').value);
    if (event.code === 'KeyF' && !event.repeat && mode === 'walk') {
      walkCamera.getWorldDirection(forward);
      interactions.triggerNearest(capsule.start, forward);
    }
    if (mode === 'tour' && !event.repeat) {
      if (event.code === 'ArrowRight') { event.preventDefault(); fitMap = false; tour.next(); }
      if (event.code === 'ArrowLeft') { event.preventDefault(); fitMap = false; tour.prev(); }
    }
    if (event.code === 'Escape' && mode === 'walk' && document.pointerLockElement !== canvas) setMode('ready');
    if (mode === 'walk' && keys.has(event.code)) {
      pressed.add(event.code);
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', event => pressed.delete(event.code));
  window.addEventListener('blur', () => pressed.clear());
  window.addEventListener('resize', resize);
  resetSpawn('front');
  resize();
  mapHud.hidden = false;
  progress.hidden = true;
  startOptions.hidden = false;
  walkMode.disabled = false;
  mapMode.disabled = false;
  orthoMode.disabled = false;
  tourMode.disabled = false;
  lightToggle.disabled = false;
  syncTimeUI(lighting.state.time);
  setMode('ready');

  let miniTime = 0;
  renderer.setAnimationLoop(time => {
    const delta = Math.min(Math.max(0, (time - (lastTime || time)) / 1000), .05);
    lastTime = time;
    if (delta > 0) {
      const nextTime = lighting.update(delta);
      if (lighting.state.autoCycle) syncTimeUI(nextTime);
      environment.update(delta, lighting.state.time);
      interactions.update(delta, capsule.start, mode === 'walk');
    }
    if (mode === 'walk' && delta > 0) {
      const substeps = Math.ceil(delta / (1 / 120));
      for (let i = 0; i < substeps; i++) movePlayer(delta / substeps);
      const prompt = interactions.getNearestPrompt(capsule.start);
      interactHint.textContent = prompt;
      interactHint.hidden = !prompt;
    }
    if (mode === 'tour' && delta > 0) tour.update(delta);
    if (mode === 'map' || mode === 'tour') orbit.update();
    if (mode === 'ortho') orthoOrbit.update();
    if (time - miniTime > 55) { drawMap(); miniTime = time; }
    const activeCamera = mode === 'ortho' ? orthoCamera : (mode === 'map' || mode === 'tour') ? mapCamera : walkCamera;
    renderer.render(scene, activeCamera);
  });
}

initialize().catch(error => {
  console.error(error);
  progress.hidden = true;
  panelTitle.textContent = 'Stadion belum bisa dibuka';
  panelText.textContent = error.message.startsWith('Failed to fetch dynamically imported module')
    ? 'Koneksi ke pustaka Three.js gagal. Periksa koneksi internet, lalu muat ulang.'
    : error.message;
});
