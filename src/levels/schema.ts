// =============================================================================
// THE LEVEL FORMAT: what a level file must contain, with defaults, written
// with the zod library. parseLevel() checks a level (campaign or custom JSON)
// and fills in defaults; any mistake comes back as a readable message.
// The food-chain rules (which fish may be at which tier) are in checkFoodChain().
// =============================================================================

import { z } from 'zod';
import { FISH, FISH_NAMES, fishDef, paletteNames, type FishName } from '../fish/catalog';
import { MAP_KINDS, MAPS } from '../world/mapStyles';

const Vec2 = z.tuple([z.number(), z.number()]);
const Range = z.tuple([z.number(), z.number()]);
const Hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'expected a #rrggbb colour');

const Colors = z
  .object({ base: Hex, belly: Hex, accent: Hex, fin: Hex })
  .partial()
  .default({});

// see Behavior in fish/types.ts for what each one does
export const BehaviorSchema = z.enum(['school', 'cruise', 'flee', 'hunt', 'patrol']);

export const SpeciesSchema = z.object({
  id: z.string().min(1),
  name: z.string().optional(),
  look: z.enum(FISH_NAMES), // which fish (see fish/catalog.ts)
  palette: z.string().default('default'), // one of that fish's palettes
  colors: Colors, // optional single-colour overrides on top of the palette
  // Food-chain rank. The player starts at tier 1 and gains a tier per growth
  // stage; you can eat anything with tier <= your tier. Tiers above the number
  // of stages are never edible (apex predators): those ignore `behavior`, swim
  // straight across lined up with you, and get a warning sign before they arrive.
  tier: z.number().int().min(1).max(9),
  // How big it LOOKS: radius of a circle with the same side-view area as the
  // fish, in world units. Comparable across all looks (see fish/model.ts).
  size: z.number().positive(),
  speed: z.number().positive().default(2.5),
  behavior: BehaviorSchema.default('cruise'),
  group: Range.default([1, 1]), // school size range per spawn
  growth: z.number().nonnegative().default(1), // growth-bar points when eaten
  points: z.number().nonnegative().default(10), // score when eaten (x frenzy)
  rate: z.number().positive().default(0.4), // spawns (groups) per second
  max: z.number().int().positive().default(8), // max alive at once
  from: z.enum(['left', 'right', 'both']).default('both'),
  depth: Range.default([0.1, 0.9]), // 0 = seabed, 1 = surface
  stages: Range.optional(), // only spawns while player stage is in [a, b] (1-based)
});

export const StageSchema = z.object({
  size: z.number().positive(), // player size at this stage (same units as species size)
  need: z.number().positive(), // growth points to finish this stage
});

export const HazardSchema = z.object({
  type: z.literal('jelly'),
  pos: Vec2,
  range: z.number().nonnegative().default(2.5), // vertical drift
});

// Mines drop in from the sky (or sink from the top on maps without one), sink
// to a random depth, and blow up on contact with any fish, you included.
// The game keeps between `min` and `max` in the water, replacing detonated ones.
export const MinesSchema = z.object({
  min: z.number().int().min(0).default(3),
  max: z.number().int().min(0).default(5),
  radius: z.number().positive().default(0.7),
  delay: Range.default([2.5, 7]), // seconds between drops while below the target count
  blast: z.number().positive().default(2.4), // explosion radius
  kind: z.enum(['mine', 'barrel']).default('mine'), // barrel = radioactive waste, tossed in from the side
});

export const BubbleKinds = ['starfish', 'life', 'speed', 'stun', 'fury', 'bait', 'mushroom', 'rampage'] as const;

