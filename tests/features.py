# Tests complémentaires : sauvegarde/reprise, mobile tactile, inspecteur, redimensionnement,
# pause, animations réduites, salle des collections.
import time, pathlib, sys
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[1]
URL = (ROOT / 'index.html').as_uri()
res = []
def check(ok, label):
    res.append((ok, label)); print(('✔ ' if ok else '✘ ') + label, flush=True)
errors = []
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    # ---------- Sauvegarde et reprise ----------
    ctx = br.new_context(viewport={'width': 1280, 'height': 720})
    pg = ctx.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(500)
    check(pg.is_hidden('#btn-continue'), 'pas de bouton Continuer sans sauvegarde')
    pg.evaluate("RABM.actions.newGame(); RABM.state.fragments=['intelligence']; RABM.state.powers=['ralenti']; RABM.gotoLevel('z2011')")
    pg.wait_for_timeout(3500)
    pg.evaluate("RABM.api.checkpoint(1560, 560, true)")
    pg.reload(); pg.wait_for_timeout(600)
    check(pg.is_visible('#btn-continue'), 'bouton Continuer après rechargement')
    pg.click('#btn-continue'); pg.wait_for_timeout(800)
    st = pg.evaluate("[RABM.G.level.id, Math.round(RABM.G.player.x), RABM.state.fragments.join(), RABM.G.player.char]")
    check(st[0] == 'z2011' and st[1] == 1560 and st[2] == 'intelligence' and st[3] == 'pere', f'reprise au point de sauvegarde {st}')
    # Pause
    pg.keyboard.press('p'); pg.wait_for_timeout(300)
    check(pg.evaluate("RABM.G.paused && document.querySelector('#screen-pause').classList.contains('is-visible')"), 'pause (P)')
    t1 = pg.evaluate("RABM.G.time"); pg.wait_for_timeout(500); t2 = pg.evaluate("RABM.G.time")
    check(t1 == t2, 'le temps de jeu est figé en pause')
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    check(pg.evaluate("!RABM.G.paused"), 'reprise (Échap)')
    # Inspecteur
    pg.keyboard.press('i'); pg.wait_for_timeout(400)
    check(pg.evaluate("RABM.G.gameEl.classList.contains('is-inspector') && !document.querySelector('#inspector-tip').hidden"), 'mode inspecteur (I) + infobulle')
    pg.screenshot(path=str(ROOT / 'tests/shots/inspector.png'))
    pg.keyboard.press('i')
    # Ralenti
    pg.keyboard.press('1'); pg.wait_for_timeout(200)
    check(pg.evaluate("RABM.G.timeScale < 1"), 'pouvoir Ralenti (1)')
    # Redimensionnement : collisions recalculées
    pg.set_viewport_size({'width': 900, 'height': 500}); pg.wait_for_timeout(600)
    y = pg.evaluate("RABM.G.player.y + RABM.G.player.h")
    check(abs(y - 640) < 2, f'toujours posé sur le sol après redimensionnement (pieds {y:.1f})')
    # Animations réduites
    pg.click('#btn-reduce-motion'); pg.wait_for_timeout(200)
    check(pg.evaluate("RABM.G.gameEl.classList.contains('reduce-motion')"), 'bouton Réduire les animations')
    # Salle des collections
    pg.keyboard.press('p'); pg.wait_for_timeout(300); pg.click('#btn-pause-collection'); pg.wait_for_timeout(300)
    n = pg.evaluate("document.querySelectorAll('.coll-card').length")
    fic = pg.evaluate("document.querySelectorAll('.coll-card.is-fiction').length")
    check(n == 29 and fic == 4, f'salle des collections : {n} cartes dont {fic} imaginaires')
    ctx.close()
    # ---------- Mobile tactile ----------
    ctx = br.new_context(viewport={'width': 844, 'height': 390}, has_touch=True, is_mobile=True, device_scale_factor=2)
    pg = ctx.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(500)
    pg.evaluate("RABM.actions.newGame(); RABM.gotoLevel('antarctica')"); pg.wait_for_timeout(3500)
    for i in range(10):
        if pg.evaluate("!!document.querySelector('#dlg[open]')"): pg.tap('#dlg')
        pg.wait_for_timeout(250)
    check(pg.is_visible('#tc-right'), 'commandes tactiles visibles')
    x0 = pg.evaluate("RABM.G.player.x")
    pg.dispatch_event('#tc-right', 'pointerdown'); pg.wait_for_timeout(700); pg.dispatch_event('#tc-right', 'pointerup')
    x1 = pg.evaluate("RABM.G.player.x")
    check(x1 - x0 > 100, f'bouton tactile ▶ déplace le personnage ({x0:.0f} → {x1:.0f})')
    pg.dispatch_event('#tc-jump', 'pointerdown'); pg.wait_for_timeout(120); pg.dispatch_event('#tc-jump', 'pointerup'); pg.wait_for_timeout(100)
    check(pg.evaluate("!RABM.G.player.onGround"), 'bouton tactile ▲ fait sauter')
    pg.wait_for_timeout(800)
    pg.screenshot(path=str(ROOT / 'tests/shots/mobile-landscape.png'))
    pg.set_viewport_size({'width': 390, 'height': 844}); pg.wait_for_timeout(400)
    check(pg.is_visible('#rotate-hint'), 'conseil « mode paysage » en portrait')
    pg.screenshot(path=str(ROOT / 'tests/shots/mobile-portrait.png'))
    ctx.close()
    br.close()
print('Erreurs JS :', errors)
ok = all(r[0] for r in res) and not errors
print('RÉSULTAT :', 'OK' if ok else 'ÉCHEC', f'({sum(r[0] for r in res)}/{len(res)})')
sys.exit(0 if ok else 1)
