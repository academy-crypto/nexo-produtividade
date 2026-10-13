#!/usr/bin/env node
// Codemod de cores: classes de cor do Tailwind/hex arbitrário -> tokens do design system v2.
// Uso: node codemod-colors.mjs <dir> <report.json> [--skip=a,b]
import fs from 'node:fs';
import path from 'node:path';

const [root, reportPath, ...rest] = process.argv.slice(2);
const skip = (rest.find((a) => a.startsWith('--skip=')) ?? '').slice(7).split(',').filter(Boolean);

const NEUTRAL = new Set(['zinc', 'gray', 'slate', 'neutral', 'stone']);
const FAM = {
  indigo: 'primary', violet: 'primary', purple: 'primary', fuchsia: 'primary',
  emerald: 'success', green: 'success', lime: 'success',
  amber: 'warning', yellow: 'warning', orange: 'warning',
  red: 'error', rose: 'error', pink: 'error',
  blue: 'info', sky: 'info', cyan: 'info', teal: 'info',
};
const COLOR_NAMES = [...NEUTRAL, ...Object.keys(FAM), 'white', 'black'].join('|');
const UTILS = 'bg|text|border|ring|from|to|via|divide|outline|fill|stroke|shadow|placeholder|accent|caret|decoration';
const TOKEN_RE = new RegExp(
  `(?<=^|[\\s"'\`{(])((?:[a-z][a-z0-9-]*:)*)(${UTILS})-(\\[#[0-9a-fA-F]{3,8}\\]|(?:${COLOR_NAMES})(?:-\\d{2,3})?)(\\/\\d{1,3})?(?![\\w\\[\\]#-])`,
  'g',
);
const COLOR_HINT = new Set(['text', 'border', 'ring', 'divide', 'outline', 'shadow', 'decoration', 'accent', 'caret']);

const HEX = {
  text: { '#e2e2e8': 'ink', '#8c90a0': 'ink-soft', '#afc6ff': 'primary-ink', '#c2c6d7': 'ink-muted', '#d0bcff': 'primary-ink', '#c0a7ff': 'primary-ink', '#424754': 'ink-faint' },
  bg: {
    '#f8f9fa': 'surface-sunken', '#282a2e': 'surface-elevated', '#111317': 'canvas', '#1e2024': 'surface', '#2a2a35': 'surface-sunken',
    '#528dff': 'primary', '#5417be': 'primary', '#6ba3ff': 'primary', '#11111a': 'surface', '#07070d': 'canvas', '#333539': 'surface-elevated',
    '#1a1c20': 'surface', '#16161a': 'surface', '#1a1d23': 'surface', '#13141a': 'surface', '#090910': 'canvas', '#1c1c2b': 'surface',
    '#161622': 'surface', '#0d0d15': 'canvas',
  },
  border: { '#282a2e': 'border', '#424754': 'border-strong', '#528dff': 'primary', '#5417be': 'primary', '#2a2a2a': 'border', '#afc6ff': 'primary' },
  other: { '#111317': 'canvas', '#0e1014': 'surface-sunken', '#424754': 'border-strong' },
};
const SOLID_HEX = new Set(['#528dff', '#5417be', '#6ba3ff']);

const BG_SEM = new Set(['canvas', 'surface', 'surface-elevated', 'surface-sunken', 'primary', 'primary-soft', 'primary-softer', 'success', 'warning', 'error', 'info', 'success-soft', 'warning-soft', 'error-soft', 'info-soft', 'border', 'border-strong']);
const TEXT_SEM = new Set(['ink-strong', 'ink', 'ink-muted', 'ink-soft', 'ink-faint', 'on-primary', 'on-error']);
const BORDER_SEM = { border: 'border-default', 'border-soft': 'border-soft', 'border-strong': 'border-strong', 'border-input': 'border-input', primary: 'border-primary', success: 'border-success', warning: 'border-warning', error: 'border-error', info: 'border-info' };
const HOVER = {
  bg: { 'surface-sunken': 'hover-bg-sunken', surface: 'hover-bg-surface', primary: 'hover-bg-primary', 'primary-soft': 'hover-bg-primary-soft', border: 'hover-bg-border', 'error-soft': 'hover-bg-error-soft', 'success-soft': 'hover-bg-success-soft', error: 'hover-bg-error' },
  text: { ink: 'hover-text-ink', 'ink-strong': 'hover-text-ink-strong', 'ink-muted': 'hover-text-ink-muted', 'primary-ink': 'hover-text-primary', 'error-ink': 'hover-text-error', 'success-ink': 'hover-text-success' },
  border: { border: 'hover-border-default', 'border-strong': 'hover-border-strong', primary: 'hover-border-primary', error: 'hover-border-error' },
};
const GHOVER = {
  text: { ink: 'group-hover-text-ink', 'primary-ink': 'group-hover-text-primary', 'error-ink': 'group-hover-text-error' },
  bg: { 'surface-sunken': 'group-hover-bg-sunken' },
  border: { 'border-strong': 'group-hover-border-strong' },
};

