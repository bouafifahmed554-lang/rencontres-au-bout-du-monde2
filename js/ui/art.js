// js/ui/art.js : images autonomes (data URI) tirées des SVG de l'agent A, pour les <img>
// (PNJ, portraits du HUD et des dialogues). Une image data URI est un document isolé :
// pas de collision d'id avec le reste de la page.
import { SVG } from '../generated/assets.js';

const cache = new Map();
const NPC_SHEET = 1; // npc-sheet.svg
const ROBOT_SHEET = 0; // robots-2046.svg

export function svgUri(markup) {
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(markup);
}

/** Image d'un symbole d'une planche SVG (PNJ, robots...). */
export function symbolUri(symbolId, viewBox = '0 0 64 80', sheet = NPC_SHEET) {
  const key = symbolId + viewBox;
  if (!cache.has(key)) {
    const doc = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${SVG.sheets[sheet]}<use href="#${symbolId}"/></svg>`;
    cache.set(key, svgUri(doc));
  }
  return cache.get(key);
}

export const robotUri = (id) => symbolUri(id, '0 0 64 64', ROBOT_SHEET);

/** Portrait d'un héros (pose de repos) : 'pere', 'fils' ou 'robot' (état allumé si on=true). */
export function heroUri(char, on = false) {
  const key = 'hero-' + char + on;
  if (!cache.has(key)) {
    let m = SVG[char];
    // Dans un document isolé, on n'affiche que la pose de repos / l'état voulu.
    const css =
      char === 'robot'
        ? `<style>.state{display:none}.state-${on ? 'on' : 'off'}{display:inline}</style>`
        : `<style>.pose,#fi_map-held{display:none}.pose-idle{display:inline}</style>`;
    m = m.replace(/(<svg[^>]*>)/, `$1${css}`);
    cache.set(key, svgUri(m));
  }
  return cache.get(key);
}
