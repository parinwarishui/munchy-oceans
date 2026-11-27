// =============================================================================
// Seabed things: jellyfish (stun on touch), oysters (open now and then to show
// a pearl), and the power-up bubbles rising from the seabed.
// =============================================================================

import * as THREE from 'three';
import type { Game } from '../Game';
import { bodyDist } from '../actors';
import { popup } from '../camera';
import { FRENZY_MULT } from '../constants';
import { updateMines } from './mines';
import { pickBubble, spawnBubble } from '../powerups/bubbles';
import type { Jelly, Oyster } from '../types';

export function makeJelly(game: Game, x: number, y: number, range: number): Jelly {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xff9ad5,
    emissive: 0x7a2a6a,
    transparent: true,
    opacity: 0.75,
    flatShading: true,
    side: THREE.DoubleSide,
  });
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), mat);
  g.add(bell);
  const tMat = new THREE.MeshBasicMaterial({ color: 0xffc4ea, transparent: true, opacity: 0.7 });
  for (let i = 0; i < 6; i++) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.01, 1.2 + game.rnd() * 0.6, 3), tMat);
    const a = (i / 6) * Math.PI * 2;
    t.position.set(Math.cos(a) * 0.35, -0.7, Math.sin(a) * 0.35);
    g.add(t);
  }
  g.position.set(x, y, 0.1);
  game.dyn.add(g);
  return { anchor: new THREE.Vector2(x, y), pos: new THREE.Vector2(x, y), range, phase: game.rnd() * 6, obj: g, bell, cd: 0 };
}

export function makeOyster(game: Game, x: number, y: number): Oyster {
  const g = new THREE.Group();
  const shellMat = new THREE.MeshStandardMaterial({ color: 0xb39a8e, flatShading: true, roughness: 0.8, side: THREE.DoubleSide });
  const innerMat = new THREE.MeshStandardMaterial({ color: 0xf2b6c4, flatShading: true, side: THREE.DoubleSide });
  const halfGeo = new THREE.SphereGeometry(1, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2);
  const bottom = new THREE.Mesh(halfGeo, shellMat);
  bottom.scale.set(1, -0.35, 0.8);
  const inner = new THREE.Mesh(new THREE.CircleGeometry(0.95, 10), innerMat);
  inner.rotation.x = -Math.PI / 2;
  inner.scale.set(1, 0.78, 1);
  inner.position.y = 0.01;
  const lid = new THREE.Group();
  lid.position.set(0, 0, -0.8);
  const top = new THREE.Mesh(halfGeo, shellMat);
  top.scale.set(1, 0.4, 0.8);
  top.position.set(0, 0, 0.8);
  lid.add(top);
  const pearlMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.15, metalness: 0.3 }),
  );
  pearlMesh.position.set(0, 0.2, 0.15);
  pearlMesh.visible = false;
  g.add(bottom, inner, lid, pearlMesh);
  g.position.set(x, y, 0.3);
  g.scale.setScalar(1.1);
  game.dyn.add(g);
  return { x, y, state: 'closed', t: 2 + game.rnd() * 4, pearl: null, lid, pearlMesh };
}

export function takePearl(game: Game, o: Oyster) {
  if (!o.pearl) return;
  const black = o.pearl === 'black';
  const pts = (black ? 500 : 100) * FRENZY_MULT[game.frenzyLevel];
  game.score += pts;
  game.pearls++;
  o.pearl = null;
  o.pearlMesh.visible = false;
  game.player!.mouth = 1;
  popup(game, `${black ? 'BLACK PEARL' : 'PEARL'} +${pts}`, o.x, o.y + 0.85, 'bonus');
}

export function updateHazards(game: Game, dt: number) {
  const [, H] = game.level!.world;
  const t = game.time;

  updateMines(game, dt);

  for (const j of game.jellies) {
    j.cd = Math.max(0, j.cd - dt);
    j.pos.set(j.anchor.x + Math.sin(t * 0.3 + j.phase) * 0.6, j.anchor.y + Math.sin(t * 0.45 + j.phase) * j.range);
    j.obj.position.set(j.pos.x, j.pos.y, 0.1);
    const pulse = 1 + Math.sin(t * 3 + j.phase) * 0.12;
    j.bell.scale.set(pulse, 2 - pulse, pulse);
    for (const f of game.npcs) {
      if (!f.dead && !f.golden && f.stun <= 0 && bodyDist(j.pos.x, j.pos.y - 0.2, f) < 0.4) f.stun = 1.5;
    }
  }

  for (const o of game.oysters) {
    if (!game.rampage) o.t -= dt;
    let open = 0;
    switch (o.state) {
      case 'closed':
        if (o.t <= 0) {
          o.state = 'opening';
          o.t = 0.5;
          o.pearl = game.rnd() < 0.22 ? 'black' : 'white';
          (o.pearlMesh.material as THREE.MeshStandardMaterial).color.setHex(o.pearl === 'black' ? 0x2a2d36 : 0xffffff);
          o.pearlMesh.visible = true;
        }
        break;
      case 'opening':
        open = 1 - o.t / 0.5;
        if (o.t <= 0) {
          o.state = 'open';
          o.t = 2.6 + game.rnd() * 1.4;
        }
        break;
      case 'open':
        open = 1;
        if (o.t <= 0) {
          o.state = 'closing';
          o.t = 0.28;
        }
        break;
      case 'closing':
        open = o.t / 0.28;
        if (o.t <= 0) {
          o.state = 'closed';
          o.t = 3 + game.rnd() * 4;
          o.pearl = null;
          o.pearlMesh.visible = false;
        }
        break;
    }
    // shake a little just before snapping shut
    const shake = o.state === 'open' && o.t < 0.6 ? Math.sin(t * 60) * 0.05 : 0;
    o.lid.rotation.x = -open * 1.0 + shake;
  }

  // power-up bubbles rise from the seabed
  const lvl = game.level!;
  if (game.mode === 'play' && !game.ending) {
    game.bubbleAcc += dt * lvl.bubbles.rate;
    if (game.bubbleAcc >= 1) {
      game.bubbleAcc -= 1;
      const kind = pickBubble(game);
      if (kind) spawnBubble(game, kind);
    }
  }
  for (const b of game.bubbles) {
    if (!game.rampage) {
      b.pos.y += dt * 1.25;
      b.pos.x += Math.sin(t * 1.5 + b.phase) * dt * 0.5;
    }
    b.obj.position.set(b.pos.x, b.pos.y, 0.4);
    b.obj.rotation.z = Math.sin(t * 2 + b.phase) * 0.15;
    if (b.pos.y > H / 2 - 0.3) b.dead = true;
    if (b.dead) game.dyn.remove(b.obj);
  }
  game.bubbles = game.bubbles.filter((b) => !b.dead);
}