function parse(m) {
  const [text, variants, util, raw, alphaRaw] = m;
  const vlist = variants.split(':').filter(Boolean);
  const isDark = vlist.includes('dark');
  const state = vlist.filter((v) => v !== 'dark').join(':');
  let color, shade, hex = null;
  if (raw.startsWith('[#')) { hex = raw.slice(1, -1).toLowerCase(); color = 'hex'; }
  else { const mm = /^([a-z]+)(?:-(\d+))?$/.exec(raw); color = mm[1]; shade = mm[2] ? Number(mm[2]) : null; }
  return { start: m.index, end: m.index + text.length, text, variants, util, color, shade, hex, alpha: alphaRaw ? Number(alphaRaw.slice(1)) : null, isDark, state, vlist };
}

function solidRoleOf(t) {
  if (t.isDark || t.util !== 'bg' || t.state !== '' || t.alpha) return null;
  if (t.hex) return SOLID_HEX.has(t.hex) ? 'primary' : null;
  if (FAM[t.color] && t.shade >= 500 && t.shade <= 700) return FAM[t.color];
  return null;
}

const DARK_HEX_BG = new Set(['#282a2e','#111317','#1e2024','#2a2a35','#11111a','#07070d','#333539','#1a1c20','#16161a','#1a1d23','#13141a','#090910','#1c1c2b','#161622','#0d0d15']);
function isDarkBg(t) {
  if (t.isDark || t.util !== 'bg' || t.state !== '' || t.alpha) return false;
  if (t.hex) return DARK_HEX_BG.has(t.hex);
  return NEUTRAL.has(t.color) && t.shade >= 700;
}

function resolve(t, ctx) {
  const { util, color, shade, hex, alpha } = t;
  if (t.vlist.some((v) => v.startsWith('prose') || v.startsWith('data-') || v.startsWith('aria-'))) return { keep: true };
  if (util === 'selection') return { remove: true };
  if (t.vlist[0] === 'selection') return { remove: true };
  if (t.state === 'focus' && (util === 'ring' || util === 'border')) return { remove: true };
  // brancos/pretos
  if (color === 'white' || color === 'black') {
    if (color === 'white' && util === 'bg' && alpha !== null && alpha <= 30) return { keep: true };
    if (color === 'white' && util === 'bg' && t.state === '') return { token: 'surface', keepAlpha: true };
    if (color === 'white' && util === 'bg' && t.state === 'hover') return { token: 'surface', keepAlpha: true };
    if (color === 'black' && util === 'bg' && alpha >= 40 && alpha <= 80 && t.state === '' && ctx.fixedLine) return { cls: 'bg-overlay' };
    if (color === 'white' && util === 'text' && t.state === '') return { whiteText: true };
    return { keep: true };
  }
  if (hex) {
    if (util === 'bg' && ctx.invertedText && isDarkBg(t)) return { token: 'ink-strong' };
    const table = HEX[util] ?? HEX.other;
    const token = table[hex];
    if (!token) return { unresolved: true };
    return { token, keepAlpha: true, hexUtil: util };
  }
  if (NEUTRAL.has(color)) {
    if (util === 'bg' && ctx.invertedText && isDarkBg(t)) return { token: 'ink-strong' };
    if (util === 'bg' || util === 'from' || util === 'to' || util === 'via') {
      let token;
      if (shade === 50) token = ctx.darkShade(t.state, util) === 950 ? 'canvas' : 'surface-sunken';
      else if (shade === 100) token = 'surface-sunken';
      else if (shade === 200) token = 'border';
      else if (shade === 300) token = 'border-strong';
      else if (shade === 400) token = 'ink-faint';
      else if (shade === 500 || shade === 600) token = 'ink-soft';
      else if (shade === 700) token = 'border-strong';
      else if (shade === 800) token = 'surface-elevated';
      else if (shade === 900) token = 'surface';
      else if (shade === 950) token = 'canvas';
      else return { unresolved: true };
      return { token, keepAlpha: true };
    }
    if (util === 'text') {
      const map = { 950: 'ink-strong', 900: 'ink-strong', 800: 'ink', 700: 'ink', 600: 'ink-muted', 500: 'ink-muted', 400: 'ink-soft', 300: 'ink-soft', 200: 'ink', 100: 'ink', 50: 'ink' };
      return { token: map[shade] ?? 'ink', keepAlpha: true };
    }
    if (util === 'border' || util === 'divide') {
      let token;
      if (shade <= 100) token = 'border-soft';
      else if (shade === 200) token = 'border';
      else if (shade === 300) token = ctx.formLine ? 'border-input' : 'border-strong';
      else if (shade >= 400 && shade <= 700) token = 'border-strong';
      else if (shade === 800) token = 'border';
      else token = 'border-soft';
      return { token, keepAlpha: true };
    }
    if (util === 'placeholder') return { cls: 'placeholder-soft' };
    const map = { ring: 'border-strong', outline: 'border-strong', fill: 'ink-soft', stroke: 'ink-soft', shadow: 'ink-strong', decoration: 'border-strong', accent: 'primary', caret: 'primary' };
    return { token: map[util] ?? 'border', keepAlpha: true };
  }
  const role = FAM[color];
  if (role) {
    if (util === 'text') return { token: `${role}-ink`, keepAlpha: false };
    if (util === 'bg' || util === 'from' || util === 'to' || util === 'via') {
      const tint = shade <= 200 || shade >= 800 || (alpha !== null && alpha <= 40);
      if (tint && util === 'bg') return { token: shade === 50 && role === 'primary' && !alpha ? 'primary-softer' : `${role}-soft`, keepAlpha: false };
      if (role === 'error' || role === 'primary') return { token: role, keepAlpha: true };
      if (ctx.hasTextWhite && shade >= 500 && shade <= 700 && !alpha && util === 'bg') { ctx.softText = role; return { token: `${role}-soft`, keepAlpha: false }; }
      return { token: role, keepAlpha: true };
    }
    if (util === 'border' || util === 'divide' || util === 'ring' || util === 'outline') {
      const tint = shade <= 300 || shade >= 800 || alpha !== null;
      if (tint) return { token: role, keepAlpha: true, defaultAlpha: 30 };
      return { token: role };
    }
    return { token: role, keepAlpha: true };
  }
  return { unresolved: true };
}

