// Captura pós-correção — screenshots de verificação das correções anti-slop.
// Foco: telas que mostram as mudanças (tipografia 11px, anel SVG, busca semântica, dados de exemplo).
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const BASE = 'http://localhost:8080';
const PROJECT_REF = 'fqzfizavmrduzsmhyjsj';
const STORAGE_KEY = `sb-${PROJECT_REF}-auth-token`;
const OUT_BASE = 'anti-slop-audit/screenshots/postfix';

const mockSession = {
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

async function capture(page, relPath, label) {
  const file = path.join(OUT_BASE, relPath);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await page.screenshot({ path: file });
  console.log(`[ok] ${label} -> ${relPath}`);
}

async function newPage(browser, theme) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    colorScheme: theme === 'dark' ? 'dark' : 'light',
  });
  await context.addInitScript(([key, session]) => {
    localStorage.setItem(key, JSON.stringify(session));
  }, [STORAGE_KEY, mockSession]);
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  await page.goto(`${BASE}/dashboard`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForSelector('#app-root-container', { timeout: 20000 });
  await page.waitForTimeout(1500);
  const isDark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
  if (isDark !== (theme === 'dark')) {
    await page.click('#btn-header-theme-toggle');
    await page.waitForTimeout(600);
  }
  return { context, page };
}

const browser = await chromium.launch({ channel: 'chromium' });

for (const theme of ['light', 'dark']) {
  // 1) Dashboard principal (verificar tipografia 11px e anel SVG)
  {
    const { context, page } = await newPage(browser, theme);
    try {
      await capture(page, `${theme}/dashboard.png`, `${theme}/dashboard-pós-fix`);
    } finally { await context.close(); }
  }

  // 2) Settings > DangerZone ("Carregar Dados de Exemplo")
  {
    const { context, page } = await newPage(browser, theme);
    try {
      const settingsBtn = page.locator('#sidebar-tab-settings');
      if (await settingsBtn.count()) {
        await settingsBtn.click({ force: true });
        await page.waitForTimeout(800);
        // Clica no botão de dados de exemplo
        const btn = page.locator('#btn-load-example-data');
        if (await btn.count()) {
          await btn.click();
          await page.waitForTimeout(500);
          const confirmBtn = page.locator('button', { hasText: 'Carregar exemplo' });
          if (await confirmBtn.count()) {
            await confirmBtn.click();
            await page.waitForTimeout(1500);
            await capture(page, `${theme}/dashboard-after-example.png`, `${theme}/dashboard-após-exemplo`);
          }
        }
      }
    } finally { await context.close(); }
  }

  // 3) Busca aberta com chip IA (semântica)
  {
    const { context, page } = await newPage(browser, theme);
    try {
      await page.locator('#global-search-input').click();
      await page.fill('#global-search-input', 'revisar');
      await page.waitForTimeout(600);
      const iaChip = page.locator('button', { hasText: /^IA$/ });
      if (await iaChip.count()) {
        await iaChip.first().click();
        await page.waitForTimeout(2500);
        await capture(page, `${theme}/search-semantic.png`, `${theme}/busca-semântica`);
      }
    } finally { await context.close(); }
  }
}

await browser.close();
console.log('DONE');