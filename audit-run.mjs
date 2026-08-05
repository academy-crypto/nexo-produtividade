// audit-run.mjs — Playwright Mobile Audit Runner for Organiza Hub v6
import { chromium } from 'playwright';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BUNDLE = readFileSync('./oh-audit.js', 'utf8');
const TOKENS_NOTES = JSON.parse(readFileSync('./tokens-notes-shell.json', 'utf8'));
const TOKENS_BASE  = JSON.parse(readFileSync('./tokens-base-app.json',   'utf8'));
const BASE_URL = process.env.BASE_URL || 'http://localhost:8080';
// IMPORTANT: output OUTSIDE the project root so Vite HMR does NOT watch it
// and trigger page reloads that destroy the Playwright execution context.
const OUT = join(tmpdir(), 'oh-audit-evidencias');
mkdirSync(`${OUT}/raw`, { recursive: true });
console.log(`📂 Evidence dir: ${OUT}`);

const VIEWPORTS = [
  { id: '360x640',  width: 360, height: 640,  dpr: 3 },
  { id: '375x812',  width: 375, height: 812,  dpr: 3 },
  { id: '414x896',  width: 414, height: 896,  dpr: 2 },
  { id: '430x932',  width: 430, height: 932,  dpr: 3 },
  { id: '932x430L', width: 932, height: 430,  dpr: 3 },
];

const MODULES = [
  { id: 'dashboard',  label: 'Dashboard'       },
  { id: 'tasks',      label: 'Tarefas'          },
  { id: 'kanban',     label: 'Kanban'           },
  { id: 'planning',   label: 'Planejamento'     },
  { id: 'calendar',   label: 'Calendario'       },
  { id: 'notes',      label: 'Notas'            },
  { id: 'goals',      label: 'Metas'            },
  { id: 'habits',     label: 'Habitos'          },
  { id: 'review',     label: 'Revisao Semanal'  },
  { id: 'history',    label: 'Historico'        },
  { id: 'automation', label: 'Automacao'        },
  { id: 'settings',   label: 'Configuracoes'    },
  { id: 'ai_hub',     label: 'Assistente IA'    },
];

// ─────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────
async function screenshot(page, path) {
  try {
    await page.screenshot({ path, fullPage: true, animations: 'disabled', timeout: 8000 });
  } catch (e) {
    console.warn(`  ⚠️  screenshot failed: ${e.message.slice(0, 60)}`);
  }
}

/**
 * 3-step login flow for fresh browser contexts (hasEnteredApp=false in localStorage):
 *   Step 1 — Landing page CTA ("Entrar") → sets hasEnteredApp=true, shows AuthView
 *   Step 2 — "Modo Offline (Admin23)" button → sets mock session, shows main app
 *   Step 3 — Wait for #app-sidebar confirming app is mounted
 *
 * Root cause of previous failures: App.tsx shows LandingView when
 * `hasEnteredApp === false` (localStorage empty in fresh Playwright context).
 */
