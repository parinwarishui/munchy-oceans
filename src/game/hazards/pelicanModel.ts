// =============================================================================
// PELICAN MODEL: the 3D pelican (built from simple shapes). Its behaviour is in pelicans.ts.
// =============================================================================

import * as THREE from 'three';

// Low-poly pelican, built facing +x. root (position) > pitch (nose up/down) >
// yaw (facing). Wings pivot at the shoulders and flap around the body axis.

export interface PelicanParts {
  root: THREE.Group;
  pitch: THREE.Group;
  yaw: THREE.Group;
  wings: THREE.Group[];
}

const mat = (color: string) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.8, side: THREE.DoubleSide });
const WHITE = mat('#f3f1ea');
const GREY = mat('#c9c6bc');
const DARK = mat('#2b2b30');
const BEAK = mat('#f2a93b');
const POUCH = mat('#f07f5a');

let template: THREE.Group | null = null;

function wingGeo(side: 1 | -1) {
  // flat wing in the xz plane: broad at the shoulder, pointed tip
  const pts = [
    [0.45, 0, 0],
    [-0.55, 0, 0],
    [-0.35, 0, 1.2 * side],
    [0.25, 0, 1.0 * side],
    [-0.45, 0, 2.3 * side],
  ];
  const tri = (a: number, b: number, c: number) => [...pts[a], ...pts[b], ...pts[c]];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...tri(0, 1, 2), ...tri(0, 2, 3), ...tri(3, 2, 4)], 3));
  g.computeVertexNormals();
  return g;
}

function buildTemplate() {
  const pitch = new THREE.Group();
  const yaw = new THREE.Group();
  yaw.name = 'yaw';
  pitch.add(yaw);
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, p: [number, number, number], s: [number, number, number], r: [number, number, number] = [0, 0, 0]) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(...p);
    o.scale.set(...s);
    o.rotation.set(...r);
    yaw.add(o);
    return o;
  };
  const ico = new THREE.IcosahedronGeometry(1, 1);
  const cone = new THREE.ConeGeometry(1, 1, 5);
  const cyl = new THREE.CylinderGeometry(1, 1, 1, 6);
  add(ico, WHITE, [0, 0, 0], [1.0, 0.5, 0.5]);
  add(cyl, WHITE, [0.75, 0.42, 0], [0.13, 0.65, 0.13], [0, 0, -0.75]);
  add(ico, WHITE, [1.05, 0.72, 0], [0.24, 0.22, 0.2]);
  add(ico, DARK, [1.14, 0.78, 0.17], [0.04, 0.04, 0.03]);
  add(ico, DARK, [1.14, 0.78, -0.17], [0.04, 0.04, 0.03]);
  add(cone, BEAK, [1.82, 0.7, 0], [0.09, 1.3, 0.07], [0, 0, -Math.PI / 2 - 0.12]);
  add(cone, POUCH, [1.62, 0.56, 0], [0.13, 0.95, 0.08], [0, 0, -Math.PI / 2 + 0.05]);
  add(cone, GREY, [-1.0, 0.05, 0], [0.22, 0.5, 0.18], [0, 0, Math.PI / 2]);
  for (const side of [1, -1] as const) {
    const w = new THREE.Group();
    w.name = side > 0 ? 'wingR' : 'wingL';
    w.position.set(0.1, 0.25, 0.35 * side);
    const m = new THREE.Mesh(wingGeo(side), WHITE);
    w.add(m);
    const tip = new THREE.Mesh(wingGeo(side), DARK);
    tip.scale.set(0.5, 1, 0.4);
    tip.position.set(-0.2, 0.005, 1.35 * side);
    w.add(tip);
    yaw.add(w);
  }
  return pitch;
}

export function createPelican(): PelicanParts {
  if (!template) template = buildTemplate();
  const pitch = template.clone(true);
  const root = new THREE.Group();
  root.add(pitch);
  root.scale.setScalar(1.15);
  return {
    root,
    pitch,
    yaw: pitch.getObjectByName('yaw') as THREE.Group,
    wings: [pitch.getObjectByName('wingR') as THREE.Group, pitch.getObjectByName('wingL') as THREE.Group],
  };
}
