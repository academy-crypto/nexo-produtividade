# 🚀 Deploy Rápido no Vercel - 5 Minutos

## Método 1: Deploy via GitHub (Mais Fácil) 

### 1️⃣ Preparar Repositório
```bash
git init
git add .
git commit -m "Initial commit - ready for Vercel"
git branch -M main
git remote add origin https://github.com/seu-usuario/seu-repo.git
git push -u origin main
```

### 2️⃣ Importar no Vercel
1. Acesse [vercel.com](https://vercel.com) e faça login
2. Clique em "Add New..." > "Project"
3. Selecione seu repositório do GitHub
4. Clique em "Import"

### 3️⃣ Configurar Variáveis de Ambiente
No wizard de importação, adicione:

**Supabase:**
```
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua_chave_anon
SUPABASE_SERVICE_ROLE_KEY=sua_service_role_key
```

**IA (escolha uma):**
```
GROQ_API_KEY=sua_chave_groq
```
ou
```
GEMINI_API_KEY=sua_chave_gemini
```

### 4️⃣ Deploy!
Clique em "Deploy" e aguarde 2-3 minutos.

---

## Método 2: Deploy via CLI (Para Desenvolvedores)

### 1️⃣ Instalar Vercel CLI
```bash
npm install -g vercel
```

### 2️⃣ Login
```bash
vercel login
```

### 3️⃣ Deploy
```bash
npm run build
vercel --prod
```

### 4️⃣ Adicionar Variáveis
```bash
vercel env add VITE_SUPABASE_URL
vercel env add VITE_SUPABASE_ANON_KEY
vercel env add SUPABASE_SERVICE_ROLE_KEY
vercel env add GROQ_API_KEY
```

Depois redeploy:
```bash
vercel --prod
```

---

## 📋 Variáveis Obrigatórias

| Variável | Onde Pegar | Obrigatória |
|----------|------------|-------------|
| `VITE_SUPABASE_URL` | Supabase Dashboard > Settings > API | ✅ Sim |
| `VITE_SUPABASE_ANON_KEY` | Supabase Dashboard > Settings > API | ✅ Sim |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase Dashboard > Settings > API | ✅ Sim |
| `GROQ_API_KEY` | [console.groq.com](https://console.groq.com) | 🟡 Uma das 3 |
| `GEMINI_API_KEY` | [aistudio.google.com](https://aistudio.google.com) | 🟡 Uma das 3 |
| `OPENAI_API_KEY` | [platform.openai.com](https://platform.openai.com) | 🟡 Uma das 3 |
| `VITE_GOOGLE_CLIENT_ID` | Google Cloud Console | ⚪ Opcional |

---

## ✅ Verificar se Funcionou

1. Abra a URL fornecida pelo Vercel
2. Teste o login
3. Teste o chat com IA
4. ✨ Sucesso!

---

## 🐛 Problemas Comuns

### Build falha
```bash
# Teste localmente primeiro
npm run clean
npm install
npm run build
```

### Site não carrega
- Verifique se todas as variáveis estão configuradas
- Cheque os logs: `vercel logs` ou no dashboard

### IA não responde
- Confirme que pelo menos uma API key está configurada
- Teste a key em: [console.groq.com](https://console.groq.com) ou [aistudio.google.com](https://aistudio.google.com)

### Login não funciona
1. Vá em Supabase > Authentication > URL Configuration
2. Adicione a URL do Vercel em "Site URL" e "Redirect URLs"

---

## 🔄 Atualizações Automáticas

Com GitHub integrado, cada push atualiza automaticamente:
```bash
git add .
git commit -m "Update feature"
git push
```

---

## 📚 Próximos Passos

- [ ] Adicionar domínio customizado
- [ ] Configurar Google Calendar (opcional)
- [ ] Revisar políticas de segurança do Supabase
- [ ] Configurar monitoring e alertas

---

## 🆘 Precisa de Ajuda?

- 📖 Guia completo: `DEPLOY.md`
- ✅ Checklist detalhado: `DEPLOY_CHECKLIST.md`
- 💬 [Vercel Discord](https://vercel.com/discord)
- 📘 [Documentação Vercel](https://vercel.com/docs)
