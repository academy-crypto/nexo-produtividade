#!/usr/bin/env node
// Lista campos de formulário (input/select/textarea) sem rótulo acessível próximo.
// Heurística: o elemento não tem aria-label nem id com um <label htmlFor> a apontar para ele.
// Uso: node tools/find-fields-without-label.mjs src/components [--out=reports/x.txt]
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const root = args.find((a) => !a.startsWith('--')) ?? 'src/components';
const out = (args.find((a) => a.startsWith('--out=')) ?? '').slice(6);

const files = [];
(function walk(d) {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (/\.tsx$/.test(p)) files.push(p);
  }
})(root);

const results = [];
for (const f of files) {
  const lines = fs.readFileSync(f, 'utf8').split('\n');
  lines.forEach((line, i) => {
    if (!/<(input|select|textarea)\b/.test(line)) return;
    if (/type="(hidden|submit|button|file)"/.test(line)) return;
    // tem aria-label/aria-labelledby ou id?
    if (/aria-label(ledby)?=/.test(line)) return;
    const idm = /\bid="([^"]+)"/.exec(line);
    if (idm) {
      const id = idm[1];
      // procura <label htmlFor="id"> no ficheiro todo
      const re = new RegExp(`htmlFor=["']${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["']`);
      if (re.test(lines.join('\n'))) return;
    }
    results.push(`${path.relative('.', f)}:${i + 1}  ${line.trim().slice(0, 140)}`);
  });
}

const text = `Campos sem aria-label nem <label htmlFor> (Fase 4 — rótulos).
Gerado por tools/find-fields-without-label.mjs. Total: ${results.length}\n\n${results.join('\n')}\n`;

if (out) fs.writeFileSync(out, text);
else console.log(text);
console.error(`${results.length} campos sem rotulo em ${files.length} ficheiros.`);
