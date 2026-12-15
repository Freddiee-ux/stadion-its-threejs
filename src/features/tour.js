/**
 * Sistem Tur Terpandu (Guided Tour) & Info Hotspots untuk Stadion ITS.
 * Menginterpolasi posisi kamera dan target OrbitControls secara halus antar titik penting.
 */
export const TOUR_STOPS = [
  {
    id: 'tribun-utama',
    title: 'Tribun Utama',
    desc: 'Tampilan depan tribun utama Stadion ITS, termasuk atap, tempat duduk, pilar, dan akses tangganya.',
    pos: [0, 10, 31],
    target: [0, 5, 0]
  },
  {
    id: 'gawang',
    title: 'Gawang Utama',
    desc: 'Gawang sepak bola dan jaringnya di tepi lapangan. Kamera diarahkan agar bentuk rangka dan posisi gawang terlihat jelas.',
    pos: [-43, 3.6, 69],
    target: [-53.9, 1.25, 62.2]
  },
  {
    id: 'tribun-pemain',
    title: 'Tribun Pemain (Dugout)',
    desc: 'Tempat duduk pemain cadangan beratap biru di sisi lapangan.',
    pos: [-23, 3.2, 23],
    target: [-30, 1.4, 15.5]
  }
];

export function createTourSystem({ THREE, camera, controls, onStopChange = () => {} }) {
  let active = false;
  let index = 0;
  let autoPlay = false;
  let elapsed = 0;
  let autoTimer = 0;
  let transitioning = false;

  const duration = 1.35;
  const holdSeconds = 5.5;
  const startPos = new THREE.Vector3();
  const startTarget = new THREE.Vector3();
  const goalPos = new THREE.Vector3();
  const goalTarget = new THREE.Vector3();

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function goTo(nextIndex) {
    index = ((nextIndex % TOUR_STOPS.length) + TOUR_STOPS.length) % TOUR_STOPS.length;
    const stop = TOUR_STOPS[index];
    startPos.copy(camera.position);
    startTarget.copy(controls.target);
    goalPos.set(...stop.pos);
    goalTarget.set(...stop.target);
    elapsed = 0;
    autoTimer = 0;
    transitioning = true;
    onStopChange(stop, index, TOUR_STOPS.length);
  }

  function start(initialIndex = 0) {
    active = true;
    goTo(initialIndex);
  }

  function stop() {
    active = false;
    transitioning = false;
    autoTimer = 0;
  }

  function next() {
    goTo(index + 1);
  }

  function prev() {
    goTo(index - 1);
  }

  function setAutoPlay(enabled) {
    autoPlay = Boolean(enabled);
    autoTimer = 0;
  }

  function update(dt) {
    if (!active || dt <= 0) return;
    if (transitioning) {
      elapsed += dt;
      const t = Math.min(1, elapsed / duration);
      const k = easeInOutCubic(t);
      camera.position.lerpVectors(startPos, goalPos, k);
      controls.target.lerpVectors(startTarget, goalTarget, k);
      controls.update();
      if (t >= 1) transitioning = false;
    } else if (autoPlay) {
      autoTimer += dt;
      if (autoTimer >= holdSeconds) next();
    }
  }

  return {
    stops: TOUR_STOPS,
    get index() { return index; },
    get active() { return active; },
    get autoPlay() { return autoPlay; },
    start,
    stop,
    goTo,
    next,
    prev,
    setAutoPlay,
    update
  };
}
