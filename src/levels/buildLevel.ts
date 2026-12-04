// =============================================================================
// BUILD LEVEL: turns one short CAMPAIGN row into a complete level object (the
// same format as a custom level JSON file; see schema.ts).
//
// Everything that should be consistent across levels is computed here:
//   - sizes:   each tier is RATIO times bigger than the one before, and at stage
//              k you are bigger than tier k fish but smaller than tier k+1
//   - spawns:  small fish come often and in numbers, big fish rarely
//   - growth:  how many fish you must eat per stage (later levels need more)
//   - world:   early levels play in a smaller patch of sea
//   - layout:  oysters, jellies, volcanoes and rocks spread along the seabed
// =============================================================================

import { FISH, fishDef, type FishName } from "../fish/catalog";
import type { MapKind } from "../world/mapStyles";
import { CAMPAIGN, HEROES, type CampaignRow, type FishRef } from "./campaign";

// ---- tuning tables (index 0 = tier 1) ------------------------------------------
const TIER_RATE = [0.75, 0.42, 0.3, 0.2, 0.13]; // spawns per second
const TIER_MAX = [40, 7, 5, 3, 2]; // most alive at once
const GROWTH = [1, 2, 3, 4, 5]; // growth-bar points for eating one
const POINTS = [10, 25, 45, 70, 110]; // score for eating one
const SIZE0 = 0.36; // size of tier 1 fish
const RATIO = 1.55; // each tier is this much bigger (first level)
const RATIO_LATE = 1.85; // ...growing to this by the last level, so late fish (and sharks) are big
const TIER1_SCALE = 0.8; // the first fish you eat are extra small, so you start out clearly bigger

/** Full-size world and visible height for each map. */
const MAP_SIZE: Record<MapKind, { world: [number, number]; view: number }> = {
  reef: { world: [64, 24], view: 15 },
  pier: { world: [64, 24], view: 15 },
  swamp: { world: [52, 7], view: 10 }, // very shallow: you see the sky, the whole water column and the mud
  kelp: { world: [70, 26], view: 16 },
  shipwreck: { world: [66, 26], view: 15 },
  cave: { world: [60, 24], view: 15 },
  purple: { world: [72, 26], view: 16 },
  ruins: { world: [120, 40], view: 25 }, // vast: you look tiny
  wasteland: { world: [64, 24], view: 15 },
  trench: { world: [66, 28], view: 16 },
};

/** On some maps every fish is tinted, or uses a palette of that name if it has one. */
const MAP_TINT: Partial<Record<MapKind, { accent?: string; belly?: string }>> =
  {
    wasteland: { accent: "#c8ff3a", belly: "#d8ef9a" }, // everything glows
  };
const MAP_PALETTE: Partial<Record<MapKind, string>> = {
  trench: "deep", // dark deep-sea colours
};

/** Dark maps: how dark (0..1) and how much glowing plankton drifts around. */
const MAP_DARKNESS: Partial<Record<MapKind, number>> = {
  cave: 0.8,
  trench: 0.85,
};
const MAP_PLANKTON: Partial<Record<MapKind, number>> = { cave: 28, trench: 34 };

const DEFAULT_BUBBLES = {
  starfish: 5,
  life: 1,
  speed: 2,
  stun: 1,
  fury: 1,
  bait: 1,
  mushroom: 1,
  rampage: 1,
};

// ---- small helpers ---------------------------------------------------------------

/** 'boxfish:blue' -> { look: 'boxfish', palette: 'blue' } */
export function parseRef(ref: FishRef): { look: FishName; palette?: string } {
  const [look, palette] = ref.split(":");
  if (!(look in FISH)) throw new Error(`unknown fish "${look}"`);
  return { look: look as FishName, palette };
}

/** A random-number generator that gives the same numbers every time for the same seed text. */
function seededRandom(seed: string) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const round1 = (v: number) => Math.round(v * 10) / 10;
const round2 = (v: number) => Math.round(v * 100) / 100;

