// =============================================================================
// The shapes of the things the game keeps track of: fish (actors), mines,
// volcanoes, pelicans, bubbles... Only types, no code.
// =============================================================================

import * as THREE from 'three';
import type { FishParts } from '../fish/model';
import type { Look } from '../fish/types';
import type { Behavior, BubbleKind, Species } from '../levels/schema';
import type { PelicanParts } from './hazards/pelicanModel';

export interface LevelResult {
  won: boolean;
  reason: string;
  levelScore: number;
  total: number;
  lives: number;
  eaten: { id: string; count: number }[];
  pearls: number;
  perfectBonus: number;
  timeBonus: number;
  deaths: number;
}

export interface GameEvents {
  onEnd(result: LevelResult): void;
  onPause(paused: boolean): void;
}

export interface Actor {
  parts: FishParts;
  look: Look;
  h: number; // body half-height / half-length
  k: number; // body half-length per unit of size (see lookMetrics)
  pos: THREE.Vector2;
  vel: THREE.Vector2;
  size: number; // area-equivalent radius (level-file units)
  tier: number;
  speed: number;
  facing: number;
  yaw: number;
  phase: number;
  mouth: number;
  stun: number;
  z: number;
  stars: THREE.Group | null;
  inflate: number; // pufferfish puff 0..1 (widens the hitbox)
  scale: number; // current size multiplier (magic mushroom shrinks it)
  scaleTo: number;
}

export interface Npc extends Actor {
  sp: Species | null; // null for the golden herring
  golden: boolean;
  behavior: Behavior;
  dir: number;
  targetY: number;
  retarget: number;
  group: number;
  apex: boolean; // never edible this level: swims straight across
  trait: 'puff' | 'ink' | null;
  puffT: number; // seconds left puffed up
  inkCd: number; // cuttlefish: ink cooldown
  spook: number; // fled from an ink cloud: dashes sideways
  snack: Plastic | null; // a piece of plastic it mistook for food and is swimming to
  shrunk: boolean; // hit by a magic mushroom: permanently small and edible
  lured: boolean; // chasing the loony lure off the map (harmless)
  exiting: boolean; // level won: swimming off screen
  jet: number; // cuttlefish: jet-escape time left
  jetDir: THREE.Vector2;
  chase: number;
  rest: number;
  keen: boolean; // a hunter that has decided to go after you (re-decided every few seconds)
  think: number; // seconds until a hunter re-decides whether to chase you
  aim: THREE.Vector2; // where a chasing hunter is heading (updated in hops, not every frame)
  aimT: number; // seconds until the aim point is updated
  giveUp: number; // how long this chase may last before the hunter gives up
  dead: boolean;
}

export type MineState = 'air' | 'sinking' | 'armed';

export interface Mine {
  kind: 'mine' | 'barrel';
  pos: THREE.Vector2;
  vx: number;
  vy: number;
  targetY: number;
  state: MineState;
  r: number;
  obj: THREE.Group;
  light: THREE.MeshBasicMaterial;
  phase: number;
  dead: boolean;
}

export interface InkCloud {
  puffs: THREE.Sprite[];
  pos: THREE.Vector2;
  owner: Npc;
  t: number;
  life: number;
}

export type VolcanoState = 'idle' | 'rumble' | 'blast';

export interface Volcano {
  x: number;
  base: number; // seabed y
  height: number; // max plume height
  state: VolcanoState;
  t: number;
  plumeH: number;
  obj: THREE.Group;
  lava: THREE.MeshBasicMaterial; // crater pool + lava streaks
  rock: THREE.MeshStandardMaterial;
  glow: THREE.Sprite;
  smokeT: number; // smoke keeps rolling out for a bit after a blast
}

export type PelicanState = 'fly' | 'descend' | 'skim' | 'climb';

export interface Pelican {
  parts: PelicanParts;
  pos: THREE.Vector2;
  dir: number;
  cruiseY: number;
  state: PelicanState;
  t: number;
  skimAt: number; // x where it starts skimming
  skimLeft: number; // distance left to skim
  dived: boolean;
  dead: boolean;
}

export interface Jelly {
  anchor: THREE.Vector2;
  pos: THREE.Vector2;
  range: number;
  phase: number;
  obj: THREE.Group;
  bell: THREE.Object3D;
  cd: number;
}

export type OysterState = 'closed' | 'opening' | 'open' | 'closing';

export interface Oyster {
  x: number;
  y: number;
  state: OysterState;
  t: number;
  pearl: 'white' | 'black' | null;
  lid: THREE.Group;
  pearlMesh: THREE.Mesh;
}

export interface Lure {
  pos: THREE.Vector2;
  dir: number;
  obj: THREE.Group;
  line: THREE.Line;
  t: number;
}

export type PlasticKind = 'bottle' | 'can' | 'scrap';

/** A piece of plastic litter. A fish that bites it holds it for a moment (choking), then spits it out. */
export interface Plastic {
  kind: PlasticKind;
  pos: THREE.Vector2;
  vel: THREE.Vector2;
  obj: THREE.Object3D;
  spin: number;
  heldBy: Actor | null; // the fish choking on it right now
  holdT: number; // seconds left before it's spat out
  cooldown: number; // just spat out: can't be bitten again yet
}

/** One speck of glowing plankton. When eaten it reappears elsewhere and `gen` goes up. */
export interface Plankton {
  pos: THREE.Vector2;
  phase: number; // offsets its drifting and twinkling
  gen: number;
}

export type RampageTarget =
  | { kind: 'fish'; f: Npc }
  | { kind: 'bubble'; b: Bubble }
  | { kind: 'pearl'; o: Oyster }
  | { kind: 'plankton'; p: Plankton; gen: number };

export interface Rampage {
  origin: THREE.Vector2;
  queue: RampageTarget[];
  t: number; // time on the current target
  total: number;
  back: boolean; // heading home
}

export interface Bubble {
  pos: THREE.Vector2;
  kind: BubbleKind;
  obj: THREE.Group;
  phase: number;
  dead: boolean;
}
