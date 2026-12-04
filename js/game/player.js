// js/game/player.js : le personnage contrôlé (père Pingu ou son fils), dessiné avec les SVG
// de l'agent A insérés en ligne pour pouvoir changer de pose (idle, marche A/B, saut).
import { SVG } from '../generated/assets.js';
import { G } from './context.js';
import { bus } from '../core/bus.js';
import { sfx } from '../core/audio.js';
import { state } from '../core/state.js';

// Décalage du dessin (64x80, affiché à 120 %) par rapport à la boîte de collision 36x70.
const SPRITE = { w: 77, h: 96 };
const FEET = { pere: 72 / 80, fils: 77 / 80, robot: 72 / 80 };
const NAMES = { pere: 'Pingu, le père', fils: 'Le fils de Pingu' };

export function createPlayer(world) {
  const el = document.createElement('div');
  el.id = 'player';
  el.className = 'actor';
  el.setAttribute('role', 'img');
  world.append(el);
  G.player.el = el;
  return el;
}

export function setCharacter(char) {
  const p = G.player;
  p.char = char;
  p.el.innerHTML = `<div class="actor-sprite">${SVG[char]}</div><div class="actor-shield" aria-hidden="true"></div>`;
  p.el.dataset.char = char;
  p.el.setAttribute('aria-label', NAMES[char] || char);
  G.gameEl.classList.toggle('char-pere', char === 'pere');
  G.gameEl.classList.toggle('char-fils', char === 'fils');
  updateMapHeld();
  bus.emit('character', char);
}

export function updateMapHeld() {
  G.player.el?.classList.toggle('has-map', G.player.char === 'fils' && state.hasMap);
}

let walkT = 0;
export function renderPlayer(dt) {
  const p = G.player;
  if (!p.el) return;
  let pose = 'idle';
  if (p.climbing) {
    walkT += Math.abs(p.vy) > 10 ? dt : 0;
    pose = Math.floor(walkT / 0.16) % 2 ? 'walk-a' : 'walk-b';
  } else if (!p.onGround) pose = 'jump';
  else if (Math.abs(p.vx) > 25) {
    walkT += dt;
    pose = Math.floor(walkT / 0.13) % 2 ? 'walk-a' : 'walk-b';
  }
  if (p.el.dataset.pose !== pose) p.el.dataset.pose = pose;
  const feet = FEET[p.char] || 0.9;
  const sx = p.x + p.w / 2 - SPRITE.w / 2;
  const sy = p.y + p.h - SPRITE.h * feet;
  p.el.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;
  p.el.classList.toggle('face-left', p.facing < 0);
  p.el.classList.toggle('is-hurt', p.invuln > G.time && Math.floor(G.time * 12) % 2 === 0);
  p.el.classList.toggle('is-shielded', p.shieldUntil > G.time);
}

/** Dégât : perte d'un cœur, recul, invulnérabilité courte. */
export function hurtPlayer(fromX) {
  const p = G.player;
  if (p.invuln > G.time || p.shieldUntil > G.time || G.cutscene) return false;
  p.hearts -= 1;
  p.invuln = G.time + 1.2;
  p.vy = -480;
  p.vx = (p.x + p.w / 2 < (fromX ?? p.x) ? -1 : 1) * 320;
  sfx.hurt();
  bus.emit('hurt', p.hearts);
  if (p.hearts <= 0) bus.emit('dead');
  return true;
}

export function placePlayer(x, y) {
  const p = G.player;
  p.x = x;
  p.y = y;
  p.vx = p.vy = 0;
  p.onGround = false;
  p.standOn = null;
  p.climbing = false;
}
