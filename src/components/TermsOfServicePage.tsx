/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Target, FileText, ArrowLeft, LogOut, Wrench, Scale, Mail } from 'lucide-react';

const LAST_UPDATED = '07 de agosto de 2026';
const CONTACT_EMAIL = 'lucianoamos@gmail.com';

const TOC = [
  { id: 'aceitacao-dos-termos', label: 'Aceitação dos termos' },
  { id: 'descricao-do-servico', label: 'Descrição do serviço' },
  { id: 'elegibilidade', label: 'Elegibilidade' },
  { id: 'conta-de-utilizador', label: 'Conta de utilizador' },
  { id: 'conduta-do-utilizador', label: 'Conduta do utilizador' },
  { id: 'propriedade-intelectual', label: 'Propriedade intelectual' },
  { id: 'servicos-de-terceiros', label: 'Serviços de terceiros' },
  { id: 'limitacao-de-responsabilidade', label: 'Limitação de responsabilidade' },
  { id: 'lei-aplicavel', label: 'Lei aplicável' },
  { id: 'contacto', label: 'Contacto' },
];

const QUICK_FACTS = [
  {
    icon: FileText,
    title: 'O conteúdo continua teu',
    text: 'Tarefas, notas e metas que crias pertencem a ti; só as processamos para o serviço funcionar.',
  },
  {
    icon: LogOut,
    title: 'Encerra quando quiseres',
    text: 'Podes pedir o encerramento da conta e a remoção dos dados a qualquer momento.',
  },
  {
    icon: Wrench,
    title: 'Em desenvolvimento contínuo',
    text: 'O serviço é atualizado com frequência e pode sofrer manutenções sem aviso prévio.',
  },
  {
    icon: Scale,
    title: 'Regido pela lei angolana',
    text: 'Qualquer disputa segue a legislação da República de Angola.',
  },
];

const TERMS_OF_SERVICE_CONTENT = `
## Aceitação dos termos {#aceitacao-dos-termos}

Ao aceder e utilizar o Organiza Hub ("plataforma", "serviço", "nós"), concordas em cumprir estes Termos de Serviço. Se não concordares com qualquer parte, não deves utilizar a plataforma.

## Descrição do serviço {#descricao-do-servico}

O Organiza Hub é uma plataforma de produtividade pessoal que permite:

- Criar e gerir tarefas, metas e hábitos
- Organizar notas e planeamentos diários
- Utilizar funcionalidades de inteligência artificial para sugestões e análises de produtividade
- Sincronizar tarefas com o Google Calendar, de forma opcional

## Elegibilidade {#elegibilidade}

Para utilizar o Organiza Hub, deves:

- Ter pelo menos 13 anos de idade, ou a idade mínima legal na tua jurisdição
- Fornecer informações de cadastro verdadeiras e precisas
- Manter a confidencialidade das tuas credenciais de acesso

## Conta de utilizador {#conta-de-utilizador}

**Responsabilidade.** És integralmente responsável por todas as atividades realizadas na tua conta, incluindo o conteúdo que crias, armazenas e partilhas.

**Segurança.** Deves notificar-nos imediatamente sobre qualquer uso não autorizado da tua conta ou qualquer violação de segurança.

**Encerramento.** Reservamo-nos o direito de suspender ou encerrar uma conta a qualquer momento, com ou sem aviso prévio, em caso de violação destes termos ou de conduta prejudicial à plataforma ou a outros utilizadores.

## Conduta do utilizador {#conduta-do-utilizador}

Ao utilizar o Organiza Hub, concordas em não:

- Violar leis ou regulamentos aplicáveis
- Fazer upload de conteúdo malicioso, ilegal ou ofensivo
- Tentar aceder a dados de outros utilizadores sem autorização
- Utilizar a plataforma para spam, phishing ou distribuição de malware
- Fazer engenharia reversa, descompilar ou modificar o código da plataforma

## Propriedade intelectual {#propriedade-intelectual}

**Plataforma.** O Organiza Hub, incluindo código-fonte, design, logótipo e funcionalidades, é propriedade do seu desenvolvedor e está protegido por leis de propriedade intelectual.

**Conteúdo do utilizador.** Mantens todos os direitos sobre o conteúdo que crias e armazenas no Organiza Hub. Ao usares a plataforma, concedes-nos uma licença limitada para processar, armazenar e exibir esse conteúdo exclusivamente para fornecer o serviço.

## Serviços de terceiros {#servicos-de-terceiros}

O Organiza Hub integra-se com serviços de terceiros:

- **Google Calendar**, para sincronização de tarefas, mediante autorização explícita
- **Supabase**, infraestrutura de base de dados e autenticação
- **Google Cloud (Vertex AI / Gemini)**, para funcionalidades de inteligência artificial

Não nos responsabilizamos por indisponibilidade, alterações ou falhas nestes serviços de terceiros.

## Limitação de responsabilidade {#limitacao-de-responsabilidade}

O Organiza Hub é fornecido "tal como está", sem garantias de qualquer tipo, expressas ou implícitas. Não nos responsabilizamos por:

- Perda de dados decorrente de falhas técnicas, ataques cibernéticos ou eventos de força maior
- Danos indiretos ou consequenciais resultantes do uso ou incapacidade de uso da plataforma
- Decisões tomadas com base nas sugestões fornecidas pela funcionalidade de IA

Recomenda-se manter cópias periódicas dos teus dados mais importantes.

## Lei aplicável {#lei-aplicavel}

Estes termos são regidos pela legislação da República de Angola. Qualquer disputa decorrente destes termos será resolvida preferencialmente por via amigável, antes de recurso a tribunal competente.

## Contacto {#contacto}

Para dúvidas sobre estes Termos de Serviço, escreve para ${CONTACT_EMAIL}.
`;

