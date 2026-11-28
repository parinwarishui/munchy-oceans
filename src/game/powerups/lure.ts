// =============================================================================
// Loony lure (bait bubble): a metal lure on a line swims off the map and every
// fish bigger than you chases it out.
// =============================================================================

import * as THREE from 'three';
import type { Game } from '../Game';
import { clamp } from '../actors';
import { popup } from '../camera';

/** Low-poly metal crankbait with a hook (the loony lure). */
export function buildLure() {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0xd3dae3, metalness: 0.55, roughness: 0.25, flatShading: true, emissive: 0x1c2533 });
  const back = new THREE.MeshStandardMaterial({ color: 0x2f6fd0, metalness: 0.4, roughness: 0.3, flatShading: true });
  const dark = new THREE.MeshStandardMaterial({ color: 0x3a3f47, metalness: 0.7, roughness: 0.35, flatShading: true });
  const body = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), metal);
  body.scale.set(1.25, 0.5, 0.32);
  const stripe = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), back);
  stripe.scale.set(1.05, 0.25, 0.26);
  stripe.position.y = 0.16;
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.42, 4), metal);
  tail.rotation.z = -Math.PI / 2;
  tail.position.x = -0.72;
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 4), new THREE.MeshBasicMaterial({ color: 0xd21f2a }));
  eye.position.set(0.34, 0.06, 0.15);
  const lip = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.2), new THREE.MeshStandardMaterial({ color: 0xe8f2ff, transparent: true, opacity: 0.6 }));
  lip.position.set(0.72, -0.08, 0);
  lip.rotation.z = -0.6;
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.03, 4, 10, Math.PI * 1.5), dark);
  hook.position.set(0.05, -0.36, 0);
  hook.rotation.z = Math.PI * 0.75;
  g.add(body, stripe, tail, eye, lip, hook);
  g.scale.setScalar(1.4);
  return g;
}

/** Loony lure: a metal fish on a line swims off the map, and every fish bigger
 * than you that is in the map right now chases it out. */
export function startLure(game: Game, at: THREE.Vector2) {
  const p = game.player!;
  if (game.lure) removeLure(game);
  const dir = p.pos.x >= 0 ? 1 : -1; // out through the nearest side
  const obj = buildLure();
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
    new THREE.LineBasicMaterial({ color: 0xeef4fa, transparent: true, opacity: 0.55 }),
  );
  line.frustumCulled = false;
  game.dyn.add(obj, line);
  game.lure = { pos: at.clone(), dir, obj, line, t: 0 };
  const [W] = game.level!.world;
  let n = 0;
  for (const f of game.npcs) {
    if (f.dead || f.golden || f.shrunk || f.lured || f.tier <= game.playerTier) continue;
    if (Math.abs(f.pos.x) > W / 2 + 2) continue; // not in the map yet
    f.lured = true;
    f.spook = 0;
    f.jet = 0;
    f.puffT = 0;
    n++;
  }
  popup(game, n ? 'LOONY LURE!' : 'LURE!', at.x, at.y, 'bonus');
  updateLure(game, 0);
}

export function removeLure(game: Game) {
  if (!game.lure) return;
  game.dyn.remove(game.lure.obj, game.lure.line);
  game.lure.line.geometry.dispose();
  game.lure = null;
}

export function updateLure(game: Game, dt: number) {
  const L = game.lure;
  if (!L) return;
  const [W, H] = game.level!.world;
  if (!game.rampage) {
    L.t += dt;
    L.pos.x += L.dir * 7 * Math.min(1, 0.25 + L.t / 0.8) * dt;
    L.pos.y = clamp(L.pos.y + Math.sin(L.t * 2.6) * dt * 1.2, -H / 2 + 1, H / 2 - 1);
  }
  L.obj.position.set(L.pos.x, L.pos.y, 0.3);
  L.obj.rotation.y = L.dir > 0 ? 0 : Math.PI;
  L.obj.rotation.x = Math.sin(L.t * 14) * 0.35; // crankbait wobble
  const top = H / 2 + (game.openSky ? game.air : 0.5);
  const pos = L.line.geometry.getAttribute('position') as THREE.BufferAttribute;
  pos.setXYZ(0, L.pos.x + L.dir * 0.55, L.pos.y + 0.05, 0.3);
  pos.setXYZ(1, L.pos.x - L.dir * 2.5, top, 0.3);
  pos.needsUpdate = true;
  if (Math.abs(L.pos.x) > W / 2 + 14 || L.t > 14) removeLure(game);
}
