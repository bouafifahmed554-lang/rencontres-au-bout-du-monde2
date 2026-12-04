# Montage de la bande-annonce : plans filmés (accélérés par endroits) + cartons + musique générée.
import json, pathlib, subprocess, os
import numpy as np, wave

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE / 'out'; SEG = OUT / 'segs'; SEG.mkdir(parents=True, exist_ok=True)
FPS = 30
ENC = ['-c:v', 'libx264', '-crf', '19', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-r', str(FPS)]

# (type, source, début, fin, vitesse, fondu_entrée, fondu_sortie)
PLAN = [
 ('card', 't0', 4.0),
 ('clip', '01-musee', 0.3, 10.4, 1.35, 1, 1),
 ('card', 't1', 2.6),
 ('clip', '02-photo', 1.5, 22.0, 2.1, 1, 0),
 ('clip', '02-photo', 22.0, 25.4, 1.0, 0, 1),
 ('card', 't2', 2.6),
 ('clip', '02-photo', 25.4, 31.5, 1.7, 1, 0),
 ('clip', '03-depart', 0.0, 6.6, 1.2, 0, 1),
 ('card', 't3', 3.0),
 ('clip', '04a-2006', 0.0, 3.1, 1.0, 1, 1),
 ('clip', '04b-2011', 0.0, 3.7, 1.0, 1, 1),
 ('clip', '04c-2016', 1.5, 12.2, 2.0, 1, 1),
 ('clip', '04d-2020', 0.0, 4.3, 1.1, 1, 1),
 ('clip', '04e-panic', 1.0, 8.9, 1.4, 1, 1),
 ('card', 't4', 2.4),
 ('clip', '05-espoir', 0.0, 5.7, 1.1, 1, 1),
 ('card', 't5', 2.6),
 ('clip', '06-plantation', 0.0, 24.2, 1.9, 1, 0),
 ('clip', '06-plantation', 24.2, 27.2, 1.0, 0, 1),
 ('card', 't6', 2.6),
 ('clip', '07-arbre', 0.0, 21.5, 1.9, 1, 0),
 ('clip', '07-arbre', 21.5, 25.3, 1.0, 0, 1),
 ('card', 't7', 2.6),
 ('clip', '08a-conflit', 0.0, 5.2, 1.2, 1, 1),
 ('clip', '08b-pollution', 0.0, 5.4, 1.0, 1, 1),
 ('clip', '08c-robots', 0.0, 16.7, 2.0, 1, 1),
 ('card', 't8', 2.8),
 ('clip', '09-revelation', 0.0, 16.5, 2.0, 1, 0),
 ('clip', '09-revelation', 16.5, 27.5, 1.25, 0, 0),
 ('clip', '09-revelation', 27.5, 39.3, 1.9, 0, 1),
 ('card', 'end', 6.0),
]
FADE = 0.3

def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        raise SystemExit(r.stderr[-2000:])

def render(i, item):
    final = SEG / f'{i:02d}.mp4'
    tmp = SEG / f'{i:02d}.tmp.mp4'
    if item[0] == 'card':
        _, name, dur = item
        vf = f'format=yuv420p,loop=-1:1,trim=duration={dur},fade=in:st=0:d=0.4,fade=out:st={dur - 0.5:.2f}:d=0.5'
        run(['ffmpeg', '-y', '-framerate', str(FPS), '-i', str(OUT / 'cards' / f'{name}.png'), '-vf', vf, *ENC, str(tmp)])
    else:
        _, clip, a, b, speed, fin, fout = item
        d = OUT / 'clips' / clip
        meta = json.loads((d / 'frames.json').read_text()); t0 = meta[0][0]
        fr = [(ts - t0, fn) for ts, fn in meta if a <= ts - t0 <= b]
        lst = SEG / f'{i:02d}.txt'
        lines = []
        for k, (t, fn) in enumerate(fr):
            nxt = fr[k + 1][0] if k + 1 < len(fr) else t + 1 / 48
            lines.append(f"file '{d / fn}'\nduration {(nxt - t) / speed:.5f}")
        lines.append(f"file '{d / fr[-1][1]}'")
        lst.write_text('\n'.join(lines) + '\n')
        dur = (fr[-1][0] - fr[0][0]) / speed + 1 / 48
        vf = f'fps={FPS},scale=1280:720:flags=lanczos,format=yuv420p'
        if fin: vf += f',fade=in:st=0:d={FADE}'
        if fout: vf += f',fade=out:st={dur - FADE:.2f}:d={FADE}'
        run(['ffmpeg', '-y', '-f', 'concat', '-safe', '0', '-i', str(lst), '-vf', vf, '-t', f'{dur:.3f}', *ENC, str(tmp)])
    os.replace(tmp, final)
    return final

def duration(f):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(f)], capture_output=True, text=True)
    return float(r.stdout.strip())

