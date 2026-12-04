# Partie complète jouée par un « bot » avec de VRAIS événements clavier (Playwright),
# du minibus de 2026 jusqu'à la révélation du père robot. Le bot ne téléporte jamais le
# personnage : il court, saute, grimpe, utilise E, les pouvoirs et tape les réponses.
# Usage : python3 tests/playthrough.py [niveau_de_départ]
import sys, time, json, pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[1]
START = sys.argv[1] if len(sys.argv) > 1 else None
LOG = []
errors = []

def log(*a):
    s = ' '.join(str(x) for x in a)
    LOG.append(s)
    print(s, flush=True)

class Bot:
    def __init__(self, pg, dlg_pause=0.0, pop_pause=0.0):
        self.pg = pg
        self.kb = pg.keyboard
        self.dlg_pause = dlg_pause   # > 0 : laisse lire chaque réplique (bande-annonce)
        self.pop_pause = pop_pause
        self._txt, self._seen = None, 0

    def st(self):
        return self.pg.evaluate("""(() => { const G = RABM.G, p = G.player; return {
          x: p.x, y: p.y, feet: p.y + p.h, g: p.onGround, lvl: G.level && G.level.id, cut: G.cutscene, load: !!G.loading,
          dlg: !!document.querySelector('#dlg[open]'), pop: !!document.querySelector('.popup[open]'),
          panic: !!document.querySelector('#panic[open]'), hearts: p.hearts, climb: p.climbing,
          menu: [...document.querySelectorAll('.screen.is-visible')].map(s => s.id) }; })()""")

    def js(self, code):
        return self.pg.evaluate(code)

    def settle(self, timeout=60, want_level=None):
        """Avance dialogues / fenêtres jusqu'à reprendre la main."""
        t0 = time.time()
        while time.time() - t0 < timeout:
            s = self.st()
            if s['menu']:
                if 'screen-victory' in s['menu']: return s
                raise RuntimeError('Écran inattendu : %s (état %s)' % (s['menu'], s))
            if s['pop']:
                time.sleep(self.pop_pause); self.kb.press('e'); time.sleep(0.25); continue
            if s['dlg']:
                if self.dlg_pause:
                    txt = self.js("document.querySelector('.dlg-text').textContent")
                    if txt != self._txt:
                        self._txt, self._seen = txt, time.time()
                    elif time.time() - self._seen > self.dlg_pause:
                        self.kb.press('e'); self._txt = None
                    time.sleep(0.05); continue
                self.kb.press('e'); time.sleep(0.12); continue
            if s['panic'] and not want_level: return s
            if s['cut'] or s['load'] or (want_level and s['lvl'] != want_level):
                time.sleep(0.1); continue
            time.sleep(0.15)
            s2 = self.st()
            if not (s2['dlg'] or s2['pop'] or s2['cut'] or s2['load']):
                return s2
        raise RuntimeError('settle: délai dépassé %s' % self.st())

    def move_to(self, x, timeout=25, stop=True):
        s = self.st()
        key = 'ArrowRight' if x > s['x'] else 'ArrowLeft'
        self.kb.down(key)
        t0 = time.time()
        try:
            while time.time() - t0 < timeout:
                s = self.st()
                if (key == 'ArrowRight' and s['x'] >= x) or (key == 'ArrowLeft' and s['x'] <= x): return s
                if s['dlg'] or s['pop']:
                    self.kb.up(key); self.settle(); self.kb.down(key)
                time.sleep(0.01)
            raise RuntimeError('move_to(%s) bloqué à %s' % (x, s))
        finally:
            if stop: self.kb.up(key)

    def jump(self, hold=0.3, direction=None, travel=0.0):
        if direction: self.kb.down(direction)
        self.kb.down('Space'); time.sleep(hold); self.kb.up('Space')
        if travel: time.sleep(travel)
        if direction: self.kb.up(direction)

    def jump_to(self, x, hold=0.3):
        """Saut en courant vers la droite/gauche jusqu'à x, puis atterrissage."""
        s = self.st()
        d = 'ArrowRight' if x > s['x'] else 'ArrowLeft'
        self.kb.down(d); self.kb.down('Space')
        t0 = time.time(); released = False
        while time.time() - t0 < 3:
            s = self.st()
            if not released and time.time() - t0 > hold:
                self.kb.up('Space'); released = True
            if (d == 'ArrowRight' and s['x'] >= x) or (d == 'ArrowLeft' and s['x'] <= x): break
            time.sleep(0.01)
        if not released: self.kb.up('Space')
        self.kb.up(d)
        self.wait_ground()
        return self.st()

    def hop(self, edge, target, hold=0.3):
        self.move_to(edge)
        return self.jump_to(target, hold)

    def wait_ground(self, timeout=3):
        t0 = time.time()
        while time.time() - t0 < timeout:
            s = self.st()
            if s['g']: return s
            time.sleep(0.02)
        return self.st()

    def wait_for(self, cond_js, timeout=10, every=0.02):
        t0 = time.time()
        while time.time() - t0 < timeout:
            if self.js(cond_js): return True
            time.sleep(every)
        raise RuntimeError('wait_for délai : ' + cond_js)

    def e(self):
        self.kb.press('e'); time.sleep(0.15)

    def climb(self, until_feet):
        self.kb.down('ArrowUp')
        t0 = time.time()
        while time.time() - t0 < 6:
            s = self.st()
            if s['feet'] <= until_feet: break
            time.sleep(0.02)
        self.kb.up('ArrowUp')

    def answer(self, text):
        self.e(); time.sleep(0.2)
        self.kb.type(text); self.kb.press('Enter'); time.sleep(0.4)
        self.js("document.activeElement && document.activeElement.blur()")

    def expect(self, cond_js, label):
        ok = self.js(cond_js)
        log(('  ✔ ' if ok else '  ✘ ') + label)
        if not ok: raise RuntimeError('Échec : ' + label + ' ' + json.dumps(self.st()))

