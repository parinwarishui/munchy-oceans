// =============================================================================
// THE GAME: one object that holds everything happening in a level right now
// (all the fish, the score, timers, the camera...) and runs the main loop.
//
// Each frame, step() calls every system in a fixed order. The systems live in
// their own files in this folder and are plain functions that get this Game
// object as their first argument, e.g. updateVolcanoes(game, dt):
//
//   player.ts      your fish            fishAI.ts      the other fish
//   spawning.ts    fish arriving        collisions.ts  eating and being eaten
//   flow.ts        timers, win/lose     camera.ts      following your fish
//   visuals.ts     drawing              hudData.ts     numbers for the HUD
//   hazards/       mines, ink, pelicans, volcanoes, jellies, oysters
//   powerups/      bubbles, lure, first fury
//
// main.ts talks to the game only through play(), demo(), clear() and setPaused(),
// and hears back through the `events` callbacks (onEnd, onPause).
// =============================================================================

import * as THREE from 'three';
import { fitCamera, followCamera } from './camera';
import { collide } from './collisions';
import { Particles, PlumeFx } from './effects/particles';
import { npcEats, updateNpcs } from './fishAI';
import { updateEnding, updateTimers } from './flow';
import { updateInk } from './hazards/ink';
import { addMine, pickMineSpot, rollMineTarget } from './hazards/mines';
import { updatePelicans } from './hazards/pelicans';
import { makeJelly, makeOyster, updateHazards } from './hazards/seabed';
import { makeVolcano, updateVolcanoes } from './hazards/volcanoes';
import { edgeWarnings, hudFrame } from './hudData';
import { spawnPlayer, updatePlayer } from './player';
import { BUBBLE_ICON, emojiTexture } from './powerups/bubbles';
import { updateLure } from './powerups/lure';
import { hashString, mulberry32 } from './random';
import { populate, spawn } from './spawning';
import type { Actor, Bubble, GameEvents, InkCloud, Jelly, Lure, Mine, Npc, Oyster, Pelican, Plankton, Plastic, Rampage, Volcano } from './types';
import { drawHitboxes, updateVisuals } from './visuals';
import type { Hud } from '../ui/hud';
import type { BubbleKind, Level } from '../levels/schema';
import { AIR, MAPS, resolveTheme } from '../world/mapStyles';
import { Ocean } from '../world/Ocean';
import { setupDarkness, updateDarkness } from './darkness';
import { setupPlankton, updatePlankton } from './plankton';
import { setupPlastic, updatePlastic } from './hazards/plastic';
import { dotTexture, ringTexture } from '../world/textures';

export class Game {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(42, 1, 0.1, 600);
  ocean: Ocean | null = null;
  dyn = new THREE.Group();
  bubblesFx: Particles;
  sparksFx: Particles;
  sprayFx: Particles;
  toxicFx: Particles;
  emberFx: Particles;
  plumeFx: PlumeFx;
  smokeFx: PlumeFx;

  level: Level | null = null;
  mode: 'none' | 'demo' | 'play' = 'none';
  paused = false;

  npcs: Npc[] = [];
  player: Actor | null = null;
  mines: Mine[] = [];
  jellies: Jelly[] = [];
  oysters: Oyster[] = [];
  bubbles: Bubble[] = [];
  rocks: { pos: THREE.Vector2; r: number }[] = [];
  openSky = false;
  air = 0; // sky visible above the waterline (open-sky maps)
  dropping = false; // player falling in from the sky
  mineTarget = 0;
  mineTimer = 0;
  inks: InkCloud[] = [];
  pelicans: Pelican[] = [];
  pelicanTimer = 0;
  volcanoes: Volcano[] = [];
  inked = 0; // player caught in ink: wobbles in circles
  lure: Lure | null = null; // loony lure: drags every bigger fish off the map
  plankton: Plankton[] = []; // glowing plankton (dark maps)
  plastics: Plastic[] = []; // plastic litter (swamp)
  planktonPoints: THREE.Points | null = null;
  lureLight: THREE.PointLight | null = null; // the light on your fish's lure (dark maps)
  rampage: Rampage | null = null; // first fury: auto-dash eating everything on screen
  bubbleTex = new Map<BubbleKind, THREE.Texture>();

