# Auditoria de Autenticação — AUDITOR LOOP R5

Stack de auth: Supabase Auth (email/senha + Google OAuth). Sem OTP/MFA/SSO próprio. Validação server-side centralizada em `server/services/auth.service.ts` e `server/middleware/auth.ts`.

## Fluxos analisados

| Fluxo | Implementação | Veredito |
|---|---|---|
| Login | `supabase.auth.signInWithPassword` (AuthView L59) | PASS — sessão emitida pelo Supabase; erro verbatim permite enumeração de contas (informativo) |
| Cadastro | `supabase.auth.signUp` + mensagem de verificar e-mail (L65-70) | PASS |
| Logout | `supabase.auth.signOut()` + limpeza de 6 prefixos de localStorage (`useAppAuth` L59-88, fix S5 da R2) | PASS |
| Sessão nas rotas Express | `getAuthenticatedUserId`: Bearer → `supabaseAdmin.auth.getUser(token)` (validação real no servidor auth do Supabase — token expirado/revogado falha). Nunca confia em userId do corpo | **PASS — todos os 24 endpoints /api/* exigem token válido** |
| Falha de rede no validador | catch → `null` → 401 (fail-closed, sem stack trace no cliente) | PASS |
| Google OAuth | `signInWithOAuth` scope `calendar.events` + `access_type: offline` (AuthView L33-43); refresh_token encaminhado a `/api/auth/google-token` autenticado e guardado em `google_tokens` (deny-all p/ cliente) | PASS |
| Recuperação de senha | **Inexistente self-service** — link "Esqueceu?" mostra "contate o suporte" (AuthView L174) | **ACHADO AUTH-01 (médio)** |
| OTP | Não utilizado no produto | n/a |
| MFA | Não oferecido | informativo (app pessoal) |
| Revogação/expiração | Geridas pelo Supabase (JWT curto + refresh); validação por `getUser` rejeita expirados | PASS |

## Achados

### [AUTH-01] Recuperação de senha sem self-service — Estado 2 (confirmado)
- Arquivo: `src/components/AuthView.tsx` L173-177.
- Impacto: usuário que perde a senha depende de suporte manual (o proprietário); sem vetor de exploração direto, mas é falha de higiene de auth e trava de conta.
- Correção recomendada: `supabase.auth.resetPasswordForEmail(email, { redirectTo: origin+'/entrar' })` + tela de update de senha. **Não implementada nesta rodada** (mudança de UX/fluxo — decisão do proprietário).

### [AUTH-02] Enumeração de contas via mensagem de erro — informativo
- Erros do Supabase exibidos verbatim distinguem "credenciais inválidas" de outros estados. Padrão comum; risco baixo para app pessoal.

### [AUTH-03] Login offline dev — gate correto
- `handleOfflineLogin` bloqueado fora de `import.meta.env.DEV` (useAppAuth L128-131, fix S4 da R2). Em produção o Vite compila o gate como `false`. Dado mock nunca toca backend/banco. PASS.

### [AUTH-04] Auto-sumarização chamava `/api/ai/summarize` sem header Authorization — Estado 3 (corrigido)
- `src/hooks/useAIChat.ts` L159-163: fetch sem token → handler exige auth → sempre 401 silencioso. Bug funcional (feature inoperante), não brecha. **Corrigido nesta rodada**: header Bearer adicionado (mesmo padrão do chat L347-355).
