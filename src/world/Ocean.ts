// =============================================================================
// THE OCEAN: the scenery behind the action (sky, water, seabed, decorations).
// Nothing here affects gameplay.
//
// new Ocean(level) builds the shared skeleton (skeleton.ts) and then the
// decorations for the level's map (maps/<map>.ts), using pieces from props.ts.
// Decorations spread well past the world edges so the backdrop never ends on
// screen. update() animates swaying kelp, rays, smoke and bubbles each frame.
// =============================================================================

import * as THREE from 'three';
import type { Level } from '../levels/schema';
import { MAPS, resolveTheme, type MapKind, type Theme } from './mapStyles';
import { buildCave } from './maps/cave';
import { buildKelpForest } from './maps/kelp';
import { buildPier } from './maps/pier';
import { buildPurple } from './maps/purple';
import { buildReef } from './maps/reef';
import { buildRuins } from './maps/ruins';
import { buildShipwreck } from './maps/shipwreck';
import { buildTrench } from './maps/trench';
import { buildSwamp } from './maps/swamp';
import { buildWasteland } from './maps/wasteland';
import type { Sway } from './shared';
import { buildCaveShell, buildDome, buildLights, buildRays, buildSeabed, buildSnow, buildSurfaceAndSky, buildVents, buildNearWall } from './skeleton';

export class Ocean {
  readonly group = new THREE.Group();
  dome!: THREE.Mesh;
  surfaceTex: THREE.Texture | null = null;
  sway: Sway[] = [];
  rays: { mat: THREE.MeshBasicMaterial; phase: number; base: number }[] = [];
  pulses: { mat: THREE.MeshStandardMaterial; phase: number; base: number }[] = [];
  snow!: THREE.Points;
  vents!: THREE.Points;
  ventData: { x: number; z: number; y: number; speed: number; phase: number }[] = [];
  mats = new Map<string, THREE.MeshStandardMaterial>();
  smoke: THREE.Points | null = null;
  smokeData: { x: number; y0: number; z: number; y: number; speed: number; phase: number; drift: number }[] = [];
  ownGeos: THREE.BufferGeometry[] = [];

  th: Theme;
  W: number;
  H: number;
  top: number;
  bottom: number;
  spread: number;
  kind: MapKind;
  darkness: number; // 0..1, from the level: dims the lights and the backdrop

  constructor(level: Level, public rnd: () => number) {
    this.kind = level.map;
    this.darkness = level.darkness;
    const style = MAPS[level.map];
    this.th = resolveTheme(level.map, level.theme);
    [this.W, this.H] = level.world;
    this.top = this.H / 2;
    this.bottom = -this.H / 2;
    this.spread = this.W / 2 + 80;

    buildLights(this);
    buildDome(this, style.openSky);
    if (style.openSky) buildSurfaceAndSky(this);
    if (this.kind === 'cave') buildCaveShell(this);
    else buildSeabed(this);

    switch (this.kind) {
      case 'reef':
        buildReef(this);
        break;
      case 'pier':
        buildPier(this);
        break;
      case 'shipwreck':
        buildShipwreck(this);
        break;
      case 'cave':
        buildCave(this);
        break;
      case 'ruins':
        buildRuins(this);
        break;
      case 'kelp':
        buildKelpForest(this);
        break;
      case 'purple':
        buildPurple(this);
        break;
      case 'wasteland':
        buildWasteland(this);
        break;
      case 'trench':
        buildTrench(this);
        break;
      case 'swamp':
        buildSwamp(this);
        break;
    }
    if (this.darkness > 0) buildNearWall(this);
    if (style.rays > 0) buildRays(this, style.rays);
    buildSnow(this);
    buildVents(this);
  }

  // ---- helpers ---------------------------------------------------------------

