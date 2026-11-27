// =============================================================================
// Cuttlefish ink clouds: fish that touch one dash away; your fish wobbles.
// =============================================================================

import * as THREE from 'three';
import type { Game } from '../Game';
import { bodyDist } from '../actors';
import { popup } from '../camera';
import type { InkCloud, Npc } from '../types';
import { dotTexture } from '../../world/textures';

export const inkMat = new THREE.SpriteMaterial({ map: dotTexture, color: 0x140c18, transparent: true, opacity: 0.9, depthWrite: false });

export function spawnInk(game: Game, f: Npc) {
  const puffs: THREE.Sprite[] = [];
  for (let i = 0; i < 8; i++) {
    const sp = new THREE.Sprite(inkMat.clone());
    sp.position.set(f.pos.x + (game.rnd() - 0.5) * 1.2, f.pos.y + (game.rnd() - 0.5) * 1.0, 0.9 + game.rnd() * 0.2);
    sp.scale.setScalar(0.4);
    game.dyn.add(sp);
    puffs.push(sp);
  }
  game.inks.push({ puffs, pos: f.pos.clone(), owner: f, t: 0, life: 4.5 });
  game.bubblesFx.burst(f.pos.x, f.pos.y, 0.5, 6, 1.5);
}

export function inkRadius(c: InkCloud) {
  return (0.4 + Math.min(1, c.t * 1.5) * 2.2) * (c.t > c.life * 0.7 ? 1 - (c.t / c.life - 0.7) / 0.3 : 1);
}

/**
 * Ink clouds: any other fish that touches one dashes off left or right; the
 * player who swims into one gets shaken and pushed round in small circles
 * (you can still steer).
 */
export function updateInk(game: Game, dt: number) {
  const p = game.player;
  for (const c of game.inks) {
    c.t += dt;
    const k = c.t / c.life;
    c.pos.y += dt * 0.15;
    c.puffs.forEach((sp, i) => {
      sp.scale.setScalar(0.4 + Math.min(1, c.t * 1.5) * (2.2 + (i % 3) * 0.5));
      sp.position.y += dt * 0.15;
      (sp.material as THREE.SpriteMaterial).opacity = 0.9 * (1 - Math.max(0, (k - 0.6) / 0.4));
    });
    const r = inkRadius(c);
    for (const f of game.npcs) {
      if (f.dead || f === c.owner || f.apex || f.spook > 0) continue;
      if (bodyDist(c.pos.x, c.pos.y, f) < r) {
        f.spook = 1.6;
        f.dir = Math.sign(f.pos.x - c.pos.x) || (game.rnd() < 0.5 ? -1 : 1);
      }
    }
    if (game.mode === 'play' && game.alive && p && !game.rampage && bodyDist(c.pos.x, c.pos.y, p) < r) {
      if (game.inked <= 0) popup(game, 'Inked!', p.pos.x, p.pos.y + 0.7, 'bad');
      game.inked = 1.8;
    }
  }
  const done = game.inks.filter((c) => c.t >= c.life);
  for (const c of done)
    for (const sp of c.puffs) {
      game.dyn.remove(sp);
      sp.material.dispose();
    }
  if (done.length) game.inks = game.inks.filter((c) => c.t < c.life);
}
