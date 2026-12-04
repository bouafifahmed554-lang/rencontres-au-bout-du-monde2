// js/levels/past.js : le voyage du père Pingu, de l'Antarctique (2006) jusqu'en 2026.
// Une zone par période : chaque mécanique est une balise HTML liée au thème de l'époque.
import { DATA } from '../generated/assets.js';

const OBJ = DATA.texts.objectives.zones;
const LOCK = 'Trouve d’abord le fragment de cette époque.';
const show = (el, v = true) => el && el.classList.toggle('is-hidden', !v);

/** Portail de sortie (lien <a>) verrouillé jusqu'au fragment de la zone. */
function exit(k, x, goto, label) {
  return k.portal(x, 490, 'exit', label, goto, { locked: LOCK });
}
function unlockIfDone(api, frag, msg) {
  if (api.state.fragments.includes(frag)) api.unlock('exit', msg);
}

// =====================================================================
// ANTARCTIQUE : le père quitte son troupeau
// =====================================================================
export const antarctica = {
  id: 'antarctica',
  domId: 'zone-antarctica',
  era: 'past',
  char: 'pere',
  width: 3400,
  yearLabel: '2006 · Antarctique',
  title: 'Le départ de Pingu',
  objective: OBJ['0'],
  spawn: [330, 560],

  build(k) {
    k.ground(0, 920, 'is-ice');
    k.deco('deco-sea', 920, 600, 340, 120);
    k.plat(940, 590, 140, 24, { move: '160,0,3.4', cls: 'is-floe', oneway: true });
    k.ground(1260, 640, 'is-ice');
    k.checkpoint(1320);
    k.text(1460, 520, 230, 'Antarctique, 2006. Au loin : les montagnes… et le reste du monde.', { cls: 'is-snowsign' });
    k.text(1700, 440, 120, '❄', { cls: 'is-snowsign is-small' });
    // Falaise de glace : échelle <ul> puis replat
    k.ladder(1846, 366, 274, { cls: 'is-ice' });
    k.plat(1826, 400, 90, 18, { oneway: true, cls: 'is-icelip' });
    k.wall(1900, 400, 620, 240, { cls: 'is-icecliff' });
    k.sign(2000, 300, 340, 'Empreintes fraîches : un explorateur est passé par là.', { cls: 'is-hint' });
    k.stairs([
      [2540, 470, 110],
      [2670, 550, 110],
    ], { cls: 'is-ice', label: 'Marches de glace' });
    k.ground(2780, 620, 'is-ice');
    k.sign(3000, 360, 240, 'Les montagnes ↗<br>Le monde ↗', { cls: 'is-signpost' });
    k.trigger(3180, 60, 'leave');
    // Le troupeau
    k.npc(40, 640, 'npc-herd-1', { id: 'herd1', alt: DATA.texts.alt.herd1, interact: 'herd', verb: 'Dire au revoir' });
    k.npc(120, 640, 'npc-herd-2', { alt: 'Ami du père, petit et dodu' });
    k.npc(190, 640, 'npc-herd-3', { alt: 'Pingouin du troupeau', flip: true });
    k.npc(245, 640, 'npc-herd-3', { alt: 'Pingouin du troupeau', w: 60, h: 75 });
    k.npc(560, 640, 'npc-herd-3', { alt: 'Pingouin du troupeau', flip: true });
    k.npc(620, 640, 'npc-herd-3', { alt: 'Pingouin du troupeau', w: 60, h: 75 });
  },

  handlers: {
    herd(api) {
      api.say([{ who: 'herd1', text: 'Va, Pingu. Et reviens-nous avec plein d’histoires !', emotion: 'joie' }]);
    },
    async leave(api) {
      await api.cinematic(async () => {
        await api.walkTo(3290, 0.6);
        await api.say([{ who: 'pere', text: 'Derrière ces montagnes… vingt ans d’histoire humaine m’attendent.', emotion: 'détermination' }]);
      });
      api.goto('z2006');
    },
  },

  async onEnter(api, { fresh }) {
    if (!fresh) return;
    await api.cinematic(async () => {
      api.focusCamera(330);
      await api.wait(400);
      await api.say('antarctique');
    });
    api.toast('Tu incarnes maintenant Pingu, le père. Direction : les montagnes !', 4200);
  },
};

