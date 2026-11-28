// =============================================================================
// Plankton (dark maps): tiny glowing specks drifting in the water. Your fish
// can eat them at any size for a few points, a little growth and a little
// frenzy. An eaten speck reappears somewhere else, so there are always some.
// First Fury eats every speck on screen too (see powerups/rampage.ts).
// =============================================================================

import * as THREE from 'three';
import type { Game } from './Game';
import type { Plankton } from './types';
import { mouthR, mouthX, mouthY } from './actors';
import { popup } from './camera';
import { FRENZY_MULT } from './constants';
import { checkGrowth, feedFrenzy } from './player';
import { dotTexture } from '../world/textures';

const POINTS = 5; // score per speck (times the frenzy multiplier)
const GROWTH = 0.2; // growth per speck (a tier-1 fish gives 1)
const FRENZY = 0.3; // frenzy meter per speck (a fish gives 1)
const COLORS = [new THREE.Color('#b8ffe4'), new THREE.Color('#9be4ff'), new THREE.Color('#e4ffa0')];

/** Scatter the level's plankton and make the glowing dots that draw them. */
export function setupPlankton(game: Game) {
  const count = game.level!.plankton;
  game.plankton = [];
  game.planktonPoints = null;
  if (!count) return;
  for (let i = 0; i < count; i++) {
    const p: Plankton = { pos: new THREE.Vector2(), phase: game.rnd() * 100, gen: 0 };
    placeSomewhere(game, p, false);
    game.plankton.push(p);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  const mat = new THREE.PointsMaterial({
    size: 0.9,
    map: dotTexture,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false, // glow through the murk
  });
  game.planktonPoints = new THREE.Points(geo, mat);
  game.planktonPoints.frustumCulled = false;
  game.planktonPoints.renderOrder = 4;
  game.dyn.add(game.planktonPoints);
}

/** Put a speck at a random spot in the water (away from your fish when respawning). */
function placeSomewhere(game: Game, p: Plankton, awayFromPlayer: boolean) {
  const [W, H] = game.level!.world;
  for (let tries = 0; tries < 20; tries++) {
    p.pos.set((game.rnd() - 0.5) * (W - 2), -H / 2 + 1 + game.rnd() * (H - 2.5));
    const pl = game.player;
    if (!awayFromPlayer || !pl || p.pos.distanceTo(pl.pos) > 8) return;
  }
}

/** Your fish eats one speck. */
export function eatPlankton(game: Game, p: Plankton) {
  const mult = FRENZY_MULT[game.frenzyLevel];
  const pts = POINTS * mult;
  game.score += pts;
  popup(game, `+${pts}`, p.pos.x, p.pos.y, 'small');
  game.sparksFx.burst(p.pos.x, p.pos.y, 0.2, 5, 1.2, 0.35);
  if (game.player) game.player.mouth = Math.max(game.player.mouth, 0.6);
  feedFrenzy(game, FRENZY);
  game.growth += GROWTH;
  p.gen++;
  placeSomewhere(game, p, true);
  checkGrowth(game);
}

/** Each frame: drift and twinkle, and get eaten if your fish's mouth touches one. */
export function updatePlankton(game: Game, dt: number) {
  if (!game.planktonPoints) return;
  const [W, H] = game.level!.world;
  const t = game.time;
  const pos = game.planktonPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
  const col = game.planktonPoints.geometry.getAttribute('color') as THREE.BufferAttribute;
  const pl = game.player;
  const canEat = game.mode === 'play' && game.alive && pl && !game.ending && !game.rampage;
  const mx = pl ? mouthX(pl) : 0;
  const my = pl ? mouthY(pl) : 0;
  const reach = pl ? mouthR(game, pl) + 0.2 : 0;

  game.plankton.forEach((p, i) => {
    // slow wandering drift
    p.pos.x += Math.sin(t * 0.37 + p.phase) * 0.35 * dt;
    p.pos.y += Math.cos(t * 0.29 + p.phase * 1.7) * 0.25 * dt;
    p.pos.x = THREE.MathUtils.clamp(p.pos.x, -W / 2 + 0.5, W / 2 - 0.5);
    p.pos.y = THREE.MathUtils.clamp(p.pos.y, -H / 2 + 0.6, H / 2 - 1);
    if (canEat && Math.hypot(p.pos.x - mx, p.pos.y - my) < reach) eatPlankton(game, p);

    pos.setXYZ(i, p.pos.x, p.pos.y, 0.15);
    const glow = 0.8 + 0.2 * Math.sin(t * 2.3 + p.phase * 3);
    const c = COLORS[Math.floor(p.phase) % COLORS.length];
    col.setXYZ(i, c.r * glow, c.g * glow, c.b * glow);
  });
  pos.needsUpdate = true;
  col.needsUpdate = true;
}
