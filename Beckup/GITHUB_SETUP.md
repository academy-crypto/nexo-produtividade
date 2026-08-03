# 🐙 Configurar GitHub e Fazer Deploy no Vercel

Este guia mostra como criar um repositório no GitHub e conectá-lo ao Vercel para deploy automático.

## 📋 Pré-requisitos

- [ ] Conta no GitHub ([criar aqui](https://github.com/signup))
- [ ] Git instalado no seu computador
- [ ] Código do projeto pronto (já está!)

---

## Parte 1️⃣: Configurar Git Localmente

### Passo 1: Verificar se Git está instalado

```bash
git --version
```

Se não estiver instalado, baixe em: https://git-scm.com/downloads

### Passo 2: Configurar seu nome e email (primeira vez apenas)

```bash
git config --global user.name "Seu Nome"
git config --global user.email "seu-email@exemplo.com"
```

### Passo 3: Inicializar repositório Git local

```bash
# Na pasta do projeto (C:\Dev\Produtividade)
git init
```

### Passo 4: Verificar o que será commitado

```bash
git status
```

Você deve ver todos os arquivos em vermelho (não rastreados).

### Passo 5: Adicionar arquivos ao Git

```bash
# Adiciona todos os arquivos
git add .

# Verificar novamente
git status
```

Agora os arquivos devem estar em verde (prontos para commit).

### Passo 6: Fazer o primeiro commit

```bash
git commit -m "feat: initial commit - NEXO Produtividade ready for Vercel"
```

✅ **Pronto!** Seu repositório local está configurado.

---

## Parte 2️⃣: Criar Repositório no GitHub

### Passo 1: Acessar GitHub

1. Vá em [github.com](https://github.com)
2. Faça login na sua conta
3. Clique no **+** (canto superior direito)
4. Selecione **"New repository"**

### Passo 2: Configurar o repositório

**Preencha os campos:**

| Campo | Valor Sugerido |
|-------|----------------|
| **Repository name** | `nexo-produtividade` |
| **Description** | "Aplicação de produtividade pessoal com assistente de IA - NEXO" |
| **Public/Private** | Escolha conforme preferir |
| ⚠️ **NÃO marque** | "Add a README file" |
| ⚠️ **NÃO marque** | "Add .gitignore" |
| ⚠️ **NÃO marque** | "Choose a license" |

**Por quê não marcar?** Porque já temos esses arquivos no projeto!

### Passo 3: Criar o repositório

Clique no botão verde **"Create repository"**

### Passo 4: Copiar a URL do repositório

O GitHub mostrará uma tela com comandos. Você verá algo como:

```
https://github.com/seu-usuario/nexo-produtividade.git
```

**Copie essa URL!** Vamos usá-la no próximo passo.

---

## Parte 3️⃣: Conectar Local ao GitHub

### Passo 1: Adicionar o remote (no terminal, na pasta do projeto)

```bash
# Substitua SEU-USUARIO pelo seu usuário do GitHub
git remote add origin https://github.com/SEU-USUARIO/nexo-produtividade.git
```

### Passo 2: Verificar se foi adicionado

```bash
git remote -v
```

Deve mostrar:
```
origin  https://github.com/SEU-USUARIO/nexo-produtividade.git (fetch)
origin  https://github.com/SEU-USUARIO/nexo-produtividade.git (push)
```

### Passo 3: Renomear branch para 'main' (se necessário)

```bash
git branch -M main
```

### Passo 4: Fazer o primeiro push

```bash
git push -u origin main
```

**Primeira vez?** O Git pode pedir seu usuário e senha do GitHub.

⚠️ **Importante:** GitHub não aceita mais senha normal. Você precisa de um **Personal Access Token**.

#### Como criar um Token:

1. GitHub → Settings (seu perfil)
2. Developer settings (no final da barra lateral)
3. Personal access tokens → Tokens (classic)
4. Generate new token (classic)
5. Marque: `repo` (acesso completo)
6. Generate token
7. **Copie o token** (não vai aparecer de novo!)
8. Use o token como senha quando o Git pedir

### Passo 5: Verificar no GitHub

Acesse: `https://github.com/SEU-USUARIO/nexo-produtividade`

✅ Você deve ver todos os arquivos do projeto!

---

## Parte 4️⃣: Conectar GitHub ao Vercel

### Passo 1: Acessar Vercel

1. Vá em [vercel.com](https://vercel.com)
2. Clique em **"Sign Up"** ou **"Login"**
3. Escolha **"Continue with GitHub"**
4. Autorize o Vercel a acessar sua conta GitHub

### Passo 2: Importar o Projeto

1. No dashboard do Vercel, clique em **"Add New..."**
2. Selecione **"Project"**
3. Você verá uma lista dos seus repositórios do GitHub
4. Encontre **`nexo-produtividade`**
5. Clique em **"Import"**

### Passo 3: Configurar o Projeto

**Build & Development Settings:**
- Framework Preset: `Other` (deixe como está)
- Build Command: `npm run build` (já detecta automaticamente)
- Output Directory: `dist` (já detecta automaticamente)
- Install Command: `npm install` (já detecta automaticamente)

✅ Não precisa mudar nada aqui!

### Passo 4: Adicionar Variáveis de Ambiente

Clique em **"Environment Variables"** e adicione:

#### Supabase (Obrigatório)

| Name | Value |
|------|-------|
| `VITE_SUPABASE_URL` | `https://seu-projeto.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | `sua_chave_anon` |
| `SUPABASE_SERVICE_ROLE_KEY` | `sua_service_role_key` |

#### IA (Pelo menos uma)

| Name | Value |
|------|-------|
| `GROQ_API_KEY` | `sua_chave_groq` |

Ou:

| Name | Value |
|------|-------|
| `GEMINI_API_KEY` | `sua_chave_gemini` |

#### Opcional

| Name | Value |
|------|-------|
| `VITE_GOOGLE_CLIENT_ID` | `seu_client_id` (se usar Google Calendar) |

### Passo 5: Deploy!

Clique no botão **"Deploy"**

🎉 O Vercel vai:
1. Clonar seu repositório
2. Instalar dependências
3. Fazer o build
4. Fazer deploy

Aguarde 2-3 minutos...

### Passo 6: Acessar sua aplicação

Quando terminar, você verá:
```
🎉 Congratulations!
```

Clique em **"Visit"** para ver seu site no ar!

URL será algo como: `https://nexo-produtividade.vercel.app`

---

## Parte 5️⃣: Configurar Supabase

Agora que seu site está no ar, configure o Supabase para aceitar requests dele:

1. Acesse [app.supabase.com](https://app.supabase.com)
2. Selecione seu projeto
3. Vá em **Authentication → URL Configuration**
4. Adicione:
   - **Site URL**: `https://seu-projeto.vercel.app`
   - **Redirect URLs**: `https://seu-projeto.vercel.app/**`
5. Clique em **Save**

---

## 🔄 Deploy Automático (de agora em diante)

Cada vez que você fizer push para o GitHub, o Vercel faz deploy automaticamente!

```bash
# 1. Fazer mudanças no código
# 2. Commitar
git add .
git commit -m "feat: nova funcionalidade"

# 3. Fazer push
git push origin main

# 4. Vercel detecta e faz deploy automaticamente! 🎉
```

Você pode acompanhar o progresso no dashboard do Vercel.

---

## 📊 Resumo dos Comandos

```bash
# Configurar Git (primeira vez)
git config --global user.name "Seu Nome"
git config --global user.email "seu-email@exemplo.com"

# Inicializar repositório
git init
git add .
git commit -m "feat: initial commit"

# Conectar ao GitHub
git remote add origin https://github.com/SEU-USUARIO/nexo-produtividade.git
git branch -M main
git push -u origin main

# Atualizações futuras
git add .
git commit -m "sua mensagem"
git push
```

---

## 🐛 Problemas Comuns

### Erro: "remote origin already exists"
```bash
# Remover e adicionar novamente
git remote remove origin
git remote add origin https://github.com/SEU-USUARIO/nexo-produtividade.git
```

### Erro: "Permission denied"
- Use Personal Access Token em vez de senha
- Veja instruções na Parte 3, Passo 4

### Erro: "failed to push some refs"
```bash
# Puxar mudanças primeiro
git pull origin main --rebase
git push origin main
```

### Build falha no Vercel
1. Verifique os logs no Vercel
2. Teste localmente: `npm run build`
3. Certifique-se que todas as variáveis de ambiente estão configuradas

### Site carrega mas login não funciona
- Adicione a URL do Vercel no Supabase (Parte 5)

---

## ✅ Checklist Completo

- [ ] Git instalado e configurado
- [ ] Repositório local inicializado
- [ ] Primeiro commit feito
- [ ] Repositório criado no GitHub
- [ ] Código enviado para o GitHub (push)
- [ ] Conta criada no Vercel
- [ ] Vercel conectado ao GitHub
- [ ] Projeto importado no Vercel
- [ ] Variáveis de ambiente configuradas
- [ ] Deploy realizado com sucesso
- [ ] Site acessível
- [ ] URLs configuradas no Supabase
- [ ] Login testado e funcionando
- [ ] IA testada e respondendo

---

## 🎓 Próximos Passos

Após deploy bem-sucedido:

1. ✅ Teste todas as funcionalidades
2. 🌐 Configure domínio customizado (opcional)
3. 📊 Configure monitoring no Vercel
4. 🔒 Revise segurança do Supabase (RLS)
5. 📱 Teste em dispositivos móveis

---

## 🆘 Precisa de Ajuda?

- 📘 [Documentação Git](https://git-scm.com/doc)
- 🐙 [GitHub Guides](https://guides.github.com)
- ⚡ [Documentação Vercel](https://vercel.com/docs)
- 💬 [Vercel Discord](https://vercel.com/discord)

---

**Boa sorte com seu deploy!** 🚀
