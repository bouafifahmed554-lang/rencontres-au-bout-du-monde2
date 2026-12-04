// js/ui/screens.js : écrans (accueil du musée, pause, commandes, collections, défaite,
// victoire), bannière d'époque, plein écran, son et réduction des animations.
import { DATA } from '../generated/assets.js';
import { G } from '../game/context.js';
import { state, hasSave } from '../core/state.js';
import { setMuted, isMuted } from '../core/audio.js';
import { $, $$, h, sleep } from '../core/dom.js';
import { closePopups, popupOpen } from './hud.js';

const ZONE_NAMES = {
  1: '2006 – 2010 · Les débuts d’une nouvelle ère',
  2: '2011 – 2015 · Le monde connecté et les grandes avancées scientifiques',
  3: '2016 – 2019 · Les défis de la planète',
  4: '2020 – 2022 · Pandémie, solidarité et paix',
  5: '2023 – 2026 · L’Humanité à la croisée des chemins',
  6: '2046 · Salle imaginaire du futur',
};

let actions = {};

export function showScreen(id, on = true) {
  const el = $('#' + id);
  el.classList.toggle('is-visible', on);
  el.setAttribute('aria-hidden', on ? 'false' : 'true');
  if (on) {
    el.removeAttribute('inert');
    const f = el.querySelector('[autofocus], button:not([disabled])');
    f && f.focus();
  } else el.setAttribute('inert', '');
}
export const screenVisible = (id) => $('#' + id).classList.contains('is-visible');

export function initScreens(a) {
  actions = a;
  const T = DATA.texts;
  // Textes depuis texts.json (agent B)
  $('#start-title').textContent = T.title;
  $('#start-subtitle').textContent = T.subtitle;
  $('#start-credits').textContent = T.start.credits;
  $('#btn-play').textContent = T.start.play;
  $('#btn-continue').textContent = T.start.continue;
  $('#btn-controls').textContent = T.start.controls;
  $('#pause-title').textContent = T.pause.title;
  $('#btn-resume').textContent = T.pause.resume;
  $('#btn-restart').textContent = T.pause.restart;
  $('#btn-pause-controls').textContent = T.pause.controls;
  $('#btn-quit').textContent = T.pause.quit;
  $('#go-title').textContent = T.game_over.title;
  $('#go-text').textContent = T.game_over.text;
  $('#btn-retry').textContent = T.game_over.retry;
  $('#victory-title').textContent = T.victory.title;
  $('#victory-text').textContent = T.victory.text;
  $('#victory-thanks').textContent = T.victory.thanks;
  $('#btn-replay').textContent = T.victory.replay;
  $('#rotate-hint p').textContent = T.rotate;

  // Commandes
  const kb = $('#controls-keyboard');
  T.controls.keyboard.forEach((c) => kb.append(h('li', {}, h('kbd', { text: c.keys }), ' ', c.action)));
  const tc = $('#controls-touch');
  T.controls.touch.forEach((c) => tc.append(h('li', {}, h('kbd', { text: c.keys }), ' ', c.action)));

  const on = (id, fn) =>
    $(id).addEventListener('click', (e) => {
      e.currentTarget.blur();
      fn();
    });
  on('#btn-play', () => actions.newGame());
  on('#btn-continue', () => actions.continueGame());
  on('#btn-controls', () => openOverlay('screen-controls'));
  on('#btn-collection', () => openCollection());
  on('#btn-resume', () => actions.resume());
  on('#btn-restart', () => actions.restartCheckpoint());
  on('#btn-pause-controls', () => openOverlay('screen-controls'));
  on('#btn-pause-collection', () => openCollection());
  on('#btn-quit', () => actions.quit());
  on('#btn-retry', () => actions.retry());
  on('#btn-replay', () => actions.newGame());
  on('#btn-victory-collection', () => openCollection());
  $$('.btn-back').forEach((b) => b.addEventListener('click', () => closeOverlay(b.closest('.screen').id)));
  on('#btn-pause', () => actions.togglePause());
  on('#btn-inspector', () => actions.toggleInspector());
  on('#btn-fullscreen', toggleFullscreen);
  on('#btn-sound', () => {
    setMuted(!isMuted());
    $('#btn-sound').setAttribute('aria-pressed', String(isMuted()));
    $('#btn-sound').textContent = isMuted() ? '🔇' : '🔊';
  });
  on('#btn-reduce-motion', () => setReduceMotion(!G.reduceMotion));

  // Préférence système : animations réduites par défaut
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  setReduceMotion(mq.matches);

  // Fenêtres : Échap ou E les ferment
  ['#museum-card-popup', '#fragment-popup'].forEach((sel) =>
    $(sel).addEventListener('keydown', (e) => {
      if (e.key === 'Escape' || e.key.toLowerCase() === 'e') {
        e.preventDefault();
        e.stopPropagation();
        closePopups();
      }
    })
  );
  $$('.screen').forEach((s) =>
    s.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && s.dataset.back) {
        e.preventDefault();
        e.stopPropagation();
        closeOverlay(s.id);
      }
    })
  );
  refreshStart();
}

