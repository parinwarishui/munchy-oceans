// =============================================================================
// Reusable scenery pieces: rocks, kelp, corals, anemones, ships, chests,
// columns, mesas... Each add*() function builds one and adds it to the scene.
// =============================================================================

import * as THREE from 'three';
import type { Ocean } from './Ocean';
import { CANYON, G, STONE, WOOD } from './shared';
import { canvasTexture } from './textures';

export function addRocks(ocean: Ocean, x: number, z: number, s: number, color = ocean.th.rock) {
  const g = new THREE.Group();
  const n = 1 + Math.floor(ocean.r(0, 3));
  for (let k = 0; k < n; k++) {
    const ss = s * ocean.r(0.5, 1.2);
    ocean.mesh(G.ico0, ocean.mat(color), [k * ss * 0.9, ss * 0.2, ocean.r(-0.5, 0.5) * ss], [ss * ocean.r(1, 1.6), ss * ocean.r(0.6, 1.1), ss], [ocean.r(0, 3), ocean.r(0, 3), ocean.r(0, 3)], g);
  }
  g.position.set(x, ocean.bottom - 0.3, z);
  ocean.group.add(g);
}

/** Kelp strand: chain of segments with leaf blades; each joint sways. */
export function addKelp(ocean: Ocean, x: number, z: number, height: number, color: string, leaf = 1) {
  const maxH = ocean.top - 0.8 - ocean.bottom;
  const segs = Math.max(2, Math.round(Math.min(height, maxH) / 1.05));
  const stem = ocean.mat(color, { side: THREE.DoubleSide });
  const leafM = ocean.mat(new THREE.Color(color).offsetHSL(0.02, 0, 0.06).getStyle(), { side: THREE.DoubleSide });
  let parent: THREE.Object3D = new THREE.Group();
  parent.position.set(x, ocean.bottom - 0.3, z);
  ocean.group.add(parent);
  for (let k = 0; k < segs; k++) {
    const seg = new THREE.Group();
    seg.position.y = k === 0 ? 0 : 1.05;
    ocean.mesh(G.cyl6, stem, [0, 0.52, 0], [0.07, 1.05, 0.07], [0, 0, 0], seg);
    if (k > 0) {
      const side = k % 2 ? 1 : -1;
      ocean.mesh(G.cone4, leafM, [side * 0.32 * leaf, 0.55, 0], [0.22 * leaf, 1.1 * leaf, 0.05], [0, 0, -side * 0.9], seg);
    }
    parent.add(seg);
    ocean.addSway(seg, 0.06 + k * 0.01, 0.7);
    parent = seg;
  }
}

export function addBranchCoral(ocean: Ocean, x: number, z: number, color: string, s = 1) {
  const g = new THREE.Group();
  const m = ocean.mat(color, { roughness: 0.7 });
  for (let k = 0; k < 4 + Math.floor(ocean.r(0, 4)); k++) {
    const a = ocean.r(-0.7, 0.7);
    ocean.mesh(G.cone5, m, [Math.sin(a) * -0.5, 0.6, ocean.r(-0.2, 0.2)], [0.16, 1.4 * ocean.r(0.6, 1.4), 0.16], [ocean.r(-0.3, 0.3), 0, a], g);
  }
  g.position.set(x, ocean.bottom - 0.3, z);
  g.scale.setScalar(s);
  ocean.group.add(g);
}

export function addFan(ocean: Ocean, x: number, z: number, color: string, s = 1) {
  const o = ocean.mesh(G.disc, ocean.mat(color, { side: THREE.DoubleSide }), [x, ocean.bottom - 0.3, z], [s, s * 1.3, s], [0, ocean.r(-0.4, 0.4), 0]);
  ocean.addSway(o, 0.05);
}

export function addBrainCoral(ocean: Ocean, x: number, z: number, color: string, s = 1) {
  const base = new THREE.Color(color);
  const geo = ocean.faceColors(G.hemi, (_x, y, _z, i) => base.clone().multiplyScalar(0.8 + ((i * 7) % 5) * 0.06 + y * 0.1));
  ocean.mesh(geo, ocean.vcMat({ roughness: 0.9 }), [x, ocean.bottom - 0.35, z], [s * 1.2, s * 0.8, s]);
}

export function addTableCoral(ocean: Ocean, x: number, z: number, color: string, s = 1) {
  const m = ocean.mat(color);
  ocean.mesh(G.cyl6, m, [x, ocean.bottom + 0.5 * s, z], [0.15 * s, 1.2 * s, 0.15 * s]);
  ocean.mesh(G.cyl8, m, [x, ocean.bottom + 1.1 * s, z], [1.3 * s, 0.14 * s, 1.1 * s], [ocean.r(-0.1, 0.1), 0, ocean.r(-0.15, 0.15)]);
}

