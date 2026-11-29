// =============================================================================
// Fish pictures for the menus and the HUD. Each fish appearance is rendered
// once into a small PNG (see fish/icons.ts) and kept in `icons`.
// =============================================================================

import { fishLook, lookKey, type FishName } from '../fish/catalog';
import { renderIcons, type FishIcon } from '../fish/icons';
import { lookMetrics } from '../fish/model';
import type { Palette } from '../fish/types';
import type { Level } from '../levels/schema';
import { el } from './dom';

/** Which fish to draw: a catalog name plus an optional palette and colour overrides. */
export interface FishPick {
  look: FishName;
  palette?: string;
  colors?: Partial<Palette>;
}

/** All rendered icons, by look key. */
export const icons = new Map<string, FishIcon>();

/** Render icons for every fish appearing in these levels (skips ones already made). */
export function ensureIcons(levels: Level[]) {
  const want: { key: string; look: ReturnType<typeof fishLook> }[] = [];
  const add = (f: FishPick) => {
    const key = lookKey(f.look, f.palette, f.colors);
    if (!icons.has(key) && !want.some((w) => w.key === key)) want.push({ key, look: fishLook(f.look, f.palette, f.colors) });
  };
  add({ look: 'golden' });
  for (const l of levels) {
    add(l.player);
    for (const s of l.species) add(s);
  }
  if (want.length) for (const [k, v] of renderIcons(want)) icons.set(k, v);
}

/** An <img> of a fish. */
export function icon(f: FishPick, cls = 'ico') {
  const img = el('img', cls);
  img.src = icons.get(lookKey(f.look, f.palette, f.colors))?.url ?? '';
  return img;
}

/** World width of a fish at this size (for true-to-scale icons). */
export function iconSpan(f: FishPick, size: number) {
  const key = lookKey(f.look, f.palette, f.colors);
  return (icons.get(key)?.span ?? 2) * lookMetrics(key, fishLook(f.look, f.palette, f.colors)).k * size;
}

/** An <img> of a fish drawn to scale: `ppu` pixels per world unit. */
export function scaledIcon(f: FishPick, size: number, ppu: number) {
  const img = icon(f, 'ico scaled');
  img.style.width = `${Math.max(18, iconSpan(f, size) * ppu)}px`;
  img.title = `size ${size}`;
  return img;
}
