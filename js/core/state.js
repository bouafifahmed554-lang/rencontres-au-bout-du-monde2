// js/core/state.js : état persistant de la partie + sauvegarde locale (localStorage).
// La sauvegarde fonctionne hors ligne ; si le stockage est indisponible, le jeu continue sans.
import { bus } from './bus.js';

const KEY = 'rabm-save-v1';

export const FRAGMENTS = ['intelligence', 'vie', 'planete', 'paix', 'espoir'];
export const POWERS = ['ralenti', 'bouclier', 'nettoyage', 'apaisement', 'double_saut'];

function fresh() {
  return {
    level: 'museum-in',
    checkpoint: null, // [x, y] dans le niveau courant
    fragments: [], // noms de FRAGMENTS
    powers: [], // noms de POWERS
    hasMap: false,
    clues: [], // indices 1..6 trouvés en 2046
    restored: [], // zones de 2046 restaurées
    cards: [], // ids des cartes du musée lues
    flags: {}, // états de niveau (portes ouvertes, etc.)
  };
}

export const state = fresh();

export function resetState() {
  Object.assign(state, fresh());
  bus.emit('state', state);
}

export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {
    /* stockage indisponible : on ignore */
  }
}

export function hasSave() {
  try {
    return !!localStorage.getItem(KEY);
  } catch (e) {
    return false;
  }
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return false;
    Object.assign(state, fresh(), JSON.parse(raw));
    bus.emit('state', state);
    return true;
  } catch (e) {
    return false;
  }
}

export function clearSave() {
  try {
    localStorage.removeItem(KEY);
  } catch (e) {
    /* ignore */
  }
}

export function addUnique(list, v) {
  if (!list.includes(v)) {
    list.push(v);
    return true;
  }
  return false;
}
