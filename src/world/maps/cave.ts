// =============================================================================
// Scenery for the cave map (decoration only: nothing here changes gameplay).
// =============================================================================

import * as THREE from 'three';
import type { Ocean } from '../Ocean';
import { addRocks } from '../props';
import { G } from '../shared';

export function buildCave(ocean: Ocean) {
  const rockM = ocean.mat(new THREE.Color(ocean.th.rock).multiplyScalar(0.85).getStyle());
  // stalactites + stalagmites
  for (const { x, z } of ocean.xs(Math.round(ocean.spread * 1.1), -16, -1)) {
    const h = ocean.r(1, 4.5);
    ocean.mesh(G.cone5, rockM, [x, ocean.top + 0.6 - h / 2, z], [ocean.r(0.3, 0.9), h, ocean.r(0.3, 0.9)], [Math.PI, ocean.r(0, 3), 0]);
  }
  for (const { x, z } of ocean.xs(Math.round(ocean.spread * 0.25), 1.5, 3)) {
    const h = ocean.r(0.6, 1.3);
    ocean.mesh(G.cone5, rockM, [x, ocean.top + 0.6 - h / 2 + 0.3, z], [0.4, h, 0.4], [Math.PI, 0, 0]);
  }
  for (const { x, z } of ocean.xs(Math.round(ocean.spread * 0.8), -16, -1.5)) {
    const h = ocean.r(0.8, 3.5);
    ocean.mesh(G.cone5, rockM, [x, ocean.bottom - 0.3 + h / 2, z], [ocean.r(0.4, 1), h, ocean.r(0.4, 1)], [0, ocean.r(0, 3), 0]);
  }
  for (const { x, z } of ocean.xs(Math.round(ocean.spread * 0.4), -12, -2)) addRocks(ocean, x, z, ocean.r(0.8, 2.2));
  // glowing crystals and bioluminescent spots
  const crystalCols = ['#4ff0ff', '#c67bff', '#7dffb0'];
  for (const { x, z } of ocean.xs(Math.round(ocean.spread * 0.35), -14, -1.5)) {
    const g = new THREE.Group();
    const m = ocean.glowMat(ocean.pick(crystalCols), 0.9);
    for (let k = 0; k < 3 + Math.floor(ocean.r(0, 4)); k++) ocean.mesh(G.oct, m, [ocean.r(-0.4, 0.4), 0.4, ocean.r(-0.3, 0.3)], [0.18, ocean.r(0.5, 1.1), 0.18], [ocean.r(-0.5, 0.5), 0, ocean.r(-0.5, 0.5)], g);
    const onCeiling = ocean.rnd() < 0.35;
    g.position.set(x, onCeiling ? ocean.top + 0.3 : ocean.bottom - 0.2, z);
    if (onCeiling) g.rotation.x = Math.PI;
    ocean.group.add(g);
  }
  for (let i = 0; i < 90; i++) {
    const m = ocean.glowMat(ocean.pick(['#5ff6ff', '#9dff7a', '#ff8af0']), 1.2);
    const z = ocean.r(-30, -6);
    ocean.mesh(G.sphere, m, [ocean.r(-ocean.spread, ocean.spread), ocean.r(ocean.bottom, ocean.top + 2), z], ocean.r(0.06, 0.14));
  }
}
