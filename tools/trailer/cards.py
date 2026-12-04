# Cartons-titres de la bande-annonce, rendus en HTML puis capturés en PNG 1280x720.
import pathlib, json
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parent
LOGO = (HERE.parents[1] / 'assets/img/kps-pingu.png').as_uri()
CARDS = {
 't0': ('Antarctique, 2006', 'Un pingouin quitte son troupeau<br>et marche, seul, vers les montagnes.', 'Personne ne l’a jamais revu.'),
 't1': ('2026', 'Au musée, son fils découvre<br>une vieille photographie…', ''),
 't2': ('Le passé', 'Pour comprendre, il remonte le temps<br>dans les pas de son père.', ''),
 't3': ('2006 → 2026', 'Vingt ans de réussites humaines.<br>Cinq fragments à réunir.', 'Intelligence · Vie · Planète · Paix · Espoir'),
 't4': ('Le dernier fragment', 'ESPOIR', ''),
 't5': ('La carte', 'Cinq fragments. Une carte.<br>Une pousse au ruban rouge.', ''),
 't6': ('Retour en 2026', 'La pousse est devenue un arbre…<br>et la carte l’attendait.', ''),
 't7': ('2046', 'Un futur à réparer.', 'Conflits · Pollution · Robots incontrôlés'),
 't8': ('Au bout du monde', 'une rencontre.', ''),
}
CSS = """
*{margin:0;box-sizing:border-box}
body{width:1280px;height:720px;overflow:hidden;font-family:system-ui,'Segoe UI',Roboto,sans-serif;color:#F7F8FC;
 background:radial-gradient(ellipse 70% 60% at 50% 55%,rgba(123,63,143,.45),transparent 70%),
 radial-gradient(ellipse 50% 40% at 80% 20%,rgba(230,58,63,.25),transparent 70%),
 radial-gradient(ellipse 50% 40% at 15% 85%,rgba(59,77,168,.45),transparent 70%),#100E24;
 display:grid;place-items:center;text-align:center}
.snow{position:absolute;inset:0;background-image:radial-gradient(circle 1.5px,rgba(255,255,255,.55) 98%,transparent),radial-gradient(circle 1px,rgba(207,214,255,.5) 98%,transparent);
 background-size:140px 120px,90px 70px;background-position:0 0,40px 30px;opacity:.5}
.k{font-weight:800;font-size:22px;letter-spacing:.06em;color:#FFC94A;margin-bottom:18px}
.h{font-weight:900;font-size:52px;line-height:1.12;text-wrap:balance}
.big{font-size:120px;letter-spacing:.02em;background:linear-gradient(135deg,#5B7CFF,#B05CC8 50%,#FF6B6B);-webkit-background-clip:text;color:transparent}
.s{margin-top:22px;font-size:24px;font-weight:600;color:#C8CCEA}
.bar{width:120px;height:6px;border-radius:3px;margin:0 auto 26px;background:linear-gradient(90deg,#3B4DA8,#7B3F8F,#E63A3F)}
.title{font-weight:900;font-size:76px;line-height:1.02;background:linear-gradient(135deg,#6D86FF,#B05CC8 50%,#FF6B6B);-webkit-background-clip:text;color:transparent}
img{width:150px;height:150px;margin-bottom:10px}
"""
def page(k, h, s):
    cls = 'h big' if h in ('ESPOIR',) else 'h'
    return f"<html><head><style>{CSS}</style></head><body><div class=snow></div><div><div class=bar></div><div class=k>{k}</div><div class='{cls}'>{h}</div>{f'<div class=s>{s}</div>' if s else ''}</div></body></html>"
END = f"""<html><head><style>{CSS}</style></head><body><div class=snow></div><div>
<img src="{LOGO}"><div class=k>MUSÉE DES RÉUSSITES DE L’HUMANITÉ · 2006 – 2046</div>
<div class=title>Rencontres<br>au bout du monde</div>
<div class=s>Un voyage entre le passé, le présent et le futur.</div>
<div class=s style="font-size:19px;margin-top:30px;color:#9FA6D8">Nuit de l’Info · Défi KPS « Le pingouin prend la page ! »<br>Jouable dans le navigateur : la page web est le terrain de jeu.</div></div></body></html>"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    pg = b.new_page(viewport={'width': 1280, 'height': 720})
    for name, (k, h, s) in CARDS.items():
        pg.set_content(page(k, h, s)); pg.wait_for_timeout(100)
        pg.screenshot(path=str(HERE / f'out/cards/{name}.png'))
    pg.goto('about:blank'); (HERE/'out/cards/end.html').write_text(END)
    pg.goto((HERE/'out/cards/end.html').as_uri()); pg.wait_for_timeout(300)
    pg.screenshot(path=str(HERE / 'out/cards/end.png'))
    b.close()
print('ok')