def col(id_):
    return f"(RABM.colliders().find(c => c.el.dataset.id === '{id_}'))"

def run(bot, start):
    order = ['museum-in','antarctica','z2006','z2011','z2016','z2020','z2023','planting','museum-out','f-conflict','f-pollution','f-robots','lab']
    i0 = order.index(start) if start else 0
    for lv in order[i0:]:
        log(f'== {lv}')
        bot.settle(want_level=lv)
        LEVEL[lv](bot)

LEVEL = {}
def level(name):
    def deco(f): LEVEL[name] = f; return f
    return deco

@level('museum-in')
def _(b):
    b.move_to(760); b.settle()
    b.expect("RABM.G.player.x > 1100", 'entré dans le musée')
    b.move_to(1330); b.e(); time.sleep(0.3)
    b.expect("document.querySelector('#museum-card-popup').open", 'carte du musée <article> ouverte avec E')
    b.expect("document.querySelector('.mc-source').textContent.length > 5", 'la carte affiche sa source / sa mention fiction')
    b.settle()
    b.move_to(1680)
    b.jump_to(1760); b.jump_to(1880)
    b.expect("RABM.G.player.y + RABM.G.player.h <= 481", 'sur les marches <li>')
    b.jump_to(2000)
    b.expect("RABM.G.player.standOn && RABM.G.player.standOn.el.closest('h1')", 'sur une lettre du <h1>')
    b.move_to(2533)
    b.climb(232)
    b.expect("RABM.G.player.y + RABM.G.player.h < 240", 'en haut de l’échelle <ul>')
    b.move_to(2700); b.wait_ground()
    b.expect("Math.abs(RABM.G.player.y + RABM.G.player.h - 250) < 2", 'sur la mezzanine')
    b.move_to(3240); b.e()
    b.settle(want_level='antarctica')

