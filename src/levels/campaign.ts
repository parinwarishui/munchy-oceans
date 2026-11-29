// =============================================================================
// THE CAMPAIGN: the 42 built-in levels, one row each, in play order.
//
// A row only says what makes the level special. buildLevel.ts turns each row
// into a full level (sizes, speeds, spawn rates, rock positions...) so every
// level follows the same rules.
//
// chain: the fish you eat, smallest first. Each entry is one tier:
//   'minnow'                       one fish
//   'boxfish:blue'                 a fish in a named palette (see fish/catalog.ts)
//   ['clownfish', 'butterfly']     two fish sharing a tier (only ONE tier per level may do this)
// apex: the fish to avoid (must be a shark or whale; see the rules in schema.ts)
//
// Rules the validator enforces:
//   - tier 1 (first in the chain) is a starter: minnow, herring, anchovy, boxfish, pufferfish, cuttlefish
//   - the other tiers are middle fish; a shark may be the LAST tier in late levels
//   - the player's fish for the map (HEROES) can't also be a fish in that level
// =============================================================================

import type { MapKind } from '../world/mapStyles';

export type FishRef = string; // 'boxfish' or 'boxfish:blue'

export interface Events {
  oysters?: number; // how many oysters on the seabed
  jellies?: number; // drifting jellyfish (stun you)
  mines?: [number, number]; // keep between min and max mines in the water
  volcanoes?: number; // sea volcanoes on the seabed (trench)
  pelicans?: [number, number]; // a pelican every 10-20 s, say [10, 20]
  golden?: boolean; // a rare golden herring appears
  time?: number; // time limit in seconds
  pufferBoost?: boolean; // extra pufferfish
  bubbles?: Record<string, number>; // power-up bubble weights (replaces the defaults it names)
  bubbleRate?: number; // power-up bubbles per second
  plastic?: number; // plastic litter drifting in the water
  theme?: Record<string, string>; // colour overrides for the map (see world/mapStyles.ts)
}

export interface CampaignRow {
  name: string;
  map: MapKind;
  chain: (FishRef | [FishRef, FishRef])[];
  apex: FishRef;
  events: Events;
  intro: string;
}

/** The player's fish on each map: one hero per map, each in its own part of the sea. */
export const HEROES: Record<MapKind, FishRef> = {
  reef: 'angelfish',
  pier: 'snapper',
  swamp: 'catfish',
  kelp: 'bass',
  shipwreck: 'lionfish',
  cave: 'angler',
  wasteland: 'mutant',
  purple: 'tang:violet',
  trench: 'viperfish',
  ruins: 'tuna',
};

