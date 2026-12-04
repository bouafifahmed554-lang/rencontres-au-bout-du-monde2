// js/levels/future.js : 2046, le fils restaure le monde avec l'héritage de son père
// (la carte et ses cinq pouvoirs), suit six indices et découvre le laboratoire secret.
// Tout ce qui se passe en 2046 est imaginaire et présenté comme tel.
import { DATA } from '../generated/assets.js';
import { useSvg } from '../core/dom.js';
import { SVG } from '../generated/assets.js';

const OBJ = DATA.texts.objectives;
const show = (el, v = true) => el && el.classList.toggle('is-hidden', !v);
const NEXT_LOCK = 'Restaure d’abord cette partie du monde.';

/** Indice <span> : un objet trouvé dans le décor. */
function clue(k, x, y, n, content, label, cls = '') {
  return k.item(x, y, 'clue' + n, content, { cls: 'is-clue ' + cls, label, w: 52, h: 52 });
}

function restoreMachine(k, x, label) {
  return k.machine(x, 540, 110, 100, 'restore', label, { verb: 'Restaurer' });
}

// =====================================================================
// 2046 · ZONE 1 · Conflits : coopération et reconstruction
// =====================================================================
export const fConflict = {
  id: 'f-conflict',
  domId: 'zone-2046-conflict',
  era: '2046',
  char: 'fils',
  width: 3900,
  yearLabel: '2046',
  title: 'Monde imaginaire · Les villes en ruine',
  objective: OBJ.steps['futur-2046'],
  spawn: [140, 560],

  build(k) {
    k.deco('deco-year', 260, 60, 600, 200, { html: '2046' });
    k.deco('deco-ruinscape', 0, 120, 3900, 520);
    k.ground(0, 700, 'is-rubble');
    k.card(240, 380, 'z6-villes-reconstruites');
    k.sign(480, 300, 240, '2046 · <em>salle imaginaire</em> : ce futur n’existe pas encore. À toi de le changer.', { cls: 'is-fiction' });
    // Immeubles instables : blocs qui tombent
    k.deco('deco-void', 700, 640, 500, 80);
    k.plat(760, 560, 110, 26, { fall: true, cls: 'is-concrete' });
    k.plat(910, 500, 110, 26, { fall: true, cls: 'is-concrete' });
    k.plat(1060, 560, 110, 26, { fall: true, cls: 'is-concrete' });
    k.ground(1200, 800, 'is-rubble');
    k.checkpoint(1240);
    // Débris qui tombent par intermittence (Bouclier, touche 2)
    k.sign(1300, 350, 220, 'Chutes de débris : passe au bon moment ou active ton <strong>Bouclier</strong> (2).', { cls: 'is-hint' });
    const d1 = k.hazard(1440, 300, 70, 340, 'danger', { cls: 'is-debris', label: 'Chute de débris' });
    d1.dataset.blink = '1.2,1.5,0';
    const d2 = k.hazard(1720, 300, 70, 340, 'danger', { cls: 'is-debris', label: 'Chute de débris' });
    d2.dataset.blink = '1.2,1.5,1.1';
    k.deco('deco-wire', 1560, 560, 140, 80);
    clue(k, 1600, 548, 1, null, 'Une écharpe rouge usée, prise dans les barbelés', 'is-scarf');
    // Le pont détruit : on le reconstruit en coopérant (<progress>)
    k.robotImg(1860, 640, 'robot-walker-calm', 70, { id: 'builder1', alt: 'Robot bâtisseur' });
    k.npc(1940, 640, 'npc-herd-2', { id: 'citizen', alt: 'Une habitante de 2046' });
    k.deco('deco-void', 2000, 640, 420, 80);
    k.bridge(2000, 600, 420, 'bridge', 0);
    k.machine(1770, 520, 96, 50, 'coop1', 'Coopérer', { verb: 'Aider le robot' });
    k.machine(1885, 520, 96, 50, 'coop2', 'Coopérer', { verb: 'Aider l’habitante' });
    k.ground(2420, 1480, 'is-rubble');
    k.checkpoint(2460);
    k.deco('deco-engraving', 2560, 420, 120, 120);
    clue(k, 2595, 548, 2, useSvg('map-symbol', '0 0 24 24', { class: 'clue-symbol' }), 'Un symbole gravé : un losange en cinq parts');
    k.door(3000, 440, 200, 'p-z6-paix');
    restoreMachine(k, 3260, '☮<br>Machine de paix');
    k.portal(3620, 490, 'exit', 'Vers la zone polluée →', 'f-pollution', { locked: NEXT_LOCK });
  },

  handlers: {
    'collect:clue1': (api) => api.addClue(1),
    'collect:clue2': (api) => api.addClue(2),
    coop1: (api, el) => coop(api, el, 'coop1'),
    coop2: (api, el) => coop(api, el, 'coop2'),
    async restore(api) {
      if (!api.flag('open:p-z6-paix')) return api.toast('La porte est encore fermée.');
      if (api.state.restored.includes('conflict')) return api.toast('La paix est revenue ici.');
      await api.cinematic(async () => {
        api.sfx('power');
        api.restore('conflict');
        await api.say([{ who: 'fils', text: 'La valeur PAIX de la carte… Les gens reconstruisent ensemble !', emotion: 'joie' }]);
      });
      api.unlock('exit', 'Le passage vers la zone polluée est ouvert.');
    },
  },

  onEnter(api, { fresh }) {
    if (api.state.restored.includes('conflict')) {
      api.G.zoneEl.classList.add('is-restored');
      api.unlock('exit');
    }
    const c = api.flag('coop') || [];
    setCoop(api, c);
    if (fresh) api.toast('Le fils de Pingu arrive en 2046. La carte de son père le guide.', 3600);
  },
};
function coop(api, el, id) {
  const c = api.flag('coop') || [];
  if (c.includes(id)) return api.toast('Déjà fait : il faut aider l’autre aussi.');
  c.push(id);
  api.flag('coop', c);
  api.sfx('click');
  setCoop(api, c);
  api.toast(c.length < 2 ? 'Le pont progresse : seul, on ne reconstruit qu’à moitié…' : 'Ensemble, le pont est reconstruit !', 3000);
}
function setCoop(api, c) {
  const b = api.el('bridge');
  b.value = c.length * 50;
  api.refresh(b, 600);
  c.forEach((id) => api.el(id)?.classList.add('is-on'));
}