@level('antarctica')
def _(b):
    b.expect("RABM.G.player.char === 'pere'", 'le joueur contrôle le père')
    b.move_to(880)
    b.wait_for(f"{col('x')} || true")
    b.wait_for("(() => { const c = RABM.colliders().find(c => c.el.classList.contains('is-floe')); return c.x < 960; })()", 8)
    b.jump_to(990)
    b.expect("RABM.G.player.standOn && RABM.G.player.standOn.el.classList.contains('is-floe')", 'sur la banquise mobile')
    b.wait_for("(() => { const c = RABM.colliders().find(c => c.el.classList.contains('is-floe')); return c.x > 1080; })()", 8)
    b.jump_to(1300)
    b.move_to(1858)
    b.climb(372)
    b.move_to(1960); b.wait_ground()
    b.expect("Math.abs(RABM.G.player.y + RABM.G.player.h - 400) < 2", 'sur la falaise de glace')
    b.move_to(3200, timeout=20)
    b.settle(want_level='z2006')

@level('z2006')
def _(b):
    b.hop(690, 790); b.hop(915, 1050); b.hop(1165, 1300); b.hop(1420, 1520)
    b.move_to(1625); b.e()
    b.expect("RABM.api.el('sw-wifi').checked", 'Wi-Fi activé (checkbox)')
    b.move_to(1700)
    b.kb.down('ArrowRight'); b.kb.down('Space'); time.sleep(0.12); b.kb.up('Space')
    b.wait_for("RABM.G.player.x > 1765", 2); b.kb.up('ArrowRight')
    b.wait_for("RABM.G.player.vy < -1000", 3)          # rebond sur le <button>
    b.kb.down('ArrowRight'); b.wait_for("RABM.G.player.x > 1880", 2); b.kb.up('ArrowRight')
    b.wait_ground()
    b.expect("Math.abs(RABM.G.player.y + RABM.G.player.h - 330) < 2", 'propulsé par le <button> sur le serveur')
    b.move_to(1930); b.e()
    b.hop(2005, 2150); b.move_to(2195); b.e()
    b.expect("RABM.api.el('netbridge').dataset.solid === ''", 'pont de données solide')
    b.move_to(2320); b.wait_ground(); b.move_to(3380)
    b.answer('2008')
    b.expect("RABM.api.el('door-p-z1').classList.contains('is-open')", 'porte <form> ouverte (2008)')
    b.move_to(3650); b.settle()
    b.expect("RABM.state.fragments.includes('intelligence')", 'fragment INTELLIGENCE')
    b.move_to(3780); b.e()
    b.settle(want_level='z2011')

@level('z2011')
def _(b):
    b.move_to(860)
    b.wait_for("(() => { const c = RABM.colliders().find(c => c.el.dataset.move && c.el.dataset.move.startsWith('180')); return c.x < 945; })()", 6)
    b.jump_to(950, hold=0.2)
    b.expect("RABM.G.player.standOn && RABM.G.player.standOn.el.dataset.move", 'sur la plateforme mobile')
    b.kb.press('1')  # Ralenti
    b.wait_for("(() => { const a = RABM.colliders().find(c => c.el.dataset.move && c.el.dataset.move.startsWith('180')); return a.x > 1070; })()", 12)
    b.jump_to(1330, hold=0.3)
    b.expect("RABM.G.player.standOn && RABM.G.player.standOn.el.dataset.move", 'sur l’ascenseur vertical')
    b.jump_to(1560)
    b.move_to(1670)
    for lid, nx in ((0, 1790), (1, 1910)):
        b.wait_for(f"(() => {{ const l = RABM.api.els('.is-laser')[{lid}]; return l.dataset.hazard === 'off' && l.classList.contains('is-idle'); }})()", 6)
        b.move_to(nx)
    hearts = b.st()['hearts']
    log('  cœurs après les lasers :', hearts)
    for sw in ('hypothese', 'experience', 'conclusion'):
        x = b.js(f"parseFloat(RABM.api.el('sw-{sw}').style.left)")
        b.move_to(x - 5); b.e()
    b.expect("RABM.api.flag('lab-ok') === true", 'démarche scientifique dans l’ordre')
    b.move_to(2285); b.e()
    b.expect("RABM.api.el('drawer').open", 'tiroir <details> déplié')
    b.move_to(2780)
    b.expect("RABM.G.player.y + RABM.G.player.h <= 641", 'traversée sur la planche')
    b.move_to(3380); b.answer('comète')
    b.move_to(3670); b.settle()
    b.move_to(3870); b.e(); b.settle(want_level='z2016')