function getText(children: ReactNode): string {
  if (typeof children === 'string') return children;
  if (Array.isArray(children)) return children.map(getText).join('');
  return '';
}

function slugFromHeading(children: ReactNode): string | undefined {
  const text = getText(children);
  const match = TOC.find((item) => text.startsWith(item.label));
  return match?.id;
}

export default function TermsOfServicePage() {
  const [activeId, setActiveId] = useState<string>(TOC[0].id);

  const handleGoBack = () => {
    window.history.back();
    setTimeout(() => {
      if (window.location.pathname.includes('terms-of-service') || window.location.pathname.includes('termos-servico')) {
        window.location.href = '/';
      }
    }, 300);
  };

  const scrollTo = (id: string) => {
    setActiveId(id);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-canvas text-ink font-body">
      <div
        className="fixed inset-0 pointer-events-none opacity-15"
        style={{
          backgroundImage: `radial-gradient(circle at 50% 20%, color-mix(in srgb, var(--color-primary) 20%, transparent), transparent 60%),
                            radial-gradient(circle at 80% 80%, color-mix(in srgb, var(--color-primary) 10%, transparent), transparent 60%)`,
        }}
      />

      <header className="sticky top-0 z-50 bg-[color:var(--color-canvas)]/90 backdrop-blur-md border-b border-default">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center elev-xs">
              <Target className="w-4 h-4 text-on-primary" />
            </div>
            <span className="text-sm font-semibold text-ink font-display">Organiza Hub</span>
          </div>
          <button
            onClick={handleGoBack}
            className="btn btn-sm btn-ghost"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Voltar
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-10 md:py-14">
        <div className="flex items-center gap-2 text-caption mb-2">
          <FileText className="w-3.5 h-3.5 text-primary" />
          Termos de Serviço
        </div>
        <h1 className="text-display-lg mb-1">
          As regras de uso do Organiza Hub
        </h1>
        <p className="text-body-sm text-ink-muted mb-8">Última atualização: {LAST_UPDATED}</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-10">
          {QUICK_FACTS.map(({ icon: Icon, title, text }) => (
            <div
              key={title}
              className="flex gap-3 p-4 rounded-xl bg-surface border border-default"
            >
              <div className="w-9 h-9 shrink-0 rounded-lg bg-primary-soft flex items-center justify-center">
                <Icon className="w-4.5 h-4.5 text-primary" />
              </div>
              <div>
                <p className="text-body-sm weight-medium text-ink">{title}</p>
                <p className="text-caption mt-0.5">{text}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-[200px_1fr] gap-8">
          <nav className="hidden lg:block">
            <div className="sticky top-24 space-y-1">
              <p className="text-eyebrow mb-3 px-3">
                Nesta página
              </p>
              {TOC.map((item) => (
                <button
                  key={item.id}
                  onClick={() => scrollTo(item.id)}
                  className={`block w-full text-left text-sm px-3 py-1.5 rounded-lg motion-colors ${activeId === item.id
                      ? 'text-primary bg-primary-soft'
                      : 'text-ink-muted hover-text-ink'
                    }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </nav>

          <div className="bg-surface border border-default rounded-xl p-6 sm:p-10 elev-md">
            <article className="legal-prose max-w-none">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  h2: ({ children, ...props }) => (
                    <h2 id={slugFromHeading(children)} {...props}>
                      {children}
                    </h2>
                  ),
                }}
              >
                {TERMS_OF_SERVICE_CONTENT}
              </ReactMarkdown>
            </article>
          </div>
        </div>
      </main>

      <footer className="border-t border-default py-6">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="flex items-center gap-2 text-caption hover-text-primary motion-colors"
          >
            <Mail className="w-3.5 h-3.5" />
            {CONTACT_EMAIL}
          </a>
          <p className="text-caption text-ink-faint">
            © {new Date().getFullYear()} Organiza Hub — Termos de Serviço
          </p>
        </div>
      </footer>
    </div>
  );
}