// =====================================================================
// 2046 · ZONE 2 · Pollution extrême : énergies propres + régulateur <input type=range>
// =====================================================================
export const fPollution = {
  id: 'f-pollution',
  domId: 'zone-2046-pollution',
  era: '2046',
  char: 'fils',
  width: 3900,
  yearLabel: '2046',
  title: 'Monde imaginaire · Le ciel brun',
  objective: 'Relance les énergies propres et fais baisser la pollution',
  spawn: [140, 560],

  build(k) {
    k.zone.style.setProperty('--pollution', '1');
    k.deco('deco-smog', 0, 0, 3900, 720);
    k.deco('deco-year', 240, 60, 600, 200, { html: '2046' });
    k.deco('deco-factory', 0, 300, 520, 340);
    k.ground(0, 3900, 'is-ash');
    k.card(240, 380, 'z6-air-respirable');
    k.sign(520, 260, 260, 'Réactive les <strong>3 installations</strong> d’énergie propre, puis baisse la pollution avec le régulateur.', { cls: 'is-hint' });
    // Installation 1 : sur une plateforme
    k.plat(600, 520, 160, 26, { oneway: true, cls: 'is-metal' });
    k.switch(660, 488, 'sw-wind', 'Éoliennes', { on: 'eco', caption: 'Éoliennes' });
    // Boue nettoyable (Nettoyage, touche 3)
    k.hazard(860, 612, 220, 28, 'pollution', { cls: 'is-sludge', label: 'Boue polluée' });
    // Installation 2 : en haut d'une échelle
    k.wall(1180, 330, 200, 310, { cls: 'is-plant' });
    k.ladder(1126, 300, 340);
    k.plat(1110, 330, 80, 18, { oneway: true, cls: 'is-metal' });
    k.switch(1260, 298, 'sw-solar', 'Panneaux solaires', { on: 'eco', caption: 'Solaire' });
    k.checkpoint(1420);
    // Installation 3 : derrière une coulée de boue (Nettoyage obligatoire)
    k.sign(1500, 400, 230, 'Une coulée de boue toxique : utilise le <strong>Nettoyage</strong> (touche 3).', { cls: 'is-hint' });
    k.hazard(1560, 470, 120, 170, 'pollution', { cls: 'is-sludgewall', id: 'sludgewall', label: 'Coulée de boue' });
    k.switch(1760, 608, 'sw-hydro', 'Centrale hydraulique', { on: 'eco', caption: 'Hydraulique' });
    // Régulateur de pollution <input type="range">
    k.deco('deco-console', 1960, 470, 300, 170);
    k.range(1980, 548, 260, 'smog', { min: 0, max: 100, value: 100, label: 'Régulateur de pollution' });
    k.sign(1990, 488, 250, 'Pollution : <strong data-id="pct">100 %</strong>', { cls: 'is-readout' });
    // Nuage toxique : solide tant que la pollution dépasse 20 %
    const cloud = k.wall(2350, 0, 90, 640, { cls: 'is-toxic', id: 'toxic' });
    cloud.dataset.hazard = 'pollution';
    k.checkpoint(2480);
    clue(k, 2620, 548, 3, null, 'Une photo déchirée d’un bébé pingouin dans une écharpe', 'is-torn');
    k.trigger(2950, 40, 'voice');
    k.door(3150, 440, 200, 'p-z6-planete');
    restoreMachine(k, 3380, '♻<br>Purificateur');
    k.portal(3700, 490, 'exit', 'Vers l’usine des robots →', 'f-robots', { locked: NEXT_LOCK });
  },

  handlers: {
    'collect:clue3': (api) => api.addClue(3),
    voice: (api) => api.addClue(4),
    eco(api) {
      const n = ['sw-wind', 'sw-solar', 'sw-hydro'].filter((id) => api.el(id).checked).length;
      api.flag('eco', n);
      const r = api.el('smog');
      r.min = String(Math.max(0, 100 - n * 30 - (n === 3 ? 10 : 0)));
      api.toast(n < 3 ? `Énergies propres : ${n} / 3. Le régulateur descend jusqu’à ${r.min} %.` : 'Les 3 énergies propres tournent ! Baisse la pollution sous 20 % avec le régulateur.', 3400);
      if (Number(r.value) < Number(r.min)) r.value = r.min;
      smog(api, r);
    },
    smog: (api, el) => smog(api, el),
    async restore(api) {
      if (!api.flag('open:p-z6-planete')) return api.toast('La porte est encore fermée.');
      if (api.state.restored.includes('pollution')) return api.toast('L’air est redevenu respirable.');
      await api.cinematic(async () => {
        api.sfx('power');
        api.G.zoneEl.style.setProperty('--pollution', '0');
        api.restore('pollution');
        await api.say([{ who: 'fils', text: 'La valeur PLANÈTE… Le ciel redevient bleu. Papa aurait aimé voir ça.', emotion: 'joie' }]);
      });
      api.unlock('exit', 'Le passage vers l’usine des robots est ouvert.');
    },
  },

  onEnter(api) {
    const r = api.el('smog');
    ['sw-wind', 'sw-solar', 'sw-hydro'].slice(0, api.flag('eco') || 0).forEach((id) => {
      api.el(id).checked = true;
      api.el(id).classList.add('is-on');
    });
    const n = api.flag('eco') || 0;
    r.min = String(Math.max(0, 100 - n * 30 - (n === 3 ? 10 : 0)));
    r.value = String(api.flag('smog') ?? 100);
    smog(api, r);
    if (api.state.restored.includes('pollution')) {
      api.G.zoneEl.style.setProperty('--pollution', '0');
      api.G.zoneEl.classList.add('is-restored');
      api.unlock('exit');
    }
  },
};
function smog(api, r) {
  const v = Math.max(Number(r.min), Number(r.value));
  r.value = String(v);
  api.flag('smog', v);
  api.G.zoneEl.style.setProperty('--pollution', (v / 100).toFixed(2));
  const pct = api.G.zoneEl.querySelector('[data-id="pct"]');
  if (pct) pct.textContent = v + ' %';
  const cloud = api.el('toxic');
  const clear = v <= 20;
  if (clear !== cloud.classList.contains('is-clear')) {
    cloud.classList.toggle('is-clear', clear);
    cloud.dataset.solid = clear ? 'off' : '';
    cloud.dataset.hazard = clear ? 'off' : 'pollution';
    api.refresh(cloud, 1200);
    if (clear) {
      api.sfx('door');
      api.toast('Le nuage toxique se dissipe !');
    }
  }
}

