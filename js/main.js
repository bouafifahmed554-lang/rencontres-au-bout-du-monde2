// js/main.js : démarrage du jeu et boucle principale (requestAnimationFrame, pas fixe).
import { SVG, DATA } from './generated/assets.js';
import { G } from './game/context.js';
import { api } from './game/api.js';
import { initInput, hit, flushPressed, press, setHeld } from './engine/input.js';
import { initColliders, refreshAll, refreshDynamic, colliders } from './engine/colliders.js';
import { stepPlayer } from './engine/physics.js';
import { computeScale, updateCamera } from './engine/camera.js';
import { createPlayer, renderPlayer, hurtPlayer } from './game/player.js';
import { initInteractions, updateInteractions } from './game/interactions.js';
import { updateWorld } from './game/world.js';
import { updateRobots } from './game/robots.js';
import { updatePowers, usePower } from './game/powers.js';
import { initInspector, updateInspector, toggleInspector } from './game/inspector.js';
import { initDialog, dialogTick, dialogOpen, initCutsceneApi, setRobotRevealed } from './game/cutscene.js';
import { buildLevel, gotoLevel, respawn, initLevelApi } from './game/levels.js';
import { state, resetState, loadSave, clearSave, save } from './core/state.js';
import { bus } from './core/bus.js';
import { $ } from './core/dom.js';
import { initHud, tickHud, renderHud, popupOpen, closePopups } from './ui/hud.js';
import { initScreens, showScreen, screenVisible, refreshStart, anyMenuOpen } from './ui/screens.js';

const STEP = 1 / 120;

function injectSprites() {
  const holder = document.getElementById('svg-sprites');
  holder.innerHTML = SVG.sheets.join('\n');
}

// ---------- Pause ----------
function setPaused(v) {
  G.paused = v;
  G.gameEl.classList.toggle('is-paused', v);
  showScreen('screen-pause', v);
}
function togglePause() {
  if (!G.running || G.loading) return;
  if (screenVisible('screen-gameover') || screenVisible('screen-victory')) return;
  setPaused(!G.paused);
}

// ---------- Démarrage / reprise ----------
async function startAt(levelId, fresh) {
  showScreen('screen-start', false);
  showScreen('screen-victory', false);
  showScreen('screen-gameover', false);
  setPaused(false);
  G.running = true;
  G.gameEl.classList.add('is-playing');
  if (fresh) {
    buildLevel(levelId, { useCheckpoint: false });
    G.level.onEnter && G.level.onEnter(api, { fresh: true });
  } else {
    buildLevel(levelId, { useCheckpoint: true });
    G.level.onEnter && G.level.onEnter(api, { fresh: false });
  }
}

const actions = {
  newGame() {
    clearSave();
    setRobotRevealed(false);
    resetState();
    startAt('museum-in', true);
  },
  continueGame() {
    if (loadSave()) startAt(state.level, false);
    else actions.newGame();
  },
  resume: () => setPaused(false),
  togglePause,
  toggleInspector: () => toggleInspector(),
  restartCheckpoint() {
    setPaused(false);
    G.player.hearts = 3;
    respawn();
    renderHud();
  },
  retry() {
    showScreen('screen-gameover', false);
    G.paused = false;
    G.player.hearts = 3;
    respawn();
    renderHud();
  },
  victory() {
    G.running = false;
    G.gameEl.classList.remove('is-playing');
    const read = state.cards.length;
    $('#victory-stats').textContent = `Cartes du musée lues : ${read} / ${DATA.cards.length} · Indices trouvés : ${state.clues.length} / 6`;
    clearSave();
    showScreen('screen-victory', true);
  },
  quit() {
    setPaused(false);
    save();
    G.running = false;
    G.gameEl.classList.remove('is-playing');
    refreshStart();
    showScreen('screen-start', true);
  },
};

// ---------- Boucle ----------
let last = performance.now();
let acc = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (hit('pause')) {
    if (popupOpen()) closePopups();
    else if (!dialogOpen() && !G.gameEl.classList.contains('is-panic')) togglePause();
  }

  if (G.running && !G.paused && !G.loading && !anyMenuOpen()) {
    G.time += dt;
    updateWorld(dt);
    updateRobots(dt);
    refreshDynamic();
    acc += dt;
    let n = 0;
    while (acc >= STEP && n < 8) {
      stepPlayer(STEP);
      acc -= STEP;
      n++;
    }
    if (n === 8) acc = 0;
    updateInteractions();
    updatePowers();
    updateInspector();
    if (G.level && G.level.update) G.level.update(api, dt);
    updateCamera(dt);
    renderPlayer(dt);
    tickHud();
  } else if (G.level) {
    renderPlayer(0);
  }
  dialogTick(dt);
  flushPressed();
  requestAnimationFrame(frame);
}

function onResize() {
  computeScale();
  refreshAll();
  updateCamera(0, true);
}

function boot() {
  G.gameEl = $('#game');
  G.viewport = $('#viewport');
  G.world = $('#world');
  injectSprites();
  createPlayer(G.world);
  initColliders(G.world, () => G.scale);
  computeScale();
  initInput();
  initInteractions(G.world);
  initCutsceneApi();
  initDialog();
  initInspector();
  initHud();
  initLevelApi();
  initScreens(actions);
  api.victory = () => actions.victory();

  bus.on('fell', () => {
    if (G.cutscene) return respawn();
    const alive = hurtPlayer();
    if (G.player.hearts > 0 || !alive) respawn();
  });
  bus.on('dead', () => {
    G.paused = true;
    showScreen('screen-gameover', true);
  });
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', () => setTimeout(onResize, 200));

  // Décor d'accueil : la rue du musée derrière l'écran de démarrage
  // (sans sauvegarder : la partie enregistrée reste intacte pour « Continuer »)
  buildLevel('museum-in', { useCheckpoint: false, persist: false });
  showScreen('screen-start', true);
  requestAnimationFrame((t) => {
    last = t;
    requestAnimationFrame(frame);
  });

  // Interface de test (utilisée par les tests automatisés tests/*.py)
  window.RABM = { G, api, state, gotoLevel, buildLevel, press, setHeld, colliders, usePower, actions, respawn };
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
