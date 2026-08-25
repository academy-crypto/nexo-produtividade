// scripts/fix-typography-min-11px.mjs
// Auditoria Anti-Slop A-01: eleva a escala tipográfica mínima do app para 11px.
// Substitui text-[7px]..text-[10px] por text-[11px] em todos os .tsx/.ts de src/.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = 'src';
const replacements = [
  ['text-[7px]', 'text-[11px]'],
  ['text-[8px]', 'text-[11px]'],
  ['text-[9px]', 'text-[11px]'],
  ['text-[10px]', 'text-[11px]'],
];

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (/\.(tsx|ts)$/.test(entry.name)) out.push(full);
  }
  return out;
}

const files = walk(ROOT).filter(f => !f.includes('__tests__') && !f.includes('.backup') && !f.endsWith('.test.ts') && !f.endsWith('.test.tsx'));
let total = 0;
const changed = [];

for (const file of files) {
  let content = fs.readFileSync(file, 'utf8');
  let before = content;
  for (const [from, to] of replacements) {
    content = content.split(from).join(to);
  }
  if (content !== before) {
    const count = before.split('text-[').length - 1;
    fs.writeFileSync(file, content, 'utf8');
    changed.push(file);
    total += count;
  }
}

console.log(`Arquivos alterados: ${changed.length}`);
console.log(`Ocorrências aproximadas: ${total}`);
for (const f of changed) console.log(' -', f);
