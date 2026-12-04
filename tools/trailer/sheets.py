import json, pathlib, sys
from PIL import Image, ImageDraw
OUT = pathlib.Path('out'); (OUT/'sheets').mkdir(exist_ok=True)
step = float(sys.argv[1]) if len(sys.argv) > 1 else 2.0
for d in sorted((OUT/'clips').iterdir()):
    meta = json.loads((d/'frames.json').read_text()); t0 = meta[0][0]
    picks, nxt = [], 0
    for ts, fn in meta:
        if ts - t0 >= nxt: picks.append((ts - t0, fn)); nxt += step
    cols = 4; w, h = 320, 180
    sheet = Image.new('RGB', (cols*w, ((len(picks)+cols-1)//cols)*h), 'black')
    for i, (t, fn) in enumerate(picks):
        im = Image.open(d/fn).resize((w, h)); dr = ImageDraw.Draw(im)
        dr.rectangle([0, 0, 52, 16], fill='black'); dr.text((3, 2), f'{t:5.1f}s', fill='yellow')
        sheet.paste(im, ((i % cols)*w, (i//cols)*h))
    sheet.save(OUT/'sheets'/f'{d.name}.jpg', quality=80)
    print(d.name, len(picks))
