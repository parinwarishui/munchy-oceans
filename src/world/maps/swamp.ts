// =============================================================================
// Scenery for the mangrove swamp map (decoration only: nothing here changes gameplay).
// Shallow murky water with mangrove trees in the back: leafy crowns above the
// waterline and tangles of arching roots reaching down into the mud.
// =============================================================================

import * as THREE from 'three';
import type { Ocean } from '../Ocean';
import { addRocks } from '../props';
import { G } from '../shared';

const BARK = ['#5a4632', '#4a3a2a', '#6b5338'];
const LEAVES = ['#3f6b2a', '#4f7a30', '#2f5a24', '#5e7f34'];

/** One mangrove tree standing in the water at (x, z). */
function addMangrove(ocean: Ocean, x: number, z: number, s: number) {
  const bark = ocean.mat(ocean.pick(BARK));
  const leaf = ocean.mat(ocean.pick(LEAVES));
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  ocean.group.add(g);
  // trunk: from just under the surface up into the air
  const base = ocean.top - 0.4;
  const crown = ocean.top + ocean.r(2.2, 3.6) * s;
  ocean.mesh(G.cyl6, bark, [0, (base + crown) / 2, 0], [0.2 * s, crown - base, 0.2 * s], [0, 0, ocean.r(-0.08, 0.08)], g);
  // leafy crown above the water
  for (let k = 0; k < 6; k++) {
    ocean.mesh(G.ico0, leaf, [ocean.r(-1.7, 1.7) * s, crown + ocean.r(-0.3, 1.1) * s, ocean.r(-1, 1) * s], ocean.r(0.9, 1.6) * s, [ocean.r(0, 3), ocean.r(0, 3), 0], g);
  }
  // prop roots: arches from the trunk down into the mud
  const n = 5 + Math.floor(ocean.r(0, 4));
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + ocean.r(-0.3, 0.3);
    const reach = ocean.r(1.4, 3.2) * s;
    const dx = Math.cos(a) * reach;
    const dz = Math.sin(a) * reach * 0.6;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, ocean.top + ocean.r(0.2, 1.2) * s, 0),
      new THREE.Vector3(dx * 0.8, ocean.top - ocean.r(0, 1), dz * 0.8),
      new THREE.Vector3(dx, ocean.bottom - 0.3, dz),
    );
    ocean.mesh(ocean.geo(new THREE.TubeGeometry(curve, 10, 0.07 * s, 4)), bark, [0, 0, 0], 1, [0, 0, 0], g);
  }
}

/** A sunken log lying in the mud. */
function addLog(ocean: Ocean, x: number, z: number) {
  const len = ocean.r(3, 6);
  ocean.mesh(G.cyl8, ocean.mat(ocean.pick(BARK)), [x, ocean.bottom + 0.15, z], [0.35, len, 0.35], [ocean.r(-0.2, 0.2), ocean.r(0, 3), Math.PI / 2]);
}

export function buildSwamp(ocean: Ocean) {
  // the mangrove forest behind the play area
  for (let x = -ocean.spread; x < ocean.spread; x += ocean.r(4, 7.5)) {
    addMangrove(ocean, x + ocean.r(-1, 1), ocean.r(-16, -6), ocean.r(0.8, 1.3));
  }
  // a second, fainter row further back for depth
  for (let x = -ocean.spread; x < ocean.spread; x += ocean.r(6, 10)) {
    addMangrove(ocean, x, ocean.r(-30, -20), ocean.r(1.1, 1.6));
  }
  // now and then a tangle of roots in front of the play plane: hides fish a little
  for (let x = -ocean.spread; x < ocean.spread; x += ocean.r(22, 34)) addMangrove(ocean, x, ocean.r(3, 4.5), ocean.r(0.7, 0.9));

  // the muddy bottom: logs, stones, reeds
  const reed = ocean.mat('#6f7a3a', { side: THREE.DoubleSide });
  for (const { x, z } of ocean.xs(Math.round(ocean.spread * 0.9), -10, -1.6)) {
    const t = ocean.rnd();
    if (t < 0.25) addLog(ocean, x, z);
    else if (t < 0.45) addRocks(ocean, x, z, ocean.r(0.5, 1.2));
    else {
      // a clump of reeds swaying from the mud
      for (let k = 0; k < 4; k++) {
        const h = ocean.r(1.5, 3.5);
        const r = ocean.mesh(G.cone4, reed, [x + ocean.r(-0.5, 0.5), ocean.bottom + h / 2 - 0.2, z + ocean.r(-0.4, 0.4)], [0.06, h, 0.06]);
        ocean.addSway(r, 0.05, 0.6, 'z');
      }
    }
  }

  // lily pads and duckweed floating on the surface
  const pad = ocean.mat('#4f7f2a', { side: THREE.DoubleSide });
  const flower = ocean.mat('#f2d7e6');
  for (let x = -ocean.spread; x < ocean.spread; x += ocean.r(1.5, 4)) {
    const z = ocean.r(-12, 2);
    const size = ocean.r(0.4, 0.8);
    ocean.mesh(G.cyl8, pad, [x, ocean.top - 0.04, z], [size, 0.03, size], [0, ocean.r(0, 6), 0]);
    if (ocean.rnd() < 0.15) ocean.mesh(G.ico0, flower, [x, ocean.top + 0.08, z], 0.12);
  }
}
