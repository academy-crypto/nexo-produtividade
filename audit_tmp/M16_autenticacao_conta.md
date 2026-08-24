# M16 - Autenticação e conta

## 1. Função no produto/sistema

Autenticação, gestão de sessão, e administração de conta do Organiza Hub. Inclui login/registro por email+senha, login via Google OAuth, bypass offline para desenvolvimento, troca de senha, exclusão de conta, e preferências de perfil. O módulo é a porta de entrada do sistema — toda a experiência do usuário depende dele.

## 2. O que já existe (evidência direta, sem opinião)

### 2.1 Fluxo de autenticação (AuthView.tsx)
- Formulário de email+senha com toggle **Entrar** / **Criar conta** (linhas 15-145)
- `supabase.auth.signInWithPassword` para login (linha 59); `supabase.auth.signUp` para registro (linha 65)
- `supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin, access_type: 'offline', prompt: 'consent', scopes: 'https://www.googleapis.com/auth/calendar.events' } })` (linhas 33-43)
- Botão "Modo Offline (Admin23)" condicionado ao prop `onOfflineLogin` (linhas 263-272)
- Link "Esqueceu?" exibe mensagem de suporte em vez de fluxo de reset (linha 174)
- Erro exibido em `<div>` sem `role="alert"` ou `aria-live` (linhas 201-205)
- URL `/entrar?mode=register` interpretado via `URLSearchParams` (linha 13)

### 2.2 Hook de autenticação (useAppAuth.ts)
- `useEffect` com `supabase.auth.getSession()` inicializa sessão (linha 21)
- `onAuthStateChange` escuta SIGNED_IN, atualiza estado, salva `provider_refresh_token` via `saveGoogleRefreshToken` (linhas 28-43)
- `handleLogout`: limpa localStorage por prefixos (`orga_app_`, `organiza:`, `custom_ai_`, `habit_insights_cache_`, `organiza_hub_`, `read_notification_ids`), depois chama `supabase.auth.signOut()` (linhas 59-88)
- `handleOfflineLogin`: condicionado a `import.meta.env.DEV` (linha 128); cria mock session com `id: 'offline-dev-admin'` (linhas 132-150)
- `enterApp`: redireciona para `/entrar?mode=register` (linhas 90-98)
- Monkey-patch de `window.history.pushState`/`replaceState` para rastrear `currentPath` (linhas 106-116)

### 2.3 Repositório de conta (account.repository.ts)
- `changePassword(newPassword)`: `supabase.auth.updateUser({ password })` (linha 19)
- `deleteAccount()`: envia `POST /api/account/delete` com Bearer token (linhas 31-55)

### 2.4 Backend de exclusão (account.service.ts)
- Valida sessão via `supabaseAdmin.auth.getUser(token)` (linha 13)
- Remove anexos do bucket 'attachments' (linhas 21-33)
- Exclui usuário via `supabaseAdmin.auth.admin.deleteUser(userId)` (linha 35)
- Rate limit: 5 requisições/hora (`accountDeleteLimiter`, rateLimits.ts linhas 31-37)

### 2.5 Backend Google refresh token (calendar.controller.ts / calendar.repository.ts)
- `saveGoogleRefreshToken`: `POST /api/auth/google-token` com `{ refreshToken }` (calendar.repository.ts linha 54)
- Backend valida sessão via `getAuthenticatedUserId` (calendar.controller.ts linha 26)
- Erro silencioso: caller apenas `console.warn` (useAppAuth.ts linha 41)

### 2.6 Preferências locais (preferences.repository.ts)
- `prefs` wrapper para localStorage com prefixo `orga_app_` (linha 13)
- Armazena: `last_user_id`, `user_name`, `user_email`, `active_tab`, `theme`, `dark_mode`, `sidebar_collapsed`, `timezone`, `week_starts_on`, `ai_settings`, preferências de notificação, `recent_searches`, `habit_insights_cache`
- `getHasEnteredApp`/`setHasEnteredApp` definidos (linhas 64-74) mas **nunca chamados** no código ativo

### 2.7 Perfil editável (ProfileSettingsPanel.tsx)
- Nome e email editáveis localmente: `setUserName(localName)` e `setUserEmail(localEmail)` (linhas 32-33)
- A mudança é salva apenas em localStorage via `prefs` (useAppAuth.ts linhas 56-57)
- **Não atualiza Supabase Auth** — email pode divergir