  r(a = 0, b = 1) {
    return a + this.rnd() * (b - a);
  }
  pick<T>(arr: readonly T[]) {
    return arr[Math.floor(this.rnd() * arr.length)];
  }
  mat(color: string, extra: THREE.MeshStandardMaterialParameters = {}) {
    const key = color + JSON.stringify(extra);
    let m = this.mats.get(key);
    if (!m) {
      m = new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.85, ...extra });
      this.mats.set(key, m);
    }
    return m;
  }
  glowMat(color: string, intensity = 0.9) {
    const m = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, flatShading: true });
    this.pulses.push({ mat: m, phase: this.r(0, 6), base: intensity });
    return m;
  }
  mesh(
    geo: THREE.BufferGeometry,
    m: THREE.Material,
    p: [number, number, number],
    s: [number, number, number] | number = 1,
    rot: [number, number, number] = [0, 0, 0],
    parent: THREE.Object3D = this.group,
  ) {
    const o = new THREE.Mesh(geo, m);
    o.position.set(...p);
    if (typeof s === 'number') o.scale.setScalar(s);
    else o.scale.set(...s);
    o.rotation.set(...rot);
    parent.add(o);
    return o;
  }
  geo<T extends THREE.BufferGeometry>(g: T) {
    this.ownGeos.push(g);
    return g;
  }
  /** Per-face colours (low-poly bands / variation) on a non-indexed copy. */
  faceColors(geo: THREE.BufferGeometry, color: (cx: number, cy: number, cz: number, i: number) => THREE.Color) {
    const g = this.geo(geo.index ? geo.toNonIndexed() : geo.clone());
    const p = g.getAttribute('position');
    const c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i += 3) {
      const cx = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3;
      const cy = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
      const cz = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
      const col = color(cx, cy, cz, i / 3);
      for (let k = 0; k < 3; k++) c.set([col.r, col.g, col.b], (i + k) * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    g.computeVertexNormals();
    return g;
  }
  vcMat(extra: THREE.MeshStandardMaterialParameters = {}) {
    return this.mat('#ffffff', { vertexColors: true, ...extra });
  }
  addSway(obj: THREE.Object3D, amp: number, speed = 0.8, axis: 'x' | 'z' = 'z') {
    this.sway.push({ obj, phase: this.r(0, 6), amp, speed, axis });
  }
  xs(count: number, z0: number, z1: number) {
    return Array.from({ length: count }, () => ({ x: this.r(-this.spread, this.spread), z: this.r(z0, z1) }));
  }

  // ---- shared skeleton ---------------------------------------------------------

  // ---- reusable decor pieces -----------------------------------------------------

  // ---- map: coral reef -------------------------------------------------------------

  // ---- map: city pier -------------------------------------------------------------

  // ---- map: sunken pirate ship ------------------------------------------------------

  // ---- map: cave -----------------------------------------------------------------------

  // ---- map: open-sea ruins --------------------------------------------------------------

  // ---- map: kelp forest ----------------------------------------------------------------

  // ---- map: purple canyon sea -----------------------------------------------------------

  // ---- map: radioactive wasteland ------------------------------------------------------

  // ---- map: deep trench ------------------------------------------------------------------

  // ---- per frame -----------------------------------------------------------------------

  update(t: number, dt: number, camera: THREE.Camera) {
    this.dome.position.copy(camera.position);
    if (this.surfaceTex) {
      this.surfaceTex.offset.x = t * 0.01;
      this.surfaceTex.offset.y = Math.sin(t * 0.2) * 0.03;
    }
    for (const s of this.sway) s.obj.rotation[s.axis] = Math.sin(t * s.speed + s.phase) * s.amp;
    for (const r of this.rays) r.mat.opacity = r.base * (0.6 + 0.4 * Math.sin(t * 0.35 + r.phase));
    for (const p of this.pulses) p.mat.emissiveIntensity = p.base * (0.7 + 0.3 * Math.sin(t * 1.3 + p.phase));

    const sp = this.snow.geometry.getAttribute('position') as THREE.BufferAttribute;
    const cx = camera.position.x;
    for (let i = 0; i < sp.count; i++) {
      let x = sp.getX(i) + dt * 0.15;
      let y = sp.getY(i) - dt * 0.12;
      if (x - cx > 45) x -= 90;
      if (x - cx < -45) x += 90;
      if (y < this.bottom) y += this.H;
      sp.setXY(i, x, y);
    }
    sp.needsUpdate = true;

    if (this.smoke) {
      const smp = this.smoke.geometry.getAttribute('position') as THREE.BufferAttribute;
      this.smokeData.forEach((d, i) => {
        d.y += d.speed * dt;
        if (d.y > d.y0 + 9) d.y = d.y0;
        const k = d.y - d.y0;
        smp.setXYZ(i, d.x + d.drift * k + Math.sin(t + d.phase) * 0.2 * k * 0.3, d.y, d.z);
      });
      smp.needsUpdate = true;
    }
    const vp = this.vents.geometry.getAttribute('position') as THREE.BufferAttribute;
    this.ventData.forEach((v, i) => {
      v.y += v.speed * dt;
      if (v.y > this.top) v.y = this.bottom - 0.2;
      vp.setXYZ(i, v.x + Math.sin(t * 2 + v.phase) * 0.15, v.y, v.z);
    });
    vp.needsUpdate = true;
  }

  dispose() {
    for (const g of this.ownGeos) g.dispose();
    for (const m of this.mats.values()) m.dispose();
    for (const p of this.pulses) p.mat.dispose();
    for (const r of this.rays) r.mat.dispose();
    this.group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.material && !(m.material instanceof THREE.MeshStandardMaterial)) (m.material as THREE.Material).dispose();
    });
    this.surfaceTex?.dispose();
  }
}
