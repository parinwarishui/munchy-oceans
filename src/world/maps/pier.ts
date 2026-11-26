// =============================================================================
// Scenery for the pier map (decoration only: nothing here changes gameplay).
// =============================================================================

import type { Ocean } from '../Ocean';
import { addKelp, addRocks } from '../props';
import { G, WOOD } from '../shared';

export function buildPier(ocean: Ocean) {
  const top = ocean.top;
  const deckY = top + 2.0;
  const pierEnd = ocean.W * 0.18;
  const wet = ocean.mat('#4c5838');
  const woodM = ocean.mat('#6b4f35');
  const barn = ocean.mat('#e4e0d2');
  const piling = (x: number, z: number) => {
    const len = deckY - ocean.bottom + 0.6;
    const wetLen = top - ocean.bottom;
    ocean.mesh(G.cyl8, wet, [x, ocean.bottom - 0.4 + wetLen / 2, z], [0.34, wetLen, 0.34]);
    ocean.mesh(G.cyl8, woodM, [x, top + (len - wetLen) / 2 - 0.4, z], [0.32, len - wetLen + 0.2, 0.32]);
    for (let k = 0; k < 6; k++) {
      const a = ocean.r(0, 6.28);
      ocean.mesh(G.ico0, barn, [x + Math.cos(a) * 0.34, top - ocean.r(0, 1.2), z + Math.sin(a) * 0.34], 0.07);
    }
  };
  const rows = [-2.5, -6.5, -10.5, -14.5];
  for (const z of rows) {
    let prev: number | null = null;
    for (let x = -ocean.spread; x <= pierEnd; x += 9) {
      piling(x, z);
      if (prev !== null && z < -5 && ocean.rnd() < 0.35) {
        // X-bracing between pilings
        const y0 = ocean.bottom + 1.5;
        const y1 = top - 2.5;
        const dx = x - prev;
        const len = Math.hypot(dx, y1 - y0);
        const ang = Math.atan2(y1 - y0, dx);
        ocean.mesh(G.box, wet, [(x + prev) / 2, (y0 + y1) / 2, z], [len, 0.22, 0.18], [0, 0, ang]);
        ocean.mesh(G.box, wet, [(x + prev) / 2, (y0 + y1) / 2, z], [len, 0.22, 0.18], [0, 0, -ang]);
      }
      prev = x;
    }
  }
  // a few pilings in front of the play plane
  for (let x = -ocean.spread + 3; x <= pierEnd; x += 27) piling(x, 2.4);
  // deck planks + joists, seen above the waterline
  const span = pierEnd + 1 + ocean.spread;
  const cx = (pierEnd + 1 - ocean.spread) / 2;
  for (let z = -1.0; z > -15.5; z -= 0.95) ocean.mesh(G.box, ocean.mat(ocean.pick(WOOD)), [cx, deckY, z], [span, 0.22, 0.85]);
  for (const z of rows) ocean.mesh(G.box, ocean.mat('#4f3a26'), [cx, deckY - 0.3, z], [span, 0.35, 0.35]);
  for (let x = -ocean.spread; x <= pierEnd; x += 2) ocean.mesh(G.box, woodM, [x, deckY + 0.6, -0.9], [0.14, 1.1, 0.14]);
  ocean.mesh(G.box, woodM, [cx, deckY + 1.15, -0.9], [span, 0.12, 0.12]);
  for (let x = -ocean.spread + 6; x <= pierEnd; x += 15) {
    ocean.mesh(G.cyl6, ocean.mat('#2c3036'), [x, deckY + 1.6, -1.6], [0.08, 3, 0.08]);
    ocean.mesh(G.box, ocean.glowMat('#ffe39a', 0.8), [x, deckY + 3.1, -1.6], [0.35, 0.35, 0.35]);
  }
  // ropes hanging into the water
  for (let i = 0; i < 6; i++) {
    const x = ocean.r(-ocean.spread, pierEnd);
    const len = ocean.r(2, 6);
    const o = ocean.mesh(G.cyl6, ocean.mat('#b9a77a'), [x, deckY - len / 2, -1.3], [0.04, len, 0.04]);
    ocean.addSway(o, 0.04);
  }
  // junk on the seabed
  for (const { x, z } of ocean.xs(Math.round(ocean.spread * 0.9), -9, -1.5)) {
    const t = ocean.rnd();
    const y = ocean.bottom - 0.1;
    if (t < 0.2) ocean.mesh(G.torus, ocean.mat('#1d1f22'), [x, y + 0.3, z], 0.6, [ocean.r(-1.2, -0.4), ocean.r(0, 3), 0]);
    else if (t < 0.35) {
      ocean.mesh(G.cyl6, ocean.mat('#3f8f5a', { roughness: 0.2, transparent: true, opacity: 0.8 }), [x, y, z], [0.12, 0.45, 0.12], [0, 0, Math.PI / 2 + ocean.r(-0.3, 0.3)]);
    } else if (t < 0.5) ocean.mesh(G.box, ocean.mat(ocean.pick(WOOD)), [x, y + 0.3, z], [ocean.r(0.8, 1.3), ocean.r(0.6, 1), ocean.r(0.8, 1.2)], [0, ocean.r(0, 3), ocean.r(-0.3, 0.3)]);
    else if (t < 0.6) ocean.mesh(G.cyl8, ocean.mat('#9aa3ab', { metalness: 0.6, roughness: 0.4 }), [x, y, z], [0.15, 0.35, 0.15], [Math.PI / 2, 0, ocean.r(0, 3)]);
    else if (t < 0.8) addKelp(ocean, x, z, ocean.r(1.5, 4), '#5d7a3a', 0.8);
    else addRocks(ocean, x, z, ocean.r(0.5, 1.4));
  }
  // more pilings fading into the distance
  for (const z of [-22, -30]) for (let x = -ocean.spread; x < pierEnd; x += 8) ocean.mesh(G.cyl8, wet, [x, (deckY + ocean.bottom) / 2 - 4, z], [0.4, deckY - ocean.bottom + 8, 0.4]);
}