@level('z2016')
def _(b):
    b.move_to(470)
    b.wait_for("RABM.api.els('.is-smoke')[0].dataset.hazard === 'off'", 6); b.move_to(640)
    b.jump_to(700)
    b.expect("RABM.api.flag('trash') >= 2", '2 déchets <span> ramassés')
    b.move_to(820)
    b.wait_for("RABM.api.els('.is-smoke')[1].dataset.hazard === 'off'", 6)
    b.move_to(1100)
    b.expect("RABM.api.flag('trash') === 3", '3 déchets ramassés')
    b.e()
    b.expect("RABM.api.flag('recycled') === true", 'marches recyclées')
    b.hop(1180, 1290); b.hop(1330, 1440); b.hop(1490, 1600); b.hop(1650, 1790)
    b.move_to(1890)
    b.pg.select_option('select[data-id="energy"]', 'eolien')
    time.sleep(0.3)
    b.expect("RABM.api.flag('energy') === 'eolien'", 'énergie éolienne choisie (<select>)')
    b.wait_for(f"{col('lift')}.y > 585", 9)
    b.move_to(2100); b.jump_to(2200, hold=0.15)
    b.expect("RABM.G.player.standOn && RABM.G.player.standOn.el.dataset.id === 'lift'", 'sur l’ascenseur éolien')
    b.wait_for(f"{col('lift')}.y < 320", 9)
    b.move_to(2400); b.wait_ground()
    b.expect("Math.abs(RABM.G.player.y + RABM.G.player.h - 330) < 2", 'sur la falaise')
    b.move_to(3740); b.answer('17')
    b.move_to(4000); b.settle()
    b.move_to(4130); b.e(); b.settle(want_level='z2020')

@level('z2020')
def _(b):
    b.move_to(850)
    b.kb.press('2')
    b.move_to(1300)
    b.expect("RABM.G.player.hearts === 3", 'couloir de contamination traversé avec le Bouclier')
    b.hop(1290, 1360)
    b.expect("RABM.G.player.standOn && RABM.G.player.standOn.el.tagName === 'TD'", 'sur le plan <table>')
    b.hop(1420, 1610); b.hop(1680, 1790); b.move_to(1960)
    for pid in ('p1', 'p2', 'p3'):
        x = b.js(f"parseFloat(RABM.api.el('{pid}').style.left)")
        b.move_to(x - 30); b.e(); b.settle()
    b.expect("RABM.api.el('bridge').value === 100", 'pont <progress> rempli')
    b.move_to(2690); b.jump_to(2760)
    b.move_to(3150)
    b.move_to(3840); b.answer('COVAX')
    b.move_to(4070); b.settle()
    b.move_to(4150); b.e(); b.settle(want_level='z2023')

@level('z2023')
def _(b):
    b.move_to(930)
    b.wait_for("parseFloat(RABM.api.el('blocker').style.left) < 1180", 12)
    b.kb.press('4'); time.sleep(0.2)
    b.expect("RABM.api.el('blocker').dataset.state === 'calm'", 'robot apaisé (pouvoir PAIX)')
    b.move_to(1440)
    b.kb.down('ArrowRight'); time.sleep(0.3); b.kb.up('ArrowRight')
    b.settle()
    b.wait_for("!!document.querySelector('#panic[open]')", 8)
    time.sleep(2.2)
    for m in ('memoire', 'horloge', 'portail'):
        b.pg.check('#pm-' + m); time.sleep(0.2)
    b.wait_for("!document.querySelector('#panic[open]')", 5)
    b.settle()
    b.expect("!RABM.G.gameEl.classList.contains('is-panic')", 'Kernel Panic réparé')
    time.sleep(0.8)
    b.hop(1540, 1640); b.hop(1690, 1840); b.hop(1900, 2060); b.hop(2110, 2330)
    b.move_to(2900); b.e()
    b.kb.type('Ensemble on construit un avenir plus doux'); time.sleep(0.3); b.kb.press('Escape')
    b.expect("RABM.api.el('hopewall').classList.contains('is-bridge')", 'mur <textarea> devenu pont')
    time.sleep(0.3)
    b.jump_to(3000); b.move_to(3400)
    b.move_to(3840); b.answer('AlphaFold')
    b.move_to(4150); b.settle()
    b.expect("RABM.state.powers.includes('double_saut')", 'double saut débloqué')
    b.move_to(4250)
    b.kb.down('ArrowRight'); b.kb.down('Space'); time.sleep(0.3); b.kb.up('Space'); time.sleep(0.12)
    b.kb.down('Space'); time.sleep(0.3); b.kb.up('Space'); time.sleep(0.25); b.kb.up('ArrowRight'); b.wait_ground()
    b.expect("Math.abs(RABM.G.player.y + RABM.G.player.h - 430) < 2", 'double saut sur la corniche')
    b.move_to(4420); b.e(); b.settle(want_level='planting')