const LevelBase = z.object({
    name: z.string().min(1),
    intro: z.string().optional(),
    world: Vec2.default([64, 26]), // [width, height] of the playable water
    view: z.number().positive().default(16), // visible height at the play plane
    lives: z.number().int().positive().default(3),
    timeLimit: z.number().nonnegative().default(0), // seconds, 0 = none
    player: z
      .object({
        look: z.enum(FISH_NAMES).default('angelfish'),
        palette: z.string().default('default'),
        colors: Colors,
        speed: z.number().positive().default(8),
        bite: z.number().positive().default(1.3), // mouth hitbox multiplier: bigger = easier to eat
      })
      .default({ look: 'angelfish', palette: 'default', colors: {}, speed: 8, bite: 1.3 }),
    stages: z.array(StageSchema).min(1).max(5),
    species: z.array(SpeciesSchema).min(1).max(8),
    bubbles: z
      .object({
        rate: z.number().nonnegative().default(0.05),
        kinds: z
          .preprocess(
            // older levels called the first-fury bubble "vacuum"
            (v) => (v && typeof v === 'object' && 'vacuum' in v ? Object.fromEntries(Object.entries(v).map(([k, w]) => [k === 'vacuum' ? 'rampage' : k, w])) : v),
            z.partialRecord(z.enum(BubbleKinds), z.number().nonnegative()),
          )
          .default({ starfish: 5, life: 1, speed: 2, stun: 1, fury: 1 }),
      })
      .default({ rate: 0.05, kinds: { starfish: 5, life: 1, speed: 2, stun: 1, fury: 1 } }),
    golden: z.boolean().default(false), // rare golden herring: instant growth
    // 0 = normal light, 1 = darkest. In the dark only your fish's lure lights the
    // way, and glowing things (plankton, lava, crystals) stand out.
    darkness: z.number().min(0).max(1).default(0),
    // glowing plankton drifting around: snacks you can eat at any size
    plankton: z.number().int().min(0).max(80).default(0),
    // bits of plastic litter drifting around: any fish that bites one chokes for a moment and spits it out
    plastic: z.number().int().min(0).max(30).default(0),
    // sea volcanoes on the seabed: they bubble, then blast a lava plume that grills anything in it
    volcanoes: z.array(z.object({ x: z.number(), height: z.number().positive().default(9) })).default([]),
    oysters: z.array(z.object({ x: z.number() })).default([]),
    hazards: z.array(HazardSchema).default([]),
    obstacles: z.array(z.object({ pos: Vec2, radius: z.number().positive() })).default([]),
    map: z.enum(MAP_KINDS).default('reef'),
    mines: MinesSchema.optional(),
    // pelicans fly over open-sky maps and dive to scoop fish near the surface
    pelicans: z
      .object({ every: Range.default([10, 22]), max: z.number().int().min(1).default(1) })
      .optional(),
    // optional colour overrides on top of the map's palette (see world/mapStyles.ts)
    theme: z
      .object({ surface: Hex, water: Hex, deep: Hex, sand: Hex, rock: Hex, skyTop: Hex, skyHorizon: Hex, rays: Hex })
      .partial()
      .default({}),
});

export const LevelSchema = LevelBase.superRefine((lvl, ctx) => {
    const seen = new Set<string>();
    lvl.species.forEach((s, i) => {
      if (seen.has(s.id)) ctx.addIssue({ code: 'custom', message: `duplicate species id "${s.id}"`, path: ['species', i, 'id'] });
      seen.add(s.id);
    });
    lvl.stages.forEach((st, i) => {
      if (i > 0 && st.size <= lvl.stages[i - 1].size)
        ctx.addIssue({ code: 'custom', message: 'stage sizes must increase', path: ['stages', i, 'size'] });
    });
    for (let t = 1; t <= lvl.stages.length; t++) {
      if (!lvl.species.some((s) => s.tier === t))
        ctx.addIssue({ code: 'custom', message: `no species with tier ${t}: stage ${t} would have nothing to eat`, path: ['species'] });
    }
    const [w, h] = lvl.world;
    // food-chain rule: each tier has one kind of fish, except that one tier per
    // level may have two
    const perTier = new Map<number, number>();
    for (const sp of lvl.species) perTier.set(sp.tier, (perTier.get(sp.tier) ?? 0) + 1);
    const doubles = [...perTier.entries()].filter(([, n]) => n >= 2);
    for (const [t, n] of perTier)
      if (n > 2) ctx.addIssue({ code: 'custom', message: `tier ${t} has ${n} species (max 2)`, path: ['species'] });
    if (doubles.length > 1)
      ctx.addIssue({ code: 'custom', message: `only one tier may have two species (tiers ${doubles.map(([t]) => t).join(', ')} do)`, path: ['species'] });
    checkFoodChain(lvl, ctx);
    if (lvl.pelicans && !MAPS[lvl.map].openSky)
      ctx.addIssue({ code: 'custom', message: `pelicans need an open-sky map (${lvl.map} has none)`, path: ['pelicans'] });
    if (lvl.mines && lvl.mines.max < lvl.mines.min)
      ctx.addIssue({ code: 'custom', message: 'mines.max must be >= mines.min', path: ['mines', 'max'] });
    lvl.oysters.forEach((o, i) => {
      if (Math.abs(o.x) > w / 2 - 1) ctx.addIssue({ code: 'custom', message: 'oyster outside world', path: ['oysters', i, 'x'] });
    });
    lvl.hazards.forEach((hz, i) => {
      if (Math.abs(hz.pos[0]) > w / 2 || Math.abs(hz.pos[1]) > h / 2)
        ctx.addIssue({ code: 'custom', message: 'hazard outside world', path: ['hazards', i, 'pos'] });
    });
  });

