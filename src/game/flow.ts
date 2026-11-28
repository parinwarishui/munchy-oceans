// =============================================================================
// The level's flow: timers (frenzy meter, respawn, time limit), and winning
// or losing (the "Level complete!" sequence and the results).
// =============================================================================

import type { Game } from './Game';
import { hh, hl } from './actors';
import { FRENZY_DECAY } from './constants';
import { spawnPlayer } from './player';

export function updateTimers(game: Game, dt: number) {
  const lvl = game.level!;
  game.invuln = Math.max(0, game.invuln - dt);
  game.speedBoost = Math.max(0, game.speedBoost - dt);
  game.inked = Math.max(0, game.inked - dt);
  if (game.fury > 0) {
    game.fury = Math.max(0, game.fury - dt);
    game.frenzy = 1;
    if (game.fury === 0) game.hud.banner('Fury over', 'small');
  }
  // frenzy meter drains; when it empties the frenzy ends
  if (game.fury <= 0) {
    game.frenzy -= dt * FRENZY_DECAY[game.frenzyLevel];
    if (game.frenzy <= 0) {
      game.frenzy = 0;
      game.frenzyLevel = 0;
    }
  }
  if (!game.alive && !game.ending) {
    game.respawn -= dt;
    if (game.respawn <= 0) spawnPlayer(game, false);
  }
  if (lvl.timeLimit > 0 && !game.ending && game.levelTime >= lvl.timeLimit) finish(game, false, 'Time up!');
}

export function updateEnding(game: Game, dt: number) {
  if (!game.ending) return;
  game.ending.timer -= dt;
  if (game.ending.phase === 'exit') {
    const left = game.npcs.some((f) => !f.dead && f.exiting);
    const p = game.player;
    const centred = !p || Math.hypot(p.pos.x - game.cam.x, p.pos.y - game.cam.y) < 0.6;
    if ((left || !centred) && game.ending.timer > 0) return;
    for (const f of game.npcs) f.dead = true; // stragglers
    game.ending.phase = 'banner';
    game.ending.timer = 2.6;
    game.hud.banner('LEVEL COMPLETE!', 'big');
    if (game.perfectBonus) game.hud.banner('Perfect! +1000', 'small late');
    return;
  }
  if (game.ending.timer > 0) return;
  const e = game.ending;
  game.ending = null;
  game.mode = 'demo'; // keep the scene alive behind the summary
  game.alive = false;
  if (game.player) game.player.parts.root.visible = false;
  game.hud.warnings([]);
  const lvl = game.level!;
  game.events.onEnd({
    won: e.won,
    reason: e.reason,
    levelScore: game.score - game.scoreAtStart,
    total: game.score,
    lives: game.lives,
    eaten: lvl.species.map((s) => ({ id: s.id, count: game.eaten.get(s.id) ?? 0 })).concat(
      game.eaten.has('golden') ? [{ id: 'golden', count: game.eaten.get('golden')! }] : [],
    ),
    pearls: game.pearls,
    perfectBonus: game.perfectBonus,
    timeBonus: game.timeBonus,
    deaths: game.deaths,
  });
}

export function finish(game: Game, won: boolean, reason: string) {
  if (game.ending) return;
  const lvl = game.level!;
  if (won) {
    game.perfectBonus = game.deaths === 0 ? 1000 : 0;
    game.timeBonus = lvl.timeLimit > 0 ? Math.floor(lvl.timeLimit - game.levelTime) * 10 : 0;
    game.score += game.perfectBonus + game.timeBonus;
    game.invuln = 99;
    game.rampage = null;
    game.inked = 0;
    game.stunAll = 0;
    game.dropping = false;
    // everything on screen swims out the nearest side; the rest just goes
    for (const f of game.npcs) {
      if (f.dead) continue;
      const onScreen = Math.abs(f.pos.x - game.cam.x) < game.halfW + hl(f) && Math.abs(f.pos.y - game.cam.y) < game.halfH + hh(f);
      if (!onScreen) {
        f.dead = true;
        continue;
      }
      f.exiting = true;
      f.lured = false;
      f.stun = 0;
      f.dir = f.pos.x < game.cam.x ? -1 : 1;
    }
    game.ending = { won, reason, timer: 4, phase: 'exit' };
  } else {
    game.hud.banner(reason === 'Time up!' ? 'TIME UP!' : 'GAME OVER', 'big bad');
    game.ending = { won, reason, timer: 2.2, phase: 'banner' };
  }
}
