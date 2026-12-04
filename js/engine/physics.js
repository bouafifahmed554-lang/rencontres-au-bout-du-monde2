// js/engine/physics.js : gravité, sauts, échelles, plateformes mobiles et résolution des collisions
// contre les rectangles mesurés sur les éléments HTML (voir colliders.js).
import { colliders, solidity, overlaps } from './colliders.js';
import { held, hit } from './input.js';
import { G, WORLD_H } from '../game/context.js';
import { state } from '../core/state.js';
import { sfx } from '../core/audio.js';
import { bus } from '../core/bus.js';

export const PHYS = {
  gravity: 2300,
  run: 290,
  accelGround: 2600,
  accelAir: 1500,
  jump: 770,
  doubleJump: 690,
  climb: 200,
  maxFall: 1100,
  coyote: 0.1,
};

function solids() {
  return colliders().filter((c) => solidity(c));
}

/** Déplacement horizontal puis vertical, avec résolution contre les solides. */
function moveAndCollide(p, dx, dy, list) {
  // --- Axe X : seuls les solides « pleins » bloquent sur les côtés.
  p.x += dx;
  for (const c of list) {
    if (solidity(c) !== 'full' || !overlaps(p, c)) continue;
    if (dx > 0) p.x = c.x - p.w;
    else if (dx < 0) p.x = c.x + c.w;
    else {
      // poussé par un solide qui bouge : on sort par le côté le plus proche
      const left = p.x + p.w - c.x;
      const right = c.x + c.w - p.x;
      p.x += left < right ? -left : right;
    }
    p.vx = 0;
  }
  // --- Axe Y
  const prevBottom = p.y + p.h;
  p.y += dy;
  let landed = null;
  for (const c of list) {
    const kind = solidity(c);
    if (!overlaps(p, c)) continue;
    if (kind === 'top') {
      // plateforme traversable : bloque seulement en tombant, si on était au-dessus
      if (dy < 0 || prevBottom > c.y + 6 || G.time < p.dropUntil) continue;
      p.y = c.y - p.h;
      landed = c;
    } else if (dy > 0) {
      p.y = c.y - p.h;
      landed = c;
    } else if (dy < 0) {
      p.y = c.y + c.h;
      p.vy = 0;
    }
  }
  return landed;
}

function ladderAt(p) {
  const cx = p.x + p.w / 2;
  return colliders().find(
    (c) => c.el.dataset.climb !== undefined && c.visible && cx > c.x - 4 && cx < c.x + c.w + 4 && p.y + p.h > c.y && p.y < c.y + c.h
  );
}

