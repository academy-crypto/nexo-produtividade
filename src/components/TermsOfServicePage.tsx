/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Target, FileText, ArrowLeft } from 'lucide-react';

const TERMS_OF_SERVICE_CONTENT = `
# Termos de Serviço

**Última atualização:** [DATA]

## 1. Aceitação dos Termos

Ao acessar e utilizar o Organiza Hub ("Plataforma", "Serviço", "nós" ou "nosso"), você concorda em cumprir estes Termos de Serviço. Se você não concordar com qualquer parte destes termos, não utilize a Plataforma.

## 2. Descrição do Serviço

O Organiza Hub é uma plataforma de produtividade pessoal que permite:
- Criar e gerenciar tarefas, metas e hábitos.
- Organizar notas e planejamentos diários.
- Utilizar funcionalidades de inteligência artificial para sugestões e análises de produtividade.
- Sincronizar tarefas com o Google Calendar (opcional).

## 3. Elegibilidade

Para utilizar o Organiza Hub, você deve:
- Ter pelo menos 13 anos de idade (ou a idade mínima legal em sua jurisdição).
- Fornecer informações de cadastro verdadeiras e precisas.
- Manter a confidencialidade das suas credenciais de acesso.

## 4. Conta de Usuário

### 4.1. Responsabilidade
Você é integralmente responsável por todas as atividades realizadas em sua conta, incluindo o conteúdo que cria, armazena e compartilha.

### 4.2. Segurança da Conta
Você concorda em notificar-nos imediatamente sobre qualquer uso não autorizado da sua conta ou qualquer outra violação de segurança.

### 4.3. Encerramento
Reservamo-nos o direito de suspender ou encerrar sua conta a qualquer momento, com ou sem aviso prévio, por violação destes Termos ou por conduta que consideremos prejudicial à Plataforma ou a outros usuários.

## 5. Conduta do Usuário

Ao utilizar o Organiza Hub, você concorda em NÃO:
- Violar leis ou regulamentos aplicáveis.
- Fazer upload de conteúdo malicioso, ilegal ou ofensivo.
- Tentar acessar dados de outros usuários sem autorização.
- Utilizar a Plataforma para spam, phishing ou distribuição de malware.
- Realizar engenharia reversa, descompilar ou modificar o código da Plataforma.
## 6. Propriedade Intelectual

### 6.1. Plataforma
O Organiza Hub, incluindo seu código-fonte, design, logotipos, marcas e funcionalidades, é propriedade exclusiva dos seus desenvolvedores e está protegido por leis de propriedade intelectual.

### 6.2. Conteúdo do Usuário
Você mantém todos os direitos sobre o conteúdo que cria e armazena no Organiza Hub. Ao utilizar a Plataforma, você nos concede uma licença limitada para processar, armazenar e exibir seu conteúdo exclusivamente para fornecer o Serviço.

## 7. Serviços de Terceiros

O Organiza Hub integra-se com serviços de terceiros, incluindo:
- **Google Calendar:** Para sincronização de tarefas (opcional, requer autorização explícita).
- **Supabase:** Infraestrutura de banco de dados e autenticação.
- **Google Cloud (Vertex AI / Gemini):** Para funcionalidades de inteligência artificial.

Não nos responsabilizamos por indisponibilidade, alterações ou falhas nestes serviços de terceiros.

## 8. Limitação de Responsabilidade

O Organiza Hub é fornecido "como está" ("AS IS"), sem garantias de qualquer tipo, expressas ou implícitas.

**Não nos responsabilizamos por:**
- Perda de dados decorrente de falhas técnicas, ataques cibernéticos ou eventos de força maior.
- Danos indiretos, incidentais ou consequenciais resultantes do uso ou incapacidade de uso da Plataforma.
- Decisões tomadas com base nas sugestões fornecidas pela funcionalidade de IA.

Recomendamos que você mantenha backups periódicos dos seus dados.

## 9. Modificações nos Termos

Reservamo-nos o direito de modificar estes Termos de Serviço a qualquer momento. Alterações significativas serão comunicadas por e-mail ou através de aviso na Plataforma. O uso continuado da Plataforma após a vigência dos novos termos constitui aceitação das modificações.

## 10. Lei Aplicável

Estes Termos são regidos pelas leis da República Federativa do Brasil. Quaisquer disputas decorrentes destes Termos serão submetidas ao foro da comarca de residência do usuário, com preferência pela resolução amigável de conflitos.

## 11. Contato

Para dúvidas sobre estes Termos de Serviço, entre em contato:

**E-mail:** [EMAIL DE CONTATO]

---

© ${new Date().getFullYear()} Organiza Hub. Todos os direitos reservados.
`;

export default function TermsOfServicePage() {
  const handleGoBack = () => {
    window.history.back();
    setTimeout(() => {
      if (window.location.pathname.includes('terms-of-service') || window.location.pathname.includes('termos-servico')) {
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
              {TERMS_OF_SERVICE_CONTENT}
            </ReactMarkdown>
          </article>
        </div>
      </main>

      <footer className="border-t border-zinc-800/80 py-6">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <FileText className="w-3.5 h-3.5 text-indigo-500" />
            <span>Última atualização conforme a data indicada no topo desta página.</span>
          </div>
          <p className="text-xs text-zinc-600">
            © {new Date().getFullYear()} Organiza Hub — Termos de Serviço
          </p>
        </div>
      </footer>
    </div>
  );
}
