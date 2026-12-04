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
  { kind: 'swamp', name: 'Mangrove Delta', route: [[470, 222], [530, 186], [610, 176], [660, 206]], label: [612, 292], tint: [560, 190] },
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

// ---- the map is a diorama: a slab of sea seen at an angle --------------------
// The chart (an SVG) lies flat on the slab. Landmarks, region names, clouds and
// your fish are little cut-outs that stand upright on it (see .prop in style.css).

const TILT = 28; // degrees the slab leans back (slightly 3D)

// things painted flat on the sea floor of the chart
const GROUND = `
  <path d="M915,712 L1015,692 L1125,752 L1160,900 L1095,995 L955,995 L890,880 Z" class="g-trench"/>
  <path d="M950,745 L1030,735 L1100,790 L1120,900 L1070,970 L975,970 L925,880 Z" class="g-trench-deep"/>
  <g transform="translate(205 420)"><rect x="40" y="-6" width="96" height="9" class="g-wood"/>
    <path d="M52,3 v10 M76,3 v10 M100,3 v10 M124,3 v10" class="g-pile"/></g>
  <g class="g-reefbed" transform="translate(452 772)"><ellipse rx="34" ry="12"/></g>
  <g class="g-kelpbed" transform="translate(890 236)"><ellipse rx="44" ry="20"/></g>`;

/** Upright cut-outs: [x, y] is where it stands on the chart; art is drawn in a w x h box, bottom centre = feet. */
interface Prop {
  x: number;
  y: number;
  w: number;
  h: number;
  art: string;
  cls?: string;
}

const palm = (lean = 1) => `
  <path d="M40,108 q${-6 * lean},-40 ${8 * lean},-80" fill="none" stroke="#7a5a3a" stroke-width="6" stroke-linecap="round"/>
  <g transform="translate(${40 + 8 * lean} 28)" fill="#3f8f45" stroke="#2c6a33" stroke-width="1.5" stroke-linejoin="round">
    <path d="M0,0 q-22,-10 -38,8 q18,-4 38,-8z"/><path d="M0,0 q22,-12 40,6 q-20,-2 -40,-6z"/>
    <path d="M0,0 q-14,-20 -32,-20 q14,8 32,20z"/><path d="M0,0 q12,-22 30,-22 q-12,10 -30,22z"/>
    <path d="M0,0 q-4,14 -18,26 q8,-14 18,-26z"/></g>
  <circle cx="${44 + 8 * lean}" cy="32" r="3.5" fill="#6b4a2a"/>`;

const mangrove = `
  <g fill="none" stroke="#6b5338" stroke-width="3" stroke-linecap="round">
    <path d="M40,40 q-14,8 -22,30 M40,40 q14,8 22,30 M40,44 q-4,12 -8,26 M40,44 q6,12 10,26"/></g>
  <path d="M40,46 v-18" stroke="#5a4632" stroke-width="5"/>
  <g stroke="#2f5a24" stroke-width="1.5"><circle cx="26" cy="22" r="14" fill="#4f7a30"/><circle cx="54" cy="20" r="15" fill="#5e8a36"/><circle cx="40" cy="10" r="12" fill="#3f6b2a"/></g>`;

