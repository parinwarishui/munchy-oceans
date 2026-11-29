// =============================================================================
// SCREENS: the home chart, level intro, pause menu and results card.
// They read and change the shared state in app.ts.
// =============================================================================

import { app, DEBUG, type Run } from '../app';
import type { LevelResult } from '../game/types';
import { sizeWarnings, type Level } from '../levels/schema';
import { MAPS } from '../world/mapStyles';
import { $, button, el, hideOverlay, showCard } from './dom';
import { icon, iconSpan, icons, scaledIcon } from './fishIcons';
import { buildHome, isUnlocked } from './home';
import { lookKey } from '../fish/catalog';
import { recordWin, starsFor } from './progress';

const homeEl = $('home');

const HOW_TO = [
  'Steer with the mouse (or touch, or WASD / arrows). Your fish swims toward the cursor.',
  'Eat fish your size or smaller. The growth bar shows which fish unlock at each size; dark ones with ⚠ will eat you.',
  'Fill the bar to grow. Fill it completely to finish the level.',
  'Eat quickly to build the frenzy meter: Feeding Frenzy doubles your points, Double Frenzy triples them.',
  'Oysters open to show a pearl (black pearls are worth five times more). Don’t be inside when they snap shut.',
  'Bubbles: ⭐ points, ❤️ extra life, ⚡ speed, 💫 freezes every fish, 🔥 Feeding Fury (eat anything), 🎣 loony lure (every bigger fish chases it off the map), 🍄 magic mushroom (every bigger fish shrinks for good), 💨 first fury (everything freezes and you dash round eating it all).',
  'Golden herring: catch it to grow a whole size at once.',
  'In the swamp, plastic litter drifts about. Any fish that bites a piece (you included) chokes for a moment and spits it out.',
  'The caves and the trench are dark: your fish’s lure lights the water around you. Glowing plankton drift there; eat them at any size for points and a little growth.',
  'Pufferfish puff up for a moment when they see you coming head-on, and biting a puffed one stuns you. Sneak up from behind or the side.',
  'Cuttlefish squirt a cloud of ink and dart off. Fish that touch the ink scatter left or right; if you swim into it you shake and spin in small circles for a moment.',
  'Pelicans swoop down and skim along the surface, scooping up everything just under it. When you see the ⚠ on the water, get deeper.',
  'Jellyfish stun you. Mines and radioactive waste barrels explode when anything touches them. In the trench, volcanoes bubble before they blast a lava plume that grills anything in it. Sharks and other never-edible fish swim straight across; a ⚠ arrow warns you before one arrives.',
  'Stars: one for clearing a level, two if you lose at most one life, three if you lose none. Esc or P pauses.',
];

function levelFacts(level: Level) {
  const facts: string[] = [`🗺 ${MAPS[level.map].label}`];
  if (level.timeLimit > 0) facts.push(`⏱ ${level.timeLimit}s`);
  if (level.oysters.length) facts.push('🦪 Oysters');
  if (level.golden) facts.push('✨ Golden herring');
  if (level.mines) facts.push(level.mines.kind === 'barrel' ? '☢ Waste barrels' : '💣 Mines');
  if (level.volcanoes.length) facts.push('🌋 Volcanoes');
  if (level.darkness > 0) facts.push('🌑 Dark water');
  if (level.plankton > 0) facts.push('✨ Plankton');
  if (level.plastic > 0) facts.push('🧴 Plastic litter');
  if (level.hazards.some((h) => h.type === 'jelly')) facts.push('🪼 Jellyfish');
  if (level.pelicans) facts.push('🐦 Pelicans');
  if (level.species.some((s) => s.look === 'pufferfish')) facts.push('🐡 Pufferfish');
  if (level.species.some((s) => s.look === 'cuttlefish')) facts.push('🦑 Cuttlefish');
  const wrap = el('div', 'facts');
  for (const f of facts) wrap.append(el('span', 'fact', f));
  return wrap;
}

