// =============================================================================
// Darkness (dark maps: the anglerfish caves and the viperfish trench).
//
// The scenery's own lights are turned down (world/skeleton.ts), so everything
// is very dark but not black. A light hangs on your fish's glowing lure and
// lights up the water around you. Glowing things (plankton, lava, crystals,
// lanternfish, the lure itself) stay bright.
// =============================================================================

import * as THREE from 'three';
import type { Game } from './Game';
import { hh, hl } from './actors';
import type { Theme } from '../world/mapStyles';

const LIGHT_COLOR = '#d9fff0';

/** Darken the backdrop and fog, and hang a light on your fish (only if the level is dark). */
export function setupDarkness(game: Game, theme: Theme) {
  game.lureLight = null;
  const d = game.level!.darkness;
  if (d <= 0) return;
  const water = new THREE.Color(theme.water).multiplyScalar(1 - 0.9 * d);
  game.scene.background = water;
  const fog = game.scene.fog as THREE.Fog;
  fog.color.copy(water);
  // the light: bright near your fish, fading out over about a screen-half
  game.lureLight = new THREE.PointLight(LIGHT_COLOR, 0, 0, 2);
  // a second, wider and softer light a little behind the fish: it reaches the
  // rock wall behind you and paints a pool of light on it (see buildNearWall)
  const wash = new THREE.PointLight(LIGHT_COLOR, 0, 0, 1.2);
  wash.name = 'lureWash';
  wash.position.z = -3.5;
  game.lureLight.add(wash);
  game.dyn.add(game.lureLight);
}

const tmp = new THREE.Vector3();

/** Each frame: move the light to your fish's lure, and let it flicker a little. */
export function updateDarkness(game: Game) {
  const light = game.lureLight;
  if (!light) return;
  const p = game.player;
  const wash = light.getObjectByName('lureWash') as THREE.PointLight;
  // stays on while your fish blinks after a respawn (only off once you're eaten)
  if (!p || !game.alive) {
    light.intensity = 0;
    wash.intensity = 0;
    return;
  }
  const bulb = p.parts.root.getObjectByName('lureBulb');
  if (bulb) bulb.getWorldPosition(tmp);
  else tmp.set(p.pos.x + p.facing * hl(p) * 0.8, p.pos.y + hh(p) * 0.6, p.z);
  light.position.set(tmp.x, tmp.y, tmp.z + 1.2);
  // bigger fish light up more of the sea
  light.distance = 7.5 + p.size * 5;
  const flicker = 0.93 + 0.07 * Math.sin(game.time * 7.3) * Math.sin(game.time * 3.1);
  light.intensity = (38 + p.size * 45) * flicker;
  wash.distance = 5 + p.size * 3.5;
  wash.intensity = (4 + p.size * 4) * flicker;
}
