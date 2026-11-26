// =============================================================================
// Fish types: the vocabulary used to describe a fish.
//
// A fish in the catalog (catalog.ts) is built from three independent parts:
//
//   1. a BODY TEMPLATE  - the 3D shape: body outline, tail, fins, eyes, extras
//   2. a PATTERN        - how colour is laid out on the body (stripes, spots...)
//   3. PALETTES         - named sets of four colours the pattern is painted with
//
// Because the three are separate you can, for example, give the boxfish a blue
// palette without touching its shape, or reuse the 'spots' pattern on a shark.
// =============================================================================

/** Body outline seen from the side (see SHAPES in shapes.ts for the numbers). */
export type BodyShape =
  | 'slim' // herring, minnow: a pencil
  | 'long' // barracuda: long and thin with a pointed snout
  | 'oval' // bass, clownfish: the classic fish
  | 'deep' // snapper, tang: tall-ish body
  | 'tall' // angelfish: very tall and flat
  | 'round' // pufferfish: a ball
  | 'torpedo' // tuna, most sharks
  | 'stout' // great white: a heavy torpedo
  | 'flathead' // whale shark: wide, flat, blunt head
  | 'bulky' // anglerfish: big head, small tail
  | 'disc' // butterflyfish, John Dory: a flat plate
  | 'box' // boxfish: square cross-section
  | 'mantle' // cuttlefish
  | 'catfish' // flat head, whiskers
  | 'sunfish'; // mola: a huge round disc

/** How colour is laid out on the body (see patterns.ts). */
export type PatternKind =
  | 'plain' // base colour on top, belly colour underneath
  | 'stripeH' // dark back, light stripe along the side, pale belly
  | 'stripesV' // vertical bars (clownfish; set `stripes` for more bars)
  | 'bands' // wide alternating bands (angelfish)
  | 'spots' // random spots in the accent colour
  | 'saddle' // dark blotches across the back (bass)
  | 'leopard' // saddles plus spots (leopard shark)
  | 'gradient' // tail end in the accent colour (blue tang)
  | 'scales' // mosaic of light and accent scales (parrotfish)
  | 'tiger' // thin diagonal stripes (lionfish)
  | 'orca' // black and white with an eye patch
  | 'eyespot' // eye bar and a fake eye near the tail (butterflyfish)
  | 'zebra' // wavy stripes on the back (cuttlefish)
  | 'mottle' // blotchy camouflage (cod, catfish)
  | 'dory' // one dark spot with a pale ring (John Dory)
  | 'rainbow' // green back, blue stripe, pink belly (wrasse)
  | 'photophore' // rows of glowing dots (deep-sea fish)
  | 'toxic' // radioactive blotches (mutant)
  | 'whale'; // grid of pale spots (whale shark)

export type TailKind = 'fork' | 'round' | 'crescent' | 'fan' | 'shark' | 'none' | 'clavus';

export type DorsalKind =
  | 'none'
  | 'low'
  | 'double'
  | 'spiky'
  | 'tall'
  | 'shark'
  | 'sail'
  | 'long'
  | 'skirt'
  | 'triple'
  | 'filament'
  | 'mola';

/** Optional add-ons (see extras.ts and fins.ts). */
export type Extra =
  | 'bill' // marlin spear
  | 'spines' // lionfish rays
  | 'puffSpikes' // pufferfish spikes
  | 'lure' // anglerfish lure
  | 'jaw' // a bigger mouth
  | 'finlets' // tuna finlets
  | 'teeth' // rows of teeth
  | 'arms' // cuttlefish arms
  | 'barbel' // cod chin whisker
  | 'whiskers' // catfish whiskers
  | 'snout' // pointy snout
  | 'fangs' // viperfish fangs
  | 'hammer' // hammerhead's wide head
  | 'gills'; // shark gill slits

/** The 3D shape of a fish, without any colours. */
export interface BodyTemplate {
  shape: BodyShape;
  tail: TailKind;
  dorsal: DorsalKind;
  anal?: boolean; // add a fin underneath that mirrors the dorsal fin
  eye?: number; // eye size, 1 = normal
  extras?: Extra[];
}

/** Four colours that a pattern paints with (any CSS hex colour, '#rrggbb'). */
export interface Palette {
  base: string; // main body colour (the back)
  belly: string; // underside
  accent: string; // stripes, spots, bars...
  fin: string; // fins and tail
}

/**
 * Where a fish may appear in a level's food chain:
 * - 'starter': the smallest fish. Only allowed at tier 1 (and only these can be tier 1).
 * - 'middle':  ordinary fish. Only allowed at tier 2 and up, never as the fish to avoid.
 * - 'shark':   the fish to avoid (apex). Late levels may also make a shark the last fish you eat.
 * - 'whale':   the fish to avoid only. Never edible.
 * - 'special': not part of food chains (the golden herring).
 */
export type FishRole = 'starter' | 'middle' | 'shark' | 'whale' | 'special';

export type Behavior =
  | 'school' // swims in groups, scatters from you when you can eat it
  | 'cruise' // swims across, ignores you
  | 'flee' // runs from you when you can eat it
  | 'hunt' // chases you (and smaller fish) when it can eat you
  | 'patrol'; // swims straight across without turning

/** Default swimming style when the fish is used in a level. */
export interface SwimStyle {
  behavior: Behavior;
  speed: number; // world units per second
  group?: [number, number]; // school size range (for 'school')
  depth?: [number, number]; // preferred depth band: 0 = seabed, 1 = surface
}

/** One entry of the fish catalog. */
export interface FishDef {
  name: string; // shown on screens
  role: FishRole;
  body: BodyTemplate;
  pattern: PatternKind;
  stripes?: number; // how many bars, for 'stripesV' and 'bands'
  glow?: string; // makes the fish glow faintly in this colour
  trait?: 'puff' | 'ink'; // special ability: pufferfish puff up, cuttlefish squirt ink
  /**
   * Multiplies the size levels give this fish (default 1). Sizes are matched by
   * side-view area, so a long slim fish looks bigger than a round one of the
   * same size; values below 1 shrink it to look right next to its tier-mates.
   */
  sizeScale?: number;
  swim: SwimStyle;
  /** 'default' is required. Other palettes only list the colours they change. */
  palettes: { default: Palette } & Record<string, Partial<Palette>>;
}

/**
 * Everything the 3D model builder needs to draw one fish: a body template, a
 * pattern and the final four colours, flattened into one object.
 */
export interface Look extends BodyTemplate, Palette {
  pattern: PatternKind;
  stripes?: number;
  glow?: string;
}