function showHow() {
  const ul = el('ul');
  for (const t of HOW_TO) ul.append(el('li', '', t));
  const how = el('div', 'how');
  how.append(ul);
  showCard(el('h2', '', 'How to play'), how, button('Close', () => hideOverlay(), 'secondary'));
}

export function showHome(selected?: number, error = '') {
  app.run = null;
  app.game.clear();
  hideOverlay();
  app.hud.setVisible(false);
  homeEl.classList.remove('hidden');

  const footer = el('div', 'panel-foot');
  footer.append(
    button('Load a custom level', () => $<HTMLInputElement>('file').click(), 'link'),
    button('How to play', () => showHow(), 'link'),
  );
  if (error) footer.append(el('pre', 'error', error));

  const firstOpen = app.levels.findIndex((l, i) => isUnlocked(app.levels, app.progress, i, app.unlockAll) && !app.progress.done[l.name]);
  buildHome(homeEl, {
    levels: app.levels,
    progress: app.progress,
    unlockAll: app.unlockAll,
    selected: selected ?? (firstOpen >= 0 ? firstOpen : 0),
    playerIcon: (l) => icons.get(lookKey(l.player.look, l.player.palette, l.player.colors))?.url ?? '',
    footer,
    onPlay: (i) => startRun({ level: app.levels[i], index: i, start: undefined }),
    renderPanel: (i, locked) => {
      const l = app.levels[i];
      const rec = app.progress.done[l.name];
      const box = el('div', 'panel-level');
      const head = el('div', 'panel-head');
      head.append(icon(l.player, 'ico big'));
      const t = el('div');
      t.append(el('p', 'panel-where', `Level ${i + 1}, ${MAPS[l.map].label.toLowerCase()}`), el('h2', '', l.name));
      head.append(t);
      box.append(head);
      if (l.intro) box.append(el('p', 'panel-intro', l.intro));
      box.append(fishRow(l), levelFacts(l));
      const rec2 = el('p', 'panel-record');
      if (rec) {
        rec2.append(el('span', 'stars', '★'.repeat(rec.stars) + '☆'.repeat(3 - rec.stars)), el('span', '', `Best ${rec.best.toLocaleString()}`));
        box.append(rec2);
      }
      if (locked) box.append(el('p', 'panel-locked', `Clear level ${i} to unlock this one.`));
      else box.append(button(rec ? `Play level ${i + 1} again` : `Play level ${i + 1}`, () => startRun({ level: l, index: i, start: undefined }), 'play'));
      return box;
    },
  });
}

/** The level's fish, smallest to largest and drawn to scale; the never-edible one carries a warning sign. */
function fishRow(level: Level) {
  // scale to the edible fish; the big never-edible one is capped so it doesn't swamp the row
  let maxSpan = 0;
  for (const s of level.species) if (s.tier <= level.stages.length) maxSpan = Math.max(maxSpan, iconSpan(s, s.size));
  const ppu = 64 / maxSpan;
  const row = el('div', 'fish-row');
  const sorted = [...level.species].sort((a, b) => a.tier - b.tier || a.size - b.size);
  for (const s of sorted) {
    const img = scaledIcon(s, s.size, ppu);
    img.title = s.name ?? s.id;
    if (s.tier > level.stages.length) img.style.width = `${Math.min(110, parseFloat(img.style.width))}px`;
    if (s.tier > level.stages.length) {
      const wrap = el('span', 'apex');
      wrap.title = `${s.name ?? s.id}: can't be eaten`;
      wrap.append(img);
      row.append(wrap);
    } else row.append(img);
  }
  return row;
}

