// =============================================================================
// CUSTOM LEVELS: play a level from a JSON file. Three ways in:
//   - the "Load a custom level" button (file picker)
//   - dragging a .json file onto the page
//   - a link ending in #level=<the JSON, base64url-encoded>
// The file is checked by the same validator as the campaign (levels/schema.ts);
// if anything is wrong, the home screen shows exactly what.
// =============================================================================

import { app } from '../app';
import { formatError, parseLevel } from '../levels/schema';
import { $ } from './dom';
import { ensureIcons } from './fishIcons';
import { showHome, showIntro } from './screens';

function playCustom(raw: unknown) {
  try {
    const level = parseLevel(raw);
    ensureIcons([level]);
    showIntro({ level, index: null, start: undefined });
  } catch (e) {
    showHome(undefined, `Invalid level:\n${formatError(e)}`);
  }
}

async function playFile(file: File) {
  try {
    playCustom(JSON.parse(await file.text()));
  } catch (e) {
    showHome(undefined, `Could not read ${file.name}:\n${formatError(e)}`);
  }
}

/** Play the level in the page address (#level=...), if there is one. Returns true if it tried. */
export function loadFromHash() {
  const m = location.hash.match(/^#level=(.+)$/);
  if (!m) return false;
  try {
    const b64 = m[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = new TextDecoder().decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)));
    playCustom(JSON.parse(json));
  } catch (e) {
    showHome(undefined, `Bad #level= link:\n${formatError(e)}`);
  }
  return true;
}

/** Hook up the file picker, drag and drop, and #level= links. */
export function setupCustomLevels() {
  $<HTMLInputElement>('file').addEventListener('change', (e) => {
    const input = e.target as HTMLInputElement;
    const f = input.files?.[0];
    if (f) void playFile(f);
    input.value = '';
  });
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => {
    e.preventDefault();
    const f = e.dataTransfer?.files[0];
    if (f && !app.game.isPlaying) void playFile(f);
  });
  window.addEventListener('hashchange', loadFromHash);
}
