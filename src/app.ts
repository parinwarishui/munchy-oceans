// =============================================================================
// Shared app state: the things every screen needs to reach (the game, the HUD,
// the list of levels, saved progress, and the level being played right now).
// main.ts fills it in at startup.
// =============================================================================

import type { Game } from './game/Game';
import type { Level } from './levels/schema';
import type { Hud } from './ui/hud';
import { loadProgress } from './ui/progress';

/** One attempt at a level. */
export interface Run {
  level: Level;
  index: number | null; // position in the campaign, null for custom levels
  start: { score: number; lives: number } | undefined; // carried in at level start
}

/** Debug mode: dev server, or ?debug in the URL. Adds console helpers (see debug.ts). */
export const DEBUG = import.meta.env.DEV || location.search.includes('debug');

export const app = {
  game: null as unknown as Game, // set in main.ts
  hud: null as unknown as Hud, // set in main.ts
  levels: [] as Level[], // the campaign
  progress: loadProgress(), // stars and best scores, saved in the browser
  run: null as Run | null, // the level being played
  unlockAll: DEBUG || location.search.includes('unlock'), // ?unlock opens every level
};