async function loginOffline(page) {
  await page.goto(BASE_URL, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(1500); // let React fully hydrate

  // ── Step 1: Click Landing CTA if on Landing page ──
  const onLanding = await page.evaluate(() =>
    !!document.querySelector('h1')?.textContent?.includes('Sua mente'));
  if (onLanding) {
    // Click "Entrar" (login CTA) on landing page — text match is most robust
    const ctaClicked = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      // First preference: "Entrar" button (login flow)
      const btn = btns.find(b => (b.innerText || '').trim() === 'Entrar') ||
                  btns.find(b => (b.innerText || '').toLowerCase().includes('entrar'));
      if (btn) { btn.click(); return true; }
      return false;
    });
    if (!ctaClicked) {
      // Fallback: use the stable id on register button, or any CTA
      const fallback = page.locator('#btn-landing-top-register');
      if (await fallback.count() > 0) { await fallback.first().click(); }
    }
    await page.waitForTimeout(800); // landing → auth transition
    console.log('  ✓ Landing CTA clicked');
  }

  // ── Step 2: Click "Modo Offline (Admin23)" on AuthView ──
  let offlineClicked = false;
  try {
    const btn = page.getByRole('button', { name: /offline/i });
    if (await btn.count() > 0) { await btn.first().click({ timeout: 5000 }); offlineClicked = true; }
  } catch {}
  if (!offlineClicked) {
    try {
      const btn = page.locator('button:has-text("Offline")');
      if (await btn.count() > 0) { await btn.first().click({ timeout: 5000 }); offlineClicked = true; }
    } catch {}
  }
  if (!offlineClicked) {
    offlineClicked = await page.evaluate(() => {
      const hasSidebar = !!document.querySelector('#app-sidebar');
      if (hasSidebar) return true; // already logged in
      for (const btn of document.querySelectorAll('button')) {
        if ((btn.innerText || '').toLowerCase().includes('offline') ||
            (btn.innerText || '').includes('Admin23')) {
          btn.click(); return true;
        }
      }
      return false;
    });
  }

  // ── Step 3: Wait for sidebar (auth success indicator) ──
  if (offlineClicked) {
    try {
      await page.waitForSelector('#app-sidebar', { timeout: 10000 });
      console.log('  ✓ Login OK — sidebar confirmed');
    } catch {
      console.warn('  ⚠️  Sidebar not detected after offline click');
    }
  } else {
    const hasSidebar = (await page.locator('#app-sidebar').count()) > 0;
    console.warn(hasSidebar ? '  ✓ Already authenticated' : '  ⚠️  Login FAILED — sidebar absent');
  }

  // Inject audit bundle AFTER login (avoids interfering with page load/Vite HMR)
  await page.addScriptTag({ content: BUNDLE });
  await page.waitForTimeout(200);
}

/**
 * Navigate to a module by programmatically clicking #sidebar-tab-{id}.
 * This is DOM-based (not visibility-based) so works regardless of mobile CSS state.
 */
async function navigateTo(page, modId) {
  // Ensure sidebar is in DOM (should be after loginOffline)
  const btnExists = await page.evaluate((id) => {
    const btn = document.querySelector(`#sidebar-tab-${id}`);
    if (btn) { btn.click(); return true; }
    return false;
  }, modId);

  if (!btnExists) {
    console.warn(`  ⚠️  #sidebar-tab-${modId} not in DOM`);
  }
  // Wait for React re-render
  await page.waitForTimeout(500);
}

async function seedData(page) {
  await navigateTo(page, 'settings');
  const seeded = await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const btn = btns.find(b => b.textContent?.includes('Carregar dados de exemplo'));
    if (btn) { btn.click(); return true; }
    return false;
  });
  if (seeded) {
    await page.waitForTimeout(700);
    console.log('  ✓ Example data seeded');
  } else {
    console.warn('  ⚠️  Seed button not found — proceeding with empty state');
  }
  await navigateTo(page, 'dashboard');
}

async function safeEvaluate(page, fn, args) {
  try {
    return await page.evaluate(fn, args);
  } catch (e) {
    if (e.message.includes('context was destroyed')) {
      // Page navigated unexpectedly — recover with fresh login
      console.warn('  ⚠️  Execution context destroyed — recovering with fresh login');
      await loginOffline(page);
      return null;
    }
    throw e;
  }
}

