// =============================================================================
// Tiny helpers for building the menus with plain DOM calls (no framework).
// =============================================================================

/** Find an element in index.html by its id. */
export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

/** Make an element, e.g. el('div', 'card', 'Hello') -> <div class="card">Hello</div> */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}

/** Make a <button> that runs onClick when pressed. */
export function button(label: string, onClick: () => void, cls = '') {
  const b = el('button', cls, label);
  b.addEventListener('click', onClick);
  return b;
}

const overlay = $('overlay');
const card = $('card');

/** Show a card (pause menu, results...) in the middle of the screen. */
export function showCard(...children: HTMLElement[]) {
  card.replaceChildren(...children);
  overlay.classList.remove('hidden');
}

/** Hide the card. */
export function hideOverlay() {
  overlay.classList.add('hidden');
}
