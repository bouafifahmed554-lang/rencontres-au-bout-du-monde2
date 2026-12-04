// js/game/world.js : éléments HTML qui bougent tout seuls : plateformes mobiles (data-move),
// blocs qui tombent (data-fall), dangers clignotants (data-blink). Le ralenti (pouvoir
// INTELLIGENCE) ralentit tout ce qui passe par le « temps du monde » G.wtime.
import { G } from './context.js';
import { colliderOf, markDynamic } from '../engine/colliders.js';

let movers = [];
let fallers = [];
let blinkers = [];

export function wireWorld(zone) {
  G.wtime = 0;
  movers = [...zone.querySelectorAll('[data-move]')].map((el) => {
    const [dx, dy, period, phase = 0] = el.dataset.move.split(',').map(Number);
    return { el, dx, dy, period, phase, x0: parseFloat(el.style.left), y0: parseFloat(el.style.top) };
  });
  fallers = [...zone.querySelectorAll('[data-fall]')].map((el) => ({ el, y0: parseFloat(el.style.top), t: 0, state: 'idle', vy: 0 }));
  blinkers = [...zone.querySelectorAll('[data-blink]')].map((el) => {
    const [on, off, phase = 0] = el.dataset.blink.split(',').map(Number);
    return { el, on, off, phase, kind: el.dataset.hazard };
  });
}

export function updateWorld(dt) {
  const wdt = dt * G.timeScale;
  G.wtime += wdt;
  // Plateformes mobiles : oscillation douce (sinus)
  for (const m of movers) {
    const k = Math.sin(((G.wtime / m.period) + m.phase) * Math.PI * 2) * 0.5 + 0.5;
    m.el.style.left = (m.x0 + m.dx * k).toFixed(1) + 'px';
    m.el.style.top = (m.y0 + m.dy * k).toFixed(1) + 'px';
  }
  // Blocs qui tombent quand on reste dessus
  const p = G.player;
  for (const f of fallers) {
    const c = colliderOf(f.el);
    if (f.state === 'idle' && p.standOn === c) {
      f.state = 'shake';
      f.t = 0;
      f.el.classList.add('is-shaking');
    } else if (f.state === 'shake') {
      f.t += wdt;
      if (f.t > 0.55) {
        f.state = 'fall';
        f.vy = 0;
        f.el.classList.remove('is-shaking');
      }
    } else if (f.state === 'fall') {
      f.vy += 1800 * wdt;
      const y = parseFloat(f.el.style.top) + f.vy * wdt;
      f.el.style.top = y + 'px';
      if (y > 900) {
        f.state = 'gone';
        f.t = 0;
        f.el.dataset.solid = 'off';
        f.el.style.opacity = '0';
      }
    } else if (f.state === 'gone') {
      f.t += wdt;
      if (f.t > 2.5) {
        f.state = 'idle';
        f.el.style.top = f.y0 + 'px';
        f.el.style.opacity = '';
        f.el.dataset.solid = '';
        markDynamic(f.el, 300);
      }
    }
  }
  // Dangers intermittents (lasers, jets de fumée)
  for (const b of blinkers) {
    if (b.el.dataset.hazard === 'off' && b.el.classList.contains('is-clean')) continue;
    const cyc = b.on + b.off;
    const t = (G.wtime + b.phase) % cyc;
    const active = t < b.on;
    b.el.classList.toggle('is-idle', !active);
    b.el.dataset.hazard = active ? b.kind : 'off';
  }
}