// =====================================================================
// ZONE 1 · 2006-2010 · Internet et révolution numérique · fragment INTELLIGENCE
// =====================================================================
export const z2006 = {
  id: 'z2006',
  domId: 'zone-2006',
  era: 'past',
  char: 'pere',
  width: 3900,
  yearLabel: '2006 – 2010',
  title: 'Les débuts d’une nouvelle ère',
  objective: OBJ['1'],
  spawn: [120, 560],

  build(k) {
    k.deco('deco-year', 300, 60, 600, 200, { html: '2006' });
    k.ground(0, 720, 'is-pixel');
    k.deco('deco-crt', 120, 540, 110, 100);
    k.card(240, 360, 'z1-twitter');
    k.card(480, 360, 'z1-wikipedia');
    // Fenêtres de navigateur : plateformes au-dessus des câbles
    k.deco('deco-cables', 720, 640, 780, 80);
    k.plat(760, 540, 190, 30, { cls: 'is-window', label: 'Mon blog — 2006' });
    k.plat(1010, 460, 190, 30, { cls: 'is-window', label: 'Forum des curieux' });
    k.plat(1270, 540, 190, 30, { cls: 'is-window', label: 'Wiki libre' });
    k.ground(1500, 800, 'is-pixel');
    k.checkpoint(1540);
    // Puzzle de connexion : 3 interrupteurs <input type=checkbox>
    k.sign(1560, 420, 230, 'Réseau hors ligne : active le <strong>Wi-Fi</strong>, le <strong>serveur</strong> et le <strong>câble</strong> pour relier les deux rives.', { cls: 'is-hint' });
    k.switch(1650, 608, 'sw-wifi', 'Interrupteur Wi-Fi', { on: 'net', caption: 'Wi-Fi' });
    k.tramp(1760, 606, 96, 'Envoyer ▲', 1300, { aria: 'Bouton Envoyer (ressort)' });
    k.plat(1830, 330, 210, 30, { oneway: true, cls: 'is-window', label: 'Serveur central' });
    k.switch(1940, 298, 'sw-server', 'Interrupteur du serveur', { on: 'net', caption: 'Serveur' });
    k.card(1850, 160, 'z1-iphone', { w: 190 });
    k.deco('deco-rack', 2110, 330, 170, 310);
    k.ladder(2120, 300, 340);
    k.plat(2100, 330, 170, 22, { oneway: true, cls: 'is-rack' });
    k.switch(2200, 298, 'sw-cable', 'Interrupteur du câble', { on: 'net', caption: 'Câble' });
    // Pont de connexion (apparaît quand le réseau est relié)
    k.deco('deco-cables', 2300, 640, 600, 80);
    const br = k.plat(2300, 600, 600, 22, { id: 'netbridge', cls: 'is-netbridge is-off' });
    br.dataset.solid = 'off';
    k.ground(2900, 1000, 'is-pixel');
    k.checkpoint(2960);
    k.card(3020, 360, 'z1-app-store');
    k.card(3250, 360, 'z1-khan-academy', { w: 150 });
    k.door(3440, 440, 200, 'p-z1');
    k.frag(3640, 540, 'intelligence');
    exit(k, 3760, 'z2011', '2011 →');
  },

  handlers: {
    net(api) {
      const on = ['sw-wifi', 'sw-server', 'sw-cable'].filter((id) => api.el(id).checked).length;
      const br = api.el('netbridge');
      if (on === 3) {
        br.dataset.solid = '';
        br.classList.remove('is-off');
        br.classList.add('is-on');
        api.refresh(br);
        api.sfx('door');
        api.toast('Connexion établie : le pont de données est en ligne !');
      } else {
        br.dataset.solid = 'off';
        br.classList.add('is-off');
        br.classList.remove('is-on');
        api.toast(`Réseau : ${on} / 3 connecté${on > 1 ? 's' : ''}`);
      }
    },
    fragment(api) {
      api.unlock('exit', 'Le portail vers 2011 s’ouvre !');
    },
  },

  onEnter(api) {
    unlockIfDone(api, 'intelligence');
  },
};

// =====================================================================
// ZONE 2 · 2011-2015 · Science et innovation · fragment VIE
// =====================================================================
const SEQUENCE = ['hypothese', 'experience', 'conclusion'];

