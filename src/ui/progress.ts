// =============================================================================
// SAVED PROGRESS: stars and best scores per level.
// =============================================================================

// Campaign progress, kept in this browser's localStorage. Storage can be
// missing or blocked (private mode, sandboxed previews), so every access is
// guarded and the game still works without it; progress just isn't kept.

export interface LevelRecord {
  best: number; // best score
  stars: number; // 1 = cleared, 2 = cleared losing at most one life, 3 = no lives lost
}

export interface Progress {
  done: Record<string, LevelRecord>; // keyed by level name
}

const KEY = 'munchy-oceans-progress-v1';

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw) as Progress;
      if (p && typeof p.done === 'object') return p;
    }
  } catch {
    /* storage unavailable */
  }
  return { done: {} };
}

export function saveProgress(p: Progress) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* storage unavailable */
  }
}

export function starsFor(deaths: number) {
  return deaths === 0 ? 3 : deaths === 1 ? 2 : 1;
}

/** Store a cleared level. Returns whether it beat the previous best score. */
export function recordWin(p: Progress, name: string, score: number, deaths: number) {
  const prev = p.done[name];
  const stars = starsFor(deaths);
  const newBest = !!prev && score > prev.best;
  p.done[name] = { best: Math.max(prev?.best ?? 0, score), stars: Math.max(prev?.stars ?? 0, stars) };
  saveProgress(p);
  return { stars, newBest };
}