export function addAnemone(ocean: Ocean, x: number, z: number, color: string, s = 1) {
  const g = new THREE.Group();
  const m = ocean.mat(color, { roughness: 0.6 });
  ocean.mesh(G.cyl8, ocean.mat(new THREE.Color(color).multiplyScalar(0.6).getStyle()), [0, 0.2, 0], [0.35, 0.45, 0.35], [0, 0, 0], g);
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * Math.PI * 2;
    const t = ocean.mesh(G.cone4, m, [Math.cos(a) * 0.25, 0.75, Math.sin(a) * 0.25], [0.07, 0.8, 0.07], [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5], g);
    ocean.addSway(t, 0.12, 1.4);
  }
  g.position.set(x, ocean.bottom - 0.3, z);
  g.scale.setScalar(s);
  ocean.group.add(g);
}

export function addTubeSponge(ocean: Ocean, x: number, z: number, color: string, s = 1) {
  const g = new THREE.Group();
  const geo = ocean.geo(new THREE.CylinderGeometry(0.22, 0.18, 1, 6, 1, true));
  const m = ocean.mat(color, { side: THREE.DoubleSide });
  for (let k = 0; k < 3; k++) ocean.mesh(geo, m, [k * 0.3 - 0.3, 0.5 + k * 0.15, ocean.r(-0.2, 0.2)], [1, ocean.r(0.8, 1.6), 1], [0, 0, ocean.r(-0.25, 0.25)], g);
  g.position.set(x, ocean.bottom - 0.3, z);
  g.scale.setScalar(s);
  ocean.group.add(g);
}

export function addUrchin(ocean: Ocean, x: number, z: number) {
  const g = new THREE.Group();
  ocean.mesh(G.ico0, ocean.mat('#2a1d33'), [0, 0, 0], 0.3, [0, 0, 0], g);
  const sm = ocean.mat('#3a2848');
  const dirs = G.ico0.getAttribute('position');
  for (let i = 0; i < dirs.count; i += 2) {
    const d = new THREE.Vector3().fromBufferAttribute(dirs, i).normalize();
    const sp = ocean.mesh(G.cone4, sm, [d.x * 0.45, d.y * 0.45, d.z * 0.45], [0.04, 0.5, 0.04], [0, 0, 0], g);
    sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
  }
  g.position.set(x, ocean.bottom - 0.05, z);
  ocean.group.add(g);
}

export function addStarfish(ocean: Ocean, x: number, z: number, color: string) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const rr = i % 2 ? 0.18 : 0.5;
    if (i === 0) shape.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else shape.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  const geo = ocean.geo(new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: false }));
  ocean.mesh(geo, ocean.mat(color), [x, ocean.bottom - 0.2, z], 1, [-Math.PI / 2, 0, ocean.r(0, 6)]);
}

