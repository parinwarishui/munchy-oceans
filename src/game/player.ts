// =============================================================================
// Your fish: appearing, steering with mouse/keys, dying, eating and growing.
// =============================================================================

import * as THREE from 'three';
import { fishLook, lookKey } from '../fish/catalog';
import type { Game } from './Game';
import { clamp, hh, hl, makeActor, resolveRocks } from './actors';
import { followCamera, popup } from './camera';
import { FRENZY_GAIN, FRENZY_MULT, RESPAWN_TIME, SPAWN_INVULN } from './constants';
import { finish } from './flow';
import { updateRampage } from './powerups/rampage';
import type { Npc } from './types';
import { splash } from './visuals';

export function spawnPlayer(game: Game, first: boolean) {
  const lvl = game.level!;
  const [W, H] = lvl.world;
  if (!game.player) {
    const look = fishLook(lvl.player.look, lvl.player.palette, lvl.player.colors);
    game.player = makeActor(game, look, lookKey(lvl.player.look, lvl.player.palette, lvl.player.colors), lvl.stages[0].size, 1, lvl.player.speed);
    game.player.z = 0.6;
  }
  const p = game.player;
  p.size = game.stageSize;
  const x = first ? 0 : clamp(game.cam.x, -W / 2 + 2, W / 2 - 2);
  // drop in from just below the HUD
  if (game.openSky) {
    // dive in from the sky with a splash
    p.pos.set(x, H / 2 + game.air * 0.6);
    p.vel.set(0, 2);
    game.dropping = true;
  } else {
    p.pos.set(x, Math.min(H / 2 - hh(p) - 0.3, (first ? 0 : game.cam.y) + game.halfH * 0.45));
    p.vel.set(0, -4);
  }
  p.stun = 0;
  p.parts.root.visible = true;
  game.alive = true;
  game.invuln = SPAWN_INVULN;
  if (first) {
    game.cam.set(x, p.pos.y);
    followCamera(game, 0, true);
  }
}

export function updatePlayer(game: Game, dt: number) {
  const p = game.player!;
  const lvl = game.level!;
  const [W, H] = lvl.world;
  p.size += (game.stageSize - p.size) * Math.min(1, dt * 5);
  if (!game.alive) return;
  if (game.dropping) {
    const wasAbove = p.pos.y > H / 2;
    p.vel.y -= (p.pos.y > H / 2 ? 22 : 4) * dt;
    p.pos.addScaledVector(p.vel, dt);
    if (wasAbove && p.pos.y <= H / 2) {
      splash(game, p.pos.x, false);
      p.vel.y *= 0.3;
    }
    if (p.pos.y < H / 2 - hh(p) - 0.3) game.dropping = false;
    return;
  }
  if (game.ending?.won) {
    // controls are locked: glide to the middle of the screen
    const dx = game.cam.x - p.pos.x;
    const dy = game.cam.y - p.pos.y;
    const want = new THREE.Vector2(dx, dy).multiplyScalar(3);
    if (want.length() > 9) want.setLength(9);
    p.vel.lerp(want, Math.min(1, dt * 5));
    p.pos.addScaledVector(p.vel, dt);
    if (Math.abs(dx) > 0.4) p.facing = Math.sign(dx);
    return;
  }
  if (game.rampage) {
    updateRampage(game, dt);
    return;
  }

  const max = lvl.player.speed * (game.speedBoost > 0 ? 1.6 : 1);
  const desired = new THREE.Vector2();
  if (p.stun > 0) {
    p.stun -= dt;
  } else {
    const kx = (game.keys.has('d') || game.keys.has('arrowright') ? 1 : 0) - (game.keys.has('a') || game.keys.has('arrowleft') ? 1 : 0);
    const ky = (game.keys.has('w') || game.keys.has('arrowup') ? 1 : 0) - (game.keys.has('s') || game.keys.has('arrowdown') ? 1 : 0);
    if (kx || ky) desired.set(kx, ky).normalize().multiplyScalar(max);
    else if (game.pointerActive) {
      game.raycaster.setFromCamera(game.pointer, game.camera);
      if (game.raycaster.ray.intersectPlane(game.plane, game.tmp3)) {
        const d = new THREE.Vector2(game.tmp3.x - p.pos.x, game.tmp3.y - p.pos.y);
        const dist = d.length();
        if (dist > 0.05) desired.copy(d).multiplyScalar((max * Math.min(1, dist / (1 + hl(p)))) / dist);
      }
    }
  }
  if (game.inked > 0) {
    // caught in ink: pushed round in small circles on top of your steering
    const a = game.time * 9;
    desired.x += Math.cos(a) * 3.2;
    desired.y += Math.sin(a) * 3.2;
  }
  p.vel.lerp(desired, Math.min(1, dt * (p.stun > 0 ? 1 : 6)));
  p.pos.addScaledVector(p.vel, dt);
  const hb = hh(p);
  p.pos.x = clamp(p.pos.x, -W / 2 + hl(p), W / 2 - hl(p));
  p.pos.y = clamp(p.pos.y, -H / 2 + hb + 0.1, H / 2 - hb - 0.1);
  resolveRocks(game, p);
  if (Math.abs(p.vel.x) > 0.35) p.facing = Math.sign(p.vel.x);
  p.mouth = Math.max(0, p.mouth - dt * 4);
}

