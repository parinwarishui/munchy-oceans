// =============================================================================
// Scenery for the purple map (decoration only: nothing here changes gameplay).
// =============================================================================

import * as THREE from 'three';
import type { Ocean } from '../Ocean';
import { addAnemone, addBranchCoral, addMesa, bandColors } from '../props';
import { CANYON, G } from '../shared';

export function buildPurple(ocean: Ocean) {
  const water = ocean.top - ocean.bottom;
  for (const { x, z } of ocean.xs(Math.round(ocean.spread * 0.55), -14, -2.5)) {
    const t = ocean.rnd();
    if (t < 0.35) addMesa(ocean, x, z, ocean.r(0.6, 1.1));
    else if (t < 0.6) addMesa(ocean, x, z, ocean.r(0.6, 1), true);
    else if (t < 0.72) {
      const R = ocean.r(2.5, Math.min(5, water / 3));
      const arch = bandColors(ocean, new THREE.TorusGeometry(R, 0.7, 6, 12, Math.PI), 0.6, 3);
      ocean.mesh(arch, ocean.vcMat(), [x, ocean.bottom - 0.3, z], 1, [0, ocean.r(-0.4, 0.4), 0]);
    } else if (t < 0.86) addBranchCoral(ocean, x, z, ocean.pick(['#ff6fd8', '#59f0d0', '#ffd36b']), ocean.r(0.8, 1.5));
    else addAnemone(ocean, x, z, ocean.pick(['#ff7ad9', '#7af0ff']), ocean.r(0.7, 1.1));
  }
  // glowing anemones near the play plane
  for (const { x, z } of ocean.xs(Math.round(ocean.spread * 0.2), -4, -1.5)) {
    addAnemone(ocean, x, z, '#ff8ae6', 0.8);
  }
  for (let i = 0; i < 20; i++) {
    const m = ocean.glowMat(ocean.pick(['#ffb0f0', '#9ff4ff']), 0.8);
    ocean.mesh(G.sphere, m, [ocean.r(-ocean.spread, ocean.spread), ocean.r(ocean.bottom + 1, ocean.top - 2), ocean.r(-20, -5)], ocean.r(0.05, 0.12));
  }
  // giant mesas on the horizon
  for (let x = -ocean.spread * 1.6; x < ocean.spread * 1.6; x += ocean.r(12, 22)) {
    const z = ocean.r(-80, -32);
    const g = new THREE.Group();
    let y = ocean.bottom - Math.max(0, -z - 8) * 0.42;
    let r = ocean.r(6, 12);
    for (let k = 0; k < 6 + Math.floor(ocean.r(0, 5)); k++) {
      const h = ocean.r(1.5, 4);
      const rTop = r * ocean.r(0.85, 1);
      ocean.mesh(ocean.geo(new THREE.CylinderGeometry(rTop, r, h, 8)), ocean.mat(CANYON[k % CANYON.length]), [0, y + h / 2, 0], 1, [0, ocean.r(0, 3), 0], g);
      y += h;
      r = rTop;
    }
    g.position.set(x, 0, z);
    ocean.group.add(g);
  }
}
