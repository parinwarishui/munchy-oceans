# Munchy Oceans

A low-poly 2.5D take on Feeding Frenzy (PopCap, 2004). Three.js + TypeScript + Vite.

    npm install
    npm run dev        # http://localhost:5173  (add ?debug to get window.reef in the console)
    npm run build      # static site in dist/

## How it plays (Feeding Frenzy rules)
- **Food chain.** Every species has a `tier`. You start at tier 1 and eat anything with tier <= yours; anything above eats you on contact.
- **Growth bar.** One bar per level, split into stages. Eating adds the fish's `growth` points. Filling a stage makes you grow (new size, next tier unlocks); filling the last stage completes the level. Icons on the bar show which fish unlock at each threshold. Locked ones are dark with a warning sign; apex predators sit in the red box at the end and are never edible.
- **Frenzy.** Eat in quick succession to fill the frenzy meter: Feeding Frenzy (x2 points), then Double Frenzy (x3). Stop eating and it drains.
- **Oysters** open to show a pearl (black pearl = 5x). If you're in the shell when it snaps shut, you die.
- **Apex predators** (tier above the number of stages, e.g. sharks) are never edible. They spawn further off-screen, lined up with your depth, swim straight across without chasing or turning, and get a ⚠ edge warning a few seconds before they arrive. Only these fish get warnings.
- **Bubbles** rise from the seabed: starfish (points), extra life, speed, stun (freezes every fish), Feeding Fury (eat anything for 6s).
- **Golden herring** (`golden: true`): rare and fast. Eating it grows you a whole size, or finishes the level.
- **Hazards:** jellyfish stun you. Mines drop in and explode on contact with any fish (see Mines).
- **Lives:** you respawn at the top with a few seconds of invulnerability. Growth is kept, the frenzy is lost.
- **Bonuses:** no deaths gives a Perfect bonus. Custom levels with a `timeLimit` give a time bonus (no campaign level is timed).

## World and camera
- `world: [w, h]` is the playable water. It's larger than the screen, and `view` sets how tall the visible slice is.
- The camera follows with a dead zone and is clamped so you never see past the world edges.
- Fish spawn just off the visible screen edge and swim in.
- Gameplay is 2D (x, y). z is only depth for visuals and the backdrop.

## Custom levels
- **Play one:** "Load a custom level" on the home screen, drag a .json file onto the page, or open `/#level=<base64url JSON>`.
- **Start from an example:** `examples/custom-level.json` (two colours of boxfish), or with `?debug` run `reefExport(5)` in the console to copy level 5 as JSON.
- **Format:** `src/levels/schema.ts`. Any mistake shows on the home screen with the exact field.
- **Fish:** `look` is any fish in `src/fish/catalog.ts`, `palette` picks one of its colour sets, and `colors: { base, belly, accent, fin }` overrides single colours. Run `reefGallery()` (with `?debug`) to see every fish in every palette to scale.

## Fish and the food chain
Every fish in `src/fish/catalog.ts` has a **role**, and every level (campaign or custom) must follow these rules:

| role | fish | where it may appear |
|---|---|---|
| starter | minnow, herring, anchovy, boxfish, pufferfish, cuttlefish | tier 1 only, and tier 1 is only these |
| middle | clownfish, butterflyfish, wrasse, tangs, angelfish, pompano, parrotfish, snapper, bass, catfish, John Dory, cod, lionfish, anglerfish, grouper, barracuda, tuna, marlin, sunfish, lanternfish, mutant, viperfish | tier 2 and up, never the fish to avoid |
| shark | reef shark, great white, mako, tiger shark, hammerhead, leopard shark, whale shark | the fish to avoid; late levels may also make one the **last** fish you eat |
| whale | orca | only the fish to avoid |

