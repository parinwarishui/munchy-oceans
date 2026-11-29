// =============================================================================
// HOME SCREEN: the sea chart with a dot per level along a route, regions
// drawn as islands and landmarks, and the side panel for the chosen level.
// =============================================================================

import type { Level } from '../levels/schema';
import type { MapKind } from '../world/mapStyles';
import { MAPS } from '../world/mapStyles';
import type { Progress } from './progress';

// Home screen: a sea chart of the Frenzy Coast. Each region of the coast is one
// chapter of the campaign; levels are small numbered dots joined by a ship's
// course that runs from the reef out to the open-ocean ruins.

type Pt = [number, number];

interface Region {
  kind: MapKind;
  name: string;
  route: Pt[]; // the course through this chapter's dots
  label: Pt;
  tint: Pt; // centre of the region's water tint
}

const W = 1600;
const H = 1000;

const REGIONS: Region[] = [
  { kind: 'reef', name: 'Sunny Shallows', route: [[130, 880], [280, 922], [440, 885], [472, 770], [425, 680], [322, 650]], label: [300, 975], tint: [320, 790] },
  { kind: 'pier', name: 'Harbor Town', route: [[372, 590], [410, 500], [398, 408], [362, 330], [430, 250]], label: [520, 360], tint: [360, 430] },
  { kind: 'swamp', name: 'Mangrove Delta', route: [[470, 222], [530, 186], [610, 176], [660, 206]], label: [560, 262], tint: [560, 190] },
  { kind: 'kelp', name: 'Kelp Coast', route: [[720, 196], [790, 186], [860, 232]], label: [760, 145], tint: [790, 210] },
  { kind: 'shipwreck', name: 'Buccaneer Bay', route: [[815, 330], [725, 430], [770, 545], [885, 525]], label: [810, 615], tint: [790, 450] },
  { kind: 'cave', name: 'Angler Caverns', route: [[915, 405], [1015, 392], [1125, 325]], label: [1010, 132], tint: [1000, 300] },
  { kind: 'wasteland', name: 'The Wasteland', route: [[1215, 245], [1320, 172], [1460, 190], [1540, 318]], label: [1390, 110], tint: [1400, 260] },
  { kind: 'purple', name: 'Amethyst Canyon', route: [[1450, 432], [1335, 505], [1220, 560], [1150, 660]], label: [1420, 600], tint: [1290, 540] },
  { kind: 'trench', name: 'The Trench', route: [[1080, 735], [990, 800], [935, 885], [1060, 935]], label: [1022, 990], tint: [1010, 840] },
  { kind: 'ruins', name: 'Sunken Ruins', route: [[1250, 790], [1370, 770], [1475, 850], [1420, 940]], label: [1270, 975], tint: [1400, 860] },
];

const LAND = {
  mainland:
    '-900,-900 1100,-900 1020,0 1000,40 930,70 850,60 780,95 700,80 640,110 560,95 480,120 410,105 340,140 290,180 250,240 270,300 225,350 250,420 205,470 230,540 180,600 150,660 90,700 40,720 0,730 -900,780',
  reef: '230,760 262,718 318,705 362,738 370,790 330,830 268,832 232,800',
  cave: '900,230 930,175 990,160 1055,180 1085,235 1060,290 990,310 925,290',
  volcano: '1205,442 1225,400 1250,375 1277,405 1293,445 1250,462',
  factory: '1360,300 1385,255 1440,245 1482,280 1476,335 1420,352 1374,335',
  atoll: '1500,690 1520,665 1555,670 1572,700 1545,727 1510,722',
};

/** Spread n points evenly along a polyline. */
function sample(route: Pt[], n: number): Pt[] {
  const seg: number[] = [];
  let total = 0;
  for (let i = 1; i < route.length; i++) {
    const d = Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]);
    seg.push(d);
    total += d;
  }
  const out: Pt[] = [];
  for (let k = 0; k < n; k++) {
    let t = n === 1 ? total / 2 : (k / (n - 1)) * total;
    let i = 0;
    while (i < seg.length - 1 && t > seg[i]) t -= seg[i++];
    const u = seg[i] ? t / seg[i] : 0;
    out.push([route[i][0] + (route[i + 1][0] - route[i][0]) * u, route[i][1] + (route[i + 1][1] - route[i][1]) * u]);
  }
  return out;
}