export const z2011 = {
  id: 'z2011',
  domId: 'zone-2011',
  era: 'past',
  char: 'pere',
  width: 4000,
  yearLabel: '2011 – 2015',
  title: 'Le monde connecté et les grandes avancées scientifiques',
  objective: OBJ['2'],
  spawn: [120, 560],

  build(k) {
    k.deco('deco-year', 260, 60, 600, 200, { html: '2011' });
    k.ground(0, 900, 'is-lab');
    k.card(260, 360, 'z2-higgs');
    k.card(520, 360, 'z2-crispr');
    k.sign(700, 430, 190, 'Plateformes rapides : le <strong>Ralenti</strong> (touche 1) aide !', { cls: 'is-hint' });
    // Plateformes mobiles du centre de recherche
    k.deco('deco-void', 900, 640, 620, 80);
    k.plat(930, 560, 150, 24, { move: '180,0,2.6', cls: 'is-lift', oneway: true });
    k.plat(1290, 500, 140, 24, { move: '0,-70,2.4,0.25', cls: 'is-lift', oneway: true });
    k.ground(1520, 880, 'is-lab');
    k.checkpoint(1560);
    k.card(1500, 330, 'z2-curiosity', { w: 200 });
    // Lasers intermittents
    const l1 = k.hazard(1720, 380, 16, 260, 'electric', { cls: 'is-laser', label: 'Laser' });
    l1.dataset.blink = '1.1,1.4,0';
    const l2 = k.hazard(1850, 380, 16, 260, 'electric', { cls: 'is-laser', label: 'Laser' });
    l2.dataset.blink = '1.1,1.4,1.2';
    // Démarche scientifique : 3 interrupteurs à activer dans le bon ordre
    k.sign(1930, 400, 300, 'Démarche scientifique : active les étapes <strong>dans l’ordre</strong>.', { cls: 'is-hint' });
    k.switch(1960, 608, 'sw-experience', 'Étape : Expérience', { on: 'science', caption: 'Expérience' });
    k.switch(2060, 608, 'sw-conclusion', 'Étape : Conclusion', { on: 'science', caption: 'Conclusion' });
    k.switch(2160, 608, 'sw-hypothese', 'Étape : Hypothèse', { on: 'science', caption: 'Hypothèse' });
    // Tiroir <details> qui se déplie en planche au-dessus du vide
    k.drawer(2330, 600, 'drawer', 'Tiroir ▸', 400, { inside: 'Planche de laboratoire' });
    k.deco('deco-void', 2400, 640, 320, 80);
    k.ground(2720, 1280, 'is-lab');
    k.checkpoint(2770);
    k.card(2900, 360, 'z2-philae');
    k.card(3150, 360, 'z2-ondes-gravitationnelles');
    k.door(3440, 440, 200, 'p-z2');
    k.frag(3660, 540, 'vie');
    exit(k, 3860, 'z2016', '2016 →');
  },

  handlers: {
    science(api, el) {
      const step = el.dataset.id.replace('sw-', '');
      const done = api.flag('science') || [];
      if (!el.checked) return;
      if (step === SEQUENCE[done.length]) {
        done.push(step);
        api.flag('science', done);
        api.toast(`Étape ${done.length} / 3 : ${el.getAttribute('aria-label').replace('Étape : ', '')} ✔`);
        if (done.length === 3) {
          api.flag('lab-ok', true);
          api.el('drawer').classList.add('is-unlocked');
          api.sfx('door');
          api.toast('Expérience réussie ! Le tiroir du laboratoire est déverrouillé.', 3200);
        }
      } else {
        api.sfx('wrong');
        api.flag('science', []);
        SEQUENCE.forEach((s) => {
          const sw = api.el('sw-' + s);
          sw.checked = false;
          sw.classList.remove('is-on');
        });
        api.toast('Mauvais ordre ! D’abord une hypothèse, puis l’expérience, enfin la conclusion.', 3600);
      }
    },
    drawer(api, el) {
      if (!api.flag('lab-ok')) {
        api.sfx('wrong');
        return api.toast('Verrouillé : réussis d’abord l’expérience.');
      }
      el.open = !el.open;
      api.refresh(el);
    },
    fragment(api) {
      api.unlock('exit', 'Le portail vers 2016 s’ouvre !');
    },
  },

  onEnter(api) {
    unlockIfDone(api, 'vie');
    if (api.flag('lab-ok')) {
      api.el('drawer').classList.add('is-unlocked');
      SEQUENCE.forEach((s) => {
        api.el('sw-' + s).checked = true;
        api.el('sw-' + s).classList.add('is-on');
      });
    } else api.flag('science', []);
  },
};

