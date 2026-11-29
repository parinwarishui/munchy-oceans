// =============================================================================
// HUD: what you see on top of the game while playing: growth bar with the
// fish you can eat, score, lives, frenzy meter, banners, popups and shark warnings.
// =============================================================================

import type { Level } from '../levels/schema';
import { lookKey } from '../fish/catalog';

export interface HudFrame {
  stage: number; // 0-based
  progress: number; // 0..1 across the whole growth bar
  score: number;
  lives: number;
  frenzy: number; // 0..1 meter
  frenzyLevel: number; // 0 none, 1 feeding frenzy, 2 double frenzy
  timeLeft: number | null;
  effects: string[]; // active power-up labels
}

export interface EdgeWarning {
  side: 'left' | 'right';
  y: number; // screen px
  big: boolean;
}

const h = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', parent?: HTMLElement) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  parent?.append(el);
  return el;
};

export class Hud {
  private root: HTMLElement;
  private fill!: HTMLElement;
  private playerMark!: HTMLImageElement;
  private marks: { tier: number; el: HTMLElement }[] = [];
  private scoreEl!: HTMLElement;
  private livesEl!: HTMLElement;
  private livesImg = '';
  private frenzyFill!: HTMLElement;
  private frenzyLabel!: HTMLElement;
  private timerEl!: HTMLElement;
  private effectsEl!: HTMLElement;
  private lastStage = -1;
  private lastLives = -1;
  private lastScore = -1;
  private popLayer: HTMLElement;
  private bannerEl: HTMLElement;
  private warnPool: HTMLElement[] = [];

  constructor(root: HTMLElement, popLayer: HTMLElement, bannerEl: HTMLElement) {
    this.root = root;
    this.popLayer = popLayer;
    this.bannerEl = bannerEl;
  }

  setVisible(on: boolean) {
    this.root.classList.toggle('hidden', !on);
    if (!on) this.warnings([]);
  }

  setup(level: Level, icons: Map<string, { url: string }>) {
    this.root.replaceChildren();
    this.marks = [];
    this.lastStage = -1;
    this.lastLives = -1;
    this.lastScore = -1;

    const left = h('div', 'hud-left', this.root);
    const title = h('div', 'hud-title', left);
    title.textContent = level.name;

    const growth = h('div', 'growth', left);
    const track = h('div', 'g-track', growth);
    this.fill = h('div', 'g-fill', track);
    const total = level.stages.reduce((n, s) => n + s.need, 0);
    let acc = 0;
    const cum: number[] = [0];
    for (const s of level.stages) {
      acc += s.need;
      cum.push(acc / total);
    }
    for (let i = 1; i < level.stages.length; i++) {
      const t = h('div', 'g-tick', track);
      t.style.left = `${cum[i] * 100}%`;
    }
    const playerKey = lookKey(level.player.look, level.player.palette, level.player.colors);
    this.livesImg = icons.get(playerKey)?.url ?? '';
    this.playerMark = h('img', 'g-player', track);
    this.playerMark.src = this.livesImg;

    // food-chain icons: tier k becomes edible at the start of stage k
    const marks = h('div', 'g-marks', growth);
    let prev = -1;
    let alt = false;
    for (let tier = 1; tier <= level.stages.length; tier++) {
      const kinds = level.species.filter((s) => s.tier === tier);
      if (!kinds.length) continue;
      const m = h('div', 'g-mark', marks);
      m.style.left = `${cum[tier - 1] * 100}%`;
      // markers too close to the previous one drop to a second row
      alt = prev >= 0 && cum[tier - 1] - prev < 0.14 ? !alt : false;
      if (alt) {
        m.classList.add('alt');
        growth.classList.add('has-alt');
      }
      prev = cum[tier - 1];
      const pics = h('div', 'g-pics', m);
      for (const s of kinds.slice(0, 3)) {
        const img = h('img', '', pics);
        img.src = icons.get(lookKey(s.look, s.palette, s.colors))?.url ?? '';
        img.title = s.name ?? s.id;
      }
      const warn = h('div', 'g-warn', m);
      warn.textContent = '⚠';
      this.marks.push({ tier, el: m });
    }
    const flag = h('div', 'g-mark g-finish', marks);
    flag.style.left = '100%';
    flag.textContent = '★';

    const apex = level.species.filter((s) => s.tier > level.stages.length);
    if (apex.length) {
      const box = h('div', 'g-apex', growth);
      for (const s of apex) {
        const img = h('img', '', box);
        img.src = icons.get(lookKey(s.look, s.palette, s.colors))?.url ?? '';
        img.title = `${s.name ?? s.id}: never edible`;
      }
      const w = h('div', 'g-warn', box);
      w.textContent = '⚠';
    }

    const fr = h('div', 'frenzy', left);
    this.frenzyLabel = h('div', 'f-label', fr);
    const ft = h('div', 'f-track', fr);
    this.frenzyFill = h('div', 'f-fill', ft);
    this.effectsEl = h('div', 'effects', left);

    const right = h('div', 'hud-right', this.root);
    this.scoreEl = h('div', 'score', right);
    this.livesEl = h('div', 'lives', right);
    this.timerEl = h('div', 'timer', right);
  }

