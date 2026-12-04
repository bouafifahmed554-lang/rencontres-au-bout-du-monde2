// js/engine/camera.js : mise à l'échelle du monde (hauteur de référence 720 px) et caméra
// horizontale qui suit le personnage avec un léger retard cinématographique.
import { G, WORLD_H } from '../game/context.js';
import { clamp } from '../core/dom.js';

export function computeScale() {
  const h = G.viewport.clientHeight || window.innerHeight;
  G.scale = h / WORLD_H;
  G.viewW = (G.viewport.clientWidth || window.innerWidth) / G.scale;
  G.gameEl.style.setProperty('--scale', G.scale.toFixed(4));
}

/** Point visé par la caméra : le personnage, un peu décalé vers là où il regarde. */
let focusOverride = null;
export function setCameraFocus(x) {
  focusOverride = x;
}

export function updateCamera(dt, snap = false) {
  const p = G.player;
  const width = G.level ? G.level.width : 3000;
  const center = focusOverride !== null ? focusOverride : p.x + p.w / 2 + p.facing * G.viewW * 0.08;
  let target = center - G.viewW / 2;
  if (width <= G.viewW) target = -(G.viewW - width) / 2; // niveau plus étroit que l'écran : centré
  else target = clamp(target, 0, width - G.viewW);
  const k = snap || G.reduceMotion ? 1 : 1 - Math.exp(-dt * 4.5);
  G.camX += (target - G.camX) * k;
  G.gameEl.style.setProperty('--cam-x', G.camX.toFixed(2) + 'px');
}
