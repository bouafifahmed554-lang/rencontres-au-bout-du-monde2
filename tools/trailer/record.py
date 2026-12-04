# Bande-annonce : filme le VRAI jeu (Chrome + bot clavier) par capture d'écran CDP.
# Chaque plan est enregistré dans out/clips/<nom>/ (JPEG + horodatage).
import sys, time, json, base64, pathlib, shutil
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tests'))
from playthrough import Bot  # noqa: E402

OUT = pathlib.Path(__file__).resolve().parent / 'out' / 'clips'
ORDER = ['museum-in','antarctica','z2006','z2011','z2016','z2020','z2023','planting','museum-out','f-conflict','f-pollution','f-robots','lab']
F = ['intelligence','vie','planete','paix','espoir']; P = ['ralenti','bouclier','nettoyage','apaisement','double_saut']

class Rec:
    def __init__(self, pg):
        self.cdp = pg.context.new_cdp_session(pg)
        self.frames = None
        self.cdp.on('Page.screencastFrame', self._frame)

    def _frame(self, ev):
        if self.frames is not None:
            self.frames.append((ev['metadata']['timestamp'], ev['data']))
        try: self.cdp.send('Page.screencastFrameAck', {'sessionId': ev['sessionId']})
        except Exception: pass

    def start(self, name):
        self.name = name
        self.frames = []
        self.cdp.send('Page.startScreencast', {'format': 'jpeg', 'quality': 92, 'maxWidth': 1280, 'maxHeight': 720, 'everyNthFrame': 1})
        self.t0 = time.time()

    def stop(self):
        self.cdp.send('Page.stopScreencast')
        frames, self.frames = self.frames, None
        d = OUT / self.name
        shutil.rmtree(d, ignore_errors=True); d.mkdir(parents=True)
        meta = []
        for i, (ts, data) in enumerate(frames):
            fn = f'{i:05d}.jpg'
            (d / fn).write_bytes(base64.b64decode(data))
            meta.append([ts, fn])
        (d / 'frames.json').write_text(json.dumps(meta))
        print(f'  plan {self.name} : {len(frames)} images, {time.time() - self.t0:.1f} s', flush=True)

def setup(pg, level, extra=''):
    i = ORDER.index(level)
    n = max(0, min(5, i - 2))
    pg.evaluate(f"""(() => {{
      RABM.actions.newGame();
      const s = RABM.state; s.fragments = {json.dumps(F)}.slice(0, {n}); s.powers = {json.dumps(P)}.slice(0, {n});
      if ({i} >= 9) s.hasMap = true;
      s.clues = {i} >= 12 ? [1,2,3,4,5,6] : {i} >= 11 ? [1,2,3,4] : {i} >= 10 ? [1,2] : [];
      {extra}
      RABM.gotoLevel('{level}');
    }})()""")

