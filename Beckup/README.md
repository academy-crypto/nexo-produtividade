# NEXO — Produtividade

Aplicação de produtividade pessoal (tarefas, metas, hábitos, notas, planeamento, revisões, automação) com um **assistente de IA (NEXO AI)** integrado. Este documento é o **relatório de descoberta do sistema de IA**: onde está cada coisa, o que já faz (do mais simples ao mais complexo) e o que falta para o próximo salto.

> Aviso de leitura: este relatório foi produzido a partir de auditoria ao código (07/2026). Linhas e rotas apontadas referem-se ao `server.ts` na raiz do projeto.

---

## 1. Visão geral da arquitetura

- **Stack:** React + Vite + TypeScript (frontend), Express 4 como servidor monolito (`server.ts` na raiz) servindo também a SPA em dev. Dados sincronizados via **Supabase** (Postgres + Auth + Storage).
- **IA:** chamadas de LLM via **cascata de provedores** — Groq, OpenAI, Gemini e opencode (BYO key). Chat com **streaming SSE**, memória persistida e sumarização automática.
- **Princípio central do módulo de IA:** nenhuma ação é aplicada sem **confirmação humana explícita** (prévia → clique → execução → undo).
- **Automação:** motor no frontend (`App.tsx`) que observa tarefas + regras e aplica automaticamente, com trilha no Histórico.

---

## 2. Mapa de ficheiros — onde está cada coisa

### Backend — `server.ts` (raiz)

| Secção | Linha aprox. | Função |
|---|---|---|
| Router de LLM | 160–500 | `callLLM` / `callLLMStream` + `callGroq(Stream)`, `callOpenAI(Stream)`, `callGemini(Stream)`, `callopencode(Stream)`, `readOpenAICompatibleStream` |
| `buildWorkspaceSnapshot` | 552 | Monta o contexto que a IA vê (tarefas, metas, hábitos, notas, planos, anexos, templates, planning, revisões) |
| Extractores de ação | 1135–1339 | `extractSuggestedTask`, `extractCompositeReview`, `extractConfirmableAction` (inclui lotes), `extractProposedAutomation` |
| `POST /api/ai/chat` | 1381 | Chat com streaming SSE |
| `POST /api/ai/summarize` | 1103 | Sumarização de conversa antiga (memória) |
| `GET /api/ai/stats` | 1539 | Telemetria agregada (sessão do servidor) |
| `POST /api/ai/feedback` | 1570 | Feedback 👍/👎 por resposta |
| `POST /api/gemini/generate-review` | 1584 | Rascunho de revisão semanal |
| `POST /api/gemini/suggest-task` | 1632 | Sugere categoria + prioridade de tarefa |
| `POST /api/gemini/detect-patterns` | 1671 | Detecta padrões de hábitos |
| `POST /api/gemini/onboarding-plan` | 1721 | Meta guiada (meta + marcos + tarefas) |
| `GET /api/digest/today` | 2017 | Briefing diário |
| `POST /api/digest/today/ai-touch` | 2046 | Saudação diária com IA (aceita briefing do cliente em modo offline) |
| Google Calendar + auth | 873–1100 | `sync-task`, `delete-task`, `status`, `google-token` |
| Conta | 724 | `POST /api/account/delete` |

### Frontend — `src/`

| Arquivo | Papel |
|---|---|
| `App.tsx` | Estado central + **motor de automação** (efeito que observa `tasks` + `automationRules` e aplica regras, ~622–722) |
| `components/AIChatProvider.tsx` | Contexto global do chat (estado) |
| `hooks/useAIChat.ts` | Lógica completa do chat: streaming SSE, snapshot de contexto, confirmação de ações, undo, regenerar, feedback, memória |
| `components/AIHubView.tsx` | Home do Hub de IA (composer + 4 fluxos + painel de confiança/observabilidade) |
| `components/AIHomeComposer.tsx` | Composer central (placeholder animado) |
| `components/AIChatPanel.tsx` / `AIAssistant.tsx` | Chat em painel / balão flutuante |
| `components/AIChatMessages.tsx` | Renderiza mensagens + **cards de ação** (criar tarefa, concluir, reagendar, lotes, revisão, automação, undo) |
| `components/AIReviewFlow.tsx` / `AIPatternsFlow.tsx` | Fluxos de revisão semanal / deteção de padrões |
| `components/AutomationView.tsx` | Gestão de regras de automação |
| `components/DailyBriefingCard.tsx` | Digest diário no dashboard |
| `components/ModelSelector.tsx` | Seletor de modelo por provider |
| `components/AccountSettingsTab.tsx` | Configuração de provider/modelo/chave |
| `components/Sidebar.tsx` | Navegação (inclui `automation` e `ai_hub`) |
| `data/repository.ts` | Supabase CRUD (conversa, automações, metas, tarefas, etc.) |
| `data/noteSearch.ts` | `retrieveRelevantNotes` (Q&A semântico em notas) + `extractSources` ([[FONTE]]) |
| `data/chatExport.ts` | Exportar conversa para `.md` (gap 2.4) |
| `data/workloadUtils.ts` | `detectWeeklyOverload` (cartão proativo de replan) |
| `types.ts` | `ChatMessage`, `ConfirmableAIAction`, `CompositeReviewAction`, `AutomationRule`, `AISettings` (com `model`) |