export function stepPlayer(dt) {
  const p = G.player;
  if (p.frozen) return;
  const list = solids();

  // --- Plateforme mobile : le joueur suit le support sur lequel il se tient.
  if (p.standOn && (p.standOn.dx || p.standOn.dy) && solidity(p.standOn)) {
    p.x += p.standOn.dx || 0;
    p.y = p.standOn.y - p.h;
  }

  // --- Intention horizontale
  let dir = 0;
  if (G.cutscene) {
    if (G.auto) dir = G.auto.dir;
  } else {
    dir = (held('right') ? 1 : 0) - (held('left') ? 1 : 0);
  }
  const target = dir * PHYS.run * (G.auto?.speed || 1);
  const acc = p.onGround ? PHYS.accelGround : PHYS.accelAir;
  if (p.vx < target) p.vx = Math.min(target, p.vx + acc * dt);
  else if (p.vx > target) p.vx = Math.max(target, p.vx - acc * dt);
  if (dir) p.facing = dir;

  // --- Échelles (<ul>)
  const ladder = ladderAt(p);
  const wantUp = !G.cutscene && held('up');
  const wantDown = !G.cutscene && held('down');
  if (ladder && !p.climbing && (wantUp || (wantDown && !p.onGround) || (wantDown && p.standOn === ladder))) p.climbing = true;
  if (!ladder) p.climbing = false;

  const jumpHit = !G.cutscene && (hit('jump') || (hit('up') && !ladder));
  if (p.climbing) {
    p.vy = ((wantDown ? 1 : 0) - (wantUp ? 1 : 0)) * PHYS.climb;
    p.vx *= 0.6;
    p.jumps = 0;
    if (jumpHit) {
      p.climbing = false;
      p.vy = -PHYS.jump * 0.85;
      p.jumps = 1;
      sfx.jump();
    }
  } else {
    // --- Sauts (avec temps de grâce et double saut hérité de l'ESPOIR)
    if (jumpHit) {
      if (wantDown && p.standOn && solidity(p.standOn) === 'top') {
        p.dropUntil = G.time + 0.25; // descendre d'une plateforme traversable
      } else if (p.onGround || p.coyote > 0) {
        p.vy = -PHYS.jump;
        p.jumps = 1;
        p.coyote = 0;
        sfx.jump();
      } else if (state.powers.includes('double_saut') && p.jumps < 2) {
        p.vy = -PHYS.doubleJump;
        p.jumps = 2;
        sfx.jump();
        bus.emit('doublejump', p);
      }
    }
    // saut plus court si on relâche tôt
    const holdingJump = held('jump') || held('up') || G.cutscene || p.bouncing;
    p.vy += PHYS.gravity * dt * (p.vy < 0 && !holdingJump ? 1.9 : 1);
    if (p.vy > PHYS.maxFall) p.vy = PHYS.maxFall;
  }

  // --- Déplacement par sous-pas (pas de traversée des plateformes fines)
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(p.vx * dt), Math.abs(p.vy * dt)) / 12));
  let landed = null;
  const wasGround = p.onGround;
  for (let i = 0; i < steps; i++) {
    const l = moveAndCollide(p, (p.vx * dt) / steps, (p.vy * dt) / steps, list);
    if (l) landed = l;
  }
  if (landed && p.vy >= 0) {
    // ressort (<button>) : rebond
    if (landed.el.dataset.bounce !== undefined) {
      p.vy = -Number(landed.el.dataset.bounce || 1150);
      p.jumps = 1;
      p.bouncing = true; // le rebond garde toute sa hauteur, même touche relâchée
      landed.el.classList.add('is-on');
      setTimeout(() => landed.el.classList.remove('is-on'), 160);
      sfx.bounce();
      p.onGround = false;
      p.standOn = null;
    } else {
      if (!wasGround && p.vy > 300) sfx.land();
      p.vy = 0;
      p.bouncing = false;
      p.onGround = true;
      p.standOn = landed;
      p.jumps = 0;
      p.coyote = PHYS.coyote;
    }
  } else {
    // encore posé ? (petite sonde sous les pieds)
    const probe = { x: p.x + 2, y: p.y + p.h, w: p.w - 4, h: 2 };
    const under = !p.climbing && p.vy >= 0 && list.find((c) => overlaps(probe, c) && !(solidity(c) === 'top' && G.time < p.dropUntil));
    if (under) {
      p.onGround = true;
      p.standOn = under;
    } else {
      if (p.vy >= 0) p.bouncing = false;
      if (p.onGround) p.coyote = PHYS.coyote;
      p.onGround = false;
      p.standOn = null;
      p.coyote = Math.max(0, p.coyote - dt);
    }
  }

  // --- Petites marches (≤ 44 px) : on y monte en marchant (pont <progress>, planche <details>...)
  if (p.onGround && !p.climbing && dir !== 0) {
    const feet = p.y + p.h;
    const ahead = { x: p.x + (dir > 0 ? p.w - 2 : -6), y: feet - 44, w: 8, h: 43 };
    const step = list.find((c) => c.el.dataset.bounce === undefined && c.y < feet - 1 && c.y >= feet - 44 && overlaps(ahead, c));
    if (step) {
      const lifted = { x: p.x + dir * 4, y: step.y - p.h, w: p.w, h: p.h };
      const blocked = list.some((c) => solidity(c) === 'full' && c !== step && overlaps(lifted, c));
      if (!blocked) {
        p.y = step.y - p.h;
        p.standOn = step;
      }
    }
  }

  // --- Bords du niveau
  const maxX = (G.level?.width || 3000) - p.w;
  if (p.x < 0) {
    p.x = 0;
    p.vx = 0;
  }
  if (p.x > maxX) {
    p.x = maxX;
    p.vx = 0;
  }
  if (p.y > WORLD_H + 40) bus.emit('fell');

  // --- Fin d'un déplacement automatique de cinématique
  if (G.auto && G.auto.toX !== undefined) {
    const done = G.auto.dir > 0 ? p.x >= G.auto.toX : p.x <= G.auto.toX;
    if (done) {
      const r = G.auto.resolve;
      G.auto = null;
      p.vx = 0;
      r && r();
    }
  }
}