// =====================================================================
// ZONE 3 · 2016-2019 · Climat et environnement · fragment PLANÈTE
// =====================================================================
export const z2016 = {
  id: 'z2016',
  domId: 'zone-2016',
  era: 'past',
  char: 'pere',
  width: 4250,
  yearLabel: '2016 – 2019',
  title: 'Les défis de la planète',
  objective: OBJ['3'],
  spawn: [120, 560],

  build(k) {
    k.zone.style.setProperty('--pollution', '0.9');
    k.deco('deco-smog', 0, 0, 4250, 720);
    k.deco('deco-year', 240, 60, 600, 200, { html: '2016' });
    k.deco('deco-factory', 30, 330, 420, 310);
    k.ground(0, 1220, 'is-asphalt');
    k.card(220, 360, 'z3-odd');
    k.sign(470, 300, 260, 'Ramasse les <strong>3 déchets</strong> et apporte-les au centre de recyclage.', { cls: 'is-hint' });
    // Déchets <span> à ramasser
    k.item(400, 590, 'trash1', null, { cls: 'is-trash', label: 'Bouteille en plastique' });
    k.plat(660, 522, 150, 26, { oneway: true, cls: 'is-crate' });
    k.item(720, 470, 'trash2', null, { cls: 'is-trash is-can', label: 'Canette' });
    k.item(1060, 590, 'trash3', null, { cls: 'is-trash is-bag', label: 'Sac plastique' });
    // Cheminées qui crachent de la fumée par intermittence
    const v1 = k.hazard(540, 470, 60, 170, 'pollution', { cls: 'is-smoke', label: 'Fumée toxique' });
    v1.dataset.blink = '1.3,1.6,0';
    const v2 = k.hazard(880, 470, 60, 170, 'pollution', { cls: 'is-smoke', label: 'Fumée toxique' });
    v2.dataset.blink = '1.3,1.6,0.9';
    k.machine(1110, 540, 100, 100, 'recycle', '♻<br>Recycler', { verb: 'Recycler' });
    // Bassin de boue : marches recyclées
    k.hazard(1220, 612, 540, 108, 'pollution', { cls: 'is-sludge', label: 'Boue polluée' });
    const steps = k.stairs([
      [1250, 540, 110],
      [1410, 470, 110],
      [1570, 540, 110],
    ], { cls: 'is-recycled', label: 'Marches en matériaux recyclés' });
    steps.dataset.id = 'steps';
    steps.querySelectorAll('li').forEach((li) => (li.dataset.solid = 'off'));
    steps.classList.add('is-hidden');
    k.ground(1760, 2490, 'is-grass');
    k.checkpoint(1790);
    k.card(1850, 360, 'z3-accord-paris', { w: 190 });
    // Pupitre d'énergie <select> + ascenseur
    k.select(1880, 560, 'energy', [['', 'Choisis une énergie…'], ['charbon', 'Charbon'], ['eolien', 'Éolien'], ['solaire', 'Solaire']], { label: 'Source d’énergie de l’ascenseur', w: 230 });
    k.plat(2160, 600, 120, 24, { id: 'lift', cls: 'is-lift is-off', oneway: true });
    k.wall(2300, 330, 700, 310, { cls: 'is-cliff' });
    k.deco('deco-wind', 2380, 70, 120, 260, { id: 'wind1' });
    k.deco('deco-wind', 2700, 110, 100, 220, { id: 'wind2' });
    k.deco('deco-solar', 2560, 290, 120, 40);
    k.card(2480, 140, 'z3-kigali', { w: 190 });
    k.stairs([
      [3010, 410, 110],
      [3140, 500, 110],
    ], { cls: 'is-wood' });
    k.checkpoint(3060);
    k.deco('deco-forest', 3200, 300, 1050, 340);
    k.card(3300, 360, 'z3-giec-1-5');
    k.card(3540, 360, 'z3-renouvelables');
    k.door(3790, 440, 200, 'p-z3');
    k.frag(3990, 540, 'planete');
    exit(k, 4110, 'z2020', '2020 →');
  },

  handlers: {
    'collect:trash1': (api) => trash(api),
    'collect:trash2': (api) => trash(api),
    'collect:trash3': (api) => trash(api),
    recycle(api) {
      const n = api.flag('trash') || 0;
      if (api.flag('recycled')) return api.toast('Les marches recyclées sont déjà construites.');
      if (n < 3) {
        api.sfx('wrong');
        return api.toast(`Il manque des déchets : ${n} / 3.`);
      }
      recycled(api);
      api.sfx('door');
      api.toast('Recyclage terminé : les déchets deviennent des marches !', 3200);
    },
    energy(api, el) {
      const v = el.value;
      if (v === 'charbon') {
        api.flag('energy', 'charbon');
        api.G.zoneEl.style.setProperty('--pollution', '1');
        api.el('lift').classList.add('is-off');
        api.sfx('wrong');
        api.toast('Le charbon pollue l’air et l’ascenseur cale. Choisis une énergie renouvelable !', 3600);
      } else if (v) {
        api.flag('energy', v);
        cleanEnergy(api);
        api.sfx('power');
        api.toast(v === 'eolien' ? 'Les éoliennes tournent : l’ascenseur démarre !' : 'Les panneaux solaires brillent : l’ascenseur démarre !', 3200);
      }
    },
    fragment(api) {
      api.G.zoneEl.style.setProperty('--pollution', '0');
      api.unlock('exit', 'Le portail vers 2020 s’ouvre !');
    },
  },

  update(api, dt) {
    if (!this._lift) return;
    const el = api.el('lift');
    this._t = (this._t || 0) + dt * api.G.timeScale;
    const k = 0.5 - Math.cos((this._t / 7) * Math.PI * 2) * 0.5; // 0 en bas, 1 en haut
    el.style.top = (600 - 290 * k).toFixed(1) + 'px';
  },

  onEnter(api) {
    this._lift = false;
    unlockIfDone(api, 'planete');
    if (api.flag('recycled')) recycled(api);
    ['trash1', 'trash2', 'trash3'].slice(0, api.flag('trash') || 0).forEach((id) => api.el(id)?.remove());
    if (api.flag('energy') && api.flag('energy') !== 'charbon') {
      api.el('energy').value = api.flag('energy');
      cleanEnergy(api);
    }
    if (api.state.fragments.includes('planete')) api.G.zoneEl.style.setProperty('--pollution', '0');
  },
};

