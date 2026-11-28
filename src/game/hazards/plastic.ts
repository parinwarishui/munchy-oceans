// =============================================================================
// Plastic litter (the swamp): bottles, cans and scraps of plastic drifting in
// the water. Any fish that bites one, yours or any other, chokes on it for a moment
// (it can't move, it shakes, the plastic sticks out of its mouth), then spits
// it out. Other fish mistake plastic for food now and then and swim over to it.
// =============================================================================

import * as THREE from 'three';
import type { Game } from '../Game';
import type { Actor, Npc, Plastic, PlasticKind } from '../types';
import { hl, mouthR, mouthX, mouthY } from '../actors';
import { popup } from '../camera';

const CHOKE_TIME = 1.1; // seconds a fish is stuck with plastic in its mouth
const SPIT_COOLDOWN = 1.4; // seconds before a spat-out piece can be bitten again
const KINDS: PlasticKind[] = ['bottle', 'can', 'scrap'];
const SCALE = 1.4; // how much bigger than life-size the litter is drawn, so it's easy to spot
const BITE_R = 0.3; // extra reach around a piece for a mouth to touch it
const CURIOUS_RANGE = 5; // other fish within this distance may go for a piece
const CURIOUS_RATE = 0.35; // chance per second, per free piece, that a nearby fish goes for it

/** Build the 3D model for one piece of plastic (about 0.6–0.8 world units long). */
function buildPlastic(kind: PlasticKind, rnd: () => number): THREE.Object3D {
  const g = new THREE.Group();
  if (kind === 'bottle') {
    const glass = new THREE.MeshStandardMaterial({ color: rnd() < 0.5 ? 0x8fd6c8 : 0x9fc4e8, transparent: true, opacity: 0.6, roughness: 0.2 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.42, 8), glass);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.1, 0.14, 8), glass);
    neck.position.y = 0.28;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.06, 8), new THREE.MeshStandardMaterial({ color: rnd() < 0.5 ? 0xd8322a : 0x2a5ad8 }));
    cap.position.y = 0.37;
    g.add(body, neck, cap);
    g.rotation.z = Math.PI / 2;
  } else if (kind === 'scrap') {
    // a crumpled, torn sheet of coloured plastic
    const geo = new THREE.IcosahedronGeometry(0.24, 0);
    const pos = geo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) pos.setXYZ(i, pos.getX(i) * (1.2 + (rnd() - 0.5) * 0.6), pos.getY(i) * (0.8 + (rnd() - 0.5) * 0.5), pos.getZ(i) * 0.3);
    geo.computeVertexNormals();
    const colors = [0xe8e24a, 0x3fa6e0, 0xe86a9a, 0xf2f2ee];
    g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: colors[Math.floor(rnd() * colors.length)], transparent: true, opacity: 0.8, flatShading: true, side: THREE.DoubleSide })));
  } else {
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.3, 10), new THREE.MeshStandardMaterial({ color: rnd() < 0.5 ? 0xd8362e : 0xc4ccd4, metalness: 0.25, roughness: 0.35 }));
    can.rotation.z = Math.PI / 2 + 0.3;
    g.add(can);
  }
  g.scale.setScalar(SCALE);
  return g;
}

/** Scatter the level's plastic through the water. */
export function setupPlastic(game: Game) {
  game.plastics = [];
  const count = game.level!.plastic;
  const [W, H] = game.level!.world;
  for (let i = 0; i < count; i++) {
    const kind = KINDS[Math.floor(game.rnd() * KINDS.length)];
    const obj = buildPlastic(kind, game.rnd);
    game.dyn.add(obj);
    game.plastics.push({
      kind,
      pos: new THREE.Vector2((game.rnd() - 0.5) * (W - 4), -H / 2 + 1 + game.rnd() * (H - 2.5)),
      vel: new THREE.Vector2((game.rnd() - 0.5) * 0.4, 0),
      obj,
      spin: (game.rnd() - 0.5) * 1.5,
      heldBy: null,
      holdT: 0,
      cooldown: 0,
    });
  }
}

/** Can this fish bite plastic right now? */
function canBite(game: Game, f: Actor) {
  if (f === game.player) return game.mode === 'play' && game.alive && !game.ending && !game.rampage;
  const n = f as Npc;
  return !n.dead && !n.golden && !n.exiting && !n.lured && n.stun <= 0 && game.stunAll <= 0 && !game.rampage;
}

