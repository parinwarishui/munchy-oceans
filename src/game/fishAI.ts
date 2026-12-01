// =============================================================================
// How the computer-controlled fish think and move each frame: fleeing,
// hunting, schooling, swimming straight across, plus special traits
// (pufferfish puff up, cuttlefish squirt ink) and fish eating fish.
// =============================================================================

import * as THREE from 'three';
import type { Game } from './Game';
import { bites, canPlayerEat, clamp, hh, hl, isFrozen, mouthX, mouthY, resolveRocks } from './actors';
import { OFFSCREEN_CULL } from './constants';
import { spawnInk } from './hazards/ink';
import type { Npc } from './types';

/**
 * Nearest thing that could eat this fish (player or a bigger fish) within
 * range. With frontOnly, only things in front of its face count: anything
 * behind it (relative to where it is facing) goes unseen.
 */
export function threatTo(game: Game, f: Npc, range: number, frontOnly = false): THREE.Vector2 | null {
  let best: THREE.Vector2 | null = null;
  let bd = range * range;
  const p = game.player;
  const sees = (pos: THREE.Vector2) => !frontOnly || (pos.x - f.pos.x) * f.facing > 0;
  if (game.mode === 'play' && game.alive && p && canPlayerEat(game, f) && sees(p.pos)) {
    const d = f.pos.distanceToSquared(p.pos);
    if (d < bd) {
      bd = d;
      best = p.pos;
    }
  }
  for (const o of game.npcs) {
    if (o === f || o.dead || o.tier <= f.tier || !sees(o.pos)) continue;
    const d = f.pos.distanceToSquared(o.pos);
    if (d < bd) {
      bd = d;
      best = o.pos;
    }
  }
  return best;
}

/**
 * Pufferfish puff up briefly when something that could eat them comes close
 * in front of their face (a ~45 degree cone around where the model points).
 * Cuttlefish squirt an ink cloud and dart off. Returns true when the trait
 * took over movement this frame.
 */
export function updateTrait(game: Game, f: Npc, dt: number, hb: number) {
  const [, H] = game.level!.world;
  if (f.trait === 'puff') {
    f.puffT = Math.max(0, f.puffT - dt);
    if (f.puffT <= 0 && seesThreat(game, f, 1.4 + hl(f) * 1.6)) f.puffT = 1.3;
    const target = f.puffT > 0 ? 1 : 0;
    f.inflate += (target - f.inflate) * Math.min(1, dt * (target ? 8 : 3));
    return false;
  }
  // cuttlefish: ink then a short dart away
  f.inkCd = Math.max(0, f.inkCd - dt);
  const threat = threatTo(game, f, 3 + hl(f) * 2);
  if (threat && f.inkCd <= 0) {
    spawnInk(game, f);
    f.inkCd = 6 + game.rnd() * 3;
    f.jet = 0.7;
    f.jetDir.copy(f.pos).sub(threat).normalize();
    if (Math.abs(f.jetDir.x) < 0.3) f.jetDir.x = f.dir * 0.5;
    f.jetDir.normalize();
  }
  if (f.jet > 0) {
    f.jet -= dt;
    f.vel.lerp(f.jetDir.clone().multiplyScalar(f.speed * 3.2), Math.min(1, dt * 8));
    f.pos.addScaledVector(f.vel, dt);
    f.pos.y = clamp(f.pos.y, -H / 2 + hb, H / 2 - hb);
    resolveRocks(game, f);
    if (Math.abs(f.jetDir.x) > 0.2) f.facing = -Math.sign(f.jetDir.x);
    if (f.jet <= 0) f.dir = Math.sign(f.jetDir.x) || f.dir;
    return true;
  }
  return false;
}

/** A threat inside the puffer's forward vision cone (judged from the model's actual heading). */
export function seesThreat(game: Game, f: Npc, range: number) {
  const fx = Math.cos(f.yaw) >= 0 ? 1 : -1;
  const ok = (pos: THREE.Vector2) => {
    const dx = (pos.x - f.pos.x) * fx;
    const dy = Math.abs(pos.y - f.pos.y);
    return dx > 0 && dy < dx && Math.hypot(dx, dy) < range;
  };
  const p = game.player;
  if (game.mode === 'play' && game.alive && p && canPlayerEat(game, f) && ok(p.pos)) return true;
  for (const o of game.npcs) if (o !== f && !o.dead && o.tier > f.tier && ok(o.pos)) return true;
  return false;
}

