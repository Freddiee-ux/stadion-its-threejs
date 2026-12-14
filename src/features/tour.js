/**
 * Sistem Tur Terpandu (Guided Tour) & Info Hotspots untuk Stadion ITS.
 * Menginterpolasi posisi kamera dan target OrbitControls secara halus antar titik penting.
 */
export const TOUR_STOPS = [
  {
    id: 'panorama',
    title: 'Panorama Keseluruhan Stadion',
    desc: 'Tampak keseluruhan kawasan Stadion ITS beserta lintasan lari tanah merah, kanstin pembatas, dan sabuk pepohonan rindang kampus.',
    pos: [-95, 68, 130],
    target: [-1.8, 2, 48]
  },
  {
    id: 'tribun',
    title: 'Fasad & Tribun Utama',
    desc: 'Bangunan utama Stadion ITS dengan 5 modul atap limas berulang, pilar beton cat hijau toska, tangga kembar depan, dan railing biru muda.',
    pos: [0, 7.5, 29],
    target: [0, 4.5, 0]
  },
  {
    id: 'papan-nama',
    title: 'Papan Nama',
    desc: 'Papan nama kuning "STADION ITS" berlogo ITS yang tergantung di bagian atas fasad tribun.',
    pos: [0, 7.8, 14],
    target: [0, 9.14, 4.5]
  },
  {
    id: 'lapangan',
    title: 'Lapangan 102 × 70 m',
    desc: 'Lapangan sepak bola berumput alami lengkap dengan marka garis putih yang rapi.',
    pos: [-18, 14, 88],
    target: [-1.8, 0.5, 62]
  },
  {
    id: 'bola',
    title: 'Bola Sepak',
    desc: 'Bola sepak bermotif pentagon hitam-putih yang diletakkan di dekat titik tengah lapangan.',
    pos: [-1.85, 1.1, 64.6],
    target: [-1.85, 0.12, 62.2]
  },
  {
    id: 'bendera-sudut',
    title: 'Bendera Sudut',
    desc: 'Bendera sudut berkibar dengan shader angin (GLSL) di salah satu pojok lapangan.',
    pos: [-48.5, 3, 31.5],
    target: [-52.8, 1.4, 27.2]
  },
  {
    id: 'gawang-lapangan',
    title: 'Gawang di Lapangan',
    desc: 'Gawang utama berukuran 7,32 × 2,44 m lengkap dengan jaring, di sisi barat lapangan.',
    pos: [-44, 3.2, 70],
    target: [-53.9, 1.2, 62.2]
  },
  {
    id: 'gawang-latihan',
    title: 'Gawang Cadangan',
    desc: 'Gawang kecil portabel berrangka putih dengan jaring, dipakai untuk latihan di tepi lapangan.',
    pos: [10, 3.2, 26],
    target: [14.5, 0.9, 19]
  },
  {
    id: 'dugout',
    title: 'Bangku Cadangan (Dugout)',
    desc: 'Sepasang dugout beratap polikarbonat biru melengkung di tepi lintasan utara dan selatan, menghadap langsung ke lapangan.',
    pos: [-23, 3.2, 23],
    target: [-30, 1.4, 15.5]
  },
  {
    id: 'papan-skor',
    title: 'Podium & Papan Skor',
    desc: 'Podium papan skor bertiang bendera Merah Putih di sisi timur lapangan, berlatar deretan pohon cemara.',
    pos: [-1.8, 5.5, 93],
    target: [-1.8, 3, 105.6]
  },
  {
    id: 'tempat-sampah',
    title: 'Tempat Sampah Tribun',
    desc: 'Tempat sampah berwarna kuning di depan tribun untuk sampah pengunjung.',
    pos: [-12, 2.4, 13],
    target: [-18.6, 0.6, 6.2]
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
