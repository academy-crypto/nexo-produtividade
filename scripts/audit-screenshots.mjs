/**
 * scripts/audit-screenshots.mjs
 *
 * Captura screenshots de auditoria do Organiza Hub (tema claro + escuro × 375/768/desktop).
 * Pré-requisitos:
 *   1. `npm run dev` rodando (Express + Vite, porta padrão 8080 conforme .env).
 *   2. `npx playwright install chromium` já executado (uma vez).
 *
 * Uso:
 *   node scripts/audit-screenshots.mjs [--base http://localhost:8080] [--out anti-slop-audit/screenshots]
 *
 * Fluxo: entra em /entrar → clica "Modo Offline (Admin23)" → troca tema → navega pelas abas
 * via #sidebar-tab-* (mobile abre o drawer antes) → tira screenshot de cada tela.
 * Capturas especiais: busca aberta + chip "IA" (estado quebrado), notificações,
 * captura rápida (Ctrl+Shift+K), assistente NEXO (botão flutuante), edição do Dashboard.
 */

import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const argv = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : fallback;
};

const BASE = arg('--base', process.env.AUDIT_BASE_URL || 'http://localhost:8080');
const OUT = path.resolve(arg('--out', process.env.AUDIT_OUT_DIR || 'anti-slop-audit/screenshots'));

const VIEWPORTS = [
  { name: '375', width: 375, height: 812 },
  { name: '768', width: 768, height: 1024 },
  { name: 'desktop', width: 1440, height: 900 },
];

const THEMES = ['light', 'dark'];

// id da aba no Sidebar + id do screenshot
// (attachments NAO tem aba na Sidebar — capturada separadamente via widget do Dashboard)
const SCREENS = [
  ['dashboard', 'dashboard'],
  ['tasks', 'tasks'],
  ['kanban', 'kanban'],
  ['goals', 'goals'],
  ['habits', 'habits'],
  ['planning', 'planning'],
  ['review', 'review'],
  ['notes', 'notes'],
  ['calendar', 'calendar'],
  ['automation', 'automation'],
  ['history', 'history'],
  ['settings', 'settings'],
  ['ai_hub', 'ai-hub'],
];

const PROJECT_REF = (() => {
  try {
    const u = new URL(process.env.VITE_SUPABASE_URL || 'https://fqzfizavmrduzsmhyjsj.supabase.co');
    return u.hostname.split('.')[0];
  } catch { return 'fqzfizavmrduzsmhyjsj'; }
})();
const STORAGE_KEY = `sb-${PROJECT_REF}-auth-token`;

// Sessão mock persistida em localStorage para o login "Modo Offline" sobreviver ao
// reload que o redireciona para /dashboard. (O botão offline só seta estado React;
// o redirect recarrega e o getSession() do Supabase volta null -> volta a /entrar.)
function buildMockSession() {
  return {
    access_token: 'mock-offline-token',
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    refresh_token: 'mock-offline-refresh',
    user: {
      id: 'offline-dev-admin',
      email: 'admin23@local.dev',
      user_metadata: { full_name: 'Admin Dev' },
      app_metadata: { provider: 'email', providers: ['email'] },
      aud: 'authenticated',
      role: 'authenticated',
      created_at: new Date().toISOString(),
    },
  };
}

