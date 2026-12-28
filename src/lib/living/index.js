/* Living: put data- attributes on ordinary html, then mount(element). From the Living Page kit, with only the parts the lively homepage uses. */
import * as core from "./core.js";
import { cards } from "./cards.js";
import { FORMS } from "./shapes.js";
import { words } from "./words.js";
import { sky } from "./scenes.js";
const PARTS = { cards, act: words };
/* formation(name, fn): a new shape for the cards. part(name, factory): your own scene, used with data-<name>. */
export const formation = (name, fn) => { FORMS[name] = fn; };
export const part = (name, fn) => { PARTS[name] = fn; };
/** @param {HTMLElement} root @param {Record<string, unknown>} options @returns {any} */
export function mount(root, options = {}) {
  if (root.__livingPage) root.__livingPage.destroy();
  const P = core.createPage(root, options); root.__livingPage = P;
  for (const [name, fn] of Object.entries(PARTS)) for (const el of P.all(`[data-${name}]`)) {
    try { const p = fn(P, el); if (p) P.add(p); } catch (e) { console.error("[living] could not start", name, el, e); }
  }
  const s = sky(P); if (s) P.add(s);
  P.step(0.016); P.start(); root.classList.add("is-ready");
  return P;
}