# ---------- Musique : nappe + arpèges + pulsation, générée (aucun échantillon) ----------
def music(total, starts, path):
    sr = 44100
    n = int(total * sr)
    t = np.arange(n) / sr
    out = np.zeros((n, 2))
    bpm = 92; beat = 60 / bpm; bar = 4 * beat
    def note(m): return 440 * 2 ** ((m - 69) / 12)
    # La mineur -> Fa -> Do -> Sol (en MIDI)
    prog = [[57, 60, 64], [53, 57, 60], [48, 55, 60], [55, 59, 62]]
    future_t, reveal_t, end_t = starts['t7'], starts['t8'], starts['end']
    # Nappe
    for k in range(int(total / bar) + 1):
        s0 = k * bar; s1 = min(total, s0 + bar)
        if s0 >= total: break
        chord = prog[k % 4] if s0 < end_t else [48, 52, 55, 60]
        i0, i1 = int(s0 * sr), int(s1 * sr)
        tt = t[i0:i1] - s0
        env = np.minimum(1, tt / 0.8) * np.minimum(1, (s1 - s0 - tt) / 0.6 + 0.2)
        sig = np.zeros_like(tt)
        for m in chord:
            f = note(m)
            for h, amp in ((1, 1), (2, .35), (3, .12)):
                sig += amp * np.sin(2 * np.pi * f * h * tt + h) * (1 + 0.003 * np.sin(2 * np.pi * 0.3 * tt))
        bright = 0.06 if s0 < future_t else 0.075
        out[i0:i1, 0] += sig * env * bright
        out[i0:i1, 1] += np.roll(sig, 120) * env * bright
        # Basse
        f = note(chord[0] - 12)
        out[i0:i1, :] += (np.sin(2 * np.pi * f * tt) * env * 0.09)[:, None]
    # Arpèges (croches), après l'introduction
    step = beat / 2
    k = 0
    while True:
        s0 = starts['t1'] + k * step
        if s0 >= end_t: break
        chord = prog[int(s0 / bar) % 4]
        m = chord[[0, 1, 2, 1][k % 4]] + 12 + (12 if (k // 8) % 2 and s0 > future_t else 0)
        i0 = int(s0 * sr); L = int(0.45 * sr)
        tt = np.arange(min(L, n - i0)) / sr
        pl = np.sin(2 * np.pi * note(m) * tt) * np.exp(-tt * 7) + 0.3 * np.sin(4 * np.pi * note(m) * tt) * np.exp(-tt * 12)
        g = 0.05 if s0 < reveal_t else 0.035
        pan = 0.5 + 0.35 * np.sin(k * 0.7)
        out[i0:i0 + len(tt), 0] += pl * g * (1 - pan) * 2
        out[i0:i0 + len(tt), 1] += pl * g * pan * 2
        k += 1
    # Pulsation douce (le passé et le futur), coupée pour la révélation
    for s0 in np.arange(starts['t3'], reveal_t, beat):
        i0 = int(s0 * sr); L = int(0.25 * sr)
        tt = np.arange(min(L, n - i0)) / sr
        kick = np.sin(2 * np.pi * (55 + 90 * np.exp(-tt * 30)) * tt) * np.exp(-tt * 14)
        out[i0:i0 + len(tt), :] += (kick * (0.22 if s0 > future_t else 0.15))[:, None]
    # Fondus généraux et normalisation
    fade = np.minimum(1, t / 2.0) * np.minimum(1, (total - t) / 3.0)
    out *= fade[:, None]
    out /= np.max(np.abs(out)) / 0.85
    with wave.open(str(path), 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((out * 32767).astype('<i2').tobytes())

if __name__ == '__main__':
    files, starts, acc = [], {}, 0.0
    for i, item in enumerate(PLAN):
        f = render(i, item)
        if item[0] == 'card': starts.setdefault(item[1], acc)
        acc += duration(f)
        files.append(f)
        print(f'{i:02d} {item[1]:<14} {acc:6.1f} s', flush=True)
    (SEG / 'all.txt').write_text(''.join(f"file '{f}'\n" for f in files))
    silent = OUT / 'video-silent.tmp.mp4'
    run(['ffmpeg', '-y', '-f', 'concat', '-safe', '0', '-i', str(SEG / 'all.txt'), '-c', 'copy', str(silent)])
    total = duration(silent)
    music(total, starts, OUT / 'music.wav')
    final = OUT / 'Rencontres au bout du monde - bande-annonce.mp4'
    tmp = OUT / 'final.tmp.mp4'
    run(['ffmpeg', '-y', '-i', str(silent), '-i', str(OUT / 'music.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', str(tmp)])
    os.replace(tmp, final)
    print('OK', final, f'{total:.1f} s')
