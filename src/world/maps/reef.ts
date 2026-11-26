// =============================================================================
// Scenery for the reef map (decoration only: nothing here changes gameplay).
// =============================================================================

import * as THREE from 'three';
import type { Ocean } from '../Ocean';
import { addAnemone, addBrainCoral, addBranchCoral, addFan, addRocks, addTableCoral, addTubeSponge } from '../props';
import { CORALS, G } from '../shared';

export function buildReef(ocean: Ocean) {
  for (const { x, z } of ocean.xs(Math.round(ocean.spread * 1.7), -9, -1.8)) {
    const c = ocean.pick(CORALS);
    const t = ocean.rnd();
    if (t < 0.22) addBranchCoral(ocean, x, z, c, ocean.r(0.8, 1.8));
    else if (t < 0.38) addBrainCoral(ocean, x, z, c, ocean.r(0.6, 1.4));
    else if (t < 0.5) addTableCoral(ocean, x, z, c, ocean.r(0.7, 1.4));
    else if (t < 0.62) addFan(ocean, x, z, c, ocean.r(0.8, 1.8));
    else if (t < 0.74) addAnemone(ocean, x, z, c, ocean.r(0.6, 1.2));
    else if (t < 0.84) addTubeSponge(ocean, x, z, c, ocean.r(0.8, 1.6));
    else addRocks(ocean, x, z, ocean.r(0.6, 1.6));
  }
  // colourful coral mounds in the distance
  for (const { x, z } of ocean.xs(Math.round(ocean.spread * 0.5), -22, -12)) {
    const c = new THREE.Color(ocean.pick(CORALS)).lerp(new THREE.Color(ocean.th.rock), 0.35);
    ocean.mesh(G.ico1, ocean.mat(c.getStyle()), [x, ocean.bottom - 0.3 - Math.max(0, -z - 8) * 0.42, z], [ocean.r(2, 5), ocean.r(1.5, 3.5), ocean.r(2, 4)]);
  }
  for (const { x, z } of ocean.xs(Math.round(ocean.spread * 0.15), 1.5, 3.2)) {
    addBranchCoral(ocean, x, z, ocean.pick(CORALS), 0.7);
    ocean.group.children[ocean.group.children.length - 1].position.y = ocean.bottom - 1.1;
  }
}