/** Smooth curve through points (Catmull-Rom as cubic Béziers). */
function smooth(p: Pt[]) {
  if (p.length < 2) return '';
  let d = `M${p[0][0].toFixed(1)},${p[0][1].toFixed(1)}`;
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] ?? p[i];
    const p1 = p[i];
    const p2 = p[i + 1];
    const p3 = p[i + 2] ?? p2;
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}

const star = (x: number, y: number, r: number, filled: boolean) => {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    pts.push(`${(x + Math.cos(a) * rr).toFixed(1)},${(y + Math.sin(a) * rr).toFixed(1)}`);
  }
  return `<polygon points="${pts.join(' ')}" class="${filled ? 'st-on' : 'st-off'}"/>`;
};

// small chart glyphs for each region (kept faint so the dots read first)
const GLYPHS: Record<MapKind, string> = {
  reef: `<g class="glyph" transform="translate(300 768)">
      <path d="M-4,-8 Q-2,-40 6,-58" class="g-trunk"/><path d="M6,-58 q-26,-6 -40,8 M6,-58 q24,-8 38,6 M6,-58 q-10,-20 -30,-22 M6,-58 q14,-18 32,-16" class="g-palm"/>
      <path d="M150,-10 l6,-18 l5,12 l6,-20 l5,22 l6,-14 l4,18 z" class="g-coral"/></g>`,
  pier: `<g class="glyph" transform="translate(205 420)">
      <rect x="40" y="-6" width="96" height="9" class="g-wood"/>
      <path d="M52,3 v14 M76,3 v14 M100,3 v14 M124,3 v14" class="g-pile"/>
      <path d="M-70,-30 l14,-12 l14,12 v20 h-28 z M-40,-24 l12,-10 l12,10 v16 h-24 z M-74,10 l12,-10 l12,10 v16 h-24 z" class="g-house"/></g>`,
  swamp: `<g class="glyph" transform="translate(640 150)">
      <path d="M0,10 v-22" class="g-trunk"/><path d="M0,0 q-10,4 -14,18 M0,0 q10,4 14,18 M0,-4 q-4,10 -4,22 M0,-4 q4,10 5,22" class="g-root"/>
      <circle cx="-8" cy="-18" r="9" class="g-mangrove"/><circle cx="7" cy="-20" r="10" class="g-mangrove"/><circle cx="0" cy="-28" r="8" class="g-mangrove"/></g>
    <g class="glyph" transform="translate(468 148)"><circle cx="0" cy="-14" r="7" class="g-mangrove"/><circle cx="9" cy="-12" r="6" class="g-mangrove"/><path d="M3,6 v-14 M3,0 q-7,2 -9,10 M3,0 q7,2 9,10" class="g-root"/></g>`,
  kelp: `<g class="glyph" transform="translate(905 175) scale(.8)">
      <path d="M0,40 q-10,-20 0,-40 q10,-20 0,-40 M18,40 q-10,-18 0,-34 q10,-16 0,-30 M-20,40 q10,-16 0,-30 q-10,-14 0,-26" class="g-kelp"/></g>`,
  shipwreck: `<g class="glyph" transform="translate(860 445) rotate(-14)">
      <path d="M-46,0 h92 l-14,18 h-64 z" class="g-wood"/><path d="M-8,0 v-46 M18,0 v-34" class="g-pile"/>
      <path d="M-8,-44 l26,8 l-26,10 z" class="g-sail"/></g>`,
  cave: `<g class="glyph" transform="translate(990 296)"><path d="M-26,8 q0,-34 26,-34 q26,0 26,34 z" class="g-cave"/></g>`,
  purple: `<g class="glyph" transform="translate(1290 650)">
      <path d="M-30,0 v-22 h34 v22 z M10,0 v-36 h22 v36 z" class="g-mesa"/>
      <path d="M-30,-11 h34 M10,-12 h22 M10,-24 h22" class="g-band"/></g>
    <g class="glyph" transform="translate(1250 432)"><path d="M-10,-30 l10,-12 l10,12" class="g-crater"/></g>`,
  ruins: `<g class="glyph" transform="translate(1330 880)">
      <path d="M-24,0 v-34 M-8,0 v-34 M8,0 v-22 M24,0 v-34" class="g-col"/><path d="M-32,-36 h40 M16,-36 h16 M-34,2 h68" class="g-col"/></g>
    <g class="glyph" transform="translate(1536 700)"><path d="M-4,8 v-20 M6,8 v-14" class="g-col"/></g>`,
  wasteland: `<g class="glyph" transform="translate(1425 300)">
      <path d="M-30,10 v-34 h10 v34 M0,10 v-48 h10 v48 M24,10 v-26 h9 v26" class="g-stack"/>
      <circle cx="5" cy="-58" r="9" class="g-smoke"/><circle cx="16" cy="-70" r="12" class="g-smoke"/><circle cx="-25" cy="-34" r="7" class="g-smoke"/></g>
    <g class="glyph" transform="translate(1290 300)"><rect x="-9" y="-12" width="18" height="24" rx="2" class="g-barrel"/><circle cx="0" cy="0" r="5" class="g-tre"/></g>`,
  trench: `<path d="M915,712 L1015,692 L1125,752 L1160,900 L1095,995 L955,995 L890,880 Z" class="g-trench"/>
    <path d="M950,745 L1030,735 L1100,790 L1120,900 L1070,970 L975,970 L925,880 Z" class="g-trench-deep"/>
    <g class="glyph" transform="translate(1115 870)"><path d="M-16,8 l10,-16 h12 l10,16 z" class="g-volcano"/><path d="M0,-8 q-4,-14 2,-26 q5,10 -2,26" class="g-lava"/></g>`,
};

