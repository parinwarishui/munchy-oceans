// =============================================================================
// DEBUG TOOLS (only with ?debug in the URL, or on the dev server).
// Open the browser console and try:
//   reef                      the live Game object (reef.score, reef.npcs...)
//   reefCheat.bubble('rampage')   grab any power-up
//   reefCheat.win()           finish the level
//   reefCheat.fish('boxfish', 0, 0)   spawn a fish of that species id at x, y
//   reefGallery()             every fish in every palette, to scale
//   reefSizes()               how long and tall each fish is at size 1
//   reefExport(3)             level 3 as JSON text, to start a custom level from
// In a level, press H to show hitboxes.
// =============================================================================

import { app } from './app';
import { FISH_NAMES, fishLook, lookKey, paletteNames } from './fish/catalog';
import { renderIcons } from './fish/icons';
import { bodyHalfHeight, lookMetrics } from './fish/model';
import { finish } from './game/flow';
import { collectBubble } from './game/powerups/bubbles';
import { addNpc } from './game/spawning';
import { buildCampaign } from './levels/buildLevel';
import type { BubbleKind } from './levels/schema';
import { button, el, hideOverlay, showCard } from './ui/dom';
import { icons, scaledIcon, type FishPick } from './ui/fishIcons';

export function installDebugTools() {
  const w = window as unknown as Record<string, unknown>;
  const game = app.game;
  w.reef = game;

  w.reefCheat = {
    bubble: (kind: BubbleKind) => game.player && collectBubble(game, kind, game.player.pos.clone()),
    win: () => finish(game, true, 'complete'),
    fish: (id: string, x: number, y: number, dir = 1) => {
      const sp = game.level?.species.find((s) => s.id === id);
      if (sp) addNpc(game, sp, x, y, dir, 0);
    },
  };

  w.reefSizes = () => {
    const rows = FISH_NAMES.map((n) => {
      const look = fishLook(n);
      const k = lookMetrics(lookKey(n), look).k;
      return { look: n, lengthAtSize1: +(2 * k).toFixed(2), heightAtSize1: +(2 * k * bodyHalfHeight(look)).toFixed(2) };
    });
    console.table(rows);
    return rows;
  };

  w.reefExport = (n: number) => JSON.stringify(buildCampaign()[n - 1], null, 2);

  w.reefGallery = () => {
    const all: FishPick[] = FISH_NAMES.flatMap((n) => paletteNames(n).map((palette) => ({ look: n, palette })));
    for (const f of all) {
      const key = lookKey(f.look, f.palette);
      if (!icons.has(key)) for (const [k, v] of renderIcons([{ key, look: fishLook(f.look, f.palette) }])) icons.set(k, v);
    }
    const grid = el('div', 'gallery');
    for (const f of all) {
      const cell = el('div', 'gallery-cell');
      cell.append(scaledIcon(f, 1, 34), el('div', '', f.palette === 'default' ? f.look : `${f.look}:${f.palette}`));
      grid.append(cell);
    }
    showCard(el('h2', '', 'Fish gallery (size 1)'), grid, button('Close', () => hideOverlay(), 'secondary'));
  };
}
