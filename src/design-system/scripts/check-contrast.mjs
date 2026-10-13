#!/usr/bin/env node
// Valida contraste WCAG 2.x de todos os pares do design system, nos dois temas.
// Uso: node scripts/check-contrast.mjs [--table]   (sai com código 1 se algum par falhar)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const css = fs.readFileSync(path.join(dir, '..', 'tokens.css'), 'utf8');

function block(selectorRe) {
  const m = selectorRe.exec(css);
  if (!m) throw new Error('Bloco não encontrado: ' + selectorRe);
  const start = css.indexOf('{', m.index) + 1;
  const end = css.indexOf('\n}', start);
  const vars = {};
  for (const v of css.slice(start, end).matchAll(/--color-([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) vars[v[1]] = v[2];
  return vars;
}

const themes = {
  claro: block(/^:root\s*\{/m),
  escuro: block(/^\.dark,\s*\n?\[data-theme="dark"\]\s*\{/m),
};

const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

// [descrição, primeiro plano, fundo, mínimo]
const T = 4.5, U = 3;
const pairs = [];
const textOn = (fg, bgs) => bgs.forEach((bg) => pairs.push([`${fg} → ${bg}`, fg, bg, T]));
textOn('ink', ['canvas', 'surface', 'surface-elevated', 'surface-sunken']);
textOn('ink-strong', ['canvas', 'surface', 'surface-elevated', 'surface-sunken']);
textOn('ink-muted', ['canvas', 'surface', 'surface-elevated', 'surface-sunken']);
textOn('ink-soft', ['canvas', 'surface', 'surface-elevated', 'surface-sunken']);
for (const s of ['primary', 'success', 'warning', 'error', 'info']) {
  textOn(`${s}-ink`, ['canvas', 'surface', 'surface-elevated', `${s}-soft`]);
}
textOn('primary-ink', ['primary-softer']);
for (const st of ['primary', 'primary-hover', 'primary-active']) pairs.push([`on-primary → ${st}`, 'on-primary', st, T]);
for (const st of ['error', 'error-hover', 'error-active']) pairs.push([`on-error → ${st}`, 'on-error', st, T]);
for (const bg of ['canvas', 'surface', 'surface-elevated', 'surface-sunken']) pairs.push([`border-input → ${bg}`, 'border-input', bg, U]);
for (const bg of ['canvas', 'surface', 'surface-elevated']) pairs.push([`focus → ${bg}`, 'focus', bg, U]);
pairs.push(['ink-muted → primary-soft', 'ink-muted', 'primary-soft', T]);
// Não-texto (ícones, barras, pontos): estado >= 3:1 sobre as superfícies; texto escuro sobre o fundo de aviso.
// `primary` é fundo de botão (com texto escuro) e não passa 3:1 sobre o canvas: para ícones/barras/pontos usa-se `primary-active` (.bg-primary-graphic / .stroke-primary).
for (const [st, tok] of [['primary', 'primary-active'], ['success', 'success'], ['warning', 'warning'], ['error', 'error'], ['info', 'info']]) {
  for (const bg of ['canvas', 'surface', 'surface-elevated', 'surface-sunken']) pairs.push([`${tok} (não-texto) → ${bg}`, tok, bg, U]);
}
pairs.push(['on-primary → warning', 'on-primary', 'warning', T]);

let fails = 0, total = 0;
const rows = [];
for (const [theme, vars] of Object.entries(themes)) {
  for (const [name, fg, bg, min] of pairs) {
    if (!vars[fg] || !vars[bg]) { console.error(`Token em falta (${theme}): ${fg} ou ${bg}`); fails++; continue; }
    const r = ratio(vars[fg], vars[bg]);
    total++;
    const ok = r >= min;
    if (!ok) { fails++; console.error(`FALHA (${theme}) ${name}: ${r.toFixed(2)}:1 < ${min}:1`); }
    rows.push({ theme, name, r, min, ok });
  }
}

if (process.argv.includes('--table')) {
  for (const row of rows) console.log(`${row.theme.padEnd(7)} ${row.name.padEnd(42)} ${row.r.toFixed(2)}:1  (mín ${row.min})`);
}

const keysL = Object.keys(themes.claro).sort().join();
const keysD = Object.keys(themes.escuro).sort().join();
if (keysL !== keysD) { console.error('Os dois temas não têm as mesmas chaves de cor.'); fails++; }

console.log(`${total} verificações, ${fails} falhas, ${Object.keys(themes.claro).length} cores por tema.`);
if (fails) process.exit(1);
console.log('Todos os pares passam WCAG 2.2 AA.');