- Only one tier per level may hold two fish.
- The same fish may appear twice only in the same tier, in different palettes (Boxfish Bay has yellow and blue boxfish).
- A fish is built from three parts you can mix: a **body template** (shape, tail, fins, extras), a **pattern** (`src/fish/patterns.ts`) and **palettes** (named colour sets). Add a palette with one line; add a fish by copying a similar entry.
## Maps
Set `map` in a level file. Colours come from the map and can be overridden per level with `theme: { water, deep, surface, sand, rock, skyTop, skyHorizon, rays }`.

| map | look | open sky |
|---|---|---|
| `reef` | colourful coral reef: branching/brain/table coral, fans, anemones, sponges | yes |
| `pier` | city pier: barnacled pilings, bracing, deck and lamps above the waterline, junk on the bed | yes |
| `swamp` | mangrove swamp: shallow murky green-brown water, mangrove trees with arching roots, lily pads, logs, reeds | yes |
| `shipwreck` | Buccaneer Bay: sunken pirate ships, treasure chests, barrels, cannons | no |
| `cave` | angler caverns: stalactites/stalagmites, glowing crystals and spots (no darkness mode yet) | no |
| `ruins` | vast open sea with columns, arches, a temple, a stone head, towers on the horizon | yes |
| `kelp` | kelp forest with foreground kelp that blocks your view | yes |
| `purple` | violet sea with banded canyon mesas, spires and arches, dusk sky | yes |
| `wasteland` | radioactive bay: rusty drums, glowing ooze, sunken cars, warning signs, factory skyline | yes |
| `trench` | deep trench: dark ridged wall, black smokers trailing smoke, tube worms, glowing motes | no |

- **Open sky:** the waterline sits at the top of the world. The camera can rise a little above it to show the sky, and you dive in from the air when you spawn.
- **No open sky:** the top just fades into dark water (`shipwreck`) or a rock ceiling (`cave`).
- **A smaller-looking player:** raise `view` (how tall the visible slice is) and make `world` bigger. Sunken Ruins uses `world: [130, 40]`, `view: 26`.

## Mines
```json
"mines": { "min": 3, "max": 5, "radius": 0.7, "delay": [2.5, 7], "blast": 2.4 }
```
- **Dropping in:** on open-sky maps, mines fall out of the sky, splash, then sink slowly to a random depth and bob there. Elsewhere they sink in from the top.
- **Detonation:** any fish that touches one sets it off, you included. The blast kills nearby fish, and you too if you're close.
- **Count:** the game keeps between `min` and `max` in the water. After each detonation it re-rolls a target count in that range. Below the target, it drops one every `delay` seconds (twice as fast below `min`).
- **Placement:** best-candidate sampling. It tries 18 random spots and keeps the one farthest from existing mines, with vertical distance weighted more and a bonus for emptier depth bands. That keeps mines spread out at scattered heights. It also avoids dropping straight onto you or into rocks.
- **Fish:** they steer around mines but still blunder into them when chasing or fleeing.

## Special fish and events
- **Pufferfish** (any species with look `pufferfish`) puff up for about 1.3 seconds when something that could eat them gets close inside a ~45-degree cone in front of their face, judged from the way the model is actually pointing. From behind or the side they don't see you. They can't turn while puffed. Puffed: bigger hitbox, slow, and too spiky to swallow. Biting one stuns you and knocks you back, and predators can't eat them either. They deflate a few seconds after the threat leaves.
- **Cuttlefish** (look `cuttlefish`) squirt an ink cloud when threatened and dart away. Any other fish that touches the cloud dashes off straight left or right for a moment (it can still eat and be eaten). If you swim into it, you shake and get pushed round in small circles for about 2 seconds; you can still steer.
- **Pelicans** (`"pelicans": { "every": [10, 22], "max": 1 }`, open-sky maps only) fly across above the waterline.
  - Each one picks a random spot on the visible water, marks it with a ⚠ and glides down.
  - It then skims the surface for a few body lengths with its pouch in the water, scooping up everything just under the surface (you included).
  - Stay a couple of units deep to be safe.
