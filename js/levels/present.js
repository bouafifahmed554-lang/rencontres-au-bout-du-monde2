// js/levels/present.js : scènes de 2026 : l'ouverture au musée (le fils), la clairière où
// le père plante la pousse, et le retour du fils qui retrouve l'arbre et la carte.
import { DATA } from '../generated/assets.js';
import { useSvg } from '../core/dom.js';
import { symbolUri } from '../ui/art.js';
import { FRAGMENTS } from '../core/state.js';

const PHOTO = () => symbolUri('photo-frame', '0 0 120 150', 3);

/** Fait apparaître / disparaître un élément (classe CSS .is-hidden). */
const show = (el, v = true) => el && el.classList.toggle('is-hidden', !v);

// =====================================================================
// 1. MUSÉE 2026 : arrivée du minibus, entrée, couloir oublié, photo, portail
// =====================================================================
export const museumIn = {
  id: 'museum-in',
  domId: 'zone-museum-in',
  era: '2026',
  char: 'fils',
  width: 3600,
  yearLabel: '2026',
  title: 'Le Musée des réussites de l’Humanité',
  objective: DATA.texts.objectives.steps.intro,
  spawn: [300, 560],
  banner: false,

  build(k) {
    k.ground(0, 3600, 'is-street');
    // Rue : arbres, façade (SVG agent A), minibus
    k.deco('deco-tree', 1180, 0, 140, 280, { style: { top: 'auto' } });
    k.prop('museum-front', '0 0 640 400', 430, 248, 640, 400, { id: 'facade' });
    k.prop('minibus', '0 0 320 160', -380, 487, 320, 160, { id: 'bus', cls: 'is-bus' });
    k.sign(70, 330, 230, '<strong>Arrêt « Musée »</strong><br>Sortie scolaire · 9 h 30', { cls: 'is-busstop' });
    // Classe en sortie (PNJ <img>)
    k.npc(360, 640, 'npc-prof', { id: 'prof', alt: DATA.texts.alt.prof, cls: 'is-hidden' });
    k.npc(410, 640, 'npc-friend-1', { id: 'ami1', alt: DATA.texts.alt.ami1, cls: 'is-hidden' });
    k.npc(455, 640, 'npc-friend-2', { id: 'ami2', alt: DATA.texts.alt.ami2, cls: 'is-hidden' });
    k.npc(500, 640, 'npc-friend-3', { id: 'ami3', alt: DATA.texts.alt.ami3, cls: 'is-hidden' });
    k.trigger(720, 70, 'enter');

    // Hall d'entrée (intérieur à partir de x = 1100)
    k.sign(1190, 120, 520, '<strong>MUSÉE DES RÉUSSITES DE L’HUMANITÉ</strong><br>Cinq salles, de 2006 à 2026 · et une salle imaginaire : 2046', { cls: 'is-banner' });
    k.npc(1500, 640, 'npc-guide', { id: 'guide', alt: 'Le guide du musée', interact: 'guide', verb: 'Parler' });
    k.card(1290, 330, 'z6-voyage-temporel', { w: 200 });
    k.deco('deco-spot', 1260, 36, 220, 540);
    k.deco('deco-pedestal', 1640, 520, 90, 120);
    k.deco('deco-spot', 1950, 36, 220, 540);
    // Marches <li> : les années des salles
    k.stairs([
      [1720, 560, 110, '2006'],
      [1840, 480, 110, '2016'],
    ], { label: 'Marches des années' });
    // Grand titre <h1> : chaque lettre est une plateforme
    k.title(1975, 392, 'RÉUSSITES', 54);
    k.sign(2000, 470, 470, '<em>Astuce : appuie sur I pour voir de quelles balises HTML est fait le musée.</em>', { cls: 'is-hint' });
    // Échelle <ul> vers le couloir oublié
    k.ladder(2525, 228, 190);
    k.plat(2480, 250, 1080, 22, { oneway: true, cls: 'is-mezzanine' });
    k.deco('deco-corridor', 2480, 0, 1080, 250);
    k.sign(2620, 60, 320, 'Couloir de service · <em>absent du plan</em>', { cls: 'is-dusty' });
    k.deco('deco-frame', 2700, 80, 120, 150);
    k.deco('deco-frame', 2930, 80, 120, 150);
    k.npc(3290, 246, null, { src: PHOTO(), id: 'photo', w: 104, h: 130, alt: DATA.texts.alt['photo-pere'], interact: 'photo', verb: 'Regarder', cls: 'is-photo' });
    k.prop('portal', '0 0 120 160', 3420, 70, 120, 160, { id: 'portal', cls: 'is-hidden fx-portal' });
    // Sous la mezzanine : le reste du hall
    k.card(2700, 420, 'z1-wikipedia', { w: 200 });
    k.card(3000, 420, 'z2-philae', { w: 200 });
    k.sign(3260, 420, 260, 'Salles 2006 – 2026 : <strong>fermées pour rénovation</strong>', { cls: 'is-closed' });
  },

  handlers: {
    async enter(api) {
      if (api.flag('museum-inside')) return;
      await api.cinematic(async () => {
        await api.fx('fade', true);
        api.place(1180, 560);
        api.el('facade')?.classList.add('is-behind');
        ['prof', 'ami1', 'ami2', 'ami3'].forEach((id, i) => {
          const el = api.el(id);
          show(el);
          el.style.transition = 'none';
          el.style.left = 1250 + i * 55 + 'px';
          el.style.opacity = '1';
        });
        await api.fx('fade', false);
        await api.say('intro-musee');
        ['ami1', 'ami2', 'ami3'].forEach((id, i) => api.tween(api.el(id), { x: 2300 + i * 80, ms: 2400 }));
        api.tween(api.el('prof'), { x: 2200, ms: 2600 });
        await api.wait(2600);
        ['prof', 'ami1', 'ami2', 'ami3'].forEach((id) => show(api.el(id), false));
        api.objective(DATA.texts.objectives.steps.photo);
        api.flag('museum-inside', true);
        api.checkpoint(1180, 560, true);
      });
    },
    guide(api) {
      api.say([
        { who: 'voix', text: 'Le guide : Bienvenue ! Chaque salle raconte vingt ans de réussites humaines.', emotion: 'joie' },
        { who: 'voix', text: 'Le guide : Lis les cartes du musée avec E. Et ne monte pas sur les lettres… enfin, si tu y tiens.', emotion: 'calme' },
      ]);
    },
    async photo(api) {
      await api.cinematic(async () => {
        await api.walkTo(3200);
        api.player.facing = 1;
        api.focusCamera(3330);
        await api.say('intro-photo');
        const portal = api.el('portal');
        show(portal);
        portal.classList.add('is-opening');
        api.sfx('portal');
        await api.wait(900);
        await api.say('intro-portail');
        await api.walkTo(3400, 0.5);
        api.player.el.classList.add('is-sucked');
        await api.wait(900);
        api.player.el.classList.remove('is-sucked');
        api.flag('intro-done', true);
      });
      api.goto('antarctica');
    },
  },

  async onEnter(api, { fresh }) {
    if (api.flag('museum-inside')) {
      // Reprise d'une sauvegarde : déjà dans le hall
      api.el('facade')?.classList.add('is-behind');
      api.objective(DATA.texts.objectives.steps.photo);
      return;
    }
    if (!fresh) return;
    await api.cinematic(async () => {
      api.player.el.classList.add('is-hidden');
      api.focusCamera(560);
      const bus = api.el('bus');
      if (!bus) return;
      bus.classList.add('is-driving');
      await api.tween(bus, { x: 40, ms: 2600, ease: 'cubic-bezier(.2,.7,.3,1)' });
      if (!bus.isConnected) return; // la partie a changé de salle entre-temps
      bus.classList.remove('is-driving');
      ['prof', 'ami1', 'ami2', 'ami3'].forEach((id) => show(api.el(id)));
      api.player.el.classList.remove('is-hidden');
      await api.wait(500);
      if (!bus.isConnected) return;
      await api.say('intro-bus');
      ['prof', 'ami1', 'ami2', 'ami3'].forEach((id, i) => {
        const el = api.el(id);
        if (!el) return;
        api.tween(el, { x: 740 + i * 8, ms: 1800 + i * 200 });
        setTimeout(() => (el.style.opacity = '0'), 1800 + i * 200);
      });
      await api.wait(900);
    });
    if (api.G.level !== museumIn) return; // la partie a changé de salle pendant l'intro
    api.toast('Avance avec ← →, saute avec Espace. Entre dans le musée.', 4200);
  },
};

