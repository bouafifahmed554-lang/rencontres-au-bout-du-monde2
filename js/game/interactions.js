// js/game/interactions.js : ce que font les balises HTML quand le joueur les touche
// ou appuie sur E à côté : portes <form>, interrupteurs <input type=checkbox>, tiroirs
// <details>, curseurs <input type=range>, listes <select>, murs <textarea>, cartes <article>,
// fragments <span>, liens-portails <a>, dangers, points de sauvegarde, déclencheurs.
import { DATA } from '../generated/assets.js';
import { G } from './context.js';
import { api } from './api.js';
import { colliders, overlaps, markDynamic, refresh, isActive } from '../engine/colliders.js';
import { hit } from '../engine/input.js';
import { hurtPlayer } from './player.js';
import { state, save, addUnique } from '../core/state.js';
import { sfx } from '../core/audio.js';
import { bus } from '../core/bus.js';
import { normalize } from '../core/dom.js';

let promptEl;
let nearest = null;
const fired = new Set();

export function initInteractions(world) {
  promptEl = document.createElement('div');
  promptEl.id = 'prompt';
  promptEl.setAttribute('aria-hidden', 'true');
  world.append(promptEl);
  api.refresh = (el, ms = 900) => {
    refresh(el);
    markDynamic(el, ms);
  };
}

/** Appelé après la construction d'un niveau : branche les événements natifs des contrôles. */
export function wireLevel(zone) {
  fired.clear();
  nearest = null;
  const L = () => G.level;
  const call = (name, el, ev) => {
    const fn = L().handlers && L().handlers[name];
    if (fn) fn(api, el, ev);
  };
  zone.querySelectorAll('input[type=checkbox][data-on]').forEach((el) =>
    el.addEventListener('change', (ev) => {
      sfx.click();
      el.classList.toggle('is-on', el.checked);
      call(el.dataset.on, el, ev);
    })
  );
  zone.querySelectorAll('input[type=range][data-on]').forEach((el) => el.addEventListener('input', (ev) => call(el.dataset.on, el, ev)));
  zone.querySelectorAll('select[data-on]').forEach((el) => el.addEventListener('change', (ev) => call(el.dataset.on, el, ev)));
  zone.querySelectorAll('textarea[data-on]').forEach((el) =>
    el.addEventListener('input', (ev) => {
      call(el.dataset.on, el, ev);
      markDynamic(el, 300);
    })
  );
  zone.querySelectorAll('details').forEach((el) =>
    el.addEventListener('toggle', () => {
      markDynamic(el, 600);
      call(el.dataset.interact + ':toggle', el);
    })
  );
  zone.querySelectorAll('form.g-door').forEach((form) => {
    if (state.flags['open:' + form.dataset.door]) openDoor(form, true);
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      checkDoor(form);
    });
  });
  zone.querySelectorAll('a.g-portal-link').forEach((a) =>
    a.addEventListener('click', (ev) => {
      ev.preventDefault(); // le lien ne quitte pas la page : il téléporte dans le jeu
      usePortal(a);
    })
  );
  zone.querySelectorAll('article.g-museum-card').forEach((a) => a.addEventListener('click', () => api.openCard(a.dataset.card)));
}

// ---------- Portes à énigme ----------
function checkDoor(form) {
  const pz = DATA.puzzles.find((p) => p.id === form.dataset.door);
  const input = form.querySelector('input');
  const ok = pz && pz.answers.some((a) => normalize(a) === normalize(input.value));
  if (ok) {
    input.blur();
    openDoor(form);
    state.flags['open:' + form.dataset.door] = true;
    save();
    api.toast('Porte ouverte !');
    const fn = G.level.handlers && G.level.handlers['door:' + form.dataset.door];
    if (fn) fn(api, form);
  } else {
    sfx.wrong();
    form.classList.remove('is-wrong');
    void form.offsetWidth;
    form.classList.add('is-wrong');
    form.dataset.tries = (Number(form.dataset.tries || 0) + 1).toString();
    if (pz) api.toast('Indice : ' + pz.hint, 4200);
  }
}

export function openDoor(form, instant = false) {
  form.classList.add('is-open');
  form.dataset.solid = 'off';
  delete form.dataset.interact;
  form.querySelectorAll('input,button').forEach((i) => (i.disabled = true));
  if (!instant) sfx.door();
  markDynamic(form, 1200);
}

// ---------- Liens-portails ----------
function usePortal(a) {
  if (a.dataset.locked && !state.flags['unlock:' + a.dataset.id]) {
    sfx.wrong();
    api.toast(a.dataset.locked, 3200);
    return;
  }
  const fn = G.level.handlers && G.level.handlers['portal:' + a.dataset.id];
  if (fn) fn(api, a);
  else api.goto(a.dataset.goto);
}

