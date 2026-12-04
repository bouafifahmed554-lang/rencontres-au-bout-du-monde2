// js/game/robots.js : robots de 2046 (éléments <svg> de la planche de l'agent A).
// Hostiles : patrouillent, poursuivent parfois le joueur, blessent au contact.
// Apaisés (pouvoir PAIX) : yeux bleus ; un drone apaisé devient une plateforme volante.
import { G } from './context.js';
import { colliderOf, overlaps } from '../engine/colliders.js';
import { hurtPlayer } from './player.js';
import { sfx } from '../core/audio.js';
import { bus } from '../core/bus.js';

let robots = [];

export function wireRobots(zone) {
  robots = [...zone.querySelectorAll('[data-robot]')].map((el) => ({
    el,
    kind: el.dataset.robot,
    x: parseFloat(el.style.left),
    y0: parseFloat(el.style.top),
    dir: 1,
    t: Math.random() * 6,
  }));
}

export function calmRobot(r) {
  if (r.el.dataset.state === 'calm') return false;
  r.el.dataset.state = 'calm';
  r.el.querySelector('use').setAttribute('href', `#robot-${r.kind}-calm`);
  r.el.setAttribute('aria-label', r.kind === 'drone' ? 'Drone apaisé (plateforme)' : 'Robot apaisé');
  if (r.kind === 'drone') r.el.dataset.solid = 'top';
  r.el.classList.add('is-calm');
  sfx.power();
  bus.emit('robot-calmed', r.el);
  return true;
}

/** Apaise les robots dans un rayon autour du joueur ; renvoie le nombre apaisé. */
export function calmAround(radius) {
  const p = G.player;
  let n = 0;
  for (const r of robots) {
    const c = colliderOf(r.el);
    if (!c) continue;
    const dx = c.x + c.w / 2 - (p.x + p.w / 2);
    const dy = c.y + c.h / 2 - (p.y + p.h / 2);
    if (Math.hypot(dx, dy) < radius && calmRobot(r)) n++;
  }
  return n;
}

export const allRobots = () => robots;

export function updateRobots(dt) {
  const wdt = dt * G.timeScale;
  const p = G.player;
  for (const r of robots) {
    const d = r.el.dataset;
    const calm = d.state === 'calm';
    const x1 = Number(d.x1);
    const x2 = Number(d.x2);
    let speed = Number(d.speed) * (calm ? 0.35 : 1);
    r.t += wdt;
    // Poursuite : un robot hostile « chasseur » fonce vers le joueur s'il est proche.
    if (!calm && d.chase !== undefined && Math.abs(p.x - r.x) < 360 && Math.abs(p.y - r.y0) < 200) {
      r.dir = p.x > r.x ? 1 : -1;
      speed *= 1.6;
    }
    if (calm && r.kind === 'walker') speed = 0;
    r.x += r.dir * speed * wdt;
    if (r.x < x1) {
      r.x = x1;
      r.dir = 1;
    } else if (r.x > x2) {
      r.x = x2;
      r.dir = -1;
    }
    const bob = r.kind === 'drone' ? Math.sin(r.t * (calm ? 1.2 : 3)) * (calm ? 6 : 14) : 0;
    r.el.style.left = r.x.toFixed(1) + 'px';
    r.el.style.top = (r.y0 + bob).toFixed(1) + 'px';
    r.el.classList.toggle('face-left', r.dir < 0);
    // Contact
    if (!calm && !G.cutscene) {
      const c = colliderOf(r.el);
      if (c && overlaps(p, c, 10)) hurtPlayer(c.x + c.w / 2);
    }
  }
}
