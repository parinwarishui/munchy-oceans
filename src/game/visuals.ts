// =============================================================================
// Drawing: moving each fish's 3D model to match its position, flapping fins,
// stun stars, splashes, and the debug hitbox overlay (press H with ?debug).
// =============================================================================

import * as THREE from 'three';
import type { Game } from './Game';
import { clamp, hh, hl, isFrozen, mouthR, mouthX, mouthY } from './actors';
import { inkRadius } from './hazards/ink';
import { pelicanBeak } from './hazards/pelicans';
import type { Actor, Npc } from './types';

export function updateVisuals(game: Game, dt: number) {
  const t = game.time;
  for (const f of game.npcs) drawActor(game, f, dt, isFrozen(game, f), !f.exiting && (f.stun > 0 || game.rampage !== null || (game.stunAll > 0 && !f.golden)));
  if (game.player && game.mode === 'play') {
    const p = game.player;
    drawActor(game, p, dt, false, p.stun > 0 && game.alive);
    if (game.alive) {
      const flash = game.invuln > 0 && game.invuln < 10 && Math.floor(t * 12) % 2 === 0;
      p.parts.root.visible = !flash;
    }
  }
}

export function drawActor(game: Game, a: Actor, dt: number, frozen: boolean, stars: boolean) {
  const t = game.time;
  const parts = a.parts;
  const target = a.facing > 0 ? 0 : Math.PI;
  a.yaw += (target - a.yaw) * Math.min(1, dt * 9);
  parts.yaw.rotation.y = a.yaw;
  const up = Math.atan2(a.vel.y, Math.max(Math.abs(a.vel.x), 0.8));
  parts.pitch.rotation.z = clamp(up, -0.55, 0.55) * Math.cos(a.yaw);
  if (!frozen) {
    const sp = a.vel.length();
    parts.tail.rotation.y = Math.sin(t * (5 + sp * 1.4) + a.phase) * 0.45;
    const fl = 0.55 + Math.sin(t * 6 + a.phase) * 0.3;
    parts.pecs[0].rotation.y = -fl;
    parts.pecs[1].rotation.y = fl;
  }
  parts.mouth.scale.set(parts.mouthBase.x, 0.001 + a.mouth * 0.11 * (1 + a.h), parts.mouthBase.z);
  const bob = frozen ? 0 : Math.sin(t * 2 + a.phase) * 0.04 * hl(a);
  parts.root.position.set(a.pos.x, a.pos.y + bob, a.z);
  const choking = game.plastics.some((pc) => pc.heldBy === a);
  if ((a === game.player && game.inked > 0) || ((a as Npc).spook ?? 0) > 0 || choking) {
    // shaking while inked (your fish), clouded by ink (other fish) or choking on plastic (anyone)
    parts.root.position.x += Math.sin(t * 47) * 0.06;
    parts.root.position.y += Math.cos(t * 39) * 0.06;
    parts.pitch.rotation.x = Math.sin(t * 23) * 0.25;
  } else parts.pitch.rotation.x = 0;
  const L = a.size * a.k * a.scale;
  parts.root.scale.set(L * (1 + 0.25 * a.inflate), L * (1 + 0.8 * a.inflate), L * (1 + 0.8 * a.inflate));
  if (parts.arms && !frozen) parts.arms.rotation.z = Math.sin(t * 3 + a.phase) * 0.15;

  if (stars && !a.stars) {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: 0xffe45a });
    const geo = new THREE.OctahedronGeometry(1, 0);
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(geo, mat);
      const ang = (i / 3) * Math.PI * 2;
      m.position.set(Math.cos(ang), 0, Math.sin(ang));
      m.scale.setScalar(0.25);
      g.add(m);
    }
    game.dyn.add(g);
    a.stars = g;
  }
  if (a.stars) {
    a.stars.visible = stars;
    if (stars) {
      const s = 0.35 + hl(a) * 0.25;
      a.stars.scale.setScalar(s);
      a.stars.position.set(a.pos.x, a.pos.y + hh(a) + s * 0.8, a.z + 0.3);
      a.stars.rotation.y = t * 5;
    }
  }
}