function trash(api) {
  const n = (api.flag('trash') || 0) + 1;
  api.flag('trash', n);
  api.toast(`Déchet ramassé : ${n} / 3`);
}
function recycled(api) {
  api.flag('recycled', true);
  const steps = api.el('steps');
  steps.classList.remove('is-hidden');
  steps.querySelectorAll('li').forEach((li) => {
    li.dataset.solid = 'top';
    api.refresh(li, 200);
  });
  const z = api.G.zoneEl;
  z.style.setProperty('--pollution', Math.min(Number(z.style.getPropertyValue('--pollution')) || 0.9, 0.6));
}
function cleanEnergy(api) {
  const z = api.G.zoneEl;
  z.style.setProperty('--pollution', '0.25');
  z.classList.add('is-renewable');
  const lift = api.el('lift');
  lift.classList.remove('is-off');
  lift.dataset.dynamic = '';
  api.refresh(lift, Infinity);
  z2016._lift = true;
}

// =====================================================================
// ZONE 4 · 2020-2022 · Pandémie, solidarité et paix · fragment PAIX
// =====================================================================
const HELP_LINES = {
  p1: { who: 'herd1', text: 'Merci ! Avec les rues vides, je ne trouvais plus le centre d’entraide.', emotion: 'joie' },
  p2: { who: 'ami1', text: 'Tu m’accompagnes ? On m’a dit qu’on y distribue des repas.', emotion: 'calme' },
  p3: { who: 'ami2', text: 'Ma famille est arrivée hier, de très loin. On cherche un abri.', emotion: 'tristesse' },
};