// =====================================================================
// 2. LA CLAIRIÈRE : le père assemble la carte et la cache dans les racines d'une pousse
// =====================================================================
export const planting = {
  id: 'planting',
  domId: 'zone-planting',
  era: '2026',
  char: 'pere',
  width: 2300,
  yearLabel: '2026',
  title: 'La clairière · fin du voyage de Pingu',
  objective: DATA.texts.objectives.steps.plantation,
  spawn: [120, 560],

  build(k) {
    k.ground(0, 2300, 'is-grass');
    k.deco('deco-tree', 260, 0, 140, 280, { style: { top: 'auto' } });
    k.deco('deco-tree', 1880, 0, 140, 280, { style: { top: 'auto' } });
    k.plat(520, 560, 120, 26, { cls: 'is-log', oneway: true });
    k.plat(700, 500, 120, 26, { cls: 'is-log', oneway: true });
    k.sign(560, 330, 300, 'Les cinq fragments vibrent dans ton sac…', { cls: 'is-hint' });
    k.deco('deco-soil is-empty', 1080, 0, 360, 80, { id: 'soil', style: { top: 'auto' } });
    k.prop('map-complete', '0 0 120 120', 1180, 330, 120, 120, { id: 'map', cls: 'is-hidden fx-glow' });
    k.prop('plant-sprout', '0 0 80 120', 1220, 568, 80, 120, { id: 'sprout', cls: 'is-hidden is-front' });
    k.prop('plant-planted', '0 0 80 120', 1220, 568, 80, 120, { id: 'planted', cls: 'is-hidden is-front' });
    k.prop('portal', '0 0 120 160', 1600, 440, 120, 160, { id: 'portal', cls: 'is-hidden fx-portal' });
    k.trigger(1000, 60, 'plant');
  },

  handlers: {
    async plant(api) {
      await api.cinematic(async () => {
        await api.walkTo(1110);
        api.player.facing = 1;
        api.focusCamera(1260);
        // Les cinq fragments sortent du sac et s'assemblent
        const pieces = FRAGMENTS.map((f, i) => {
          const s = useSvg('frag-' + f, '0 0 40 40', { class: 'fx-frag' });
          s.style.left = 1130 + i * 30 + 'px';
          s.style.top = 560 - i * 12 + 'px';
          api.G.zoneEl.append(s);
          return s;
        });
        api.sfx('collect');
        await api.wait(500);
        pieces.forEach((s, i) => {
          s.style.left = 1220 + Math.cos((i / 5) * Math.PI * 2) * 60 + 'px';
          s.style.top = 370 + Math.sin((i / 5) * Math.PI * 2) * 60 + 'px';
        });
        await api.wait(900);
        pieces.forEach((s) => {
          s.style.left = '1220px';
          s.style.top = '370px';
          s.style.opacity = '0';
        });
        await api.wait(600);
        pieces.forEach((s) => s.remove());
        show(api.el('map'));
        api.sfx('power');
        const lines = DATA.dialogues.plantation;
        await api.say([lines[0]]);
        // La pousse, la carte qui descend dans les racines
        show(api.el('sprout'));
        await api.wait(400);
        const map = api.el('map');
        map.classList.add('is-burying');
        await api.wait(1100);
        show(map, false);
        await api.say([lines[1], lines[2]]);
        show(api.el('sprout'), false);
        show(api.el('planted'));
        api.el('soil').classList.remove('is-empty');
        api.el('soil').classList.add('is-planted');
        api.sfx('click');
        await api.say([lines[3], lines[4]]);
        api.flag('planted', true);
        // Le portail emporte Pingu
        const portal = api.el('portal');
        show(portal);
        portal.classList.add('is-opening');
        api.sfx('portal');
        await api.wait(700);
        await api.walkTo(1620, 0.55);
        api.player.el.classList.add('is-sucked');
        await api.wait(900);
        api.player.el.classList.add('is-hidden');
        api.focusCamera(1260);
        api.el('planted').classList.add('is-closeup');
        await api.wait(1800);
        api.player.el.classList.remove('is-sucked', 'is-hidden');
      });
      api.goto('museum-out');
    },
  },

  onEnter(api) {
    api.toast('Dernière étape du voyage de Pingu.', 3000);
  },
};

