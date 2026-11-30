// =============================================================================
// START HERE. This is the first file the browser runs (see index.html).
//
// It builds the campaign levels, creates the HUD and the Game, hooks up custom
// level loading, and shows the home screen. Everything else lives in folders:
//
//   levels/  the level format, the 42-level campaign table, and the builder
//   fish/    the fish catalog and the code that draws a fish in 3D
//   game/    the game itself: player, other fish, hazards, power-ups...
//   world/   the scenery for each map
//   ui/      the home chart, menus, HUD and saved progress
//
// docs/guide.html explains how it all fits together.
// =============================================================================

import './style.css';
import '@fontsource/lilita-one';
import '@fontsource/nunito/400.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import { app, DEBUG } from './app';
import { installDebugTools } from './debug';
import { Game } from './game/Game';
import { buildCampaign, campaignProblems } from './levels/buildLevel';
import { formatError, parseLevel } from './levels/schema';
import { loadFromHash, setupCustomLevels } from './ui/customLevels';
import { $, hideOverlay } from './ui/dom';
import { ensureIcons } from './ui/fishIcons';
import { Hud } from './ui/hud';
import { showHome, showPause, showResult } from './ui/screens';

// 1. Build the campaign from levels/campaign.ts and check every level with the
//    same validator that checks custom level files.
for (const raw of buildCampaign()) {
  try {
    app.levels.push(parseLevel(raw));
  } catch (e) {
    console.error(`Bad built-in level "${(raw as { name: string }).name}"\n${formatError(e)}`);
  }
}
for (const problem of campaignProblems()) console.error(problem);

// 2. Draw a small picture of every fish used, for the menus and the HUD.
ensureIcons(app.levels);

// 3. Create the HUD and the game. The game tells us when a level ends or pauses.
app.hud = new Hud($('hud'), $('popups'), $('banner'));
app.game = new Game(
  $('app'),
  app.hud,
  {
    onEnd: (result) => showResult(result),
    onPause: (paused) => (paused ? showPause() : hideOverlay()),
  },
  DEBUG,
);
if (DEBUG) installDebugTools();

// 4. Custom levels (file picker, drag and drop, #level= links), then the home screen.
setupCustomLevels();
if (!loadFromHash()) showHome(undefined, app.levels.length ? '' : 'No valid built-in levels found.');
