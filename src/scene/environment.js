import { createResources } from './environment/utils.js';
import { addTerrain } from './environment/terrain.js';
import { addTrees } from './environment/trees.js';
import { addScoreboard } from './environment/scoreboard.js';
import { addPaving } from './environment/paving.js';
import { addRearGates } from './environment/rear-gates.js';
import { addPerimeterFence } from './environment/perimeter-fence.js';
import { addTrainingGoals } from './environment/training-goals.js';
import { addBins } from './environment/bins.js';
import { addBall } from './environment/ball.js';
import { addFlags } from './environment/flags.js';

export function createEnvironment({ THREE, scene, model }) {
  const group = new THREE.Group();
  group.name = 'LingkunganStadionITS';
  const resources = createResources(THREE);
  const context = { THREE, group, model, ...resources };

  addTerrain(context);
  addTrees(context);
  addScoreboard(context);
  addPaving(context);
  addRearGates(context);
  addPerimeterFence(context);
  addTrainingGoals(context);
  addBins(context);
  addBall(context);
  const updateFlags = addFlags(context);
  scene.add(group);

  function dispose() {
    scene.remove(group);
    resources.dispose();
  }

  return { group, update: updateFlags, dispose };
}