export const z2020 = {
  id: 'z2020',
  domId: 'zone-2020',
  era: 'past',
  char: 'pere',
  width: 4250,
  yearLabel: '2020 – 2022',
  title: 'Pandémie, solidarité et paix',
  objective: OBJ['4'],
  spawn: [120, 560],

  build(k) {
    k.deco('deco-year', 240, 60, 600, 200, { html: '2020' });
    k.deco('deco-hospital', 40, 250, 520, 390);
    k.ground(0, 1320, 'is-tiles');
    k.card(230, 380, 'z4-genome');
    k.card(500, 380, 'z4-soignants');
    k.sign(640, 330, 230, 'Lavez-vous les mains · Gardez vos distances', { cls: 'is-poster' });
    k.sign(700, 470, 190, 'Zone symbolique de contamination : active ton <strong>Bouclier</strong> (touche 2).', { cls: 'is-hint' });
    // Couloir de contamination : plafond bas, impossible de sauter par-dessus
    k.wall(880, 430, 340, 90, { cls: 'is-ceiling', label: 'Laboratoire de recherche' });
    k.hazard(900, 600, 300, 40, 'contamination', { cls: 'is-contamination', label: 'Zone de contamination symbolique' });
    k.checkpoint(1250);
    // Plan de la ville <table> au-dessus du vide : certaines cases sont piégées
    k.sign(1330, 420, 260, 'Plan de la ville : des cases sont piégées. Appuie sur <strong>I</strong> pour les voir.', { cls: 'is-hint' });
    k.deco('deco-void', 1320, 640, 580, 80);
    k.maze(1322, 576, ['..xx..x..'], 64, { label: 'Plan de la ville', labels: ['Gare', 'Parc', '', '', 'École', 'Marché', '', 'Port', 'Mairie'] });
    k.ground(1900, 820, 'is-street');
    k.checkpoint(1950);
    // Habitants à aider jusqu'au centre d'entraide
    k.npc(2040, 640, 'npc-herd-1', { id: 'p1', alt: 'Un voisin âgé', interact: 'help', verb: 'Aider' });
    k.npc(2230, 640, 'npc-friend-1', { id: 'p2', alt: 'Un jeune pingouin', interact: 'help', verb: 'Aider', flip: true });
    k.npc(2400, 640, 'npc-friend-2', { id: 'p3', alt: 'Une jeune pingouine arrivée de loin', interact: 'help', verb: 'Aider' });
    k.deco('deco-shelter', 2510, 360, 200, 280, { html: '<span>Centre d’entraide</span>' });
    // Pont de la solidarité <progress>
    k.deco('deco-ruins', 2720, 400, 400, 320);
    k.bridge(2720, 600, 400, 'bridge', 0);
    k.ground(3120, 1130, 'is-street');
    k.checkpoint(3160);
    k.card(3220, 380, 'z4-vaccins', { w: 190 });
    k.card(3440, 380, 'z4-covax', { w: 190 });
    k.card(3660, 380, 'z4-ukraine-solidarite', { w: 200 });
    k.door(3900, 440, 200, 'p-z4');
    k.frag(4060, 540, 'paix');
    exit(k, 4130, 'z2023', '2023 →');
  },

  handlers: {
    async help(api, el) {
      const id = el.dataset.id;
      const helped = api.flag('helped') || [];
      if (helped.includes(id)) return;
      await api.say([HELP_LINES[id], { who: 'pere', text: 'Suis-moi, on y va ensemble.', emotion: 'détermination' }]);
      helped.push(id);
      api.flag('helped', helped);
      delete el.dataset.interact;
      api.tween(el, { x: 2540 + helped.length * 40, ms: 1800 });
      setTimeout(() => el.classList.add('is-safe'), 1800);
      setBridge(api, helped.length);
      api.toast(helped.length < 3 ? `Personnes aidées : ${helped.length} / 3. Le pont de la solidarité grandit.` : 'Tout le monde est à l’abri : le pont de la solidarité est construit !', 3200);
    },
    fragment(api) {
      api.unlock('exit', 'Le portail vers 2023 s’ouvre !');
    },
  },

  onEnter(api) {
    unlockIfDone(api, 'paix');
    const helped = api.flag('helped') || [];
    helped.forEach((id, i) => {
      const el = api.el(id);
      delete el.dataset.interact;
      el.style.left = 2540 + (i + 1) * 40 + 'px';
      el.classList.add('is-safe');
    });
    setBridge(api, helped.length);
  },
};
function setBridge(api, n) {
  const b = api.el('bridge');
  b.value = Math.min(100, Math.round((n / 3) * 100));
  api.refresh(b, 600);
}

