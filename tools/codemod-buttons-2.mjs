#!/usr/bin/env node
// Fase 3: secundários, ghost, danger e btn-shine -> classes `btn` do DS. Só <button> com className em string simples e com texto (px-*).
import fs from 'node:fs';
import path from 'node:path';
const root = process.argv[2];
const skip = /LandingView|TermsOfService|PrivacyPolicy|notes\//;
const KEEP = /^(?:(?:sm|md|lg|xl):)*(?:w-full|w-auto|self-(?:start|end|center|stretch)|shrink-0|flex-shrink-0|flex-1|grow|order-\S+|-?m[trblxy]?-\S+|col-span-\S+|whitespace-\S+|hidden|sm:\S+|md:\S+|lg:\S+)$/;
const files = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); fs.statSync(p).isDirectory() ? walk(p) : /\.tsx$/.test(p) && !skip.test(p) && files.push(p); } })(root);
const out = []; const stats = { shine: 0, danger: 0, secondary: 0, ghost: 0 };
for (const file of files) {
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  let changed = false;
  lines.forEach((line, i) => {
    const m = /className="([^"]*)"/.exec(line);
    if (!m) return;
    const cls = m[1].split(/\s+/).filter(Boolean);
    if (cls.includes('btn')) return;
    let tag = null;
    for (let j = i; j >= Math.max(0, i - 10) && !tag; j--) { const t = [...lines[j].matchAll(/<([A-Za-z][\w.]*)/g)].pop(); if (t) tag = t[1]; }
    if (tag !== 'button') return;
    const has = (re) => cls.some((c) => re.test(c));
    if (has(/^(fixed|absolute|size-)$|^w-\d|^h-\d/) || has(/^rounded-full$/) || has(/^flex-col$/) || has(/^text-left$/)) return;
    const shine = has(/^btn-(primary-)?shine$/);
    if (!shine && !has(/^px-/)) return;
    const small = (has(/^py-(?:0\.5|1|1\.5)$/) || has(/^text-\[(?:9|10|11)px\]$/) || cls.includes('text-xs')) && !has(/^py-(2\.5|3)$/);
    let variant = null;
    if (shine) variant = 'primary';
    else if (has(/^bg-error$/)) variant = 'danger';
    else if (has(/^bg-(success|warning|info|primary)(-soft|-softer)?$/) || has(/\[var\(--color-(success|warning|info|primary|error)/)) return; // chips semânticos: ficam
    else if (has(/^border$/) && has(/^border-(default|strong|input|soft)$/) && has(/^text-ink/)) variant = 'secondary';
    else if (!has(/^border/) && !has(/^bg-/) && has(/^text-ink(-muted|-soft)?$/) && has(/^hover-(bg|text)-/)) variant = 'ghost';
    else if (!has(/^border/) && has(/^bg-surface-sunken$/) && has(/^text-ink/)) variant = 'secondary';
    if (!variant) return;
    const keep = cls.filter((c) => KEEP.test(c));
    const next = ['btn', small ? 'btn-sm' : 'btn-md', `btn-${variant}`, ...keep].join(' ');
    lines[i] = line.replace(m[0], `className="${next}"`);
    stats[shine ? 'shine' : variant]++;
    changed = true;
    out.push(`${path.relative(root, file)}:${i + 1}  ${m[1].slice(0, 80)}…  =>  ${next}`);
  });
  if (changed) fs.writeFileSync(file, lines.join('\n'));
}
console.log(out.join('\n')); console.log(JSON.stringify(stats), out.length, 'botões migrados');
