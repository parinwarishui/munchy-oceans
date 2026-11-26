// =============================================================================
// FINS AND TAILS: flat low-poly polygons stuck onto the body.
//
// Coordinates are in "body units": x runs from -1 (tail) to +1 (snout), and
// top(x) / bot(x) give the body's upper and lower edge at that x.
// The `switch` statements pick a fin layout by name (see DorsalKind and
// TailKind in types.ts). Body-hugging extras (lionfish spines, tuna finlets,
// pufferfish spikes) are drawn here too because they sit on the body edge.
// =============================================================================

import * as THREE from 'three';
import type { Look } from './types';
import { Mesher, hash3, type V2 } from './mesh';
import { RINGS, profile, type ShapeParams } from './shapes';

/** Vary a fin colour a little per triangle so fins look faceted. */
function finShade(base: THREE.Color, i: number) {
  return base.clone().multiplyScalar(0.88 + hash3(i, i * 0.3, 1.7) * 0.24);
}

/** Dorsal fin (top), anal fin (bottom) and the body-edge extras. */
export function buildFins(look: Look, s: ShapeParams) {
  const m = new Mesher();
  const fin = new THREE.Color(look.fin);
  const acc = new THREE.Color(look.accent);
  const top = (x: number) => s.H * profile(s, (x + 1) / 2) - 0.015;
  const bot = (x: number) => -top(x) * 0.95;
  const wAt = (x: number) => s.W * profile(s, (x + 1) / 2);
  let i = 0;
  const t2 = (a: V2, b: V2, c: V2, col = fin) => m.tri2(a, b, c, 0, finShade(col, i++));

  switch (look.dorsal) {
    case 'low':
      t2([0.25, top(0.25)], [-0.3, top(-0.3)], [-0.15, top(-0.1) + 0.5 * s.H]);
      break;
    case 'double':
      t2([0.35, top(0.35)], [0.0, top(0)], [0.12, top(0.15) + 0.55 * s.H]);
      t2([-0.15, top(-0.15)], [-0.6, top(-0.6)], [-0.45, top(-0.4) + 0.4 * s.H]);
      break;
    case 'spiky':
      for (let k = 0; k < 6; k++) {
        const x0 = 0.5 - k * 0.17;
        const x1 = x0 - 0.17;
        t2([x0, top(x0)], [x1, top(x1)], [x0 - 0.05, top(x0) + (0.55 - k * 0.05) * s.H]);
      }
      t2([-0.52, top(-0.52)], [-0.8, top(-0.8)], [-0.62, top(-0.6) + 0.45 * s.H]);
      break;
    case 'tall':
      t2([0.3, top(0.3)], [-0.55, top(-0.55)], [-1.1, top(0) + 0.8 * s.H]);
      break;
    case 'shark':
      t2([0.3, top(0.3)], [-0.15, top(-0.15)], [-0.2, top(0.05) + 1.7 * s.H]);
      t2([-0.6, top(-0.6)], [-0.78, top(-0.78)], [-0.8, top(-0.7) + 0.5 * s.H]);
      break;
    case 'sail': {
      const p0: V2 = [0.55, top(0.55)];
      const p1: V2 = [0.32, top(0.32) + 2.2 * s.H];
      const p2: V2 = [-0.3, top(-0.3) + 1.2 * s.H];
      const p3: V2 = [-0.6, top(-0.6)];
      t2(p0, p1, p2);
      t2(p0, p2, p3);
      break;
    }
    case 'long': {
      const p0: V2 = [0.45, top(0.45)];
      const p1: V2 = [0.25, top(0.25) + 0.35 * s.H];
      const p2: V2 = [-0.62, top(-0.6) + 0.4 * s.H];
      const p3: V2 = [-0.8, top(-0.8)];
      t2(p0, p1, p2);
      t2(p0, p2, p3);
      break;
    }
    case 'skirt': {
      // cuttlefish: a frilly fin all along the top and bottom of the mantle
      for (let k = 0; k < 12; k++) {
        const x0 = 0.75 - k * 0.15;
        const x1 = x0 - 0.15;
        const hh = 0.1 + 0.05 * Math.sin(k * 1.3);
        t2([x0, top(x0) - 0.02], [x1, top(x1) - 0.02], [(x0 + x1) / 2, top((x0 + x1) / 2) + hh]);
        t2([x0, bot(x0) + 0.02], [x1, bot(x1) + 0.02], [(x0 + x1) / 2, bot((x0 + x1) / 2) - hh]);
      }
      break;
    }
    case 'triple':
      for (const [x0, w, hgt] of [
        [0.45, 0.28, 0.45],
        [0.05, 0.32, 0.42],
        [-0.35, 0.3, 0.38],
      ] as const)
        t2([x0, top(x0)], [x0 - w, top(x0 - w)], [x0 - w * 0.35, top(x0 - w / 2) + hgt * s.H]);
      break;
    case 'filament':
      for (let k = 0; k < 6; k++) {
        const x = 0.4 - k * 0.12;
        t2([x + 0.04, top(x)], [x - 0.04, top(x)], [x - 0.35, top(x) + (0.9 - k * 0.08) * s.H]);
      }
      t2([-0.3, top(-0.3)], [-0.8, top(-0.8)], [-0.6, top(-0.55) + 0.35 * s.H]);
      break;
    case 'mola':
      t2([-0.25, top(-0.25)], [-0.75, top(-0.75)], [-0.7, top(-0.5) + 1.0 * s.H]);
      break;
    case 'none':
      break;
  }

  if (look.anal) {
    if (look.dorsal === 'tall') t2([0.15, bot(0.15)], [-0.55, bot(-0.55)], [-1.1, bot(0) - 0.8 * s.H]);
    else if (look.dorsal === 'mola') t2([-0.25, bot(-0.25)], [-0.75, bot(-0.75)], [-0.7, bot(-0.5) - 1.0 * s.H]);
    else if (look.dorsal === 'filament') t2([0.1, bot(0.1)], [-0.75, bot(-0.75)], [-0.55, bot(-0.4) - 0.4 * s.H]);
    else if (look.dorsal === 'long' || look.dorsal === 'sail')
      t2([0.0, bot(0)], [-0.75, bot(-0.75)], [-0.6, bot(-0.5) - 0.38 * s.H]);
    else t2([-0.1, bot(-0.1)], [-0.6, bot(-0.6)], [-0.5, bot(-0.4) - 0.4 * s.H]);
  }

  const extras = look.extras ?? [];
  if (extras.includes('spines')) {
    // lionfish rays: long striped spines from the back and the chest
    for (let k = 0; k < 7; k++) {
      const x = 0.45 - k * 0.15;
      const tip: V2 = [x - 0.35, top(x) + (1.3 - k * 0.08) * s.H];
      t2([x + 0.03, top(x)], [x - 0.03, top(x)], tip, k % 2 ? acc : fin);
    }
    for (let k = 0; k < 5; k++) {
      const a = -0.5 - k * 0.28;
      const r = 0.75 + k * 0.08;
      for (const z of [-1, 1]) {
        m.tri(
          new THREE.Vector3(0.35, -0.1 * s.H, z * wAt(0.35)),
          new THREE.Vector3(0.28, -0.15 * s.H, z * wAt(0.35)),
          new THREE.Vector3(0.3 + Math.cos(a) * r, Math.sin(a) * r * 0.9, z * (wAt(0.35) + 0.15)),
          finShade(k % 2 ? acc : fin, i++),
        );
      }
    }
  }
  if (extras.includes('finlets')) {
    for (let k = 0; k < 4; k++) {
      const x = -0.5 - k * 0.11;
      t2([x, top(x)], [x - 0.07, top(x - 0.07)], [x - 0.09, top(x) + 0.12], fin);
      t2([x, bot(x)], [x - 0.07, bot(x - 0.07)], [x - 0.09, bot(x) - 0.12], fin);
    }
  }
  if (extras.includes('puffSpikes')) {
    const sp = new THREE.Color(look.belly).multiplyScalar(0.9);
    for (let ri = 2; ri < RINGS.length - 1; ri++) {
      const x = -1 + 2 * RINGS[ri];
      const f = profile(s, RINGS[ri]);
      for (let j = 0; j < 12; j++) {
        if ((j + ri) % 2) continue;
        const th = (j / 12) * Math.PI * 2 + ri * 0.3;
        const n = new THREE.Vector3(0, Math.cos(th), Math.sin(th));
        const p = new THREE.Vector3(x, n.y * s.H * f, n.z * s.W * f);
        const tip = p.clone().addScaledVector(n, 0.16);
        m.tri(p.clone().add(new THREE.Vector3(0.05, 0, 0)), p.clone().add(new THREE.Vector3(-0.05, 0, 0)), tip, sp);
      }
    }
  }
  return m.build();
}