/**
 * The food-chain rules (see FishRole in fish/types.ts):
 * - tier 1 is only starter fish, and starter fish are only tier 1
 * - middle fish are edible tiers 2 and up, never the fish to avoid
 * - the fish to avoid (tier above the last stage) is a shark or a whale
 * - a shark may also be the LAST edible tier; whales are never edible
 * - the same fish twice is only allowed in the same tier, with different palettes
 */
function checkFoodChain(lvl: z.output<typeof LevelBase>, ctx: z.RefinementCtx) {
  const stages = lvl.stages.length;
  const add = (i: number, message: string) => ctx.addIssue({ code: 'custom', message, path: ['species', i] });
  const checkPalette = (look: FishName, palette: string, path: (string | number)[]) => {
    if (!(palette in FISH[look].palettes))
      ctx.addIssue({ code: 'custom', message: `${look} has no palette "${palette}" (it has: ${paletteNames(look).join(', ')})`, path });
  };
  checkPalette(lvl.player.look, lvl.player.palette, ['player', 'palette']);
  lvl.species.forEach((sp, i) => {
    const role = FISH[sp.look].role;
    const edible = sp.tier <= stages;
    const label = `${sp.look} (tier ${sp.tier})`;
    checkPalette(sp.look, sp.palette, ['species', i, 'palette']);
    if (role === 'special') add(i, `${sp.look} can't be in a food chain`);
    if (sp.tier === 1 && role !== 'starter') add(i, `${label}: tier 1 must be a starter fish (minnow, herring, anchovy, boxfish, pufferfish, cuttlefish)`);
    if (sp.tier > 1 && role === 'starter') add(i, `${label}: starter fish can only be tier 1`);
    if (!edible && role !== 'shark' && role !== 'whale') add(i, `${label}: the fish to avoid must be a shark or a whale`);
    if (edible && role === 'whale') add(i, `${label}: whales can't be eaten`);
    if (edible && role === 'shark' && sp.tier !== stages) add(i, `${label}: a shark can only be eaten at the last stage (tier ${stages})`);
  });
  lvl.species.forEach((a, i) => {
    lvl.species.forEach((b, j) => {
      if (j <= i || a.look !== b.look) return;
      if (a.tier !== b.tier) add(j, `${a.look} appears in tiers ${a.tier} and ${b.tier}: the same fish may only repeat within one tier`);
      else if (a.palette === b.palette && JSON.stringify(a.colors) === JSON.stringify(b.colors))
        add(j, `two ${a.look} in tier ${a.tier} look identical: give them different palettes`);
    });
  });
}

export type Level = z.output<typeof LevelSchema>;
export type Species = z.output<typeof SpeciesSchema>;
export type Behavior = z.output<typeof BehaviorSchema>;
export type BubbleKind = (typeof BubbleKinds)[number];

export function parseLevel(raw: unknown): Level {
  return LevelSchema.parse(raw);
}

export function formatError(e: unknown): string {
  if (e instanceof z.ZodError) {
    return e.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`).join('\n');
  }
  return e instanceof Error ? e.message : String(e);
}

/**
 * Soft checks that sizes agree with the food chain: at stage k you should look
 * bigger than everything you can eat and smaller than everything that eats you.
 * Returns human-readable warnings (the level still loads).
 */
export function sizeWarnings(lvl: Level): string[] {
  const out: string[] = [];
  // compare shape-corrected sizes: a fish with sizeScale 0.7 is drawn smaller on purpose
  const looks = (sp: Species) => sp.size / (fishDef(sp.look).sizeScale ?? 1);
  lvl.stages.forEach((st, i) => {
    const tier = i + 1;
    for (const s of lvl.species) {
      const name = s.name ?? s.id;
      if (s.tier === tier && looks(s) >= st.size)
        out.push(`Stage ${tier} (size ${st.size}) can eat ${name} (size ${s.size}) but looks smaller than it`);
      if (s.tier === tier + 1 && looks(s) <= st.size)
        out.push(`${name} (size ${s.size}) eats you at stage ${tier} (size ${st.size}) but looks smaller`);
    }
  });
  return out;
}