function emit(t, r, extra = {}) {
  const { token } = r;
  const state = t.state;
  const alpha = r.keepAlpha ? (t.alpha ?? r.defaultAlpha ?? null) : null;
  let util = t.util;
  if (r.cls && !state) return r.cls;
  if (!alpha) {
    if (!state) {
      if (util === 'bg' && BG_SEM.has(token)) return `bg-${token}`;
      if (util === 'text') {
        if (TEXT_SEM.has(token)) return `text-${token}`;
        if (token === 'primary-ink') return 'text-primary';
        const m = /^(success|warning|error|info)-ink$/.exec(token);
        if (m) return `text-${m[1]}`;
      }
      if (util === 'border' && BORDER_SEM[token]) return BORDER_SEM[token];
      if (util === 'divide' && (token === 'border' || token === 'border-soft')) return token === 'border' ? 'divide-default' : 'divide-soft';
    } else if (state === 'hover') {
      const tbl = HOVER[util];
      if (tbl && tbl[token]) return tbl[token];
    } else if (state === 'group-hover') {
      const tbl = GHOVER[util];
      if (tbl && tbl[token]) return tbl[token];
    }
  }
  const hint = COLOR_HINT.has(util) ? 'color:' : '';
  const prefix = state ? `${state}:` : '';
  return `${prefix}${util}-[${hint}var(--color-${token})]${alpha ? `/${alpha}` : ''}`;
}

function removeSpan(src, start, end) {
  // come um espaço antes (preferido) ou depois
  let s = start, e = end;
  if (s > 0 && /\s/.test(src[s - 1]) && src[s - 1] !== '\n') s -= 1;
  else if (e < src.length && /[ \t]/.test(src[e])) e += 1;
  return [s, e];
}

const files = [];
(function walk(d) {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (/\.tsx$/.test(p) && !skip.some((s) => p.includes(s))) files.push(p);
  }
})(root);

const report = { files: {}, darkOnlyDropped: [], unresolved: [], whiteTextLeft: [], totals: { replaced: 0, darkRemoved: 0, darkOnly: 0, removed: 0, focusClean: 0 } };

