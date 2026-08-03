# 🚀 Deploy no Vercel - NEXO Produtividade

## Pré-requisitos

1. Conta no [Vercel](https://vercel.com)
2. [Vercel CLI](https://vercel.com/cli) instalado (opcional, mas recomendado)
3. Projeto configurado no Supabase
4. Chaves de API configuradas (Groq, Gemini, ou OpenAI)

## Passos para Deploy

### 1. Instalar Vercel CLI (se ainda não tiver)

```bash
npm install -g vercel
```

### 2. Fazer Login no Vercel

```bash
vercel login
```

### 3. Build do Projeto

```bash
npm run build
```

Este comando irá:
- Compilar o frontend React com Vite
- Fazer bundle do servidor Express para `dist/server.cjs`

### 4. Configurar Variáveis de Ambiente no Vercel

Acesse o painel do Vercel e configure as seguintes variáveis de ambiente em **Settings > Environment Variables**:

#### ✅ Obrigatórias:

- `VITE_SUPABASE_URL` - URL do seu projeto Supabase
- `VITE_SUPABASE_ANON_KEY` - Chave pública (anon) do Supabase
- `SUPABASE_SERVICE_ROLE_KEY` - Chave de serviço do Supabase (para operações admin)

#### 🤖 API de IA (pelo menos uma):

- `GROQ_API_KEY` - Chave da API Groq (recomendado)
- `GEMINI_API_KEY` - Chave da API Google Gemini
- `OPENAI_API_KEY` - Chave da API OpenAI (opcional)

#### 📅 Opcional:

- `VITE_GOOGLE_CLIENT_ID` - Client ID do Google (para integração com Calendar)
- `NODE_ENV` - Defina como `production`

### 5. Deploy Automático (Recomendado)

#### Opção A: Via GitHub

1. Faça push do código para um repositório GitHub
2. Importe o projeto no Vercel através do dashboard
3. Configure as variáveis de ambiente
4. O Vercel fará deploy automático a cada push

#### Opção B: Via CLI

```bash
vercel
```

Siga as instruções interativas. Para deploy em produção:

```bash
vercel --prod
```

## 📝 Estrutura de Build

O projeto usa:
- **Frontend**: Vite + React (compilado para `dist/`)
- **Backend**: Express bundled com esbuild para `dist/server.cjs`
- **Serverless**: O servidor roda como Vercel Serverless Function

## 🔧 Configuração do vercel.json

O arquivo `vercel.json` já está configurado com:
- Build do servidor Node.js
- Roteamento de todas as requisições para o servidor Express
- Configuração de variáveis de ambiente

## ⚠️ Notas Importantes

1. **WebSocket**: A aplicação usa WebSocket para algumas funcionalidades. No Vercel, pode ser necessário ajustar o código para usar polling como fallback.

2. **Cold Starts**: Serverless functions podem ter "cold starts" - a primeira requisição após período de inatividade pode ser mais lenta.

3. **Limites**: Verifique os limites do plano Vercel:
   - Function execution time
   - Bundle size
   - Bandwidth

4. **Logs**: Acesse logs em tempo real em: `vercel logs [deployment-url]`

## 🐛 Troubleshooting

### Build falha

```bash
# Limpe o cache e tente novamente
npm run clean
npm install
npm run build
```

### Erro "Module not found"

Verifique se todas as dependências estão listadas em `dependencies` (não `devDependencies`) no `package.json`.

### Variáveis de ambiente não carregam

1. Certifique-se de que estão definidas no painel Vercel
2. Prefixe com `VITE_` para variáveis acessíveis no frontend
3. Faça redeploy após alterar variáveis

### Timeout em requests

Ajuste o timeout das funções no `vercel.json`:

```json
{
  "functions": {
    "dist/server.cjs": {
      "maxDuration": 30
    }
  }
}
```

## 🔄 Atualizações

Para fazer deploy de uma nova versão:

```bash
git push origin main  # Se usando GitHub integration
# ou
vercel --prod  # Se usando CLI
```

## 📚 Recursos

- [Documentação Vercel](https://vercel.com/docs)
- [Vercel Serverless Functions](https://vercel.com/docs/functions/serverless-functions)
- [Environment Variables](https://vercel.com/docs/environment-variables)