// =====================================================================
// 2046 · ZONE 3 · Robots incontrôlés : apaisement, ralenti, systèmes à désactiver
// =====================================================================
export const fRobots = {
  id: 'f-robots',
  domId: 'zone-2046-robots',
  era: '2046',
  char: 'fils',
  width: 4100,
  yearLabel: '2046',
  title: 'Monde imaginaire · L’usine automatisée',
  objective: 'Apaise les robots et trouve les derniers indices',
  spawn: [140, 560],

  build(k) {
    k.deco('deco-year', 260, 60, 600, 200, { html: '2046' });
    k.deco('deco-factoryline', 0, 260, 4100, 380);
    k.ground(0, 900, 'is-metal');
    k.card(220, 380, 'z6-ia-pour-tous');
    k.sign(470, 330, 240, 'L’IA n’est pas mauvaise par nature. Le danger, c’est une technologie sans responsabilité.', { cls: 'is-fiction' });
    k.robot(620, 568, 'walker', { x1: 420, x2: 860, speed: 80, chase: true });
    // Fosse : des drones hostiles ; apaisés, ils deviennent des plateformes
    k.sign(700, 220, 220, 'Apaise les drones (4) : ils te porteront au-dessus du vide.', { cls: 'is-hint' });
    k.deco('deco-void', 900, 640, 600, 80);
    k.robot(1000, 520, 'drone', { x1: 960, x2: 1080, speed: 50 });
    k.robot(1230, 470, 'drone', { x1: 1190, x2: 1300, speed: 50 });
    k.ground(1500, 1100, 'is-metal');
    k.checkpoint(1540);
    // Barrière laser défaillante : on désactive le système
    k.switch(1720, 608, 'sw-fence', 'Désactiver la barrière laser', { on: 'fence', caption: 'Barrière' });
    const f = k.hazard(1900, 360, 22, 280, 'electric', { cls: 'is-laser is-fence', id: 'fence', label: 'Barrière laser' });
    f.dataset.blink = '3,0.6,0';
    k.deco('deco-portaltrace', 2060, 500, 160, 140);
    clue(k, 2120, 560, 5, null, 'Des traces de portail temporel', 'is-trace');
    k.robotImg(2380, 640, 'robot-guardian', 90, { id: 'guardian', alt: DATA.texts.alt['robot-gardien'] });
    k.checkpoint(2600);
    k.robot(2800, 568, 'walker', { x1: 2650, x2: 3200, speed: 120, chase: true });
    k.ground(2600, 1500, 'is-metal');
    k.door(3300, 440, 200, 'p-z6-intelligence');
    restoreMachine(k, 3540, '⚙<br>Réinitialiser');
    k.portal(3880, 490, 'exit', 'Laboratoire secret →', 'lab', { locked: NEXT_LOCK });
  },

  handlers: {
    'collect:clue5': (api) => api.addClue(5),
    async guardian(api, el) {
      delete el.dataset.interact;
      await api.addClue(6);
      api.toast('Le gardien te laisse passer.');
    },
    fence(api, el) {
      const f = api.el('fence');
      if (el.checked) {
        delete f.dataset.blink;
        f.dataset.hazard = 'off';
        f.classList.add('is-off');
        api.toast('Système désactivé : la barrière laser s’éteint.');
      }
    },
    async restore(api) {
      if (!api.flag('open:p-z6-intelligence')) return api.toast('La porte est encore fermée.');
      if (api.state.restored.includes('robots')) return api.toast('Les robots travaillent de nouveau pour tout le monde.');
      await api.cinematic(async () => {
        api.sfx('power');
        api.calmAll();
        api.restore('robots');
        await api.say([{ who: 'fils', text: 'La valeur INTELLIGENCE : des machines utiles, guidées par des humains responsables.', emotion: 'détermination' }]);
      });
      if (api.state.clues.length < 6) api.toast(`Il te manque des indices : ${api.state.clues.length} / 6.`, 3600);
      else api.unlock('exit', 'Le laboratoire secret est accessible…');
    },
    'portal:exit'(api, a) {
      if (api.state.clues.length < 6) return api.toast(`Il te manque des indices : ${api.state.clues.length} / 6.`, 3600);
      api.goto('lab');
    },
  },

  onEnter(api) {
    const g = api.el('guardian');
    g.dataset.interact = 'guardian';
    g.dataset.label = 'Approcher';
    api.track(g);
    if (api.state.clues.includes(6)) delete g.dataset.interact;
    if (api.state.restored.includes('robots')) {
      api.calmAll();
      api.G.zoneEl.classList.add('is-restored');
      if (api.state.clues.length >= 6) api.unlock('exit');
    }
    api.objective(OBJ.zones['6'] + ` (${api.state.clues.length} / 6)`);
  },
};

