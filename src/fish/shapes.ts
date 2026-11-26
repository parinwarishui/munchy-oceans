// =============================================================================
// BODY SHAPES: the outline of a fish's body.
//
// A body is a "loft": 8 rings of 8 points each, from the tail (x = -1) to the
// snout (x = +1), joined into triangles. Each shape below is a few numbers that
// say how tall, how wide and how pointy those rings are.
//
// To ADD A SHAPE: add its name to BodyShape in types.ts and a row to SHAPES.
// =============================================================================

import * as THREE from 'three';
import type { Look } from './types';
import { Mesher } from './mesh';
import { bodyColor } from './patterns';

export interface ShapeParams {
  H: number; // max half-height
  W: number; // max half-width
  peak: number; // where the body is thickest (0 = tail, 1 = snout)
  ped: number; // tail-stem thickness as a fraction of H
  blunt: number; // 0 = pointed snout, 1 = round head
  square?: boolean; // boxy cross-section (boxfish)
}

export const SHAPES: Record<Look['shape'], ShapeParams> = {
  slim: { H: 0.3, W: 0.17, peak: 0.55, ped: 0.22, blunt: 0.35 },
  long: { H: 0.2, W: 0.14, peak: 0.5, ped: 0.32, blunt: 0.05 },
  oval: { H: 0.42, W: 0.22, peak: 0.55, ped: 0.2, blunt: 0.5 },
  deep: { H: 0.52, W: 0.26, peak: 0.55, ped: 0.2, blunt: 0.6 },
  tall: { H: 0.78, W: 0.13, peak: 0.5, ped: 0.12, blunt: 0.5 },
  round: { H: 0.66, W: 0.58, peak: 0.5, ped: 0.15, blunt: 0.8 },
  torpedo: { H: 0.33, W: 0.29, peak: 0.6, ped: 0.15, blunt: 0.25 },
  bulky: { H: 0.58, W: 0.5, peak: 0.72, ped: 0.14, blunt: 0.95 },
  disc: { H: 0.84, W: 0.12, peak: 0.5, ped: 0.14, blunt: 0.55 },
  box: { H: 0.48, W: 0.44, peak: 0.5, ped: 0.3, blunt: 0.92, square: true },
  mantle: { H: 0.34, W: 0.3, peak: 0.42, ped: 0.4, blunt: 0.85 },
  catfish: { H: 0.27, W: 0.36, peak: 0.78, ped: 0.18, blunt: 0.95 },
  sunfish: { H: 0.92, W: 0.2, peak: 0.55, ped: 0.62, blunt: 0.75 },
  stout: { H: 0.38, W: 0.32, peak: 0.5, ped: 0.13, blunt: 0.4 },
  flathead: { H: 0.3, W: 0.4, peak: 0.42, ped: 0.14, blunt: 0.97 },
};


/** Half-height of the body relative to its half-length (for collisions). */
export function bodyHalfHeight(look: Look) {
  return SHAPES[look.shape].H;
}

/** Where the 8 rings sit along the body (0 = tail, 1 = snout), and points per ring. */
export const RINGS = [0, 0.12, 0.26, 0.42, 0.58, 0.72, 0.84, 0.93];
export const SIDES = 8;

/** Body thickness (0..1) at position t along the body (0 = tail, 1 = snout). */
export function profile(s: ShapeParams, t: number) {
  if (t <= s.peak) {
    const u = t / s.peak;
    return s.ped + (1 - s.ped) * Math.sin((u * Math.PI) / 2);
  }
  const u = Math.min(1, (t - s.peak) / (1 - s.peak));
  const pointed = 1 - u;
  const round = Math.sqrt(Math.max(0, 1 - u * u));
  return pointed + (round - pointed) * s.blunt;
}

/** Build the body mesh, painting each triangle with the fish's pattern. */
export function buildBody(look: Look, s: ShapeParams) {
  const m = new Mesher();
  const rings: THREE.Vector3[][] = RINGS.map((t) => {
    const x = -1 + 2 * t;
    const f = profile(s, t);
    const ring: THREE.Vector3[] = [];
    for (let j = 0; j < SIDES; j++) {
      const th = (j / SIDES) * Math.PI * 2;
      let cy = Math.cos(th);
      let sz = Math.sin(th);
      if (s.square) {
        cy = Math.sign(cy) * Math.abs(cy) ** 0.3;
        sz = Math.sign(sz) * Math.abs(sz) ** 0.3;
      }
      ring.push(new THREE.Vector3(x, cy * s.H * f * (cy < 0 ? 0.95 : 1), sz * s.W * f));
    }
    return ring;
  });
  const hAt = (x: number) => s.H * profile(s, (x + 1) / 2);
  const face = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => {
    const cx = (a.x + b.x + c.x) / 3;
    const cy = (a.y + b.y + c.y) / 3;
    const cz = (a.z + b.z + c.z) / 3;
    m.tri(a, b, c, bodyColor(look, cx, cy, cz, hAt(cx)));
  };
  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < SIDES; j++) {
      const A = rings[i][j];
      const B = rings[i + 1][j];
      const Cc = rings[i + 1][(j + 1) % SIDES];
      const D = rings[i][(j + 1) % SIDES];
      face(A, Cc, B);
      face(A, D, Cc);
    }
  }
  const apex = new THREE.Vector3(1, -0.08 * s.H, 0);
  const last = rings[rings.length - 1];
  for (let j = 0; j < SIDES; j++) face(last[j], last[(j + 1) % SIDES], apex);
  const tailC = new THREE.Vector3(-1, 0, 0);
  for (let j = 0; j < SIDES; j++) face(rings[0][j], tailC, rings[0][(j + 1) % SIDES]);
  return m.build();
}