export interface HomeOptions {
  levels: Level[];
  progress: Progress;
  unlockAll: boolean;
  selected: number;
  playerIcon: (lvl: Level) => string;
  renderPanel: (index: number, locked: boolean) => HTMLElement;
  onPlay: (index: number) => void;
  footer: HTMLElement;
}

export function isUnlocked(levels: Level[], progress: Progress, i: number, unlockAll: boolean) {
  return unlockAll || i === 0 || !!progress.done[levels[i - 1]?.name];
}

export function buildHome(root: HTMLElement, o: HomeOptions) {
  const { levels, progress } = o;

  // lay the campaign's chapters onto the chart, in order
  const pts: Pt[] = [];
  let i = 0;
  while (i < levels.length) {
    const kind = levels[i].map;
    let j = i;
    while (j < levels.length && levels[j].map === kind) j++;
    const region = REGIONS.find((r) => r.kind === kind) ?? REGIONS[REGIONS.length - 1];
    for (const p of sample(region.route, j - i)) {
      pts.push(p);
    }
    i = j;
  }

  const unlocked = levels.map((_, k) => isUnlocked(levels, progress, k, o.unlockAll));
  const firstOpen = levels.findIndex((l, k) => unlocked[k] && !progress.done[l.name]);
  const current = firstOpen >= 0 ? firstOpen : levels.length - 1;
  const reached = Math.max(0, unlocked.lastIndexOf(true));
  let selected = Math.min(Math.max(0, o.selected), levels.length - 1);

  const totalStars = levels.reduce((n, l) => n + (progress.done[l.name]?.stars ?? 0), 0);

  // ---- svg chart ----
  const bands = [
    [78, '#1a6c9c'],
    [52, '#2382b0'],
    [30, '#3399bf'],
    [12, '#5cc2cf'],
  ] as const;
  const landPolys = Object.values(LAND);
  const shelves = bands
    .map(
      ([w, c]) =>
        landPolys.map((p) => `<polygon points="${p}" class="shelf-line" stroke-width="${w + 3}"/>`).join('') +
        landPolys.map((p) => `<polygon points="${p}" fill="${c}" stroke="${c}" stroke-width="${w}"/>`).join(''),
    )
    .join('');

  const tints = REGIONS.filter((r) => levels.some((l) => l.map === r.kind))
    .map((r) => `<ellipse cx="${r.tint[0]}" cy="${r.tint[1]}" rx="230" ry="170" fill="url(#tint-${r.kind})"/>`)
    .join('');
  const tintDefs = REGIONS.map(
    (r) => `<radialGradient id="tint-${r.kind}"><stop offset="0" stop-color="${MAPS[r.kind].theme.water}" stop-opacity="${r.kind === 'cave' ? 0.75 : 0.55}"/><stop offset="1" stop-color="${MAPS[r.kind].theme.water}" stop-opacity="0"/></radialGradient>`,
  ).join('');

  const grid: string[] = [];
  for (let x = -1000; x < W + 1000; x += 200) grid.push(`<line x1="${x}" y1="-1000" x2="${x}" y2="${H + 1000}"/>`);
  for (let y = -1000; y < H + 1000; y += 200) grid.push(`<line x1="-1000" y1="${y}" x2="${W + 1000}" y2="${y}"/>`);

  const labels = REGIONS.filter((r) => levels.some((l) => l.map === r.kind))
    .map((r) => `<text x="${r.label[0]}" y="${r.label[1]}" class="region-label">${r.name}</text>`)
    .join('');

  const compass = (() => {
    const cx = 578;
    const cy = 590;
    const arm = (a: number, len: number, w: number, cls: string) => {
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const tip = [cx + ca * len, cy + sa * len];
      const l = [cx + Math.cos(a + Math.PI / 2) * w, cy + Math.sin(a + Math.PI / 2) * w];
      const r = [cx + Math.cos(a - Math.PI / 2) * w, cy + Math.sin(a - Math.PI / 2) * w];
      return `<polygon points="${l.join(',')} ${tip.join(',')} ${cx},${cy}" class="${cls}"/><polygon points="${r.join(',')} ${tip.join(',')} ${cx},${cy}" class="${cls}-dark"/>`;
    };
    let s = `<circle cx="${cx}" cy="${cy}" r="40" class="compass-ring"/>`;
    for (let k = 0; k < 8; k++) s += arm(-Math.PI / 2 + (k * Math.PI) / 4, k % 2 ? 26 : 46, k % 2 ? 5 : 8, 'compass-arm');
    s += `<text x="${cx}" y="${cy - 54}" class="compass-n">N</text>`;
    return `<g class="compass">${s}</g>`;
  })();

  const routeAll = smooth(pts);
  const routeDone = smooth(pts.slice(0, reached + 1));

  const dots = pts
    .map((p, k) => {
      const l = levels[k];
      const rec = progress.done[l.name];
      const state = rec ? 'done' : unlocked[k] ? 'open' : 'locked';
      const stars = rec ? [0, 1, 2].map((s) => star(p[0] - 13 + s * 13, p[1] + 22, 5.5, s < rec.stars)).join('') : '';
      return `<g class="dot ${state}${k === current ? ' current' : ''}" data-i="${k}" tabindex="0" role="button"
          aria-label="Level ${k + 1}: ${l.name}${state === 'locked' ? ' (locked)' : rec ? `, ${rec.stars} stars` : ''}">
        ${k === current ? `<circle cx="${p[0]}" cy="${p[1]}" r="13" class="pulse"/>` : ''}
        <circle cx="${p[0]}" cy="${p[1]}" r="20" class="hit"/>
        <circle cx="${p[0]}" cy="${p[1]}" r="11.5" class="disc"/>
        <text x="${p[0]}" y="${p[1] + 4}" class="num">${k + 1}</text>${stars}</g>`;
    })
    .join('');

  const cur = pts[current];
  const fish = `<g class="you" transform="translate(${cur[0]} ${cur[1] - 30})"><g class="bob"><image href="${o.playerIcon(levels[current])}" x="-26" y="-18" width="52" height="32"/></g></g>`;

  const svg = `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" aria-label="Campaign map">
    <defs>
      <linearGradient id="sea" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1600" y2="1000"><stop offset="0" stop-color="#1b6a99"/><stop offset="0.55" stop-color="#0f4677"/><stop offset="1" stop-color="#0a2648"/></linearGradient>
      ${tintDefs}
    </defs>
    <rect x="-1200" y="-1200" width="${W + 2400}" height="${H + 2400}" fill="#0c3c6a"/>
    <rect x="-1200" y="0" width="${W + 2400}" height="${H + 1200}" fill="url(#sea)"/>
    ${tints}
    <g class="grid">${grid.join('')}</g>
    ${shelves}
    ${landPolys.map((p) => `<polygon points="${p}" class="land"/>`).join('')}
    ${Object.values(GLYPHS).join('')}
    ${compass}
    ${labels}
    <path d="${routeAll}" class="route"/>
    <path d="${routeDone}" class="route-done" pathLength="1"/>
    ${dots}
    ${fish}
  </svg>`;

  // ---- DOM ----
  root.replaceChildren();
  const head = document.createElement('header');
  head.className = 'home-head';
  head.innerHTML = `<h1>Munchy Oceans</h1><p class="home-stars" title="Stars earned">${starSvg()} ${totalStars} of ${levels.length * 3}</p>`;
  const chartWrap = document.createElement('div');
  chartWrap.className = 'chart-wrap';
  chartWrap.innerHTML = svg;
  const panel = document.createElement('aside');
  panel.className = 'home-panel';
  const panelBody = document.createElement('div');
  panelBody.className = 'panel-body';
  panel.append(panelBody, o.footer);
  root.append(chartWrap, head, panel);

  const show = (k: number) => {
    selected = k;
    chartWrap.querySelectorAll('.dot').forEach((d) => d.classList.toggle('selected', Number((d as HTMLElement).dataset.i) === k));
    panelBody.replaceChildren(skinBanner(levels[k].map), o.renderPanel(k, !unlocked[k]));
    const th = MAPS[levels[k].map].theme;
    panel.style.background = `linear-gradient(180deg, ${th.water} 0, ${th.deep} 340px, #0b2f5c 640px)`;
    panelBody.style.setProperty('--skin', th.surface);
  };
  chartWrap.querySelectorAll<SVGGElement>('.dot').forEach((d) => {
    const k = Number(d.dataset.i);
    d.addEventListener('click', () => show(k));
    d.addEventListener('dblclick', () => unlocked[k] && o.onPlay(k));
    d.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (selected === k && unlocked[k]) o.onPlay(k);
        else show(k);
      }
    });
  });
  show(selected);
  // scroll the selected dot into view on narrow screens
  const sel = chartWrap.querySelector<SVGGElement>('.dot.selected');
  sel?.scrollIntoView?.({ block: 'nearest', inline: 'center' });
  return { current };
}