// =====================================================================
// LABORATOIRE SECRET · la révélation du père devenu robot
// =====================================================================
export const lab = {
  id: 'lab',
  domId: 'zone-lab',
  era: 'lab',
  char: 'fils',
  width: 2600,
  yearLabel: '2046 · Laboratoire secret',
  title: 'Le laboratoire abandonné',
  objective: OBJ.steps.labo,
  spawn: [120, 560],

  build(k) {
    k.deco('deco-labwall', 0, 0, 2600, 640);
    k.ground(0, 2600, 'is-labfloor');
    k.card(240, 380, 'z6-voyage-temporel');
    k.door(700, 440, 200, 'p-labo', { cls: 'is-tech' });
    k.deco('deco-crt', 900, 520, 110, 100);
    k.deco('deco-crt', 1040, 470, 90, 80);
    k.text(1180, 520, 180, 'Journal : « transfert de conscience… sujet n° 1 : explorateur, écharpe rouge »', { cls: 'is-log' });
    k.deco('deco-capsule', 1640, 250, 260, 390);
    const robot = k.deco('robot-pingu', 1700, 487, 136, 170, { id: 'robot', html: SVG.robot });
    robot.setAttribute('role', 'img');
    robot.setAttribute('aria-label', DATA.texts.alt['pingu-robot']);
    k.prop('photo-frame', '0 0 120 150', 1500, 160, 120, 150, { id: 'flash-photo', cls: 'is-hidden is-flashback' });
    k.trigger(1450, 40, 'approach');
  },

  handlers: {
    async approach(api) {
      const robot = api.el('robot');
      await api.cinematic(async () => {
        await api.walkTo(1560, 0.5);
        api.player.facing = 1;
        api.focusCamera(1700);
        await api.say('labo');
        robot.classList.add('is-awake');
        api.el('capsule')?.classList.add('is-awake');
        api.G.zoneEl.classList.add('is-awake');
        api.sfx('power');
        await api.wait(1400);
        const rev = DATA.dialogues.revelation;
        await api.say(rev.slice(0, 2));
        api.revealRobot();
        // Flash-back : la photo du musée
        show(api.el('flash-photo'));
        await api.say(rev.slice(2, 5));
        show(api.el('flash-photo'), false);
        await api.say(rev.slice(5));
        await api.walkTo(1630, 0.4);
        await api.say('fin');
      });
      api.victory();
    },
  },

  onEnter(api, { fresh }) {
    if (fresh) api.toast('Un code à 4 chiffres protège la porte. Relis la légende du portail.', 4000);
  },
};