export function refreshStart() {
  $('#btn-continue').hidden = !hasSave();
}

const overlayStack = [];
function openOverlay(id) {
  overlayStack.push(id);
  showScreen(id, true);
}
function closeOverlay(id) {
  showScreen(id, false);
  overlayStack.splice(overlayStack.indexOf(id), 1);
  const below = $$('.screen.is-visible').pop();
  if (below) (below.querySelector('button:not([disabled])') || below).focus();
}

export function setReduceMotion(v) {
  G.reduceMotion = v;
  G.gameEl.classList.toggle('reduce-motion', v);
  const b = $('#btn-reduce-motion');
  b.setAttribute('aria-pressed', String(v));
  b.title = v ? 'Animations réduites (activé)' : 'Réduire les animations';
}

function toggleFullscreen() {
  const d = document;
  if (!d.fullscreenElement) (d.documentElement.requestFullscreen?.() || Promise.resolve()).catch(() => {});
  else d.exitFullscreen?.();
}

/** Salle des collections : toutes les cartes du musée, accessibles sans jouer. */
function openCollection() {
  const box = $('#collection-list');
  box.innerHTML = '';
  for (let z = 1; z <= 6; z++) {
    const cards = DATA.cards.filter((c) => c.zone === z);
    const sec = h('section', { class: 'coll-room' }, h('h3', { text: ZONE_NAMES[z] }));
    const ul = h('ul');
    cards.forEach((c) => {
      const fiction = c.confidence === 'fiction';
      const seen = state.cards.includes(c.id);
      ul.append(
        h(
          'li',
          { class: 'coll-card' + (fiction ? ' is-fiction' : '') + (seen ? ' is-seen' : '') },
          h('p', { class: 'coll-year', text: `${c.year}${fiction ? ' · imaginaire' : ''}${seen ? ' · découverte en jeu ✔' : ''}` }),
          h('h4', { text: c.title }),
          h('p', { text: c.text }),
          h('p', { class: 'coll-why', text: c.why }),
          c.note ? h('p', { class: 'coll-note', text: c.note }) : null,
          fiction ? h('p', { class: 'coll-src', text: 'Fiction imaginée pour le jeu.' }) : h('p', { class: 'coll-src' }, 'Source : ', h('a', { href: c.source_url, target: '_blank', rel: 'noopener', text: c.source_name }))
        )
      );
    });
    sec.append(ul);
    box.append(sec);
  }
  openOverlay('screen-collection');
}

/** Bannière d'époque pendant les voyages dans le temps. */
export async function yearBanner(year, title, ms = 1900) {
  const b = $('#year-banner');
  b.querySelector('.yb-year').textContent = year;
  b.querySelector('.yb-title').textContent = title || '';
  b.classList.add('is-visible');
  await sleep(G.reduceMotion ? 900 : ms);
  b.classList.remove('is-visible');
}

/** Voile de transition (fondu / distorsion temporelle / iris). */
export async function veil(kind = 'fade', on = true) {
  const fx = $('#fx-layer');
  if (on) {
    fx.className = 'fx-' + kind;
    void fx.offsetWidth;
    fx.classList.add('is-on');
    await sleep(G.reduceMotion ? 150 : 650);
  } else {
    fx.classList.remove('is-on');
    await sleep(G.reduceMotion ? 100 : 500);
    fx.className = '';
  }
}

export const anyMenuOpen = () => $$('.screen.is-visible').length > 0 || popupOpen();
