// =============================================================================
// Scenery for the wasteland map (decoration only: nothing here changes gameplay).
// =============================================================================

import * as THREE from 'three';
import type { Ocean } from '../Ocean';
import { addBranchCoral, addKelp, addRocks, trefoilMat } from '../props';
import { G } from '../shared';

export function buildWasteland(ocean: Ocean) {
  const rust = ['#8a5a2a', '#6e4a2a', '#9a7a2a', '#a89a3a'];
  const sign = trefoilMat();
  for (const { x, z } of ocean.xs(Math.round(ocean.spread * 1.2), -10, -1.6)) {
    const t = ocean.rnd();
    const y = ocean.bottom - 0.1;
    if (t < 0.22) {
      // rusty drums, some leaking
      const g = new THREE.Group();
      ocean.mesh(G.cyl10, ocean.mat(ocean.pick(rust), { metalness: 0.3 }), [0, 0, 0], [0.55, 1.3, 0.55], [0, 0, 0], g);
      g.position.set(x, y + (ocean.rnd() < 0.5 ? 0.55 : 0.2), z);
      if (g.position.y < y + 0.5) g.rotation.set(0, ocean.r(0, 3), Math.PI / 2);
      ocean.group.add(g);
      if (ocean.rnd() < 0.6) ocean.mesh(G.cyl10, ocean.glowMat('#8dff3a', 1.1), [x + ocean.r(-0.6, 0.6), ocean.bottom - 0.25, z + 0.4], [ocean.r(0.6, 1.4), 0.04, ocean.r(0.4, 0.8)]);
    } else if (t < 0.34) ocean.mesh(G.torus, ocean.mat('#1d1f22'), [x, y + 0.3, z], 0.6, [ocean.r(-1.2, -0.4), ocean.r(0, 3), 0]);
    else if (t < 0.46) {
      // broken pipe segments
      const len = ocean.r(3, 6);
      ocean.mesh(ocean.geo(new THREE.CylinderGeometry(0.7, 0.7, len, 10, 1, true)), ocean.mat('#6f6a5a', { side: THREE.DoubleSide, metalness: 0.4 }), [x, y + 0.5, z], 1, [0, ocean.r(-0.5, 0.5), Math.PI / 2]);
    } else if (t < 0.52) {
      // a sunken car
      const g = new THREE.Group();
      const body = ocean.mat(ocean.pick(['#7a3a2a', '#3a5a6a', '#6a6a3a']), { metalness: 0.3 });
      ocean.mesh(G.box, body, [0, 0.45, 0], [3.4, 0.7, 1.6], [0, 0, 0], g);
      ocean.mesh(G.box, body, [-0.2, 1.0, 0], [1.8, 0.6, 1.4], [0, 0, 0], g);
      ocean.mesh(G.box, ocean.mat('#1d2a2a'), [-0.2, 1.0, 0.71], [1.6, 0.45, 0.02], [0, 0, 0], g);
      for (const [wx, wz] of [
        [-1.1, 0.8],
        [1.1, 0.8],
        [-1.1, -0.8],
        [1.1, -0.8],
      ])
        ocean.mesh(G.cyl8, ocean.mat('#1a1a1a'), [wx, 0.25, wz], [0.35, 0.25, 0.35], [Math.PI / 2, 0, 0], g);
      g.position.set(x, y - 0.1, z);
      g.rotation.set(0, ocean.r(-0.5, 0.5), ocean.r(-0.15, 0.15));
      ocean.group.add(g);
    } else if (t < 0.62) {
      // warning sign
      ocean.mesh(G.cyl6, ocean.mat('#4a4a44'), [x, y + 1.3, z], [0.06, 2.6, 0.06]);
      ocean.mesh(G.plane, sign, [x, y + 2.7, z + 0.07], [1.1, 1.1, 1], [0, 0, ocean.r(-0.2, 0.2)]);
    } else if (t < 0.78) addBranchCoral(ocean, x, z, ocean.pick(['#9a9a88', '#8a8a7a', '#b0a890']), ocean.r(0.8, 1.6)); // dead coral
    else if (t < 0.9) addKelp(ocean, x, z, ocean.r(2, 6), ocean.pick(['#8a9a2a', '#a0a03a']), 0.8); // sickly kelp
    else addRocks(ocean, x, z, ocean.r(0.6, 1.6));
  }
  // glowing ooze specks floating in the water
  for (let i = 0; i < 40; i++)
    ocean.mesh(G.sphere, ocean.glowMat('#a6ff4a', 1), [ocean.r(-ocean.spread, ocean.spread), ocean.r(ocean.bottom + 1, ocean.top - 1), ocean.r(-18, -3)], ocean.r(0.05, 0.12));
}
