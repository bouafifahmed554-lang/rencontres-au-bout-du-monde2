// js/game/context.js : état d'exécution partagé (monde, joueur, caméra, niveau en cours).
export const WORLD_H = 720;
export const GROUND_Y = 640; // haut de la dalle de sol (base.css : --ground 80px)

export const G = {
  gameEl: null,
  viewport: null,
  world: null,
  zoneEl: null,
  level: null,
  scale: 1,
  camX: 0,
  viewW: 1280,
  time: 0, // secondes de jeu (hors pause)
  timeScale: 1, // < 1 pendant le ralenti
  running: false,
  paused: false,
  cutscene: false,
  auto: null, // déplacement automatique pendant une cinématique : { dir, toX, resolve }
  reduceMotion: false,
  player: {
    el: null,
    char: 'fils',
    x: 0, y: 0, w: 36, h: 70,
    vx: 0, vy: 0,
    facing: 1,
    onGround: false,
    coyote: 0,
    jumps: 0,
    climbing: false,
    standOn: null,
    dropUntil: 0,
    invuln: 0,
    hearts: 3,
    shieldUntil: 0,
    frozen: false,
  },
};