export function showIntro(r: Run) {
  app.run = r;
  app.game.demo(r.level);
  const head = el('div', 'intro-head');
  head.append(icon(r.level.player, 'ico big'));
  const t = el('div');
  t.append(el('div', 'kicker', r.index !== null ? `Level ${r.index + 1} of ${app.levels.length}` : 'Custom level'));
  t.append(el('h2', '', r.level.name));
  head.append(t);
  const parts: HTMLElement[] = [head];
  if (r.level.intro) parts.push(el('p', 'sub', r.level.intro));
  parts.push(fishRow(r.level));
  const warns = sizeWarnings(r.level);
  if (warns.length) {
    console.warn(`[${r.level.name}] size warnings:\n` + warns.join('\n'));
    if (DEBUG) parts.push(el('pre', 'warns', warns.join('\n')));
  }
  parts.push(levelFacts(r.level));
  const btns = el('div', 'buttons row');
  btns.append(button('Start', () => startRun()), button('Map', () => showHome(), 'secondary'));
  parts.push(btns);
  showCard(...parts);
}

export function startRun(r?: Run) {
  if (r) app.run = r;
  if (!app.run) return;
  hideOverlay();
  homeEl.classList.add('hidden');
  app.hud.setup(app.run.level, icons);
  app.game.play(app.run.level, app.run.start);
}

export function showPause() {
  showCard(
    el('h2', '', 'Paused'),
    (() => {
      const b = el('div', 'buttons');
      b.append(
        button('Resume', () => app.game.setPaused(false)),
        button('Restart level', () => startRun(), 'secondary'),
        button('Back to map', () => showHome(app.run?.index ?? undefined), 'secondary'),
      );
      return b;
    })(),
  );
}

export function showResult(r: LevelResult) {
  if (!app.run) return;
  const lvl = app.run.level;
  const parts: HTMLElement[] = [el('h2', r.won ? '' : 'bad', r.won ? 'Level complete!' : r.reason === 'Time up!' ? 'Time up!' : 'Game over')];
  if (r.won) {
    const stars = starsFor(r.deaths);
    let best = false;
    if (app.run.index !== null) best = recordWin(app.progress, lvl.name, r.levelScore, r.deaths).newBest;
    const sl = el('p', 'result-stars', '★'.repeat(stars) + '☆'.repeat(3 - stars));
    sl.setAttribute('aria-label', `${stars} of 3 stars`);
    parts.push(sl);
    if (best && app.run.index !== null) parts.push(el('p', 'sub', 'New best score'));
  }
  const table = el('div', 'tally');
  for (const e of r.eaten) {
    if (!e.count) continue;
    const row = el('div', 'tally-row');
    if (e.id === 'golden') row.append(icon({ look: 'golden' }));
    else {
      const sp = lvl.species.find((s) => s.id === e.id)!;
      row.append(icon(sp));
    }
    row.append(el('span', '', `× ${e.count}`));
    table.append(row);
  }
  if (table.childElementCount) parts.push(el('div', 'section', 'Eaten'), table);
  const lines: [string, string][] = [];
  if (r.pearls) lines.push(['Pearls', String(r.pearls)]);
  if (r.perfectBonus) lines.push(['Perfect (no deaths)', `+${r.perfectBonus}`]);
  if (r.timeBonus) lines.push(['Time bonus', `+${r.timeBonus}`]);
  lines.push(['Score', r.levelScore.toLocaleString()]);
  const dl = el('div', 'stats');
  for (const [k, v] of lines) {
    dl.append(el('span', '', k), el('b', '', v));
  }
  parts.push(dl);

  const btns = el('div', 'buttons row');
  const idx = app.run.index;
  if (r.won && idx !== null && idx < app.levels.length - 1) {
    btns.append(button('Next level', () => startRun({ level: app.levels[idx + 1], index: idx + 1, start: undefined })));
  } else if (r.won && idx !== null) {
    parts.splice(1, 0, el('p', 'sub', 'You finished every level. Top of the food chain!'));
  }
  btns.append(button(r.won ? 'Replay' : 'Try again', () => startRun(), r.won ? 'secondary' : ''));
  const back = idx !== null && r.won && idx < app.levels.length - 1 ? idx + 1 : (idx ?? undefined);
  btns.append(button('Back to map', () => showHome(back), 'secondary'));
  parts.push(btns);
  showCard(...parts);
}