export function killPlayer(game: Game, reason: string) {
  if (!game.alive || game.invuln > 0 || game.fury > 0 || game.ending || game.rampage) return;
  const p = game.player!;
  game.alive = false;
  game.deaths++;
  game.lives--;
  game.frenzy = 0;
  game.frenzyLevel = 0;
  game.speedBoost = 0;
  p.parts.root.visible = false;
  if (p.stars) p.stars.visible = false;
  game.bubblesFx.burst(p.pos.x, p.pos.y, p.z, 28, 4, 1.2);
  popup(game, reason, p.pos.x, p.pos.y, 'bad');
  if (game.lives <= 0) finish(game, false, 'Out of lives');
  else game.respawn = RESPAWN_TIME;
}

export function eat(game: Game, f: Npc) {
  const p = game.player!;
  f.dead = true;
  p.mouth = 1;
  const id = f.golden ? 'golden' : f.sp!.id;
  game.eaten.set(id, (game.eaten.get(id) ?? 0) + 1);
  const mult = FRENZY_MULT[game.frenzyLevel];
  const shrunkApex = !f.golden && f.shrunk && f.apex;
  const pts = (f.golden ? 500 : shrunkApex ? 300 : f.sp!.points) * mult;
  game.score += pts;
  popup(game, `+${pts}`, f.pos.x, f.pos.y, mult > 1 ? 'frenzy' : '');
  game.bubblesFx.burst(f.pos.x, f.pos.y, f.z, 6 + Math.round(f.size * 6), 2);

  feedFrenzy(game, 1);

  if (f.golden) {
    game.hud.banner('GOLDEN HERRING!', 'frenzy');
    game.growth = game.level!.stages[game.stage].need;
  } else game.growth += shrunkApex ? 5 : f.sp!.growth;
  checkGrowth(game);
}

/** Fill the frenzy meter after eating (amount 1 = one fish). Full meter = next frenzy level. */
export function feedFrenzy(game: Game, amount: number) {
  if (game.fury > 0) return; // Feeding Fury keeps the meter full anyway
  game.frenzy += FRENZY_GAIN[game.frenzyLevel] * amount;
  if (game.frenzy >= 1) {
    if (game.frenzyLevel < 2) {
      game.frenzyLevel++;
      game.frenzy = 0.45;
      game.hud.banner(game.frenzyLevel === 1 ? 'FEEDING FRENZY!' : 'DOUBLE FRENZY!', 'frenzy');
    } else game.frenzy = 1;
  }
}

export function checkGrowth(game: Game) {
  const lvl = game.level!;
  while (game.growth >= lvl.stages[game.stage].need) {
    if (game.stage === lvl.stages.length - 1) {
      game.growth = lvl.stages[game.stage].need;
      finish(game, true, 'complete');
      return;
    }
    game.growth -= lvl.stages[game.stage].need;
    game.stage++;
    game.player!.tier = game.stage + 1;
    game.invuln = Math.max(game.invuln, 1);
    game.hud.banner('GROW!', 'grow');
    const p = game.player!;
    game.bubblesFx.burst(p.pos.x, p.pos.y, p.z, 20, 3);
  }
}
