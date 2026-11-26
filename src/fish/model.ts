// =============================================================================
// FISH MODEL BUILDER: turns a Look (body template + pattern + palette) into a
// 3D fish made of three.js meshes.
//
// The parts live in their own files:
//   shapes.ts   - body outline and the body mesh
//   patterns.ts - colouring
//   fins.ts     - dorsal/anal fins, tail, side fins
//   extras.ts   - lure, teeth, whiskers, hammer head...
//   mesh.ts     - shared helpers and materials
//
// The body half-length is 1 unit, so scaling the root by `size` makes the fish
// 2 * size long (plus tail). Models are built once per look and then cloned.
// =============================================================================

import * as THREE from 'three';
import type { Look } from './types';
import { bodyMat, finMat, eyeMat, pupilMat, mouthMat, eyeGeo, mouthGeo } from './mesh';
import { SHAPES, profile, buildBody } from './shapes';
import { buildFins, buildTail, buildPectoral } from './fins';
import { addHeadExtras } from './extras';

export { bodyHalfHeight } from './shapes';

// ---- assembly ----------------------------------------------------------------

export interface FishParts {
  root: THREE.Group; // position + scale
  pitch: THREE.Group; // nose up/down
  yaw: THREE.Group; // facing
  tail: THREE.Object3D;
  pecs: THREE.Object3D[];
  mouth: THREE.Object3D;
  mouthBase: THREE.Vector3;
  arms: THREE.Object3D | null;
  mats: THREE.Material[]; // only filled when ownMaterials is set
}

const templates = new Map<string, THREE.Group>();

export function fishTemplate(key: string, look: Look): THREE.Group {
  const hit = templates.get(key);
  if (hit) return hit;
  const s = SHAPES[look.shape];
  let bMat: THREE.Material = bodyMat;
  let fMat: THREE.Material = finMat;
  if (look.glow) {
    const bm = bodyMat.clone();
    bm.emissive = new THREE.Color(look.glow);
    const fm = finMat.clone();
    fm.emissive = new THREE.Color(look.glow);
    bMat = bm;
    fMat = fm;
  }

  const pitch = new THREE.Group();
  const yaw = new THREE.Group();
  yaw.name = 'yaw';
  pitch.add(yaw);

  yaw.add(new THREE.Mesh(buildBody(look, s), bMat));
  yaw.add(new THREE.Mesh(buildFins(look, s), fMat));

  const tail = new THREE.Group();
  tail.name = 'tail';
  tail.position.set(-0.98, 0, 0);
  tail.add(new THREE.Mesh(buildTail(look, s), fMat));
  yaw.add(tail);

  const wAt = (x: number) => s.W * profile(s, (x + 1) / 2);
  const hAt = (x: number) => s.H * profile(s, (x + 1) / 2);
  const pecGeo = buildPectoral(look, s);
  for (const side of [-1, 1]) {
    const g = new THREE.Group();
    g.name = side < 0 ? 'pecL' : 'pecR';
    g.position.set(0.32, -0.25 * hAt(0.32), side * (wAt(0.32) + 0.005));
    g.add(new THREE.Mesh(pecGeo, fMat));
    yaw.add(g);
  }

  const ex = look.shape === 'torpedo' || look.shape === 'long' ? 0.7 : 0.6;
  const er = 0.07 * (look.eye ?? 1) * (0.75 + s.H * 0.5);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.scale.setScalar(er);
    eye.position.set(ex, hAt(ex) * 0.32, side * wAt(ex) * 0.85);
    const pupil = new THREE.Mesh(eyeGeo, pupilMat);
    pupil.scale.setScalar(er * 0.62);
    pupil.position.set(ex + er * 0.2, hAt(ex) * 0.32, side * (wAt(ex) * 0.85 + er * 0.5));
    yaw.add(eye, pupil);
  }

  const jaw = (look.extras ?? []).includes('jaw') ? 1.5 : 1;
  const mouth = new THREE.Mesh(mouthGeo, mouthMat);
  mouth.name = 'mouth';
  mouth.position.set(0.9, -0.1 * hAt(0.9) - 0.02, 0);
  mouth.scale.set(0.12 * jaw, 0.001, (wAt(0.85) * 0.7 + 0.02) * jaw);
  yaw.add(mouth);

  addHeadExtras({ look, s, yaw, bMat, hAt, wAt });

  templates.set(key, pitch);
  return pitch;
}

