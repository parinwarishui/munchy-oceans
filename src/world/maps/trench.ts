// =============================================================================
// Scenery for the trench map (decoration only: nothing here changes gameplay).
// =============================================================================

import * as THREE from 'three';
import type { Ocean } from '../Ocean';
import { addRocks } from '../props';
import { G } from '../shared';
import { dotTexture } from '../textures';

export function buildTrench(ocean: Ocean) {
  const rockM = ocean.mat('#2e2936');
  // back wall of the trench with ridges
  const wall = ocean.geo(new THREE.PlaneGeometry(ocean.spread * 2 + 200, ocean.H + 40, 90, 24).toNonIndexed());
  const p = wall.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setZ(i, (Math.sin(p.getX(i) * 0.35) * 2 + Math.sin(p.getY(i) * 0.6 + p.getX(i) * 0.1)) * 1.4);
  wall.computeVertexNormals();
  ocean.mesh(wall, ocean.mat('#0a0910', { side: THREE.DoubleSide, roughness: 1 }), [0, 0, -30]);
  // rock spires
  for (const { x, z } of ocean.xs(Math.round(ocean.spread * 0.25), -22, -8)) {
    const h = ocean.r(4, ocean.H * 0.55);
    ocean.mesh(G.cone5, rockM, [x, ocean.bottom + h / 2 - 0.5, z], [ocean.r(1, 2.5), h, ocean.r(1, 2)], [0, ocean.r(0, 3), 0]);
  }
  // black smokers: chimneys with glowing bases and dark smoke
  for (const { x, z } of ocean.xs(Math.max(4, Math.round(ocean.W / 12)), -12, -3)) {
    const h = ocean.r(2.5, 6);
    let y = ocean.bottom - 0.3;
    let r = ocean.r(0.7, 1);
    for (let k = 0; k < 4; k++) {
      const sh = h / 4;
      ocean.mesh(ocean.geo(new THREE.CylinderGeometry(r * 0.8, r, sh, 7)), ocean.mat('#1d1a20'), [x + ocean.r(-0.1, 0.1), y + sh / 2, z], 1, [0, ocean.r(0, 3), 0]);
      y += sh;
      r *= 0.8;
    }
    ocean.mesh(G.sphere, ocean.glowMat('#ff6a1a', 1.2), [x, ocean.bottom - 0.1, z + 0.5], [0.6, 0.25, 0.4]);
    for (let k = 0; k < 18; k++) ocean.smokeData.push({ x, y0: y, z, y: y + ocean.r(0, 8), speed: ocean.r(0.8, 1.5), phase: ocean.r(0, 6), drift: ocean.r(-0.3, 0.3) });
  }
  // tube worms
  for (const { x, z } of ocean.xs(Math.round(ocean.spread * 0.35), -8, -1.6)) {
    const g = new THREE.Group();
    for (let k = 0; k < 5 + Math.floor(ocean.r(0, 5)); k++) {
      const h = ocean.r(0.8, 2);
      const ox = ocean.r(-0.5, 0.5);
      const oz = ocean.r(-0.4, 0.4);
      ocean.mesh(G.cyl6, ocean.mat('#e8e2d6'), [ox, h / 2, oz], [0.07, h, 0.07], [0, 0, 0], g);
      const tip = ocean.mesh(G.cone5, ocean.glowMat('#ff2a3a', 0.6), [ox, h + 0.12, oz], [0.14, 0.3, 0.14], [0, 0, 0], g);
      ocean.addSway(tip, 0.2, 1.5);
    }
    g.position.set(x, ocean.bottom - 0.3, z);
    ocean.group.add(g);
  }
  for (const { x, z } of ocean.xs(Math.round(ocean.spread * 0.3), -12, -2)) addRocks(ocean, x, z, ocean.r(0.8, 2), '#2e2936');
  // bioluminescent motes
  for (let i = 0; i < 70; i++)
    ocean.mesh(G.sphere, ocean.glowMat(ocean.pick(['#5ff6ff', '#9d7aff', '#7dffb0']), 1.3), [ocean.r(-ocean.spread, ocean.spread), ocean.r(ocean.bottom, ocean.top + 2), ocean.r(-25, -4)], ocean.r(0.04, 0.1));
  if (ocean.smokeData.length) {
    const g = ocean.geo(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ocean.smokeData.length * 3), 3));
    ocean.smoke = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.4, map: dotTexture, color: 0x0a080c, transparent: true, opacity: 0.55, depthWrite: false }));
    ocean.group.add(ocean.smoke);
  }
}
