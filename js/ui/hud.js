// js/ui/hud.js : interface fixe (année, personnage, fragments, objectif, pouvoirs, cœurs,
// progression), notifications, cartes du musée et fenêtre de fragment.
import { DATA } from '../generated/assets.js';
import { G } from '../game/context.js';
import { api } from '../game/api.js';
import { state, FRAGMENTS, POWERS } from '../core/state.js';
import { bus } from '../core/bus.js';
import { $, $$, h } from '../core/dom.js';
import { heroUri } from './art.js';
import { POWER_INFO, cooldownLeft, usePower } from '../game/powers.js';
import { markCardRead } from '../game/interactions.js';

const FRAG_LABEL = { intelligence: 'Intelligence', vie: 'Vie', planete: 'Planète', paix: 'Paix', espoir: 'Espoir' };
const FRAG_MEANING = {
  intelligence: 'Connaissance, innovation et développement technologique.',
  vie: 'Recherche scientifique, médecine et protection de la vie humaine.',
  planete: 'Protection de la nature, développement durable et responsabilité collective.',
  paix: 'Coopération, dialogue et solidarité entre les peuples.',
  espoir: 'Progrès collectif, créativité, éducation et confiance dans l’avenir.',
};
export { FRAG_LABEL };

let toastTimer = 0;

export function initHud() {
  // Emplacements de fragments
  const slots = $('#hud-frag-slots');
  FRAGMENTS.forEach((f) => {
    const li = h('li', { class: 'frag-slot', dataset: { frag: f }, title: FRAG_LABEL[f] });
    li.innerHTML = `<svg viewBox="0 0 40 40" aria-hidden="true"><use href="#frag-${f}"/></svg><span class="sr-only">${FRAG_LABEL[f]}</span>`;
    slots.append(li);
  });
  // Boutons de pouvoirs (de vrais <button> : clic ou touche 1-4)
  const pw = $('#hud-powers');
  POWERS.forEach((name) => {
    const t = DATA.texts.powers[name];
    const info = POWER_INFO[name];
    const b = h('button', {
      type: 'button',
      class: 'power',
      dataset: { power: name },
      'aria-label': `${t.name} : ${t.description}${info.key ? ' (touche ' + info.key + ')' : ''}`,
      title: `${t.name} : ${t.description}`,
    });
    b.innerHTML = `<span class="power-icon" aria-hidden="true">${{ ralenti: '⏳', bouclier: '🛡', nettoyage: '♻', apaisement: '☮', double_saut: '⇈' }[name]}</span><span class="power-key" aria-hidden="true">${info.key || '✦'}</span>`;
    b.addEventListener('click', () => {
      usePower(name);
      b.blur();
    });
    pw.append(b);
  });
  // Fermer la carte du musée
  $('#museum-card-popup .popup-close').addEventListener('click', closeCard);
  $('#fragment-popup .popup-close').addEventListener('click', () => closeFragmentPopup());

  bus.on('state', renderHud);
  bus.on('hurt', renderHud);
  bus.on('character', renderHud);
  api.toast = toast;
  api.objective = setObjective;
  api.openCard = openCard;
}

export function setObjective(text) {
  $('#hud-objective-text').textContent = text;
}

export function setYear(label) {
  $('#hud-year').textContent = label;
}

export function renderHud() {
  const p = G.player;
  const future = p.char === 'fils' && state.hasMap;
  $('#hud-char-img').src = heroUri(p.char);
  $('#hud-char-name').textContent = p.char === 'pere' ? 'Pingu (le père)' : 'Le fils';
  const n = future ? 5 : state.fragments.length;
  $('#hud-frag-count').textContent = future ? `CARTE : 5 / 5 · MONDE RESTAURÉ : ${state.restored.length} / 3` : `FRAGMENTS : ${n} / 5`;
  $$('#hud-frag-slots .frag-slot').forEach((s) => s.classList.toggle('is-got', future || state.fragments.includes(s.dataset.frag)));
  $$('#hud-powers .power').forEach((b) => {
    const un = state.powers.includes(b.dataset.power);
    b.classList.toggle('is-unlocked', un);
    b.disabled = !un;
  });
  const hearts = $('#hud-health');
  hearts.innerHTML = '';
  for (let i = 0; i < 3; i++) hearts.append(h('span', { class: 'heart' + (i < p.hearts ? ' is-full' : ''), 'aria-hidden': 'true', text: '♥' }));
  hearts.setAttribute('aria-label', `Énergie : ${p.hearts} sur 3`);
  $('#hud-state').textContent = p.shieldUntil > G.time ? 'Bouclier actif' : G.timeScale < 1 ? 'Ralenti actif' : p.hearts === 1 ? 'Fatigué' : 'En forme';
}

