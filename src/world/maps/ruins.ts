// =============================================================================
// Scenery for the ruins map (decoration only: nothing here changes gameplay).
// =============================================================================

import * as THREE from 'three';
import type { Ocean } from '../Ocean';
import { addColumn, addKelp, addRocks, randomStone } from '../props';
import { G, STONE } from '../shared';

export function buildRuins(ocean: Ocean) {
  const maxH = ocean.top - ocean.bottom - 3;
  for (const { x, z } of ocean.xs(Math.round(ocean.spread * 0.75), -14, -2)) {
    const t = ocean.rnd();
    if (t < 0.3) addColumn(ocean, x, z, ocean.r(2, Math.min(9, maxH)), ocean.rnd() < 0.6);
    else if (t < 0.45) {
      // fallen column segments
      for (let k = 0; k < 3; k++) ocean.mesh(G.cyl10, randomStone(ocean), [x + k * 2.1, ocean.bottom + 0.25, z + ocean.r(-0.3, 0.3)], [0.55, 2, 0.55], [ocean.r(-0.2, 0.2), 0, Math.PI / 2 + ocean.r(-0.2, 0.2)]);
    } else if (t < 0.55) {
      // arch
      const h = ocean.r(4, Math.min(7, maxH - 2));
      addColumn(ocean, x - 2.4, z, h, false);
      addColumn(ocean, x + 2.4, z, h, false);
      ocean.mesh(ocean.geo(new THREE.TorusGeometry(2.4, 0.45, 6, 10, Math.PI)), randomStone(ocean), [x, ocean.bottom + 0.55 + h, z]);
    } else if (t < 0.68) {
      // broken wall
      for (let k = 0; k < 5; k++) ocean.mesh(G.box, randomStone(ocean), [x + k * 1.2, ocean.bottom + 0.3, z], [1.15, ocean.r(1, 4) * 2, 0.8], [0, 0, ocean.r(-0.05, 0.05)]);
    } else if (t < 0.75) addRocks(ocean, x, z, ocean.r(0.6, 1.5));
    else addKelp(ocean, x, z, ocean.r(2, 5), '#5c7d43', 0.8);
  }
  // a temple and a giant stone head as landmarks
  const tx = ocean.r(-ocean.W / 3, ocean.W / 3);
  const temple = new THREE.Group();
  for (let k = 0; k < 3; k++) ocean.mesh(G.box, randomStone(ocean), [0, ocean.bottom + 0.3 + k * 0.6, 0], [16 - k * 2, 0.6, 7 - k], [0, 0, 0], temple);
  for (let k = 0; k < 6; k++) addColumn(ocean, -5 + k * 2, 0, 7, k === 2 || k === 5, temple, ocean.bottom + 1.5);
  const ped = new THREE.Shape();
  ped.moveTo(-6.6, 0);
  ped.lineTo(6.6, 0);
  ped.lineTo(0, 2.4);
  ped.closePath();
  ocean.mesh(ocean.geo(new THREE.ExtrudeGeometry(ped, { depth: 2.2, bevelEnabled: false })), randomStone(ocean), [0, ocean.bottom + 9.4, -1.1], 1, [0, 0, 0.06], temple);
  ocean.mesh(G.box, randomStone(ocean), [0, ocean.bottom + 9.2, 0], [13.6, 0.5, 2.4], [0, 0, 0], temple);
  temple.position.set(tx, 0, -20);
  ocean.group.add(temple);
  const head = new THREE.Group();
  const hm = ocean.mat('#a8a48c');
  ocean.mesh(G.ico1, hm, [0, 0, 0], [2.2, 2.9, 2.3], [0, 0, 0], head);
  ocean.mesh(G.box, hm, [0, -0.2, 2.2], [0.6, 1.4, 0.8], [0.2, 0, 0], head);
  ocean.mesh(G.box, hm, [0, 0.9, 2.0], [2.6, 0.35, 0.6], [0, 0, 0], head);
  for (const sx of [-0.8, 0.8]) ocean.mesh(G.sphere, ocean.mat('#2a2a26'), [sx, 0.5, 2.05], [0.35, 0.25, 0.2], [0, 0, 0], head);
  ocean.mesh(G.box, hm, [0, -1.5, 2.0], [1.4, 0.25, 0.4], [0, 0, 0], head);
  head.position.set(tx + ocean.r(18, 26) * (ocean.rnd() < 0.5 ? -1 : 1), ocean.bottom + 1.2, -9);
  head.rotation.set(-0.25, ocean.r(-0.5, 0.5), 0.35);
  ocean.group.add(head);
  // towers on the horizon
  for (let i = 0; i < 18; i++) {
    const z = ocean.r(-90, -38);
    const h = ocean.r(10, 32);
    const y = ocean.bottom - Math.max(0, -z - 8) * 0.42 + h / 2;
    const w = ocean.r(2, 5);
    const m = ocean.mat(ocean.pick(STONE));
    if (ocean.rnd() < 0.5) ocean.mesh(G.box, m, [ocean.r(-ocean.spread * 1.6, ocean.spread * 1.6), y, z], [w, h, w]);
    else ocean.mesh(G.cyl8, m, [ocean.r(-ocean.spread * 1.6, ocean.spread * 1.6), y, z], [w / 2, h, w / 2]);
  }
}
