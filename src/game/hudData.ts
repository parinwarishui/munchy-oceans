// =============================================================================
// Gathers the numbers the HUD shows (score, growth bar, frenzy meter,
// active effects) and the warning arrows for sharks about to arrive.
// =============================================================================

import type { Game } from './Game';
import { clamp, hl } from './actors';
import { toScreen } from './camera';
import type { EdgeWarning } from '../ui/hud';

export function hudFrame(game: Game) {
  const lvl = game.level!;
  const total = lvl.stages.reduce((n, s) => n + s.need, 0);
  let before = 0;
  for (let i = 0; i < game.stage; i++) before += lvl.stages[i].need;
  const effects: string[] = [];
  if (game.speedBoost > 0) effects.push(`⚡ ${Math.ceil(game.speedBoost)}`);
  if (game.stunAll > 0) effects.push(`💫 ${Math.ceil(game.stunAll)}`);
  if (game.fury > 0) effects.push(`🔥 ${Math.ceil(game.fury)}`);
  if (game.lure) effects.push('🎣 lure');
  if (game.inked > 0) effects.push('🦑 inked');
  return {
    stage: game.stage,
    progress: clamp((before + game.growth) / total, 0, 1),
    score: game.score,
    lives: game.lives,
    frenzy: clamp(game.frenzy, 0, 1),
    frenzyLevel: game.frenzyLevel,
    timeLeft: lvl.timeLimit > 0 ? Math.max(0, lvl.timeLimit - game.levelTime) : null,
    effects,
  };
}

/** Warning signs on the screen edge for apex predators about to swim through. */
export function edgeWarnings(game: Game): EdgeWarning[] {
  if (!game.alive || game.ending) return [];
  const out: EdgeWarning[] = [];
  const left = game.cam.x - game.halfW;
  const right = game.cam.x + game.halfW;
  for (const f of game.npcs) {
    if (f.dead || !f.apex || game.fury > 0 || f.shrunk || f.lured) continue;
    const L = hl(f);
    const edge = f.pos.x + L < left ? 'left' : f.pos.x - L > right ? 'right' : null;
    if (!edge) continue;
    const gap = edge === 'left' ? left - (f.pos.x + L) : f.pos.x - L - right;
    const coming = edge === 'left' ? f.vel.x > 0.2 : f.vel.x < -0.2;
    if (gap > 16 || !coming) continue;
    const s = toScreen(game, f.pos.x, f.pos.y);
    out.push({ side: edge, y: clamp(s.y, 90, window.innerHeight - 40), big: true });
    if (out.length >= 4) break;
  }
  return out;
}