const PROPS: Prop[] = [
  // Sunny Shallows
  { x: 292, y: 772, w: 96, h: 110, art: palm(1) },
  { x: 318, y: 742, w: 70, h: 84, art: palm(-0.8) },
  { x: 452, y: 772, w: 64, h: 40, art: `
    <path d="M10,40 l6,-22 l5,12 l5,-26 l6,24 l4,-14 l5,26z" fill="#ff6f91" stroke="#c24868" stroke-width="1.2"/>
    <path d="M36,40 q-4,-16 4,-26 q2,10 8,6 q4,-10 10,-4 q-2,14 -6,24z" fill="#ffb347" stroke="#c97f1f" stroke-width="1.2"/>` },
  // Harbor Town
  { x: 140, y: 420, w: 110, h: 64, art: `
    <g stroke="#a4573a" stroke-width="2" stroke-linejoin="round">
      <path d="M6,62 v-28 l18,-16 l18,16 v28z" fill="#f1e9d6"/><path d="M2,36 l22,-20 l22,20" fill="none" stroke="#c45a3c" stroke-width="5"/>
      <path d="M50,62 v-34 l22,-20 l22,20 v34z" fill="#e7f0f4"/><path d="M46,30 l26,-24 l26,24" fill="none" stroke="#3a6fa0" stroke-width="5"/></g>
    <rect x="16" y="44" width="8" height="10" fill="#4a7fa8"/><rect x="66" y="40" width="10" height="10" fill="#ffd36b"/><rect x="66" y="52" width="10" height="10" fill="#7a5a3a"/>` },
  { x: 214, y: 468, w: 40, h: 110, art: `
    <path d="M10,108 l6,-80 h8 l6,80z" fill="#fff"/><path d="M11,94 l1,-14 h16 l1,14z M13,66 l1,-14 h12 l1,14z M15,40 l1,-10 h8 l1,10z" fill="#d8433a"/>
    <rect x="13" y="16" width="14" height="12" fill="#ffe680" stroke="#333" stroke-width="2"/><path d="M11,16 l9,-10 l9,10z" fill="#333"/>
    <path d="M27,22 l14,-6 v12z" fill="#fff6b0" opacity=".8"/>` },
  // Mangrove Delta
  { x: 640, y: 168, w: 80, h: 70, art: mangrove },
  { x: 470, y: 158, w: 80, h: 70, art: mangrove, cls: 'small' },
  // Kelp Coast
  { x: 890, y: 236, w: 70, h: 96, art: `
    <g fill="none" stroke-linecap="round" stroke-width="5"><path d="M18,96 q-12,-24 0,-48 q12,-24 0,-44" stroke="#3f8a4a"/>
      <path d="M36,96 q12,-26 0,-52 q-10,-20 2,-36" stroke="#4aa35a"/><path d="M54,96 q-10,-20 0,-40 q10,-16 0,-30" stroke="#3f8a4a"/></g>
    <g fill="#6cc46b"><ellipse cx="12" cy="58" rx="6" ry="3"/><ellipse cx="44" cy="40" rx="6" ry="3"/><ellipse cx="58" cy="66" rx="5" ry="3"/><ellipse cx="22" cy="26" rx="5" ry="3"/></g>` },
  // Buccaneer Bay
  { x: 860, y: 462, w: 130, h: 116, art: `
    <g transform="rotate(-10 65 100)">
      <path d="M8,84 h112 l-16,26 h-80z" fill="#5c3e26" stroke="#3a2818" stroke-width="2"/><path d="M14,92 h100" stroke="#7a5a3a" stroke-width="3"/>
      <path d="M46,84 v-76 M86,84 v-58" stroke="#3a2818" stroke-width="5"/>
      <path d="M48,14 q26,10 22,30 q-6,10 -22,10z" fill="#e2d6b4" stroke="#a89670"/><path d="M50,56 q22,8 18,22 h-18z" fill="#d6c9a4" stroke="#a89670"/>
      <path d="M88,30 q18,8 14,22 h-14z" fill="#e2d6b4" stroke="#a89670"/><path d="M46,8 l-20,6 l20,6z" fill="#1d1d1d"/></g>
    <path d="M0,112 q20,-8 40,0 t40,0 t40,0 t40,0" fill="none" stroke="#bfe9ff" stroke-width="3" opacity=".7"/>` },
  // Angler Caverns
  { x: 992, y: 292, w: 110, h: 72, art: `
    <path d="M4,72 q4,-50 30,-62 q22,-12 44,0 q26,14 28,62z" fill="#6c6a78" stroke="#4a4856" stroke-width="2"/>
    <path d="M28,72 q2,-36 26,-40 q24,4 26,40z" fill="#160c1e"/><circle cx="54" cy="44" r="3" fill="#fff4a8"/><path d="M54,44 q-4,-12 6,-16" stroke="#fff4a8" fill="none" stroke-width="1.5"/>
    <path d="M16,34 l8,-8 l6,10 M80,22 l10,-6 l4,10" stroke="#8b899a" stroke-width="3" fill="none"/>` },
  // The Wasteland
  { x: 1428, y: 330, w: 130, h: 140, art: `
    <rect x="12" y="92" width="106" height="46" fill="#565947" stroke="#3e4034" stroke-width="2"/>
    <path d="M12,92 l18,-14 l18,14 l18,-14 l18,14 l18,-14 l16,14" fill="#6a6d58" stroke="#3e4034" stroke-width="2"/>
    <rect x="30" y="36" width="12" height="44" fill="#3e4034"/><rect x="70" y="50" width="12" height="30" fill="#3e4034"/>
    <path d="M30,44 h12 M70,58 h12" stroke="#d8433a" stroke-width="4"/>
    <g fill="#9a9680" opacity=".85"><circle cx="36" cy="26" r="9"/><circle cx="46" cy="12" r="11"/><circle cx="78" cy="40" r="7"/><circle cx="86" cy="28" r="9"/></g>
    <rect x="96" y="112" width="14" height="22" rx="2" fill="#e6c21a" stroke="#8a7410"/><circle cx="103" cy="123" r="4" fill="#1a1a14"/>
    <rect x="22" y="110" width="10" height="10" fill="#c8ff3a" opacity=".9"/><rect x="56" y="110" width="10" height="10" fill="#c8ff3a" opacity=".9"/>` },
  // Amethyst Canyon
  { x: 1250, y: 452, w: 80, h: 84, art: `
    <g stroke="#5b2a8f" stroke-width="1.5" stroke-linejoin="round">
      <path d="M18,84 l6,-46 l8,-10 l6,12 l2,44z" fill="#b07cff"/><path d="M38,84 l4,-60 l10,-18 l8,20 l-2,58z" fill="#9a5cf2"/>
      <path d="M58,84 l2,-34 l8,-8 l6,10 l-2,32z" fill="#c9a2ff"/><path d="M42,24 l10,-18 l2,40z" fill="#e3ceff" stroke="none"/></g>` },
  { x: 1292, y: 660, w: 90, h: 64, art: `
    <path d="M6,64 v-34 l8,-6 h22 l6,6 v34z M46,64 v-48 l6,-6 h20 l6,6 v48z" fill="#c1440e" stroke="#8a2f0a" stroke-width="2"/>
    <path d="M6,44 h36 M46,30 h32 M46,46 h32" stroke="#f2c38b" stroke-width="3"/>` },
  // The Trench
  { x: 1112, y: 876, w: 76, h: 110, art: `
    <path d="M4,110 l24,-40 h20 l24,40z" fill="#2a2228" stroke="#16121a" stroke-width="2"/>
    <path d="M38,70 q-10,-26 2,-48 q10,22 -2,48" fill="#ff7a1a"/><path d="M38,70 q-5,-16 1,-32 q6,16 -1,32" fill="#ffd24a"/>
    <g fill="#ff9b4a" opacity=".55"><circle cx="34" cy="16" r="9"/><circle cx="48" cy="6" r="6"/></g>
    <path d="M28,70 l-6,22 M48,70 l8,24" stroke="#ff7a1a" stroke-width="3"/>` },
  // Sunken Ruins
  { x: 1330, y: 884, w: 110, h: 84, art: `
    <path d="M10,22 h60 l-4,-10 h-52z" fill="#e8e1c8" stroke="#a8a084" stroke-width="2"/>
    <g fill="#e2dbc2" stroke="#a8a084" stroke-width="2"><rect x="14" y="22" width="12" height="58"/><rect x="34" y="22" width="12" height="58"/><rect x="54" y="22" width="12" height="58"/>
      <rect x="80" y="44" width="12" height="36"/><path d="M78,44 h16 l-4,-6 h-8z"/></g>
    <path d="M6,82 h98" stroke="#a8a084" stroke-width="4"/>` },
  { x: 1536, y: 706, w: 34, h: 44, art: `<g fill="#e2dbc2" stroke="#a8a084" stroke-width="2"><rect x="4" y="10" width="10" height="32"/><rect x="20" y="20" width="10" height="22"/></g>` },
  // sailboats out on the open sea
  { x: 600, y: 742, w: 56, h: 64, cls: 'boat', art: `
    <path d="M6,50 h44 l-8,12 h-28z" fill="#c45a3c"/><path d="M28,50 v-44" stroke="#5a3f28" stroke-width="3"/>
    <path d="M30,8 l18,38 h-18z" fill="#fff"/><path d="M26,14 l-16,32 h16z" fill="#ffd54a"/>` },
  { x: 1560, y: 980, w: 48, h: 56, cls: 'boat', art: `
    <path d="M4,44 h40 l-6,10 h-28z" fill="#2f6b9a"/><path d="M24,44 v-38" stroke="#5a3f28" stroke-width="3"/><path d="M26,8 l16,32 h-16z" fill="#fff"/>` },
];

