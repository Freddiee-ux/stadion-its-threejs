// Satu daftar untuk galeri, viewer, dan penempatan aset di stadion keseluruhan.
import { createBlenderGrandstand } from './assets/blenderGrandstand.js?v=overall-20261202';
import { createField } from './assets/field.js?v=overall-20261202';
import { createTrack } from './assets/track.js?v=overall-20261202';
import { createGoal } from './assets/goal.js?v=overall-20261202';
import { createDugout } from './assets/dugout.js?v=overall-20261202';
import { createBall } from './assets/ball.js?v=overall-20261202';
import { createForest } from './assets/tree.js?v=overall-20261202';
import { createGround } from './assets/ground.js?v=overall-20261202';

export const ASSETS = [
  { id: 'tribun-blender', file: 'blenderGrandstand.js', label: 'Tribun Stadion ITS - Blender', group: 'Tribun', create: createBlenderGrandstand, placements: [[0, 0, -49, 0]] },
  { id: 'lapangan', file: 'field.js', label: 'Lapangan sepak bola 105 x 68 m', group: 'Lapangan', create: createField, placements: [[0, 0, 0, 0]] },
  { id: 'lintasan', file: 'track.js', label: 'Lintasan tanah merah dan kerb', group: 'Lapangan', create: createTrack, placements: [[0, 0, 0, 0]] },
  { id: 'gawang', file: 'goal.js', label: 'Gawang dan jaring', group: 'Lapangan', create: createGoal, placements: [[-52.5, 0.04, 0, Math.PI], [52.5, 0.04, 0, 0]] },
  { id: 'dugout', file: 'dugout.js', label: 'Dugout bangku cadangan', group: 'Lapangan', create: createDugout, placements: [[-12, -0.115, -46.5, 0], [12, -0.115, -46.5, 0]] },
  { id: 'bola', file: 'ball.js', label: 'Bola sepak', group: 'Lapangan', create: () => createBall({ radius: 0.22 }), placements: [[0, 0.26, 0, 0]] },
  { id: 'hutan', file: 'tree.js', label: 'Pepohonan sekitar stadion', group: 'Lingkungan', create: () => createForest({ count: 80, area: [-120, 120, -90, 120], exclude: [
    (x, z) => Math.abs(x) < 80 && z > -78 && z < 60,
  ] }), placements: [[0, 0, 0, 0]] },
  { id: 'tanah', file: 'ground.js', label: 'Tanah dan rumput sekitar', group: 'Lingkungan', create: () => createGround({ size: 280, repeat: 24 }), placements: [[0, -0.12, 0, 0]] },
];