@level('planting')
def _(b):
    b.expect("RABM.state.fragments.length === 5", '5 fragments uniques')
    b.move_to(1050); b.settle(want_level='museum-out')

@level('museum-out')
def _(b):
    b.expect("RABM.G.player.char === 'fils'", 'retour au fils')
    b.move_to(470); b.e(); b.settle()
    b.expect("RABM.G.player.x > 900", 'sorti du musée')
    b.move_to(2460); b.e(); b.settle()
    b.expect("RABM.state.hasMap === true", 'carte récupérée dans les racines')
    b.move_to(2910)
    b.e(); b.settle(want_level='f-conflict')

@level('f-conflict')
def _(b):
    b.move_to(680)
    b.jump_to(780); b.hop(835, 930); b.hop(985, 1080); b.hop(1135, 1240)
    b.move_to(1380); b.kb.press('2')
    b.move_to(1800)
    b.settle()
    b.expect("RABM.state.clues.includes(1)", 'indice 1 (écharpe)')
    b.move_to(1795); b.e(); b.move_to(1915); b.e()
    b.expect("RABM.api.el('bridge').value === 100", 'pont reconstruit par coopération')
    b.move_to(1975); b.jump_to(2050); b.move_to(2620); b.settle()
    b.expect("RABM.state.clues.includes(2)", 'indice 2 (symbole)')
    b.move_to(2940); b.answer('coopération')
    b.move_to(3290); b.e(); b.settle()
    b.expect("RABM.state.restored.includes('conflict')", 'zone des conflits restaurée')
    b.move_to(3640); b.e(); b.settle(want_level='f-pollution')

@level('f-pollution')
def _(b):
    b.move_to(570); b.jump_to(640); b.move_to(650); b.e()
    b.move_to(800); b.wait_ground(); b.kb.press('3'); time.sleep(0.3)
    b.expect("RABM.api.els('.is-sludge')[0].classList.contains('is-clean')", 'boue nettoyée (pouvoir PLANÈTE)')
    b.move_to(1135); b.climb(300)
    b.move_to(1240); b.wait_ground(); b.e()
    b.move_to(1450); b.wait_ground(); b.kb.press('3'); time.sleep(0.3)
    b.move_to(1750); b.e()
    b.expect("RABM.api.flag('eco') === 3", '3 énergies propres')
    b.move_to(2000); b.e(); time.sleep(0.2); b.kb.press('Home'); time.sleep(0.2); b.kb.press('e'); time.sleep(0.2)
    b.expect("RABM.api.el('toxic').classList.contains('is-clear')", 'pollution sous 20 % (<input type=range>)')
    b.move_to(2640); b.settle(); b.move_to(2970); b.settle()
    b.expect("RABM.state.clues.length >= 4", 'indices 3 et 4')
    b.move_to(3090); b.answer('air')
    b.move_to(3400); b.e(); b.settle()
    b.move_to(3720); b.e(); b.settle(want_level='f-robots')