### 2.8 Troca de senha (PasswordSettingsPanel.tsx)
- Valida mínimo 6 caracteres e confirmação (linhas 21-28)
- Chama `changePassword(newPassword)` do `account.repository` (linha 31)
- Feedback de sucesso/erro exibido por 4 segundos (linha 41)

### 2.9 Zona de Risco (DangerZonePanel.tsx)
- Logout, exclusão de conta, limpar dados, carregar dados de exemplo — todos com ConfirmDialog (linhas 120-160)
- Exclusão de conta chama `deleteAccount()` e depois `onLogout()` (linhas 46-58)

### 2.10 App.tsx — roteamento
- Páginas públicas: `/privacy-policy`, `/terms-of-service` (linhas 222-227)
- Landing page `/` (linhas 230-238)
- Login `/entrar` ou `/login` (linhas 242-254)
- Redirect automático para `/dashboard` se autenticado (linhas 233, 246, 264)
- Nenhuma rota protegida por componente — guarda em `if (!session)` (linha 261)

### 2.11 Acessibilidade de AuthView
- `type="email"` e `required` nos inputs (linhas 157-158)
- Erro e mensagem em `<div>` sem `role="alert"` ou `aria-live` (linhas 201-211)
- Ícones SVG com `aria-hidden="true"` no Google (linha 253)
- Botão de mostrar/esconder senha presente (linha 192)
- Sem foco automático no primeiro campo

## 3. Avaliação crítica (lista numerada)

### Problemas (erros)

1. **Backdoor offline visível em produção (AuthView.tsx 263-272, useAppAuth.ts 125-151)**
   - Botão "Modo Offline (Admin23)" é renderizado em produção porque `onOfflineLogin` é sempre passado (App.tsx linha 253). A guarda `if (!import.meta.env.DEV)` (useAppAuth.ts linha 128) bloqueia a execução, mas o botão expõe ao usuário final a existência de um bypass de autenticação com identidade admin hardcoded (`offline-dev-admin`). O código hardcoded é um risco de segurança se o build de produção for mal configurado.
   - *Evidência*: `AuthView.tsx` linha 263 `{onOfflineLogin && (<button>...)}`; `App.tsx` linha 253 `<AuthView ... onOfflineLogin={handleOfflineLogin} />`; `useAppAuth.ts` linha 128 `if (!import.meta.env.DEV) { console.warn(...); return; }`

2. **Registro não cria onboarding (core.repository.ts 280-282, useAppData.ts 145-149)**
   - `initUserData` é um no-op (linha 280-282). Novo usuário loga e vê app vazio — sem dados de exemplo, sem tour, sem mensagem de boas-vindas. `getHasEnteredApp`/`setHasEnteredApp` (preferences.repository.ts 64-74) existem mas nunca são chamados. A experiência de primeiro login é confusa.
   - *Evidência*: `core.repository.ts` linha 280 `export async function initUserData(_userId: string): Promise<void> { return Promise.resolve(); }`; `useAppData.ts` linhas 145-149 `await initUserData(session.user.id); setTasks([]); setGoals([]); ...`

3. **Email do usuário editável localmente sem sincronizar com Supabase Auth (ProfileSettingsPanel.tsx 33, useAppAuth.ts 56-57)**
   - ProfileSettingsPanel permite editar o email, que é salvo em localStorage (`prefs.setUserEmail`). O email real do Supabase Auth permanece inalterado. O sistema passa a ter duas fontes de verdade: o email exibido na UI (localStorage) e o email de autenticação (Supabase). Cria confusão e risco de o usuário achar que trocou o email de login.
   - *Evidência*: `ProfileSettingsPanel.tsx` linha 33 `setUserEmail(localEmail)`; `useAppAuth.ts` linha 57 `useEffect(() => { prefs.setUserEmail(userEmail); }, [userEmail]);` — sem chamada a Supabase.