// =====================================================================
// ZONE 5 · 2023-2026 · IA, technologies et espoir · fragment ESPOIR
// =====================================================================
export const z2023 = {
  id: 'z2023',
  domId: 'zone-2023',
  era: 'past',
  char: 'pere',
  width: 4600,
  yearLabel: '2023 – 2026',
  title: 'L’Humanité à la croisée des chemins',
  objective: OBJ['5'],
  spawn: [120, 560],

  build(k) {
    k.deco('deco-year', 240, 60, 600, 200, { html: '2023' });
    k.deco('deco-city', 0, 140, 4600, 500);
    k.ground(0, 1550, 'is-smart');
    k.card(240, 380, 'z5-cop28');
    k.card(500, 380, 'z5-unesco-ia-ecole');
    k.robotImg(760, 640, 'robot-walker-calm', 70, { id: 'assistant', alt: 'Robot assistant' });
    k.sign(720, 420, 210, 'Robot assistant · <em>appuie sur E pour lui parler</em>', { cls: 'is-hint' });
    // Couloir : un robot déréglé barre la route (Apaisement, touche 4)
    k.wall(1000, 430, 500, 90, { cls: 'is-ceiling is-tech', label: 'Centre d’innovation' });
    k.robot(1150, 568, 'walker', { x1: 1010, x2: 1420, speed: 90, id: 'blocker' });
    k.checkpoint(940);
    // Après le couloir : le KERNEL PANIC
    k.trigger(1480, 40, 'panic');
    k.deco('deco-void', 1550, 640, 750, 80);
    k.plat(1600, 560, 130, 24, { panic: true, cls: 'is-holo', oneway: true });
    k.plat(1800, 480, 130, 24, { panic: true, cls: 'is-holo', oneway: true });
    k.plat(2020, 540, 130, 24, { panic: true, cls: 'is-holo', oneway: true });
    k.ground(2300, 700, 'is-smart');
    k.checkpoint(2340);
    k.card(2400, 380, 'z5-ai-act', { w: 190 });
    k.card(2620, 380, 'z5-nobel-physique-ia', { w: 200 });
    k.deco('deco-school', 2580, 250, 300, 0);
    // Mur <textarea> : écrire un message d'espoir allonge le mur jusqu'à former un pont
    k.sign(2700, 470, 230, 'Écris un <strong>message d’espoir</strong> dans le mur (E) : il deviendra un pont.', { cls: 'is-hint' });
    k.pushwall(2930, 600, 70, 40, 'hopewall', { label: 'Mur des messages d’espoir', placeholder: 'Écris ici…' });
    k.deco('deco-void', 3000, 640, 360, 80);
    k.ground(3360, 1240, 'is-smart');
    k.checkpoint(3400);
    k.card(3440, 380, 'z5-alphafold', { w: 200 });
    k.door(3900, 440, 200, 'p-z5');
    k.frag(4140, 540, 'espoir');
    k.sign(4180, 300, 200, 'Le portail est perché : il faut un <strong>double saut</strong>.', { cls: 'is-hint' });
    k.plat(4360, 430, 220, 26, { cls: 'is-holo', oneway: true });
    k.portal(4410, 280, 'exit', '2026 →', 'planting', { locked: LOCK });
  },

  handlers: {
    assistant(api) {
      api.say([
        { who: 'voix', text: 'Robot assistant : Bonjour ! Mon collègue du couloir est déréglé.', emotion: 'calme' },
        { who: 'voix', text: 'Robot assistant : Une IA a besoin d’humains responsables. Apaise-le avec la touche 4.', emotion: 'calme' },
      ]);
    },
    async panic(api) {
      if (api.flag('panic-done')) return;
      await api.say([{ who: 'pere', text: 'Hein ? Tout l’écran tremble… Qu’est-ce qui se passe ?', emotion: 'peur' }]);
      await api.kernelPanic();
      api.flag('panic-done', true);
    },
    hopewall(api, el) {
      const n = el.value.length;
      el.style.width = Math.min(460, 70 + n * 18) + 'px';
      if (n >= 1 && !el.dataset.started) {
        el.dataset.started = '1';
        api.toast('Continue : chaque lettre allonge le pont !');
      }
      if (70 + n * 18 >= 430 && !el.classList.contains('is-bridge')) {
        el.classList.add('is-bridge');
        api.flag('hope', el.value.slice(0, 80));
        api.sfx('door');
        api.toast('Le message d’espoir est devenu un pont. Échap pour reprendre la marche.', 3600);
      }
    },
    fragment(api) {
      api.unlock('exit', 'Le portail vers 2026 s’ouvre… là-haut !');
    },
  },

  onEnter(api) {
    unlockIfDone(api, 'espoir');
    const msg = api.flag('hope');
    if (msg) {
      const w = api.el('hopewall');
      w.value = msg;
      w.style.width = '460px';
      w.classList.add('is-bridge');
      api.refresh(w);
    }
  },
};
