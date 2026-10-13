import fs from 'node:fs';
import path from 'node:path';

const files = [];
(function walk(d) {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (/\.(tsx?|jsx?)$/.test(p)) files.push(p);
  }
})('src');

const missing = [];
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  const re = /import\s+(?:[\s\S]*?\s+from\s+)?['"](\.[^'"]+)['"]/g;
  let m;
  while ((m = re.exec(src))) {
    const base = path.resolve(path.dirname(f), m[1]);
    const cands = [base, base + '.tsx', base + '.ts', base + '.jsx', base + '.js', path.join(base, 'index.tsx'), path.join(base, 'index.ts')];
    if (!cands.some((c) => fs.existsSync(c))) missing.push(f.replace(/\\/g, '/') + ' -> ' + m[1]);
  }
}

if (missing.length) {
  console.log('MISSING (' + missing.length + '):');
  missing.forEach((x) => console.log('  ' + x));
  process.exit(1);
} else {
  console.log('OK: todos os ' + files.length + ' ficheiros resolvem imports locais.');
}
