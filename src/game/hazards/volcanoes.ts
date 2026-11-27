// =============================================================================
// Sea volcanoes (the trench): idle with a faint glow, rumble, then blast a
// plume of hot smoke that grills anything inside it.
// =============================================================================

import * as THREE from 'three';
import type { Game } from '../Game';
import { hh, hl } from '../actors';
import { killPlayer } from '../player';
import type { Actor, Volcano } from '../types';
import { dotTexture } from '../../world/textures';

export function makeVolcano(game: Game, x: number, height: number): Volcano {
  const [, H] = game.level!.world;
  const g = new THREE.Group();
  const CONE_H = 4.2;
  const rock = new THREE.MeshStandardMaterial({ color: 0x2b2026, flatShading: true, roughness: 1, emissive: 0x000000 });
  const lava = new THREE.MeshBasicMaterial({ color: 0xff5a14, transparent: true, opacity: 0.5, side: THREE.DoubleSide });

  // craggy cone: jitter every vertex outward by a hash of its position so
  // the duplicated seam vertices move together
  const geo = new THREE.CylinderGeometry(0.95, 3.2, CONE_H, 16, 4);
  const pa = geo.getAttribute('position') as THREE.BufferAttribute;
  const hash = (a: number, b: number, c: number) => {
    const v = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719 + x * 3.1) * 43758.5453;
    return v - Math.floor(v);
  };
  for (let i = 0; i < pa.count; i++) {
    const vx = pa.getX(i);
    const vy = pa.getY(i);
    const vz = pa.getZ(i);
    const r = Math.hypot(vx, vz);
    if (r < 1e-3 || vy > CONE_H / 2 - 0.01) continue; // keep the crater rim round
    const k = 1 + (hash(Math.round(vx * 100), Math.round(vy * 100), Math.round(vz * 100)) - 0.5) * 0.12;
    pa.setXYZ(i, vx * k, vy + (vy > -CONE_H / 2 + 0.01 ? (hash(vz, vx, vy) - 0.5) * 0.25 : 0), vz * k);
  }
  geo.computeVertexNormals();
  const cone = new THREE.Mesh(geo, rock);
  cone.position.y = CONE_H / 2;
  g.add(cone);

  // glowing lava streaks: thin wavy ribbons running down the front of the
  // cone from the crater rim
  const coneR = (y: number) => 3.2 + (0.95 - 3.2) * ((y + CONE_H / 2) / CONE_H);
  const verts: number[] = [];
  for (const c of [-0.85, -0.05, 0.7]) {
    const ang0 = c + (game.rnd() - 0.5) * 0.3;
    const len = CONE_H * (0.45 + game.rnd() * 0.45);
    const N = 10;
    const seed = game.rnd() * 6;
    const pts: THREE.Vector3[][] = [];
    for (let i = 0; i <= N; i++) {
      const k = i / N;
      const y = CONE_H / 2 - 0.05 - k * len;
      const a = ang0 + Math.sin(k * 5 + seed) * 0.09;
      const r = coneR(y) * 1.08;
      const w = 0.34 * (1 - k * 0.65);
      const cx = Math.sin(a) * r;
      const cz = Math.cos(a) * r;
      const tx = Math.cos(a) * w * 0.5;
      const tz = -Math.sin(a) * w * 0.5;
      pts.push([new THREE.Vector3(cx - tx, y, cz - tz), new THREE.Vector3(cx + tx, y, cz + tz)]);
    }
    for (let i = 0; i < N; i++) {
      const [a0, b0] = pts[i];
      const [a1, b1] = pts[i + 1];
      for (const q of [a0, b0, a1, b0, b1, a1]) verts.push(q.x, q.y, q.z);
    }
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  const streaks = new THREE.Mesh(sg, lava);
  streaks.position.y = CONE_H / 2;
  g.add(streaks);

  // lava pool in the crater
  const pool = new THREE.Mesh(new THREE.CircleGeometry(0.85, 12), lava);
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = CONE_H - 0.12;
  g.add(pool);
  // shoulder rocks
  for (let k = 0; k < 6; k++) {
    const r = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5 + game.rnd() * 0.5, 0), rock);
    const a = game.rnd() * Math.PI * 2;
    r.position.set(Math.cos(a) * (2.6 + game.rnd()), 0.15, Math.sin(a) * (1.2 + game.rnd()));
    g.add(r);
  }
  // soft glow over the crater, always on so you can spot the volcano
  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: dotTexture, color: 0xff6a1a, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  glow.position.set(0, CONE_H + 0.9, -1.6);
  glow.scale.setScalar(4);
  g.add(glow);

  const y0 = -H / 2 - 0.4;
  g.position.set(x, y0, -0.2);
  game.dyn.add(g);
  // the cone is solid: two circles approximate it
  game.rocks.push({ pos: new THREE.Vector2(x, -H / 2 + 0.2), r: 2.7 });
  game.rocks.push({ pos: new THREE.Vector2(x, -H / 2 + 2.5), r: 1.4 });
  return { x, base: y0 + CONE_H - 0.1, height, state: 'idle', t: 2 + game.rnd() * 6, plumeH: 0, obj: g, lava, rock, glow, smokeT: 0 };
}

/** idle (faint smoke) -> rumble (shaking, spitting, glowing) -> blast (a billowing
 * orange plume; anything inside it is grilled). */
