// tools/build.mjs : RENCONTRES AU BOUT DU MONDE
// 1) Génère js/generated/assets.js (données JSON + SVG en texte) à partir de /data et /assets/svg.
// 2) Assemble les modules ES de /js en un seul script classique dist/game.js,
//    pour que le jeu fonctionne en ouvrant index.html directement (file://),
//    où les navigateurs bloquent les modules ES et fetch().
// Usage : node tools/build.mjs
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { join, dirname, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const rd = (p) => readFileSync(join(ROOT, p), 'utf8');

// ---------- 1. Données ----------
const json = (f) => JSON.parse(rd('data/' + f));
const DATA = {
  cards: [
    ...json('museum-cards-z1-z2.json'),
    ...json('museum-cards-z3-z4.json'),
    ...json('museum-cards-z5-futur.json'),
  ],
  dialogues: json('dialogues.json'),
  puzzles: json('puzzles.json'),
  texts: json('texts.json'),
};

// ---------- 2. SVG ----------
// Préfixe tous les id d'un fichier (sauf ceux des <symbol>) et réécrit les références,
// pour éviter les collisions quand plusieurs SVG sont insérés dans la même page.
function prefixIds(svg, prefix) {
  const symbolIds = new Set([...svg.matchAll(/<symbol[^>]*\sid="([^"]+)"/g)].map((m) => m[1]));
  const ids = [...svg.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]).filter((id) => !symbolIds.has(id));
  for (const id of new Set(ids)) {
    const esc = id.replace(/[-]/g, '\\-');
    svg = svg
      .replace(new RegExp(`\\sid="${esc}"`, 'g'), ` id="${prefix}${id}"`)
      .replace(new RegExp(`href="#${esc}"`, 'g'), `href="#${prefix}${id}"`)
      .replace(new RegExp(`url\\(#${esc}\\)`, 'g'), `url(#${prefix}${id})`);
  }
  return svg;
}
const clean = (s) => s.replace(/<!--[\s\S]*?-->/g, '').replace(/\n+/g, '\n').trim();
// Les poses et états sont pilotés par CSS (classes), pas par style inline.
const unhide = (s) => s.replace(/ style="display:none"/g, '');

const SVG = {
  pere: unhide(prefixIds(clean(rd('assets/svg/characters/pingu-pere.svg')), 'pe_')),
  fils: unhide(prefixIds(clean(rd('assets/svg/characters/pingu-fils.svg')), 'fi_')),
  robot: unhide(prefixIds(clean(rd('assets/svg/characters/pingu-robot.svg')), 'ro_')),
  sheets: [
    'characters/robots-2046.svg',
    'npc/npc-sheet.svg',
    'objects/fragments-map.svg',
    'objects/scene-props.svg',
    'objects/tree-stages.svg',
  ].map((f) => clean(rd('assets/svg/' + f))),
};

mkdirSync(join(ROOT, 'js/generated'), { recursive: true });
writeFileSync(
  join(ROOT, 'js/generated/assets.js'),
  `// Fichier généré par tools/build.mjs : ne pas modifier à la main.\n` +
    `export const DATA = ${JSON.stringify(DATA)};\n` +
    `export const SVG = ${JSON.stringify(SVG)};\n`
);

// ---------- 3. Bundle ----------
// Chaque module devient une fonction qui renvoie ses exports ; les imports deviennent
// des déstructurations. Règle du projet : uniquement des exports nommés.
const modules = new Map(); // chemin -> { deps, code }
function load(file) {
  if (modules.has(file)) return;
  let src = rd(file);
  const deps = [];
  src = src.replace(/^import\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"];?\s*$/gm, (_, names, spec) => {
    const dep = relative(ROOT, resolve(ROOT, dirname(file), spec)).replace(/\\/g, '/');
    deps.push(dep);
    const binds = names.split(',').map((n) => n.trim()).filter(Boolean)
      .map((n) => n.replace(/\s+as\s+/, ': ')).join(', ');
    return `const { ${binds} } = __m[${JSON.stringify(dep)}];`;
  });
  if (/^import\s/m.test(src)) throw new Error(`Import non pris en charge dans ${file}`);
  const exported = [];
  src = src.replace(/^export\s+(async\s+function|function|const|let|class)\s+([A-Za-z_$][\w$]*)/gm, (_, kw, name) => {
    exported.push(name);
    return `${kw} ${name}`;
  });
  src = src.replace(/^export\s*\{([^}]*)\};?/gm, (_, names) => {
    names.split(',').map((n) => n.trim()).filter(Boolean).forEach((n) => exported.push(n));
    return '';
  });
  if (/^export\s/m.test(src)) throw new Error(`Export non pris en charge dans ${file}`);
  modules.set(file, { deps, code: src, exported });
  deps.forEach(load);
}
load('js/main.js');

const order = [];
const seen = new Set();
(function visit(f, stack = []) {
  if (seen.has(f)) return;
  if (stack.includes(f)) throw new Error('Import circulaire : ' + [...stack, f].join(' -> '));
  modules.get(f).deps.forEach((d) => visit(d, [...stack, f]));
  seen.add(f);
  order.push(f);
})('js/main.js');

let out = `/* RENCONTRES AU BOUT DU MONDE : bundle généré par tools/build.mjs (${order.length} modules).\n   Sources lisibles dans /js. Ne pas modifier ce fichier. */\n(function () {\n'use strict';\nconst __m = {};\n`;
for (const f of order) {
  const { code, exported } = modules.get(f);
  out += `\n// ===== ${f} =====\n__m[${JSON.stringify(f)}] = (function () {\n${code}\nreturn { ${exported.join(', ')} };\n})();\n`;
}
out += '\n})();\n';
mkdirSync(join(ROOT, 'dist'), { recursive: true });
writeFileSync(join(ROOT, 'dist/game.js'), out);
console.log(`OK : ${order.length} modules -> dist/game.js (${(out.length / 1024).toFixed(0)} Ko)`);