  time = 0;
  levelTime = 0;
  stage = 0;
  growth = 0;
  score = 0;
  scoreAtStart = 0;
  lives = 3;
  frenzy = 0;
  frenzyLevel = 0;
  invuln = 0;
  speedBoost = 0;
  fury = 0;
  stunAll = 0;
  alive = false;
  respawn = 0;
  // won: 'exit' (fish clear the screen, you glide to the centre) then 'banner'
  ending: { won: boolean; reason: string; timer: number; phase: 'exit' | 'banner' } | null = null;
  shake = 0; // camera shake (first fury)
  deaths = 0;
  eaten = new Map<string, number>();
  pearls = 0;
  perfectBonus = 0;
  timeBonus = 0;

  spawnAcc: number[] = [];
  bubbleAcc = 0;
  goldenTimer = 0;
  groupSeq = 0;
  rnd: () => number = Math.random;

  cam = new THREE.Vector2();
  camZ = 20;
  halfW = 10;
  halfH = 8;

  keys = new Set<string>();
  pointer = new THREE.Vector2();
  pointerActive = false;
  raycaster = new THREE.Raycaster();
  plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  tmp3 = new THREE.Vector3();
  last = performance.now();

  showHitboxes = false;
  hitLines: THREE.LineSegments | null = null;

  constructor(
    container: HTMLElement,
    public hud: Hud,
    public events: GameEvents,
    public debug = false,
  ) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(this.renderer.domElement);
    this.scene.fog = new THREE.Fog(0x1c6b9a, 30, 110);
    this.scene.add(this.dyn);