function bite(game: Game, piece: Plastic, f: Actor) {
  piece.heldBy = f;
  piece.holdT = CHOKE_TIME;
  f.stun = Math.max(f.stun, CHOKE_TIME);
  f.mouth = 1;
  if (f === game.player) popup(game, 'Yuck! Plastic!', f.pos.x, f.pos.y + 0.7, 'bad');
  else (f as Npc).snack = null;
}

function spit(game: Game, piece: Plastic) {
  const f = piece.heldBy!;
  piece.heldBy = null;
  piece.cooldown = SPIT_COOLDOWN;
  piece.pos.set(mouthX(f) + f.facing * 0.25, mouthY(f));
  piece.vel.set(f.facing * 4.5, 1.2);
  game.bubblesFx.burst(piece.pos.x, piece.pos.y, f.z, 6, 1.5);
  popup(game, 'Ptooey!', piece.pos.x, piece.pos.y + 0.5, f === game.player ? '' : 'small');
}

/** Each frame: drift, get bitten, choke, spit. */
export function updatePlastic(game: Game, dt: number) {
  if (!game.plastics.length) return;
  const [W, H] = game.level!.world;
  const t = game.time;
  const fish: Actor[] = game.player ? [game.player, ...game.npcs] : game.npcs;

  for (const piece of game.plastics) {
    piece.cooldown = Math.max(0, piece.cooldown - dt);
    const f = piece.heldBy;
    if (f) {
      // stuck in a fish's mouth until it spits it out
      const gone = f === game.player ? !game.alive : (f as Npc).dead;
      if (gone) {
        piece.heldBy = null;
        piece.cooldown = SPIT_COOLDOWN;
        continue;
      }
      piece.holdT -= dt;
      f.stun = Math.max(f.stun, piece.holdT);
      f.vel.multiplyScalar(Math.max(0, 1 - dt * 8)); // stops dead
      piece.pos.set(mouthX(f) + f.facing * hl(f) * 0.15, mouthY(f));
      piece.obj.position.set(piece.pos.x, piece.pos.y + Math.sin(t * 30) * 0.03, f.z + 0.1); // wiggles while choking
      if (piece.holdT <= 0) spit(game, piece);
      continue;
    }

    // drifting: a lazy wander, sinking very slowly, with drag after being spat out
    piece.vel.multiplyScalar(Math.max(0, 1 - dt * 1.5));
    piece.pos.x += (piece.vel.x + Math.sin(t * 0.3 + piece.spin * 5) * 0.15) * dt;
    piece.pos.y += (piece.vel.y - 0.06 + Math.cos(t * 0.8 + piece.spin * 3) * 0.08) * dt;
    piece.pos.x = THREE.MathUtils.clamp(piece.pos.x, -W / 2 + 0.5, W / 2 - 0.5);
    piece.pos.y = THREE.MathUtils.clamp(piece.pos.y, -H / 2 + 0.3, H / 2 - 0.4);
    piece.obj.position.set(piece.pos.x, piece.pos.y, 0.05);
    piece.obj.rotation.y += piece.spin * dt;
    piece.obj.rotation.x += piece.spin * 0.4 * dt;

    // a fish's mouth touches it: gulp
    if (piece.cooldown > 0) continue;
    // now and then a nearby fish mistakes it for food and swims over
    if (game.rnd() < CURIOUS_RATE * dt && !game.npcs.some((n) => n.snack === piece)) {
      let best: Npc | null = null;
      let bd = CURIOUS_RANGE;
      for (const n of game.npcs) {
        if (n.dead || n.apex || n.golden || n.exiting || n.lured || n.snack || n.spook > 0 || n.stun > 0) continue;
        const d = n.pos.distanceTo(piece.pos);
        if (d < bd) {
          bd = d;
          best = n;
        }
      }
      if (best) best.snack = piece;
    }
    for (const g of fish) {
      if (!canBite(game, g)) continue;
      if (Math.hypot(mouthX(g) - piece.pos.x, mouthY(g) - piece.pos.y) < mouthR(game, g) + BITE_R) {
        bite(game, piece, g);
        break;
      }
    }
  }
}