@level('f-robots')
def _(b):
    b.move_to(300)
    b.wait_for("(() => { const r = RABM.colliders().find(c => c.el.dataset.robot === 'walker'); return Math.abs(r.x - RABM.G.player.x) < 260; })()", 10)
    b.kb.press('4'); time.sleep(0.3)
    b.expect("RABM.api.els('[data-robot=walker]')[0].dataset.state === 'calm'", 'robot marcheur apaisé')
    b.move_to(850)
    time.sleep(3.2); b.kb.press('4'); time.sleep(0.3)
    b.expect("RABM.api.els('[data-robot=drone]')[0].dataset.state === 'calm'", 'drone 1 apaisé')
    b.wait_for("(() => { const d = RABM.colliders().filter(c => c.el.dataset.robot === 'drone')[0]; return d.x < 990; })()", 10)
    b.jump_to(1000, hold=0.25)
    b.expect("RABM.G.player.standOn && RABM.G.player.standOn.el.dataset.robot === 'drone'", 'debout sur un drone apaisé')
    time.sleep(3.1); b.kb.press('4'); time.sleep(0.3)
    b.wait_for("(() => { const d = RABM.colliders().filter(c => c.el.dataset.robot === 'drone')[1]; return d.x < 1220; })()", 10)
    b.jump_to(1240, hold=0.25)
    b.jump_to(1540)
    b.move_to(1700); b.e()
    b.move_to(2150); b.settle()
    b.move_to(2340); b.e(); b.settle()
    b.expect("RABM.state.clues.length === 6", '6 indices')
    b.move_to(2560)
    b.wait_for("(() => { const r = RABM.colliders().filter(c => c.el.dataset.robot === 'walker')[1]; return Math.abs(r.x - RABM.G.player.x) < 240; })()", 10)
    b.kb.press('4'); time.sleep(0.3)
    b.expect("RABM.api.els('[data-robot=walker]')[1].dataset.state === 'calm'", 'robot chasseur apaisé')
    b.move_to(3240); b.answer('tous')
    b.move_to(3560); b.e(); b.settle()
    b.move_to(3900); b.e(); b.settle(want_level='lab')

@level('lab')
def _(b):
    b.move_to(640); b.answer('2026')
    b.expect("RABM.api.el('door-p-labo').classList.contains('is-open')", 'code 2026 accepté')
    b.move_to(1480)
    s = b.settle(timeout=120)
    b.expect("document.querySelector('#screen-victory').classList.contains('is-visible')", 'écran de victoire : retrouvailles')

if __name__ == '__main__':
    with sync_playwright() as p:
        br = p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = br.new_page(viewport={'width': 1280, 'height': 720})
        pg.on('console', lambda m: m.type == 'error' and errors.append(m.text))
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.goto((ROOT / 'index.html').as_uri())
        pg.wait_for_timeout(600)
        bot = Bot(pg)
        t0 = time.time()
        ok = True
        try:
            if START:
                # Reprise directe d'un niveau : on donne les fragments/pouvoirs des niveaux précédents.
                pg.evaluate(f"""(() => {{
                  const order = ['museum-in','antarctica','z2006','z2011','z2016','z2020','z2023','planting','museum-out','f-conflict','f-pollution','f-robots','lab'];
                  const i = order.indexOf('{START}');
                  const F = ['intelligence','vie','planete','paix','espoir'], P = ['ralenti','bouclier','nettoyage','apaisement','double_saut'];
                  const n = Math.max(0, Math.min(5, i - 2));
                  RABM.actions.newGame();
                  const s = RABM.state; s.fragments = F.slice(0, n); s.powers = P.slice(0, n);
                  if (i >= 9) {{ s.hasMap = true; }}
                  if (i >= 10) s.clues = [1,2]; if (i >= 11) s.clues = [1,2,3,4];
                  if (i >= 12) s.clues = [1,2,3,4,5,6];
                  RABM.gotoLevel('{START}');
                }})()""")
                time.sleep(0.5)
            else:
                pg.click('#btn-play')
            run(bot, START)
            pg.screenshot(path=str(ROOT / 'tests/shots/99-victory.png'))
        except Exception as e:
            ok = False
            log('ÉCHEC :', e)
            pg.screenshot(path=str(ROOT / 'tests/shots/fail.png'))
        log('Durée : %.0f s' % (time.time() - t0))
        log('Erreurs console :', errors)
        br.close()
        sys.exit(0 if ok and not errors else 1)
