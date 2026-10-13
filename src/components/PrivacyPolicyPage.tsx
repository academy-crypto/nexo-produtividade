/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Target, Shield, ArrowLeft, ShieldCheck, Trash2, Lock, KeyRound, Mail } from 'lucide-react';

const LAST_UPDATED = '07 de agosto de 2026';
const CONTACT_EMAIL = 'lucianoamos@gmail.com';

const TOC = [
  { id: 'introducao', label: 'Introdução' },
  { id: 'dados-que-recolhemos', label: 'Dados que recolhemos' },
  { id: 'como-usamos', label: 'Como usamos os teus dados' },
  { id: 'armazenamento-e-seguranca', label: 'Armazenamento e segurança' },
  { id: 'partilha-de-dados', label: 'Partilha de dados' },
  { id: 'os-teus-direitos', label: 'Os teus direitos' },
  { id: 'cookies', label: 'Cookies' },
  { id: 'contacto', label: 'Contacto' },
];

const QUICK_FACTS = [
  {
    icon: ShieldCheck,
    title: 'Não vendemos os teus dados',
    text: 'Nunca partilhamos as tuas informações com terceiros para fins de publicidade.',
  },
  {
    icon: Trash2,
    title: 'Apaga a conta quando quiseres',
    text: 'Um pedido por e-mail e os teus dados são removidos dos sistemas ativos.',
  },
  {
    icon: Lock,
    title: 'Cada conta é isolada',
    text: 'Row-Level Security no Supabase garante que só tu acedes aos teus registos.',
  },
  {
    icon: KeyRound,
    title: 'Login Google é mínimo',
    text: 'Recebemos apenas nome, e-mail e foto de perfil, nada além disso.',
  },
];

const PRIVACY_POLICY_CONTENT = `
## Introdução {#introducao}

O Organiza Hub está comprometido em proteger a tua privacidade. Este documento explica que dados recolhemos, para que os usamos e como os protegemos quando utilizas a plataforma.

## Dados que recolhemos {#dados-que-recolhemos}

**Dados que forneces diretamente**
- Nome e endereço de e-mail no momento do cadastro
- Senha, armazenada de forma criptografada
- Preferências de perfil configuradas na aplicação
- Tarefas, metas, hábitos, notas e planeamentos que registas voluntariamente

**Dados recolhidos automaticamente**
- Interações básicas com a plataforma, para diagnóstico técnico
- Tipo de navegador e sistema operativo, apenas para otimização da experiência

**Dados de autenticação Google**
Ao entrares com a tua conta Google, recebemos apenas nome, e-mail e foto de perfil, fornecidos pelo próprio Google OAuth.

## Como usamos os teus dados {#como-usamos}

- Permitir que crie, organizes e geras tarefas, metas e hábitos
- Sincronizar tarefas com o Google Calendar, mediante a tua autorização explícita
- Fornecer sugestões e análises através do assistente de inteligência artificial
- Proteger a tua conta contra acessos não autorizados
- Enviar comunicações essenciais sobre o serviço

## Armazenamento e segurança {#armazenamento-e-seguranca}

Os teus dados são armazenados no Supabase, com encriptação em trânsito (TLS) e em repouso. Aplicamos políticas de Row-Level Security no PostgreSQL, o que significa que cada utilizador acede apenas aos seus próprios registos, mesmo ao nível da base de dados.

Mantemos os teus dados enquanto a tua conta estiver ativa. Após um pedido de eliminação, os dados são removidos dos sistemas ativos num prazo razoável.

## Partilha de dados {#partilha-de-dados}

Não vendemos, alugamos nem partilhamos os teus dados pessoais com terceiros. As únicas exceções são:

- **Prestadores de infraestrutura:** Supabase (base de dados), Google Cloud (autenticação) e Railway (hospedagem), estritamente para o funcionamento do serviço
- **Obrigação legal:** quando exigido por lei ou ordem judicial válida em Angola

## Os teus direitos {#os-teus-direitos}

Ao abrigo da Lei de Proteção de Dados Pessoais de Angola (Lei n.º 22/11, de 17 de junho), tens direito a:

- Aceder aos dados que temos sobre ti
- Corrigir dados incompletos ou desatualizados
- Solicitar a eliminação definitiva da tua conta e dos dados associados
- Retirar autorizações concedidas anteriormente, incluindo o acesso ao Google Calendar

Para exercer qualquer um destes direitos, contacta ${CONTACT_EMAIL}.

## Cookies {#cookies}

Usamos apenas cookies essenciais, para manter a tua sessão ativa e guardar preferências de tema e layout localmente. Não usamos cookies de rastreamento publicitário ou de terceiros.

## Contacto {#contacto}

Para questões sobre esta Política de Privacidade ou sobre o tratamento dos teus dados, escreve para ${CONTACT_EMAIL}.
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

export default function PrivacyPolicyPage() {
  const [activeId, setActiveId] = useState<string>(TOC[0].id);

  const handleGoBack = () => {
    window.history.back();
    setTimeout(() => {
      if (window.location.pathname.includes('privacy-policy') || window.location.pathname.includes('politica-privacidade')) {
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
          <Shield className="w-3.5 h-3.5 text-primary" />
          Política de Privacidade
        </div>
        <h1 className="text-display-lg mb-1">
          Como tratamos os teus dados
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
                {PRIVACY_POLICY_CONTENT}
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
            © {new Date().getFullYear()} Organiza Hub — Política de Privacidade
          </p>
        </div>
      </footer>
    </div>
  );
}