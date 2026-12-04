// js/engine/colliders.js : les collisions viennent des VRAIS éléments HTML du niveau.
// Chaque élément de gameplay est mesuré avec getBoundingClientRect(), puis converti en
// coordonnées du monde (le monde est mis à l'échelle et décalé par la caméra).
// Les mesures sont mises en cache : on ne relit que les éléments marqués comme dynamiques
// (plateformes mobiles, portes qui coulissent, ponts qui se remplissent, robots...).

const ROLE_SELECTOR = '[data-solid],[data-hazard],[data-climb],[data-fragment],[data-collect],[data-trigger],[data-interact],[data-checkpoint],[data-bounce],[data-robot],[data-trap],[data-blink]';

let world = null;
let scaleRef = () => 1;
let list = [];
const byEl = new Map();
const dynamicUntil = new Map(); // el -> horodatage de fin (Infinity = toujours)

export function initColliders(worldEl, getScale) {
  world = worldEl;
  scaleRef = getScale;
}

/** Mesure un élément en coordonnées du monde. */
function measure(c, wr, s) {
  const r = c.el.getBoundingClientRect();
  const nx = (r.left - wr.left) / s;
  const ny = (r.top - wr.top) / s;
  c.dx = c.measured ? nx - c.x : 0;
  c.dy = c.measured ? ny - c.y : 0;
  c.measured = true;
  c.x = nx;
  c.y = ny;
  c.w = r.width / s;
  c.h = r.height / s;
  // <progress> : seule la partie remplie porte le joueur.
  if (c.el.tagName === 'PROGRESS') c.w *= (c.el.value || 0) / (c.el.max || 1);
  c.visible = r.width > 0 && r.height > 0;
}

/** Recense tous les éléments de gameplay d'une zone. */
export function scan(root) {
  list = [];
  byEl.clear();
  dynamicUntil.clear();
  root.querySelectorAll(ROLE_SELECTOR).forEach((el) => {
    const c = { el, x: 0, y: 0, w: 0, h: 0, visible: true };
    list.push(c);
    byEl.set(el, c);
    if (el.dataset.dynamic !== undefined) dynamicUntil.set(el, Infinity);
  });
  refreshAll();
  return list;
}

/** Ajoute un élément créé après le chargement du niveau. */
export function track(el, dynamic = false) {
  if (byEl.has(el)) return byEl.get(el);
  const c = { el, x: 0, y: 0, w: 0, h: 0, visible: true };
  list.push(c);
  byEl.set(el, c);
  if (dynamic) dynamicUntil.set(el, Infinity);
  refresh(el);
  return c;
}

export function untrack(el) {
  const c = byEl.get(el);
  if (!c) return;
  list.splice(list.indexOf(c), 1);
  byEl.delete(el);
  dynamicUntil.delete(el);
}

export function refreshAll() {
  if (!world) return;
  const wr = world.getBoundingClientRect();
  const s = scaleRef();
  list.forEach((c) => {
    c.measured = false; // un recalcul global (redimensionnement) ne doit pas créer de faux déplacement
    measure(c, wr, s);
  });
}

export function refresh(el) {
  const c = byEl.get(el);
  if (!c || !world) return;
  measure(c, world.getBoundingClientRect(), scaleRef());
}

/** Relit pendant `ms` millisecondes un élément qui bouge (transition CSS, ouverture...). */
export function markDynamic(el, ms = 1000) {
  const end = ms === Infinity ? Infinity : performance.now() + ms;
  dynamicUntil.set(el, Math.max(dynamicUntil.get(el) || 0, end));
}

export function refreshDynamic() {
  for (const c of list) c.dx = c.dy = 0; // un élément immobile ne transporte pas le joueur
  if (!dynamicUntil.size || !world) return;
  const now = performance.now();
  const wr = world.getBoundingClientRect();
  const s = scaleRef();
  for (const [el, end] of dynamicUntil) {
    const c = byEl.get(el);
    if (c) measure(c, wr, s);
    if (end < now) dynamicUntil.delete(el);
  }
}

export const colliders = () => list;
/** Actif = mesurable et non masqué (la classe .is-hidden est relue à chaque appel). */
export const isActive = (c) => c.visible && !c.el.classList.contains('is-hidden');
export const colliderOf = (el) => byEl.get(el);

/** Type de solidité : 'full', 'top' (traversable par en dessous) ou null. */
export function solidity(c) {
  const v = c.el.dataset.solid;
  if (v === undefined || v === 'off' || !isActive(c)) return null;
  return v === 'top' ? 'top' : 'full';
}

export function overlaps(a, b, pad = 0) {
  return a.x < b.x + b.w - pad && a.x + a.w > b.x + pad && a.y < b.y + b.h - pad && a.y + a.h > b.y + pad;
}
