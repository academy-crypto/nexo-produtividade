# Relatório de Estado — Módulo de IA / Assistente (Hub de IA + Balão)

**Data:** 01/08/2026
**Base:** auditoria (`Auditoria_Modulo_IA_Assistente.md`) + plano de implementação (`Plano_Implementacao_Fluxo_Chat_Assistente_IA.md`) + verificação direta no código.

---

## 1. Resumo executivo

| Métrica | Estado |
|:--|:--|
| `npm run lint` (tsc --noEmit) | ✅ Sem erros |
| `npm test` (vitest) | ✅ 83 testes em 9 arquivos, todos passando |
| Achados de auditoria IA-01…IA-10 | ✅ **Todos concluídos** |
| Fase 7 (formato de resposta premium) | ✅ Concluído no código (falta validar em runtime) |
| Fase 2.2/2.3 (isolamento de sessão) | ✅ Concluído |
| Fase 4 (seletor de skills) | ✅ Concluído |
| Fase 3 (build/deploy) | 🔜 **Pendente — dist/ desatualizado** |
| Fase 5 (QA formal) / Fase 6 (rollout) | 🔜 Pendentes |

---

## 2. O que foi feito até aqui

### 2.1 Correções estruturais anteriores (verificadas)
- **IA-01** — "Confirmar e Executar" agora chama a mutação real (`chatContext.handleConfirmAction`) em vez de ser um no-op.
- **IA-02** — "Testar conexão" valida a chave contra `/api/ai/test-key` de verdade.
- **IA-03** — `onUpdateAiSettings` repassado corretamente ao provider dentro do Hub.
- **IA-04** — Resposta do assistente é persistida em `ai_session_messages` ao fim do streaming.
- **IA-05** — Estado de mensagens do Hub nunca mais cai de volta para a thread global.
- **Problema 1** — Botão "Criar" abre chat realmente novo, sem race condition.
- **Problema 2** — Botão Skills abre popover inline (não navega mais para a página inteira).

### 2.2 Implementado nesta rodada
- **IA-06** — Removido o componente morto `AIChatPanel.tsx` (230 linhas nunca renderizadas); comentário desatualizado em `App.tsx` corrigido.
- **IA-07** — `allowedActions` de superagentes agora é **imposto no backend**: `/api/ai/chat` recebe `agent` no body, compõe o system prompt da persona e **filtra as ações extraídas fora do escopo permitido**. Frontend envia o agente via `handleRunAgent`.
- **IA-08** — Instrução de skill deixou de ser prefixada na mensagem de usuário; agora viaja como **`skillSystemPrompt`** e é composta no `systemPrompt` do backend.
- **IA-09** — Unificado o modelo de chave de provedor: `AccountSettingsTab` (chave única) agora preserva e **espelha a chave em `providerKeys`** — sincronização bidirecional com `AssistantConnectionsView` (multi-chave). O badge "Configurado" passa a refletir a realidade.
- **IA-10** — Decidido destino do backend órfão de Google Calendar: **backend mantido**, UI com rótulo honesto ("Sem conexão" + nota explicativa) em vez de "Em breve".
- **Fase 2.2/2.3 — Isolamento de sessão:** `sendMessage` aceita `SendMessageOptions` (`historyOverride`, `persistToThread`, `skillSystemPrompt`, `agent`). Mensagens do Hub são marcadas `origin: 'hub'` e **excluídas da thread global** (`ai_conversations`) e da sumarização. As 3 rotas de envio do Hub passam o histórico da sessão atual — **sem vazar contexto entre sessões** para o LLM.
- **Fase 4 — Hardening do seletor de skills:** novo `SkillAttachControl.tsx` (hook `useSkillAttachment` + `SkillChip` + `SkillAttachPopover` + `getSkillIcon`) elimina a duplicação entre `AssistantHome` e `AssistantChatView`. Modelo de dados já em array (`attachedSkills: AISkill[]`). Link "Ver todas as skills →" ativo na Home.
- **Fase 7 — Formato premium de resposta:** reescrita do `systemPrompt` (estrutura natural análise → tarefas → ação sugerida → confirmação, **sem rótulos mecânicos, ids técnicos ou confirmações repetidas**) + `stripRawActionMarkers()` no servidor como defesa em profundidade + utilitários `src/data/cleanText.ts` (`stripActionMarkers` para renderização e `stripMarkdownForPlainText` para copiar/exportar). Testes: `cleanText.test.ts` (12 casos).

