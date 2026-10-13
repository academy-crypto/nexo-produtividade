#!/usr/bin/env node
// Fase 4: <input>/<select>/<textarea> com className em string simples -> .input/.select/.textarea/.checkbox/.radio do DS.
import fs from 'node:fs';
import path from 'node:path';
const root = process.argv[2];
const skip = /LandingView|TermsOfService|PrivacyPolicy|notes\//;
const KEEP = /^(?:(?:sm|md|lg|xl):)*(?:w-full|w-auto|w-\d\S*|w-\[\S+\]|max-w-\S+|min-w-\S+|flex-1|grow|shrink-0|self-\S+|order-\S+|-?m[trblxy]?-\S+|col-span-\S+|font-mono|font-code|hidden|block|resize-\S+|text-center|text-right|h-\d\S*|min-h-\S+|uppercase|tabular-nums|cursor-\S+)$/;
const files = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); fs.statSync(p).isDirectory() ? walk(p) : /\.tsx$/.test(p) && !skip.test(p) && files.push(p); } })(root);
const stats = {}; const noLabel = [];
for (const file of files) {
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  let changed = false;
  lines.forEach((line, i) => {
    const m = /className="([^"]*)"/.exec(line);
    if (!m) return;
    let tag = null, tagLine = i;
    for (let j = i; j >= Math.max(0, i - 12) && !tag; j--) { const t = [...lines[j].matchAll(/<([A-Za-z][\w.]*)/g)].pop(); if (t) { tag = t[1]; tagLine = j; } }
    if (!['input', 'select', 'textarea'].includes(tag)) return;
    let type = 'text';
    for (let j = tagLine; j <= Math.min(lines.length - 1, i + 6); j++) { const t = /\btype="(\w+)"/.exec(lines[j]); if (t) { type = t[1]; break; } if (j > i && /\/>\s*$|^\s*>/.test(lines[j])) break; }
    const cls = m[1].split(/\s+/).filter(Boolean);
    if (cls.some((c) => /^(sr-only|peer|hidden|absolute|opacity-0)$/.test(c))) return;
    if (['hidden', 'file', 'range', 'color', 'submit', 'button'].includes(type)) return;
    let base;
    if (tag === 'select') base = 'select';
    else if (tag === 'textarea') base = 'textarea';
    else if (type === 'checkbox') base = 'checkbox';
    else if (type === 'radio') base = 'radio';
    else base = 'input';
    const keep = cls.filter((c) => KEEP.test(c) && !(base === 'checkbox' || base === 'radio') ).map((c) => (c === 'font-mono' ? 'font-code' : c));
    if (/(^| )input( |$)/.test(m[1]) || /(^| )(select|textarea|checkbox|radio)( |$)/.test(m[1])) return;
    const next = [base, ...keep.filter((c) => c !== 'w-full' || base === 'input' ? true : true)].join(' ').replace(/\b(w-full)\b(?=.*\b\1\b)/, '');
    lines[i] = line.replace(m[0], `className="${next}"`);
    stats[base] = (stats[base] || 0) + 1;
    changed = true;
    // sem rótulo acessível?
    const ctxText = lines.slice(tagLine, Math.min(lines.length, i + 8)).join(' ');
    if (!/aria-label|aria-labelledby|\bid=/.test(ctxText)) noLabel.push(`${path.relative(root, file)}:${tagLine + 1}`);
  });
  if (changed) fs.writeFileSync(file, lines.join('\n'));
}
console.log(JSON.stringify(stats), 'campos migrados');
fs.writeFileSync(process.argv[3] ?? '/dev/null', JSON.stringify({ stats, semRotuloNemId: noLabel }, null, 1));
console.log('sem aria-label nem id:', noLabel.length);
