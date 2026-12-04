// js/game/levels.js : chargement des niveaux (une salle du musée à la fois), points de
// sauvegarde, fragments, indices, transitions temporelles.
import { DATA } from '../generated/assets.js';
import { G } from './context.js';
import { api } from './api.js';
import { LEVELS, LEVEL_ORDER } from '../levels/index.js';
import { makeKit } from '../levels/kit.js';
import { scan, track } from '../engine/colliders.js';
import { updateCamera, setCameraFocus } from '../engine/camera.js';
import { wireLevel } from './interactions.js';
import { wireWorld } from './world.js';
import { wireRobots } from './robots.js';
import { setCharacter, placePlayer, updateMapHeld } from './player.js';
import { resetPowers } from './powers.js';
import { state, save, addUnique, FRAGMENTS } from '../core/state.js';
import { sfx } from '../core/audio.js';
import { bus } from '../core/bus.js';
import { h } from '../core/dom.js';
import { renderHud, setObjective, setYear, setProgress, showFragmentPopup, toast } from '../ui/hud.js';
import { veil, yearBanner } from '../ui/screens.js';
import { kernelPanic } from './panic.js';
import { allRobots, calmRobot } from './robots.js';
import { setRobotRevealed } from './cutscene.js';

const POWER_OF = { intelligence: 'ralenti', vie: 'bouclier', planete: 'nettoyage', paix: 'apaisement', espoir: 'double_saut' };

/** Construit le niveau `id` dans le monde (remplace le précédent). */
export function buildLevel(id, { useCheckpoint = true, persist = true } = {}) {
  const level = LEVELS[id];
  if (!level) throw new Error('Niveau inconnu : ' + id);
  if (G.zoneEl) G.zoneEl.remove();
  G.level = level;
  const zone = h('section', {
    class: 'zone is-active',
    id: level.domId,
    'aria-label': `${level.yearLabel} : ${level.title}`,
    style: { left: '0px', width: level.width + 'px' },
  });
  G.world.style.width = level.width + 'px';
  G.world.insertBefore(zone, G.player.el);
  G.zoneEl = zone;
  G.gameEl.classList.remove('era-2026', 'era-past', 'era-2046', 'era-lab');
  G.gameEl.classList.add('era-' + level.era);
  G.gameEl.dataset.zone = level.domId;
  level.build(makeKit(zone), api);
  // un fragment déjà ramassé ne réapparaît pas
  zone.querySelectorAll('[data-fragment]').forEach((f) => state.fragments.includes(f.dataset.fragment) && f.remove());
  scan(zone);
  wireLevel(zone);
  wireWorld(zone);
  wireRobots(zone);
  resetPowers();
  if (G.player.char !== level.char || !G.player.el.firstChild) setCharacter(level.char);
  G.player.el.classList.remove('is-hidden', 'is-sucked'); // une cinématique interrompue ne laisse pas le héros invisible
  G.cutscene = false;
  G.auto = null;
  const sameLevel = state.level === id;
  if (persist) state.level = id;
  if (!sameLevel || !useCheckpoint) state.checkpoint = null;
  const [sx, sy] = (useCheckpoint && state.checkpoint) || level.spawn;
  placePlayer(sx, sy);
  G.player.facing = 1;
  G.player.hearts = 3;
  G.player.invuln = 0;
  setCameraFocus(null);
  updateCamera(0, true);
  setYear(level.yearLabel);
  setObjective(level.objective);
  setProgress(LEVEL_ORDER.indexOf(id), LEVEL_ORDER.length - 1);
  updateMapHeld();
  renderHud();
  if (persist) save();
  bus.emit('level', level);
  return level;
}

/** Voyage vers un autre niveau, avec transition et bannière d'époque. */
export async function gotoLevel(id, { transition = 'warp', banner = true } = {}) {
  G.loading = true;
  if (transition === 'warp') sfx.portal();
  await veil(transition, true);
  const level = buildLevel(id, { useCheckpoint: false });
  if (banner && level.banner !== false) await yearBanner(level.yearLabel, level.title);
  await veil(transition, false);
  G.loading = false;
  if (level.onEnter) level.onEnter(api, { fresh: true });
}

export function respawn() {
  const [x, y] = state.checkpoint || G.level.spawn;
  placePlayer(x, y);
  G.player.invuln = G.time + 1;
  updateCamera(0, true);
}

export function initLevelApi() {
  api.goto = (id, opts) => gotoLevel(id, opts);
  api.checkpoint = (x, y, silent = false) => {
    state.checkpoint = [x, y];
    save();
    if (!silent) {
      toast(DATA.texts.checkpoint + ' ✔');
      sfx.click();
    }
  };
  api.save = save;
  api.fx = (kind, on) => veil(kind, on);
  api.place = (x, y) => {
    placePlayer(x, y);
    updateCamera(0, true);
  };
  api.sfx = (name) => sfx[name] && sfx[name]();
  api.track = (el, dyn) => track(el, dyn);
  api.kernelPanic = kernelPanic;
  api.calmAll = () => allRobots().forEach(calmRobot);
  api.revealRobot = () => setRobotRevealed(true);
  api.giveFragment = async (name, el) => {
    if (state.fragments.includes(name)) return;
    if (el) {
      delete el.dataset.fragment;
      el.classList.add('is-collected');
      setTimeout(() => el.remove(), 700);
    }
    addUnique(state.fragments, name);
    const power = POWER_OF[name];
    addUnique(state.powers, power);
    save();
    sfx.collect();
    renderHud();
    G.gameEl.classList.add('fx-flash');
    setTimeout(() => G.gameEl.classList.remove('fx-flash'), 700);
    const idx = FRAGMENTS.indexOf(name) + 1;
    await api.say('fragment-' + idx);
    const zoneCards = DATA.cards.filter((c) => c.zone === idx);
    await showFragmentPopup(name, power, zoneCards);
    const fn = G.level.handlers && G.level.handlers['fragment'];
    if (fn) fn(api, name);
  };
  api.unlockPower = (p) => {
    addUnique(state.powers, p);
    save();
    renderHud();
  };
  api.addClue = async (n) => {
    if (!addUnique(state.clues, n)) return;
    save();
    sfx.collect();
    await api.say('indice-' + n);
    toast(`Indice ${state.clues.length} / 6 trouvé`);
  };
  api.restore = (zoneId) => {
    if (addUnique(state.restored, zoneId)) {
      save();
      renderHud();
      G.zoneEl.classList.add('is-restored');
      toast(`Zone restaurée : ${state.restored.length} / 3`);
    }
  };
  api.unlock = (portalId, msg) => {
    state.flags['unlock:' + portalId] = true;
    save();
    const a = api.el(portalId);
    if (a) a.classList.add('is-unlocked');
    if (msg) toast(msg);
  };
  api.flag = (k, v) => {
    if (v === undefined) return state.flags[k];
    state.flags[k] = v;
    save();
    return v;
  };
  api.setMap = (v) => {
    state.hasMap = v;
    save();
    updateMapHeld();
    renderHud();
  };
  api.setChar = (c) => {
    setCharacter(c);
    renderHud();
  };
  api.state = state;
}