---

## 3. Capacidades atuais — do mais simples ao mais complexo

### Nível 1 — Responder / consultar (só leitura)
- Chat conversacional com **contexto real do workspace**: até 15 tarefas pendentes, 10 metas, 10 hábitos, 30 notas, planos, anexos, templates, planning do dia, última revisão e as últimas 20 ações do histórico.
- **Q&A sobre notas**: recuperação semântica (`retrieveRelevantNotes`) com **citação de fonte** (`[[FONTE ...]]`).
- **@menções** ancoram tarefas/metas/notas específicas no contexto enviado.
- **Memória**: conversa persistida (até 50 msgs no Supabase) e **sumarização automática** a partir de 20 mensagens.
- Transparência: chip "baseado em X tarefas", provider identificado (`via groq`), copiar resposta, regenerar, 👍/👎.

### Nível 2 — Criar com prévia (nada aplicado sem clique)
- **Sugerir tarefa** (`[[SUGERIR_TAREFA]]`) com editor de data/categoria/meta → "⚡ Criar tarefa".
- **Revisão semanal** completa (`[[CRIAR_REVISÃO]]`) → "Salvar Revisão Semanal" (score, aprendizados, focos).
- **Meta guiada** (`/api/gemini/onboarding-plan`): gera meta + marcos + tarefas iniciais, tudo editável antes de confirmar.
- Tipos `create_habit` / `create_note` existem no `ConfirmableAIAction` — **mas o backend ainda não os emite** (lacuna, ver secção 5).

### Nível 3 — Mutar o que já existe (confirmável + undo)
- **Concluir tarefa** (`[[CONCLUIR_TAREFA]]`).
- **Reagendar tarefa** (`[[REAGENDAR_TAREFA]]`).
- **Ligar tarefa a uma meta** (`[[LIGAR_META]]`).
- **Em lote**: concluir várias (`[[CONCLUIR_LOTE]]`) e reagendar várias (`[[REAGENDAR_LOTE]]`) com checkboxes.
- **Undo total** — guarda o estado anterior (status/data) e restaura.

### Nível 4 — Automação (execução sem chat)
- A IA **propõe regras** (`[[PROPOR_AUTOMACAO]]`): gatilhos `overdue` (atrasou N dias) ou `stale_in_progress` (parada em "Em Andamento" há N dias) → ações `raise_priority` ou `set_status`.
- **Motor de automação** em `App.tsx` aplica as regras sozinho quando as tarefas batem com os gatilhos, com registo no Histórico (`#automation:<id>`).
- Vista **Automação** para criar/ativar/desativar/apagar regras.

### Nível 5 — Proativo
- **Digest diário** no dashboard: tarefas de hoje, atrasadas, hábitos em risco; `ai-touch` gera uma saudação/priorização com IA.
- **Cartão "Semana sobrecarregada"**: deteção determinística local (`detectWeeklyOverload`) + proposta de replan em lote.

### Nível 6 — Integrações
- **Google Calendar**: criar/deletar eventos a partir de tarefas, verificar status.
- **4 provedores** (Groq, OpenAI, Gemini, opencode), **BYO key** e **seletor de modelo** por provider — a escolha vale em todos os fluxos (chat, review, patterns, onboarding, briefing).

---

## 4. Contrato de ação da IA (marcadores)