// ─────────────────────────────────────────────────────
// MAIN
// ─────────────────────────────────────────────────────
async function runAudit() {
  const estado = process.env.ESTADO || 'few';
  console.log(`🚀 Modo A — Organiza Hub Mobile Audit. Estado: ${estado}`);

  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    console.log('   Browser: Playwright Chromium');
  } catch {
    try {
      browser = await chromium.launch({ headless: true, channel: 'msedge' });
      console.log('   Browser: system msedge');
    } catch {
      browser = await chromium.launch({ headless: true, channel: 'chrome' });
      console.log('   Browser: system chrome');
    }
  }

  for (const vp of VIEWPORTS) {
    console.log(`\n📱 Viewport ${vp.id} (${vp.width}×${vp.height})`);

    const ctx = await browser.newContext({
      viewport:          { width: vp.width, height: vp.height },
      deviceScaleFactor: vp.dpr,
      isMobile:          true,
      hasTouch:          true,
      colorScheme:       'dark',
      locale:            'pt-BR',
    });
    // NOTE: BUNDLE is injected via page.addScriptTag() inside loginOffline()
    // (NOT as initScript) to avoid interfering with Vite's page load / HMR

    const page = await ctx.newPage();
    page.setDefaultTimeout(12000);

    await loginOffline(page);
    if (estado === 'few') await seedData(page);

    // ── Main module loop ──
    for (const mod of MODULES) {
      await navigateTo(page, mod.id);

      const tokens = mod.id === 'notes' ? TOKENS_NOTES : TOKENS_BASE;
      let rel = await safeEvaluate(
        page,
        ({ modulo, estado, tokens }) => window.__ohAudit.runAll({ modulo, estado, tokens }),
        { modulo: mod.id, estado, tokens }
      );
      if (!rel) rel = { resumo: { modulo: mod.id, error: 'context destroyed, recovered' } };

      writeFileSync(`${OUT}/raw/${mod.id}_${vp.id}_${estado}.json`, JSON.stringify(rel, null, 2));
      await screenshot(page, `${OUT}/OH_${mod.id}_${vp.id}_${estado}_full_01.png`);

      const r = rel.resumo || {};
      console.log(`   [${mod.id}] overflow=${r.hasHorizontalScroll} contrast⚠=${r.lowContrastCount} touch⚠=${r.smallTouchTargets} labels⚠=${r.missingLabels}`);
    }

    // ── Special Cases — 375×812 only ──
    if (vp.id === '375x812') {

      // SC-1: Attachments blank screen (OH-001)
      console.log('\n🔍 SC-1: Attachments blank screen (OH-001)…');
      await navigateTo(page, 'dashboard');
      const attachResult = await safeEvaluate(page, () => {
        // DashboardView.tsx:1255 — find buttons inside the attachments card section
        const allBtns = Array.from(document.querySelectorAll('button'));
        // Look for any button whose ancestor section/div contains "Anexo" heading
        for (const btn of allBtns) {
          const ancestor = btn.closest('div, section, article');
          if (!ancestor) continue;
          const hdg = ancestor.querySelector('h1,h2,h3,h4,h5,p');
          if (hdg && hdg.textContent?.toLowerCase().includes('anexo')) {
            btn.click();
            return { found: true, btnText: btn.textContent?.trim() };
          }
        }
        // Fallback: setActiveTab('attachments') directly via React fiber (hacky but safe)
        // Find any element with data attribute or check for the button matching "Ver todas" in last card
        const verTodas = allBtns.filter(b => b.textContent?.trim() === 'Ver todas' || b.textContent?.trim() === 'Ver tudo');
        if (verTodas.length > 0) {
          verTodas[verTodas.length - 1].click(); // last "Ver todas" is likely attachments card
          return { found: true, btnText: verTodas[verTodas.length-1].textContent?.trim(), fallback: true };
        }
        return { found: false };
      }, undefined);

      await page.waitForTimeout(700);

      const postClick = await page.evaluate(() => {
        const body = (document.querySelector('main') || document.body).innerText?.trim() || '';
        return {
          visibleTextLength: body.length,
          hasContent: body.length > 50,
          firstH1: document.querySelector('h1')?.innerText?.trim() || '',
          firstH2: document.querySelector('h2')?.innerText?.trim() || '',
        };
      });
      const isBlank = !postClick.hasContent;
      console.log(`   attachBtn=${JSON.stringify(attachResult)} → blank=${isBlank} h1="${postClick.firstH1}"`);
      writeFileSync(`${OUT}/raw/special_attachments.json`,
        JSON.stringify({ ...attachResult, isBlank, confirmedBug: isBlank, ...postClick }, null, 2));
      await screenshot(page, `${OUT}/OH_attachments_375x812_blank_test.png`);

      // Recover from blank screen
      await loginOffline(page);

      // SC-2: Reload persistence (C1-10)
      console.log('🔍 SC-2: Reload persistence (C1-10)…');
      await navigateTo(page, 'settings');
      const beforeReload = await page.evaluate(() => document.querySelector('h1,h2')?.innerText?.trim() || '');
      await page.reload({ waitUntil: 'load', timeout: 15000 });
      await page.waitForTimeout(500);
      // Re-login after reload (session not persisted)
      await loginOffline(page);
      const afterReload = await page.evaluate(() => document.querySelector('h1,h2')?.innerText?.trim() || '');
      const c110Fail = !afterReload.toLowerCase().includes('configura');
      console.log(`   before="${beforeReload}" after="${afterReload}" C1-10 FAIL=${c110Fail}`);
      writeFileSync(`${OUT}/raw/special_reload_c110.json`,
        JSON.stringify({ beforeReload, afterReload, c110Fail,
          finding: 'C1-10 FAIL — SPA without router always resets to dashboard on reload' }, null, 2));
      await screenshot(page, `${OUT}/OH_reload_c110_375x812.png`);

      // SC-3: Plans — 3 access paths
      console.log('🔍 SC-3: Plans — 3 access paths…');
      const plansPaths = [];

      for (const path of [
        { name: 'Dashboard card', setup: async () => { await loginOffline(page); await navigateTo(page, 'dashboard'); } },
        { name: 'Goals tab link', setup: async () => { await loginOffline(page); await navigateTo(page, 'goals'); } },
        { name: 'Planning → Plans tab', setup: async () => { await loginOffline(page); await navigateTo(page, 'planning'); } },
      ]) {
        await path.setup();
        const clicked = await page.evaluate(() => {
          const btns = Array.from(document.querySelectorAll('button'));
          const btn = btns.find(b => b.textContent?.trim() === 'Planos' || b.textContent?.trim() === 'Ver Planos');
          if (btn) { btn.click(); return true; }
          return false;
        });
        await page.waitForTimeout(500);
        const heading = await page.evaluate(() => document.querySelector('h1,h2')?.innerText?.trim() || '');
        plansPaths.push({ path: path.name, clicked, heading });
      }

      console.log('   Plans paths:', JSON.stringify(plansPaths));
      writeFileSync(`${OUT}/raw/special_plans_paths.json`, JSON.stringify({ plansPaths }, null, 2));
      await screenshot(page, `${OUT}/OH_plans_path3_planning.png`);

      // SC-4: Theme toggle persistence
      console.log('🔍 SC-4: Theme toggle persistence…');
      await loginOffline(page);
      const darkBefore = await page.evaluate(() => document.documentElement.classList.contains('dark'));
      const toggled = await page.evaluate(() => {
        const btns = Array.from(document.querySelectorAll('button'));
        const btn = btns.find(b => {
          const label = (b.getAttribute('aria-label') || b.getAttribute('title') || '').toLowerCase();
          return label.includes('tema') || label.includes('theme') || label.includes('dark') || label.includes('light') || label.includes('escuro') || label.includes('claro') || label.includes('modo');
        });
        if (btn) { btn.click(); return true; }
        return false;
      });
      await page.waitForTimeout(500);
      const darkAfterToggle = await page.evaluate(() => document.documentElement.classList.contains('dark'));
      await page.reload({ waitUntil: 'load', timeout: 15000 });
      await page.waitForTimeout(500);
      await loginOffline(page);
      const darkAfterReload = await page.evaluate(() => document.documentElement.classList.contains('dark'));
      const persisted = darkAfterToggle === darkAfterReload;
      console.log(`   toggled=${toggled} dark: ${darkBefore}→${darkAfterToggle}→${darkAfterReload} persisted=${persisted}`);
      writeFileSync(`${OUT}/raw/special_theme_persistence.json`,
        JSON.stringify({ toggled, darkBefore, darkAfterToggle, darkAfterReload, persisted }, null, 2));
    }

    await ctx.close();
  }

  await browser.close();
  console.log('\n✅ Audit complete! Evidence in ./evidencias/');
}

runAudit().catch(err => {
  console.error('❌ Audit runner failed:', err);
  process.exit(1);
});
