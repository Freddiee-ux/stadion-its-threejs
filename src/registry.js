import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { removeFlagpoles } from './assets/removeFlagpoles.js';

const loader = new GLTFLoader();
const definitions = [
  ['tribun-blender', 'Tribun Stadion ITS', 'Tribun', 1],
  ['lapangan', 'Lapangan sepak bola 102 × 70 m', 'Lapangan', 1],
  ['lintasan', 'Lintasan tanah merah dan kanstin', 'Lapangan', 1],
  ['gawang', 'Gawang dan jaring', 'Lapangan', 2],
  ['dugout', 'Bangku cadangan biru', 'Lapangan', 2],
  ['tanah', 'Tanah dasar stadion', 'Lingkungan', 1]
];

export const ASSETS = definitions.map(([id, label, group, instances]) => {
  const file = id + '.glb';
  const url = new URL('../models/' + file, import.meta.url).href;
  return {
    id, file, url, label, group, instances,
    async create() {
      const { scene } = await loader.loadAsync(url);
      if (id === 'tribun-blender') removeFlagpoles(scene);
      return scene;
    }
  };
});
