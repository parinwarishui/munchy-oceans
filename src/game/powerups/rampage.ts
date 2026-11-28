// =============================================================================
// First fury: everything freezes, your fish dashes around the screen eating
// every fish it can, then swims back to where it started.
// =============================================================================

import * as THREE from 'three';
import type { Game } from '../Game';
import { canPlayerEat, clamp, hh, hl, mouthR } from '../actors';
import { takePearl } from '../hazards/seabed';
import { eat } from '../player';
import { collectBubble } from './bubbles';
import type { RampageTarget } from '../types';
import { eatPlankton } from '../plankton';

/** First fury: everything freezes, you dash round the screen eating every fish
 * you can eat plus bubbles and pearls, then swim back to where you started. */
export function startRampage(game: Game) {
  const p = game.player;
  if (!p || !game.alive || game.ending) return;
  const inView = (x: number, y: number) =>
    Math.abs(x - game.cam.x) < game.halfW - 0.3 && Math.abs(y - game.cam.y) < game.halfH - 0.3;
  const pool: RampageTarget[] = [];
  for (const f of game.npcs) if (!f.dead && !f.lured && canPlayerEat(game, f) && inView(f.pos.x, f.pos.y)) pool.push({ kind: 'fish', f });
  for (const b of game.bubbles) if (!b.dead && b.kind !== 'rampage' && inView(b.pos.x, b.pos.y)) pool.push({ kind: 'bubble', b });
  for (const o of game.oysters) if (o.pearl && inView(o.x, o.y + 0.25)) pool.push({ kind: 'pearl', o });
  for (const p of game.plankton) if (inView(p.pos.x, p.pos.y)) pool.push({ kind: 'plankton', p, gen: p.gen });
  // nearest-neighbour tour from where you are
  const queue: RampageTarget[] = [];
  const at = p.pos.clone();
  while (pool.length) {
    let bi = 0;
    let bd = Infinity;
    pool.forEach((t, i) => {
      const q = targetPos(t);
      const d = (q.x - at.x) ** 2 + (q.y - at.y) ** 2;
      if (d < bd) {
        bd = d;
        bi = i;
      }
    });
    const [t] = pool.splice(bi, 1);
    queue.push(t);
    at.copy(targetPos(t));
  }
  game.rampage = { origin: p.pos.clone(), queue, t: 0, total: 0, back: queue.length === 0 };
  game.inked = 0;
  p.stun = 0;
  game.hud.banner('FIRST FURY!', 'frenzy');
}

export function targetPos(t: RampageTarget) {
  if (t.kind === 'fish') return t.f.pos;
  if (t.kind === 'bubble') return t.b.pos;
  if (t.kind === 'plankton') return t.p.pos;
  return new THREE.Vector2(t.o.x, t.o.y + 0.25);
}

export function targetAlive(t: RampageTarget) {
  if (t.kind === 'fish') return !t.f.dead;
  if (t.kind === 'bubble') return !t.b.dead;
  if (t.kind === 'plankton') return t.p.gen === t.gen;
  return t.o.pearl !== null;
}

export function updateRampage(game: Game, dt: number) {
  const r = game.rampage!;
  const p = game.player!;
  const [W, H] = game.level!.world;
  if (game.ending) {
    game.rampage = null;
    return;
  }
  r.total += dt;
  r.t += dt;
  while (!r.back && r.queue.length && !targetAlive(r.queue[0])) {
    r.queue.shift();
    r.t = 0;
  }
  if (!r.back && (r.queue.length === 0 || r.total > 9)) r.back = true;

  const goal = r.back ? r.origin : targetPos(r.queue[0]);
  const L = hl(p);
  if (Math.abs(goal.x - p.pos.x) > L * 0.4) p.facing = Math.sign(goal.x - p.pos.x);
  // aim the mouth at targets, the body at home
  const bx = r.back ? goal.x : goal.x - p.facing * L * 0.78;
  const by = goal.y;
  const dx = bx - p.pos.x;
  const dy = by - p.pos.y;
  const d = Math.hypot(dx, dy);
  const speed = 34;
  const step = Math.min(d, speed * dt);
  if (d > 1e-4) {
    p.vel.set((dx / d) * speed, (dy / d) * speed);
    p.pos.x += (dx / d) * step;
    p.pos.y += (dy / d) * step;
  }
  // the camera holds still, so the dash stays on screen
  p.pos.x = clamp(p.pos.x, Math.max(-W / 2 + L, game.cam.x - game.halfW + L * 0.5), Math.min(W / 2 - L, game.cam.x + game.halfW - L * 0.5));
  p.pos.y = clamp(p.pos.y, Math.max(-H / 2 + hh(p) + 0.1, game.cam.y - game.halfH + hh(p)), Math.min(H / 2 - hh(p) - 0.1, game.cam.y + game.halfH - hh(p)));
  p.mouth = Math.max(p.mouth, 0.6);
  game.bubblesFx.burst(p.pos.x - p.facing * L, p.pos.y, p.z, 1, 0.8, 0.35);

  if (r.back) {
    if (d < 0.25) {
      game.rampage = null;
      p.vel.set(0, 0);
      game.invuln = Math.max(game.invuln, 1);
      game.stunAll = Math.max(game.stunAll, 2); // everyone left is dazed
    }
    return;
  }
  if (d < 0.35 + mouthR(game, p) * 0.5 || r.t > 0.9) {
    const t = r.queue.shift()!;
    r.t = 0;
    game.shake = Math.max(game.shake, 0.35);
    if (t.kind === 'fish') eat(game, t.f);
    else if (t.kind === 'plankton') eatPlankton(game, t.p);
    else if (t.kind === 'bubble') {
      t.b.dead = true;
      collectBubble(game, t.b.kind, t.b.pos);
    } else takePearl(game, t.o);
  }
}