  update(f: HudFrame) {
    const pct = `${(f.progress * 100).toFixed(2)}%`;
    this.fill.style.width = pct;
    this.playerMark.style.left = pct;

    if (f.stage !== this.lastStage) {
      for (const m of this.marks) {
        const locked = m.tier > f.stage + 1;
        const wasLocked = m.el.classList.contains('locked');
        m.el.classList.toggle('locked', locked);
        if (wasLocked && !locked && this.lastStage >= 0) {
          m.el.classList.remove('unlock');
          void m.el.offsetWidth;
          m.el.classList.add('unlock');
        }
      }
      this.lastStage = f.stage;
    }
    if (f.score !== this.lastScore) {
      this.scoreEl.textContent = f.score.toLocaleString();
      this.lastScore = f.score;
    }
    if (f.lives !== this.lastLives) {
      this.livesEl.replaceChildren();
      const img = h('img', '', this.livesEl);
      img.src = this.livesImg;
      const n = h('span', '', this.livesEl);
      n.textContent = `× ${Math.max(0, f.lives)}`;
      this.lastLives = f.lives;
    }
    this.frenzyFill.style.width = `${(f.frenzy * 100).toFixed(1)}%`;
    this.frenzyFill.className = `f-fill lvl${f.frenzyLevel}`;
    this.frenzyLabel.textContent = ['FRENZY', 'FEEDING FRENZY ×2', 'DOUBLE FRENZY ×3'][f.frenzyLevel];
    this.frenzyLabel.className = `f-label lvl${f.frenzyLevel}`;
    if (f.timeLeft === null) this.timerEl.textContent = '';
    else {
      const s = Math.max(0, Math.ceil(f.timeLeft));
      this.timerEl.textContent = `⏱ ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
      this.timerEl.classList.toggle('low', s <= 10);
    }
    const eff = f.effects.join('  ');
    if (this.effectsEl.textContent !== eff) this.effectsEl.textContent = eff;
  }

  popup(text: string, x: number, y: number, cls = '') {
    const el = h('div', `pop ${cls}`, this.popLayer);
    el.textContent = text;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.addEventListener('animationend', () => el.remove());
  }

  banner(text: string, cls = '') {
    const el = h('div', `banner-text ${cls}`, this.bannerEl);
    el.textContent = text;
    el.addEventListener('animationend', () => el.remove());
  }

  clearTransient() {
    this.popLayer.replaceChildren();
    this.bannerEl.replaceChildren();
    this.warnings([]);
  }

  warnings(list: EdgeWarning[]) {
    while (this.warnPool.length < list.length) this.warnPool.push(h('div', 'edge-warn', document.body));
    this.warnPool.forEach((el, i) => {
      const w = list[i];
      if (!w) {
        el.style.display = 'none';
        return;
      }
      el.style.display = 'block';
      el.textContent = w.side === 'left' ? '⚠ ◀' : '▶ ⚠';
      el.className = `edge-warn ${w.side}${w.big ? ' big' : ''}`;
      el.style.top = `${w.y}px`;
    });
  }
}