---

## 3. O que nós temos agora (estado atual)

- **Backend (`server.ts`):** system prompt reescrito; `agent` (persona + `allowedActions`) aceito e aplicado; `skillSystemPrompt` composto; defesa contra marcadores brutos.
- **`useAIChat.ts`:** `sendMessage` "aware" de sessão; origem `hub`; filtros na persistência e sumarização da thread global.
- **Novo `SkillAttachControl.tsx`:** única fonte da verdade do anexo de skills.
- **Novo `src/data/cleanText.ts`:** `stripActionMarkers` reutilizável.
- **Novos testes:** `src/data/__tests__/cleanText.test.ts` (12 casos).
- **Sem código morto:** `AIChatPanel.tsx` eliminado.
- **Chaves de provedor coerentes** entre as duas telas de configuração.

> ⚠️ O **`dist/` está desatualizado** (build 16:12; `src/` editado até 16:30). Tudo isso existe no código-fonte, mas **não está publicado**.

---

## 4. O que teremos de novo ao abrir a aplicação

1. **Respostas limpas e naturais da IA** — nenhum `[[REAGENDAR_LOTE ...]]`, `[[CRIAR_TAREFA ...]]` etc. visível em streaming, resposta final, copiar ou exportar. Respostas com ação seguem um fluxo natural (análise → tarefas → ação sugerida → confirmação), **sem rótulos mecânicos, ids técnicos, metadados em colchetes ou confirmações repetidas**. Copiar/exportar gera texto plano limpo (sem `**` markdown).
2. **Botão "Skills" abre popover inline** no composer (Home e chat) — seleciona skill, chip aparece, remove, envia; **sem navegar** para a página de skills. Link discreto "Ver todas as skills" disponível na Home.
3. **Skill age como instrução de sistema** — a IA recebe a skill por dentro do prompt de sistema, não como texto do usuário.
4. **Superagentes com escopo real** — ações fora do `allowedActions` do agente são bloqueadas no backend.
5. **Isolamento de sessão** — trocar de conversa no Hub não mistura histórico; cada mensagem usa só a sessão atual no contexto do LLM.
6. **Tela de Conexões reflete a realidade** — badge "Configurado" correto em sessões novas; chave salva nas Configurações aparece em Conexões e vice-versa.
7. **Google Calendar** exibe rótulo honesto ("Sem conexão"), sem prometer "Em breve".
8. **(Após build)** bundle menor e mais limpo, sem o componente morto.

---

## 5. Pontos pendentes (priorizados)

| # | Item | Tipo | Esforço |
|:--|:--|:--|:--|
| 1 | **FASE 3 — Rebuild + deploy** (`npm run build`) e smoke test do popover de skills | Operacional — mais imediato | Baixo |
| 2 | **FASE 7 — Validar em runtime** o formato de resposta (streaming/final/cópia/exportação) | Validação | Baixo |
| 3 | **FASE 0.2 — Testes de regressão** do "Criar" e da race condition (teste de extração já existe) | Automação | Médio |
| 4 | **FASE 0.1/3.3 — Check anti-regressão de build** (falhar deploy se `dist/` ficar desatualizado) | Automação | Baixo |
| 5 | **FASE 5 — QA formal** (roteiro manual + critérios de aceite, incluindo Fase 7) | QA | Médio |
| 6 | **FASE 6 — Rollout** faseado com monitoramento via `/api/ai/stats` por 48h | Operacional | Médio |

---

## 6. Como validar (passo a passo)

1. `npm run lint` e `npm test` → ✅ sem erros (já verificado).
2. `npm run build` → gera `dist/` novo; conferir que contém "Anexar Skill ao Contexto".
3. Abrir o app → Hub de IA → composer:
   - Botão **Skills** abre popover inline; selecionar skill mostra chip; remover funciona; enviar não navega.
   - Enviar "resumir minha semana" → resposta estruturada sem `[[...]]`.
4. **Criar conversa** após uma existente → abre vazio, sem mensagens antigas.
5. Iniciar um **superagente** → tentar ação fora do escopo é bloqueado.
6. **Conexões** → salvar chave em Configurações aparece como "Configurado"; e vice-versa.
7. Botão copiar / exportar conversa → texto limpo, sem marcadores.
