# 🛠️ Scripts de Deploy

Esta pasta contém scripts auxiliares para facilitar o processo de deploy.

## 📄 Scripts Disponíveis

### `verify-deploy.cjs`

Script de verificação pré-deploy que valida se a aplicação está pronta para ir para produção.

**Como usar:**
```bash
npm run verify-deploy
```

**O que verifica:**
- ✅ Arquivos essenciais existem (package.json, server.ts, vercel.json, etc.)
- ✅ Scripts de build e start estão configurados
- ✅ Dependências necessárias estão instaladas
- ✅ Configuração do Vercel está correta
- ✅ .gitignore está configurado adequadamente
- ✅ Arquivos .env não estão sendo rastreados pelo Git
- ✅ Documentação de deploy está disponível

**Saída:**

```
✓ Tudo pronto para deploy!
```

ou

```
✗ Encontrados erros que devem ser corrigidos
```

**Exit codes:**
- `0` - Tudo OK (pode fazer deploy)
- `1` - Erros encontrados (corrija antes de fazer deploy)

---

## 🔧 Adicionando Novos Scripts

Para adicionar um novo script:

1. Crie o arquivo na pasta `scripts/`
2. Use extensão `.cjs` (CommonJS) devido ao `"type": "module"` no package.json
3. Adicione o script em `package.json`:

```json
{
  "scripts": {
    "seu-script": "node scripts/seu-script.cjs"
  }
}
```

### Template de Script

```javascript
#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// Seu código aqui

// Exit codes
// 0 - sucesso
// 1 - erro
process.exit(0);
```

---

## 🎯 Casos de Uso

### Antes do primeiro deploy
```bash
npm run verify-deploy
```

### Antes de cada deploy
```bash
npm run verify-deploy && npm run build
```

### Em CI/CD
```yaml
- name: Verify deployment readiness
  run: npm run verify-deploy
  
- name: Build
  run: npm run build
```

---

## 📝 Notas

- Todos os scripts devem usar extensão `.cjs` para compatibilidade com ES modules
- Scripts devem retornar exit code apropriado para uso em pipelines
- Use cores ANSI para melhor legibilidade no terminal
- Sempre valide inputs e trate erros adequadamente

---

## 🐛 Troubleshooting

### "require is not defined"
→ Use extensão `.cjs` em vez de `.js`

### Script não executa
→ Verifique se está listado em `package.json` scripts

### Permissões negadas (Linux/Mac)
```bash
chmod +x scripts/*.cjs
```

---

Para mais informações sobre deploy, consulte os guias na raiz do projeto.
