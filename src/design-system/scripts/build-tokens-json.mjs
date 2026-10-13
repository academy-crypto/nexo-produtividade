#!/usr/bin/env node
// Regenera tokens.json a partir de tokens.css (para Figma / Style Dictionary / canvas).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const css = fs.readFileSync(path.join(dir, 'tokens.css'), 'utf8');

function colors(re) {
  const m = re.exec(css);
  const start = css.indexOf('{', m.index) + 1;
  const end = css.indexOf('\n}', start);
  const out = {};
  for (const v of css.slice(start, end).matchAll(/--color-([a-z0-9-]+):\s*([^;]+);/g)) out[v[1]] = v[2].trim();
  return out;
}

function group(prefix) {
  const out = {};
  const block = /:root\s*\{\s*\n\s*\/\* Tipografia[\s\S]*?\n\}/.exec(css)?.[0] ?? '';
  for (const v of block.matchAll(new RegExp(`--${prefix}([a-z0-9-]+):\\s*([^;]+);`, 'g'))) out[v[1]] = v[2].trim();
  return out;
}

const tokens = {
  version: '2.0.0',
  colors: { light: colors(/^:root\s*\{/m), dark: colors(/^\.dark,\s*\n?\[data-theme="dark"\]\s*\{/m) },
  fontFamily: group('ds-font-'),
  fontSize: group('ds-text-'),
  radius: group('ds-radius-'),
  space: group('space-'),
  motion: group('transition-'),
};
fs.writeFileSync(path.join(dir, 'tokens.json'), JSON.stringify(tokens, null, 2) + '\n');
console.log('tokens.json gerado.');
