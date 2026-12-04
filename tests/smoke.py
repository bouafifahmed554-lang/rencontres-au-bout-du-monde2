# Test de fumée : chargement en file://, erreurs console, démarrage, gravité/collision.
import sys, json, pathlib
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[1]
URL = (ROOT / 'index.html').as_uri()
errors = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--autoplay-policy=no-user-gesture-required'])
    pg = b.new_page(viewport={'width': 1280, 'height': 720})
    pg.on('console', lambda m: m.type in ('error', 'warning') and errors.append(f'{m.type}: {m.text}'))
    pg.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
    pg.on('requestfailed', lambda r: errors.append(f'requestfailed: {r.url}'))
    pg.goto(URL)
    pg.wait_for_timeout(800)
    pg.screenshot(path=str(ROOT / 'tests/shots/00-start.png'))
    pg.click('#btn-play')
    pg.wait_for_timeout(4500)
    pg.screenshot(path=str(ROOT / 'tests/shots/01-bus.png'))
    st = pg.evaluate("({x: RABM.G.player.x, y: RABM.G.player.y, ground: RABM.G.player.onGround, n: RABM.colliders().length, cut: RABM.G.cutscene})")
    print('state', st)
    print('ERRORS', json.dumps(errors, indent=1, ensure_ascii=False))
    b.close()
