# ✅ Checklist de Deploy - NEXO Produtividade

## Antes do Deploy

- [ ] Todas as variáveis de ambiente estão documentadas em `.env.production`
- [ ] O código está commitado no Git
- [ ] Build local funciona: `npm run build`
- [ ] Servidor local funciona: `npm start`
- [ ] Testes passam: `npm test`

## Configuração no Vercel

### 1. Criar/Importar Projeto
- [ ] Conta criada no Vercel
- [ ] Projeto importado do GitHub (ou criar novo via CLI)

### 2. Configurar Variáveis de Ambiente

#### Supabase (Obrigatório)
- [ ] `VITE_SUPABASE_URL`
- [ ] `VITE_SUPABASE_ANON_KEY`
- [ ] `SUPABASE_SERVICE_ROLE_KEY`

#### API de IA (Pelo menos uma)
- [ ] `GROQ_API_KEY` (recomendado - mais rápido)
- [ ] `GEMINI_API_KEY` (alternativa)
- [ ] Ou configurar `OPENAI_API_KEY`

#### Opcionais
- [ ] `VITE_GOOGLE_CLIENT_ID` (para Google Calendar)
- [ ] `NODE_ENV=production`

### 3. Build Settings
- [ ] Build Command: `npm run build` (ou `vercel-build`)
- [ ] Output Directory: `dist`
- [ ] Install Command: `npm install`
- [ ] Node Version: 18.x ou superior

## Deploy

### Via GitHub (Recomendado)
```bash
git add .
git commit -m "feat: prepare for Vercel deployment"
git push origin main
```
- [ ] Push feito
- [ ] Vercel detectou e iniciou deploy automático
- [ ] Build passou sem erros
- [ ] Deploy concluído

### Via CLI
```bash
npm run deploy:prod
```
- [ ] Deploy iniciado
- [ ] Build passou sem erros
- [ ] URL de produção gerada

## Após Deploy

### Testes Funcionais
- [ ] Site carrega corretamente
- [ ] Login com Supabase funciona
- [ ] Chat com IA responde
- [ ] Tarefas podem ser criadas/editadas
- [ ] Notas funcionam
- [ ] Anexos podem ser enviados (Storage Supabase)
- [ ] Google Calendar conecta (se configurado)

### Performance
- [ ] First Contentful Paint < 2s
- [ ] Time to Interactive < 3s
- [ ] Lighthouse Score > 80

### Monitoramento
- [ ] Verificar logs: `vercel logs`
- [ ] Configurar alertas no Vercel
- [ ] Monitorar erros no Console

## Configurações Adicionais (Recomendado)

### Custom Domain
- [ ] Domain adicionado no Vercel
- [ ] DNS configurado
- [ ] SSL/TLS ativo

### Supabase
- [ ] URL do Vercel adicionada em "Site URL"
- [ ] URL do Vercel adicionada em "Redirect URLs"
- [ ] Row Level Security (RLS) ativado
- [ ] Políticas de segurança configuradas

### Google OAuth (se usar Calendar)
- [ ] URL do Vercel adicionada em "Authorized JavaScript origins"
- [ ] URL do Vercel adicionada em "Authorized redirect URIs"

## Rollback (Se algo der errado)

```bash
# Reverter para deployment anterior
vercel rollback

# Ou no dashboard Vercel:
# Deployments > [deployment anterior] > Promote to Production
```

## Comandos Úteis

```bash
# Ver logs em tempo real
vercel logs --follow

# Ver domínios
vercel domains ls

# Ver variáveis de ambiente
vercel env ls

# Adicionar variável
vercel env add [name]

# Remover variável
vercel env rm [name]
```

## Troubleshooting

### ❌ Build Falha
1. Rodar `npm run clean && npm install && npm run build` localmente
2. Verificar logs do Vercel
3. Checar se todas as dependências estão em `dependencies`

### ❌ Runtime Error
1. Verificar variáveis de ambiente no Vercel
2. Checar logs: `vercel logs`
3. Testar localmente com `npm start`

### ❌ API não responde
1. Verificar se as chaves de API estão corretas
2. Testar endpoints individualmente
3. Verificar rate limits dos provedores

### ❌ Supabase não conecta
1. Verificar URL e keys
2. Adicionar URL do Vercel nas configurações do Supabase
3. Verificar CORS no Supabase

## 📞 Suporte

- [Vercel Support](https://vercel.com/support)
- [Vercel Community](https://github.com/vercel/vercel/discussions)
- [Supabase Docs](https://supabase.com/docs)
