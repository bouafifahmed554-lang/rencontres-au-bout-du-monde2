// js/engine/input.js : clavier (QWERTY et AZERTY) + boutons tactiles.
// Les touches du jeu sont ignorées pendant la saisie dans un champ (porte, mur-textarea...).

const down = new Set(); // actions maintenues
const pressed = new Set(); // actions appuyées depuis la dernière lecture

const KEYMAP = {
  arrowleft: 'left', a: 'left', q: 'left',
  arrowright: 'right', d: 'right',
  arrowup: 'up', w: 'up', z: 'up',
  arrowdown: 'down', s: 'down',
  ' ': 'jump',
  e: 'interact', enter: 'interact',
  i: 'inspector',
  p: 'pause', escape: 'pause',
};
const CODEMAP = { Digit1: 'power1', Digit2: 'power2', Digit3: 'power3', Digit4: 'power4', Numpad1: 'power1', Numpad2: 'power2', Numpad3: 'power3', Numpad4: 'power4' };

function isTextField(el) {
  if (!el) return false;
  if (el.tagName === 'TEXTAREA') return true;
  if (el.tagName === 'INPUT') return !['checkbox', 'range', 'button', 'submit'].includes(el.type);
  return el.isContentEditable;
}
function isWidget(el) {
  return el && (el.tagName === 'SELECT' || (el.tagName === 'INPUT' && el.type === 'range'));
}

let enabled = true;
export function setInputEnabled(v) {
  enabled = v;
  if (!v) down.clear();
}

function onKey(e, isDown) {
  const key = e.key.toLowerCase();
  const action = CODEMAP[e.code] || KEYMAP[key];
  if (!action) return;
  const ae = document.activeElement;
  // Focus dans une interface (menus, HUD, réparation du Kernel Panic) : le clavier lui appartient,
  // sauf P/Échap qui gardent leur rôle de pause (hors réparation).
  if (ae && ae.closest && ae.closest('[data-ui]')) {
    if (action === 'pause' && !ae.closest('#panic')) {
      if (isDown && !e.repeat) pressed.add('pause');
      e.preventDefault();
    }
    return;
  }
  // Saisie de texte : seule Échap rend la main au jeu.
  if (isTextField(ae)) {
    if (isDown && key === 'escape') {
      ae.blur();
      e.preventDefault();
    }
    return;
  }
  // Curseur ou liste déroulante actifs : les flèches les règlent ; Échap, E ou Entrée rendent la main.
  if (isWidget(ae)) {
    if (isDown && (key === 'escape' || key === 'e' || key === 'enter')) {
      ae.blur();
      e.preventDefault();
    }
    return;
  }
  // Un bouton du HUD a le focus : Entrée/Espace l'activent normalement.
  if (ae && ae.tagName === 'BUTTON' && (key === 'enter' || key === ' ')) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  e.preventDefault();
  if (isDown) {
    if (!down.has(action) && !e.repeat) pressed.add(action);
    down.add(action);
  } else down.delete(action);
}

export function initInput() {
  window.addEventListener('keydown', (e) => onKey(e, true));
  window.addEventListener('keyup', (e) => onKey(e, false));
  window.addEventListener('blur', () => down.clear());
  // Boutons tactiles : <button data-action="left">
  document.querySelectorAll('#touch-controls [data-action]').forEach((btn) => {
    const a = btn.dataset.action;
    const on = (ev) => {
      ev.preventDefault();
      if (!down.has(a)) pressed.add(a);
      down.add(a);
      btn.classList.add('is-on');
    };
    const off = (ev) => {
      ev.preventDefault();
      down.delete(a);
      btn.classList.remove('is-on');
    };
    btn.addEventListener('pointerdown', on);
    btn.addEventListener('pointerup', off);
    btn.addEventListener('pointercancel', off);
    btn.addEventListener('pointerleave', off);
    btn.addEventListener('contextmenu', (ev) => ev.preventDefault());
  });
}

/** Action maintenue (déplacement). */
export const held = (a) => enabled && down.has(a);
/** Action appuyée une fois (consommée à la lecture). */
export function hit(a) {
  if (!pressed.has(a)) return false;
  pressed.delete(a);
  return enabled || a === 'pause' || a === 'interact';
}
/** Vide les appuis non lus (appelé une fois par image). */
export function flushPressed() {
  pressed.clear();
}
/** Simule un appui (tests automatisés, boutons). */
export function press(a) {
  pressed.add(a);
}
export function setHeld(a, v) {
  if (v) down.add(a);
  else down.delete(a);
}
