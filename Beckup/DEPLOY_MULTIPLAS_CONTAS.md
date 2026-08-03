# 🔀 Deploy com Múltiplas Contas GitHub/Vercel

Guia para configurar este projeto com uma **segunda conta** do GitHub e Vercel.

## 📋 Sua Situação

- ✅ Já tem Git configurado (outra conta)
- ✅ Já tem conta Vercel (limite de projetos)
- 🎯 Precisa usar: **academy-crypto** (nova conta)
- 📍 URL: https://github.com/academy-crypto

---

## Estratégia: Configuração Local por Projeto

Vamos configurar o Git **apenas para este projeto** sem afetar sua configuração global.

---

## Parte 1️⃣: Inicializar Git com Conta Específica (2 min)

### Passo 1: Inicializar repositório

```bash
cd C:\Dev\Produtividade
git init
```

### Passo 2: Configurar conta APENAS para este projeto

```bash
# Configure o email da conta academy-crypto (IMPORTANTE!)
git config --local user.name "academy-crypto"
git config --local user.email "email-da-conta-academy-crypto@exemplo.com"
```

⚠️ **Importante:** Use o email associado à conta **academy-crypto** no GitHub!

### Passo 3: Verificar configuração

```bash
# Ver configuração deste projeto
git config --local --list

# Ver configuração global (sua outra conta - não será afetada)
git config --global --list
```

✅ Agora este projeto usa a conta **academy-crypto** e seus outros projetos continuam com a conta original!

---

## Parte 2️⃣: Preparar para Push (1 min)

### Passo 1: Adicionar arquivos

```bash
git add .
```

### Passo 2: Verificar o que será commitado

```bash
git status
```

### Passo 3: Fazer o primeiro commit

```bash
git commit -m "feat: initial commit - NEXO Produtividade"
```

---

## Parte 3️⃣: Criar Repositório no GitHub (academy-crypto) (2 min)

### Opção A: Via Browser (Mais Fácil)

1. **Login** como **academy-crypto**: https://github.com/login
2. **Criar repo**: https://github.com/new
3. **Configurar:**
   - Repository name: `nexo-produtividade`
   - Description: `Aplicação de produtividade com IA`
   - Public ou Private
   - ❌ **NÃO marque** nenhuma checkbox

4. **Criar**: Clique em "Create repository"

5. **Copiar URL**: 
   ```
   https://github.com/academy-crypto/nexo-produtividade.git
   ```

### Opção B: Via GitHub CLI (se tiver instalado)

```bash
# Login com academy-crypto
gh auth login

# Criar repositório
gh repo create nexo-produtividade --public --source=. --remote=origin --push
```

---

## Parte 4️⃣: Conectar e Fazer Push (2 min)

### Passo 1: Adicionar remote

```bash
git remote add origin https://github.com/academy-crypto/nexo-produtividade.git
```

### Passo 2: Verificar

```bash
git remote -v
```

Deve mostrar:
```
origin  https://github.com/academy-crypto/nexo-produtividade.git (fetch)
origin  https://github.com/academy-crypto/nexo-produtividade.git (push)
```

### Passo 3: Push para GitHub

```bash
git branch -M main
git push -u origin main
```

### 🔑 Autenticação

Quando pedir credenciais:
- **Username:** `academy-crypto`
- **Password:** Use um **Personal Access Token** (não senha!)

#### Como criar Token para academy-crypto:

1. Login como **academy-crypto**
2. https://github.com/settings/tokens/new
3. **Note:** "NEXO Produtividade Deploy"
4. **Expiration:** Escolha a duração
5. **Scopes:** Marque apenas `repo` (acesso completo aos repositórios)
6. **Generate token**
7. **COPIE O TOKEN** (não vai aparecer de novo!)
8. Use como password no git push

---

## Parte 5️⃣: Criar Nova Conta Vercel (3 min)

### Por que nova conta?

Vercel Hobby (gratuito) tem limite de projetos. Solução: criar conta com email diferente.

### Passo 1: Preparar email

Opções:
- Email diferente (se tiver)
- Gmail com + : `seuemail+academy@gmail.com` (vai para mesma caixa)
- Email temporário: https://temp-mail.org

### Passo 2: Criar conta Vercel

1. **Acesse:** https://vercel.com/signup
2. **NÃO** clique em "Continue with GitHub" ainda!
3. Clique em **"Continue with Email"**
4. Digite o email novo
5. Verifique o email e crie senha

### Passo 3: Conectar com GitHub (academy-crypto)

1. No dashboard Vercel (já logado com nova conta)
2. Settings → Connected Accounts
3. Click "Connect" no GitHub
4. **Importante:** Faça login como **academy-crypto** quando pedir
5. Autorize o Vercel

---

