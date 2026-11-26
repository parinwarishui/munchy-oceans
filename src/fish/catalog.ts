// =============================================================================
// THE FISH CATALOG: every fish in the game, in one place.
//
// Each entry says:
//   name     - what players see
//   role     - where it may appear in a food chain (see FishRole in types.ts)
//   body     - the 3D shape (a body template)
//   pattern  - how colour is laid out (see patterns.ts)
//   palettes - named colour sets. 'default' is required; other palettes only
//              list the colours they change. Levels pick one with "palette".
//   swim     - default behaviour and speed when the fish shows up in a level
//   trait    - optional special ability
//
// To ADD A FISH: copy an entry that looks similar, rename it, tweak it. It is
// immediately usable in levels (for example "look": "myfish").
// To ADD A COLOUR VARIANT: add a palette, e.g. palettes: { ..., blue: { base: '#2f6fd6' } },
// then use "look": "boxfish", "palette": "blue" in a level.
// =============================================================================

import type { FishDef, FishRole, Look, Palette } from './types';

export const FISH = {
  // ---------------------------------------------------------------------------
  // STARTERS: the only fish allowed at tier 1 (the first thing you eat).
  // ---------------------------------------------------------------------------
  minnow: {
    name: 'Minnow',
    role: 'starter',
    sizeScale: 0.65, // long and slim: looks big for its area
    body: { shape: 'slim', tail: 'fork', dorsal: 'low', eye: 1.3 },
    pattern: 'stripeH',
    swim: { behavior: 'school', speed: 2.6, group: [3, 6] },
    palettes: {
      default: { base: '#7d9c5e', belly: '#f3e9c9', accent: '#3d4a30', fin: '#b2c08f' },
    },
  },
  herring: {
    name: 'Herring',
    role: 'starter',
    sizeScale: 0.7,
    body: { shape: 'slim', tail: 'fork', dorsal: 'low', eye: 1.25 },
    pattern: 'stripeH',
    swim: { behavior: 'school', speed: 2.8, group: [4, 8] },
    palettes: {
      default: { base: '#3a6ea8', belly: '#eef4f8', accent: '#b8cad8', fin: '#9db8cc' },
    },
  },
  anchovy: {
    name: 'Anchovy',
    role: 'starter',
    sizeScale: 0.65,
    body: { shape: 'slim', tail: 'fork', dorsal: 'low', eye: 1.4 },
    pattern: 'stripeH',
    swim: { behavior: 'school', speed: 2.9, group: [5, 9] },
    palettes: {
      default: { base: '#4b6f8c', belly: '#f2f6f8', accent: '#d6e2ea', fin: '#a9bccb' },
      deep: { base: '#28344f', belly: '#46557a', accent: '#9fe8ff', fin: '#33456a' },
    },
  },
  boxfish: {
    name: 'Boxfish',
    role: 'starter',
    sizeScale: 0.8,
    body: { shape: 'box', tail: 'round', dorsal: 'none', eye: 1.4 },
    pattern: 'spots',
    swim: { behavior: 'cruise', speed: 1.6 },
    palettes: {
      default: { base: '#ffd31a', belly: '#ffe680', accent: '#1a1a1a', fin: '#ffcf1f' },
      blue: { base: '#2f6fd6', belly: '#8fc0ff', accent: '#ffffff', fin: '#2a5cb0' },
      violet: { base: '#8a5ad6', belly: '#c5a8f2', accent: '#ffe14a', fin: '#6f45b5' },
      deep: { base: '#8a7ab0' },
    },
  },
  pufferfish: {
    name: 'Pufferfish',
    role: 'starter',
    body: { shape: 'round', tail: 'round', dorsal: 'none', eye: 1.6, extras: ['puffSpikes'] },
    pattern: 'spots',
    trait: 'puff',
    swim: { behavior: 'flee', speed: 1.7 },
    palettes: {
      default: { base: '#e2b93b', belly: '#fff2c4', accent: '#6b4a1a', fin: '#e8c45a' },
      deep: { base: '#5a5a7a', accent: '#9ff4ff' },
    },
  },
  cuttlefish: {
    name: 'Cuttlefish',
    role: 'starter',
    sizeScale: 0.8,
    body: { shape: 'mantle', tail: 'none', dorsal: 'skirt', eye: 1.3, extras: ['arms'] },
    pattern: 'zebra',
    trait: 'ink',
    swim: { behavior: 'flee', speed: 1.9 },
    palettes: {
      default: { base: '#b8875a', belly: '#f1dcc4', accent: '#5a3d2a', fin: '#e9cfb2' },
      pale: { base: '#d8b892', accent: '#8a5a3a' },
      deep: { base: '#7a5a8a' },
    },
  },

  // ---------------------------------------------------------------------------
  // MIDDLE FISH: tier 2 and up. Several are also the player's fish on some maps.
  // ---------------------------------------------------------------------------
  clownfish: {
    name: 'Clownfish',
    role: 'middle',
    body: { shape: 'oval', tail: 'round', dorsal: 'double', anal: true, eye: 1.2 },
    pattern: 'stripesV',
    swim: { behavior: 'flee', speed: 2.4 },
    palettes: {
      default: { base: '#ff7a1a', belly: '#ff9442', accent: '#ffffff', fin: '#ff8a2a' },
    },
  },
  butterfly: {
    name: 'Butterflyfish',
    role: 'middle',
    body: { shape: 'disc', tail: 'fan', dorsal: 'long', anal: true, extras: ['snout'] },
    pattern: 'eyespot',
    swim: { behavior: 'flee', speed: 2.3 },
    palettes: {
      default: { base: '#ffd23f', belly: '#fff3b0', accent: '#1d1d24', fin: '#ffc61a' },
    },
  },
  wrasse: {
    name: 'Wrasse',
    role: 'middle',
    sizeScale: 0.85,
    body: { shape: 'slim', tail: 'round', dorsal: 'long', anal: true, eye: 1.1 },
    pattern: 'rainbow',
    swim: { behavior: 'cruise', speed: 2.7 },
    palettes: {
      default: { base: '#2fbf71', belly: '#ff8ad1', accent: '#3b6cff', fin: '#ff7fc8' },
    },
  },
  surgeon: {
    name: 'Yellow tang',
    role: 'middle',
    body: { shape: 'deep', tail: 'fan', dorsal: 'long', anal: true, extras: ['snout'] },
    pattern: 'plain',
    swim: { behavior: 'cruise', speed: 2.4 },
    palettes: {
      default: { base: '#ffd400', belly: '#ffe95c', accent: '#ffffff', fin: '#ffcc00' },
    },
  },
  tang: {
    name: 'Blue tang',
    role: 'middle',
    body: { shape: 'deep', tail: 'fan', dorsal: 'long', anal: true },
    pattern: 'gradient',
    swim: { behavior: 'cruise', speed: 2.4 },
    palettes: {
      default: { base: '#1f5fd6', belly: '#3d7cec', accent: '#ffd21f', fin: '#17368a' },
      violet: { base: '#8f5bff', belly: '#b991ff', accent: '#ffd21f', fin: '#4a2a9a' },
    },
  },
  angelfish: {
    name: 'Angelfish',
    role: 'middle',
    body: { shape: 'tall', tail: 'round', dorsal: 'tall', anal: true, eye: 1.1 },
    pattern: 'bands',
    stripes: 5,
    swim: { behavior: 'cruise', speed: 2.3 },
    palettes: {
      default: { base: '#f4d23c', belly: '#f8e27e', accent: '#2a2a35', fin: '#f4d23c' },
    },
  },
  pompano: {
    name: 'Pompano',
    role: 'middle',
    body: { shape: 'deep', tail: 'fork', dorsal: 'long', anal: true },
    pattern: 'stripeH',
    swim: { behavior: 'cruise', speed: 3.0 },
    palettes: {
      default: { base: '#8aa6bd', belly: '#ffe27a', accent: '#e3ebf1', fin: '#f0c43c' },
    },
  },
  parrotfish: {
    name: 'Parrotfish',
    role: 'middle',
    body: { shape: 'deep', tail: 'crescent', dorsal: 'long', anal: true },
    pattern: 'scales',
    swim: { behavior: 'cruise', speed: 2.4 },
    palettes: {
      default: { base: '#22b39d', belly: '#86e3cc', accent: '#ff6fae', fin: '#ff6fae' },
    },
  },
  snapper: {
    name: 'Snapper',
    role: 'middle',
    body: { shape: 'deep', tail: 'fork', dorsal: 'spiky', anal: true },
    pattern: 'plain',
    swim: { behavior: 'flee', speed: 2.5 },
    palettes: {
      default: { base: '#e0453a', belly: '#ffb4a4', accent: '#ffd0c8', fin: '#cf3a30' },
    },
  },
  bass: {
    name: 'Bass',
    role: 'middle',
    body: { shape: 'oval', tail: 'fan', dorsal: 'spiky', anal: true, extras: ['jaw'] },
    pattern: 'saddle',
    swim: { behavior: 'hunt', speed: 2.6 },
    palettes: {
      default: { base: '#6c8f3c', belly: '#ebe3b4', accent: '#2f4a1e', fin: '#80a058' },
    },
  },
  catfish: {
    name: 'Catfish',
    role: 'middle',
    sizeScale: 0.8,
    body: { shape: 'catfish', tail: 'fork', dorsal: 'low', anal: true, eye: 0.7, extras: ['whiskers'] },
    pattern: 'mottle',
    swim: { behavior: 'cruise', speed: 1.8, depth: [0.02, 0.35] },
    palettes: {
      default: { base: '#6b5a46', belly: '#d2c4aa', accent: '#3d3226', fin: '#5a4a3a' },
      deep: { base: '#4a4050' },
    },
  },
  dory: {
    name: 'John Dory',
    role: 'middle',
    body: { shape: 'disc', tail: 'fan', dorsal: 'filament', anal: true, extras: ['jaw'] },
    pattern: 'dory',
    swim: { behavior: 'cruise', speed: 2.0 },
    palettes: {
      default: { base: '#a9a27c', belly: '#dcd6b4', accent: '#151515', fin: '#8c8460' },
      deep: { base: '#5a5a6a' },
    },
  },
  cod: {
    name: 'Cod',
    role: 'middle',
    body: { shape: 'oval', tail: 'fan', dorsal: 'triple', anal: true, eye: 0.9, extras: ['barbel'] },
    pattern: 'mottle',
    swim: { behavior: 'hunt', speed: 2.5 },
    palettes: {
      default: { base: '#8c8a5c', belly: '#ece6cc', accent: '#5a5636', fin: '#7d7b52' },
      deep: { base: '#4a4a5a' },
    },
  },
  lionfish: {
    name: 'Lionfish',
    role: 'middle',
    body: { shape: 'oval', tail: 'fan', dorsal: 'spiky', anal: true, extras: ['spines'] },
    pattern: 'tiger',
    swim: { behavior: 'hunt', speed: 2.2 },
    palettes: {
      default: { base: '#c8372d', belly: '#f3d9c8', accent: '#fff2e6', fin: '#d4483c' },
    },
  },
  angler: {
    name: 'Anglerfish',
    role: 'middle',
    body: { shape: 'bulky', tail: 'round', dorsal: 'none', anal: true, eye: 0.75, extras: ['lure', 'jaw', 'teeth'] },
    pattern: 'spots',
    swim: { behavior: 'hunt', speed: 2.0, depth: [0.05, 0.6] },
    palettes: {
      default: { base: '#5a4636', belly: '#8a735d', accent: '#2e231a', fin: '#4a3a2c' },
    },
  },
  grouper: {
    name: 'Grouper',
    role: 'middle',
    body: { shape: 'deep', tail: 'round', dorsal: 'spiky', anal: true, eye: 0.8, extras: ['jaw'] },
    pattern: 'spots',
    swim: { behavior: 'hunt', speed: 2.1, depth: [0.05, 0.6] },
    palettes: {
      default: { base: '#8a6a4a', belly: '#cdb48e', accent: '#46301e', fin: '#7a5a3a' },
      deep: { base: '#3a3a4a', accent: '#1a1a24' },
    },
  },
  barracuda: {
    name: 'Barracuda',
    role: 'middle',
    sizeScale: 0.7,
    body: { shape: 'long', tail: 'fork', dorsal: 'double', anal: true, eye: 0.9, extras: ['jaw'] },
    pattern: 'spots',
    swim: { behavior: 'patrol', speed: 2.8 },
    palettes: {
      default: { base: '#7d92a6', belly: '#e8eef3', accent: '#2a3540', fin: '#5f7385' },
    },
  },
  tuna: {
    name: 'Tuna',
    role: 'middle',
    sizeScale: 0.85,
    body: { shape: 'torpedo', tail: 'crescent', dorsal: 'low', anal: true, eye: 0.9, extras: ['finlets'] },
    pattern: 'stripeH',
    swim: { behavior: 'patrol', speed: 3.3 },
    palettes: {
      default: { base: '#1e3866', belly: '#e0e7ef', accent: '#9aa9bb', fin: '#f2c11a' },
    },
  },
  marlin: {
    name: 'Marlin',
    role: 'middle',
    body: { shape: 'torpedo', tail: 'crescent', dorsal: 'sail', anal: true, eye: 0.8, extras: ['bill'] },
    pattern: 'stripesV',
    stripes: 8,
    swim: { behavior: 'patrol', speed: 3.2 },
    palettes: {
      default: { base: '#1f3f7a', belly: '#e2eaf3', accent: '#6fa8ff', fin: '#22488c' },
    },
  },
  sunfish: {
    name: 'Sunfish',
    role: 'middle',
    body: { shape: 'sunfish', tail: 'clavus', dorsal: 'mola', anal: true, eye: 0.7 },
    pattern: 'plain',
    swim: { behavior: 'cruise', speed: 1.4, depth: [0.3, 0.9] },
    palettes: {
      default: { base: '#9aa6ad', belly: '#dde2e4', accent: '#7f8a91', fin: '#8a959c' },
      deep: { base: '#7a8aa0' },
    },
  },
  lantern: {
    name: 'Lanternfish',
    role: 'middle',
    sizeScale: 0.8,
    body: { shape: 'slim', tail: 'fork', dorsal: 'low', anal: true, eye: 1.7 },
    pattern: 'photophore',
    glow: '#071c26', // faintly visible in the dark
    swim: { behavior: 'school', speed: 2.5, group: [3, 5] },
    palettes: {
      default: { base: '#2b3a5c', belly: '#4a5a7e', accent: '#a8f6ff', fin: '#35466c' },
    },
  },
  mutant: {
    name: 'Mutant',
    role: 'middle',
    body: { shape: 'bulky', tail: 'fan', dorsal: 'spiky', anal: true, eye: 1.35, extras: ['teeth'] },
    pattern: 'toxic',
    glow: '#1f4a00',
    swim: { behavior: 'hunt', speed: 2.3 },
    palettes: {
      default: { base: '#7fd23a', belly: '#d2f58c', accent: '#f4ff3a', fin: '#4f9a24' },
    },
  },
  viperfish: {
    name: 'Viperfish',
    role: 'middle',
    body: { shape: 'long', tail: 'fork', dorsal: 'low', anal: true, eye: 1.2, extras: ['fangs', 'lure'] },
    pattern: 'photophore',
    glow: '#08183a',
    swim: { behavior: 'hunt', speed: 2.6 },
    palettes: {
      default: { base: '#1e2a52', belly: '#2c3a66', accent: '#7df4ff', fin: '#2a3768' },
    },
  },

  archerfish: {
    name: 'Archerfish',
    role: 'middle',
    body: { shape: 'deep', tail: 'fan', dorsal: 'long', anal: true, eye: 1.25 },
    pattern: 'saddle',
    swim: { behavior: 'cruise', speed: 2.5, depth: [0.5, 0.98] }, // likes the surface
    palettes: {
      default: { base: '#cfd3b0', belly: '#f4f1da', accent: '#1e1e1e', fin: '#d8c56a' },
    },
  },
  gar: {
    name: 'Gar',
    role: 'middle',
    sizeScale: 0.75, // very long
    body: { shape: 'long', tail: 'round', dorsal: 'low', anal: true, eye: 0.9, extras: ['bill'] },
    pattern: 'spots',
    swim: { behavior: 'hunt', speed: 2.4 },
    palettes: {
      default: { base: '#6c7a4a', belly: '#d9d6b0', accent: '#2e3320', fin: '#7a8456' },
    },
  },

  // ---------------------------------------------------------------------------
  // SHARKS: the fish to avoid. Late levels may also put one as the LAST fish
  // you eat (with a bigger shark or a whale as the one to avoid).
  // ---------------------------------------------------------------------------
  shark: {
    name: 'Reef shark',
    role: 'shark',
    sizeScale: 0.85,
    body: { shape: 'torpedo', tail: 'shark', dorsal: 'shark', eye: 0.6, extras: ['jaw', 'gills'] },
    pattern: 'plain',
    swim: { behavior: 'patrol', speed: 3.2 },
    palettes: {
      default: { base: '#6f7f8e', belly: '#eef2f5', accent: '#55636f', fin: '#677785' },
      deep: { base: '#8a6a7a', belly: '#d9b8c0' },
    },
  },
  greatwhite: {
    name: 'Great white',
    role: 'shark',
    sizeScale: 0.92,
    body: { shape: 'stout', tail: 'shark', dorsal: 'shark', eye: 0.5, extras: ['jaw', 'teeth', 'gills'] },
    pattern: 'plain',
    swim: { behavior: 'patrol', speed: 3.4 },
    palettes: {
      default: { base: '#5d6b78', belly: '#f2f4f6', accent: '#3e4852', fin: '#56636f' },
      deep: { base: '#6d5a66', belly: '#d8c2c6' },
    },
  },
  mako: {
    name: 'Mako shark',
    role: 'shark',
    sizeScale: 0.85,
    body: { shape: 'torpedo', tail: 'shark', dorsal: 'shark', eye: 0.7, extras: ['jaw', 'gills'] },
    pattern: 'plain',
    swim: { behavior: 'patrol', speed: 3.8 },
    palettes: {
      default: { base: '#2d4f8f', belly: '#eef3fa', accent: '#1d3566', fin: '#2a4a86' },
    },
  },
  tigershark: {
    name: 'Tiger shark',
    role: 'shark',
    sizeScale: 0.92,
    body: { shape: 'stout', tail: 'shark', dorsal: 'shark', eye: 0.55, extras: ['jaw', 'gills'] },
    pattern: 'stripesV',
    stripes: 9,
    swim: { behavior: 'patrol', speed: 3.1 },
    palettes: {
      default: { base: '#7d8a83', belly: '#e8ece6', accent: '#55605a', fin: '#6f7b74' },
    },
  },
  hammerhead: {
    name: 'Hammerhead',
    role: 'shark',
    sizeScale: 0.85,
    // eye: 0 hides the normal eyes; the hammer extra puts eyes on its tips
    body: { shape: 'torpedo', tail: 'shark', dorsal: 'shark', eye: 0, extras: ['hammer', 'gills'] },
    pattern: 'plain',
    swim: { behavior: 'patrol', speed: 3.3 },
    palettes: {
      default: { base: '#8a96a3', belly: '#eef1f4', accent: '#6a7580', fin: '#7d8995' },
    },
  },
  leopard: {
    name: 'Leopard shark',
    role: 'shark',
    sizeScale: 0.85,
    body: { shape: 'torpedo', tail: 'shark', dorsal: 'shark', eye: 0.65, extras: ['gills'] },
    pattern: 'leopard',
    swim: { behavior: 'patrol', speed: 3.0 },
    palettes: {
      default: { base: '#a08a68', belly: '#efe6d6', accent: '#3c3226', fin: '#957e5e' },
    },
  },
  whaleshark: {
    name: 'Whale shark',
    role: 'shark',
    sizeScale: 0.85,
    body: { shape: 'flathead', tail: 'shark', dorsal: 'shark', eye: 0.45, extras: ['gills'] },
    pattern: 'whale',
    swim: { behavior: 'patrol', speed: 2.6, depth: [0.4, 0.95] },
    palettes: {
      default: { base: '#3f5a72', belly: '#dfe7ee', accent: '#e8f0f6', fin: '#36506a' },
    },
  },

  lemonshark: {
    name: 'Lemon shark',
    role: 'shark',
    sizeScale: 0.85,
    body: { shape: 'torpedo', tail: 'shark', dorsal: 'shark', eye: 0.6, extras: ['jaw', 'gills'] },
    pattern: 'plain',
    swim: { behavior: 'patrol', speed: 3.1 },
    palettes: {
      default: { base: '#b8a868', belly: '#f1ead0', accent: '#8f8150', fin: '#a99a5c' },
    },
  },
  bullshark: {
    name: 'Bull shark',
    role: 'shark',
    sizeScale: 0.92,
    body: { shape: 'stout', tail: 'shark', dorsal: 'shark', eye: 0.5, extras: ['jaw', 'teeth', 'gills'] },
    pattern: 'plain',
    swim: { behavior: 'patrol', speed: 3.2 },
    palettes: {
      default: { base: '#6d6f66', belly: '#ece9de', accent: '#4c4e47', fin: '#62645b' },
    },
  },

  // ---------------------------------------------------------------------------
  // WHALES: only ever the fish to avoid.
  // ---------------------------------------------------------------------------
  orca: {
    name: 'Orca',
    role: 'whale',
    sizeScale: 0.85,
    body: { shape: 'torpedo', tail: 'crescent', dorsal: 'shark', eye: 0.5 },
    pattern: 'orca',
    swim: { behavior: 'patrol', speed: 3.5, depth: [0.4, 0.95] },
    palettes: {
      default: { base: '#16181c', belly: '#f4f6f8', accent: '#f4f6f8', fin: '#16181c' },
    },
  },

  // ---------------------------------------------------------------------------
  // SPECIAL
  // ---------------------------------------------------------------------------
  golden: {
    name: 'Golden herring',
    role: 'special',
    body: { shape: 'slim', tail: 'fork', dorsal: 'low', eye: 1.3 },
    pattern: 'plain',
    glow: '#7a5200',
    swim: { behavior: 'cruise', speed: 3.0 },
    palettes: {
      default: { base: '#ffcf33', belly: '#fff1a6', accent: '#ffb300', fin: '#ffdd55' },
    },
  },
} satisfies Record<string, FishDef>;

