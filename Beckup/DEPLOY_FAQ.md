# ❓ FAQ - Deploy no Vercel

## Perguntas Gerais

### P: Quanto custa hospedar no Vercel?
**R:** O plano gratuito (Hobby) é suficiente para uso pessoal e oferece:
- 100 GB de bandwidth/mês
- Deploy ilimitados
- HTTPS automático
- Domínio personalizado gratuito

Para produção/comercial, veja os [planos Vercel](https://vercel.com/pricing).

### P: Preciso de domínio próprio?
**R:** Não! O Vercel fornece um domínio gratuito: `seu-projeto.vercel.app`. Você pode adicionar domínio customizado depois.

### P: Os dados ficam salvos onde?
**R:** No Supabase (PostgreSQL na cloud). O Vercel só hospeda a aplicação, não os dados.

---

## Configuração

### P: Onde consigo as chaves de API?
**R:**
- **Supabase**: [app.supabase.com](https://app.supabase.com) > seu projeto > Settings > API
- **Groq** (gratuito): [console.groq.com](https://console.groq.com) > API Keys
- **Gemini** (gratuito): [aistudio.google.com](https://aistudio.google.com) > Get API key
- **OpenAI** (pago): [platform.openai.com](https://platform.openai.com) > API keys

### P: Qual provedor de IA escolher?
**R:** Recomendamos **Groq**:
- ✅ Gratuito
- ✅ Muito rápido
- ✅ Generoso no limite (30 req/min)
- ✅ Modelos Llama 3.1

Alternativas: Gemini (gratuito, mais lento) ou OpenAI (pago, melhor qualidade).

### P: Posso usar mais de um provedor?
**R:** Sim! Configure múltiplas chaves e os usuários escolhem qual usar em Configurações.

### P: Como proteger minhas chaves de API?
**R:**
1. NUNCA commite arquivos `.env` no Git
2. Configure as chaves apenas no dashboard Vercel
3. Use `.gitignore` para excluir `.env*`
4. Revogue chaves expostas imediatamente

---

## Deploy

### P: Deploy via GitHub ou CLI?
**R:**
- **GitHub** (recomendado): Deploy automático a cada push, mais fácil
- **CLI**: Mais controle, ideal para testes

### P: Quanto tempo demora o primeiro deploy?
**R:** 2-5 minutos:
- Build: ~1-2 min
- Deploy: ~30 seg
- Propagação DNS: 1-2 min

### P: Como atualizar a aplicação?
**R:**
- **Com GitHub**: `git push` → deploy automático
- **Com CLI**: `npm run deploy:prod`

### P: Posso testar antes de colocar em produção?
**R:** Sim!
```bash
vercel  # Deploy de preview
```
Cada preview tem URL única para testar.

---

## Troubleshooting

### P: Build falha com "Module not found"
**R:**
1. Verifique se a dependência está em `dependencies` (não `devDependencies`)
2. Teste localmente: `npm run build`
3. Limpe o cache: `npm run clean && npm install`

### P: Site carrega mas IA não responde
**R:** Checklist:
- [ ] Chave de API configurada no Vercel?
- [ ] Variável tem o nome correto? (ex: `GROQ_API_KEY`)
- [ ] Fez redeploy após adicionar variáveis?
- [ ] Chave é válida? Teste em [console.groq.com](https://console.groq.com)

### P: Erro "Too many requests"
**R:** Rate limit atingido. Soluções:
1. Aguarde alguns minutos
2. Use outro provedor (adicione chave do Gemini)
3. Verifique se há loop infinito no código

### P: Login não funciona
**R:** Configure URLs no Supabase:
1. Dashboard Supabase > Authentication > URL Configuration
2. **Site URL**: `https://seu-app.vercel.app`
3. **Redirect URLs**: `https://seu-app.vercel.app/**`
4. Salve e teste novamente

### P: Erro "Function execution timed out"
**R:** Aumente o timeout no `vercel.json`:
```json
{
  "functions": {
    "dist/server.cjs": {
      "maxDuration": 60
    }
  }
}
```
Plano gratuito: max 10s. Plano Pro: max 60s.

### P: Upload de arquivos não funciona
**R:**
1. Verifique configuração do Storage no Supabase
2. Confirme que bucket "attachments" existe
3. Revise políticas RLS do bucket
4. URL do Vercel está nas allowed origins do Supabase?

---

## Performance

### P: Site está lento
**R:** Possíveis causas:
1. **Cold start**: primeira requisição é mais lenta (normal)
2. **Provider de IA lento**: troque Gemini por Groq
3. **Bundle grande**: veja warning do Vite sobre chunk size
4. **Rede**: teste sua conexão

### P: Como melhorar performance?
**R:**
1. Enable caching: `Cache-Control` headers
2. Otimize imagens: use formatos modernos (WebP)
3. Code splitting: dynamic imports
4. Use Vercel Edge Functions (avançado)

### P: Quanto de bandwidth consigo usar?
**R:** Plano gratuito: 100 GB/mês. Para maioria dos projetos é suficiente.

---

## Custos

### P: Vou ser cobrado por algo?
**R:** Depende do que usar:
- ✅ **Vercel Hobby**: 100% gratuito (uso pessoal)
- ✅ **Groq API**: gratuito (limites generosos)
- ✅ **Gemini API**: gratuito até 1500 requests/dia
- ⚠️ **OpenAI**: pago (≈$0.30 por 1M tokens com GPT-4o-mini)
- ⚠️ **Supabase**: gratuito até 500MB DB + 1GB storage

### P: Como monitorar custos?
**R:**
- **Vercel**: Dashboard > Usage
- **Supabase**: Dashboard > Usage
- **Groq**: [console.groq.com](https://console.groq.com) > Usage
- **OpenAI**: [platform.openai.com](https://platform.openai.com) > Usage

---

## Manutenção

### P: Como ver logs de erro?
**R:**
```bash
vercel logs --follow
```
Ou no dashboard: Deployments > [seu deploy] > Logs

### P: Como fazer rollback?
**R:**
1. Dashboard: Deployments > [deployment anterior] > Promote to Production
2. Ou CLI: `vercel rollback`

### P: Como adicionar colaboradores?
**R:** Dashboard > Settings > Members > Invite

### P: Como configurar alertas?
**R:** Integrações disponíveis:
- Slack
- Discord
- Email notifications
- Webhooks customizados

---

## Segurança

### P: Meu site é seguro?
**R:** Segurança incluída:
- ✅ HTTPS automático
- ✅ Headers de segurança (via `vercel.json`)
- ✅ DDoS protection
- ✅ Variáveis de ambiente criptografadas

### P: Como proteger rotas de API?
**R:** Já implementado:
- Rate limiting (express-rate-limit)
- Autenticação Supabase
- Validação de tokens

### P: Alguém pode ver minhas variáveis?
**R:** Não! Variáveis de ambiente:
- Criptografadas em repouso
- Não aparecem em logs
- Não são expostas ao cliente (exceto `VITE_*`)

---

## Suporte

### P: Onde consigo ajuda?
**R:**
- 📖 Documentação: [vercel.com/docs](https://vercel.com/docs)
- 💬 Discord Vercel: [vercel.com/discord](https://vercel.com/discord)
- 💬 Discord Supabase: [discord.supabase.com](https://discord.supabase.com)
- 🐛 Issues: GitHub do projeto
- 📧 Suporte Vercel: [vercel.com/support](https://vercel.com/support)

### P: Como reportar um bug?
**R:**
1. Colete logs: `vercel logs [deployment-url] > error.log`
2. Descreva o problema e passos para reproduzir
3. Abra issue no repositório ou contate suporte

---

## Próximos Passos

### P: Já fiz deploy. E agora?
**R:** Checklist pós-deploy:
- [ ] Teste todas as funcionalidades
- [ ] Configure domínio customizado (opcional)
- [ ] Configure Google Calendar (opcional)
- [ ] Revise políticas de segurança do Supabase
- [ ] Configure monitoring e alertas
- [ ] Faça backup das configurações
- [ ] Documente suas customizações

### P: Como adicionar domínio customizado?
**R:**
1. Vercel Dashboard > Settings > Domains
2. Adicione seu domínio
3. Configure DNS (A/CNAME records)
4. Aguarde propagação (~5-30 min)
5. HTTPS é configurado automaticamente!

---

**Não encontrou sua pergunta?** Consulte:
- [DEPLOY.md](./DEPLOY.md) - Guia completo
- [QUICKSTART_DEPLOY.md](./QUICKSTART_DEPLOY.md) - Guia rápido
- [DEPLOY_CHECKLIST.md](./DEPLOY_CHECKLIST.md) - Checklist