def main():
    with sync_playwright() as p:
        br = p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = br.new_page(viewport={'width': 1280, 'height': 720})
        pg.goto((ROOT / 'index.html').as_uri()); pg.wait_for_timeout(700)
        rec = Rec(pg)
        b = Bot(pg, dlg_pause=1.25, pop_pause=1.6)
        fast = Bot(pg)
        S = lambda ms: pg.wait_for_timeout(ms)

        # 1. Le musée : arrivée du minibus
        rec.start('01-musee')
        pg.click('#btn-play')
        S(3200)
        try: b.settle(timeout=7)          # deux répliques lisibles, puis on coupe
        except RuntimeError: pass
        rec.stop()
        fast.settle()

        # 2. La photo et le portail -> Antarctique
        pg.evaluate("RABM.api.flag('museum-inside', true); RABM.api.el('facade').classList.add('is-behind'); RABM.api.place(3080, 170)")
        S(800)
        rec.start('02-photo')
        b.move_to(3200)
        for _ in range(5):
            b.e(); S(250)
            if pg.evaluate("RABM.G.cutscene"): break
        b.settle(timeout=60, want_level='antarctica')
        S(300)
        b.settle(timeout=30)
        rec.stop()

        # 3. Le père quitte son troupeau
        rec.start('03-depart')
        b.move_to(880)
        b.wait_for("(() => { const c = RABM.colliders().find(c => c.el.classList.contains('is-floe')); return c.x < 960; })()", 8)
        b.jump_to(990)
        b.wait_for("(() => { const c = RABM.colliders().find(c => c.el.classList.contains('is-floe')); return c.x > 1080; })()", 8)
        b.jump_to(1300); b.move_to(1700)
        rec.stop()

        # 4a. 2006 : le ressort <button> et le serveur
        setup(pg, 'z2006'); S(3300); fast.settle()
        pg.evaluate("RABM.api.place(1560, 560)"); S(400)
        rec.start('04a-2006')
        b.move_to(1625); b.e(); b.move_to(1700)
        b.kb.down('ArrowRight'); b.kb.down('Space'); time.sleep(0.12); b.kb.up('Space')
        b.wait_for("RABM.G.player.x > 1765", 2); b.kb.up('ArrowRight')
        b.wait_for("RABM.G.player.vy < -1000", 3)
        b.kb.down('ArrowRight'); b.wait_for("RABM.G.player.x > 1880", 2); b.kb.up('ArrowRight')
        b.wait_ground(); b.move_to(1930); b.e(); S(700)
        rec.stop()

        # 4b. 2011 : le tiroir <details> devient une planche
        setup(pg, 'z2011'); S(3300); fast.settle()
        pg.evaluate("RABM.api.flag('lab-ok', true); RABM.api.el('drawer').classList.add('is-unlocked'); RABM.api.place(2150, 560)"); S(400)
        rec.start('04b-2011')
        b.move_to(2285); S(300); b.e(); S(700); b.move_to(2760); S(300)
        rec.stop()

        # 4c. 2016 : choix d'énergie <select> et ascenseur éolien
        setup(pg, 'z2016'); S(3300); fast.settle()
        pg.evaluate("RABM.api.place(1800, 560)"); S(400)
        rec.start('04c-2016')
        b.move_to(1890); S(300)
        pg.select_option('select[data-id="energy"]', 'eolien'); S(600)
        b.wait_for("(() => { const c = RABM.colliders().find(c => c.el.dataset.id === 'lift'); return c.y > 585; })()", 9)
        b.move_to(2100); b.jump_to(2200, hold=0.15)
        b.wait_for("(() => { const c = RABM.colliders().find(c => c.el.dataset.id === 'lift'); return c.y < 320; })()", 9)
        b.move_to(2420); S(400)
        rec.stop()

        # 4d. 2020 : l'inspecteur révèle les cases piégées du plan <table>
        setup(pg, 'z2020'); S(3300); fast.settle()
        pg.evaluate("RABM.api.place(1250, 560)"); S(400)
        rec.start('04d-2020')
        b.kb.press('i'); S(900)
        b.hop(1290, 1360); b.hop(1420, 1610); b.hop(1680, 1790); b.move_to(1960); S(300)
        b.kb.press('i')
        rec.stop()

        # 4e. 2023 : KERNEL PANIC
        setup(pg, 'z2023', "s.flags['panic-done'] = false;"); S(3300); fast.settle()
        pg.evaluate("RABM.api.el('blocker').remove(); RABM.api.place(1380, 560)"); S(400)
        rec.start('04e-panic')
        b.move_to(1440)
        b.kb.down('ArrowRight'); time.sleep(0.3); b.kb.up('ArrowRight')
        b.settle()
        b.wait_for("!!document.querySelector('#panic[open]')", 8)
        S(1800)
        for m in ('memoire', 'horloge', 'portail'):
            pg.check('#pm-' + m); S(450)
        b.wait_for("!document.querySelector('#panic[open]')", 5); S(600)
        rec.stop()

        # 5. Le dernier fragment : ESPOIR
        setup(pg, 'z2023', "s.flags['open:p-z5'] = true;"); S(3300); fast.settle()
        pg.evaluate("RABM.api.place(3960, 560)"); S(400)
        rec.start('05-espoir')
        b.move_to(4150)
        b.settle(timeout=20)
        S(200)
        rec.stop()

        # 6. La clairière : la carte cachée dans les racines
        setup(pg, 'planting', "s.fragments = " + json.dumps(F) + "; s.powers = " + json.dumps(P) + ";"); S(3300); fast.settle()
        pg.evaluate("RABM.api.place(760, 560)"); S(300)
        rec.start('06-plantation')
        b.move_to(1050)
        b.settle(timeout=60, want_level='museum-out')
        S(600)
        b.settle(timeout=20)
        rec.stop()

        # 7. 2026 : l'arbre au ruban rouge, la carte, le portail vers 2046
        pg.evaluate("RABM.api.place(2300, 560)"); S(500)
        rec.start('07-arbre')
        b.move_to(2440); b.e()
        b.settle(timeout=40)
        b.move_to(2910); b.e()
        b.settle(timeout=40, want_level='f-conflict')
        S(1200)
        rec.stop()
        fast.settle()

        # 8a. 2046 : débris, bouclier
        pg.evaluate("RABM.api.place(1260, 560)"); S(400)
        rec.start('08a-conflit')
        b.move_to(1380); b.kb.press('2'); b.move_to(1800); b.settle(timeout=10); S(200)
        rec.stop()

        # 8b. 2046 : le régulateur <input type=range> dissipe la pollution
        setup(pg, 'f-pollution', "s.flags.eco = 3;"); S(3300); fast.settle()
        pg.evaluate("RABM.api.place(1880, 560)"); S(500)
        rec.start('08b-pollution')
        b.move_to(2000); b.e(); S(300)
        for _ in range(20):
            b.kb.press('ArrowLeft'); time.sleep(0.07)
        S(300); b.kb.press('e'); S(400)
        b.move_to(2520); S(300)
        rec.stop()

        # 8c. 2046 : apaiser les drones pour traverser le vide
        setup(pg, 'f-robots'); S(3300); fast.settle()
        pg.evaluate("RABM.api.els('[data-robot=walker]')[0].remove(); RABM.api.place(760, 560)"); S(400)
        rec.start('08c-robots')
        b.move_to(850); S(300); b.kb.press('4'); S(700)
        b.wait_for("(() => { const d = RABM.colliders().filter(c => c.el.dataset.robot === 'drone')[0]; return d.x < 990; })()", 10)
        b.jump_to(1000, hold=0.25)
        S(2600); b.kb.press('4'); S(300)
        b.wait_for("(() => { const d = RABM.colliders().filter(c => c.el.dataset.robot === 'drone')[1]; return d.x < 1220; })()", 10)
        b.jump_to(1240, hold=0.25); b.jump_to(1560); S(400)
        rec.stop()

        # 9. Le laboratoire secret : la révélation
        setup(pg, 'lab', "s.flags['open:p-labo'] = true;"); S(3300); fast.settle()
        pg.evaluate("RABM.api.place(1150, 560)"); S(400)
        rec.start('09-revelation')
        b.move_to(1480)
        b.settle(timeout=120)
        S(2200)
        rec.stop()
        br.close()

if __name__ == '__main__':
    main()
