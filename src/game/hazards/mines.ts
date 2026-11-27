// =============================================================================
// Mines (and radioactive barrels on the wasteland): they drop in, sink to a
// depth and blow up anything that touches them. The game keeps a few in the water.
// =============================================================================

import * as THREE from 'three';
import type { Game } from '../Game';
import { bodyDist, clamp, hl } from '../actors';
import { killPlayer } from '../player';
import type { Mine, MineState } from '../types';
import { splash } from '../visuals';

// shared mine / waste-barrel models (cloned per mine; only the blinking bulb material is per-mine)
export let mineTemplate: THREE.Group | null = null;

export let barrelTemplate: THREE.Group | null = null;

export function trefoilTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#e6c21a';
  g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#2a2a1a';
  g.fillRect(0, 0, 256, 10);
  g.fillRect(0, 118, 256, 10);
  for (const cx of [64, 192]) {
    g.fillStyle = '#1a1a14';
    for (let k = 0; k < 3; k++) {
      g.beginPath();
      g.moveTo(cx, 64);
      g.arc(cx, 64, 40, (k * 2 * Math.PI) / 3 - Math.PI / 2 - 0.5, (k * 2 * Math.PI) / 3 - Math.PI / 2 + 0.5);
      g.closePath();
      g.fill();
    }
    g.fillStyle = '#e6c21a';
    g.beginPath();
    g.arc(cx, 64, 12, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#1a1a14';
    g.beginPath();
    g.arc(cx, 64, 8, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildBarrelTemplate() {
  const g = new THREE.Group();
  const side = new THREE.MeshStandardMaterial({ map: trefoilTexture(), roughness: 0.6, metalness: 0.3 });
  const lid = new THREE.MeshStandardMaterial({ color: 0x8a7a1a, flatShading: true, metalness: 0.4 });
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 1.9, 12, 1, true), side));
  for (const y of [-0.95, 0.95]) {
    const cap = new THREE.Mesh(new THREE.CircleGeometry(0.8, 12), lid);
    cap.rotation.x = y > 0 ? -Math.PI / 2 : Math.PI / 2;
    cap.position.y = y;
    g.add(cap);
  }
  for (const y of [-0.45, 0.45]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.05, 4, 16), lid);
    band.rotation.x = Math.PI / 2;
    band.position.y = y;
    g.add(band);
  }
  const ooze = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), new THREE.MeshBasicMaterial({ color: 0x8dff3a }));
  ooze.name = 'bulb';
  ooze.position.set(0.3, 0.98, 0.2);
  ooze.scale.set(1, 0.5, 1);
  g.add(ooze);
  return g;
}

export function buildMineTemplate() {
  const g = new THREE.Group();
  g.add(
    new THREE.Mesh(
      new THREE.IcosahedronGeometry(1, 1),
      new THREE.MeshStandardMaterial({ color: 0x3a3f47, flatShading: true, metalness: 0.4, roughness: 0.5 }),
    ),
  );
  const spikeGeo = new THREE.ConeGeometry(0.18, 0.5, 5);
  const spikeMat = new THREE.MeshStandardMaterial({ color: 0x8a8f96, flatShading: true });
  const dirs = new THREE.IcosahedronGeometry(1, 0).getAttribute('position');
  const used = new Set<string>();
  for (let i = 0; i < dirs.count; i++) {
    const d = new THREE.Vector3().fromBufferAttribute(dirs, i).normalize();
    const k = d.toArray().map((v) => v.toFixed(2)).join();
    if (used.has(k)) continue;
    used.add(k);
    const s = new THREE.Mesh(spikeGeo, spikeMat);
    s.position.copy(d).multiplyScalar(1.05);
    s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
    g.add(s);
  }
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2020 }));
  bulb.name = 'bulb';
  bulb.position.set(0, 0.95, 0.5);
  g.add(bulb);
  return g;
}

