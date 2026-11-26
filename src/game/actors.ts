// =============================================================================
// Helpers for any fish, the player's or not: building one, measuring it
// (half-length, half-height, where the mouth is), and the simple rules
// "can A bite B", "is it frozen", "can the player eat it".
// =============================================================================

import * as THREE from 'three';
import { bodyHalfHeight, createFish, lookMetrics } from '../fish/model';
import type { Look } from '../fish/types';
import type { Game } from './Game';
import type { Actor, Npc } from './types';

/** Body half-length in world units. */
export const hl = (a: Actor) => a.size * a.k * a.scale * (1 + 0.25 * a.inflate);

/** Body half-height in world units. */
export const hh = (a: Actor) => a.size * a.k * a.scale * a.h * (1 + 0.8 * a.inflate);

export const clamp = THREE.MathUtils.clamp;

export function makeActor(game: Game, look: Look, key: string, size: number, tier: number, speed: number, ownMats = false): Actor {
  const parts = createFish(key, look, ownMats);
  game.dyn.add(parts.root);
  return {
    parts,
    look,
    h: bodyHalfHeight(look),
    k: lookMetrics(key, look).k,
    pos: new THREE.Vector2(),
    vel: new THREE.Vector2(),
    size,
    tier,
    speed,
    facing: 1,
    yaw: 0,
    phase: game.rnd() * 6.28,
    mouth: 0,
    stun: 0,
    z: (game.rnd() - 0.5) * 0.9,
    stars: null,
    inflate: 0,
    scale: 1,
    scaleTo: 1,
  };
}

export function resolveRocks(game: Game, f: Actor) {
  const rr = Math.max(hh(f), hl(f) * 0.32);
  for (const o of game.rocks) {
    const dx = f.pos.x - o.pos.x;
    const dy = f.pos.y - o.pos.y;
    const min = o.r + rr;
    const d2 = dx * dx + dy * dy;
    if (d2 >= min * min) continue;
    const d = Math.sqrt(d2) || 0.001;
    const nx = dx / d;
    const ny = dy / d;
    f.pos.set(o.pos.x + nx * min, o.pos.y + ny * min);
    const vn = f.vel.x * nx + f.vel.y * ny;
    if (vn < 0) f.vel.set(f.vel.x - vn * nx, f.vel.y - vn * ny);
  }
}

/** Distance from a point to the fish's body capsule surface (negative = inside). */
export function bodyDist(px: number, py: number, f: Actor) {
  const r = Math.max(hh(f) * 0.95, hl(f) * 0.22);
  const half = Math.max(0, hl(f) * 0.85 - r);
  const cx = clamp(px - f.pos.x, -half, half);
  return Math.hypot(px - f.pos.x - cx, py - f.pos.y) - r;
}

export function mouthX(f: Actor) {
  return f.pos.x + f.facing * hl(f) * 0.78;
}

export function mouthY(f: Actor) {
  return f.pos.y - hh(f) * 0.05;
}

export function mouthR(game: Game, f: Actor) {
  const base = Math.max(hh(f) * 0.8, hl(f) * 0.32);
  return f === game.player ? base * game.level!.player.bite : base;
}

export function bites(game: Game, eater: Actor, prey: Actor, scale = 1) {
  return bodyDist(mouthX(eater), mouthY(eater), prey) < mouthR(game, eater) * scale;
}

export function isFrozen(game: Game, f: Npc) {
  return game.rampage !== null || (game.stunAll > 0 && !f.golden) || f.stun > 0;
}

export function canPlayerEat(game: Game, f: Npc) {
  return f.golden || game.fury > 0 || f.tier <= game.playerTier;
}
