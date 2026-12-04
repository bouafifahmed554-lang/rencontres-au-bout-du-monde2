// js/game/cutscene.js : dialogues (élément <dialog> natif) et outils de mise en scène.
import { DATA } from '../generated/assets.js';
import { G } from './context.js';
import { api } from './api.js';
import { hit } from '../engine/input.js';
import { setCameraFocus } from '../engine/camera.js';
import { sfx } from '../core/audio.js';
import { h, sleep } from '../core/dom.js';
import { heroUri, symbolUri } from '../ui/art.js';

const WHO = {
  fils: { name: 'Le fils de Pingu', face: 'fils' },
  pere: { name: 'Pingu', face: 'pere' },
  robot: { name: 'Robot ancien', face: 'robot' },
  prof: { name: 'Le professeur', face: 'npc-prof' },
  ami1: { name: 'Ami au bonnet', face: 'npc-friend-1' },
  ami2: { name: 'Amie aux lunettes', face: 'npc-friend-2' },
  ami3: { name: 'Ami au casque', face: 'npc-friend-3' },
  herd1: { name: 'Ancien du troupeau', face: 'npc-herd-1' },
  voix: { name: 'Voix mystérieuse', face: null },
};

let dlg, faceEl, nameEl, textEl;
let current = null; // { lines, i, resolve, shownAt, typing }
let robotRevealed = false;

export function initDialog() {
  dlg = document.getElementById('dlg');
  faceEl = dlg.querySelector('.dlg-face');
  nameEl = dlg.querySelector('.dlg-name');
  textEl = dlg.querySelector('.dlg-text');
  dlg.addEventListener('click', advance);
  dlg.addEventListener('cancel', (e) => e.preventDefault());
}

export function setRobotRevealed(v) {
  robotRevealed = v;
}

function faceMarkup(who) {
  const w = WHO[who] || { face: null };
  let src = null;
  if (who === 'robot') src = heroUri('robot', robotRevealed);
  else if (w.face === 'pere' || w.face === 'fils') src = heroUri(w.face);
  else if (w.face) src = symbolUri(w.face);
  return src ? `<img src="${src}" alt="">` : `<span class="dlg-voice" aria-hidden="true">≋</span>`;
}

function show(line) {
  const w = WHO[line.who] || { name: line.who };
  let name = w.name;
  if (line.who === 'robot' && robotRevealed) name = 'Pingu, devenu robot';
  dlg.dataset.who = line.who;
  dlg.dataset.emotion = line.emotion || 'calme';
  faceEl.innerHTML = faceMarkup(line.who);
  nameEl.textContent = name;
  textEl.textContent = '';
  current.full = line.text;
  current.typed = 0;
  current.shownAt = performance.now();
  if (!dlg.open) {
    dlg.show();
    // le <dialog> ne doit pas voler le focus : le clavier reste au jeu (E pour continuer)
    if (document.activeElement && dlg.contains(document.activeElement)) document.activeElement.blur();
    if (document.activeElement === dlg) dlg.blur();
  }
  bumpTalk();
}

let talkT = 0;
function bumpTalk() {
  talkT = 0;
}

function advance() {
  if (!current) return;
  if (current.typed < current.full.length) {
    current.typed = current.full.length;
    textEl.textContent = current.full;
    return;
  }
  if (performance.now() - current.shownAt < 220) return;
  current.i++;
  if (current.i >= current.lines.length) {
    const r = current.resolve;
    current = null;
    dlg.close();
    r();
  } else show(current.lines[current.i]);
}

/** Appelé à chaque image : machine à écrire + passage à la réplique suivante (E / Entrée / tap). */
export function dialogTick(dt) {
  if (!current) return;
  if (current.typed < current.full.length) {
    current.typed = Math.min(current.full.length, current.typed + dt * (G.reduceMotion ? 999 : 55));
    textEl.textContent = current.full.slice(0, Math.floor(current.typed));
    talkT += dt;
    if (talkT > 0.07) {
      talkT = 0;
      sfx.talk();
    }
  }
  if (hit('interact') || hit('jump')) advance();
}

export const dialogOpen = () => !!current;

/** Affiche une scène de dialogues.json (ou un tableau de répliques). Le joueur est figé. */
export function say(scene) {
  const lines = typeof scene === 'string' ? DATA.dialogues[scene] : scene;
  if (!lines || !lines.length) return Promise.resolve();
  return new Promise((resolve) => {
    const prev = G.cutscene;
    G.cutscene = true;
    G.gameEl.classList.add('is-talking');
    current = {
      lines,
      i: 0,
      resolve: () => {
        G.gameEl.classList.remove('is-talking');
        if (!prev) G.cutscene = false;
        resolve();
      },
    };
    show(lines[0]);
  });
}

/** Attente en temps de jeu (suspendue pendant la pause). */
export function wait(ms) {
  return new Promise((resolve) => {
    const end = G.time + ms / 1000;
    const check = () => (G.time >= end ? resolve() : requestAnimationFrame(check));
    requestAnimationFrame(check);
  });
}

/** Fait marcher le joueur jusqu'à x (cinématique). */
export function walkTo(x, speed = 0.7) {
  const p = G.player;
  if (Math.abs(p.x - x) < 4) return Promise.resolve();
  return new Promise((resolve) => {
    G.auto = { dir: x > p.x ? 1 : -1, toX: x, speed, resolve };
  });
}

/** Encadre une séquence scriptée : bandes cinéma, contrôles coupés. */
export async function cinematic(fn) {
  G.cutscene = true;
  G.gameEl.classList.add('is-cutscene');
  try {
    await fn();
  } finally {
    G.auto = null;
    setCameraFocus(null);
    G.gameEl.classList.remove('is-cutscene');
    G.cutscene = false;
  }
}

/** Déplace un élément du monde (PNJ, minibus...) avec une transition CSS. */
export function tweenEl(el, { x, y, ms = 1000, ease = 'ease-in-out' }) {
  if (!el || !el.isConnected) return Promise.resolve(); // niveau changé entre-temps
  return new Promise((resolve) => {
    el.style.transition = `left ${ms}ms ${ease}, top ${ms}ms ${ease}, opacity ${ms}ms`;
    if (x !== undefined) el.style.left = x + 'px';
    if (y !== undefined) el.style.top = y + 'px';
    setTimeout(resolve, G.reduceMotion ? 0 : ms);
  });
}

export function initCutsceneApi() {
  api.say = say;
  api.wait = wait;
  api.walkTo = walkTo;
  api.cinematic = cinematic;
  api.tween = tweenEl;
  api.focusCamera = setCameraFocus;
  api.sleep = sleep;
  api.h = h;
}
