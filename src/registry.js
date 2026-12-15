import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { removeFlagpoles } from './assets/removeFlagpoles.js';
import {
  createCornerFlag,
  createCumulusCloudSample,
  createForestSample,
  createMiniGoal,
  createScoreboardPodium,
  createSoccerBall,
  createTrashBins
} from './assets/catalogProps.js';

const loader = new GLTFLoader();
const glbDefinitions = [
  ['tribun-blender', 'Tribun Stadion ITS', 'Tribun', 1],
  ['lapangan', 'Lapangan sepak bola 102 × 70 m', 'Lapangan', 1],
  ['lintasan', 'Lintasan tanah merah dan kanstin', 'Lapangan', 1],
  ['gawang', 'Gawang dan jaring', 'Lapangan', 2],
  ['dugout', 'Bangku cadangan biru', 'Lapangan', 2],
  ['tanah', 'Tanah dasar stadion', 'Lingkungan', 1]
];

const proceduralDefinitions = [
  ['tempat-sampah', 'Tempat sampah tribun', 'Tribun', 2, createTrashBins],
  ['bendera-sudut', 'Bendera sudut segitiga kuning', 'Lapangan', 4, createCornerFlag],
  ['gawang-mini', 'Gawang latihan portabel', 'Lapangan', 2, createMiniGoal],
  ['bola-sepak', 'Bola sepak interaktif', 'Lapangan', 1, createSoccerBall],
  ['pohon-hutan', 'Pepohonan sekitar (Trembesi & Cemara)', 'Lingkungan', 160, createForestSample],
  ['awan-cumulus', 'Awan cumulus 3D (Billboard)', 'Lingkungan', 26, createCumulusCloudSample],
  ['podium-skor', 'Podium papan skor & bendera RI', 'Lingkungan', 1, createScoreboardPodium]
];

const glbAssets = glbDefinitions.map(([id, label, group, instances]) => {
  const file = id + '.glb';
  const url = new URL('../models/' + file, import.meta.url).href;
  return {
    id,
    file,
    url,
    source: `models/${file}`,
    format: 'GLB',
    inStadiumGlb: true,
    label,
    group,
    instances,
    async create() {
      const { scene } = await loader.loadAsync(url);
      if (id === 'tribun-blender') removeFlagpoles(scene);
      return scene;
    }
  };
});

const proceduralAssets = proceduralDefinitions.map(([id, label, group, instances, builder]) => ({
  id,
  file: null,
  url: null,
  source: 'src/assets/catalogProps.js',
  format: 'THREE.JS',
  inStadiumGlb: false,
  label,
  group,
  instances,
  async create() {
    return builder();
  }
}));

export const STADIUM_GLB_ASSETS = glbAssets;
export const ASSETS = [...glbAssets, ...proceduralAssets];
