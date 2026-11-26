// =============================================================================
// What happens when your fish touches things each frame: eating fish,
// being eaten, bumping a puffed-up pufferfish, picking up bubbles.
// =============================================================================

import type { Game } from './Game';
import { bites, bodyDist, canPlayerEat, hl, isFrozen, mouthR, mouthX, mouthY } from './actors';
import { popup } from './camera';
import { FRENZY_MULT } from './constants';
import { explodeMine } from './hazards/mines';
import { takePearl } from './hazards/seabed';
import { eat, killPlayer } from './player';
import { collectBubble } from './powerups/bubbles';

export function collide(game: Game) {
  if (!game.alive || !game.player) return;
  const p = game.player;
  const mult = FRENZY_MULT[game.frenzyLevel];

  for (const f of game.npcs) {
    if (f.dead) continue;
    if (Math.abs(f.pos.x - p.pos.x) > (hl(f) + hl(p)) * 1.6 + mouthR(game, p)) continue;
    if (canPlayerEat(game, f)) {
      if (!bites(game, p, f)) continue;
      if (f.inflate > 0.5 && game.fury <= 0 && !f.golden && !game.rampage) {
        // spiky! bounce off and get stunned
        if (p.stun <= 0) {
          p.stun = 0.9;
          p.vel.copy(p.pos.clone().sub(f.pos).normalize().multiplyScalar(6));
          game.frenzy = Math.max(0, game.frenzy - 0.3);
          popup(game, 'OUCH! Spiky!', p.pos.x, p.pos.y + 0.6, 'bad');
        }
      } else eat(game, f);
      continue;
    }
    if (!f.lured && !isFrozen(game, f) && bites(game, f, p, 0.85)) {
      f.mouth = 1;
      killPlayer(game, 'Eaten!');
      if (!game.alive) return;
    }
  }

  for (const m of game.mines) {
    if (m.dead || m.state === 'air') continue;
    if (bodyDist(m.pos.x, m.pos.y, p) < m.r * 0.9) {
      if (game.fury > 0) {
        explodeMine(game, m, false);
        const pts = 100 * mult;
        game.score += pts;
        popup(game, `+${pts}`, m.pos.x, m.pos.y, 'bonus');
      } else if (game.invuln <= 0 && !game.rampage) explodeMine(game, m, true);
    }
  }

  for (const j of game.jellies) {
    if (j.cd > 0 || p.stun > 0) continue;
    if (bodyDist(j.pos.x, j.pos.y - 0.2, p) < 0.55) {
      if (game.fury > 0) continue;
      p.stun = 1.3;
      j.cd = 1.8;
      p.vel.copy(p.pos.clone().sub(j.pos).normalize().multiplyScalar(5));
      popup(game, 'ZAP!', p.pos.x, p.pos.y + 0.6, 'bad');
      game.frenzy = Math.max(0, game.frenzy - 0.3);
    }
  }

  for (const o of game.oysters) {
    const py = o.y + 0.25;
    if (o.pearl && (o.state === 'open' || (o.state === 'opening' && o.t < 0.25))) {
      if (Math.hypot(mouthX(p) - o.x, mouthY(p) - py) < 0.3 + mouthR(game, p)) takePearl(game, o);
    }
    if (o.state === 'closing' && bodyDist(o.x, py, p) < 0.35) {
      killPlayer(game, 'Clamped!');
      if (!game.alive) return;
    }
  }

  for (const b of game.bubbles) {
    if (b.dead) continue;
    if (bodyDist(b.pos.x, b.pos.y, p) < 0.5) {
      b.dead = true;
      collectBubble(game, b.kind, b.pos);
    }
  }
}
