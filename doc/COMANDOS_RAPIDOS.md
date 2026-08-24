# ⚡ Comandos Rápidos - academy-crypto

## 🎯 Execute estes comandos na ordem

### 1️⃣ Verificar status atual (opcional)

```powershell
cd C:\Dev\Produtividade
npm run setup-git
```

---

### 2️⃣ Inicializar Git

```powershell
git init
```

---

### 3️⃣ Configurar conta academy-crypto (APENAS para este projeto)

⚠️ **Substitua o email pelo email da conta academy-crypto!**

```powershell
git config --local user.name "academy-crypto"
git config --local user.email "SEU-EMAIL-ACADEMY@exemplo.com"
```

---

### 4️⃣ Verificar configuração

```powershell
# Ver configuração DESTE projeto (academy-crypto)
git config --local --list

# Ver configuração GLOBAL (sua outra conta - não muda)
git config --global --list
```

---

### 5️⃣ Adicionar arquivos

```powershell
git add .
```

---

### 6️⃣ Ver o que será commitado (opcional)

```powershell
git status
```

---

### 7️⃣ Fazer o primeiro commit

```powershell
git commit -m "feat: initial commit - NEXO Produtividade ready for deploy"
```

---

### 8️⃣ Adicionar remote do GitHub

```powershell
git remote add origin https://github.com/academy-crypto/nexo-produtividade.git
git branch -M main
```

---

### 9️⃣ Verificar remote

```powershell
git remote -v
```

Deve mostrar:
```
origin  https://github.com/academy-crypto/nexo-produtividade.git (fetch)
origin  https://github.com/academy-crypto/nexo-produtividade.git (push)
```

---

## ⏸️ PARE AQUI!

Antes de fazer o push, você precisa:

### A) Criar o repositório no GitHub

1. **Login como academy-crypto**: https://github.com/login
2. **Criar novo repositório**: https://github.com/new
3. **Configurar:**
   - Repository name: `nexo-produtividade`
   - Description: `Aplicação de produtividade com assistente de IA`
   - Public ou Private (sua escolha)
   - ❌ **NÃO marque** "Add a README file"
   - ❌ **NÃO marque** "Add .gitignore"
   - ❌ **NÃO marque** "Choose a license"
4. **Clique:** "Create repository"

### B) Criar Personal Access Token

1. **Ainda logado como academy-crypto**
2. **Acesse:** https://github.com/settings/tokens/new
3. **Configurar:**
   - Note: `NEXO Produtividade Deploy`
   - Expiration: escolha (recomendo 90 days)
   - Select scopes: marque **`repo`** (acesso completo)
4. **Generate token**
5. **COPIE O TOKEN** ← Não vai aparecer de novo!

Exemplo de token:
```
ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

---

## ▶️ CONTINUE: Fazer Push

### 🔟 Push para o GitHub

```powershell
git push -u origin main
```

Quando pedir credenciais:
- **Username:** `academy-crypto`
- **Password:** Cole o token que você copiou acima (não a senha normal!)

✅ Feito! Verifique no GitHub: https://github.com/academy-crypto/nexo-produtividade

---

## 🎉 Próximo Passo: Vercel

Agora que o código está no GitHub, vá para o Vercel:

1. **Nova conta Vercel** (se necessário):
   - Use email diferente
   - Ou use: `seuemail+academy@gmail.com`
   - https://vercel.com/signup

2. **Conectar com GitHub**:
   - Settings → Connected Accounts
   - Connect GitHub
   - **Login como academy-crypto** quando pedir

3. **Importar projeto**:
   - Add New → Project
   - Selecione: `academy-crypto/nexo-produtividade`
   - Import

4. **Configurar variáveis de ambiente**:
   ```
   VITE_SUPABASE_URL = sua_url_supabase
   VITE_SUPABASE_ANON_KEY = sua_anon_key
   SUPABASE_SERVICE_ROLE_KEY = sua_service_key
   GROQ_API_KEY = sua_groq_key
   ```

5. **Deploy!**

---

## 📝 Para referência futura

```powershell
# Ver qual conta está neste projeto
git config user.name
git config user.email

# Ver conta global (outros projetos)
git config --global user.name
git config --global user.email

# Fazer push futuro
git add .
git commit -m "sua mensagem"
git push
```

---

## 🆘 Problemas?

### Erro: "remote origin already exists"
```powershell
git remote remove origin
git remote add origin https://github.com/academy-crypto/nexo-produtividade.git
```

### Erro: "Permission denied" ou "Authentication failed"
- Use o **token** como password, não sua senha do GitHub
- Certifique-se que está usando a conta **academy-crypto**

### Credential Manager usa conta errada
1. Windows → Buscar: "Credential Manager"
2. Windows Credentials
3. Encontre entradas do GitHub
4. Remova as antigas
5. Tente o push novamente

---

## 📖 Guias Completos

- **Múltiplas contas:** [DEPLOY_MULTIPLAS_CONTAS.md](./DEPLOY_MULTIPLAS_CONTAS.md)
- **Passo a passo completo:** [GITHUB_SETUP.md](./GITHUB_SETUP.md)
- **Deploy rápido:** [DEPLOY_AGORA.md](./DEPLOY_AGORA.md)

---

**✨ Boa sorte com o deploy!**