/** The first levels play in a smaller patch of sea; it grows to full size by level 13. */
function worldSize(index: number, map: MapKind): [number, number] {
  const [W, H] = MAP_SIZE[map].world;
  if (map === "ruins") return [W, H];
  const t = Math.min(1, index / 12);
  return [
    2 * Math.round((W * (0.55 + 0.45 * t)) / 2),
    Math.round(H * (0.8 + 0.2 * t)),
  ];
}

/** Pick the palette and colour tint a fish gets on this map. */
function colouring(map: MapKind, look: FishName, palette?: string) {
  const mapPalette = MAP_PALETTE[map];
  const chosen =
    palette ??
    (mapPalette && mapPalette in FISH[look].palettes ? mapPalette : "default");
  return { palette: chosen, colors: { ...(MAP_TINT[map] ?? {}) } };
}

// ---- the builder -------------------------------------------------------------------

export function buildLevel(
  index: number,
  row: CampaignRow,
): Record<string, unknown> {
  const rnd = seededRandom(row.name);
  const uniform = (a: number, b: number) => a + (b - a) * rnd();
  const ev = row.events;
  const tiers = row.chain.length; // = number of growth stages
  const [W, H] = worldSize(index, row.map);
  const difficulty = index / 29;
  const ratio = RATIO + (RATIO_LATE - RATIO) * (index / Math.max(1, CAMPAIGN.length - 1));
  const sizes = Array.from({ length: tiers + 1 }, (_, k) => SIZE0 * ratio ** k);
  const hero = parseRef(HEROES[row.map]);

  const level: Record<string, unknown> = {
    name: row.name,
    intro: row.intro,
    map: row.map,
    world: [W, H],
    view: MAP_SIZE[row.map].view + (tiers >= 5 && row.map !== "ruins" ? 1 : 0),
    lives: 3,
    player: { look: hero.look, palette: hero.palette ?? "default", bite: 1.3 },
    stages: sizes
      .slice(0, tiers)
      .map((s, k) => ({
        size: round2(s * 1.25),
        need: 15 + 4 * k + Math.round(difficulty * 10),
      })),
  };
  if (ev.time) level.timeLimit = ev.time;
  if (ev.plastic) level.plastic = ev.plastic;
  if (MAP_DARKNESS[row.map]) level.darkness = MAP_DARKNESS[row.map];
  if (MAP_PLANKTON[row.map]) level.plankton = MAP_PLANKTON[row.map];
  if (ev.golden) level.golden = true;

  // ---- fish ----
  const species: Record<string, unknown>[] = [];
  const addSpecies = (
    ref: FishRef,
    tier: number,
    size: number,
    rate: number,
    max: number,
    extra: Record<string, unknown> = {},
  ) => {
    const { look, palette } = parseRef(ref);
    const def = fishDef(look);
    const swim = def.swim;
    const edible = tier <= tiers;
    const id = palette ? `${look}-${palette}` : look;
    const name =
      palette && palette !== "default" ? `${def.name} (${palette})` : def.name;
    species.push({
      id,
      name,
      look,
      ...colouring(row.map, look, palette),
      tier,
      size: round2(size),
      speed: swim.speed,
      behavior: swim.behavior,
      ...(swim.group && swim.behavior === "school"
        ? { group: swim.group }
        : {}),
      growth: edible ? GROWTH[tier - 1] : 0,
      points: edible ? POINTS[tier - 1] : 0,
      rate: Math.round(rate * 1000) / 1000,
      max,
      ...(swim.depth ? { depth: swim.depth } : {}),
      ...extra,
    });
  };
  row.chain.forEach((entry, k) => {
    const refs = Array.isArray(entry) ? entry : [entry];
    refs.forEach((ref, j) => {
      const pair = refs.length === 2;
      const sizeMult = pair ? [0.9, 1.06][j] : 1; // two fish in one tier: one a bit smaller
      const share = pair ? 0.6 : 1;
      const puffer =
        ev.pufferBoost && parseRef(ref).look === "pufferfish" ? 1.6 : 1;
      const ruins = row.map === "ruins";
      const rate = TIER_RATE[k] * share * puffer * (ruins ? 1.4 : 1);
      const max = Math.max(
        1,
        Math.round(TIER_MAX[k] * share * (ruins ? 1.5 : 1)),
      );
      const fishScale = fishDef(parseRef(ref).look).sizeScale ?? 1;
      addSpecies(
        ref,
        k + 1,
        sizes[k] * sizeMult * fishScale * (k === 0 ? TIER1_SCALE : 1),
        rate,
        max,
      );
    });
  });
  // the fish to avoid: comes through more often later in the campaign
  addSpecies(
    row.apex,
    tiers + 1,
    sizes[tiers] * 1.2,
    0.03 + 0.03 * difficulty,
    1,
    { stages: [2, tiers] },
  );
  level.species = species;

  // ---- power-up bubbles ----
  level.bubbles = {
    rate: ev.bubbleRate ?? 0.05,
    kinds: { ...DEFAULT_BUBBLES, ...(ev.bubbles ?? {}) },
  };

  // ---- hazards and seabed layout ----
  if (ev.mines)
    level.mines = {
      min: ev.mines[0],
      max: ev.mines[1],
      ...(row.map === "wasteland" ? { kind: "barrel" } : {}),
    };
  if (ev.pelicans) level.pelicans = { every: ev.pelicans, max: 1 };
  const spread = (count: number, i: number, jitter: number) =>
    round1(-W / 2 + ((i + 0.5) * W) / count + uniform(-jitter, jitter));
  if (ev.volcanoes) {
    const k = ev.volcanoes;
    level.volcanoes = Array.from({ length: k }, (_, i) => ({
      x: spread(k, i, 2),
      height: round1(uniform(8, 12.5)),
    }));
  }
  const oysters = ev.oysters
    ? Array.from({ length: ev.oysters }, (_, i) => ({
        x: spread(ev.oysters!, i, 3),
      }))
    : [];
  if (oysters.length) level.oysters = oysters;
  if (ev.jellies) {
    const k = ev.jellies;
    level.hazards = Array.from({ length: k }, (_, i) => ({
      type: "jelly",
      pos: [spread(k, i, 4), round1(uniform(-H / 4, H / 4))],
      range: round1(uniform(2.5, 4.5)),
    }));
  }
  // two rocks on the seabed, kept off the oysters and each other (none on volcano maps)
  const rocks: { pos: [number, number]; radius: number }[] = [];
  const taken = oysters.map((o) => ({ x: o.x, r: 1.2 }));
  for (let i = 0; i < (ev.volcanoes ? 0 : 2); i++) {
    const r = round1(uniform(1.3, 2.1) * (H < 10 ? 0.6 : 1)); // smaller rocks in shallow water
    let x = 0;
    for (let tries = 0; tries < 50; tries++) {
      x = round1(uniform(-W / 2 + 6, W / 2 - 6));
      if (taken.every((t) => Math.abs(x - t.x) > r + t.r + 1.5)) break;
    }
    taken.push({ x, r });
    rocks.push({ pos: [x, round1(-H / 2 + r * 0.55)], radius: r });
  }
  level.obstacles = rocks;
  if (ev.theme) level.theme = ev.theme;
  return level;
}

/** Problems with the campaign table that the level validator can't see (it doesn't know about heroes). */
export function campaignProblems(): string[] {
  const out: string[] = [];
  CAMPAIGN.forEach((row) => {
    const hero = parseRef(HEROES[row.map]).look;
    const refs = [...row.chain.flat(), row.apex];
    if (refs.some((r) => parseRef(r).look === hero))
      out.push(
        `${row.name}: the ${row.map} hero (${hero}) can't also be a fish in that level`,
      );
    if (row.chain.filter(Array.isArray).length > 1)
      out.push(`${row.name}: only one tier may have two fish`);
  });
  return out;
}

/** All campaign levels, built and ready for the level validator. */
export function buildCampaign() {
  return CAMPAIGN.map((row, i) => buildLevel(i, row));
}