4. **"Esqueceu sua senha?" não implementa reset — apenas mensagem de suporte (AuthView.tsx 174)**
   - O link de "Esqueceu?" exibe mensagem "Entre em contato com o suporte para redefinir sua senha." (linha 174). Não há fluxo de `supabase.auth.resetPasswordForEmail()` nem tratamento de recovery URL. Usuário não consegue redefinir senha sem contatar o suporte manualmente — funcionalidade básica ausente.
   - *Evidência*: `AuthView.tsx` linha 174 `onClick={(e) => { e.preventDefault(); setMessage('Entre em contato com o suporte para redefinir sua senha.'); }`

5. **saveGoogleRefreshToken sem feedback de erro ao usuário (useAppAuth.ts 40-42)**
   - Se o salvamento do refresh token do Google falha (rate limit ou erro de rede), apenas `console.warn` é emitido. O usuário não é notificado. O Google Calendar Sync quebra silenciosamente mais tarde (token expirado, sem refresh).
   - *Evidência*: `useAppAuth.ts` linhas 40-42 `saveGoogleRefreshToken(...).then(ok => { if (!ok) console.warn('[useAppAuth] Falha ao guardar refresh_token do Google...'); })`

### Incompletudes

6. **Logout não limpa `orga_planning_templates` (useAppAuth.ts 63-70)**
   - A chave `orga_planning_templates` (usePlanningTemplates.ts linha 8) não é coberta por nenhum prefixo da lista de limpeza. O prefixo `orga_app_` não alcança `orga_planning_templates`. Vazamento de templates de planejamento entre contas no mesmo navegador.
   - *Evidência*: `usePlanningTemplates.ts` linha 8 `const STORAGE_KEY = 'orga_planning_templates';`; `useAppAuth.ts` linhas 63-70: prefixos não incluem `orga_` (apenas `orga_app_`).

7. **Google OAuth redirectTo = window.location.origin perde estado de navegação (AuthView.tsx 36)**
   - Após OAuth, o navegador retorna a `window.location.origin` (ex: `https://app.organizahub.com/`). O App.tsx então redireciona para `/dashboard`. Qualquer parâmetro de URL ou contexto de navegação anterior é perdido. Em dev, `origin` é `http://localhost:5173` — fora de contexto de produção. O `mode=register` não é preservado via OAuth.
   - *Evidência*: `AuthView.tsx` linha 36 `redirectTo: window.location.origin`

8. **Monkey-patch de pushState/replaceState frágil (useAppAuth.ts 106-116)**
   - O hook substitui funções globais do History API para rastrear mudanças de rota. Se o componente montar duas vezes (ex: StrictMode do React), o patch é aplicado duas vezes sem proteção. A limpeza (linhas 118-122) restaura a original, mas se falhar, o patch fica permanente.
   - *Evidência*: `useAppAuth.ts` linhas 106-116

9. **Acessibilidade insuficiente no AuthView (AuthView.tsx 201-211)**
   - Mensagens de erro e sucesso são `<div>` sem `role="alert"`, `aria-live="polite"` ou `aria-atomic`. Leitores de tela não anunciam feedback de autenticação. Sem indicação de estado de carregamento para leitores de tela (Loader2 com `aria-hidden` não é anunciado).
   - *Evidência*: `AuthView.tsx` linhas 201-211: `<div className="rounded-xl bg-red-950/40..."><p className="text-xs...">{error}</p></div>` — sem atributos ARIA.

10. **Nenhuma rota tem lazy loading ou guarda de autenticação no nível de rota (App.tsx 222-266)**
    - O roteamento é feito por `if (currentPath === X)` — todo o código é importado e carregado no início. A verificação de sessão é inline, não componível. Qualquer rota autenticada expõe o guard `if (!session) { window.location.pathname = '/entrar'; }` que é um page reload completo, perdendo estado da aplicação.
    - *Evidência*: `App.tsx` linhas 222-266

### Atraso em relação ao mercado (gaps competitivos)

11. **Sem autenticação biométrica/WebAuthn, sem 2FA, sem MFA (em nenhum arquivo)**
    - Todoist, Notion e serviços modernos oferecem 2FA/MFA. O Organiza Hub depende exclusivamente de email+senha e Google OAuth.

12. **Sem suporte a SSO/SAML/Enterprise (em nenhum arquivo)**
    - Supabase suporta SSO, mas o app não expõe configuração.

13. **Sem fluxo de reset de senha (AuthView.tsx 174)**
    - Todoist e Notion têm self-service password reset. Aqui o usuário precisa contatar suporte manualmente.