const CLOUDS: { x: number; y: number; s: number; z: number }[] = [
  { x: 520, y: 120, s: 1.2, z: 230 },
  { x: 1180, y: 380, s: 0.9, z: 260 },
  { x: 260, y: 560, s: 1, z: 210 },
  { x: 760, y: 820, s: 1.1, z: 240 },
  { x: 1480, y: 520, s: 0.8, z: 280 },
];
const CLOUD_ART = `<svg viewBox="0 0 160 70" width="160" height="70"><g fill="#fff">
  <ellipse cx="44" cy="46" rx="34" ry="20"/><ellipse cx="82" cy="34" rx="36" ry="28"/><ellipse cx="118" cy="48" rx="30" ry="18"/>
  <rect x="20" y="46" width="120" height="20" rx="10"/></g><path d="M20,60 h120" stroke="#d6ecf7" stroke-width="8" stroke-linecap="round"/></svg>`;

/** The front edge of the slab: a cutaway through the water, light at the top, dark below. */
const SLAB_FRONT = `<svg viewBox="0 0 1600 120" preserveAspectRatio="none" width="1600" height="120">
  <defs><linearGradient id="cut" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3fb4d6"/><stop offset=".35" stop-color="#1b6a99"/><stop offset="1" stop-color="#06213f"/></linearGradient></defs>
  <rect width="1600" height="120" fill="url(#cut)"/>
  <path d="M0,0 h1600 v6 q-40,6 -80,0 t-80,0 t-80,0 t-80,0 t-80,0 t-80,0 t-80,0 t-80,0 t-80,0 t-80,0 t-80,0 t-80,0 t-80,0 t-80,0 t-80,0 t-80,0 t-80,0 t-80,0 t-80,0 t-80,0z" fill="#bfeaff" opacity=".7"/>
  <path d="M0,112 q60,-14 120,-6 t140,-4 t160,8 t150,-10 t170,6 t140,-2 t160,8 t150,-8 t170,4 t140,-4 t90,6 v10 h-1600z" fill="#c9a66b"/>
  <path d="M0,116 q80,-6 160,0 t160,0 t160,0 t160,0 t160,0 t160,0 t160,0 t160,0 t160,0 t160,0 v4 h-1600z" fill="#a8844f"/>
  <g fill="#0b3a5e" opacity=".55">
    <path d="M220,52 q14,-8 28,0 q-14,8 -28,0z M246,52 l8,-6 v12z"/><path d="M262,62 q10,-6 20,0 q-10,6 -20,0z M280,62 l6,-4 v8z"/>
    <path d="M760,70 q22,-12 44,0 q-22,12 -44,0z M802,70 l12,-8 v16z"/><path d="M1180,40 q12,-6 24,0 q-12,6 -24,0z M1202,40 l7,-5 v10z"/>
    <path d="M1300,82 q30,-16 70,0 q-30,14 -70,0z M1368,82 l18,-10 v20z"/></g>
  <g fill="#2e7a3a"><path d="M90,112 q-6,-30 4,-56 q4,28 2,56z"/><path d="M104,112 q4,-24 -2,-44 q10,20 8,44z"/><path d="M1460,112 q-6,-26 4,-48 q4,24 2,48z"/></g>
  <g fill="#ff6f91"><path d="M560,112 l4,-14 l4,8 l4,-16 l4,22z"/></g>
</svg>`;

