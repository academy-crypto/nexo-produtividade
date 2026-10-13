#!/usr/bin/env node
// Conta resíduos de cores/estilos fora do design system durante a migração.
// Uso: node scripts/find-legacy-classes.mjs src/components [--files] [--skip=LandingView.tsx,notes/]
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const root = args.find((a) => !a.startsWith('--')) ?? 'src/components';
const showFiles = args.includes('--files');
const skip = (args.find((a) => a.startsWith('--skip=')) ?? '').slice(7).split(',').filter(Boolean);

const PALETTE = 'indigo|zinc|gray|slate|red|green|amber|emerald|rose|blue|violet|purple|yellow|orange|sky|teal|cyan|neutral|stone|fuchsia|pink|lime';
const rules = {
  'cor Tailwind (paleta)': new RegExp(`(?<![\\w-])(?:[a-z-]+:)*(?:bg|text|border|ring|from|to|via|divide|outline|fill|stroke|shadow|placeholder|accent|caret|decoration)-(?:${PALETTE})-\\d{2,3}(?:\\/\\d+)?(?![\\w-])`, 'g'),
  'cor hex arbitrária': /(?<![\w-])(?:[a-z-]+:)*(?:bg|text|border|ring|from|to|via|divide|outline|fill|stroke|shadow)-\[#[0-9a-fA-F]{3,8}\](?:\/\d+)?/g,
  'bg/text white|black': /(?<![\w-])(?:[a-z-]+:)*(?:bg|text|border)-(?:white|black)(?:\/\d+)?(?![\w-])/g,
  'prefixo dark: em cor': /(?<![\w-])dark:(?:[a-z-]+:)*(?:bg|text|border|ring|divide|from|to|via|fill|stroke|shadow|placeholder)-[\w\[\]#./-]+/g,
  'focus:outline-none': /focus:outline-none/g,
};

const files = [];
(function walk(d) {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (/\.(tsx|jsx)$/.test(p) && !skip.some((s) => p.includes(s))) files.push(p);
  }
})(root);

const totals = Object.fromEntries(Object.keys(rules).map((k) => [k, 0]));
const perFile = [];
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  let n = 0;
  for (const [name, re] of Object.entries(rules)) {
    const c = (src.match(re) ?? []).length;
    totals[name] += c;
    n += c;
  }
  if (n) perFile.push([n, f]);
}

let total = 0;
for (const [k, v] of Object.entries(totals)) { console.log(`${String(v).padStart(6)}  ${k}`); total += v; }
console.log(`Total: ${total}  (${files.length} ficheiros analisados)`);
if (showFiles) perFile.sort((a, b) => b[0] - a[0]).forEach(([n, f]) => console.log(`${String(n).padStart(6)}  ${f}`));
