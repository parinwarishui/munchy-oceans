// =============================================================================
// MAP STYLES: the map kinds and their colours.
// =============================================================================

// Map presets. A level picks one with `map`; `theme` in the level can override
// any colour. "Open sky" means the water surface is visible at the top with
// sky above it (the camera can rise a little above the waterline).

export const MAP_KINDS = ['reef', 'pier', 'swamp', 'shipwreck', 'cave', 'ruins', 'kelp', 'purple', 'wasteland', 'trench'] as const;
export type MapKind = (typeof MAP_KINDS)[number];

export interface Theme {
  surface: string; // underside of the water surface / light near the top
  water: string; // main water colour (also the fog colour)
  deep: string; // colour toward the bottom / far distance
  sand: string; // seabed
  rock: string; // rocks and gameplay obstacles
  skyTop: string; // sky above the surface (open-sky maps)
  skyHorizon: string;
  rays: string; // god-ray tint
}

export interface MapStyle {
  label: string;
  openSky: boolean;
  rays: number; // god-ray strength (0 = none)
  fogFar?: number; // how far you can see into the distance (default 95); small = murky
  theme: Theme;
}

/** How much sky the camera may show above the waterline (world units). */
export const AIR = 3.2;

export const MAPS: Record<MapKind, MapStyle> = {
  reef: {
    label: 'Coral reef',
    openSky: true,
    rays: 1,
    theme: {
      surface: '#b5f1ff', water: '#1f8fc0', deep: '#0a3c63', sand: '#f0dfa8', rock: '#8a8f86',
      skyTop: '#3b8eea', skyHorizon: '#cdeeff', rays: '#ffffff',
    },
  },
  pier: {
    label: 'City pier',
    openSky: true,
    rays: 0.7,
    theme: {
      surface: '#b9e6d2', water: '#2b7d78', deep: '#0b2f33', sand: '#8f8a6a', rock: '#5f6a66',
      skyTop: '#5d9fe0', skyHorizon: '#e4f2f7', rays: '#e8fff4',
    },
  },
  swamp: {
    label: 'Mangrove swamp',
    openSky: true,
    rays: 0.3,
    fogFar: 30, // murky: the far background fades quickly
    theme: {
      surface: '#a9b98a', water: '#4f6b3a', deep: '#1f2a14', sand: '#5c4a32', rock: '#4d4535',
      skyTop: '#7fa0a8', skyHorizon: '#e2e6c8', rays: '#e6f0b0',
    },
  },
  shipwreck: {
    label: 'Sunken pirate ship',
    openSky: false,
    rays: 0.35,
    theme: {
      surface: '#2f6f8f', water: '#1a4f6e', deep: '#06182a', sand: '#b8a77a', rock: '#56606a',
      skyTop: '#000000', skyHorizon: '#000000', rays: '#bfe6ff',
    },
  },
  cave: {
    label: 'Dark cave',
    openSky: false,
    rays: 0,
    theme: {
      surface: '#1c3550', water: '#14283f', deep: '#04070f', sand: '#4a4458', rock: '#4c4760',
      skyTop: '#000000', skyHorizon: '#000000', rays: '#ffffff',
    },
  },
  ruins: {
    label: 'Open sea ruins',
    openSky: true,
    rays: 0.9,
    theme: {
      surface: '#a7dcff', water: '#1a62a8', deep: '#061d42', sand: '#cfc3a0', rock: '#9a957f',
      skyTop: '#2f78d8', skyHorizon: '#d9efff', rays: '#ffffff',
    },
  },
  kelp: {
    label: 'Kelp forest',
    openSky: true,
    rays: 1.2,
    theme: {
      surface: '#c4f0c0', water: '#1f7d6c', deep: '#062a24', sand: '#a89a6a', rock: '#5e6e60',
      skyTop: '#4f9be0', skyHorizon: '#e6f7ea', rays: '#f4ffd8',
    },
  },
  purple: {
    label: 'Purple canyon sea',
    openSky: true,
    rays: 0.9,
    theme: {
      surface: '#f0b8ff', water: '#6a3aa6', deep: '#1c0a3a', sand: '#d69a74', rock: '#b4532a',
      skyTop: '#2d1b5e', skyHorizon: '#ff9e7a', rays: '#ffd0f0',
    },
  },
  wasteland: {
    label: 'Radioactive wasteland',
    openSky: true,
    rays: 0.45,
    theme: {
      surface: '#c8d48a', water: '#5a7536', deep: '#1a240c', sand: '#6d6648', rock: '#585848',
      skyTop: '#6e7458', skyHorizon: '#dcd39a', rays: '#e6ff8a',
    },
  },
  trench: {
    label: 'Deep trench',
    openSky: false,
    rays: 0,
    theme: {
      surface: '#16264c', water: '#0d1836', deep: '#02040b', sand: '#2b2630', rock: '#3a3444',
      skyTop: '#000000', skyHorizon: '#000000', rays: '#ffffff',
    },
  },
};

export function resolveTheme(map: MapKind, overrides?: Partial<Theme>): Theme {
  return { ...MAPS[map].theme, ...(overrides ?? {}) };
}