| Marcador | Ação | Tipo |
|---|---|---|
| `[[SUGERIR_TAREFA titulo=... prioridade=... categoria=... dataLimite=... metaId=...]]` | Criar tarefa nova | Criação (prévia) |
| `[[CRIAR_REVISÃO inicio=... fim=... pontuacao=N aprendizados=... focos=...]]` | Salvar revisão semanal | Criação (prévia) |
| `[[CONCLUIR_TAREFA id=... titulo=...]]` | Concluir tarefa existente | Mutação (confirmável) |
| `[[REAGENDAR_TAREFA id=... titulo=... novaData=...]]` | Reagendar tarefa | Mutação (confirmável) |
| `[[LIGAR_META id=... titulo=... metaId=... metaTitulo=...]]` | Ligar tarefa a meta | Mutação (confirmável) |
| `[[CONCLUIR_LOTE ids=... titulos=...]]` | Concluir várias | Mutação em lote |
| `[[REAGENDAR_LOTE ids=... titulos=... novaData=...]]` | Reagendar várias | Mutação em lote |
| `[[PROPOR_AUTOMACAO nome=... gatilho=... diasGatilho=N acao=... valorAcao=...]]` | Criar regra de automação | Automação |
| `[[FONTE nota="título"]]` | Citar fonte (nota) | Transparência |

Todos os marcadores são extraídos **no servidor**, validados contra os enums reais do app e enviados estruturados no evento `done` da stream; a UI só executa após o clique.

---

## 5. Lacunas para o salto de "assistente" → "executor"

1. **Uma ação por resposta** — o backend extrai no máximo **1 marcador** por resposta; pedidos compostos ("planeia a semana e cria as tarefas") não encadeiam várias ações.
2. **Criação de hábito/nota via chat** — os tipos `create_habit`/`create_note` existem no frontend, mas o extractor no servidor não os emite.
3. **Sem agentes multi-passo** — não há "superagentes" que executam um plano inteiro.
4. **Sem execução autónoma/agendada** — o digest só corre quando o dashboard é aberto; não existe agendador no servidor; as automações só mexem em status/prioridade.
5. **A IA não é a tela principal** — é um tab (`ai_hub`) no meio da sidebar, não a home do app.

---

## 6. Estado de implementação e garantias

- Plano `doc/PLANO_IMPLEMENTACAO_ASSISTENTE_IA.md` **100% implementado** (Fases 1–6 + gaps 2.4 e 2.8).
- `npx tsc --noEmit` → **0 erros**; `npx vitest run` → **71 testes** a passar.
- `src/data/__tests__/search.test.ts` está obsoleto e fora do `tsc`/`vitest` (não editar).

---

## 7. Como correr localmente

```bash
npm install
# definir GEMINI_API_KEY (e opcionalmente GROQ_API_KEY) em .env.local
npm run dev
```

O utilizador pode escolher provider/modelo/chave em **Configurações → Inteligência Artificial** (Groq, OpenAI, Gemini ou opencode, com BYO key).

---

## 8. Deploy em Produção

### 🚀 Deploy no Vercel (Recomendado)

Esta aplicação está pronta para deploy no Vercel com serverless functions.

#### Quick Start (5 minutos)
Consulte o guia rápido: **[QUICKSTART_DEPLOY.md](./QUICKSTART_DEPLOY.md)**

#### Guias Completos
- **[DEPLOY.md](./DEPLOY.md)** - Documentação completa de deploy
- **[DEPLOY_CHECKLIST.md](./DEPLOY_CHECKLIST.md)** - Checklist passo a passo

#### Requisitos Mínimos
1. Conta no [Vercel](https://vercel.com)
2. Projeto configurado no [Supabase](https://supabase.com)
3. Pelo menos uma chave de API de IA:
   - [Groq](https://console.groq.com) (recomendado - grátis e rápido)
   - [Google AI Studio](https://aistudio.google.com) (Gemini)
   - [OpenAI](https://platform.openai.com)

#### Deploy Rápido via GitHub
```bash
# 1. Criar repositório e fazer push
git init
git add .
git commit -m "Initial commit"
git push origin main

# 2. Importar no Vercel (dashboard)
# 3. Configurar variáveis de ambiente
# 4. Deploy automático! ✨
```

#### Deploy via CLI
```bash
npm install -g vercel
vercel login
npm run build
vercel --prod
```

#### Variáveis de Ambiente Essenciais
```env
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua_chave_anon
SUPABASE_SERVICE_ROLE_KEY=sua_service_role_key
GROQ_API_KEY=sua_chave_groq
```

Para lista completa e troubleshooting, consulte os guias de deploy.


