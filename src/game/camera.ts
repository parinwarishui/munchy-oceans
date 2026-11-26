// =============================================================================
// The camera: how far it zooms out, how it follows your fish, and helpers
// to turn a world position into a screen position for popups.
// =============================================================================

import * as THREE from 'three';
import type { Game } from './Game';
import { MAPS } from '../world/mapStyles';
import { clamp } from './actors';

/** Zoom so the view is `level.view` tall but never wider/taller than the world. */
export function fitCamera(game: Game) {
  const [W, H] = game.level!.world;
  const t = Math.tan(THREE.MathUtils.degToRad(game.camera.fov / 2));
  const a = game.camera.aspect;
  game.camZ = Math.min(game.level!.view / 2 / t, (H + game.air) / 2 / t, W / 2 / (t * a));
  game.halfH = t * game.camZ;
  game.halfW = game.halfH * a;
  const fog = game.scene.fog as THREE.Fog;
  fog.near = game.camZ + 6;
  fog.far = game.camZ + (MAPS[game.level!.map].fogFar ?? 95); // small fogFar = murky water
}

/** Dead-zone follow, clamped so the view never shows past the world edges. */
export function followCamera(game: Game, dt: number, snap = false) {
  const [W, H] = game.level!.world;
  let tx = game.cam.x;
  let ty = game.cam.y;
  const hold = game.ending?.won || game.rampage !== null;
  if (game.mode === 'play' && game.player && !hold) {
    const p = game.player.pos;
    const dzx = game.halfW * 0.28;
    const dzy = game.halfH * 0.22;
    if (p.x > tx + dzx) tx = p.x - dzx;
    if (p.x < tx - dzx) tx = p.x + dzx;
    if (p.y > ty + dzy) ty = p.y - dzy;
    if (p.y < ty - dzy) ty = p.y + dzy;
  } else if (!hold) {
    tx = Math.sin(game.time * 0.05) * W;
    ty = Math.sin(game.time * 0.11) * H;
  }
  tx = clamp(tx, -W / 2 + game.halfW, W / 2 - game.halfW);
  ty = clamp(ty, -H / 2 + game.halfH, H / 2 + game.air - game.halfH);
  const k = snap ? 1 : Math.min(1, dt * (game.mode === 'play' ? 5 : 0.6));
  game.cam.x += (tx - game.cam.x) * k;
  game.cam.y += (ty - game.cam.y) * k;
  game.shake = Math.max(0, game.shake - dt * 1.5);
  const sx = (Math.random() - 0.5) * game.shake;
  const sy = (Math.random() - 0.5) * game.shake;
  game.camera.position.set(game.cam.x + sx, game.cam.y + sy, game.camZ);
  game.camera.lookAt(game.cam.x + sx, game.cam.y + sy, 0);
}

export function toScreen(game: Game, x: number, y: number) {
  game.tmp3.set(x, y, 0).project(game.camera);
  return { x: ((game.tmp3.x + 1) / 2) * window.innerWidth, y: ((1 - game.tmp3.y) / 2) * window.innerHeight };
}

export function popup(game: Game, text: string, x: number, y: number, cls = '') {
  const s = toScreen(game, x, y);
  game.hud.popup(text, s.x, s.y, cls);
}