/** The name of any fish in the catalog, e.g. 'boxfish'. */
export type FishName = keyof typeof FISH;

/** All fish names, in catalog order. */
export const FISH_NAMES = Object.keys(FISH) as [FishName, ...FishName[]];

/** Look up a fish's catalog entry. */
export function fishDef(name: FishName): FishDef {
  return FISH[name];
}

/** The palette names a fish offers, e.g. ['default', 'blue', 'violet', 'deep'] for the boxfish. */
export function paletteNames(name: FishName): string[] {
  return Object.keys(FISH[name].palettes);
}

/** Fish with a given role, e.g. fishWithRole('starter'). */
export function fishWithRole(role: FishRole): FishName[] {
  return FISH_NAMES.filter((n) => FISH[n].role === role);
}

/**
 * Build the complete Look of a fish: its body template + pattern + the chosen
 * palette, with optional single-colour overrides on top.
 */
export function fishLook(name: FishName, palette = 'default', colors: Partial<Palette> = {}): Look {
  const def: FishDef = FISH[name];
  const chosen = def.palettes[palette] ?? {};
  return {
    ...def.body,
    pattern: def.pattern,
    stripes: def.stripes,
    glow: def.glow,
    ...def.palettes.default,
    ...chosen,
    ...colors,
  };
}

/**
 * A short text key that identifies one fish appearance. 3D models and icons
 * are cached by it, so two boxfish with different palettes get different keys.
 */
export function lookKey(name: FishName, palette = 'default', colors: Partial<Palette> = {}) {
  return `${name}|${palette}|${colors.base ?? ''}|${colors.belly ?? ''}|${colors.accent ?? ''}|${colors.fin ?? ''}`;
}