- **Bubbles:** besides starfish, 1-up, speed, stun and fury, there are three from Feeding Frenzy 2:
  - **bait 🎣 (loony lure):** a metal lure on a line swims out through the nearest side of the map. Every fish bigger than you that is in the map at that moment chases it off and leaves (they can't hurt you on the way). Fish arriving later behave normally.
  - **magic mushroom 🍄:** every fish bigger than you that is in the map shrinks for good (to about 2/3 your size) and becomes food, sharks included. Fish arriving later are normal size. A shrunk apex is worth 300 points.
  - **rampage 💨 (first fury):** the camera locks in place and every fish freezes (dazed stars). Your fish streaks around the screen eating every fish it can eat, plus bubbles and open-oyster pearls, with a little screen shake on each bite, then shoots back to where it picked the bubble up. Whatever is left stays dazed for another 2 seconds. You can't be hurt during the dash. Levels written with the old `vacuum` key still load as `rampage`.
- **Waste barrels** (`"mines": { "kind": "barrel" }`) work like mines but are tossed in from the side in an arc. They splash in, sink, and burst green.
- **Volcanoes** (`"volcanoes": [{ "x": -10, "height": 9 }]`) are solid cones on the seabed with glowing lava streaks and a faint smoke trail, so you can spot them while they're quiet. Every 5–11 seconds one rumbles for about 2 seconds (it shakes, the crater and streaks brighten, and it spits hot puffs, bubbles and embers), then blasts a billowing orange-yellow plume up to `height` for about 1.9 seconds, leaving smoke behind. Anything in the plume is grilled. The trench levels have 3, 4, 5 and 6 volcanoes and no seabed rocks.
- **One hero per map:** reef angelfish, pier snapper, kelp bass, shipwreck lionfish, cave anglerfish, wasteland mutant, canyon tang, trench viperfish, ruins tuna. The generator enforces this, and it refuses levels where the hero also appears as an enemy.
- **Food-chain rule:** each tier has one kind of fish, except that one tier per level may have two. The loader rejects levels that break this.

## Swamp, plastic, and fish affecting fish
- **Mangrove swamp** (`map: "swamp"`): shallow, small and murky (you can't see far). The hero is the catfish, and there are four levels in the Mangrove Delta chapter on the chart. New fish: archerfish and gar (middle), lemon shark and bull shark (sharks).
- **Plastic litter** (`"plastic": 5` = how many pieces): plastic bottles, cans and scraps of plastic drifting about. Any fish that bites one, yours or any other of any size, chokes for about a second (it stops, shakes, and the plastic sticks out of its mouth), then spits it out. Other fish mistake plastic for food now and then and swim over to bite it. See `src/game/hazards/plastic.ts`.
- **Pufferfish** stun any fish that bites them while puffed up, not just you.
- **Cuttlefish ink** clouds other fish: they wobble in small circles and dart sideways, the way your fish does.

## Dark maps and plankton
- **Darkness:** the caves (anglerfish) and the trench (viperfish) are dark (`"darkness": 0.8` in a level, 0 to 1). The scenery lights are turned way down but not off. A light hangs on your fish's glowing lure, and glowing things (plankton, lava, crystals, lanternfish) stay bright. Tune it in `src/game/darkness.ts`.
- **Plankton:** glowing specks drifting in those levels (`"plankton": 30` = how many). Eat them at any size for 5 points, a little growth and a little frenzy; First Fury eats every speck on screen. See `src/game/plankton.ts`.

## Home screen
- **The chart:** the menu is a sea chart of the Frenzy Coast (`src/ui/home.ts`). Each region is a chapter, in route order: Sunny Shallows (reef), Harbor Town (pier), Kelp Coast, Buccaneer Bay (shipwreck), Angler Caverns, The Wasteland, Amethyst Canyon, The Trench, Sunken Ruins. Levels are numbered dots along a ship's course, and the levels in a chapter are spread along that region's part of the route automatically.
- **Using it:** click a dot to see a banner for its map, its fish (smallest to largest; the one you can never eat has a ⚠), its events and your record. Double-click, or press Enter twice on a focused dot, to play.
- **Unlocking:** clearing a level unlocks the next.
- **Stars:** 3 for no lives lost, 2 for one, 1 otherwise. Best scores and stars are saved in this browser's localStorage.
- **Unlock everything:** add `?unlock` (or `?debug`) to the URL.

## The 42-level campaign
- **The table:** `src/levels/campaign.ts`, one short row per level (map, food chain tier by tier, the fish to avoid, events, intro text). The player's fish for each map is in `HEROES`.
- **Derived per level:** `src/levels/buildLevel.ts` computes sizes, speeds, spawn rates, growth needs, world size and seabed layout, so every level follows the same rules.
- **Changing it:** edit the table and reload the page. There's no separate generator step. Broken rules show in the browser console.
## Tuning fish sizes and hitboxes
- **`size` is how big a fish looks, not its length.** It's the radius of a circle with the same side-view area as the fish (body + fins + tail), in world units. A tall angelfish and a pencil-thin herring with the same `size` cover the same screen area, so you can compare numbers directly.
  - Species: `species[].size`.
  - Player: `stages[].size`, one per growth stage.
  - Rule of thumb: at stage k, your size should be bigger than every tier-k fish and smaller than every tier k+1 fish. Leave about 1.3–1.6× between tiers.
  - Long slim fish look bigger than round ones of the same `size`, so the catalog can give a fish a `sizeScale` (minnow 0.65, barracuda 0.7, boxfish and catfish 0.8, wrasse, tuna and most sharks 0.85...). The size warnings take it into account, and the campaign makes all tier-1 fish another 20% smaller (`TIER1_SCALE` in `src/levels/buildLevel.ts`).
  - If a level breaks that rule, it still loads, but the console prints size warnings (and the intro shows them with `?debug`).
- **The intro's "Food chain (to scale)" panel** draws your fish at each stage next to what it unlocks, all at true relative size. Use it as a quick visual check.
- **Hitboxes:**
  - Body: a capsule along the fish (fins and tail don't count).
  - Mouth: a circle near the snout. A fish is eaten when its body touches the eater's mouth circle.
  - `player.bite` (default 1.3) scales your mouth circle. Raise it (e.g. 1.6) if eating feels too fussy.
  - Predators use 0.85× their mouth against you, so close calls go your way.
- **Debug tools:** run with `?debug`, then:
  - press **H** in game to draw the hitboxes (cyan/green bodies, yellow mouths, red hazards)
  - call `reefSizes()` in the console for a table of each fish's length and height at size 1
  - `reefCheat.bubble('rampage')`, `reefCheat.win()`, `reefCheat.fish('boxfish', 0, 0)` for quick testing.

## Code map
Open `docs/guide.html` in a browser for an illustrated walkthrough. In short:
- `src/main.ts`: start here (builds levels, creates the game, shows the home screen)
- `src/levels/`: level format and validator, the campaign table, the level builder
- `src/fish/`: the fish catalog and the 3D fish builder (shapes, patterns, fins, extras)
- `src/game/`: the game: `Game.ts` (state and main loop) plus one file per system (player, fish AI, spawning, collisions, camera, hazards, power-ups)
- `src/world/`: the scenery, one file per map in `world/maps/`
- `src/ui/`: home chart, menus, HUD, saved progress
## Next ideas
- Level editor
- Sound
- Spatial hash for collisions (AI is O(n^2); fine for ~80 fish)
- Instanced meshes per species
- Playable-fish changes mid-campaign with story cards

## Winning a level

When the growth bar fills, you lose control: the camera stops, your fish glides to the middle of the screen, and every fish on screen swims out the nearest side (off-screen fish just vanish, and nobody eats anybody). Once the screen is clear, **LEVEL COMPLETE!** shows for a couple of seconds, then the results screen.