export function createFish(key: string, look: Look, ownMaterials = false): FishParts {
  const pitch = fishTemplate(key, look).clone(true);
  const mats: THREE.Material[] = [];
  if (ownMaterials) {
    // per-fish materials (e.g. cuttlefish camouflage fades its opacity)
    const swap = new Map<THREE.Material, THREE.Material>();
    pitch.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const src = m.material as THREE.Material;
      let c = swap.get(src);
      if (!c) {
        c = src.clone();
        c.transparent = true;
        swap.set(src, c);
        mats.push(c);
      }
      m.material = c;
    });
  }
  const root = new THREE.Group();
  root.add(pitch);
  const yaw = pitch.getObjectByName('yaw') as THREE.Group;
  const mouth = pitch.getObjectByName('mouth')!;
  return {
    root,
    pitch,
    yaw,
    tail: pitch.getObjectByName('tail')!,
    pecs: [pitch.getObjectByName('pecL')!, pitch.getObjectByName('pecR')!],
    mouth,
    mouthBase: mouth.scale.clone(),
    arms: pitch.getObjectByName('arms') ?? null,
    mats,
  };
}

// ---- size normalisation ---------------------------------------------------------
//
// Different looks have very different silhouettes at the same body length (an
// angelfish is tall, a herring is a pencil). So `size` in level files is NOT a
// length: it is the radius of a circle with the same side-view area as the fish
// (body + fins + tail). Two fish with the same `size` cover the same screen area.

export interface LookMetrics {
  k: number; // root scale per unit of `size` (body half-length = size * k)
  area: number; // side-view area at root scale 1
}

const metricsCache = new Map<string, LookMetrics>();

export function lookMetrics(key: string, look: Look): LookMetrics {
  const hit = metricsCache.get(key);
  if (hit) return hit;
  const t = fishTemplate(key, look);
  t.updateMatrixWorld(true);

  // collect projected triangles
  const tris: number[] = [];
  const v = new THREE.Vector3();
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  t.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || m.name === 'mouth') return;
    const pos = m.geometry.getAttribute('position');
    const idx = m.geometry.index;
    const n = idx ? idx.count : pos.count;
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(pos, idx ? idx.getX(i) : i).applyMatrix4(m.matrixWorld);
      tris.push(v.x, v.y);
      minX = Math.min(minX, v.x); maxX = Math.max(maxX, v.x);
      minY = Math.min(minY, v.y); maxY = Math.max(maxY, v.y);
    }
  });

  // rasterise onto a grid and count covered cells
  const cols = 240;
  const c = (maxX - minX) / cols;
  const rows = Math.ceil((maxY - minY) / c) + 1;
  const grid = new Uint8Array(cols * rows);
  for (let i = 0; i < tris.length; i += 6) {
    const ax = tris[i], ay = tris[i + 1], bx = tris[i + 2], by = tris[i + 3], cx = tris[i + 4], cy = tris[i + 5];
    const d = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (Math.abs(d) < 1e-9) continue;
    const x0 = Math.max(0, Math.floor((Math.min(ax, bx, cx) - minX) / c));
    const x1 = Math.min(cols - 1, Math.ceil((Math.max(ax, bx, cx) - minX) / c));
    const y0 = Math.max(0, Math.floor((Math.min(ay, by, cy) - minY) / c));
    const y1 = Math.min(rows - 1, Math.ceil((Math.max(ay, by, cy) - minY) / c));
    for (let gy = y0; gy <= y1; gy++) {
      const py = minY + (gy + 0.5) * c;
      for (let gx = x0; gx <= x1; gx++) {
        const px = minX + (gx + 0.5) * c;
        const w0 = ((bx - px) * (cy - py) - (by - py) * (cx - px)) / d;
        const w1 = ((cx - px) * (ay - py) - (cy - py) * (ax - px)) / d;
        if (w0 >= 0 && w1 >= 0 && w0 + w1 <= 1) grid[gy * cols + gx] = 1;
      }
    }
  }
  let count = 0;
  for (let i = 0; i < grid.length; i++) count += grid[i];
  const area = count * c * c;
  const m: LookMetrics = { k: Math.sqrt(Math.PI / area), area };
  metricsCache.set(key, m);
  return m;
}
