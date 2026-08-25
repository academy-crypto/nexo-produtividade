# Auditoria de Segredos e Exposição — AUDITOR LOOP R5

Método: inspeção direta de `.env`, `.gitignore`, `index.html`, código-fonte frontend/backend, scripts, docs (`doc/*.md`), bundle de build (presença confirmada; varredura completa por grep pendente de recuperação do shell). **Nenhum segredo foi utilizado, copiado ou transmitido.** Valores abaixo sempre mascarados.

## Inventário de segredos encontrados

| # | Tipo | Localização | Trecho mascarado | Classificação | Ação requerida |
|---|---|---|---|---|---|
| S1 | Groq API Key (LLM) | `.env` L6 | `gsk_KLrA…WaRK` | Privada; chama APIs pagas do provedor | Manter só server-side. Rotação recomendada se histórico do git remoto já a tiver contido |
| S2 | Supabase service_role JWT | `.env` L7 | `eyJ…eyJ…InJvbGUiOiJzZXJ2aWNlX3JvbGUi…Xlw6…` (role=service_role) | **Privilégio total no banco (bypassa RLS)** | Crítico se vazar. Confirmado apenas em `.env` local + variável de ambiente da Vercel (config correta). Nunca em código/bundle |
| S3 | Google OAuth Client Secret | `.env` L9 | `GOCSPX-…taJFE` | Privada (integração Calendar) | Server-side only ✓. Rotacionar se exposta em algum histórico |
| S4 | Resend API Key (email/digest) | `.env` L10 | `re_24vp1bP9_…bt7k` | Privada | Idem |
| S5 | Supabase URL + anon key | `.env` L4-5 → `src/supabaseClient.ts` via `import.meta.env` → **presentes no bundle frontend por design** | URL `https://fqzfizavmrduzsmhyjsj.supabase.co`; anon `eyJ…ImFsZ24iOiJIUzI1NiJ9…rbrls7sj…` (role=anon) | **Pública por design** — NÃO é vazamento. Segurança depende das políticas RLS (auditoria: `database-rls-audit.md`) | Nenhuma |
| S6 | Google OAuth Client ID | `.env` L8 | `1005190125075-…ckkkl.apps.googleusercontent.com` | Pública por design (identifica o app OAuth) | Nenhuma |
| S7 | Google site verification | `server.ts` L140 menciona `googleaa50508c97d4ce85.html` servida em produção | n/a | Artefato público esperado | Nenhuma |

## Análise

### [SEC-01] Segredos privados confinados ao servidor — PASS
- `server/config/env.ts`: todas as chaves privadas via getters de `process.env`, zero literais.
- `src/supabaseClient.ts` referencia apenas `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY`.
- Grep por padrão `VITE_` no `.env`: somente as duas variáveis públicas projetadas para o browser. Nenhuma chave privada usa prefixo `VITE_`.
- Bundle frontend (`dist/assets/index-*`): construído a partir do código acima; única injeção Vite possível é de variáveis `VITE_*`. Varredura byte-a-byte do bundle pendente de shell (método: `Select-String` por `gsk_|GOCSPX|re_|service_role`), sem indício estático de exposição.
- `dist/server.cjs`: esbuild preserva referências `process.env.*` como acesso runtime — segredos não são embutidos no artefato; em produção vêm das Environment Variables da Vercel.

### [SEC-02] `.env` presente na raiz com segredos reais — risco controlado, 2 ressalvas
1. `.gitignore` cobre `.env`, `.env*.local`, `.env.production`, `.env.development` (L27-30) e o repo remoto é **privado** (confirmado pelo proprietário). O commit-raiz local (385 arquivos) foi criado após o `.gitignore`; verificação definitiva contra o histórico remoto pende de shell (`git log --all --full-history -- .env`).
2. **Rotação preventiva recomendada** para S1–S4 quando o custo for aceitável: o arquivo contém segredos ativos em texto plano numa máquina de desenvolvimento usada também por agentes de IA (ver `sandbox-audit.md`). Não há evidência de exfiltração — medida de higiene.

### [SEC-03] Sem segredo em código-fonte, testes, scripts ou docs — PASS
- `scripts/*.cjs`, `doc/COMANDOS_RAPIDOS.md`, `doc/DEPLOY_AGORA.md`: apenas placeholders (`ghp_xxx…`) e instruções.
- Logs do backend: nenhuma chave/token é logada. `console.error` de erros de provider repassa corpo da resposta do provedor ao cliente (não contém a chave de sistema). Única inconsistência de PII em log tratada em [API-02].

## Pendências de verificação (requerem shell)
- `git -C <repo> log --all --full-history -- .env` (confirma que `.env` nunca entrou em histórico algum).
- Varredura literal dos artefatos `dist/assets/index-*.js` e `dist/server.cjs` pelos prefixos `gsk_`, `GOCSPX-`, `re_GOCSPX`, `sk-`, `eyJhbGciOiJIUzI1NiIsInJlZiI6ImZxemZp…InNlcnZpY2Vfcm9sZSIs` (JWT service_role).
