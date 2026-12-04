# Tour visuel : chaque niveau est construit puis photographié à plusieurs positions de caméra.
import sys, pathlib
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[1]
only = sys.argv[1:] 
errors = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    pg = b.new_page(viewport={'width': 1280, 'height': 720})
    pg.on('console', lambda m: m.type == 'error' and errors.append(m.text))
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto((ROOT / 'index.html').as_uri())
    pg.wait_for_timeout(500)
    levels = pg.evaluate("Object.keys(RABM.api.G.level ? {} : {}) && ['museum-in','antarctica','z2006','z2011','z2016','z2020','z2023','planting','museum-out','f-conflict','f-pollution','f-robots','lab']")
    pg.evaluate("document.querySelector('#screen-start').classList.remove('is-visible'); RABM.G.running = true; document.querySelector('#game').classList.add('is-playing')")
    for lv in levels:
        if only and lv not in only: continue
        w = pg.evaluate(f"RABM.buildLevel('{lv}', {{useCheckpoint:false}}).width")
        xs = list(range(0, w, 1150))
        for i, x in enumerate(xs):
            pg.evaluate(f"RABM.G.player.x = {x + 600}; RABM.G.player.y = 100; RABM.G.player.vy = 0")
            pg.wait_for_timeout(350)
            pg.evaluate(f"RABM.G.player.x = {x + 600}")
            pg.wait_for_timeout(250)
            pg.screenshot(path=str(ROOT / f'tests/shots/tour-{lv}-{i}.png'))
    print('ERRORS', errors)
    b.close()