export function updateVolcanoes(game: Game, dt: number) {
  if (!game.volcanoes.length) return;
  const t = game.time;
  const rnd = () => game.rnd();
  for (const v of game.volcanoes) {
    v.t -= dt;
    let heat = 0; // 0..1, drives every glow
    // smoke still rolling out after a blast
    if (v.smokeT > 0) {
      v.smokeT -= dt;
      if (rnd() < dt * 10 * v.smokeT) game.smokeFx.emit(v.x + (rnd() - 0.5), v.base + v.height * (0.5 + rnd() * 0.4), 0.1, (rnd() - 0.5) * 0.6, 0.6 + rnd() * 0.6, 3 + rnd(), 2.5, 6);
    }
    if (v.state === 'idle') {
      heat = 0.15 + Math.sin(t * 1.3 + v.x) * 0.05;
      if (rnd() < dt * 1.5) game.smokeFx.emit(v.x + (rnd() - 0.5) * 0.4, v.base + 0.3, 0.1, (rnd() - 0.5) * 0.3, 1.1 + rnd() * 0.5, 2.6, 0.7, 2.6);
      if (v.t <= 0) {
        v.state = 'rumble';
        v.t = 2.2;
      }
    } else if (v.state === 'rumble') {
      const k = 1 - v.t / 2.2;
      heat = 0.25 + 0.6 * k + Math.sin(t * 25) * 0.08 * k;
      v.obj.position.x = v.x + Math.sin(t * 60) * 0.06 * k;
      // spits hot puffs, bubbles and embers faster and faster
      if (rnd() < dt * (6 + 30 * k)) game.plumeFx.emit(v.x + (rnd() - 0.5) * 0.5, v.base, 0.3, (rnd() - 0.5) * 0.8, 2 + rnd() * 3 * (0.5 + k), 0.7, 0.6, 1.6 + k);
      if (rnd() < dt * (6 + 20 * k)) game.bubblesFx.burst(v.x + (rnd() - 0.5) * 1.2, v.base + 0.4, 0.3, 2, 1.2, 1.4);
      if (rnd() < dt * 8 * k) game.emberFx.burst(v.x, v.base + 0.3, 0.3, 3, 2, 0.7, true);
      if (rnd() < dt * 3) game.smokeFx.emit(v.x, v.base + 0.4, 0.1, (rnd() - 0.5) * 0.4, 1.4, 2.4, 1, 3);
      if (v.t <= 0) {
        v.state = 'blast';
        v.t = 1.9;
        v.obj.position.x = v.x;
        game.bubblesFx.burst(v.x, v.base + 0.5, 0.3, 25, 4, 1.2);
      }
    } else {
      // blast: the column shoots up, holds, then dies down
      const age = 1.9 - v.t;
      v.plumeH = v.height * (age < 0.3 ? age / 0.3 : v.t < 0.45 ? v.t / 0.45 : 1);
      heat = 1;
      const emitting = v.t > 0.35;
      if (emitting) {
        // rise speed and drag are set so the billows top out near v.height
        const n = Math.ceil(dt * 60);
        const drag = 2.2;
        for (let i = 0; i < n; i++) {
          const vy = v.height * drag * (0.85 + rnd() * 0.3);
          game.plumeFx.emit(v.x + (rnd() - 0.5) * 0.6, v.base, 0.3, (rnd() - 0.5) * 2, vy, 1.25 + rnd() * 0.45, 0.9 + rnd() * 0.4, 3.6 + rnd() * 2);
        }
        if (rnd() < dt * 18) game.smokeFx.emit(v.x + (rnd() - 0.5), v.base + v.plumeH * (0.75 + rnd() * 0.25), 0.1, (rnd() - 0.5) * 0.8, 0.8 + rnd(), 3.4, 2.4, 6);
        if (rnd() < dt * 20) game.emberFx.burst(v.x, v.base + v.plumeH * rnd(), 0.4, 3, 3.5, 0.8);
      }
      // grill anything in the plume
      const half = 0.8;
      const inPlume = (a: Actor) => Math.abs(a.pos.x - v.x) < half + hl(a) * 0.6 && a.pos.y - hh(a) < v.base + v.plumeH && a.pos.y + hh(a) > v.base - 0.5;
      for (const f of game.npcs) {
        if (!f.dead && inPlume(f)) {
          f.dead = true;
          game.emberFx.burst(f.pos.x, f.pos.y, f.z, 14, 3, 0.9);
        }
      }
      const p = game.player;
      if (game.mode === 'play' && game.alive && p && inPlume(p)) {
        if (game.invuln <= 0 && game.fury <= 0 && !game.rampage) game.emberFx.burst(p.pos.x, p.pos.y, p.z, 20, 3, 1);
        killPlayer(game, 'Grilled!');
      }
      if (v.t <= 0) {
        v.state = 'idle';
        v.t = 5 + rnd() * 6;
        v.plumeH = 0;
        v.smokeT = 1.6;
      }
    }
    // glows follow the heat
    v.lava.color.setRGB(1, 0.2 + 0.5 * heat, 0.04 + 0.2 * heat * heat);
    v.lava.opacity = 0.35 + 0.65 * heat;
    v.rock.emissive.setRGB(0.22 * heat * heat, 0.05 * heat * heat, 0.01 * heat);
    const gm = v.glow.material as THREE.SpriteMaterial;
    gm.opacity = 0.15 + 0.75 * heat;
    v.glow.scale.setScalar(3 + 6 * heat + (v.state === 'blast' ? Math.sin(t * 30) * 0.4 : 0));
  }
}
