# 🚀 DEPLOY AGORA - Passo a Passo Rápido

Siga esta sequência exata de comandos para fazer deploy em menos de 10 minutos.

## 🎯 O que vamos fazer

```
Git Local → GitHub → Vercel → ✨ Online!
```

---

## Etapa 1️⃣: Configurar Git (2 minutos)

### Verificar status atual

```bash
npm run setup-git
```

### Se Git não estiver configurado, execute:

```bash
# Configure com SEU nome e email
git config --global user.name "Seu Nome Completo"
git config --global user.email "seu-email@exemplo.com"
```

---

## Etapa 2️⃣: Criar Repositório Local (1 minuto)

```bash
# Inicializar Git
git init

# Adicionar todos os arquivos
git add .

# Fazer o primeiro commit
git commit -m "feat: initial commit - NEXO Produtividade ready for deploy"
```

✅ **Checkpoint:** Execute `git status` - deve dizer "nothing to commit, working tree clean"

---

## Etapa 3️⃣: Criar Repositório no GitHub (2 minutos)

### No Browser:

1. **Acesse:** https://github.com/new

2. **Preencha:**
   - Repository name: `nexo-produtividade`
   - Description: `Aplicação de produtividade com IA`
   - Public ou Private: (sua escolha)
   - ❌ **NÃO marque** nenhuma checkbox (README, .gitignore, license)

3. **Clique em:** "Create repository"

4. **Copie a URL** que aparece (algo como):
   ```
   https://github.com/SEU-USUARIO/nexo-produtividade.git
   ```

---

## Etapa 4️⃣: Conectar Local ao GitHub (1 minuto)

```bash
# Substitua SEU-USUARIO pelo seu usuário do GitHub
git remote add origin https://github.com/SEU-USUARIO/nexo-produtividade.git

# Renomear branch para main
git branch -M main

# Fazer push (enviar código para o GitHub)
git push -u origin main
```

**Se pedir senha:** Use um Personal Access Token do GitHub, não sua senha!
- Crie em: https://github.com/settings/tokens
- Marque: `repo` (acesso completo)
- Copie o token e use como senha

✅ **Checkpoint:** Acesse `https://github.com/SEU-USUARIO/nexo-produtividade` - deve ver todos os arquivos!

---

## Etapa 5️⃣: Preparar Chaves de API (3 minutos)

### Você precisa de:

#### 🔑 Supabase (3 chaves)

1. Acesse: https://app.supabase.com
2. Selecione seu projeto (ou crie um)
3. Vá em: Settings → API
4. Copie:
   - `URL` → será `VITE_SUPABASE_URL`
   - `anon public` → será `VITE_SUPABASE_ANON_KEY`
   - `service_role` → será `SUPABASE_SERVICE_ROLE_KEY`

#### 🤖 IA - Groq (1 chave - RECOMENDADO)

1. Acesse: https://console.groq.com
2. Crie conta (gratuito)
3. Vá em: API Keys
4. Crie uma nova key
5. Copie → será `GROQ_API_KEY`

**Alternativas:**
- Gemini: https://aistudio.google.com (gratuito)
- OpenAI: https://platform.openai.com (pago)

**Salve essas chaves** em um lugar seguro (vamos usar no próximo passo)

---

## Etapa 6️⃣: Deploy no Vercel (3 minutos)

### 1. Acessar Vercel

- **URL:** https://vercel.com
- **Login:** Clique em "Continue with GitHub"
- **Autorize:** Permita Vercel acessar sua conta GitHub

### 2. Importar Projeto

1. Clique em: **"Add New..."** → **"Project"**
2. Encontre: **`nexo-produtividade`** na lista
3. Clique em: **"Import"**

### 3. Configurar Build (já está certo, só confirme)

- Build Command: `npm run build` ✅
- Output Directory: `dist` ✅
- Install Command: `npm install` ✅

### 4. Adicionar Variáveis de Ambiente

Clique em **"Environment Variables"** e adicione UMA POR UMA:

#### Supabase:

```
Name: VITE_SUPABASE_URL
Value: [cole a URL do Supabase]
```

```
Name: VITE_SUPABASE_ANON_KEY
Value: [cole a anon key do Supabase]
```

```
Name: SUPABASE_SERVICE_ROLE_KEY
Value: [cole a service role key do Supabase]
```

#### Groq:

```
Name: GROQ_API_KEY
Value: [cole a API key do Groq]
```

### 5. Deploy!

Clique no botão azul: **"Deploy"**

⏱️ Aguarde 2-3 minutos...

---

## Etapa 7️⃣: Configurar Supabase para o Vercel (1 minuto)

Quando o deploy terminar, você verá a URL do seu site (ex: `https://nexo-produtividade.vercel.app`)

### Configure no Supabase:

1. Volte em: https://app.supabase.com
2. Seu projeto → **Authentication** → **URL Configuration**
3. Adicione:
   - **Site URL:** `https://seu-projeto.vercel.app`
   - **Redirect URLs:** `https://seu-projeto.vercel.app/**`
4. **Save**

---

## ✅ PRONTO! Teste Agora

1. Acesse a URL do Vercel
2. Crie uma conta
3. Faça login
4. Teste o chat com IA
5. 🎉 **Funcionou!**

---

## 🔄 Atualizações Futuras (super fácil)

Agora, sempre que quiser atualizar o site:

```bash
# 1. Faça suas mudanças no código

# 2. Commit
git add .
git commit -m "feat: descrição da mudança"

# 3. Push
git push

# 4. Vercel atualiza AUTOMATICAMENTE em 2 minutos! 🎉
```

---

## 📊 Checklist Completo

- [ ] Git configurado (nome e email)
- [ ] Repositório local criado
- [ ] Primeiro commit feito
- [ ] Repositório criado no GitHub
- [ ] Push para GitHub realizado
- [ ] Chaves de API coletadas (Supabase + Groq)
- [ ] Conta criada no Vercel
- [ ] Vercel conectado ao GitHub
- [ ] Projeto importado
- [ ] Variáveis de ambiente configuradas
- [ ] Deploy realizado
- [ ] URLs configuradas no Supabase
- [ ] Site testado e funcionando

---

## 🆘 Problemas?

### Git pede senha mas não aceita
→ Use Personal Access Token: https://github.com/settings/tokens

### Build falha no Vercel
→ Verifique os logs no Vercel, pode ser variável faltando

### Login não funciona
→ Confirme que configurou as URLs no Supabase (Etapa 7)

### IA não responde
→ Confirme que adicionou GROQ_API_KEY ou GEMINI_API_KEY

---

## 📚 Precisa de Mais Detalhes?

- **Guia completo passo a passo:** [GITHUB_SETUP.md](./GITHUB_SETUP.md)
- **Perguntas frequentes:** [DEPLOY_FAQ.md](./DEPLOY_FAQ.md)
- **Troubleshooting:** [DEPLOY.md](./DEPLOY.md)

---

```
╔══════════════════════════════════════════════════════════════╗
║                                                              ║
║                 🎉 BOA SORTE COM O DEPLOY! 🚀                ║
║                                                              ║
║            Seu app estará online em poucos minutos          ║
║                                                              ║
╚══════════════════════════════════════════════════════════════╝
```