14. **Sem lazy loading ou code splitting por rota (App.tsx 222-266)**
    - Todo o bundle é carregado independente da rota. Notion e apps modernos fazem lazy loading.

15. **Sem analytics de login (falha de login, origem, dispositivo)**
    - Nenhum log de tentativa de login, sucesso, falha, ou métrica de segurança.

## 4. Comparação com o padrão do mercado (Todoist, Notion, Supabase auth patterns)

| Aspecto | Organiza Hub | Todoist | Notion | Supabase padrão |
|---------|--------------|---------|--------|-----------------|
| Reset de senha | ❌ Apenas msg de suporte | ✅ Self-service | ✅ Self-service | ✅ `resetPasswordForEmail` built-in |
| 2FA/MFA | ❌ Não | ✅ 2FA | ✅ 2FA | ✅ Suportado via API |
| Onboarding pós-registro | ❌ App vazio | ✅ Tour guiado | ✅ Template picker | ✅ `onAuthStateChange` + redirect |
| Sessão entre contas (logout) | ⚠️ Quase completo (1 chave escapa) | ✅ Limpeza total | ✅ Limpeza total | N/A (client-side) |
| Feedback de erro OAuth | ❌ Silencioso | ✅ Toast + ação | ✅ Banner | N/A |
| Acessibilidade em login | ❌ Sem aria-live | ✅ ARIA labels | ✅ ARIA labels | N/A |
| Roteamento lazy | ❌ Bundle único | ✅ Code splitting | ✅ Code splitting | N/A |
| Profile sync com Auth | ❌ Email local editável | ✅ Perfil centralizado | ✅ Perfil centralizado | ✅ `updateUser` |

## 5. Funcionalidades ausentes ou fracas

| Gap | Classificação | Por que importa |
|-----|---------------|-----------------|
| **Reset de senha ausente** | Crítico | Usuário bloqueado fora da conta sem poder recuperar acesso |
| **Onboarding pós-registro** | Alto | Novo usuário vê app vazio — abandono precoce |
| **Email editável sem sync Supabase** | Alto | Duas fontes de verdade; usuário acha que trocou email de login |
| **2FA/MFA** | Médio | Segurança de conta abaixo do padrão de mercado |
| **Google refresh token erro silencioso** | Médio | Calendar sync quebra sem aviso |
| **Logout não limpa `orga_planning_templates`** | Médio | Vazamento de templates entre contas |
| **Acessibilidade no AuthView** | Médio | Usuários de leitores de tela não recebem feedback de autenticação |
| **Botão offline visível em produção** | Alto | Exposição de bypass de autenticação (mesmo que bloqueado) |
| **SSO/SAML/Enterprise** | Baixo | Público-alvo não corporativo (por enquanto) |
| **Analytics de segurança** | Baixo | Sem detecção de ataques de força bruta ou padrões anômalos |

## 6. Melhorias recomendadas

1. **Remover botão offline em produção**: Condicionar a renderização do botão a `import.meta.env.DEV` no próprio AuthView, não apenas a guarda no handler. Ou usar variável de ambiente para compilar o botão condicionalmente.

2. **Implementar reset de senha**: Usar `supabase.auth.resetPasswordForEmail()` com um redirect URL que capture o recovery token e exiba formulário de nova senha.

3. **Criar onboarding pós-registro**: Detectar primeiro login via `onAuthStateChange` + `getHasEnteredApp` (já existe mas não usado). Exibir dados de exemplo, tour guiado, ou mensagem de boas-vindas.

4. **Sincronizar email com Supabase Auth no ProfileSettingsPanel**: Ao salvar perfil, chamar `supabase.auth.updateUser({ email: localEmail })` e exibir confirmação de verificação (se o email mudou).

5. **Adicionar feedback de erro para refresh token do Google**: Exibir toast ou notificação quando `saveGoogleRefreshToken` retorna false, com ação de relogin.

6. **Adicionar `orga_planning_templates` à lista de limpeza de logout**: Estender o array PREFIXES para incluir `'orga_planning_templates'` ou o prefixo `orga_` isolado (avaliar impacto).

7. **Melhorar acessibilidade do AuthView**: Adicionar `role="alert"` e `aria-live="polite"` nas mensagens de erro, `aria-busy` no botão de submit durante loading, `aria-label` nos ícones.