export const CAMPAIGN: CampaignRow[] = [
  // ---- Coral reef -----------------------------------------------------------
  {
    name: 'First Bites', map: 'reef',
    chain: ['minnow', 'clownfish', 'surgeon'], apex: 'shark',
    events: { oysters: 1 },
    intro: "You're a little angelfish. Eat the minnows, grow, and keep clear of the reef shark.",
  },
  {
    name: 'Clownfish Cove', map: 'reef',
    chain: ['minnow', ['clownfish', 'butterfly'], 'tang'], apex: 'shark',
    events: { oysters: 2 },
    intro: 'Clownfish and butterflyfish share the second rung of the food chain here.',
  },
  {
    name: 'Boxfish Bay', map: 'reef',
    chain: [['boxfish', 'boxfish:blue'], 'wrasse', 'parrotfish'], apex: 'leopard',
    events: { pelicans: [14, 26], oysters: 1 },
    intro: 'Yellow and blue boxfish are both fair game. Pelicans patrol the sky: stay deep when one comes down.',
  },
  {
    name: 'Coral Garden', map: 'reef',
    chain: ['minnow', 'clownfish', 'surgeon', 'snapper'], apex: 'leopard',
    events: { pelicans: [14, 24], oysters: 3 },
    intro: 'Pearls galore in the coral garden.',
  },
  {
    name: 'Puffer Panic', map: 'reef',
    chain: ['pufferfish', 'wrasse', 'surgeon', 'parrotfish'], apex: 'tigershark',
    events: { pufferBoost: true, pelicans: [16, 28] },
    intro: 'Pufferfish season. They puff up when you come at them head-on: wait for them to deflate.',
  },
  {
    name: 'Rainbow Reef', map: 'reef',
    chain: ['minnow', ['clownfish', 'butterfly'], 'tang', 'parrotfish', 'barracuda'], apex: 'tigershark',
    events: { golden: true, oysters: 3, pelicans: [14, 24] },
    intro: 'Every colour of the reef.',
  },
  {
    name: 'Frenzy Shallows', map: 'reef',
    chain: ['minnow', 'clownfish', 'surgeon', 'parrotfish', 'barracuda'], apex: 'shark',
    events: { time: 140, bubbles: { starfish: 3, life: 1, speed: 3, stun: 2, fury: 4 }, bubbleRate: 0.12 },
    intro: 'Fury bubbles everywhere and a short clock. Go wild.',
  },

  // ---- City pier ------------------------------------------------------------
  {
    name: 'Harbor Pier', map: 'pier',
    chain: ['herring', 'pompano', 'cod'], apex: 'shark',
    events: { mines: [3, 4] },
    intro: 'Boats drop mines from above. Anything that touches one goes boom, you included.',
  },
  {
    name: 'Pelican Point', map: 'pier',
    chain: ['anchovy', 'wrasse', ['catfish', 'pompano'], 'cod'], apex: 'shark',
    events: { pelicans: [9, 18], mines: [3, 3] },
    intro: 'Pelicans love this pier. Mind the sky as well as the sea.',
  },
  {
    name: 'Rusty Pilings', map: 'pier',
    chain: ['pufferfish', 'catfish', 'cod', 'bass'], apex: 'greatwhite',
    events: { mines: [3, 5], time: 200 },
    intro: 'Race the clock under the pier. A great white cruises past now and then.',
  },
  {
    name: 'Night Pier', map: 'pier',
    chain: ['herring', 'catfish', 'bass', 'barracuda', 'tuna'], apex: 'greatwhite',
    events: {
      mines: [3, 5], pelicans: [14, 24],
      theme: { water: '#1c4e57', deep: '#061a1e', surface: '#7fb3b0', skyTop: '#1b2a4a', skyHorizon: '#e59a6b' },
    },
    intro: 'Evening falls over the harbor.',
  },
  {
    name: 'Storm Harbor', map: 'pier',
    chain: ['anchovy', 'pompano', 'cod', 'barracuda', 'marlin'], apex: 'greatwhite',
    events: {
      mines: [4, 5], pelicans: [7, 14],
      theme: { skyTop: '#4c5664', skyHorizon: '#a9b3bd', water: '#2e6468', surface: '#9cb8b6' },
    },
    intro: 'A storm brings more mines and hungry pelicans.',
  },

  // ---- Mangrove swamp ---------------------------------------------------------
  {
    name: 'Mangrove Mouth', map: 'swamp',
    chain: ['minnow', 'archerfish', 'bass'], apex: 'lemonshark',
    events: { plastic: 3 },
    intro: "You're a catfish in the mangroves. Plastic junk floats everywhere: bite it by mistake and you'll choke for a moment, and so will everyone else.",
  },
  {
    name: 'Muddy Roots', map: 'swamp',
    chain: [['minnow', 'pufferfish'], 'archerfish', 'snapper', 'gar'], apex: 'lemonshark',
    events: { plastic: 4, pelicans: [14, 24], oysters: 1 },
    intro: 'Pufferfish shelter in the roots. Bigger fish that bite one get a spiky surprise.',
  },
  {
    name: 'Bottle Bay', map: 'swamp',
    chain: ['minnow', 'bass', 'snapper', 'barracuda'], apex: 'bullshark',
    events: { plastic: 6, time: 200 },
    intro: 'Someone dumped a lot of bottles here. Bull sharks swim up into the swamp too.',
  },
  {
    name: 'Bull Run', map: 'swamp',
    chain: ['pufferfish', 'archerfish', 'gar', 'snapper', 'grouper'], apex: 'bullshark',
    events: { plastic: 5, pelicans: [12, 20], golden: true },
    intro: 'The deepest channel in the swamp, and the bull sharks know it.',
  },

  // ---- Kelp forest -----------------------------------------------------------
  {
    name: 'Kelp Shadows', map: 'kelp',
    chain: ['cuttlefish', 'wrasse', 'cod'], apex: 'leopard',
    events: { golden: true, jellies: 1 },
    intro: 'Cuttlefish squirt ink and jet away when you chase them. The kelp hides a lot.',
  },
  {
    name: 'Ink Cloud', map: 'kelp',
    chain: [['cuttlefish', 'cuttlefish:pale'], 'wrasse', 'cod', 'grouper'], apex: 'leopard',
    events: { jellies: 2, golden: true },
    intro: 'Two kinds of cuttlefish and ink everywhere. Swim into a cloud and you wobble for a moment.',
  },
  {
    name: 'Deep Kelp', map: 'kelp',
    chain: ['herring', 'wrasse', 'cod', 'grouper', 'sunfish'], apex: 'greatwhite',
    events: { golden: true, jellies: 2 },
    intro: 'The kelp grows thick and a great white hunts the clearings.',
  },

  // ---- Sunken ship -----------------------------------------------------------
  {
    name: 'Buccaneer Bay', map: 'shipwreck',
    chain: ['boxfish', 'butterfly', 'dory', 'grouper'], apex: 'tigershark',
    events: { mines: [3, 5], time: 180, oysters: 2 },
    intro: 'A pirate wreck, a ticking clock and mines sinking from above.',
  },
  {
    name: 'Treasure Hunt', map: 'shipwreck',
    chain: ['anchovy', 'catfish', 'dory', 'grouper'], apex: 'hammerhead',
    events: { oysters: 4, bubbles: { starfish: 10, life: 1, speed: 2, stun: 1, fury: 1 }, bubbleRate: 0.08 },
    intro: 'Pearls and starfish everywhere. Greed is good, mostly.',
  },
  {
    name: 'Ghost Ship', map: 'shipwreck',
    chain: ['boxfish:violet', 'cod', ['dory', 'catfish'], 'barracuda', 'tuna'], apex: 'hammerhead',
    events: { mines: [3, 5], time: 220, theme: { water: '#1d5a4e', deep: '#04140f', surface: '#3f8a72' } },
    intro: 'A greener, eerier wreck.',
  },
  {
    name: "Kraken's Wreck", map: 'shipwreck',
    chain: [['pufferfish', 'boxfish'], 'cod', 'dory', 'grouper', 'tuna'], apex: 'hammerhead',
    events: { mines: [3, 5], oysters: 3, time: 240 },
    intro: 'Mines and treasure in the last wreck.',
  },

  // ---- Dark caves ------------------------------------------------------------
  {
    name: 'Angler Caverns', map: 'cave',
    chain: ['minnow', 'lantern', 'catfish', 'lionfish'], apex: 'shark',
    events: { golden: true, jellies: 3, oysters: 1 },
    intro: 'Deep in the caves you are the anglerfish.',
  },
  {
    name: 'Crystal Grotto', map: 'cave',
    chain: ['cuttlefish', 'lantern', 'dory', 'grouper'], apex: 'tigershark',
    events: { jellies: 4, golden: true },
    intro: 'Crystals light the grotto, and a tiger shark patrols it.',
  },
  {
    name: 'Abyssal Caves', map: 'cave',
    chain: ['minnow', 'lantern', 'catfish', 'cod', 'grouper'], apex: 'mako',
    events: { jellies: 4, golden: true, theme: { water: '#0f1d33', deep: '#020409' } },
    intro: 'The deepest caves yet. Makos are the fastest sharks in the sea.',
  },

  // ---- Radioactive wasteland --------------------------------------------------
  {
    name: 'Runoff Shallows', map: 'wasteland',
    chain: ['minnow', 'catfish', 'cod'], apex: 'shark',
    events: { mines: [3, 4] },
    intro: 'Something leaked into this bay, and you came out glowing. Barrels of waste keep getting tossed in.',
  },
  {
    name: 'Barrel Rain', map: 'wasteland',
    chain: ['herring', 'wrasse', 'cod', 'grouper'], apex: 'tigershark',
    events: { mines: [4, 5], pelicans: [12, 22] },
    intro: 'They are dumping by the boatload now. Watch the barrels and the birds.',
  },
  {
    name: 'Glow Reef', map: 'wasteland',
    chain: ['minnow', ['wrasse', 'butterfly'], 'parrotfish', 'barracuda'], apex: 'leopard',
    events: { mines: [3, 4], golden: true, jellies: 2 },
    intro: 'A dead reef where everything glows.',
  },
  {
    name: 'Meltdown Bay', map: 'wasteland',
    chain: ['pufferfish', 'catfish', 'cod', 'barracuda', 'tuna'], apex: 'greatwhite',
    events: {
      mines: [4, 5], time: 220, bubbleRate: 0.07,
      bubbles: { starfish: 3, life: 1, speed: 2, stun: 1, fury: 1, bait: 2, mushroom: 4, rampage: 2 },
    },
    intro: 'Ground zero. Magic mushrooms bubble up everywhere: shrink the great white and eat it.',
  },

  // ---- Purple canyon ----------------------------------------------------------
  {
    name: 'Jelly Drift', map: 'purple',
    chain: ['anchovy', 'butterfly', 'parrotfish'], apex: 'hammerhead',
    events: { jellies: 3, oysters: 1 },
    intro: 'Jellyfish drift through the violet water. Brush one and you are stunned.',
  },
  {
    name: 'Amethyst Canyon', map: 'purple',
    chain: ['boxfish:violet', 'clownfish', 'parrotfish', 'marlin'], apex: 'hammerhead',
    events: { golden: true, oysters: 2 },
    intro: 'Marlins cut through the canyon at dusk.',
  },
  {
    name: 'Sunset Spires', map: 'purple',
    chain: ['anchovy', ['clownfish', 'wrasse'], 'parrotfish', 'marlin', 'hammerhead'], apex: 'orca',
    events: { pelicans: [12, 22], oysters: 2 },
    intro: 'Grow big enough and even the hammerhead is on the menu. The orca never is.',
  },
  {
    name: 'Canyon Depths', map: 'purple',
    chain: [['boxfish', 'boxfish:violet'], 'parrotfish', 'grouper', 'marlin', 'mako'], apex: 'orca',
    events: { jellies: 3, theme: { water: '#4a2780', deep: '#12052a' } },
    intro: 'Darker water below the canyon rim. Finish by eating a mako.',
  },

  // ---- Volcanic trench ----------------------------------------------------------
  {
    name: 'The Drop-off', map: 'trench',
    chain: ['anchovy', 'lantern', 'catfish'], apex: 'greatwhite',
    events: { volcanoes: 3 },
    intro: 'You are a viperfish at the edge of the trench. Volcanoes rumble before they blow.',
  },
  {
    name: 'Black Smokers', map: 'trench',
    chain: ['cuttlefish', 'lantern', 'cod', 'angler'], apex: 'greatwhite',
    events: { volcanoes: 4, jellies: 2 },
    intro: 'Hot vents everywhere. Lava grills anything it touches, you included.',
  },
  {
    name: 'Magma Vents', map: 'trench',
    chain: [['pufferfish', 'boxfish'], 'lantern', 'dory', 'grouper'], apex: 'mako',
    events: { volcanoes: 5, golden: true },
    intro: 'Five volcanoes and a golden herring somewhere in the dark.',
  },
  {
    name: 'Hadal Zone', map: 'trench',
    chain: ['anchovy', 'lantern', 'cod', 'angler', 'shark'], apex: 'greatwhite',
    events: { volcanoes: 6, jellies: 2, time: 240 },
    intro: 'The very bottom. Grow big enough to eat a shark before the clock runs out.',
  },

  // ---- Sunken ruins (vast) ----------------------------------------------------------
  {
    name: 'Sunken Ruins', map: 'ruins',
    chain: ['herring', 'butterfly', 'pompano', 'dory'], apex: 'whaleshark',
    events: { mines: [3, 5], golden: true, jellies: 2, oysters: 2 },
    intro: 'A vast sea over ancient ruins. You are tiny out here, and the whale shark is enormous.',
  },
  {
    name: 'Old Temple', map: 'ruins',
    chain: ['anchovy', 'butterfly', 'pompano', 'dory', 'marlin'], apex: 'whaleshark',
    events: { pelicans: [12, 22], mines: [3, 4], oysters: 2 },
    intro: 'Five sizes to climb around the old temple.',
  },
  {
    name: 'Colossus', map: 'ruins',
    chain: ['herring', 'butterfly', 'pompano', 'sunfish', 'hammerhead'], apex: 'orca',
    events: { mines: [3, 5], pelicans: [10, 18], jellies: 2, oysters: 2 },
    intro: 'Among the giant statues, even hammerheads become prey.',
  },
  {
    name: 'Top of the Food Chain', map: 'ruins',
    chain: ['herring', 'wrasse', 'parrotfish', 'barracuda', 'greatwhite'], apex: 'orca',
    events: { golden: true, mines: [3, 5], pelicans: [10, 18], jellies: 2, oysters: 2 },
    intro: 'Eat a great white. Avoid the orca. Finish it.',
  },
];
