// js/game/panic.js : KERNEL PANIC volontaire (zone 2023-2026, l'IA déraille).
// La page « plante » pour de faux : glitch visuel, messages de terminal, plateformes
// déplacées. Le joueur répare en redémarrant 3 modules dans l'ordre chronologique.
// Purement visuel et temporaire : rien n'est réellement cassé.
import { DATA } from '../generated/assets.js';
import { G } from './context.js';
import { api } from './api.js';
import { markDynamic } from '../engine/colliders.js';
import { sfx } from '../core/audio.js';
import { h } from '../core/dom.js';

const MODULES = [
  { id: 'memoire', label: 'memoire.sys', year: 2006 },
  { id: 'horloge', label: 'horloge.sys', year: 2016 },
  { id: 'portail', label: 'portail.sys', year: 2026 },
];

export function kernelPanic() {
  return new Promise((resolve) => {
    const dlg = document.getElementById('panic');
    const log = dlg.querySelector('.panic-log');
    const list = dlg.querySelector('.panic-modules');
    const status = dlg.querySelector('.panic-status');
    G.cutscene = true;
    G.gameEl.classList.add('is-panic');
    sfx.glitch();
    // Les plateformes marquées data-panic glissent hors de place
    const moved = api.els('[data-panic]');
    moved.forEach((el, i) => {
      el.style.translate = `${(i % 2 ? 1 : -1) * (40 + i * 25)}px ${(i % 3) * 30 - 30}px`;
      el.style.rotate = `${(i % 2 ? 1 : -1) * 6}deg`;
      markDynamic(el, 1500);
    });
    // Messages de terminal (texts.json)
    log.textContent = '';
    DATA.texts.kernel_panic.messages.forEach((m, i) =>
      setTimeout(() => {
        log.textContent += `[ ${(0.42 + i * 0.37).toFixed(4)} ] ${m}\n`;
        sfx.glitch();
      }, 250 + i * 420)
    );
    // Puzzle : redémarrer dans l'ordre chronologique (2006 -> 2016 -> 2026), boutons mélangés
    list.innerHTML = '';
    let next = 0;
    const order = [2, 0, 1].map((i) => MODULES[i]);
    order.forEach((m) => {
      const id = 'pm-' + m.id;
      const cb = h('input', { type: 'checkbox', id });
      const lab = h('label', { for: id }, h('code', { text: m.label }), ` · module de ${m.year}`);
      cb.addEventListener('change', () => {
        if (!cb.checked) return;
        if (m.id === MODULES[next].id) {
          next++;
          sfx.click();
          status.textContent = `Module ${m.label} redémarré (${next}/3).`;
          cb.disabled = true;
          if (next === 3) finish();
        } else {
          sfx.wrong();
          status.textContent = 'Mauvais ordre ! Tout redémarre… Indice : de la plus ancienne année à la plus récente.';
          list.querySelectorAll('input').forEach((i) => {
            i.checked = false;
            i.disabled = false;
          });
          next = 0;
        }
      });
      list.append(h('li', {}, cb, lab));
    });
    status.textContent = 'Redémarre les modules dans l’ordre chronologique.';
    setTimeout(() => {
      dlg.show();
      list.querySelector('input').focus();
    }, 1600);

    function finish() {
      status.textContent = DATA.texts.kernel_panic.repaired + ' ✔';
      setTimeout(() => {
        dlg.close();
        G.gameEl.classList.remove('is-panic');
        moved.forEach((el) => {
          el.style.translate = '';
          el.style.rotate = '';
          markDynamic(el, 1500);
        });
        api.toast(DATA.texts.kernel_panic.repaired);
        sfx.door();
        G.cutscene = false;
        document.activeElement && document.activeElement.blur();
        resolve();
      }, 900);
    }
  });
}