8. **Simplificar monkey-patch**: Substituir o patch de History API por um `<Route>` handler ou callback do framework de roteamento. Se mantiver, adicionar proteção contra dupla aplicação.

9. **Adicionar lazy loading nas rotas**: Usar `React.lazy()` + `Suspense` para carregar código apenas quando a rota é acessada. Reduz bundle inicial e melhora performance.

10. **Adicionar validação de força de senha no registro**: Mínimo 8 caracteres, com número e letra maiúscula — atualmente só `required` no HTML.

## 7. Prioridade

| Melhoria | Tipo | Impacto | Esforço | Prioridade | Justificativa |
|----------|------|---------|---------|------------|---------------|
| Reset de senha (self-service) | Funcionalidade | Alto | Baixo (API Supabase built-in) | **P0** | Usuário pode ficar locked out sem suporte |
| Onboarding pós-registro | Experiência | Alto | Médio (componente + detecção) | **P1** | Reduz churn de novos usuários |
| Botão offline condicionado a DEV | Segurança | Alto | Mínimo (1 linha) | **P1** | Exposição de bypass em produção |
| Email sync com Supabase Auth | Dados | Médio | Baixo (updateUser) | **P1** | Duas fontes de verdade |
| Logout + `orga_planning_templates` | Dados | Médio | Mínimo (1 linha) | **P1** | Vazamento entre contas |
| Feedback erro Google refresh token | UX | Médio | Baixo (toast) | **P2** | Calendar sync quebra silencioso |
| Acessibilidade AuthView | Acessibilidade | Médio | Baixo (aria-live, role) | **P2** | Exclusão de usuários com deficiência |
| Lazy loading rotas | Performance | Médio | Médio (código splitting) | **P2** | Bundle inicial grande |
| 2FA/MFA | Segurança | Médio | Alto (requer setup Supabase) | **P3** | Padrão de mercado, mas não crítico para MVP |
| Simplificar monkey-patch | Manutenibilidade | Baixo | Baixo | **P3** | Risco baixo, apenas fragilidade |
| Analytics de segurança | Segurança | Baixo | Médio | **P3** | Sem auditoria de tentativas |
| SSO/SAML/Enterprise | Escalabilidade | Baixo | Alto | **P4** | Fora do escopo atual |

## 8. Veredito do módulo

**Nota: 5.5 / 10** — Funcionalidades básicas de autenticação operam (login, registro, Google OAuth, exclusão de conta), mas o módulo tem lacunas significativas de segurança, experiência do usuário, e acessibilidade. A ausência de reset de senha self-service é crítica. O onboarding inexistente e o email editável localmente criam confusão. O backdoor offline visível em produção, mesmo mitigado, é preocupante. A limpeza de dados no logout é quase completa, mas o resíduo de `orga_planning_templates` precisa ser corrigido. O uso do Supabase Auth como backend é sólido e bem implementado nos endpoints de exclusão e refresh token.

### Itens de revalidação Rodada 2

| Item | Status | Observação |
|------|--------|------------|
| (1) Offline login condicionado a DEV | **RESOLVIDO** com ressalva | Guarda `import.meta.env.DEV` presente (useAppAuth.ts 128). Botão ainda visível em produção — gating incompleto. |
| (2) saveGoogleRefreshToken sem feedback | **PERSISTE** | Apenas console.warn (useAppAuth.ts 41). Nenhum UI feedback. |
| (3) Logout limpa todos os dados | **ALTERADO** | Cobertura ampla (6 prefixos). Resíduo: `orga_planning_templates` (usePlanningTemplates.ts 8) não é limpo. |
| (4) Registro não cria onboarding | **PERSISTE** | `initUserData` é no-op (core.repository.ts 280). `getHasEnteredApp` definido mas nunca chamado. |
| (5) Google OAuth redirectTo perde estado | **PERSISTE** | `redirectTo: window.location.origin` (AuthView.tsx 36) — sem deep-link preservation. |
| (6) Monkey-patch pushState/replaceState | **PERSISTE** | Patching global History API (useAppAuth.ts 106-116). Cleanup no unmount, mas frágil. |

### Conflitos documentais

