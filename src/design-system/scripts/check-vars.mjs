#!/usr/bin/env node
// Falha se um var(--x) usado nos CSS do design system não estiver declarado.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const files = ['tokens.css', 'base.css', 'components.css', 'utilities.css'];
const text = Object.fromEntries(files.map((f) => [f, fs.readFileSync(path.join(dir, f), 'utf8')]));

const declared = new Set();
for (const t of Object.values(text)) for (const m of t.matchAll(/(--[a-z0-9-]+)\s*:/g)) declared.add(m[1]);

let missing = 0;
for (const [f, t] of Object.entries(text)) {
  for (const m of t.matchAll(/var\((--[a-z0-9-]+)/g)) {
    if (!declared.has(m[1])) { console.error(`${f}: ${m[1]} usado mas não declarado`); missing++; }
  }
}
console.log(`${declared.size} variáveis declaradas, ${missing} em falta.`);
if (missing) process.exit(1);
