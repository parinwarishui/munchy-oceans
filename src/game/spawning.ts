// =============================================================================
// Bringing fish into the level: who may appear at the current stage,
// where they enter (from the screen edges) and how often.
// =============================================================================

import * as THREE from 'three';
import { fishDef, fishLook, lookKey } from '../fish/catalog';
import { bodyHalfHeight, lookMetrics } from '../fish/model';
import type { Game } from './Game';
import { clamp, makeActor } from './actors';
import type { Npc } from './types';
import type { Species } from '../levels/schema';

export function speciesActive(game: Game, sp: Species) {
  if (!sp.stages) return true;
  const s = game.stage + 1;
  return s >= sp.stages[0] && s <= sp.stages[1];
}

export function spawnSpecies(game: Game, idx: number, initial: boolean) {
  const lvl = game.level!;
  const sp = lvl.species[idx];
  const [W, H] = lvl.world;
  const n = sp.behavior === 'school' ? sp.group[0] + Math.floor(game.rnd() * (sp.group[1] - sp.group[0] + 1)) : 1;
  const alive = game.npcs.filter((f) => f.sp === sp).length;
  const count = Math.min(n, sp.max - alive);
  if (count <= 0) return;
  const fromLeft = sp.from === 'left' ? true : sp.from === 'right' ? false : game.rnd() < 0.5;
  const dir = fromLeft ? 1 : -1;
  const look = fishLook(sp.look, sp.palette, sp.colors);
  const len = sp.size * lookMetrics(lookKey(sp.look, sp.palette, sp.colors), look).k; // half-length in world units
  const hb = len * bodyHalfHeight(look) + 0.2;
  const ylo = -H / 2 + hb;
  const yhi = H / 2 - hb;
  const apex = sp.tier > lvl.stages.length;
  let y0 = ylo + (sp.depth[0] + game.rnd() * (sp.depth[1] - sp.depth[0])) * (yhi - ylo);
  // apex predators line up roughly with you before they come through
  if (apex && game.mode === 'play' && game.alive && game.player) y0 = clamp(game.player.pos.y + (game.rnd() - 0.5) * 3, ylo, yhi);
  let x0: number;
  if (initial && !apex) {
    x0 = (game.rnd() - 0.5) * (W - 4);
    if (game.player && Math.abs(x0 - game.player.pos.x) < 7) x0 += 14 * Math.sign(x0 || 1);
  } else {
    // apex fish start further off-screen so the warning shows a few seconds early
    const margin = (apex ? 9 : 1.5) + len * 1.4;
    x0 = fromLeft ? game.cam.x - game.halfW - margin : game.cam.x + game.halfW + margin;
    const lim = (apex ? 7 : 2) + len * 2;
    x0 = clamp(x0, -W / 2 - lim, W / 2 + lim);
  }
  game.groupSeq++;
  for (let i = 0; i < count; i++) {
    const x = x0 - dir * i * len * 1.6 * (0.6 + game.rnd() * 0.8);
    const y = clamp(y0 + (n > 1 ? (game.rnd() - 0.5) * 2.2 : 0), ylo, yhi);
    addNpc(game, sp, x, y, dir, game.groupSeq);
  }
}

export function addNpc(game: Game, sp: Species | null, x: number, y: number, dir: number, group: number) {
  const golden = sp === null;
  const look = golden ? fishLook('golden') : fishLook(sp.look, sp.palette, sp.colors);
  const key = golden ? lookKey('golden') : lookKey(sp.look, sp.palette, sp.colors);
  const size = golden ? 0.32 : sp.size;
  // special traits come with the look: pufferfish puff up, cuttlefish ink
  const trait = golden ? null : fishDef(sp.look).trait ?? null;
  const a = makeActor(game, look, key, size, golden ? 0 : sp.tier, golden ? 6.5 : sp.speed);
  const npc: Npc = {
    ...a,
    sp,
    golden,
    behavior: golden ? 'flee' : sp.behavior,
    dir,
    targetY: y,
    retarget: 2 + game.rnd() * 4,
    group,
    apex: !golden && sp.tier > game.level!.stages.length,
    trait,
    puffT: 0,
    inkCd: 0,
    spook: 0,
    snack: null,
    shrunk: false,
    lured: false,
    exiting: false,
    jet: 0,
    jetDir: new THREE.Vector2(),
    chase: 0,
    rest: 0,
    keen: false,
    think: 0,
    aim: new THREE.Vector2(),
    aimT: 0,
    giveUp: 4,
    dead: false,
  };
  npc.pos.set(x, y);
  npc.vel.set(dir * npc.speed, 0);
  npc.facing = dir;
  npc.yaw = dir > 0 ? 0 : Math.PI;
  game.npcs.push(npc);
  return npc;
}

export function populate(game: Game) {
  const lvl = game.level!;
  lvl.species.forEach((sp, i) => {
    if (!speciesActive(game, sp) || sp.tier > 2) return;
    const groups = Math.ceil((sp.max * 0.45) / (sp.behavior === 'school' ? (sp.group[0] + sp.group[1]) / 2 : 1));
    for (let k = 0; k < groups; k++) spawnSpecies(game, i, true);
  });
}

export function spawn(game: Game, dt: number) {
  const lvl = game.level!;
  if (game.ending) return;
  lvl.species.forEach((sp, i) => {
    if (!speciesActive(game, sp)) return;
    game.spawnAcc[i] += dt * sp.rate;
    if (game.spawnAcc[i] >= 1) {
      game.spawnAcc[i] -= 1;
      spawnSpecies(game, i, false);
    }
  });
  if (lvl.golden && game.mode === 'play') {
    game.goldenTimer -= dt;
    if (game.goldenTimer <= 0) {
      game.goldenTimer = 30 + game.rnd() * 25;
      if (!game.npcs.some((f) => f.golden)) {
        const [, H] = lvl.world;
        const fromLeft = game.rnd() < 0.5;
        const x = game.cam.x + (fromLeft ? -1 : 1) * (game.halfW + 1.5);
        const g = addNpc(game, null, x, (game.rnd() - 0.5) * (H - 4), fromLeft ? 1 : -1, ++game.groupSeq);
        g.behavior = 'flee';
        game.hud.banner('A golden herring!', 'small');
      }
    }
  }
}