- **`getHasEnteredApp`/`setHasEnteredApp` (preferences.repository.ts 64-74)**: API definida e exportada, mas nunca invocada em nenhum fluxo de uso. Parece resquício de funcionalidade planejada. Cria expectativa de onboarding que não existe.
- **`ai_messages_${sessionId}`**: Armazenado via `lsGet`/`lsSet` com prefixo `orga_app_` (ai-sessions.repository.ts 166-171), mas removido via `localStorage.removeItem` direto sem prefixo (linha 145). Código morto: a remoção não encontra a chave real.
- **`handleOfflineLogin` guarda**: Comentário "S4 (auditoria Rodada 2): login offline com id de dev só é permitido em desenvolvimento — nunca em produção (evita backdoor admin)" (useAppAuth.ts 126-127). A intenção documentada está correta, mas a implementação (renderização do botão em produção) contradiz o princípio de *security by obscurity*.

## Checklist de backend security

- [✅] **Offline login condicionado a DEV**: Sim — `if (!import.meta.env.DEV)` (useAppAuth.ts 128). Botão visível em produção mas inerte. Risco: build mal configurado.
- [⚠️] **Logout limpa TODAS as chaves locais**: 6 prefixos cobrem ~20 chaves. Uma chave escapa: `orga_planning_templates` (usePlanningTemplates.ts 8). `sb-*` tokens Supabase limpos pelo `supabase.auth.signOut()`.
- [✅] **Refresh token do Google**: Armazenado no backend via service_role (POST /api/auth/google-token → CalendarController). Cliente não vê o token armazenado. Erro: apenas console.warn, sem feedback ao usuário.
- [❌] **Nome/email do usuário**: Duas fontes de verdade. Email editável localmente sem sincronizar Supabase Auth (ProfileSettingsPanel.tsx 33). Risco de divergência.
- [✅] **Troca de senha**: `updateUser({ password })` via Supabase Auth (account.repository.ts 19). Funciona. Mas sem reset de senha.
- [✅] **Excluir conta**: `POST /api/account/delete` com Bearer token → backend valida com service_role → remove anexos do bucket → `admin.deleteUser`. Rate limit 5/h. Bom.
- [❌] **Acessibilidade do AuthView**: Sem `role="alert"`, `aria-live`, `aria-busy` no loading. Erros não anunciados a leitores de tela.
- [⚠️] **Rotas**: Redirect pós-login para `/dashboard` (App.tsx 233). `/entrar?mode=register` funciona. Sem guarda de rota componível; verificação inline com page reload.

## Resumo

**Nota final: 5.5/10**

**5 problemas principais:**
1. Botão offline visível em produção (expõe bypass de autenticação)
2. Registro não cria onboarding (app vazio confunde novo usuário)
3. Email editável localmente sem sync com Supabase Auth (duas fontes de verdade)
4. Reset de senha ausente — apenas mensagem de "contate o suporte"
5. Google refresh token erro silencioso (Calendar sync quebra sem aviso)

**5 gaps principais:**
1. Logout não limpa `orga_planning_templates` (vazamento entre contas)
2. Google OAuth redirectTo perde estado de navegação
3. Acessibilidade insuficiente (sem aria-live, role=alert)
4. Monkey-patch frágil do History API
5. Nenhuma rota com lazy loading

**Padrões transversais:** O módulo usa Supabase Auth de forma competente nos endpoints de backend, mas a camada de UI/frontend tem lacunas de segurança, UX e acessibilidade. Várias funcionalidades "quase prontas" (hasEnteredApp, logout cleanup) têm resíduos de implementação incompleta. O backdoor offline é o ponto mais crítico — mesmo mitigado, a exposição visual em produção é inaceitável.

**Informação insuficiente:** Não foi possível verificar se o backend remove os dados do usuário das tabelas relacionais (tasks, goals, habits, etc.) na exclusão de conta — o service atual (account.service.ts) remove anexos e chama `admin.deleteUser`, mas a deleção em cascata depende de triggers/configuração do Supabase (foreign key CASCADE ou edge function) que não está no código deste repositório. Também não foi possível verificar a segurança do endpoint `/api/auth/google-token` quanto a rate limiting específico (usa o calendarLimiter genérico de 600/h — adequado). A implementação do `storeGoogleRefreshToken` no backend (CalendarService) não foi auditada — assume-se `service_role`.