function starSvg() {
  return `<svg viewBox="-10 -10 20 20" width="18" height="18" aria-hidden="true">${star(0, 1, 9, true)}</svg>`;
}

// ---- per-map banner for the level panel ---------------------------------------

const MOTIF: Record<MapKind, string> = {
  reef: `<circle cx="276" cy="14" r="9" fill="#fff6c2"/>
    <path d="M40,96 l8,-30 l6,18 l8,-34 l7,30 l8,-20 l6,36 z" fill="#ff6f91"/><path d="M90,96 q4,-26 20,-30 q-6,16 6,30 z" fill="#ffc75f"/>
    <path d="M210,96 l6,-22 l6,14 l6,-26 l6,22 l6,-14 l4,26 z" fill="#c56cf0"/><ellipse cx="262" cy="94" rx="26" ry="12" fill="#ff9671"/>`,
  pier: `<rect x="0" y="16" width="320" height="7" fill="#5a3f28"/><path d="M30,23 v73 M110,23 v73 M190,23 v73 M270,23 v73" stroke="#4c5838" stroke-width="9"/>
    <path d="M30,23 l80,60 M110,23 l80,60 M190,23 l80,60" stroke="#4c5838" stroke-width="4" opacity=".7"/><path d="M60,0 v16 M240,0 v16" stroke="#6b4f35" stroke-width="3"/>`,
  kelp: `<path d="M30,96 q-12,-30 0,-60 q12,-24 0,-36 M70,96 q12,-34 0,-58 q-10,-20 2,-38 M250,96 q-12,-30 0,-56 q10,-22 -2,-40 M290,96 q10,-24 0,-48" stroke="#3f8a4a" stroke-width="7" fill="none" stroke-linecap="round"/>`,
  swamp: `<path d="M40,26 v40 M40,40 q-16,8 -22,30 M40,40 q14,10 20,30 M40,46 q-6,14 -6,24" stroke="#4a3a2a" stroke-width="4" fill="none"/>
    <circle cx="28" cy="14" r="16" fill="#3f6b2a"/><circle cx="52" cy="10" r="18" fill="#4f7a30"/><circle cx="40" cy="-2" r="14" fill="#5e7f34"/>
    <path d="M250,30 v36 M250,44 q-14,8 -18,26 M250,44 q12,8 18,26" stroke="#4a3a2a" stroke-width="4" fill="none"/><circle cx="242" cy="20" r="14" fill="#2f5a24"/><circle cx="262" cy="18" r="15" fill="#4f7a30"/>
    <ellipse cx="140" cy="27" rx="16" ry="3" fill="#4f7f2a"/><ellipse cx="180" cy="28" rx="11" ry="2.5" fill="#4f7f2a"/>
    <rect x="128" y="62" width="9" height="20" rx="2" fill="#8fd6c8" opacity=".8"/><rect x="129" y="58" width="7" height="5" fill="#d8322a"/>`,
  shipwreck: `<path d="M150,96 l14,-26 h96 l12,26 z" fill="#4f3624"/><path d="M200,70 v-60 M236,70 v-44" stroke="#3a2818" stroke-width="5"/>
    <path d="M200,14 l30,8 l-30,14 z" fill="#d9cfb0"/><rect x="40" y="78" width="30" height="18" fill="#6a4424"/><rect x="40" y="74" width="30" height="6" fill="#ffcc33"/>`,
  cave: `<path d="M0,0 h320 v8 l-12,22 l-10,-22 l-18,30 l-14,-30 l-22,40 l-16,-40 l-30,26 l-14,-26 l-26,34 l-14,-34 l-24,24 l-12,-24 l-20,38 l-16,-38 l-24,28 l-12,-28 l-16,20 z" fill="#1a1622"/>
    <path d="M60,96 l10,-30 l10,30 M80,96 l6,-18 l6,18" fill="#4ff0ff" opacity=".9"/><path d="M240,96 l8,-26 l8,26" fill="#c67bff"/>`,
  purple: `<circle cx="64" cy="18" r="10" fill="#ffd9a0"/>
    <path d="M190,96 v-40 h44 v40 z" fill="#c1440e"/><path d="M190,70 h44 M190,82 h44" stroke="#f2c38b" stroke-width="4"/>
    <path d="M250,96 v-62 h26 v62 z" fill="#e07a3f"/><path d="M250,52 h26 M250,70 h26" stroke="#8c3b1f" stroke-width="4"/>`,
  ruins: `<path d="M40,96 v-50 M64,96 v-50 M88,96 v-30" stroke="#e2dbc2" stroke-width="10"/><path d="M30,44 h68" stroke="#e2dbc2" stroke-width="8"/>
    <path d="M200,96 v-40 a34,34 0 0 1 68,0 v40" fill="none" stroke="#d8d1b8" stroke-width="10"/>`,
  wasteland: `<path d="M20,22 v-14 h8 v14 M44,22 v-20 h8 v20" fill="#3e4034"/><circle cx="50" cy="-2" r="8" fill="#8a8670"/>
    <rect x="200" y="62" width="30" height="34" rx="3" fill="#e6c21a"/><circle cx="215" cy="79" r="8" fill="#1a1a14"/><circle cx="215" cy="79" r="3" fill="#e6c21a"/>
    <ellipse cx="150" cy="94" rx="40" ry="5" fill="#8dff3a" opacity=".85"/><rect x="250" y="70" width="40" height="26" fill="#8a5a2a"/>`,
  trench: `<path d="M120,96 l26,-34 h28 l26,34 z" fill="#2a2228"/><path d="M160,62 q-14,-30 4,-62 q12,30 -4,62" fill="#ff7a1a"/><path d="M160,62 q-6,-20 2,-44 q6,22 -2,44" fill="#ffd24a"/>
    <circle cx="40" cy="30" r="2" fill="#5ff6ff"/><circle cx="80" cy="50" r="2" fill="#9d7aff"/><circle cx="260" cy="24" r="2" fill="#7dffb0"/><circle cx="290" cy="60" r="2" fill="#5ff6ff"/>`,
};

export function skinBanner(kind: MapKind) {
  const st = MAPS[kind];
  const th = st.theme;
  const top = st.openSky ? 26 : 0;
  const sky = st.openSky
    ? `<rect width="320" height="${top}" fill="url(#bsky-${kind})"/><rect y="${top - 1}" width="320" height="3" fill="#fff" opacity=".7"/>`
    : '';
  const el = document.createElement('div');
  el.className = 'skin-banner';
  el.innerHTML = `<svg viewBox="0 0 320 96" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="bsky-${kind}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${th.skyHorizon}"/><stop offset="1" stop-color="${th.skyTop}"/></linearGradient>
      <linearGradient id="bsea-${kind}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${st.openSky ? th.surface : th.water}"/><stop offset=".45" stop-color="${th.water}"/><stop offset="1" stop-color="${th.deep}"/></linearGradient>
    </defs>
    <rect y="${top}" width="320" height="${96 - top}" fill="url(#bsea-${kind})"/>${sky}
    ${MOTIF[kind]}
  </svg>`;
  return el;
}