export function drawHitboxes(game: Game) {
  if (!game.showHitboxes) {
    if (game.hitLines) game.hitLines.visible = false;
    return;
  }
  if (!game.hitLines) {
    game.hitLines = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ vertexColors: true, depthTest: false, transparent: true }),
    );
    game.hitLines.renderOrder = 999;
    game.hitLines.frustumCulled = false;
    game.scene.add(game.hitLines);
  }
  game.hitLines.visible = true;
  const pos: number[] = [];
  const col: number[] = [];
  const z = 1;
  const seg = (x0: number, y0: number, x1: number, y1: number, c: THREE.Color) => {
    pos.push(x0, y0, z, x1, y1, z);
    col.push(c.r, c.g, c.b, c.r, c.g, c.b);
  };
  const arc = (cx: number, cy: number, r: number, a0: number, a1: number, c: THREE.Color, n = 12) => {
    for (let i = 0; i < n; i++) {
      const t0 = a0 + ((a1 - a0) * i) / n;
      const t1 = a0 + ((a1 - a0) * (i + 1)) / n;
      seg(cx + Math.cos(t0) * r, cy + Math.sin(t0) * r, cx + Math.cos(t1) * r, cy + Math.sin(t1) * r, c);
    }
  };
  const BODY = new THREE.Color(0x00e5ff);
  const BODY_P = new THREE.Color(0x7dff6b);
  const MOUTH = new THREE.Color(0xffd23a);
  const HAZ = new THREE.Color(0xff4040);
  const capsule = (f: Actor, c: THREE.Color) => {
    const r = Math.max(hh(f) * 0.95, hl(f) * 0.22);
    const half = Math.max(0, hl(f) * 0.85 - r);
    const x = f.pos.x;
    const y = f.pos.y;
    seg(x - half, y + r, x + half, y + r, c);
    seg(x - half, y - r, x + half, y - r, c);
    arc(x + half, y, r, -Math.PI / 2, Math.PI / 2, c);
    arc(x - half, y, r, Math.PI / 2, (Math.PI * 3) / 2, c);
  };
  for (const f of game.npcs) {
    if (f.dead) continue;
    capsule(f, BODY);
    arc(mouthX(f), mouthY(f), mouthR(game, f), 0, Math.PI * 2, MOUTH, 10);
  }
  if (game.player && game.alive && game.mode === 'play') {
    capsule(game.player, BODY_P);
    arc(mouthX(game.player), mouthY(game.player), mouthR(game, game.player), 0, Math.PI * 2, MOUTH, 16);
  }
  for (const m of game.mines) if (m.state !== 'air') arc(m.pos.x, m.pos.y, m.r * 0.9, 0, Math.PI * 2, HAZ);
  for (const j of game.jellies) arc(j.pos.x, j.pos.y - 0.2, 0.55, 0, Math.PI * 2, HAZ);
  for (const pl of game.pelicans) {
    const b = pelicanBeak(game, pl);
    arc(b.x, b.y, 1.0, 0, Math.PI * 2, HAZ);
  }
  for (const c of game.inks) arc(c.pos.x, c.pos.y, inkRadius(c), 0, Math.PI * 2, BODY, 18);
  for (const v of game.volcanoes) if (v.plumeH > 0) seg(v.x, v.base, v.x, v.base + v.plumeH, HAZ);
  for (const r of game.rocks) arc(r.pos.x, r.pos.y, r.r, 0, Math.PI * 2, HAZ, 20);
  const g = game.hitLines.geometry;
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
}

export function splash(game: Game, x: number, big: boolean) {
  const [, H] = game.level!.world;
  game.sprayFx.burst(x, H / 2 + 0.3, 0.3, big ? 26 : 14, big ? 6 : 4, 0.8, true);
  game.bubblesFx.burst(x, H / 2 - 0.5, 0.2, big ? 16 : 8, 2.5);
}