export function updateNpcs(game: Game, dt: number) {
  const lvl = game.level!;
  const [W, H] = lvl.world;
  const p = game.player;
  const playerTarget = game.mode === 'play' && game.alive && p !== null;
  const desired = new THREE.Vector2();
  const tmp = new THREE.Vector2();

  for (const f of game.npcs) {
    if (f.dead) continue;
    f.mouth = Math.max(0, f.mouth - dt * 3);
    f.rest = Math.max(0, f.rest - dt);
    f.scale += (f.scaleTo - f.scale) * Math.min(1, dt * 3);
    if (f.exiting) {
      const sp = Math.max(f.speed * 2.2, 7);
      f.vel.lerp(desired.set(f.dir * sp, 0), Math.min(1, dt * 4));
      f.pos.addScaledVector(f.vel, dt);
      f.facing = f.dir;
      f.inflate = Math.max(0, f.inflate - dt * 3);
      if (Math.abs(f.pos.x - game.cam.x) > game.halfW + hl(f) * 2 + 1) f.dead = true;
      continue;
    }
    if (isFrozen(game, f)) {
      f.stun = Math.max(0, f.stun - dt);
      f.vel.multiplyScalar(Math.max(0, 1 - dt * 6));
      f.pos.addScaledVector(f.vel, dt);
      continue;
    }

    const hb = hh(f) + 0.15;
    // loony lure: chase the lure, then keep going off the map
    if (f.lured) {
      const L = game.lure;
      if (L) desired.set(L.pos.x - L.dir * (hl(f) * 1.05 + 0.9) - f.pos.x, L.pos.y - f.pos.y); // trail just behind it
      else desired.set(f.dir, 0);
      const sp = Math.min(7.5, Math.max(f.speed * 2, 5));
      desired.normalize().multiplyScalar(sp);
      // caught up with the lure: ease off instead of turning round
      if (L && desired.x * L.dir < 0) desired.x = L.dir * sp * 0.35;
      f.vel.lerp(desired, Math.min(1, dt * 3));
      f.pos.addScaledVector(f.vel, dt);
      f.pos.y = clamp(f.pos.y, -H / 2 + hb, H / 2 - hb);
      if (Math.abs(f.vel.x) > 0.2) f.facing = f.dir = Math.sign(f.vel.x);
      f.mouth = Math.max(f.mouth, 0.5);
      f.inflate = Math.max(0, f.inflate - dt * 2);
      if (Math.abs(f.pos.x) > W / 2 + 6 + hl(f) * 2.5) f.dead = true;
      continue;
    }
    if (f.trait && updateTrait(game, f, dt, hb)) continue;
    // clouded by ink: dash left or right for a moment, wobbling in small circles
    if (f.spook > 0) {
      f.spook -= dt;
      const w = game.time * 9 + f.phase;
      desired.set(f.dir * f.speed * 2.3 + Math.cos(w) * 2.2, Math.sin(w) * 2.2);
      f.vel.lerp(desired, Math.min(1, dt * 6));
      f.pos.addScaledVector(f.vel, dt);
      f.pos.y = clamp(f.pos.y, -H / 2 + hb, H / 2 - hb);
      resolveRocks(game, f);
      f.facing = f.dir;
      if (Math.abs(f.pos.x) > W / 2 + 8 + hl(f) * 2.5) f.dead = true;
      continue;
    }
    // mistook a piece of plastic for food: swim over and bite it (see hazards/plastic.ts)
    if (f.snack) {
      const s = f.snack;
      if (s.heldBy || s.cooldown > 0 || f.pos.distanceTo(s.pos) > 7) f.snack = null;
      else {
        desired.set(s.pos.x - mouthX(f), s.pos.y - mouthY(f)).normalize().multiplyScalar(f.speed * 1.1);
        f.vel.lerp(desired, Math.min(1, dt * 4));
        f.pos.addScaledVector(f.vel, dt);
        f.pos.y = clamp(f.pos.y, -H / 2 + hb, H / 2 - hb);
        resolveRocks(game, f);
        if (Math.abs(f.vel.x) > 0.2) f.facing = f.dir = Math.sign(f.vel.x);
        continue;
      }
    }
    if (f.apex || f.behavior === 'patrol') {
      // apex predators (and patrollers) come in and go straight across: no
      // chasing, no turning back, just a slight drift
      desired.set(f.dir * f.speed, Math.sin(game.time * 0.5 + f.phase) * 0.15);
      for (const o of game.rocks) {
        const ax = o.pos.x - f.pos.x;
        if (ax * f.dir < 0 || Math.abs(ax) > o.r + hl(f) + 2) continue;
        const ay = o.pos.y - f.pos.y;
        if (Math.abs(ay) < o.r + hh(f) + 0.3) desired.y += (ay > 0 ? -1 : 1) * f.speed * 0.6;
      }
      f.mouth = Math.max(f.mouth, f.apex ? 0.35 : 0);
      f.vel.lerp(desired, Math.min(1, dt * 2));
      f.pos.addScaledVector(f.vel, dt);
      f.pos.y = clamp(f.pos.y, -H / 2 + hb, H / 2 - hb);
      resolveRocks(game, f);
      f.facing = f.dir;
      if (Math.abs(f.pos.x) > W / 2 + 8 + hl(f) * 2.5) f.dead = true;
      continue;
    }
    f.retarget -= dt;
    if (f.retarget <= 0) {
      const d = f.sp ? f.sp.depth : ([0.1, 0.9] as [number, number]);
      f.targetY = -H / 2 + hb + (d[0] + game.rnd() * (d[1] - d[0])) * (H - 2 * hb);
      f.retarget = 3 + game.rnd() * 4;
      // occasionally turn around while inside the world (not for golden / hunters mid-chase)
      if (!f.golden && Math.abs(f.pos.x) < W / 2 - 4 && game.rnd() < 0.12) f.dir = -f.dir;
    }
    const wob = Math.sin(game.time * 0.9 + f.phase) * 0.35;
    desired.set(f.dir * f.speed, clamp((f.targetY - f.pos.y) * 0.6, -f.speed * 0.5, f.speed * 0.5) + wob);

    const dist = playerTarget ? f.pos.distanceTo(p!.pos) : Infinity;
    const edible = playerTarget && canPlayerEat(game, f);
    const dangerous = playerTarget && !edible && game.invuln <= 0;
    let chasing = false;

    if (edible && (f.behavior === 'flee' || f.behavior === 'school') && dist < 4.5 + hl(p!) * 2) {
      tmp.copy(f.pos).sub(p!.pos).normalize();
      desired.copy(tmp).multiplyScalar(f.speed * (f.golden ? 1.4 : 1.5));
      if (Math.abs(tmp.x) > 0.2) f.dir = Math.sign(tmp.x);
    } else if (f.behavior === 'school') {
      let n = 0;
      tmp.set(0, 0);
      for (const o of game.npcs) {
        if (o === f || o.group !== f.group || o.dead) continue;
        const d2 = f.pos.distanceToSquared(o.pos);
        if (d2 < 16) {
          tmp.add(o.pos);
          n++;
          if (d2 < hl(f) * hl(f) * 1.5) desired.addScaledVector(f.pos.clone().sub(o.pos).normalize(), f.speed * 0.6);
        }
      }
      if (n) desired.addScaledVector(tmp.divideScalar(n).sub(f.pos).clampLength(0, 1), f.speed * 0.4);
    }

    // hunters may chase the player if they can eat them. It is not automatic:
    // every few seconds a hunter decides whether it is interested (more likely
    // when you're close), it aims at where you were a moment ago plus some
    // error, swims in surges rather than at a constant speed, turns slowly
    // enough that a sharp dodge makes it overshoot, and gives up after a while.
    const range = 4.5 + hl(f) * 1.8;
    const huntsPlayer = f.behavior === 'hunt' && dangerous && f.rest <= 0 && dist < range;
    if (!huntsPlayer) f.keen = false;
    else {
      f.think -= dt;
      if (f.think <= 0) {
        const close = 1 - dist / range; // 0 at the edge of its range, 1 on top of you
        f.keen = game.rnd() < 0.35 + close * 0.5;
        f.think = 1 + game.rnd() * 1.8;
        if (f.keen) f.aimT = 0.25 + game.rnd() * 0.4; // a short "noticed you" delay before the first lunge
      }
    }
    if (huntsPlayer && f.keen) {
      chasing = true;
      f.aimT -= dt;
      if (f.aimT <= 0) {
        const err = 0.6 + hl(p!) * 1.2;
        f.aim.set(
          p!.pos.x + p!.vel.x * game.rnd() * 0.5 + (game.rnd() - 0.5) * err,
          p!.pos.y + p!.vel.y * game.rnd() * 0.5 + (game.rnd() - 0.5) * err,
        );
        f.aimT = 0.35 + game.rnd() * 0.5;
      }
      tmp.copy(f.aim).sub(f.pos);
      if (tmp.lengthSq() < 0.25) tmp.copy(p!.pos).sub(f.pos); // reached its aim point: look again
      tmp.normalize();
      const surge = 0.95 + 0.45 * Math.max(0, Math.sin(game.time * 3.6 + f.phase * 7)); // lunge, coast, lunge
      desired.copy(tmp).multiplyScalar(f.speed * surge);
      if (Math.abs(tmp.x) > 0.25) f.dir = Math.sign(tmp.x);
      if (f.chase === 0) f.giveUp = 2.5 + game.rnd() * 2.5;
      f.chase += dt;
      if (f.chase > f.giveUp) {
        f.rest = 2.5 + game.rnd() * 3.5;
        f.chase = 0;
        f.keen = false;
        if (game.rnd() < 0.5) f.dir = -f.dir; // sometimes it just turns away
      }
    } else if (f.behavior === 'hunt' && f.rest <= 0) {
      // otherwise snack on smaller fish nearby
      let best: Npc | null = null;
      let bd = (3 + hl(f) * 1.5) ** 2;
      for (const o of game.npcs) {
        if (o === f || o.dead || o.tier >= f.tier) continue;
        const d2 = f.pos.distanceToSquared(o.pos);
        if (d2 < bd && (o.pos.x - f.pos.x) * f.dir > -1) {
          bd = d2;
          best = o;
        }
      }
      if (best) {
        chasing = true;
        desired.copy(best.pos).sub(f.pos).normalize().multiplyScalar(f.speed * 1.15);
      }
      f.chase = Math.max(0, f.chase - dt);
    }
    if (chasing) f.mouth = Math.max(f.mouth, 0.6);

    // steer around rocks ahead
    for (const o of game.rocks) {
      const ax = o.pos.x - f.pos.x;
      if (ax * Math.sign(desired.x || f.dir) < 0 || Math.abs(ax) > o.r + 3) continue;
      const ay = o.pos.y - f.pos.y;
      if (Math.abs(ay) < o.r + hh(f) + 0.4) desired.y += (ay > 0 ? -1 : 1) * f.speed * 0.9;
    }

    if (!chasing) {
      for (const m of game.mines) {
        if (m.state === 'air') continue;
        const ax = m.pos.x - f.pos.x;
        if (ax * Math.sign(desired.x || f.dir) < 0 || Math.abs(ax) > m.r + hl(f) + 2.5) continue;
        const ay = m.pos.y - f.pos.y;
        if (Math.abs(ay) < m.r + hh(f) + 0.6) desired.y += (ay > 0 ? -1 : 1) * f.speed * 0.8;
      }
    }
    if (f.inflate > 0.05) desired.multiplyScalar(1 - 0.7 * f.inflate); // puffed up = slow
    f.vel.lerp(desired, Math.min(1, dt * (chasing ? (f.keen ? 2 : 3) : 2.2)));
    f.pos.addScaledVector(f.vel, dt);
    f.pos.y = clamp(f.pos.y, -H / 2 + hb, H / 2 - hb);
    resolveRocks(game, f);
    // a puffed-up puffer keeps facing the same way (it can't turn while inflated)
    if (Math.abs(f.vel.x) > 0.2 && f.inflate < 0.3) f.facing = Math.sign(f.vel.x);

    // leave the world / far off-screen
    const out = Math.abs(f.pos.x) > W / 2 + 6 + hl(f) * 2.5;
    const awayFromView = (f.pos.x - game.cam.x) * f.vel.x > 0 && Math.abs(f.pos.x - game.cam.x) > game.halfW + OFFSCREEN_CULL;
    if (out || awayFromView) f.dead = true;
  }
}

/** AI fish eat smaller AI fish their mouth touches. */
export function npcEats(game: Game) {
  for (const a of game.npcs) {
    if (a.dead || a.tier <= 1 || isFrozen(game, a)) continue;
    for (const b of game.npcs) {
      if (b === a || b.dead || b.tier >= a.tier || b.golden) continue;
      if (Math.abs(a.pos.x - b.pos.x) > hl(a) * 2 + hl(b)) continue;
      if (bites(game, a, b)) {
        if (b.inflate > 0.5) {
          // bit a puffed-up pufferfish: bounce off, stunned (same as your fish)
          a.stun = 1.3;
          a.vel.copy(a.pos.clone().sub(b.pos).normalize().multiplyScalar(5));
          game.sparksFx.burst(mouthX(a), mouthY(a), a.z, 6, 1.5, 0.4);
          continue;
        }
        b.dead = true;
        a.mouth = 1;
        game.bubblesFx.burst(b.pos.x, b.pos.y, b.z, 5, 1.5);
      }
    }
  }
}
