// js/levels/kit.js : fabrique des VRAIS éléments HTML détournés en éléments de jeu.
// Chaque fonction crée une balise (div, p, ul/li, button, form/input, details, progress,
// select, table, textarea, h1/span, a, img, article, svg) positionnée dans la zone.
// Les collisions sont ensuite mesurées sur ces balises (engine/colliders.js).
import { h, useSvg } from '../core/dom.js';
import { DATA } from '../generated/assets.js';
import { symbolUri, robotUri } from '../ui/art.js';
import { GROUND_Y } from '../game/context.js';

const px = (v) => (typeof v === 'number' ? v + 'px' : v);
const box = (x, y, w, h_) => ({ left: px(x), top: px(y), width: px(w), height: px(h_) });

export function makeKit(zone) {
  const add = (el) => (zone.append(el), el);

  const k = {
    zone,
    add,

    /** Sol : <div> solide posé en bas (dalle de 80 px). */
    ground(x, w, cls = '') {
      return add(h('div', { class: `g-platform is-ground ${cls}`, dataset: { solid: '' }, style: box(x, GROUND_Y, w, 80) }));
    },

    /** Plateforme <div>. o.oneway : traversable par dessous ; o.move : 'dx,dy,période' ; o.fall : tombe. */
    plat(x, y, w, hh = 26, o = {}) {
      const el = h('div', {
        class: `g-platform ${o.cls || ''}`,
        dataset: { solid: o.oneway ? 'top' : '', ...(o.id ? { id: o.id } : {}) },
        style: box(x, y, w, hh),
      });
      if (o.move) {
        el.dataset.move = o.move;
        el.dataset.dynamic = '';
      }
      if (o.fall) {
        el.dataset.fall = '';
        el.dataset.dynamic = '';
      }
      if (o.panic) el.dataset.panic = '';
      if (o.hidden) el.dataset.secret = '';
      if (o.label) el.append(h('span', { class: 'plat-label', text: o.label }));
      return add(el);
    },

    /** Mur <div> plein. */
    wall(x, y, w, hh, o = {}) {
      return add(h('div', { class: `g-wall ${o.cls || ''}`, dataset: { solid: '', ...(o.id ? { id: o.id } : {}) }, style: box(x, y, w, hh) }, o.label ? h('span', { class: 'plat-label', text: o.label }) : null));
    },

    /** Paragraphe <p> : plateforme de texte (panneau sur lequel on marche). */
    text(x, y, w, html, o = {}) {
      return add(h('p', { class: `g-text-platform ${o.cls || ''}`, dataset: { solid: 'top', ...(o.id ? { id: o.id } : {}) }, style: { ...box(x, y, w, 'auto') }, html }));
    },

    /** Panneau <p> non solide (indice, information). */
    sign(x, y, w, html, o = {}) {
      return add(h('p', { class: `g-sign ${o.cls || ''}`, style: box(x, y, w, 'auto'), html, dataset: o.id ? { id: o.id } : {} }));
    },

    /** Échelle <ul> dont les <li> sont les barreaux. */
    ladder(x, y, hh, o = {}) {
      const ul = h('ul', { class: `g-ladder ${o.cls || ''}`, dataset: { climb: '' }, style: box(x, y, o.w || 54, hh), 'aria-label': 'Échelle' });
      const n = Math.max(2, Math.round(hh / 34));
      for (let i = 0; i < n; i++) ul.append(h('li'));
      return add(ul);
    },

    /** Escalier : une <ul> dont chaque <li> est une marche solide. steps = [[x, y, largeur]] */
    stairs(steps, o = {}) {
      const ul = h('ul', { class: `g-stairs ${o.cls || ''}`, 'aria-label': o.label || 'Marches' });
      steps.forEach(([sx, sy, sw, txt]) =>
        ul.append(h('li', { class: 'g-step', dataset: { solid: 'top' }, style: box(sx, sy, sw, 22) }, txt ? h('span', { class: 'step-text', text: txt }) : null))
      );
      return add(ul);
    },

    /** Ressort <button> : rebond. */
    tramp(x, y, w = 96, label = '▲', power = 1150, o = {}) {
      return add(
        h('button', {
          type: 'button',
          tabindex: '-1',
          class: `g-trampoline ${o.cls || ''}`,
          dataset: { solid: 'top', bounce: String(power), ...(o.id ? { id: o.id } : {}) },
          style: box(x, y, w, 34),
          'aria-label': o.aria || 'Ressort',
          text: label,
        })
      );
    },

    /** Interrupteur <input type="checkbox">. */
    switch(x, y, id, label, o = {}) {
      const el = h('input', {
        type: 'checkbox',
        class: `g-switch ${o.cls || ''}`,
        dataset: { interact: id, id, on: o.on || id, label: o.verb || 'Basculer' },
        style: box(x, y, o.w || 64, o.h || 32),
        'aria-label': label,
        tabindex: '-1',
      });
      add(el);
      if (o.caption) add(h('span', { class: 'switch-caption', text: o.caption, style: { left: px(x - 30), top: px(y + (o.h || 32) + 6), width: px((o.w || 64) + 60) } }));
      return el;
    },

    /** Porte verrouillée <form> : on l'ouvre en répondant à une énigme dans l'<input>. */
    door(x, y, hh, puzzleId, o = {}) {
      const pz = DATA.puzzles.find((p) => p.id === puzzleId);
      const inputId = 'in-' + puzzleId;
      const form = h(
        'form',
        {
          class: `g-door ${o.cls || ''}`,
          dataset: { solid: '', interact: 'door', door: puzzleId, id: o.id || 'door-' + puzzleId, label: 'Répondre' },
          style: box(x, y, o.w || 96, hh),
          autocomplete: 'off',
          'aria-label': 'Porte verrouillée',
        },
        h('label', { class: 'door-q', for: inputId, text: pz ? pz.question : '?' }),
        h('input', { id: inputId, type: 'text', name: 'answer', placeholder: 'Réponse…', 'aria-label': pz ? pz.question : 'Réponse', tabindex: '-1', autocomplete: 'off', spellcheck: 'false' }),
        h('button', { type: 'submit', class: 'door-ok', tabindex: '-1', text: 'OK' })
      );
      return add(form);
    },

    /** Curseur <input type="range">. */
    range(x, y, w, id, { min = 0, max = 100, value = 100, label = 'Réglage' } = {}) {
      return add(
        h('input', {
          type: 'range',
          class: 'g-range',
          min,
          max,
          value,
          step: 5,
          dataset: { interact: id, on: id, id, label: 'Régler' },
          style: box(x, y, w, 40),
          'aria-label': label,
          tabindex: '-1',
        })
      );
    },

    /** Liste <select> : pupitre de choix. */
    select(x, y, id, options, { label = 'Choix', w = 220 } = {}) {
      const sel = h('select', { class: 'g-select', dataset: { interact: id, on: id, id, label: 'Choisir' }, style: box(x, y, w, 'auto'), 'aria-label': label, tabindex: '-1' });
      options.forEach(([v, t]) => sel.append(h('option', { value: v, text: t })));
      return add(sel);
    },

    /** Tiroir <details> : fermé c'est une boîte, ouvert il se déplie en planche solide. */
    drawer(x, y, id, label, plankW = 260, o = {}) {
      const d = h(
        'details',
        { class: `g-drawer ${o.cls || ''}`, dataset: { interact: id, id, solid: 'top', label: 'Ouvrir' }, style: { left: px(x), top: px(y), '--plank': px(plankW) } },
        h('summary', { tabindex: '-1', text: label }),
        h('div', { class: 'drawer-plank', text: o.inside || '' })
      );
      return add(d);
    },

    /** Pont <progress> : seule la partie remplie est solide. */
    bridge(x, y, w, id, value = 0) {
      return add(h('progress', { class: 'g-bridge', max: 100, value, dataset: { solid: 'top', id, dynamic: '' }, style: box(x, y, w, 26), 'aria-label': 'Pont en construction' }));
    },

    /** Plan <table> : chaque case est une prise ; les cases « x » sont piégées (on passe au travers). */
    maze(x, y, rows, cell = 64, o = {}) {
      const table = h('table', { class: 'g-maze', style: { left: px(x), top: px(y) }, 'aria-label': o.label || 'Plan' });
      const tb = h('tbody');
      rows.forEach((row) => {
        const tr = h('tr');
        [...row].forEach((ch, i) => {
          const trap = ch === 'x';
          const td = h('td', { style: { width: px(cell), height: px(cell) }, dataset: trap ? { trap: '' } : { solid: 'top' } }, o.labels ? o.labels[i] || '' : '');
          if (trap) td.className = 'is-trap-hidden';
          tr.append(td);
        });
        tb.append(tr);
      });
      table.append(tb);
      return add(table);
    },

    /** Mur <textarea> : il s'allonge quand on écrit dedans. */
    pushwall(x, y, w, hh, id, o = {}) {
      return add(
        h('textarea', {
          class: 'g-pushwall',
          dataset: { solid: '', interact: id, on: id, id, dynamic: '', label: 'Écrire' },
          style: box(x, y, w, hh),
          'aria-label': o.label || 'Mur à allonger',
          placeholder: o.placeholder || '',
          tabindex: '-1',
          spellcheck: 'false',
          rows: 1,
        })
      );
    },

    /** Titre <h1> dont chaque lettre <span> est une plateforme. */
    title(x, y, text, size = 64, o = {}) {
      const h1 = h('h1', { class: `g-title ${o.cls || ''}`, style: { left: px(x), top: px(y), fontSize: px(size) }, 'aria-label': text });
      [...text].forEach((ch) => {
        if (ch === ' ') h1.append(h('i', { class: 'title-gap', 'aria-hidden': 'true' }));
        else h1.append(h('span', { dataset: { solid: 'top' }, 'aria-hidden': 'true', text: ch }));
      });
      return add(h1);
    },

    /** Lien-portail <a> vers une autre salle (niveau). */
    portal(x, y, id, label, goto, o = {}) {
      return add(
        h(
          'a',
          {
            href: '#' + goto,
            class: `g-portal-link ${o.cls || ''}`,
            dataset: { interact: id, id, goto, label: 'Traverser', ...(o.locked ? { locked: o.locked } : {}) },
            style: box(x, y, o.w || 110, o.h || 150),
            tabindex: '-1',
            'aria-label': label,
          },
          h('span', { class: 'portal-label', text: label })
        )
      );
    },

    /** Fragment de la carte <span>. */
    frag(x, y, name) {
      return add(
        h('span', { class: 'g-collectible g-fragment', dataset: { fragment: name, id: 'frag-' + name }, style: box(x, y, 56, 56), role: 'img', 'aria-label': 'Fragment ' + name.toUpperCase() },
          useSvg('frag-' + name, '0 0 40 40'))
      );
    },

    /** Objet à ramasser <span> (indice, déchet...). */
    item(x, y, id, content, o = {}) {
      const el = h('span', { class: `g-collectible g-item ${o.cls || ''}`, dataset: { collect: id, id }, style: box(x, y, o.w || 44, o.h || 44), role: 'img', 'aria-label': o.label || id });
      if (content instanceof Node) el.append(content);
      else if (content) el.textContent = content;
      return add(el);
    },

    /** Zone dangereuse <div> : 'danger', 'pollution' (nettoyable), 'contamination' (bouclier). */
    hazard(x, y, w, hh, kind = 'danger', o = {}) {
      return add(h('div', { class: `g-hazard hz-${kind} ${o.cls || ''}`, dataset: { hazard: kind, ...(o.id ? { id: o.id } : {}) }, style: box(x, y, w, hh), 'aria-label': o.label || 'Danger' }));
    },

    /** Personnage <img> (PNJ) ; interactif si id est donné. */
    npc(x, y, symbol, o = {}) {
      const w = o.w || 77;
      const hh = o.h || 96;
      const img = h('img', {
        class: `g-npc ${o.cls || ''} ${o.flip ? 'is-flipped' : ''}`,
        src: o.src || symbolUri(symbol),
        alt: o.alt || '',
        style: box(x, y - hh, w, hh),
        draggable: 'false',
        dataset: o.id ? { id: o.id, ...(o.interact ? { interact: o.interact, label: o.verb || 'Parler' } : {}) } : {},
      });
      return add(img);
    },

    /** Carte du musée <article> (données de l'agent B). */
    card(x, y, cardId, o = {}) {
      const c = DATA.cards.find((cc) => cc.id === cardId);
      if (!c) throw new Error('Carte inconnue : ' + cardId);
      const fiction = c.confidence === 'fiction';
      return add(
        h(
          'article',
          {
            class: `g-museum-card ${fiction ? 'is-fiction' : ''} ${o.cls || ''}`,
            dataset: { interact: 'card', card: cardId, id: 'card-' + cardId, label: 'Lire', ...(o.solid ? { solid: 'top' } : {}) },
            style: box(x, y, o.w || 210, 'auto'),
            tabindex: '-1',
          },
          h('span', { class: 'card-year', text: fiction ? `${c.year} · imaginaire` : String(c.year) }),
          h('h3', { class: 'card-title', text: c.title })
        )
      );
    },

    /** Drapeau de point de sauvegarde. */
    checkpoint(x, y = GROUND_Y) {
      return add(h('div', { class: 'g-flag', dataset: { checkpoint: `${x},${y}` }, style: box(x, y - 90, 44, 90), 'aria-label': 'Point de sauvegarde' }));
    },

    /** Déclencheur invisible (entrée dans une zone). */
    trigger(x, w, id, y = 0, hh = 720) {
      return add(h('div', { class: 'g-trigger', dataset: { trigger: id }, style: box(x, y, w, hh), 'aria-hidden': 'true' }));
    },

    /** Machine / bouton d'action <button>. */
    machine(x, y, w, hh, id, label, o = {}) {
      return add(
        h('button', {
          type: 'button',
          tabindex: '-1',
          class: `g-machine ${o.cls || ''}`,
          dataset: { interact: id, id, label: o.verb || 'Activer', ...(o.solid ? { solid: 'top' } : {}) },
          style: box(x, y, w, hh),
          html: label,
        })
      );
    },

    /** Robot <svg> (planche robots-2046) : patrouille entre x1 et x2. */
    robot(x, y, kind, o = {}) {
      const size = o.size || 72;
      const svg = useSvg(`robot-${kind}-hostile`, '0 0 64 64', {
        class: `g-robot robot-${kind}`,
        role: 'img',
        'aria-label': kind === 'drone' ? 'Drone hostile' : 'Robot hostile',
      });
      svg.setAttribute('width', size);
      svg.setAttribute('height', size);
      svg.style.left = px(x);
      svg.style.top = px(y);
      Object.assign(svg.dataset, {
        robot: kind,
        state: 'hostile',
        x1: o.x1 ?? x - 150,
        x2: o.x2 ?? x + 150,
        speed: o.speed ?? 110,
        dynamic: '',
        ...(o.chase ? { chase: '' } : {}),
        ...(o.id ? { id: o.id } : {}),
      });
      return add(svg);
    },

    /** Décor non solide .deco-xxx (CSS de zone). */
    deco(cls, x, y, w, hh, o = {}) {
      return add(h('div', { class: cls, 'aria-hidden': 'true', style: { ...box(x, y, w, hh), ...(o.style || {}) }, html: o.html || '', dataset: o.id ? { id: o.id } : {} }));
    },

    /** Accessoire SVG (symbole des planches) : décor non solide. */
    prop(symbol, viewBox, x, y, w, hh, o = {}) {
      const s = useSvg(symbol, viewBox, { class: `deco-prop ${o.cls || ''}` });
      Object.assign(s.style, box(x, y, w, hh));
      if (o.id) s.dataset.id = o.id;
      return add(s);
    },

    /** Image décorative d'un robot (planche robots), non interactive. */
    robotImg(x, y, symbol, size = 72, o = {}) {
      return add(h('img', { class: `g-npc ${o.cls || ''}`, src: robotUri(symbol), alt: o.alt || '', style: box(x, y - size, size, size), dataset: o.id ? { id: o.id } : {} }));
    },
  };
  return k;
}