## Parte 6️⃣: Deploy no Vercel (3 min)

### Passo 1: Importar Projeto

1. Dashboard Vercel → **"Add New..."** → **"Project"**
2. Encontre: **`academy-crypto/nexo-produtividade`**
3. Click **"Import"**

### Passo 2: Configurar Variáveis de Ambiente

Adicione uma por uma:

**Supabase:**
```
VITE_SUPABASE_URL = sua_url
VITE_SUPABASE_ANON_KEY = sua_anon_key
SUPABASE_SERVICE_ROLE_KEY = sua_service_key
```

**Groq (ou outra IA):**
```
GROQ_API_KEY = sua_groq_key
```

### Passo 3: Deploy

Click **"Deploy"**

⏱️ Aguarde 2-3 minutos...

### Passo 4: Pegar a URL

Quando terminar, copie a URL (ex: `https://nexo-produtividade-xyz.vercel.app`)

---

## Parte 7️⃣: Configurar Supabase (1 min)

1. https://app.supabase.com → seu projeto
2. **Authentication → URL Configuration**
3. Adicione:
   - **Site URL:** `https://nexo-produtividade-xyz.vercel.app`
   - **Redirect URLs:** `https://nexo-produtividade-xyz.vercel.app/**`
4. **Save**

---

## 🔄 Gerenciar Múltiplas Contas no Futuro

### Comandos Úteis

```bash
# Ver qual conta está configurada NESTE projeto
cd C:\Dev\Produtividade
git config user.name
git config user.email

# Ver conta global (seus outros projetos)
git config --global user.name
git config --global user.email

# Trocar conta de um projeto específico
git config --local user.email "outro-email@exemplo.com"

# Ver todos os remotes
git remote -v

# Trocar remote se necessário
git remote set-url origin https://github.com/NOVA-CONTA/repo.git
```

### Credenciais no Windows

O Windows pode salvar credenciais do Git. Se tiver problema de autenticação:

```bash
# Ver credenciais salvas
cmdkey /list | findstr git

# Remover credencial específica
cmdkey /delete:git:https://github.com

# Ou use o Credential Manager
# Windows → Credential Manager → Windows Credentials → Generic Credentials
```

---

## 🎯 Resumo do Fluxo

```
1. Git local (config --local) → academy-crypto
   ↓
2. Commit código
   ↓
3. Push → github.com/academy-crypto/nexo-produtividade
   ↓
4. Nova conta Vercel (email diferente)
   ↓
5. Conectar Vercel com GitHub (academy-crypto)
   ↓
6. Import projeto → Deploy
   ↓
7. ✨ ONLINE!
```

---

## ✅ Checklist

- [ ] Git init no projeto
- [ ] Configuração local (user.name e user.email) com academy-crypto
- [ ] Primeiro commit
- [ ] Repositório criado no GitHub como academy-crypto
- [ ] Token criado para academy-crypto
- [ ] Push realizado (com token)
- [ ] Nova conta Vercel criada (email diferente)
- [ ] Vercel conectado ao GitHub (academy-crypto)
- [ ] Projeto importado no Vercel
- [ ] Variáveis de ambiente configuradas
- [ ] Deploy realizado
- [ ] URLs configuradas no Supabase
- [ ] Site testado

---

## 🐛 Troubleshooting

### "Permission denied" ao fazer push
→ Confirme que está usando o token da conta **academy-crypto**

### Vercel não vê o repositório
→ Desconecte e reconecte o GitHub no Vercel, fazendo login como **academy-crypto**

### Git usa conta errada
→ Verifique: `git config --local user.email`
→ Corrija: `git config --local user.email "email-correto@exemplo.com"`

### Credential Manager usa conta errada
→ Remova credenciais antigas: Windows → Credential Manager → remova entradas do GitHub

---

## 📝 Script Completo (Copie e Cole)

```bash
# 1. Inicializar e configurar
cd C:\Dev\Produtividade
git init
git config --local user.name "academy-crypto"
git config --local user.email "SEU-EMAIL-ACADEMY@exemplo.com"

# 2. Primeiro commit
git add .
git commit -m "feat: initial commit - NEXO Produtividade"

# 3. Conectar ao GitHub
git remote add origin https://github.com/academy-crypto/nexo-produtividade.git
git branch -M main

# 4. Push (vai pedir token)
git push -u origin main
```

Depois disso, vá para o Vercel e importe o projeto!

---

## 🎉 Pronto!

Agora você tem:
- ✅ Projeto com conta academy-crypto
- ✅ Seus outros projetos não foram afetados
- ✅ Deploy independente no Vercel

**Atualizações futuras:**
```bash
cd C:\Dev\Produtividade
git add .
git commit -m "sua mensagem"
git push
```

Vercel faz deploy automático! 🚀
