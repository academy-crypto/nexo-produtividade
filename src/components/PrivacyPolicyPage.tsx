/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Target, Shield, ArrowLeft } from 'lucide-react';

const PRIVACY_POLICY_CONTENT = `
# Política de Privacidade

**Última atualização:** [DATA]

## 1. Introdução

O Organiza Hub ("nós", "nosso" ou "aplicação") está comprometido com a proteção da sua privacidade. Esta Política de Privacidade descreve como coletamos, usamos, armazenamos e protegemos suas informações pessoais quando você utiliza nossa plataforma de produtividade.

## 2. Informações que Coletamos

### 2.1. Informações fornecidas por você
- **Dados de Cadastro:** Nome, endereço de e-mail e senha (criptografada) ao criar uma conta.
- **Dados de Perfil:** Nome de exibição e preferências de uso configuradas na plataforma.
- **Dados de Produtividade:** Tarefas, metas, hábitos, notas, planejamentos e revisões que você registra voluntariamente.

### 2.2. Informações coletadas automaticamente
- **Dados de Uso:** Interações com a plataforma, incluindo páginas acessadas e recursos utilizados.
- **Dados de Dispositivo:** Tipo de navegador, sistema operacional e informações técnicas para otimização da experiência.

### 2.3. Dados de Autenticação Google
Quando você opta por fazer login com sua conta Google, recebemos informações básicas de perfil (nome e e-mail) fornecidas pelo Google OAuth.

## 3. Como Usamos suas Informações

Utilizamos os dados coletados para as seguintes finalidades:

- **Fornecimento do Serviço:** Permitir que você crie, organize e gerencie suas tarefas, metas e hábitos.
- **Personalização:** Adaptar a experiência do usuário conforme suas preferências.
- **Integrações:** Sincronizar tarefas com o Google Calendar, mediante sua autorização explícita.
- **Assistente de IA:** Fornecer funcionalidades de inteligência artificial para sugestões e análises de produtividade.
- **Segurança:** Proteger sua conta contra acessos não autorizados e atividades fraudulentas.
- **Comunicação:** Enviar notificações essenciais sobre o serviço e alterações relevantes.

## 4. Armazenamento e Segurança

- **Banco de Dados:** Seus dados são armazenados no Supabase, com criptografia em trânsito (TLS) e em repouso.
- **Row-Level Security (RLS):** Implementamos políticas de segurança no nível de linha no PostgreSQL, garantindo que cada usuário acesse apenas seus próprios dados.
- **Retenção de Dados:** Mantemos seus dados enquanto sua conta estiver ativa. Após a exclusão da conta, os dados são removidos permanentemente em até 30 dias.

## 5. Compartilhamento de Dados

**Não vendemos, alugamos ou compartilhamos seus dados pessoais com terceiros.**

As únicas exceções são:
- **Serviços de Infraestrutura:** Supabase (banco de dados), Google Cloud (OAuth) e Railway (hospedagem), estritamente para operação do serviço.
- **Obrigações Legais:** Quando exigido por lei ou ordem judicial válida.

## 6. Seus Direitos (LGPD)

De acordo com a Lei Geral de Proteção de Dados (LGPD), você tem direito a:

- **Acesso:** Solicitar uma cópia completa dos seus dados armazenados.
- **Correção:** Corrigir dados incompletos, inexatos ou desatualizados.
- **Exclusão:** Solicitar a exclusão definitiva de todos os seus dados.
- **Portabilidade:** Transferir seus dados para outro serviço.
- **Revogação de Consentimento:** Retirar autorizações concedidas anteriormente.

Para exercer seus direitos, entre em contato pelo e-mail: [EMAIL DE CONTATO]

## 7. Cookies e Tecnologias Similares

O Organiza Hub utiliza cookies essenciais para:
- Manter sua sessão de autenticação ativa.
- Armazenar preferências de tema (claro/escuro) e layout localmente.

Não utilizamos cookies de rastreamento publicitário ou de terceiros.

## 8. Contato

Se você tiver dúvidas sobre esta Política de Privacidade ou sobre o tratamento dos seus dados, entre em contato:

**E-mail:** [EMAIL DE CONTATO]

---

© ${new Date().getFullYear()} Organiza Hub. Todos os direitos reservados.
`;

export default function PrivacyPolicyPage() {
  const handleGoBack = () => {
    window.history.back();
    setTimeout(() => {
      if (window.location.pathname.includes('privacy-policy') || window.location.pathname.includes('politica-privacidade')) {
        window.location.href = '/';
      }
    }, 300);
  };

  return (
    <div className="min-h-screen bg-[#07070d] text-zinc-100 font-sans selection:bg-indigo-500 selection:text-white">
      <div
        className="fixed inset-0 pointer-events-none opacity-15"
        style={{
          backgroundImage: `radial-gradient(circle at 50% 20%, rgba(99, 102, 241, 0.2), transparent 60%), 
                            radial-gradient(circle at 80% 80%, rgba(168, 85, 247, 0.1), transparent 60%)`,
        }}
      />

      <header className="sticky top-0 z-50 bg-[#07070d]/90 backdrop-blur-md border-b border-zinc-800/80">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center shadow-sm">
              <Target className="w-4.5 h-4.5 text-white" />
            </div>
            <span className="text-sm font-semibold text-zinc-200 font-syne">Organiza Hub</span>
          </div>
          <button
            onClick={handleGoBack}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-400 hover:text-zinc-200 bg-zinc-800/50 hover:bg-zinc-800 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Voltar
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10 md:py-14">
        <div className="bg-[#11111a] border border-zinc-800/80 rounded-xl p-6 sm:p-10 shadow-lg">
          <article className="prose prose-invert prose-zinc max-w-none
            prose-headings:font-syne prose-headings:text-zinc-100 prose-headings:font-semibold
            prose-h1:text-2xl prose-h1:sm:text-3xl prose-h1:mb-6 prose-h1:pb-4 prose-h1:border-b prose-h1:border-zinc-800/80
            prose-h2:text-lg prose-h2:sm:text-xl prose-h2:mt-10 prose-h2:mb-3 prose-h2:text-indigo-300
            prose-h3:text-base prose-h3:mt-6 prose-h3:mb-2 prose-h3:text-zinc-200
            prose-p:text-sm prose-p:sm:text-[0.9375rem] prose-p:text-zinc-400 prose-p:leading-relaxed prose-p:mb-3
            prose-strong:text-zinc-200 prose-strong:font-semibold
            prose-ul:text-zinc-400 prose-ul:text-sm prose-ul:sm:text-[0.9375rem]
            prose-li:text-zinc-400 prose-li:my-1
            prose-a:text-indigo-400 prose-a:no-underline hover:prose-a:underline hover:prose-a:text-indigo-300
            prose-hr:border-zinc-800/80
          ">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {PRIVACY_POLICY_CONTENT}
            </ReactMarkdown>
          </article>
        </div>
      </main>

      <footer className="border-t border-zinc-800/80 py-6">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <Shield className="w-3.5 h-3.5 text-indigo-500" />
            <span>Seus dados estão protegidos com criptografia e RLS.</span>
          </div>
          <p className="text-xs text-zinc-600">
            © {new Date().getFullYear()} Organiza Hub — Política de Privacidade
          </p>
        </div>
      </footer>
    </div>
  );
}