export function addShip(ocean: Ocean, x: number, z: number, s: number, tilt: number, yaw: number) {
  const g = new THREE.Group();
  const planks = ocean.faceColors(G.hemi, (_x, y, _z, i) => new THREE.Color(Math.floor(-y * 7) % 2 ? '#5a3b22' : '#704b2c').multiplyScalar(0.9 + ((i * 13) % 7) * 0.03));
  const hull = ocean.mesh(planks, ocean.vcMat({ side: THREE.DoubleSide }), [0, 0, 0], [10, 3.3, 3.3], [Math.PI, 0, 0], g); // bowl (hemisphere flipped)
  void hull;
  ocean.mesh(ocean.geo(new THREE.CircleGeometry(1, 14)), ocean.mat('#7a5636', { side: THREE.DoubleSide }), [0, -0.05, 0], [9.6, 3.1, 1], [-Math.PI / 2, 0, 0], g);
  ocean.mesh(G.box, ocean.mat('#5f4128'), [-7.4, 1.2, 0], [3, 2.6, 5.2], [0, 0, 0], g); // stern castle
  for (let k = 0; k < 3; k++) ocean.mesh(G.box, ocean.glowMat('#ffcf6a', 0.35), [-8.95, 1.4, -1.5 + k * 1.5], [0.05, 0.6, 0.6], [0, 0, 0], g);
  ocean.mesh(G.box, ocean.mat('#5f4128'), [7.0, 0.6, 0], [2.4, 1.3, 4.6], [0, 0, 0], g); // forecastle
  ocean.mesh(G.cyl6, ocean.mat('#4f3a26'), [11, 1.6, 0], [0.13, 5, 0.13], [0, 0, -1.15], g); // bowsprit
  // masts: one broken, one standing with a tattered sail and flag
  ocean.mesh(G.cyl8, ocean.mat('#5a3f28'), [0.5, 3.2, 0], [0.3, 6.5, 0.3], [0, 0, 0.32], g);
  ocean.mesh(G.cone5, ocean.mat('#5a3f28'), [1.6, 6.5, 0], [0.3, 1.2, 0.3], [0, 0, 0.9], g);
  ocean.mesh(G.cyl8, ocean.mat('#5a3f28'), [4.8, 5.5, 0], [0.26, 11, 0.26], [0, 0, 0], g);
  ocean.mesh(G.cyl6, ocean.mat('#4f3a26'), [4.8, 8.6, 0], [0.12, 6.5, 0.12], [Math.PI / 2, 0, 0], g);
  const sail = new THREE.BufferGeometry();
  const pts: number[] = [];
  const cols = 6;
  for (let i = 0; i < cols; i++) {
    if (ocean.rnd() < 0.15) continue; // holes
    const z0 = -3 + i;
    const z1 = z0 + 1;
    const yb0 = -ocean.r(2.5, 4.2);
    const yb1 = -ocean.r(2.5, 4.2);
    pts.push(0, 0, z0, 0, yb0, z0, 0, 0, z1, 0, 0, z1, 0, yb0, z0, 0, yb1, z1);
  }
  sail.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  sail.computeVertexNormals();
  ocean.geo(sail);
  const sailG = new THREE.Group();
  sailG.position.set(4.95, 8.5, 0);
  ocean.mesh(sail, ocean.mat('#d9cfb0', { side: THREE.DoubleSide }), [0, 0, 0], 1, [0, 0, 0], sailG);
  g.add(sailG);
  ocean.addSway(sailG, 0.12, 0.6, 'z');
  const flag = ocean.mesh(G.plane, ocean.mat('#141414', { side: THREE.DoubleSide }), [5.6, 10.6, 0], [1.3, 0.8, 1], [0, 0, 0], g);
  ocean.addSway(flag, 0.15, 1.2, 'x');
  // gun ports + cannons along the side facing the camera
  for (let k = -2; k <= 2; k++) {
    const px = k * 2.4;
    const pz = 3.3 * Math.sqrt(1 - (px / 10) ** 2) * 0.99;
    ocean.mesh(G.box, ocean.mat('#1a120b'), [px, -0.6, pz], [0.55, 0.5, 0.1], [0, 0, 0], g);
    ocean.mesh(G.cyl8, ocean.mat('#2b2e33', { metalness: 0.5 }), [px, -0.6, pz + 0.25], [0.12, 0.6, 0.12], [Math.PI / 2, 0, 0], g);
  }
  // a breach in the hull
  ocean.mesh(G.ico0, ocean.mat('#120c07'), [-2.5, -1.8, 2.4], [1.4, 0.8, 0.5], [0, 0, 0.4], g);
  g.position.set(x, ocean.bottom + 1.8 * s, z);
  g.rotation.set(0, yaw, tilt);
  g.scale.setScalar(s);
  ocean.group.add(g);
  return g;
}

export function addChest(ocean: Ocean, x: number, z: number) {
  const g = new THREE.Group();
  const wood = ocean.mat('#6a4424');
  const gold = ocean.glowMat('#ffcc33', 0.45);
  ocean.mesh(G.box, wood, [0, 0.3, 0], [1.2, 0.6, 0.8], [0, 0, 0], g);
  ocean.mesh(G.box, gold, [0, 0.3, 0.41], [1.22, 0.08, 0.02], [0, 0, 0], g);
  const lid = new THREE.Group();
  lid.position.set(0, 0.6, -0.4);
  lid.rotation.x = -1.0;
  ocean.mesh(G.box, wood, [0, 0.08, 0.4], [1.2, 0.16, 0.8], [0, 0, 0], lid);
  g.add(lid);
  for (let k = 0; k < 10; k++) ocean.mesh(G.cyl8, gold, [ocean.r(-0.5, 0.5), 0.62 + ocean.r(0, 0.15), ocean.r(-0.3, 0.3)], [0.12, 0.03, 0.12], [ocean.r(0, 0.6), 0, ocean.r(0, 0.6)], g);
  for (let k = 0; k < 6; k++) ocean.mesh(G.cyl8, gold, [ocean.r(-1, 1.4), 0.02, ocean.r(0.3, 1)], [0.12, 0.03, 0.12], [0, 0, 0], g);
  for (const c of ['#ff3b6b', '#3bd1ff', '#7dff6b']) ocean.mesh(G.oct, ocean.glowMat(c, 0.6), [ocean.r(-0.4, 0.4), 0.72, ocean.r(-0.2, 0.2)], 0.1, [0, 0, 0], g);
  g.position.set(x, ocean.bottom - 0.2, z);
  g.rotation.y = ocean.r(-0.5, 0.5);
  ocean.group.add(g);
}