function propHtml(p: Prop) {
  return `<div class="prop${p.cls ? ' ' + p.cls : ''}" style="left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px"><svg viewBox="0 0 ${p.w} ${p.h}" width="${p.w}" height="${p.h}" overflow="visible">${p.art}</svg></div>`;
}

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
    .map((r) => `<div class="prop sign" style="left:${r.label[0]}px;top:${r.label[1]}px">${r.name}</div>`)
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
      const stars = rec ? [0, 1, 2].map((s) => star(p[0] - 15 + s * 15, p[1] + 28, 6.5, s < rec.stars)).join('') : '';
      return `<g class="dot ${state}${k === current ? ' current' : ''}" data-i="${k}" tabindex="0" role="button"
          aria-label="Level ${k + 1}: ${l.name}${state === 'locked' ? ' (locked)' : rec ? `, ${rec.stars} stars` : ''}">
        ${k === current ? `<circle cx="${p[0]}" cy="${p[1]}" r="13" class="pulse"/>` : ''}
        <circle cx="${p[0]}" cy="${p[1]}" r="24" class="hit"/>
        <ellipse cx="${p[0] + 2}" cy="${p[1] + 5}" rx="17" ry="10" class="dot-shadow"/>
        <circle cx="${p[0]}" cy="${p[1]}" r="16" class="disc"/>
        <text x="${p[0]}" y="${p[1] + 5.5}" class="num">${k + 1}</text>${stars}</g>`;
    })
    .join('');

  const cur = pts[current];
  const fish = `<div class="prop you" style="left:${cur[0]}px;top:${cur[1] - 8}px"><img class="bob" src="${o.playerIcon(levels[current])}" alt=""></div>`;
  const clouds = CLOUDS.map(
    (c, k) => `<div class="cloud" style="left:${c.x}px;top:${c.y}px;--z:${c.z}px;--cs:${c.s};animation-delay:${-k * 7}s">${CLOUD_ART}</div>`,
  ).join('');

  const svg = `<svg class="chart" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-label="Campaign map">
    <defs>
      <linearGradient id="sea" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1600" y2="1000"><stop offset="0" stop-color="#1b6a99"/><stop offset="0.55" stop-color="#0f4677"/><stop offset="1" stop-color="#0a2648"/></linearGradient>
      ${tintDefs}
      <linearGradient id="haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfeaf5" stop-opacity=".75"/><stop offset=".22" stop-color="#cfeaf5" stop-opacity="0"/></linearGradient>
    </defs>
    <rect x="-1200" y="-1200" width="${W + 2400}" height="${H + 2400}" fill="#0c3c6a"/>
    <rect x="-1200" y="0" width="${W + 2400}" height="${H + 1200}" fill="url(#sea)"/>
    ${tints}
    <g class="grid">${grid.join('')}</g>
    ${shelves}
    ${landPolys.map((p) => `<polygon points="${p}" class="cliff" transform="translate(0 16)"/><polygon points="${p}" class="cliff-top" transform="translate(0 8)"/>`).join('')}
    ${landPolys.map((p) => `<polygon points="${p}" class="land"/>`).join('')}
    ${landPolys.map((p) => `<polygon points="${p}" class="grass" transform="translate(0 -3)"/>`).join('')}
    ${GROUND}
    ${CLOUDS.map((c) => `<ellipse class="cloud-shadow" cx="${c.x + c.z * 0.25}" cy="${c.y + c.z * 0.55}" rx="${70 * c.s}" ry="${26 * c.s}"/>`).join('')}
    ${compass}
    <path d="${routeAll}" class="route"/>
    <path d="${routeDone}" class="route-done" pathLength="1"/>
    ${dots}
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#haze)" pointer-events="none"/>
  </svg>`;

  const stageHtml = `<div class="chart-stage"><div class="chart-plane" style="--tilt:${TILT}deg">
    ${svg}
    <div class="slab-front">${SLAB_FRONT}</div>
    <div class="props">${PROPS.map(propHtml).join('')}${labels}${fish}${clouds}</div>
  </div></div>`;

  // ---- DOM ----
  root.replaceChildren();
  const head = document.createElement('header');
  head.className = 'home-head';
  head.innerHTML = `<h1>Munchy Oceans</h1><p class="home-stars" title="Stars earned">${starSvg()} ${totalStars} of ${levels.length * 3}</p>`;
  const chartWrap = document.createElement('div');
  chartWrap.className = 'chart-wrap';
  chartWrap.innerHTML = stageHtml;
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
  // size the slab to the space available; on narrow screens it keeps a
  // readable size and scrolls sideways instead
  const stage = chartWrap.querySelector<HTMLElement>('.chart-stage')!;
  const fit = () => {
    const cw = chartWrap.clientWidth;
    const ch = chartWrap.clientHeight;
    const narrow = cw < 700;
    const sc = narrow ? Math.max(0.3, ch / 1260) : Math.min(cw / 2150, ch / 1000);
    stage.style.setProperty('--s', String(sc));
    stage.style.width = narrow ? `${Math.round(2100 * sc)}px` : '';
    if (narrow) chartWrap.scrollLeft = (2100 * sc - 1600 * sc) / 2 + pts[selected][0] * sc - cw / 2;
  };
  fit();
  const holder = root as HTMLElement & { _fit?: ResizeObserver };
  holder._fit?.disconnect();
  holder._fit = new ResizeObserver(fit);
  holder._fit.observe(chartWrap);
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
