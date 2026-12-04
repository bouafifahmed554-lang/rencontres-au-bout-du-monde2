// js/game/api.js : interface commune offerte aux niveaux (dialogues, portes, fragments...).
// Les modules remplissent cet objet à l'initialisation : cela évite les imports circulaires
// entre le gestionnaire de niveaux, les interactions et les cinématiques.
import { G } from './context.js';

export const api = {
  G,
  /** Élément du niveau courant par son data-id. */
  el(id) {
    return G.zoneEl ? G.zoneEl.querySelector(`[data-id="${id}"]`) : null;
  },
  els(sel) {
    return G.zoneEl ? [...G.zoneEl.querySelectorAll(sel)] : [];
  },
  get player() {
    return G.player;
  },
  // Remplis par les autres modules :
  say: null, // (sceneId | lignes) => Promise
  wait: null,
  walkTo: null,
  cinematic: null,
  toast: null,
  objective: null,
  openCard: null,
  giveFragment: null,
  unlockPower: null,
  addClue: null,
  restore: null,
  goto: null,
  checkpoint: null,
  fx: null,
  focusCamera: null,
  refresh: null,
  save: null,
};
