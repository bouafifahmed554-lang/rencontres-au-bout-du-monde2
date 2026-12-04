// js/game/inspector.js : mode inspecteur (touche I). Révèle les balises HTML qui forment le
// niveau, les passages secrets et les cases piégées, et explique la balise la plus proche.
import { DATA } from '../generated/assets.js';
import { G } from './context.js';
import { colliders } from '../engine/colliders.js';
import { hit } from '../engine/input.js';
import { sfx } from '../core/audio.js';
import { bus } from '../core/bus.js';

let tip;
let on = false;

export function initInspector() {
  tip = document.getElementById('inspector-tip');
}

export function toggleInspector(v = !on) {
  on = v;
  G.gameEl.classList.toggle('is-inspector', on);
  sfx.click();
  bus.emit('inspector', on);
  if (!on) tip.hidden = true;
}

export const inspectorOn = () => on;

function tagKey(el) {
  const t = el.tagName.toLowerCase();
  if (t === 'input') return el.type === 'range' ? 'range' : el.type === 'checkbox' ? 'checkbox' : 'input';
  if (t === 'td') return 'table';
  if (el.closest('h1')) return 'h1';
  if (t === 'span' && el.closest('.g-title')) return 'h1';
  if (t === 'li' && el.closest('.g-ladder')) return 'ul';
  if (t === 'use' || t === 'svg') return 'svg';
  return t;
}

function labelOf(el) {
  const k = tagKey(el);
  if (k === 'range') return '<input type="range">';
  if (k === 'checkbox') return '<input type="checkbox">';
  if (k === 'table') return '<table> <td>';
  return `<${k === 'svg' ? 'svg' : el.tagName.toLowerCase()}>`;
}

export function updateInspector() {
  if (hit('inspector') && !G.cutscene) toggleInspector();
  if (!on) return;
  // Balise la plus proche du joueur : son rôle dans le jeu (texts.json > inspector)
  const p = G.player;
  let best = null;
  let bd = 260;
  for (const c of colliders()) {
    if (!c.visible || c.el.dataset.trigger !== undefined || c.el.dataset.checkpoint !== undefined) continue;
    const dx = Math.max(c.x - (p.x + p.w), 0, p.x - (c.x + c.w));
    const dy = Math.max(c.y - (p.y + p.h), 0, p.y - (c.y + c.h));
    const d = dx + dy;
    if (d < bd && c.el !== p.standOn?.el) {
      bd = d;
      best = c;
    }
  }
  if (!best && p.standOn) best = p.standOn;
  if (best) {
    const k = tagKey(best.el);
    const text = DATA.texts.inspector[k] || `${labelOf(best.el)} : un élément de la page.`;
    tip.hidden = false;
    tip.innerHTML = `<code>${labelOf(best.el).replace(/</g, '&lt;')}</code> ${text.replace(/^<[^>]+>\s*:\s*/, '').replace(/</g, '&lt;')}`;
  } else tip.hidden = true;
}
