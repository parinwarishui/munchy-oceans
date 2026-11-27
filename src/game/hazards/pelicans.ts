// =============================================================================
// Pelicans (open-sky maps): fly over, drop to the surface at a random spot,
// skim along it scooping up every fish near the top, then climb away.
// =============================================================================

import * as THREE from 'three';
import type { Game } from '../Game';
import { clamp, hh, hl } from '../actors';
import { popup } from '../camera';
import { killPlayer } from '../player';
import type { Actor, Pelican } from '../types';
import { splash } from '../visuals';
import { createPelican } from './pelicanModel';

/** Where the beak/pouch scoops: just under the surface ahead of the bird. */
export function pelicanBeak(game: Game, pl: Pelican) {
  const surface = game.level!.world[1] / 2;
  return { x: pl.pos.x + pl.dir * 1.9, y: surface - 0.7 };
}

/**
 * Pelicans cruise across, pick a random spot ahead, glide down and skim
 * along the surface for a few body lengths with the pouch in the water,
 * scooping up anything swimming right under the surface, then climb away.
 */
export function updatePelicans(game: Game, dt: number) {
  const lvl = game.level!;
  const cfg = lvl.pelicans;
  if (!cfg || !game.openSky) return;
  const [W, H] = lvl.world;
  const surface = H / 2;
  if (!game.ending) {
    game.pelicanTimer -= dt;
    if (game.pelicanTimer <= 0 && game.pelicans.length < cfg.max) {
      game.pelicanTimer = cfg.every[0] + game.rnd() * (cfg.every[1] - cfg.every[0]);
      const fromLeft = game.rnd() < 0.5;
      const parts = createPelican();
      game.dyn.add(parts.root);
      const dir = fromLeft ? 1 : -1;
      const x0 = game.cam.x - dir * (game.halfW + 4);
      const cruiseY = surface + game.air * 0.6 + game.rnd() * 0.4;
      // a random point somewhere across the visible stretch of water
      const skimAt = clamp(game.cam.x + (game.rnd() - 0.5) * game.halfW * 1.2, -W / 2 + 4, W / 2 - 4);
      game.pelicans.push({ parts, pos: new THREE.Vector2(x0, cruiseY), dir, cruiseY, state: 'fly', t: 0, skimAt, skimLeft: 7 + game.rnd() * 4, dived: false, dead: false });
    }
  }
  const p = game.player;
  for (const pl of game.pelicans) {
    pl.t += dt;
    let pitch = 0;
    let flap = 7;
    switch (pl.state) {
      case 'fly':
        pl.pos.x += pl.dir * 4.5 * dt;
        pl.pos.y = pl.cruiseY + Math.sin(pl.t * 2) * 0.12;
        if (!pl.dived && (pl.skimAt - pl.pos.x) * pl.dir < 3) {
          pl.state = 'descend';
          pl.t = 0;
          popup(game, '⚠', pl.pos.x + pl.dir * 2, surface - 0.6, 'bad');
        }
        break;
      case 'descend':
        pl.pos.x += pl.dir * 5 * dt;
        pl.pos.y += (surface + 0.05 - pl.pos.y) * Math.min(1, dt * 3.5);
        pitch = -0.35;
        flap = 4;
        if (pl.pos.y < surface + 0.25) {
          pl.state = 'skim';
          pl.t = 0;
          splash(game, pl.pos.x + pl.dir * 1.9, true);
        }
        break;
      case 'skim': {
        const step = 5.5 * dt;
        pl.pos.x += pl.dir * step;
        pl.pos.y = surface + 0.05;
        pl.skimLeft -= step;
        pitch = -0.6;
        flap = 0;
        if (Math.floor(pl.t * 8) !== Math.floor((pl.t - dt) * 8)) game.sprayFx.burst(pl.pos.x + pl.dir * 1.9, surface + 0.2, 0.4, 4, 3, 0.5, true);
        if (pl.skimLeft <= 0) {
          pl.state = 'climb';
          pl.t = 0;
        }
        break;
      }
      case 'climb':
        pl.pos.x += pl.dir * 4.5 * dt;
        pl.pos.y += 2.5 * dt;
        pitch = 0.35;
        flap = 12;
        if (pl.pos.y >= pl.cruiseY) {
          pl.state = 'fly';
          pl.dived = true;
        }
        break;
    }
    if (pl.state === 'skim') {
      const b = pelicanBeak(game, pl);
      const hit = (a: Actor) => Math.abs(a.pos.x - b.x) < 1.3 + hl(a) * 0.5 && a.pos.y + hh(a) > surface - 1.9;
      for (const f of game.npcs) {
        if (!f.dead && !f.apex && hit(f)) {
          f.dead = true;
          game.bubblesFx.burst(f.pos.x, f.pos.y, f.z, 6, 2);
        }
      }
      if (game.mode === 'play' && game.alive && p && hit(p)) killPlayer(game, 'Scooped!');
    }
    const parts = pl.parts;
    parts.root.position.set(pl.pos.x, pl.pos.y, 0.3);
    parts.yaw.rotation.y = pl.dir > 0 ? 0 : Math.PI;
    parts.pitch.rotation.z += (pitch * pl.dir - parts.pitch.rotation.z) * Math.min(1, dt * 6);
    const w = flap ? Math.sin(pl.t * flap) * 0.7 : -0.15;
    parts.wings[0].rotation.x = -w;
    parts.wings[1].rotation.x = w;
    if (Math.abs(pl.pos.x - game.cam.x) > game.halfW + 14 && pl.state === 'fly' && (pl.pos.x - game.cam.x) * pl.dir > 0) pl.dead = true;
  }
  if (game.pelicans.some((x) => x.dead)) {
    for (const x of game.pelicans) if (x.dead) game.dyn.remove(x.parts.root);
    game.pelicans = game.pelicans.filter((x) => !x.dead);
  }
}
