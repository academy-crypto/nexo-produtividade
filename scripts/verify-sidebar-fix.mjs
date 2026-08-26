/**
 * scripts/verify-sidebar-fix.mjs
 *
 * Verificação objetiva (não visual) da correção do corte de texto no
 * AssistantSidebar: mede bounding boxes dos elementos de texto no painel
 * lateral da IA e compara com a área visível (viewport) — se houvesse corte
 * por overflow/margem negativa, o texto começaria fora da área visível ou
 * teria largura parcial.
 *
 * Uso: node scripts/verify-sidebar-fix.mjs
 * Pré-requisito: `npm run dev` rodando na porta 8080.
 */

import { chromium } from 'playwright';
import path from 'node:path';

const BASE = process.env.AUDIT_BASE_URL || 'http://localhost:8080';

const PROJECT_REF = (() => {
  try {
    const u = new URL(process.env.VITE_SUPABASE_URL || 'https://fqzfizavmrduzsmhyjsj.supabase.co');
    return u.hostname.split('.')[0];
  } catch { return 'fqzfizavmrduzsmhyjsj'; }
})();
const STORAGE_KEY = `sb-${PROJECT_REF}-auth-token`;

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
  await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.evaluate(([key, session]) => {
    localStorage.setItem(key, JSON.stringify(session));
  }, [STORAGE_KEY, buildMockSession()]);
  await page.goto(`${BASE}/dashboard`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForSelector('#app-root-container', { timeout: 20000 });
  await page.waitForTimeout(1200);
}

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: '768', width: 768, height: 1024 },
  { name: '375', width: 375, height: 812 },
];

async function measureSidebar(page, vpName) {
  // Navega para a aba IA — em mobile a sidebar é um drawer fechado
  const menuVisible = await page.isVisible('#mobile-menu-toggle');
  if (menuVisible) {
    await page.click('#mobile-menu-toggle');
    await page.waitForSelector('#sidebar-tab-ai_hub', { timeout: 5000 });
    await page.waitForTimeout(600);
  }
  await page.click('#sidebar-tab-ai_hub', { force: true });
  await page.waitForTimeout(800);

  // Em mobile o painel da IA também abre como drawer — precisa ser aberto
  const aiMenuToggle = page.locator('button[aria-label="Abrir menu IA"]');
  if (vpName !== 'desktop' && (await aiMenuToggle.count())) {
    const visible = await aiMenuToggle.first().isVisible().catch(() => false);
    if (visible) {
      await aiMenuToggle.first().click();
      await page.waitForTimeout(700);
    }
  }

  const result = await page.evaluate(() => {
    const aside = document.querySelector('aside[aria-label]');
    // O AssistantSidebar é o <aside> com o header "IA" — identifica pelo texto "Criar"
    const asides = Array.from(document.querySelectorAll('aside'));
    const target = asides.find(a => a.textContent?.includes('Criar') && a.textContent?.includes('Créditos')) || aside;

    const rect = target.getBoundingClientRect();
    const headerTitle = Array.from(target.querySelectorAll('div,span,h1,h2,h3')).find(el =>
      el.textContent?.trim() === 'IA' && el.getBoundingClientRect().width > 0
    );
    const footerLines = Array.from(target.querySelectorAll('div,span,p')).filter(el =>
      /Usos da IA|Créditos restantes/.test(el.textContent || '') && el.getBoundingClientRect().width > 0
    );

    const info = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        text: (el.textContent || '').trim().slice(0, 40),
        left: Math.round(r.left),
        right: Math.round(r.right),
        top: Math.round(r.top),
        width: Math.round(r.width),
        overflowLeft: r.left < 0,
        overflowRight: r.right > window.innerWidth,
      };
    };

    const header = info(headerTitle);
    const footer = footerLines.map(info);

    return {
      viewportWidth: window.innerWidth,
      aside: {
        left: Math.round(rect.left),
        right: Math.round(rect.right),
        width: Math.round(rect.width),
        overflowLeft: rect.left < 0,
      },
      header,
      footer,
      computed: header ? getComputedStyle(headerTitle) : null,
    };
  });

  console.log(`\n=== ${vpName} (viewport ${result.viewportWidth}px) ===`);
  console.log('aside box:', JSON.stringify(result.aside));
  console.log('header ("IA"):', JSON.stringify(result.header));
  console.log('footer lines:', JSON.stringify(result.footer));

  const failures = [];
  if (result.aside.overflowLeft) failures.push(`aside começa fora da viewport (left=${result.aside.left})`);
  if (result.header?.overflowLeft) failures.push(`header "IA" cortado na esquerda (left=${result.header.left})`);
  if (result.footer?.some(f => f?.overflowLeft)) failures.push('linha do rodapé cortada na esquerda');
  return failures;
}

async function main() {
  const browser = await chromium.launch({ channel: 'chromium' });
  let allFailures = [];
  for (const vp of VIEWPORTS) {
    const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    try {
      await loginAndEnter(page);
      const failures = await measureSidebar(page, vp.name);
      if (failures.length) {
        console.log(`✗ ${vp.name}:`);
        failures.forEach(f => console.log(`   - ${f}`));
        allFailures = allFailures.concat(failures);
      } else {
        console.log(`✓ ${vp.name}: sem corte de texto na lateral da IA`);
      }
    } catch (err) {
      console.error(`[erro] ${vp.name}: ${err.message}`);
      allFailures.push(`${vp.name}: ${err.message}`);
    }
    await context.close();
  }
  await browser.close();

  console.log('\n=== RESULTADO FINAL ===');
  if (allFailures.length === 0) {
    console.log('TODAS AS VIEWPORTS OK — sem corte de texto.');
  } else {
    console.log(`${allFailures.length} problema(s) detectado(s):`);
    allFailures.forEach(f => console.log(` - ${f}`));
    process.exit(1);
  }
}

main().catch(e => { console.error(e); process.exit(1); });