export function addMine(game: Game, x: number, startY: number, targetY: number, state: MineState, vx = 0) {
  const cfg = game.level!.mines!;
  const r = cfg.radius;
  const kind = cfg.kind;
  if (kind === 'barrel' && !barrelTemplate) barrelTemplate = buildBarrelTemplate();
  if (kind === 'mine' && !mineTemplate) mineTemplate = buildMineTemplate();
  const g = (kind === 'barrel' ? barrelTemplate! : mineTemplate!).clone(true);
  const light = new THREE.MeshBasicMaterial({ color: kind === 'barrel' ? 0x8dff3a : 0xff2020 });
  (g.getObjectByName('bulb') as THREE.Mesh).material = light;
  g.scale.setScalar(r);
  g.position.set(x, startY, 0);
  game.dyn.add(g);
  game.mines.push({
    kind,
    pos: new THREE.Vector2(x, startY),
    vx,
    vy: state === 'air' ? (vx ? 4 : -2) : -1.2,
    targetY,
    state,
    r,
    obj: g,
    light,
    phase: game.rnd() * 6,
    dead: false,
  });
}

export function rollMineTarget(game: Game) {
  const m = game.level!.mines!;
  game.mineTarget = m.min + Math.floor(game.rnd() * (m.max - m.min + 1));
}

/**
 * Best-candidate placement: try a handful of random spots and keep the one
 * farthest from existing mines. Vertical distance counts extra and emptier
 * depth bands get a bonus, so mines end up spread out at scattered heights.
 */
export function pickMineSpot(game: Game, initial: boolean) {
  const [W, H] = game.level!.world;
  const ylo = -H / 2 + 2;
  const yhi = H / 2 - 2.5;
  const BANDS = 4;
  const bandOf = (y: number) => clamp(Math.floor(((y - ylo) / (yhi - ylo)) * BANDS), 0, BANDS - 1);
  const bandCount = new Array(BANDS).fill(0);
  for (const m of game.mines) bandCount[bandOf(m.targetY)]++;
  const most = Math.max(...bandCount);
  let best = { x: 0, y: 0 };
  let bestScore = -Infinity;
  for (let i = 0; i < 18; i++) {
    const x = initial
      ? (game.rnd() - 0.5) * (W - 6)
      : clamp(game.cam.x + (game.rnd() * 2 - 1) * game.halfW * 1.6, -W / 2 + 3, W / 2 - 3);
    const y = ylo + game.rnd() * (yhi - ylo);
    let score = game.mines.length ? Infinity : 50;
    for (const m of game.mines) score = Math.min(score, Math.hypot(x - m.pos.x, (y - m.targetY) * 1.5));
    score += (most - bandCount[bandOf(y)]) * 2.5;
    const p = game.player;
    if (p && (game.alive || initial)) {
      const dx = Math.abs(x - p.pos.x);
      if (dx < 3.5) score -= (3.5 - dx) * 5; // don't drop straight onto the player
    }
    for (const o of game.rocks) if (Math.hypot(x - o.pos.x, y - o.pos.y) < o.r + 1.5) score -= 25;
    if (score > bestScore) {
      bestScore = score;
      best = { x, y };
    }
  }
  return best;
}

export function dropMine(game: Game) {
  const [, H] = game.level!.world;
  const spot = pickMineSpot(game, false);
  const barrel = game.level!.mines!.kind === 'barrel';
  if (game.openSky && barrel) {
    // waste barrels are tossed in from the side in an arc
    const dir = game.rnd() < 0.5 ? 1 : -1;
    addMine(game, spot.x - dir * 5, H / 2 + game.air + 0.5, spot.y, 'air', dir * 4.2);
  } else if (game.openSky) addMine(game, spot.x, H / 2 + game.air + 1.5, spot.y, 'air');
  else addMine(game, spot.x, H / 2 + 1.5, spot.y, 'sinking');
}

