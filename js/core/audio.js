// js/core/audio.js : sons discrets synthétisés avec WebAudio (aucun fichier, fonctionne hors ligne).
let ctx = null;
let muted = false;

function ac() {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, { type = 'sine', vol = 0.06, slide = 0, delay = 0 } = {}) {
  if (muted) return;
  const a = ac();
  if (!a) return;
  const t = a.currentTime + delay;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

export const sfx = {
  jump: () => tone(420, 0.12, { type: 'triangle', slide: 260 }),
  land: () => tone(140, 0.06, { type: 'triangle', vol: 0.03 }),
  bounce: () => tone(300, 0.25, { type: 'square', vol: 0.04, slide: 600 }),
  hurt: () => tone(220, 0.25, { type: 'sawtooth', vol: 0.05, slide: -150 }),
  click: () => tone(880, 0.05, { type: 'square', vol: 0.03 }),
  door: () => [330, 440, 660].forEach((f, i) => tone(f, 0.15, { delay: i * 0.08 })),
  wrong: () => tone(160, 0.3, { type: 'square', vol: 0.04 }),
  collect: () => [660, 880, 1320].forEach((f, i) => tone(f, 0.18, { type: 'triangle', delay: i * 0.07 })),
  power: () => tone(500, 0.4, { type: 'sine', slide: 500, vol: 0.05 }),
  portal: () => tone(200, 1.2, { type: 'sine', slide: 900, vol: 0.05 }),
  glitch: () => [0, 1, 2, 3].forEach((i) => tone(80 + Math.random() * 600, 0.07, { type: 'square', vol: 0.03, delay: i * 0.06 })),
  talk: () => tone(520 + Math.random() * 120, 0.03, { type: 'triangle', vol: 0.015 }),
};

export function setMuted(m) {
  muted = m;
}
export function isMuted() {
  return muted;
}