    this.bubblesFx = new Particles(
      400,
      new THREE.PointsMaterial({ size: 0.22, map: ringTexture, transparent: true, depthWrite: false }),
      2.5,
    );
    this.sparksFx = new Particles(
      200,
      new THREE.PointsMaterial({
        size: 0.35,
        map: dotTexture,
        color: 0xffb347,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
      -1,
    );
    this.sprayFx = new Particles(
      200,
      new THREE.PointsMaterial({ size: 0.25, map: dotTexture, color: 0xffffff, transparent: true, depthWrite: false }),
      -14,
    );
    this.toxicFx = new Particles(
      200,
      new THREE.PointsMaterial({ size: 0.4, map: dotTexture, color: 0x9dff3a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
      -0.5,
    );
    this.emberFx = new Particles(
      300,
      new THREE.PointsMaterial({ size: 0.32, map: dotTexture, color: 0xff7a1a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
      -4,
    );
    this.plumeFx = new PlumeFx(900, true, 2.2, 0);
    this.smokeFx = new PlumeFx(260, false, 0.6, 0.4);
    this.scene.add(this.bubblesFx.points, this.sparksFx.points, this.sprayFx.points, this.toxicFx.points, this.emberFx.points);
    this.scene.add(this.smokeFx.points, this.plumeFx.points);

    for (const k of Object.keys(BUBBLE_ICON) as BubbleKind[]) this.bubbleTex.set(k, emojiTexture(BUBBLE_ICON[k]));

    this.onResize();
    window.addEventListener('resize', () => this.onResize());
    this.bindInput();
    requestAnimationFrame(() => this.loop());
  }

  // ---- public API -----------------------------------------------------------

  /** Attract-mode: the level runs without a player behind the menu. */
  demo(level: Level) {
    this.load(level);
    this.mode = 'demo';
    this.alive = false;
    this.hud.setVisible(false);
    populate(this);
  }

  play(level: Level, carry?: { score: number; lives: number }) {
    this.load(level);
    this.mode = 'play';
    this.score = carry?.score ?? 0;
    this.scoreAtStart = this.score;
    this.lives = carry?.lives ?? level.lives;
    this.hud.setVisible(true);
    populate(this);
    spawnPlayer(this, true);
    this.hud.banner(level.name, 'title');
    this.hud.update(hudFrame(this));
  }

  /** Empty the scene (e.g. behind the home screen). */
  clear() {
    this.unload();
    this.level = null;
    this.hud.setVisible(false);
  }

  setPaused(p: boolean) {
    if (this.mode !== 'play' || this.ending) return;
    this.paused = p;
    this.events.onPause(p);
  }

  get isPlaying() {
    return this.mode === 'play' && !this.ending;
  }

  // ---- level setup -----------------------------------------------------------

  load(level: Level) {
    this.unload();
    this.level = level;
    this.rnd = mulberry32(hashString(level.name));
    this.paused = false;
    this.ending = null;
    this.time = 0;
    this.levelTime = 0;
    this.stage = 0;
    this.growth = 0;
    this.frenzy = 0;
    this.frenzyLevel = 0;
    this.invuln = 0;
    this.speedBoost = 0;
    this.fury = 0;
    this.stunAll = 0;
    this.shake = 0;
    this.deaths = 0;
    this.pearls = 0;
    this.perfectBonus = 0;
    this.timeBonus = 0;
    this.eaten.clear();
    this.spawnAcc = level.species.map(() => this.rnd());
    this.bubbleAcc = 0;
    this.goldenTimer = 15 + this.rnd() * 15;
    this.pelicanTimer = level.pelicans ? level.pelicans.every[0] * 0.5 + this.rnd() * 4 : 0;

    const th = resolveTheme(level.map, level.theme);
    this.openSky = MAPS[level.map].openSky;
    this.air = this.openSky ? AIR : 0;
    this.dropping = false;
    this.mineTarget = 0;
    this.scene.background = new THREE.Color(th.water);
    (this.scene.fog as THREE.Fog).color.set(th.water);
    this.ocean = new Ocean(level, this.rnd);
    this.scene.add(this.ocean.group);

    const [, H] = level.world;
    const rockMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(th.rock), flatShading: true, roughness: 0.9 });
    const rockGeo = new THREE.IcosahedronGeometry(1, 0);
    for (const o of level.obstacles) {
      const g = new THREE.Group();
      const n = 2 + Math.floor(this.rnd() * 2);
      for (let k = 0; k < n; k++) {
        const m = new THREE.Mesh(rockGeo, rockMat);
        const s = o.radius * (k === 0 ? 1 : 0.55 + this.rnd() * 0.3);
        m.scale.set(s * 1.05, s, s * 0.8);
        m.position.set(k === 0 ? 0 : (this.rnd() - 0.5) * o.radius, k === 0 ? 0 : -o.radius * 0.4, (this.rnd() - 0.5) * 0.6);
        m.rotation.set(this.rnd() * 3, this.rnd() * 3, this.rnd() * 3);
        g.add(m);
      }
      g.position.set(o.pos[0], o.pos[1], -0.2);
      this.dyn.add(g);
      this.rocks.push({ pos: new THREE.Vector2(o.pos[0], o.pos[1]), r: o.radius });
    }

    for (const hz of level.hazards) this.jellies.push(makeJelly(this, hz.pos[0], hz.pos[1], hz.range));
    if (level.mines) {
      // start with the minimum already in the water, then top up over time
      for (let i = 0; i < level.mines.min; i++) {
        const spot = pickMineSpot(this, true);
        addMine(this, spot.x, spot.y, spot.y, 'armed');
      }
      rollMineTarget(this);
      this.mineTimer = 1 + this.rnd() * 2;
    }
    for (const o of level.oysters) this.oysters.push(makeOyster(this, o.x, -H / 2 + 0.55));
    for (const v of level.volcanoes) this.volcanoes.push(makeVolcano(this, v.x, v.height));
    this.inked = 0;
    this.lure = null;
    this.rampage = null;
    setupDarkness(this, th);
    setupPlankton(this);
    setupPlastic(this);

    fitCamera(this);
    this.cam.set(0, 0);
    followCamera(this, 0, true);
  }

  unload() {
    for (const n of this.npcs) this.dyn.remove(n.parts.root);
    this.npcs = [];
    if (this.player) this.dyn.remove(this.player.parts.root);
    this.player = null;
    for (const c of [...this.dyn.children]) this.dyn.remove(c);
    this.mines = [];
    this.jellies = [];
    this.oysters = [];
    this.bubbles = [];
    this.inks = [];
    this.pelicans = [];
    this.volcanoes = [];
    this.plumeFx.clear();
    this.smokeFx.clear();
    this.rocks = [];
    this.lure = null;
    this.rampage = null;
    this.plankton = [];
    this.planktonPoints = null;
    this.plastics = [];
    this.lureLight = null;
    if (this.ocean) {
      this.scene.remove(this.ocean.group);
      this.ocean.dispose();
      this.ocean = null;
    }
    this.bubblesFx.clear();
    this.sparksFx.clear();
    this.sprayFx.clear();
    this.toxicFx.clear();
    this.emberFx.clear();
    this.hud.clearTransient();
    this.mode = 'none';
  }

  // ---- special traits ----------------------------------------------------------

  // ---- pelicans (open-sky maps) ---------------------------------------------------

  // ---- sea volcanoes (trench) ------------------------------------------------------

  // ---- actors -------------------------------------------------------------

  get stageSize() {
    return this.level!.stages[this.stage].size;
  }

  get playerTier() {
    return this.stage + 1;
  }

  // ---- input -----------------------------------------------------------------

  bindInput() {
    const el = this.renderer.domElement;
    const setPointer = (e: PointerEvent) => {
      this.pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
      this.pointerActive = true;
    };
    el.addEventListener('pointermove', setPointer);
    el.addEventListener('pointerdown', setPointer);
    const move = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'];
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (move.includes(k)) {
        this.keys.add(k);
        this.pointerActive = false;
        e.preventDefault();
      }
      if ((k === 'escape' || k === 'p') && this.mode === 'play' && !this.ending) this.setPaused(!this.paused);
      if (k === 'h' && this.debug) this.showHitboxes = !this.showHitboxes;
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => {
      this.keys.clear();
      if (this.isPlaying && !this.paused) this.setPaused(true);
    });
  }

  onResize() {
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    if (this.level) fitCamera(this);
  }

  // ---- camera -------------------------------------------------------------

  // ---- main loop --------------------------------------------------------------

  loop() {
    const now = performance.now();
    const dt = Math.min((now - this.last) / 1000, 0.05);
    this.last = now;
    if (this.level && this.mode !== 'none' && !this.paused) {
      this.time += dt;
      this.step(dt);
      this.ocean?.update(this.time, dt, this.camera);
    }
    this.renderer.render(this.scene, this.camera);
    requestAnimationFrame(() => this.loop());
  }

  step(dt: number) {
    const play = this.mode === 'play';
    if (play) this.levelTime += dt;
    this.stunAll = Math.max(0, this.stunAll - dt);
    if (play) updateTimers(this, dt);
    if (play) updatePlayer(this, dt);
    updateNpcs(this, dt);
    updateHazards(this, dt);
    updateInk(this, dt);
    updateVolcanoes(this, dt);
    updatePelicans(this, dt);
    updateLure(this, dt);
    updatePlankton(this, dt);
    updatePlastic(this, dt);
    const won = this.ending?.won ?? false;
    if (play && !won) collide(this);
    if (!won) npcEats(this);
    spawn(this, dt);
    this.npcs = this.npcs.filter((f) => {
      if (f.dead) {
        this.dyn.remove(f.parts.root);
        if (f.stars) this.dyn.remove(f.stars);
      }
      return !f.dead;
    });
    followCamera(this, dt);
    updateVisuals(this, dt);
    updateDarkness(this);
    drawHitboxes(this);
    this.bubblesFx.update(dt);
    this.sparksFx.update(dt);
    this.sprayFx.update(dt);
    this.toxicFx.update(dt);
    this.emberFx.update(dt);
    const sc = this.renderer.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)));
    this.plumeFx.setScale(sc);
    this.smokeFx.setScale(sc);
    this.plumeFx.update(dt);
    this.smokeFx.update(dt);
    if (play) {
      this.hud.update(hudFrame(this));
      this.hud.warnings(edgeWarnings(this));
      updateEnding(this, dt);
    }
  }

  // ---- player -------------------------------------------------------------------

  // ---- collision helpers ------------------------------------------------------

  // Hitboxes. Body = capsule along the fish (fins/tail excluded). Mouth = circle
  // near the snout; something is eaten when its body touches the eater's mouth
  // circle. The player's mouth is enlarged by level.player.bite so eating feels
  // generous; predators get a slightly smaller mouth against the player.

  // ---- NPC AI ---------------------------------------------------------------

  // ---- player collisions --------------------------------------------------------

  // ---- loony lure ----------------------------------------------------------------

  // ---- first fury -----------------------------------------------------------------

  // ---- hazards, oysters, bubbles ------------------------------------------------

  // ---- spawning --------------------------------------------------------------

  // ---- visuals ---------------------------------------------------------------

  // ---- debug: hitbox overlay (press H with ?debug) ------------------------------

  // ---- HUD feeds -----------------------------------------------------------

}