// =====================================================================
// 3. RETOUR EN 2026 : le fils sort du musée et retrouve l'arbre au ruban rouge
// =====================================================================
export const museumOut = {
  id: 'museum-out',
  domId: 'zone-museum-out',
  era: '2026',
  char: 'fils',
  width: 3400,
  yearLabel: '2026',
  title: 'Retour au présent',
  objective: DATA.texts.objectives.steps['retour-2026'],
  spawn: [240, 200],

  build(k) {
    k.ground(0, 3400, 'is-street');
    // Hall intérieur (0 à 600)
    k.deco('deco-hall', 0, 0, 600, 640);
    k.deco('deco-frame', 120, 140, 120, 150);
    k.deco('deco-frame', 330, 140, 120, 150);
    k.prop('portal', '0 0 120 160', 200, 120, 120, 160, { id: 'portal-in', cls: 'fx-portal is-hidden' });
    k.portal(480, 480, 'exit', 'Sortie du musée →', 'outside', { cls: 'is-door', w: 100, h: 160 });
    // Façade vue de la rue
    k.prop('museum-front', '0 0 640 400', 620, 248, 640, 400, { id: 'facade', cls: 'is-behind' });
    k.deco('deco-tree', 1320, 0, 140, 280, { style: { top: 'auto' } });
    k.text(1560, 556, 200, 'Banc offert par la promotion 2006', { cls: 'is-bench' });
    k.deco('deco-tree', 1880, 0, 140, 280, { style: { top: 'auto' } });
    k.plat(1800, 470, 130, 24, { oneway: true, cls: 'is-branch' });
    k.sign(2050, 380, 260, 'Jardin du musée · <em>arbre planté vers 2026, origine inconnue</em>', { cls: 'is-plaque' });
    // L'arbre (même ruban rouge, même symbole dans les racines que la pousse)
    k.prop('tree-2026', '0 0 240 360', 2360, 224, 320, 480, { id: 'tree', cls: 'is-tree' });
    k.deco('g-roots', 2440, 560, 160, 80, { id: 'roots' });
    k.prop('map-rolled', '0 0 40 40', 2490, 600, 60, 60, { id: 'map', cls: 'is-hidden fx-glow' });
    k.portal(2900, 470, 'to2046', 'Vers 2046', 'f-conflict', { cls: 'is-hidden', locked: 'Il te faut la carte de ton père.' });
  },

  handlers: {
    async 'portal:exit'(api) {
      await api.cinematic(async () => {
        await api.fx('fade', true);
        api.place(980, 560);
        await api.fx('fade', false);
      });
      api.objective('Cherche la pousse plantée par ton père');
      api.checkpoint(980, 560, true);
    },
    async tree(api) {
      if (api.state.hasMap) return api.toast('Les racines sont vides : tu as déjà la carte.');
      await api.cinematic(async () => {
        await api.walkTo(2420);
        api.player.facing = 1;
        api.el('tree').classList.add('is-glowing');
        api.sfx('power');
        await api.wait(700);
        const map = api.el('map');
        show(map);
        map.classList.add('is-rising');
        await api.wait(1000);
        await api.say('arbre');
        show(map, false);
        api.setMap(true);
        api.sfx('collect');
        const p = api.el('to2046');
        show(p);
        api.unlock('to2046');
        api.sfx('portal');
      });
      api.objective('Utilise la carte : entre dans le portail vers 2046');
    },
    async 'portal:to2046'(api) {
      await api.cinematic(async () => {
        await api.say('depart-2046');
        await api.walkTo(2930, 0.5);
        api.player.el.classList.add('is-sucked');
        await api.wait(800);
        api.player.el.classList.remove('is-sucked');
      });
      api.goto('f-conflict');
    },
  },

  async onEnter(api, { fresh }) {
    // Le roots (div) devient interactif ici : on le branche après la construction
    const roots = api.el('roots');
    roots.dataset.interact = 'tree';
    roots.dataset.label = 'Fouiller les racines';
    api.track(roots);
    if (api.state.hasMap) {
      show(api.el('to2046'));
      api.unlock('to2046');
      api.objective('Utilise la carte : entre dans le portail vers 2046');
      return;
    }
    if (!fresh) return;
    await api.cinematic(async () => {
      const p = api.el('portal-in');
      show(p);
      p.classList.add('is-opening');
      await api.wait(900);
      show(p, false);
      await api.say('retour-2026');
    });
    api.toast('Sors du musée par la porte de droite.', 3200);
  },
};
