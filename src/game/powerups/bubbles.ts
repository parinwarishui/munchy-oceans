// =============================================================================
// Power-up bubbles: which kind appears, how it looks, and what each one does
// when you grab it (starfish, extra life, speed, stun, fury, lure, mushroom, first fury).
// =============================================================================

import * as THREE from 'three';
import type { Game } from '../Game';
import { clamp } from '../actors';
import { popup } from '../camera';
import { FRENZY_MULT } from '../constants';
import { startLure } from './lure';
import { startRampage } from './rampage';
import type { BubbleKind } from '../../levels/schema';

export const BUBBLE_ICON: Record<BubbleKind, string> = {
  starfish: '⭐',
  life: '❤️',
  speed: '⚡',
  stun: '💫',
  fury: '🔥',
  bait: '🎣',
  mushroom: '🍄',
  rampage: '💨',
};

export function emojiTexture(e: string) {
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const g = c.getContext('2d')!;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '64px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  g.fillText(e, 48, 54);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function pickBubble(game: Game): BubbleKind | null {
  const kinds = game.level!.bubbles.kinds;
  const entries = Object.entries(kinds) as [BubbleKind, number][];
  const total = entries.reduce((n, [, w]) => n + w, 0);
  if (total <= 0) return null;
  let r = game.rnd() * total;
  for (const [k, w] of entries) {
    r -= w;
    if (r <= 0) return k;
  }
  return entries[entries.length - 1][0];
}

export function spawnBubble(game: Game, kind: BubbleKind) {
  const [W, H] = game.level!.world;
  const g = new THREE.Group();
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xcff4ff, transparent: true, opacity: 0.35, roughness: 0.1, depthWrite: false }),
  );
  const icon = new THREE.Sprite(new THREE.SpriteMaterial({ map: game.bubbleTex.get(kind)!, depthWrite: false }));
  icon.scale.setScalar(0.6);
  g.add(shell, icon);
  const x = clamp(game.cam.x + (game.rnd() - 0.5) * game.halfW * 1.6, -W / 2 + 1, W / 2 - 1);
  const pos = new THREE.Vector2(x, -H / 2 + 0.3);
  g.position.set(pos.x, pos.y, 0.4);
  game.dyn.add(g);
  game.bubbles.push({ pos, kind, obj: g, phase: game.rnd() * 6, dead: false });
}

export function collectBubble(game: Game, kind: BubbleKind, at: THREE.Vector2) {
  const mult = FRENZY_MULT[game.frenzyLevel];
  game.bubblesFx.burst(at.x, at.y, 0.4, 12, 2.5);
  switch (kind) {
    case 'starfish': {
      const pts = 50 * mult;
      game.score += pts;
      popup(game, `STARFISH +${pts}`, at.x, at.y, 'bonus');
      break;
    }
    case 'life':
      game.lives++;
      popup(game, '1-UP!', at.x, at.y, 'bonus');
      break;
    case 'speed':
      game.speedBoost = 8;
      popup(game, 'SPEED!', at.x, at.y, 'bonus');
      break;
    case 'stun':
      game.stunAll = 5;
      popup(game, 'STUN!', at.x, at.y, 'bonus');
      break;
    case 'bait':
      startLure(game, at);
      break;
    case 'rampage':
      if (game.rampage) {
        const pts = 50 * mult;
        game.score += pts;
        popup(game, `+${pts}`, at.x, at.y, 'bonus');
      } else startRampage(game);
      break;
    case 'mushroom': {
      // every fish bigger than you shrinks for good and turns into a snack
      const p = game.player!;
      const [W] = game.level!.world;
      let n = 0;
      for (const f of game.npcs) {
        if (f.dead || f.golden || f.shrunk || f.lured || f.tier <= game.playerTier) continue;
        if (Math.abs(f.pos.x) > W / 2 + 2) continue; // still outside the map
        f.shrunk = true;
        f.tier = 0;
        f.scaleTo = Math.min(1, (p.size * 0.65) / f.size);
        f.inflate = 0;
        f.puffT = 0;
        game.sparksFx.burst(f.pos.x, f.pos.y, f.z, 10, 2, 0.5);
        n++;
      }
      const pts = 20 * mult;
      game.score += pts;
      popup(game, n ? `SHRINK! +${pts}` : `+${pts}`, at.x, at.y, 'bonus');
      break;
    }
    case 'fury':
      game.fury = 6;
      game.frenzyLevel = 2;
      game.hud.banner('FEEDING FURY!', 'frenzy');
      break;
  }
}