export function updateMines(game: Game, dt: number) {
  const lvl = game.level!;
  const cfg = lvl.mines;
  if (!cfg) return;
  const surface = lvl.world[1] / 2;
  const t = game.time;
  for (const m of game.mines) {
    if (m.dead) continue;
    if (m.state === 'air') {
      m.vy -= 22 * dt;
      m.pos.y += m.vy * dt;
      m.pos.x += m.vx * dt;
      if (m.pos.y <= surface) {
        m.state = 'sinking';
        m.vx = 0;
        m.vy = Math.max(m.vy * 0.12, -2.5);
        splash(game, m.pos.x, true);
      }
    } else if (m.state === 'sinking') {
      const d = m.targetY - m.pos.y;
      const want = -clamp(Math.abs(d) * 0.8, 0.35, 1.5);
      m.vy += (want - m.vy) * Math.min(1, dt * 2);
      m.pos.y += m.vy * dt;
      if (m.pos.y <= m.targetY + 0.03) {
        m.state = 'armed';
        m.pos.y = m.targetY;
      }
    } else {
      m.pos.y = m.targetY + Math.sin(t * 0.8 + m.phase) * 0.2;
    }
    m.obj.position.set(m.pos.x, m.pos.y, 0);
    m.obj.rotation.y += dt * 0.4;
    if (m.kind === 'barrel') m.obj.rotation.z = m.state === 'air' ? m.obj.rotation.z + dt * 6 * Math.sign(m.vx || 1) : 0.4 + Math.sin(t * 0.6 + m.phase) * 0.2;
    else m.obj.rotation.z = m.state === 'armed' ? Math.sin(t * 0.6 + m.phase) * 0.15 : Math.sin(t * 3 + m.phase) * 0.3;
    if (m.kind === 'barrel') m.light.color.setHex(Math.sin(t * 4 + m.phase) > 0 ? 0x8dff3a : 0x3a8a10);
    else m.light.color.setHex(Math.sin(t * (m.state === 'armed' ? 6 : 14) + m.phase) > 0 ? 0xff2020 : 0x501010);
    if (m.state === 'air') continue;
    // any fish that touches a mine sets it off
    for (const f of game.npcs) {
      if (!f.dead && bodyDist(m.pos.x, m.pos.y, f) < m.r * 0.85) {
        explodeMine(game, m, false);
        break;
      }
    }
  }
  if (game.mines.some((m) => m.dead)) {
    for (const m of game.mines) if (m.dead) game.dyn.remove(m.obj);
    game.mines = game.mines.filter((m) => !m.dead);
  }
  if (!game.ending && game.mines.length < game.mineTarget) {
    // below the minimum the clock runs twice as fast
    game.mineTimer -= dt * (game.mines.length < cfg.min ? 2 : 1);
    if (game.mineTimer <= 0) {
      dropMine(game);
      game.mineTimer = cfg.delay[0] + game.rnd() * (cfg.delay[1] - cfg.delay[0]);
    }
  }
}

export function explodeMine(game: Game, m: Mine, touchedPlayer: boolean) {
  if (m.dead) return;
  m.dead = true;
  m.obj.visible = false;
  const blast = game.level!.mines!.blast;
  (m.kind === 'barrel' ? game.toxicFx : game.sparksFx).burst(m.pos.x, m.pos.y, 0.3, 40, 7, 0.8);
  game.bubblesFx.burst(m.pos.x, m.pos.y, 0, 25, 4, 1.2);
  for (const f of game.npcs) if (f.pos.distanceTo(m.pos) < blast + hl(f) * 0.5) f.dead = true;
  const p = game.player;
  const caught = touchedPlayer || (p !== null && game.alive && p.pos.distanceTo(m.pos) < blast * 0.6);
  if (caught && game.fury <= 0 && game.invuln <= 0) killPlayer(game, m.kind === 'barrel' ? 'Irradiated!' : 'BOOM!');
  // a replacement drifts down after a pause; the target count re-rolls.
  // Only start the countdown if it isn't already running, so a burst of
  // explosions can't keep pushing the next drop back.
  rollMineTarget(game);
  const d = game.level!.mines!.delay;
  if (game.mineTimer <= 0) game.mineTimer = d[0] + game.rnd() * (d[1] - d[0]);
}
