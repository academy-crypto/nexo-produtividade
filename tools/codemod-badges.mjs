#!/usr/bin/env node
// Fase 6 (badges): <span> com fundo suave semântico + texto da mesma cor -> `badge badge-<papel>`.
import fs from 'node:fs';
import path from 'node:path';
const root = process.argv[2];
const skip = /LandingView|TermsOfService|PrivacyPolicy|notes\//;
const KEEP = /^(?:(?:sm|md|lg|xl):)*(?:shrink-0|flex-shrink-0|self-\S+|-?m[trblxy]?-\S+|font-code|hidden|inline-flex|flex|truncate|whitespace-\S+|uppercase)$/;
const files = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); fs.statSync(p).isDirectory() ? walk(p) : /\.tsx$/.test(p) && !skip.test(p) && files.push(p); } })(root);
let n = 0; const out = [];
for (const file of files) {
  const lines = fs.readFileSync(file, 'utf8').split('\n'); let ch = false;
  lines.forEach((line, i) => {
    const m = /<span\b[^>]*?className="([^"]*)"/.exec(line);
    if (!m) return;
    const cls = m[1].split(/\s+/).filter(Boolean);
    const bg = cls.find((c) => /^bg-(success|warning|error|info|primary)-soft$/.test(c));
    if (!bg) return;
    const role = bg.slice(3, -5);
    if (!cls.includes(`text-${role}`)) return;
    if (!cls.some((c) => /^px-/.test(c)) || !cls.some((c) => /^rounded/.test(c))) return;
    if (cls.some((c) => /^(w-|h-|absolute|fixed|rounded-full$)/.test(c)) && cls.some((c) => /^(w-|h-)/.test(c))) return;
    const keep = cls.filter((c) => KEEP.test(c));
    const next = ['badge', `badge-${role}`, ...keep].join(' ');
    lines[i] = line.replace(`className="${m[1]}"`, `className="${next}"`);
    n++; ch = true; out.push(`${path.relative(root, file)}:${i + 1} ${m[1].slice(0, 70)} => ${next}`);
  });
  if (ch) fs.writeFileSync(file, lines.join('\n'));
}
console.log(out.slice(0, 12).join('\n')); console.log(n, 'badges migrados');
