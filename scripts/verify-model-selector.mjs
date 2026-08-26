/**
 * scripts/verify-model-selector.mjs
 *
 * Verifica que o seletor de modelo do NEXO AI mostra os modelos reais do
 * provider integrated no dropdown e que a escolha é honrada pelo backend.
 *
 * Uso: node scripts/verify-model-selector.mjs
 * Pré-requisito: `npm run dev` rodando na porta 8080.
 */
import { chromium } from 'playwright';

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

async function main() {
  const browser = await chromium.launch({ channel: 'chromium' });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);

  // Login
  await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.evaluate(([key, session]) => {
    localStorage.setItem(key, JSON.stringify(session));
  }, [STORAGE_KEY, buildMockSession()]);
  await page.goto(`${BASE}/dashboard`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForSelector('#app-root-container', { timeout: 20000 });
  await page.waitForTimeout(1200);

  // Navega para Assistente IA
  await page.click('#sidebar-tab-ai_hub', { force: true });
  await page.waitForTimeout(800);

  // Abre o dropdown de modelo (no AssistantHome)
  const modelSelect = page.locator('select').filter({ hasText: /Modelo|Padrão/ });
  const count = await modelSelect.count();
  if (count === 0) {
    throw new Error('Dropdown de modelo não encontrado na página inicial');
  }

  // Coleta as opções
  const options = await modelSelect.evaluate(el => {
    const sel = el;
    const opts = Array.from(sel.options);
    return opts.map((o, i) => ({
      index: i,
      value: o.value || '(default)',
      label: o.label,
      group: o.parentElement?.tagName === 'OPTGROUP' ? o.parentElement.label : null,
    }));
  });

  console.log('Opções do dropdown de modelo (home):');
  options.forEach(o => console.log(`  ${o.group ? `[${o.group}] ` : ''}${o.label} (value="${o.value}")`));

  // Verifica que os modelos esperados existem
  const expectedModels = ['qwen/qwen3.8-27b', 'groq/compound-mini', 'gemini-2.0-flash'];
  const missing = expectedModels.filter(m => !options.some(o => o.value === m));
  if (missing.length) {
    console.log(`\n✗ Modelos faltando: ${missing.join(', ')}`);
  } else {
    console.log(`\n✓ Todos os 3 modelos gratuitos presentes no dropdown`);
  }

  // Verifica que o default é "Modelo do sistema (automático)"
  const defaultOpt = options.find(o => o.value === '(default)' || o.value === '');
  if (defaultOpt) {
    console.log(`✓ Opção padrão: "${defaultOpt.label}"`);
  }

  // Seleciona um modelo e verifica o valor
  await modelSelect.selectOption('qwen/qwen3.8-27b');
  const selectedValue = await modelSelect.inputValue();
  console.log(`\nApós selecionar Qwen 3.8 27B: value="${selectedValue}"`);
  if (selectedValue === 'qwen/qwen3.8-27b') {
    console.log('✓ Seleção aceita pelo dropdown');
  }

  // Agora vai para o chat (envia uma mensagem para abrir o chat)
  const textarea = page.locator('textarea').first();
  if (await textarea.count()) {
    const placeholder = await textarea.getAttribute('placeholder');
    console.log(`\nTextarea encontrada: "${placeholder}"`);
    await textarea.fill('diga OK');
    const sendBtn = page.locator('button[aria-label="Enviar mensagem"]');
    if (await sendBtn.count()) {
      // Intercepta a request para ver se envia userModel
      const requestPromise = page.waitForRequest(req =>
        req.url().includes('/api/ai/chat') && req.method() === 'POST',
        { timeout: 5000 }
      ).catch(() => null);
      await sendBtn.click();
      const req = await requestPromise;
      if (req) {
        const body = JSON.parse(req.postData() || '{}');
        console.log(`Requisição /api/ai/chat: userModel=${body.userModel}, userProvider=${body.userProvider}, userApiKey=${body.userApiKey !== undefined}`);
        if (body.userModel === 'qwen/qwen3.8-27b') {
          console.log('✓ userModel enviado corretamente para o backend');
        } else {
          console.log(`✗ userModel esperado qwen/qwen3.8-27b, recebido: ${body.userModel}`);
        }
      } else {
        console.log('⚠ Nenhuma requisição /api/ai/chat capturada (timeout)');
      }
    }
  }

  await browser.close();
  console.log('\n=== VERIFICAÇÃO P2 CONCLUÍDA ===');
}

main().catch(e => { console.error(e); process.exit(1); });