for (const file of files) {
  const src = fs.readFileSync(file, 'utf8');
  const lines = src.split('\n');
  // 1) papel sólido por linha (para text-white em janelas)
  const lineInfo = lines.map((line) => {
    const toks = [...line.matchAll(TOKEN_RE)].map(parse);
    const solids = toks.map(solidRoleOf).filter(Boolean);
    const hasOwnBg = toks.some((t) => t.util === 'bg' && !t.isDark && t.state === '');
    return { toks, solidRole: solids[0] ?? null, hasOwnBg };
  });
  let changed = 0;
  const out = lines.map((line, li) => {
    const info = lineInfo[li];
    if (!info.toks.length && !/focus:outline-none|focus:ring-/.test(line)) return line;
    const toks = info.toks;
    const darkKeys = new Map();
    for (const t of toks) if (t.isDark) { const k = `${t.state}|${t.util}`; darkKeys.set(k, [...(darkKeys.get(k) ?? []), t.shade ?? t.hex]); }
    const lightKeys = new Set(toks.filter((t) => !t.isDark).map((t) => `${t.state}|${t.util}`));
    const ctx = {
      hasTextWhite: toks.some((t) => !t.isDark && t.color === 'white' && t.util === 'text' && t.state === ''),
      formLine: /<(input|select|textarea)\b/.test(line),
      fixedLine: /\bfixed\b/.test(line) && /inset-0/.test(line),
      invertedText: false,
      darkShade: (state, util) => (darkKeys.get(`${state}|${util}`) ?? [])[0] ?? null,
    };
    ctx.invertedText = ctx.hasTextWhite && toks.some(isDarkBg);
    // 2) substituições (de trás para a frente)
    const edits = [];
    for (const t of toks) {
      if (t.vlist.some((v) => v.startsWith('prose'))) continue;
      if (t.isDark) {
        const hasLight = lightKeys.has(`${t.state}|${t.util}`);
        if (hasLight) { edits.push({ ...t, remove: true, why: 'dark-twin' }); report.totals.darkRemoved++; }
        else { edits.push({ ...t, remove: true, why: 'dark-only' }); report.totals.darkOnly++; report.darkOnlyDropped.push(`${path.relative(root, file)}:${li + 1} ${t.text}`); }
        continue;
      }
      const r = resolve(t, ctx);
      if (r.keep) continue;
      if (r.unresolved) { report.unresolved.push(`${path.relative(root, file)}:${li + 1} ${t.text}`); continue; }
      if (r.remove) { edits.push({ ...t, remove: true, why: 'focus/selection' }); report.totals.removed++; continue; }
      if (r.whiteText) {
        let role = info.solidRole;
        let windowed = false;
        if (!role && !info.hasOwnBg) {
          for (let d = 1; d <= 8 && !role; d++) {
            for (const j of [li - d, li + d]) if (!role && lineInfo[j]?.solidRole && ['primary', 'error'].includes(lineInfo[j].solidRole)) { role = lineInfo[j].solidRole; windowed = true; }
          }
        }
        if (role === 'primary') edits.push({ ...t, replace: 'text-on-primary' });
        else if (role === 'error') edits.push({ ...t, replace: 'text-on-error' });
        else if (role && ['success', 'warning', 'info'].includes(role) && !windowed) edits.push({ ...t, replace: `text-${role}` });
        else if (ctx.invertedText) edits.push({ ...t, replace: 'text-[color:var(--color-canvas)]' });
        else report.whiteTextLeft.push(`${path.relative(root, file)}:${li + 1}`);
        continue;
      }
      const cls = emit(t, r);
      edits.push({ ...t, replace: cls });
      report.totals.replaced++;
    }
    // focus:outline-none / focus:ring-N soltos
    for (const m of line.matchAll(/(?<=^|[\s"'`{(])focus:(?:outline-none|ring(?:-\d)?)(?![\w-])/g)) {
      edits.push({ start: m.index, end: m.index + m[0].length, remove: true, why: 'focus-clean', text: m[0] });
      report.totals.focusClean++;
    }
    edits.sort((a, b) => b.start - a.start);
    let res = line;
    for (const e of edits) {
      if (e.remove) { const [s, en] = removeSpan(res, e.start, e.end); res = res.slice(0, s) + res.slice(en); }
      else res = res.slice(0, e.start) + e.replace + res.slice(e.end);
    }
    if (res !== line) changed++;
    return res;
  });
  const result = out.join('\n');
  if (result !== src) { fs.writeFileSync(file, result); report.files[path.relative(root, file)] = changed; }
}
fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ ...report.totals, filesChanged: Object.keys(report.files).length, darkOnlyDropped: report.darkOnlyDropped.length, unresolved: report.unresolved.length, whiteTextLeft: report.whiteTextLeft.length }, null, 2));
