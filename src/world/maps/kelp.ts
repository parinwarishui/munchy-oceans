// =============================================================================
// Scenery for the kelp forest map (decoration only: nothing here changes gameplay).
// =============================================================================

import type { Ocean } from '../Ocean';
import { addKelp, addRocks, addStarfish, addUrchin } from '../props';

export function buildKelpForest(ocean: Ocean) {
  const water = ocean.top - ocean.bottom;
  const greens = ['#3f7d34', '#56893a', '#6e7a2e', '#2f6b3a'];
  for (const { x, z } of ocean.xs(Math.round(ocean.spread * 1.15), -14, -1.6)) {
    const t = ocean.rnd();
    if (t < 0.6) addKelp(ocean, x, z, ocean.r(water * 0.4, water * 1.0), ocean.pick(greens), ocean.r(0.9, 1.5));
    else if (t < 0.8) addRocks(ocean, x, z, ocean.r(0.8, 2));
    else if (t < 0.9) addUrchin(ocean, x, z);
    else addStarfish(ocean, x, z, ocean.pick(['#ff7a45', '#ffb347', '#d6455b']));
  }
  // foreground kelp in front of the play plane: real view obstruction
  for (let x = -ocean.spread; x < ocean.spread; x += ocean.r(10, 18)) {
    const n = 1 + Math.floor(ocean.r(0, 3));
    for (let k = 0; k < n; k++) addKelp(ocean, x + ocean.r(-1.2, 1.2), ocean.r(1.4, 3.4), ocean.r(water * 0.5, water * 0.98), ocean.pick(['#2c5e2a', '#3a6a2c']), ocean.r(1.4, 2));
  }
}
