// =============================================================================
// Scenery for the shipwreck map (decoration only: nothing here changes gameplay).
// =============================================================================

import type { Ocean } from '../Ocean';
import { addBarrel, addCannon, addChest, addKelp, addRocks, addShip } from '../props';
import { G, WOOD } from '../shared';

export function buildShipwreck(ocean: Ocean) {
  const s = Math.min(1.25, ocean.W / 70);
  addShip(ocean, ocean.W * 0.06, -14, s, 0.13, 0.45);
  addShip(ocean, -ocean.W * 0.55, -48, s * 1.5, -0.2, -0.6);
  // broken stern piece on the other side
  const bow = addShip(ocean, ocean.W * 0.62, -22, s * 0.8, 0.5, 2.6);
  bow.position.y -= 1.5;
  for (const { x, z } of ocean.xs(5, -5, -1.6)) addChest(ocean, x, z);
  for (const { x, z } of ocean.xs(Math.round(ocean.spread * 0.8), -10, -1.5)) {
    const t = ocean.rnd();
    if (t < 0.25) addBarrel(ocean, x, z, ocean.rnd() < 0.6);
    else if (t < 0.38) addCannon(ocean, x, z);
    else if (t < 0.48) {
      for (let k = 0; k < 4; k++) ocean.mesh(G.sphere, ocean.mat('#22252a', { metalness: 0.4 }), [x + (k % 3) * 0.32, ocean.bottom - 0.05 + (k === 3 ? 0.28 : 0), z + (k === 3 ? 0.15 : 0)], 0.17);
    } else if (t < 0.65) ocean.mesh(G.box, ocean.mat(ocean.pick(WOOD)), [x, ocean.bottom - 0.05, z], [ocean.r(2, 4), 0.12, 0.4], [0, ocean.r(0, 3), ocean.r(-0.2, 0.2)]);
    else if (t < 0.8) addKelp(ocean, x, z, ocean.r(1.5, 5), '#4a6b3a', 0.7);
    else addRocks(ocean, x, z, ocean.r(0.5, 1.5));
  }
  // a few timbers drifting in from the top (no open sky here)
  for (let i = 0; i < 8; i++) {
    const o = ocean.mesh(G.box, ocean.mat(ocean.pick(WOOD)), [ocean.r(-ocean.spread, ocean.spread), ocean.top + ocean.r(0.5, 3), ocean.r(-12, -3)], [ocean.r(2, 5), 0.18, 0.4], [0, ocean.r(0, 3), ocean.r(-0.4, 0.4)]);
    ocean.addSway(o, 0.04, 0.4);
  }
}