/** Rafraîchissement léger à chaque image : recharges des pouvoirs, état. */
export function tickHud() {
  $$('#hud-powers .power.is-unlocked').forEach((b) => {
    const name = b.dataset.power;
    const cd = POWER_INFO[name].cooldown;
    const left = cooldownLeft(name);
    b.style.setProperty('--cd', cd ? (left / cd).toFixed(3) : 0);
    b.classList.toggle('is-active', (name === 'ralenti' && G.timeScale < 1) || (name === 'bouclier' && G.player.shieldUntil > G.time));
  });
  const st = $('#hud-state');
  const want = G.player.shieldUntil > G.time ? 'Bouclier actif' : G.timeScale < 1 ? 'Ralenti actif' : G.player.hearts === 1 ? 'Fatigué' : 'En forme';
  if (st.textContent !== want) st.textContent = want;
}

export function setProgress(index, total) {
  const pr = $('#hud-progress');
  pr.max = total;
  pr.value = index;
  G.gameEl.style.setProperty('--progress', (index / total).toFixed(3));
}

export function toast(msg, ms = 2600) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('is-visible'), ms);
}

// ---------- Cartes du musée ----------
let cardResolve = null;
export function openCard(id) {
  const c = DATA.cards.find((cc) => cc.id === id);
  if (!c) return Promise.resolve();
  const d = $('#museum-card-popup');
  const fiction = c.confidence === 'fiction';
  d.querySelector('.mc-year').textContent = fiction ? `${c.year} · Salle imaginaire` : String(c.year);
  d.querySelector('.mc-title').textContent = c.title;
  d.querySelector('.mc-text').textContent = c.text;
  d.querySelector('.mc-why').textContent = c.why;
  d.querySelector('.mc-note').textContent = c.note || '';
  d.querySelector('.mc-note').hidden = !c.note;
  const src = d.querySelector('.mc-source');
  src.innerHTML = '';
  if (fiction) src.append('Fiction : ce futur n’existe pas encore. Il est imaginé pour le jeu.');
  else src.append('Source : ', h('a', { href: c.source_url, target: '_blank', rel: 'noopener', text: c.source_name }));
  d.classList.toggle('is-fiction', fiction);
  d.querySelector('.mc-badge').textContent = fiction ? 'Imaginaire' : 'Fait vérifié';
  markCardRead(id);
  G.paused = true;
  G.gameEl.classList.add('is-reading');
  d.show();
  d.querySelector('.popup-close').focus();
  return new Promise((r) => (cardResolve = r));
}

export function closeCard() {
  const d = $('#museum-card-popup');
  if (!d.open) return;
  d.close();
  G.paused = false;
  G.gameEl.classList.remove('is-reading');
  document.activeElement && document.activeElement.blur();
  if (cardResolve) {
    const r = cardResolve;
    cardResolve = null;
    r();
  }
}

// ---------- Fragment collecté ----------
let fragResolve = null;
export function showFragmentPopup(frag, powerName, zoneCards) {
  const d = $('#fragment-popup');
  const t = DATA.texts.powers[powerName];
  d.querySelector('.fp-icon').innerHTML = `<svg viewBox="0 0 40 40" aria-hidden="true"><use href="#frag-${frag}"/></svg>`;
  d.querySelector('.fp-title').textContent = `Fragment ${FRAG_LABEL[frag].toUpperCase()}`;
  d.querySelector('.fp-meaning').textContent = FRAG_MEANING[frag];
  d.querySelector('.fp-power').textContent = `Pouvoir débloqué : ${t.name}. ${t.description}${POWER_INFO[powerName].key ? ' (touche ' + POWER_INFO[powerName].key + ')' : ''}`;
  const list = d.querySelector('.fp-cards');
  list.innerHTML = '';
  zoneCards.forEach((c) => {
    const b = h('button', { type: 'button', class: 'fp-card' }, h('span', { text: String(c.year) }), ' ', c.title);
    b.addEventListener('click', async () => {
      d.close();
      await openCard(c.id);
      d.show();
      G.paused = true;
    });
    list.append(h('li', {}, b));
  });
  G.paused = true;
  d.show();
  d.querySelector('.popup-close').focus();
  return new Promise((r) => (fragResolve = r));
}

export function closeFragmentPopup() {
  const d = $('#fragment-popup');
  if (!d.open) return;
  d.close();
  G.paused = false;
  document.activeElement && document.activeElement.blur();
  if (fragResolve) {
    const r = fragResolve;
    fragResolve = null;
    r();
  }
}

export const popupOpen = () => $('#museum-card-popup').open || $('#fragment-popup').open;
export function closePopups() {
  closeCard();
  closeFragmentPopup();
}