// ---------- E : action par défaut selon la balise ----------
function defaultAction(el) {
  const tag = el.tagName;
  if (tag === 'FORM') {
    const input = el.querySelector('input');
    input.tabIndex = 0;
    input.focus();
    api.toast('Tape ta réponse puis Entrée (Échap pour revenir).', 3000);
  } else if (tag === 'INPUT' && el.type === 'checkbox') {
    el.checked = !el.checked;
    el.dispatchEvent(new Event('change'));
  } else if (tag === 'INPUT' && el.type === 'range') {
    el.tabIndex = 0;
    el.focus();
    api.toast('← → pour régler (Début = minimum), E pour revenir au jeu.', 3600);
  } else if (tag === 'SELECT') {
    el.tabIndex = 0;
    el.focus();
    api.toast('↑ ↓ pour choisir, E pour revenir au jeu.', 3000);
  } else if (tag === 'TEXTAREA') {
    el.tabIndex = 0;
    el.focus();
    api.toast('Écris pour allonger le mur. Échap pour revenir.', 3000);
  } else if (tag === 'DETAILS') {
    el.open = !el.open;
    sfx.click();
  } else if (tag === 'ARTICLE') {
    api.openCard(el.dataset.card);
  } else if (tag === 'A') {
    usePortal(el);
  }
}

function interact(el) {
  const name = el.dataset.interact;
  const fn = G.level.handlers && G.level.handlers[name];
  // Contrôle de formulaire dont le gestionnaire réagit à sa valeur (data-on) : E lui donne le focus.
  const isValueHandler = el.dataset.on && el.dataset.on === name;
  if (fn && !isValueHandler && !['FORM', 'ARTICLE', 'A'].includes(el.tagName)) fn(api, el);
  else defaultAction(el);
}

// ---------- Boucle : contacts, dangers, invite d'interaction ----------
export function updateInteractions() {
  const p = G.player;
  const busy = G.cutscene || G.paused;
  let best = null;
  let bestD = Infinity;
  // Portée : un peu sur les côtés, davantage vers le haut (cartes du musée accrochées au mur)
  const reach = { x: p.x - 46, y: p.y - 185, w: p.w + 92, h: p.h + 215 };

  for (const c of colliders()) {
    const d = c.el.dataset;
    if (!isActive(c)) continue;

    if (d.hazard !== undefined && d.hazard !== 'off' && !busy) {
      const shielded = p.shieldUntil > G.time;
      if (!shielded && overlaps(p, c, 6)) hurtPlayer(c.x + c.w / 2);
    }
    if (d.trap !== undefined && overlaps(p, c, 4) && !c.el.classList.contains('is-trap')) {
      c.el.classList.add('is-trap'); // la case piégée se révèle quand on tombe au travers
      sfx.wrong();
    }
    if (d.fragment !== undefined && !busy && overlaps(p, c)) {
      api.giveFragment(d.fragment, c.el);
      continue;
    }
    if (d.collect !== undefined && !busy && overlaps(p, c)) {
      const id = d.collect;
      delete c.el.dataset.collect;
      c.el.classList.add('is-collected');
      sfx.collect();
      const fn = G.level.handlers && G.level.handlers['collect:' + id];
      if (fn) fn(api, c.el);
      setTimeout(() => c.el.remove(), 600);
      continue;
    }
    if (d.checkpoint !== undefined && overlaps(p, c) && !c.el.classList.contains('is-on')) {
      api.els('.g-flag.is-on').forEach((f) => f.classList.remove('is-on'));
      c.el.classList.add('is-on');
      const [x, y] = d.checkpoint.split(',').map(Number);
      api.checkpoint(x, y - p.h - 2);
    }
    if (d.trigger !== undefined && !fired.has(c.el) && !busy && overlaps(p, c)) {
      fired.add(c.el);
      const fn = G.level.handlers && G.level.handlers[d.trigger];
      if (fn) fn(api, c.el);
    }
    if (d.interact !== undefined && overlaps(reach, c)) {
      const dist = Math.abs(c.x + c.w / 2 - (p.x + p.w / 2)) + Math.abs(c.y + c.h / 2 - (p.y + p.h / 2)) * 0.5;
      if (dist < bestD) {
        bestD = dist;
        best = c;
      }
    }
  }

  nearest = busy ? null : best;
  if (nearest) {
    const c = nearest;
    promptEl.textContent = `E · ${c.el.dataset.label || 'Interagir'}`;
    promptEl.style.transform = `translate(${(c.x + c.w / 2).toFixed(0)}px, ${(c.y - 34).toFixed(0)}px) translateX(-50%)`;
    promptEl.classList.add('is-visible');
    G.gameEl.dataset.near = c.el.tagName.toLowerCase();
    if (hit('interact')) interact(c.el);
  } else {
    promptEl.classList.remove('is-visible');
    delete G.gameEl.dataset.near;
  }
  bus.emit('near', nearest ? nearest.el : null);
}

export const nearestInteractive = () => (nearest ? nearest.el : null);

export function markCardRead(id) {
  if (addUnique(state.cards, id)) save();
}
