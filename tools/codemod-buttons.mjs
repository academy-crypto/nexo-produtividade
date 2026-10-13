#!/usr/bin/env node
// Botões primários com classes soltas -> `btn btn-{sm|md} btn-primary` (+ utilitários de layout).
import fs from 'node:fs';
import path from 'node:path';
const root = process.argv[2];
const skip = /LandingView|TermsOfService|PrivacyPolicy|notes\//;
const KEEP = /^(?:(?:sm|md|lg|xl):)*(?:w-full|w-auto|self-(?:start|end|center|stretch)|shrink-0|flex-shrink-0|flex-1|grow|order-\S+|-?(?:m[trblxy]?)-\S+|col-span-\S+|justify-self-\S+|whitespace-\S+|hidden|sm:\S+|md:\S+|lg:\S+)$/;
const files = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); fs.statSync(p).isDirectory() ? walk(p) : /\.tsx$/.test(p) && !skip.test(p) && files.push(p); } })(root);
const changes = [];
for (const file of files) {
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  let changed = false;
  lines.forEach((line, i) => {
    const m = /className="([^"]*)"/.exec(line);
    if (!m) return;
    const cls = m[1].split(/\s+/).filter(Boolean);
    if (!cls.includes('bg-primary') || !cls.includes('text-on-primary')) return;
    if (cls.some((c) => /^(fixed|absolute|w-\d|h-\d|size-)/.test(c)) || cls.includes('rounded-full') || cls.includes('rounded-xl') && cls.some((c) => /^p-\d/.test(c))) return;
    if (!cls.some((c) => /^px-/.test(c))) return; // só botões com texto
    // tag mais próxima
    let tag = null;
    for (let j = i; j >= Math.max(0, i - 10) && !tag; j--) { const t = [...lines[j].matchAll(/<([A-Za-z][\w.]*)/g)].pop(); if (t) tag = t[1]; }
    if (tag !== 'button') return;
    const small = cls.some((c) => /^py-(?:0\.5|1|1\.5)$/.test(c) || /^text-\[(?:9|10|11)px\]$/.test(c) || c === 'text-xs') && !cls.some((c) => /^py-2\.5$|^py-3$/.test(c));
    const keep = cls.filter((c) => KEEP.test(c));
    const next = ['btn', small ? 'btn-sm' : 'btn-md', 'btn-primary', ...keep].join(' ');
    lines[i] = line.replace(m[0], `className="${next}"`);
    changed = true;
    changes.push(`${path.relative(root, file)}:${i + 1}  ${m[1].slice(0, 90)}…  =>  ${next}`);
  });
  if (changed) fs.writeFileSync(file, lines.join('\n'));
}
console.log(changes.join('\n')); console.log(`\n${changes.length} botões migrados`);