async function loginAndEnter(page) {
  // Vai à landing (rota pública) apenas para carregar o script do app, semeia a
  // sessão no localStorage e então navega direto para /dashboard.
  await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.evaluate(([key, session]) => {
    localStorage.setItem(key, JSON.stringify(session));
  }, [STORAGE_KEY, buildMockSession()]);
  await page.goto(`${BASE}/dashboard`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForSelector('#app-root-container', { timeout: 20000 });
  await page.waitForTimeout(1200);
}

async function setTheme(page, wantDark) {
  const isDark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
  if (isDark !== wantDark) {
    await page.click('#btn-header-theme-toggle');
    await page.waitForTimeout(500);
  }
}

async function gotoTab(page, tabId, isMobile) {
  if (isMobile) {
    const menuVisible = await page.isVisible('#mobile-menu-toggle');
    if (menuVisible) await page.click('#mobile-menu-toggle');
    await page.waitForSelector(`#sidebar-tab-${tabId}`, { timeout: 5000 });
    // Aguarda animação do drawer (sidebar slide-in)
    await page.waitForTimeout(600);
  }
  // force:true ignora "element is outside of the viewport" em drawers animados
  await page.click(`#sidebar-tab-${tabId}`, { force: true });
  await page.waitForTimeout(700);
}

async function capture(page, relPath, label) {
  const file = path.join(OUT, relPath);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await page.screenshot({ path: file });
  console.log(`[ok] ${label} -> ${relPath}`);
}

async function main() {
  // Usa o Chromium completo (downloadado) em vez do headless shell, que falhou por ECONNRESET.
  const browser = await chromium.launch({ channel: 'chromium' });

  for (const vp of VIEWPORTS) {
    const isMobile = vp.width < 1024;
    for (const theme of THEMES) {
      const dir = path.join(theme, vp.name);
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        colorScheme: theme === 'dark' ? 'dark' : 'light',
      });
      const page = await context.newPage();
      page.setDefaultTimeout(15000);

      try {
        await loginAndEnter(page);
        await setTheme(page, theme === 'dark');

        // Telas principais (cada uma com try/catch para não abortar o bloco inteiro)
        for (const [tabId, shot] of SCREENS) {
          try {
            await gotoTab(page, tabId, isMobile);
            await capture(page, `${dir}/${shot}.png`, `${theme}/${vp.name}/${shot}`);
          } catch (err) {
            console.error(`[skip] ${theme}/${vp.name}/${shot}: ${err.message}`);
          }
        }

        // Attachments: acessível apenas via widget "Ver todas" no Dashboard
        try {
          await gotoTab(page, 'dashboard', isMobile);
          const verTodas = page.locator('button', { hasText: 'Ver todas' });
          if (await verTodas.count()) {
            await verTodas.first().click();
            await page.waitForTimeout(700);
            await capture(page, `${dir}/attachments.png`, `${theme}/${vp.name}/attachments`);
          }
        } catch (err) {
          console.error(`[skip] ${theme}/${vp.name}/attachments: ${err.message}`);
        }

        // Capturas especiais (cada uma com try/catch próprio)
        // Busca aberta com texto
        try {
          await gotoTab(page, 'dashboard', isMobile);
          const searchInput = page.locator('#global-search-input');
          if (await searchInput.count()) {
            await searchInput.click();
            await page.fill('#global-search-input', 'revisar');
            await page.waitForTimeout(600);
            await capture(page, `${dir}/search-open.png`, `${theme}/${vp.name}/search-open`);
          }
        } catch (err) {
          console.error(`[skip] ${theme}/${vp.name}/search-open: ${err.message}`);
        }

        // Chip "IA" (busca semântica — estado quebrado esperado)
        try {
          const iaChip = page.locator('button', { hasText: /^IA$/ });
          if (await iaChip.count()) {
            await iaChip.first().click();
            await page.waitForTimeout(2500); // deixa o spinner "trabalhar"
            await capture(page, `${dir}/search-semantic-ia.png`, `${theme}/${vp.name}/search-semantic-ia`);
          }
        } catch (err) {
          console.error(`[skip] ${theme}/${vp.name}/search-semantic-ia: ${err.message}`);
        }
        await page.keyboard.press('Escape').catch(() => {});
        await page.waitForTimeout(300);

        // Notificações
        try {
          await page.click('#btn-header-notifications');
          await page.waitForTimeout(500);
          await capture(page, `${dir}/notifications.png`, `${theme}/${vp.name}/notifications`);
        } catch (err) {
          console.error(`[skip] ${theme}/${vp.name}/notifications: ${err.message}`);
        }
        await page.keyboard.press('Escape').catch(() => {});
        await page.waitForTimeout(300);

        // Captura rápida
        try {
          await page.keyboard.press('Control+Shift+K');
          await page.waitForTimeout(500);
          await capture(page, `${dir}/quick-capture.png`, `${theme}/${vp.name}/quick-capture`);
        } catch (err) {
          console.error(`[skip] ${theme}/${vp.name}/quick-capture: ${err.message}`);
        }
        await page.keyboard.press('Escape').catch(() => {});
        await page.waitForTimeout(300);

        // Assistente NEXO flutuante
        try {
          const abrirBtn = page.getByRole('button', { name: /Abrir assistente NEXO AI/i });
          if (await abrirBtn.count()) {
            await abrirBtn.click();
            await page.waitForTimeout(800);
            await capture(page, `${dir}/assistant.png`, `${theme}/${vp.name}/assistant`);
          }
        } catch (err) {
          console.error(`[skip] ${theme}/${vp.name}/assistant: ${err.message}`);
        }
        await page.keyboard.press('Escape').catch(() => {});
        await page.waitForTimeout(300);

        // Edição do Dashboard (widgets)
        try {
          await gotoTab(page, 'dashboard', isMobile);
          const editBtn = page.getByRole('button', { name: /Editar Dashboard/i });
          if (await editBtn.count()) {
            await editBtn.first().click();
            await page.waitForTimeout(500);
            await capture(page, `${dir}/dashboard-edit.png`, `${theme}/${vp.name}/dashboard-edit`);
            await editBtn.first().click();
            await page.waitForTimeout(400);
          }
        } catch (err) {
          console.error(`[skip] ${theme}/${vp.name}/dashboard-edit: ${err.message}`);
        }
      } catch (err) {
        console.error(`[fail] ${theme}/${vp.name}:`, err.message);
      } finally {
        await context.close();
      }
    }
  }

  await browser.close();
  console.log('DONE ->', OUT);
}

main().catch((e) => { console.error(e); process.exit(1); });