/** The tail fin. */
export function buildTail(look: Look, s: ShapeParams) {
  const m = new Mesher();
  const fin = new THREE.Color(look.fin);
  const b = Math.max(0.04, s.H * s.ped * 0.9);
  const th = Math.max(s.H * 0.95, 0.28);
  let i = 0;
  const t2 = (p: V2, q: V2, r: V2) => m.tri2(p, q, r, 0, finShade(fin, i++));
  const L = { fork: 0.6, round: 0.45, fan: 0.5, crescent: 0.65, shark: 0.75, none: 0, clavus: 0.22 }[look.tail];
  switch (look.tail) {
    case 'fork':
      t2([0.05, b], [-L, 0.95 * th], [-0.5 * L, 0]);
      t2([0.05, -b], [-0.5 * L, 0], [-L, -0.95 * th]);
      t2([0.05, b], [-0.5 * L, 0], [0.05, -b]);
      break;
    case 'crescent':
      t2([0.05, b], [-0.85 * L, 1.15 * th], [-0.3 * L, 0]);
      t2([0.05, -b], [-0.3 * L, 0], [-0.85 * L, -1.15 * th]);
      t2([0.05, b], [-0.3 * L, 0], [0.05, -b]);
      break;
    case 'shark':
      t2([0.05, b], [-1.1 * L, 1.3 * th], [-0.35 * L, 0.05]);
      t2([0.05, -b], [-0.35 * L, 0.05], [-0.6 * L, -0.75 * th]);
      t2([0.05, b], [-0.35 * L, 0.05], [0.05, -b]);
      break;
    case 'fan':
      t2([0.05, b], [-L, th], [-L * 1.05, -th]);
      t2([0.05, b], [-L * 1.05, -th], [0.05, -b]);
      break;
    case 'none':
      break;
    case 'clavus': {
      // sunfish: a short scalloped frill instead of a tail
      const n = 6;
      for (let k = 0; k < n; k++) {
        const y0 = -th * 0.9 + (k * 1.8 * th) / n;
        const y1 = y0 + (1.8 * th) / n;
        t2([0.05, y0], [0.05, y1], [-L * (0.7 + 0.3 * Math.sin(k * 2)), (y0 + y1) / 2]);
      }
      break;
    }
    case 'round': {
      const pts: V2[] = [];
      for (let k = 0; k <= 6; k++) {
        const a = THREE.MathUtils.degToRad(130 + (k / 6) * 100);
        pts.push([Math.cos(a) * L, (Math.sin(a) / Math.sin(THREE.MathUtils.degToRad(130))) * th * 0.85]);
      }
      t2([0.05, b], [0, 0], pts[0]);
      for (let k = 0; k < 6; k++) t2([0, 0], pts[k], pts[k + 1]);
      t2([0.05, -b], pts[6], [0, 0]);
      break;
    }
  }
  return m.build();
}

/** The small side fins (pectorals) that flap. */
export function buildPectoral(look: Look, s: ShapeParams) {
  const m = new Mesher();
  const k = Math.max(0.6, s.H * 1.5);
  m.tri2([0, 0], [-0.34 * k, 0.05 * k], [-0.27 * k, -0.17 * k], 0, new THREE.Color(look.fin));
  return m.build();
}
