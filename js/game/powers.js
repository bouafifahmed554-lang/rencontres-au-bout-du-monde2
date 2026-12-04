// js/game/powers.js : les cinq pouvoirs, un par fragment.
// INTELLIGENCE -> Ralenti · VIE -> Bouclier · PLANÈTE -> Nettoyage · PAIX -> Apaisement
// ESPOIR -> Double saut (passif, géré par la physique).
import { G } from './context.js';
import { api } from './api.js';
import { hit } from '../engine/input.js';
import { colliders } from '../engine/colliders.js';
import { calmAround } from './robots.js';
import { state } from '../core/state.js';
import { sfx } from '../core/audio.js';
import { bus } from '../core/bus.js';

export const POWER_INFO = {
  ralenti: { fragment: 'intelligence', key: '1', cooldown: 9, duration: 5 },
  bouclier: { fragment: 'vie', key: '2', cooldown: 10, duration: 5 },
  nettoyage: { fragment: 'planete', key: '3', cooldown: 2.5, duration: 0 },
  apaisement: { fragment: 'paix', key: '4', cooldown: 3, duration: 0 },
  double_saut: { fragment: 'espoir', key: null, cooldown: 0, duration: 0 },
};

const readyAt = {};
let slowUntil = 0;

export function cooldownLeft(name) {
  return Math.max(0, (readyAt[name] || 0) - G.time);
}

function ring(cls) {
  const p = G.player;
  const el = document.createElement('div');
  el.className = 'fx-ring ' + cls;
  el.style.left = p.x + p.w / 2 + 'px';
  el.style.top = p.y + p.h / 2 + 'px';
  G.world.append(el);
  setTimeout(() => el.remove(), 900);
}

export function usePower(name) {
  if (G.cutscene || G.paused) return false;
  if (!state.powers.includes(name)) {
    api.toast('Pouvoir pas encore débloqué.');
    return false;
  }
  if (name === 'double_saut') {
    api.toast('Double saut : saute une seconde fois en l’air.');
    return false;
  }
  if (cooldownLeft(name) > 0) return false;
  const info = POWER_INFO[name];
  readyAt[name] = G.time + info.cooldown;
  sfx.power();
  if (name === 'ralenti') {
    slowUntil = G.time + info.duration;
    G.timeScale = 0.35;
    G.gameEl.classList.add('is-slowmo');
  } else if (name === 'bouclier') {
    G.player.shieldUntil = G.time + info.duration;
    G.gameEl.classList.add('is-shield');
  } else if (name === 'nettoyage') {
    ring('ring-clean');
    const p = G.player;
    let n = 0;
    for (const c of colliders()) {
      if (c.el.dataset.hazard !== 'pollution' && !c.el.classList.contains('hz-pollution')) continue;
      if (c.el.classList.contains('is-clean')) continue;
      const dx = c.x + c.w / 2 - (p.x + p.w / 2);
      const near = Math.abs(dx) < 260 + c.w / 2 && Math.abs(c.y + c.h / 2 - (p.y + p.h / 2)) < 260;
      if (!near) continue;
      c.el.classList.add('is-clean');
      c.el.dataset.hazard = 'off';
      n++;
      const fn = G.level.handlers && G.level.handlers['clean'];
      if (fn) fn(api, c.el);
    }
    api.toast(n ? `Nettoyage : ${n} zone${n > 1 ? 's' : ''} assainie${n > 1 ? 's' : ''}.` : 'Rien à nettoyer ici.');
  } else if (name === 'apaisement') {
    ring('ring-calm');
    const n = calmAround(300);
    api.toast(n ? `Apaisement : ${n} robot${n > 1 ? 's' : ''} calmé${n > 1 ? 's' : ''}.` : 'Aucun robot agité à proximité.');
  }
  bus.emit('power-used', name);
  return true;
}

export function updatePowers() {
  if (hit('power1')) usePower('ralenti');
  if (hit('power2')) usePower('bouclier');
  if (hit('power3')) usePower('nettoyage');
  if (hit('power4')) usePower('apaisement');
  if (slowUntil && G.time > slowUntil) {
    slowUntil = 0;
    G.timeScale = 1;
    G.gameEl.classList.remove('is-slowmo');
  }
  if (G.gameEl.classList.contains('is-shield') && G.player.shieldUntil <= G.time) G.gameEl.classList.remove('is-shield');
}

export function resetPowers() {
  slowUntil = 0;
  G.timeScale = 1;
  G.player.shieldUntil = 0;
  G.gameEl.classList.remove('is-slowmo', 'is-shield');
}
