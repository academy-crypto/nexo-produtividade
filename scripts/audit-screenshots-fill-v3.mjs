// Captura direcionada v3: addInitScript semeia a sessão; cada captura em page fresca.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const BASE = 'http://localhost:8080';
const PROJECT_REF = 'fqzfizavmrduzsmhyjsj';
const STORAGE_KEY = `sb-${PROJECT_REF}-auth-token`;
const OUT_BASE = 'anti-slop-audit/screenshots';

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

async function newPage(browser, vp, theme) {
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    colorScheme: theme === 'dark' ? 'dark' : 'light',
  });
  await context.addInitScript(([key, session]) => {
    localStorage.setItem(key, JSON.stringify(session));
  }, [STORAGE_KEY, mockSession]);
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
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

const VIEWPORTS = [
  { name: '375', width: 375, height: 812 },
  { name: '768', width: 768, height: 1024 },
];
const THEMES = ['light', 'dark'];

const browser = await chromium.launch({ channel: 'chromium' });

for (const vp of VIEWPORTS) {
  const isMobile = vp.width < 1024;
  for (const theme of THEMES) {
    const dir = path.join(theme, vp.name);

    // 1) Search aberto (desktop: input global; mobile: botão de busca no header)
    {
      const { context, page } = await newPage(browser, vp, theme);
      try {
        const si = page.locator('#global-search-input');
        if (await si.count() && await si.isVisible()) {
          await si.click();
          await page.fill('#global-search-input', 'revisar');
          await page.waitForTimeout(600);
          await capture(page, `${dir}/search-open.png`, `${theme}/${vp.name}/search-open`);
        } else {
          // Mobile: botão de busca no header abre um overlay com o input
          const searchBtn = page.locator('#btn-header-search-mobile, button[aria-label*="Buscar" i], button[aria-label*="search" i]').first();
          if (await searchBtn.count()) {
            await searchBtn.click().catch(() => {});
            await page.waitForTimeout(500);
            const msi = page.locator('#global-search-input').first();
            if (await msi.count() && await msi.isVisible()) {
              await msi.fill('revisar');
              await page.waitForTimeout(600);
              await capture(page, `${dir}/search-open.png`, `${theme}/${vp.name}/search-open`);
            }
          }
        }
      } catch (err) {
        console.error(`[skip] ${theme}/${vp.name}/search-open: ${err.message}`);
      } finally {
        await context.close();
      }
    }

    // 2) Chip IA (busca semântica)
    {
      const { context, page } = await newPage(browser, vp, theme);
      try {
        const iaChip = page.locator('button', { hasText: /^IA$/ });
        if (await iaChip.count()) {
          await iaChip.first().click();
          await page.waitForTimeout(2500);
          await capture(page, `${dir}/search-semantic-ia.png`, `${theme}/${vp.name}/search-semantic-ia`);
        }
      } catch (err) {
        console.error(`[skip] ${theme}/${vp.name}/search-semantic-ia: ${err.message}`);
      } finally {
        await context.close();
      }
    }

    // 3) Assistente NEXO flutuante
    {
      const { context, page } = await newPage(browser, vp, theme);
      try {
        const abrirBtn = page.getByRole('button', { name: /Abrir assistente NEXO AI/i });
        if (await abrirBtn.count()) {
          await abrirBtn.click();
          await page.waitForTimeout(800);
          await capture(page, `${dir}/assistant.png`, `${theme}/${vp.name}/assistant`);
        }
      } catch (err) {
        console.error(`[skip] ${theme}/${vp.name}/assistant: ${err.message}`);
      } finally {
        await context.close();
      }
    }
  }
}

await browser.close();
console.log('DONE');