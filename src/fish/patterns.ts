// =============================================================================
// PATTERNS: how a fish's four palette colours are laid out on its body.
//
// The body is made of small triangles. For every triangle the model builder
// asks "what colour is this spot?" and we answer here. A pattern is just a
// small function that gets the spot's position and returns a colour.
//
// Position values you can use inside a pattern:
//   x  - along the body: -1 = tail end, +1 = snout
//   yl - up/down, scaled to the body: -1 = belly edge, 0 = middle, +1 = back
//   h  - a random number 0..1 that is fixed for that spot (for spots/mottling)
//
// To ADD A PATTERN: add its name to PatternKind in types.ts, then add a
// function to PATTERNS below. TypeScript will tell you if one is missing.
// =============================================================================

import * as THREE from 'three';
import type { Look, PatternKind } from './types';
import { hash3 } from './mesh';

/** The colours and position handed to each pattern function. */
interface Spot {
  base: THREE.Color;
  belly: THREE.Color;
  accent: THREE.Color;
  fin: THREE.Color;
  x: number;
  yl: number;
  h: number;
  stripes?: number;
}

/**
 * A pattern returns the colour for one spot. Set `keepBelly` when the pattern
 * paints the belly itself; otherwise the lower body is blended toward the
 * belly colour afterwards.
 */
type PatternFn = (p: Spot) => { color: THREE.Color; keepBelly?: boolean };

const PATTERNS: Record<PatternKind, PatternFn> = {
  plain: (p) => ({ color: p.base }),

  stripeH: (p) => ({
    color: p.yl > 0.3 ? p.base : p.yl > 0.08 ? p.accent : p.belly,
    keepBelly: true,
  }),

  stripesV: (p) => {
    const n = p.stripes ?? 3;
    if (n <= 3) {
      // three clownfish bars at fixed places
      for (const cx of [0.55, 0.0, -0.55]) if (Math.abs(p.x - cx) < 0.12) return { color: p.accent };
      return { color: p.base };
    }
    // many thin bars on the upper body
    return { color: p.yl > -0.2 && Math.sin(p.x * n * Math.PI) > 0.55 ? p.accent : p.base };
  },

  bands: (p) => {
    const n = p.stripes ?? 5;
    const band = Math.floor(((p.x + 1) / 2) * n);
    return { color: band % 2 === 1 ? p.accent : p.base };
  },

  spots: (p) => ({ color: p.h < 0.3 && p.yl > -0.45 ? p.accent : p.base }),

  saddle: (p) => ({ color: p.yl > -0.25 && Math.sin(p.x * 7.5 + 0.5) > 0.3 ? p.accent : p.base }),

  leopard: (p) => {
    const saddle = p.yl > 0.1 && Math.sin(p.x * 8 + 0.5) > 0.6;
    const spot = p.yl > -0.35 && p.h < 0.16;
    return { color: saddle || spot ? p.accent : p.base };
  },

  gradient: (p) => {
    if (p.x < -0.5) return { color: p.accent };
    if (p.yl > 0.15 && p.yl < 0.6 && p.x > -0.45 && p.x < 0.45) return { color: p.fin };
    return { color: p.base };
  },

  scales: (p) => {
    if (p.h < 0.25) return { color: p.accent };
    if (p.h < 0.5) return { color: p.base.clone().offsetHSL(0, 0, 0.08) };
    return { color: p.base };
  },

  tiger: (p) => ({ color: Math.sin(p.x * 14 + p.yl * 1.5) > 0.15 ? p.accent : p.base }),

  orca: (p) => {
    if (p.x > 0.35 && p.x < 0.7 && p.yl > 0.0 && p.yl < 0.5) return { color: p.accent, keepBelly: true }; // eye patch
    return { color: p.yl < -0.15 && p.x > -0.75 ? p.belly : p.base, keepBelly: true };
  },

  eyespot: (p) => {
    if (p.x > 0.48 && p.x < 0.66) return { color: p.accent }; // bar through the eye
    if (Math.hypot(p.x + 0.5, p.yl - 0.4) < 0.17) return { color: p.accent }; // fake eye
    return { color: p.base };
  },

  zebra: (p) => ({ color: p.yl > -0.3 && Math.sin(p.x * 16 + p.yl * 2.5) > 0.25 ? p.accent : p.base }),

  mottle: (p) => {
    if (Math.abs(p.yl - 0.12) < 0.07) return { color: p.belly.clone().lerp(p.base, 0.3) }; // lateral line
    if (p.h < 0.32) return { color: p.base.clone().lerp(p.accent, 0.65) };
    return { color: p.base };
  },

  dory: (p) => {
    const d = Math.hypot(p.x - 0.02, p.yl * 0.9);
    if (d < 0.15) return { color: p.accent };
    if (d < 0.22) return { color: new THREE.Color('#efe3a6') };
    return { color: p.base };
  },

  rainbow: (p) => {
    if (p.x > 0.55 && p.yl > -0.2) return { color: p.base.clone().offsetHSL(0.05, 0, 0.05), keepBelly: true };
    return { color: p.yl > 0.3 ? p.base : p.yl > -0.08 ? p.accent : p.belly, keepBelly: true };
  },

  photophore: (p) => {
    const bellyDots = p.yl < -0.25 && p.yl > -0.62 && Math.sin(p.x * 22) > 0.55;
    const sideDots = Math.abs(p.yl + 0.05) < 0.08 && Math.sin(p.x * 15) > 0.7;
    return { color: bellyDots || sideDots ? p.accent : p.base };
  },

  toxic: (p) => {
    if (p.h < 0.22) return { color: p.accent };
    if (p.h < 0.32) return { color: p.base.clone().lerp(p.accent, 0.4) };
    return { color: p.base };
  },

  whale: (p) => {
    // pale spots scattered over the back and sides
    return { color: p.yl > -0.4 && p.h < 0.42 ? p.accent : p.base };
  },
};

/**
 * Colour of one body triangle.
 * x, y, z: the triangle's centre on the body; localH: body half-height at that x.
 */
export function bodyColor(look: Look, x: number, y: number, z: number, localH: number) {
  const spot: Spot = {
    base: new THREE.Color(look.base),
    belly: new THREE.Color(look.belly),
    accent: new THREE.Color(look.accent),
    fin: new THREE.Color(look.fin),
    x,
    yl: localH > 0.001 ? THREE.MathUtils.clamp(y / localH, -1, 1) : 0,
    h: hash3(x, y, z),
    stripes: look.stripes,
  };
  const { color, keepBelly } = PATTERNS[look.pattern](spot);
  const c = color.clone();
  if (!keepBelly && spot.yl < -0.45) c.lerp(spot.belly, 0.85); // pale underside
  if (spot.yl > 0.7) c.multiplyScalar(0.85); // slightly darker back
  c.multiplyScalar(0.92 + spot.h * 0.16); // tiny random shading per facet
  return c;
}