export function addBarrel(ocean: Ocean, x: number, z: number, lying: boolean) {
  const g = new THREE.Group();
  ocean.mesh(G.cyl8, ocean.mat(ocean.pick(WOOD)), [0, 0, 0], [0.45, 1.1, 0.45], [0, 0, 0], g);
  for (const y of [-0.35, 0.35]) ocean.mesh(G.torus, ocean.mat('#2e2a26'), [0, y, 0], [0.46, 0.46, 0.15], [Math.PI / 2, 0, 0], g);
  g.position.set(x, ocean.bottom + (lying ? 0.1 : 0.25), z);
  if (lying) g.rotation.set(0, ocean.r(0, 3), Math.PI / 2);
  ocean.group.add(g);
}

export function addCannon(ocean: Ocean, x: number, z: number) {
  const g = new THREE.Group();
  const iron = ocean.mat('#2b2e33', { metalness: 0.5, roughness: 0.5 });
  ocean.mesh(G.cyl8, iron, [0, 0.35, 0], [0.2, 1.6, 0.2], [0, 0, Math.PI / 2 - 0.15], g);
  for (const zz of [-0.3, 0.3]) ocean.mesh(G.cyl8, ocean.mat('#4f3a26'), [-0.3, 0.2, zz], [0.3, 0.1, 0.3], [Math.PI / 2, 0, 0], g);
  g.position.set(x, ocean.bottom - 0.1, z);
  g.rotation.y = ocean.r(-0.6, 0.6);
  ocean.group.add(g);
}

export function randomStone(ocean: Ocean) {
  return ocean.mat(ocean.pick(STONE));
}

export function addColumn(ocean: Ocean, x: number, z: number, h: number, broken: boolean, parent: THREE.Object3D = ocean.group, y0 = ocean.bottom - 0.3) {
  const m = randomStone(ocean);
  ocean.mesh(G.box, m, [x, y0 + 0.2, z], [1.6, 0.4, 1.6], [0, 0, 0], parent);
  ocean.mesh(G.cyl10, m, [x, y0 + 0.4 + h / 2, z], [0.55, h, 0.55], [0, 0, 0], parent);
  if (broken) ocean.mesh(G.cone5, m, [x + 0.1, y0 + 0.4 + h + 0.25, z], [0.55, 0.8, 0.55], [0, 0, ocean.r(0.4, 0.9)], parent);
  else ocean.mesh(G.box, m, [x, y0 + 0.55 + h, z], [1.5, 0.35, 1.5], [0, 0, 0], parent);
}

export function bandColors(ocean: Ocean, geo: THREE.BufferGeometry, bandH: number, offset = 0) {
  return ocean.faceColors(geo, (_x, y, _z, i) =>
    new THREE.Color(CANYON[Math.abs(Math.floor(y / bandH + offset)) % CANYON.length]).multiplyScalar(0.88 + ((i * 7) % 5) * 0.04),
  );
}

export function addMesa(ocean: Ocean, x: number, z: number, s: number, tall = false) {
  const g = new THREE.Group();
  const layers = tall ? 7 + Math.floor(ocean.r(0, 4)) : 3 + Math.floor(ocean.r(0, 4));
  let y = 0;
  let r = tall ? ocean.r(0.8, 1.3) : ocean.r(2, 3.5);
  const start = Math.floor(ocean.r(0, CANYON.length));
  for (let k = 0; k < layers; k++) {
    const h = ocean.r(0.5, 1.2);
    const rTop = r * ocean.r(0.8, 1.02);
    const geo = ocean.geo(new THREE.CylinderGeometry(rTop, r, h, 7));
    ocean.mesh(geo, ocean.mat(CANYON[(k + start) % CANYON.length]), [ocean.r(-0.15, 0.15) * r, y + h / 2, 0], 1, [0, ocean.r(0, 3), 0], g);
    y += h;
    r = rTop;
  }
  g.position.set(x, ocean.bottom - 0.3, z);
  g.scale.set(s, s, s * ocean.r(0.8, 1));
  ocean.group.add(g);
}

export function trefoilMat() {
  const tex = canvasTexture(128, 128, (g) => {
    g.fillStyle = '#e6c21a';
    g.beginPath();
    g.arc(64, 64, 62, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#1a1a14';
    for (let k = 0; k < 3; k++) {
      g.beginPath();
      g.moveTo(64, 64);
      g.arc(64, 64, 50, (k * 2 * Math.PI) / 3 - Math.PI / 2 - 0.5, (k * 2 * Math.PI) / 3 - Math.PI / 2 + 0.5);
      g.closePath();
      g.fill();
    }
    g.fillStyle = '#e6c21a';
    g.beginPath();
    g.arc(64, 64, 14, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#1a1a14';
    g.beginPath();
    g.arc(64, 64, 9, 0, Math.PI * 2);
    g.fill();
  });
  return new THREE.MeshStandardMaterial({ map: tex, transparent: true, side: THREE.DoubleSide });
}
