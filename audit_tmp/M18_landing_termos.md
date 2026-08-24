## M18 - Landing, termos e privacidade

*Auditoria de produto público (não-núcleo) — Rodada 2. Fontes lidas integralmente: `src/components/LandingView.tsx` (776 linhas), `src/components/TermsOfServicePage.tsx`, `src/components/PrivacyPolicyPage.tsx`, `src/App.tsx`, `src/hooks/useAppAuth.ts`, `src/components/AuthView.tsx` (parcial, fluxo `mode`), `index.html`, `public/`. Nenhum código foi editado.*

### 1. Funcao no produto/sistema

- **Landing (`LandingView.tsx`)** é a vitrine pública montada na rota `/` quando não há sessão (`App.tsx:230-238`); é o único ponto de aquisição de visitantes, com CTAs que encaminham para `/entrar?mode=register` (cadastro) ou `/entrar` (login).
- **Termos de Serviço (`TermsOfServicePage.tsx`)** e **Política de Privacidade (`PrivacyPolicyPage.tsx`)** são páginas legais públicas, renderizadas antes de qualquer checagem de autenticação (`App.tsx:222-227`), acessíveis em `/terms-of-service`, `/termos-servico`, `/privacy-policy` e `/politica-privacidade`.
- O roteamento é feito por `currentPath` (`useAppAuth.ts:12`, atualizado via `popstate`/`pushState`/`replaceState` em `useAppAuth.ts:100-123`); a landing não usa router, apenas navegação por `window.location.href` (`LandingView.tsx:33-40`) e âncoras nativas (`#como-funciona`, `#recursos`, `#filosofia`).
- Público-alvo declarado: Angola (termos regidos pela legislação angolana, `TermsOfServicePage.tsx:118`; Lei n.º 22/11/17 de junho citada em `PrivacyPolicyPage.tsx:91`).

### 2. O que ja existe (evidencia direta, sem opiniao)

**Landing:**
- Cabeçalho fixo com logo, nav por âncoras (`LandingView.tsx:126-128`), botão de tema claro/escuro com `aria-label="Alternar tema"` (`LandingView.tsx:134-141`) e botões "Entrar"/"Começar Agora" (`LandingView.tsx:144-157`).
- Hero com H1, descrição, CTAs "Começar Agora — É Grátis" e "Ver Como Funciona" (`LandingView.tsx:190-206`); selos "Supabase RLS / Gemini IA / Zero Ruído" (`LandingView.tsx:209-225`); mockup de UI 100% construído em CSS (sem imagens externas): janela com abas interativas Kanban/Mapa de Consistência/Revisão Semanal (`LandingView.tsx:229-388`).
- Seções: "Como Funciona" (`id="como-funciona"`, linha 393), bloco "Assistente Gemini Conectado" (linha 499), "Recursos" (`id="recursos"`, linha 534, bento grid de 5 cards), "Filosofia & Arquitetura Técnica" (`id="filosofia"`, linha 632), CTA final (linha 695) e rodapé com "Organiza Hub © 2026", stack "React 19 • TypeScript • Supabase RLS" e botão "Acessar o App" (`LandingView.tsx:740-772`).
- Animações de scroll-reveal via IntersectionObserver (`LandingView.tsx:79-99`); estados `revealedSections` por seção.

**Termos (`TermsOfServicePage.tsx`):** TOC lateral com âncoras (`scrollTo`, linhas 149-152), 4 "quick facts" (linhas 27-48), conteúdo em Markdown com `ReactMarkdown` + `remarkGfm` (linhas 242-253), 10 seções (aceitação, descrição, elegibilidade, conta, conduta, propriedade intelectual, serviços de terceiros, limitação, lei aplicável, contacto), `LAST_UPDATED = '07 de agosto de 2026'` e `CONTACT_EMAIL = 'lucianoamos@gmail.com'` (linhas 11-12), rodapé com ano dinâmico `new Date().getFullYear()` (linha 269).

**Privacidade (`PrivacyPolicyPage.tsx`):** mesma estrutura visual; 8 seções (introdução, dados recolhidos, como usamos, armazenamento/segurança, partilha, direitos, cookies, contacto), mesmos `LAST_UPDATED` e `CONTACT_EMAIL` (linhas 11-12), menciona cookies essenciais sem rastreamento (linha 102), RLS/Supabase, TLS/encriptação em repouso (linha 78), prestadores Supabase/Google Cloud/Railway (linha 86), direitos sob Lei 22/11 de Angola (linha 91).

**Rotas públicas:** `/`, `/privacy-policy`, `/politica-privacidade`, `/terms-of-service`, `/termos-servico`, `/entrar`, `/login` são renderizadas antes dos guards de sessão (`App.tsx:222-266`). Usuário autenticado em `/` é redirecionado a `/dashboard` (`App.tsx:232-236`). Fluxo de cadastro: landing → `/entrar?mode=register` → `AuthView` lê `mode` da URL (`AuthView.tsx:11-13`).

**SEO:** `index.html` tem `<title>Organiza Hub</title>`, `meta description` em pt-PT ("gerir tarefas, notas, hábitos e calendário…") e `lang="en"` (linhas 2, 7, 10); `public/googleaa50508c97d4ce85.html` (verificação Search Console) presente; não há `robots.txt` nem `sitemap.xml`.

### 3. Avaliacao critica (lista numerada; o que / onde / por que importa)

1. **Coerência de idioma quebrada entre superfícies.** Landing é pt-BR ("Começar Agora", "Ver Como Funciona", "tarefas", "usuário" — ex. `LandingView.tsx:196, 686`); Termos/Privacidade são pt-PT ("aceder", "utilizador", "teus", "recolhemos", "contacto" — ex. `TermsOfServicePage.tsx:53, 72, 122`; `PrivacyPolicyPage.tsx:51, 98`); `index.html:2` declara `lang="en"`. É o mesmo produto público: visitante lê a landing em um registro e o documento legal em outro; leitores de tela ainda pronunciam todo o conteúdo como inglês. Importa: confiança jurídica e percepção de qualidade.

2. **CTA "Ver Como Funciona" leva ao login, não à seção.** `LandingView.tsx:200-205` chama `navigateToLogin('login')` — o botão promete ver como funciona (deveria rolar para `#como-funciona`, que existe, linha 393) e direciona para a tela de autenticação. Importa: quebra a expectativa do visitante no principal funil de conversão.

3. **Prop `onEnterApp` morta e lógica de navegação duplicada.** `LandingView.tsx:29, 42` declara e recebe `onEnterApp` mas nunca o usa (grep confirma: só nas linhas 29 e 42); o helper local `navigateToLogin` (`LandingView.tsx:33-40`) duplica o `enterApp` de `useAppAuth.ts:90-98` byte a byte. Importa: dead code e dois pontos de manutenção para a mesma regra de URL.

4. **Rodapé da landing não tem links para Termos/Privacidade.** `LandingView.tsx:740-772` contém apenas "Acessar o App"; nenhum `<a>` ou botão aponta para `/terms-of-service` ou `/privacy-policy` (grep confirma ausência de "termos"/"privacidade" no arquivo). As páginas legais também não se linkam entre si. Importa: requisito legal de acesso fácil a esses documentos (e o checklist deste módulo); hoje só existem via URL digitada.

5. **Suporte de tema da landing divergente do resto do app.** Landing mantém estado próprio de tema (`isDarkMode`, `LandingView.tsx:44-67`) persistido em `prefs`, mas `App.tsx:82-97` também gerencia `darkMode` — duas fontes de verdade no mesmo `prefs.getDarkMode()/setDarkMode()`. Importa: risco de dessincronização do tema ao transitar landing ↔ app (não verificado em runtime — ver "informação insuficiente").

6. **Data de copyright inconsistente e hardcoded.** Landing: "Organiza Hub © 2026" fixo (`LandingView.tsx:749`); Termos/Privacidade: `© {new Date().getFullYear()}` dinâmico (`TermsOfServicePage.tsx:269`; `PrivacyPolicyPage.tsx:253`). Em 2027 a landing mostrará ano errado. Importa: credibilidade e consistência documental.

7. **Cabeçalho da landing sem navegação mobile.** Links do nav ficam em `hidden md:flex` (`LandingView.tsx:125`); não há menu hambúrguer. Em telas pequenas, o visitante não tem acesso às âncoras "Como Funciona/Recursos/Filosofia". Importa: acessibilidade/usabilidade móvel (maioria do tráfego de landing).

8. **Âncoras sem `scroll-margin-top` na landing** (diferente das páginas legais, que usam `prose-h2:scroll-mt-24`, `TermsOfServicePage.tsx:233`): ao clicar em `#recursos`/`#filosofia` o topo da seção fica oculto sob o header sticky (`sticky top-0`, `LandingView.tsx:111`). Importa: navegação visual imperfeita — menor.

9. **Marcadores `{#id}` provavelmente renderizam como texto visível nos títulos legais.** Os cabeçalhos Markdown usam sintaxe `## Aceitação dos termos {#aceitacao-dos-termos}` (`TermsOfServicePage.tsx:51`; idem privacidade); o `components.h2` customizado (`TermsOfServicePage.tsx:245-249`) só injeta `id` via `slugFromHeading`, e `remark-gfm` não processa `{#id}` (sintaxe não-GFM). Sem plugin (`remark-heading-id`), o literal "{#aceitacao-dos-termos}" tende a aparecer no texto renderizado. Não confirmado em runtime (ver "informação insuficiente").

10. **Alegação "DADOS NUNCA REPASSADOS PARA TREINO" sem respaldo na política.** `LandingView.tsx:526` afirma que dados nunca vão para treino de IA; a Política de Privacidade não menciona treino de IA nem a relação com Gemini/Vertex AI (só "sugestões e análises", `PrivacyPolicyPage.tsx:72`). Importa: afirmação de segurança sem suporte documental — risco legal.

### 4. Comparacao com o padrao do mercado (landing pages de SaaS de produtividade)

- **Bom:** visual moderno (dark/light, mockup CSS nativo interativo — sem screenshots que quebram), mensagem de valor clara ("Sua mente serve para criar, não para acumular", `LandingView.tsx:181`), CTAs repetidos no topo/meio/fim, prova técnica (RLS, Gemini), rodapé com stack.
- **Atras do mercado:** (a) sem links de Termos/Privacidade no rodapé — padrão obrigatório em SaaS; (b) sem seção de preço nem FAQ, apesar de prometer "É Grátis"/"Sem Custos Ocultos" (`LandingView.tsx:196, 732`) — concorrentes (Notion, Todoist, TickTick, Linear) têm página de preços linkada no header; (c) sem SEO básico por rota (title/description/OG por página, canonical, sitemap) — landing e legais compartilham o mesmo `<title>Organiza Hub</title>` genérico; (d) sem banner de consentimento de cookies, embora a política declare uso de cookies; (e) sem identidade legal (empresa/NIF/endereço) nos documentos — padrão mínimo em termos de qualquer SaaS; (f) `lang="en"` para conteúdo 100% português; (g) sem verificação/avatares de social proof (testemunhos), comum em landing de produtividade — cosmético.

### 5. Funcionalidades ausentes ou fracas (tabela: Gap | Classificacao | Porque importa)

| Gap | Classificacao | Porque importa |
|---|---|---|
| Links para Termos/Privacidade no rodapé da landing | Atras-do-mercado | Acesso legal obrigatório; hoje só via URL manual |
| Banner/consentimento de cookies | Atras-do-mercado | A política diz usar cookies (`PrivacyPolicyPage.tsx:102`); sem consentimento há exposição legal (especialmente para público UE/BR) e o checklist do módulo não é atendido |
| Identidade legal (entidade, NIF, endereço) em Termos/Privacidade | Atras-do-mercado | "propriedade do seu desenvolvedor" (`TermsOfServicePage.tsx:92`) e e-mail pessoal `lucianoamos@gmail.com` não identificam o controlador de dados |
| SEO por rota (title, meta description, OG, canonical, sitemap) | Atras-do-mercado | `index.html` único para todas as rotas; landing não indexável com contexto próprio |
| Seção de preço/FAQ | Atras-do-mercado | Promessa "É Grátis" sem página de preços nem FAQ; decisão de conversão comprometida |
| Idiomas consistentes (pt-BR vs pt-PT vs `lang="en"`) | Errado | Fratura de idioma entre landing e legais; `lang` errada prejudica leitores de tela e SEO |
| `onEnterApp` morto + `navigateToLogin` duplicado | Errado | Dead code e regra de URL em dois lugares (`LandingView.tsx:33-40` vs `useAppAuth.ts:90-98`) |
| Navegação mobile da landing (menu) | Atras-do-mercado | Nav oculta em `hidden md:flex`; sem menu móvel |
| Divulgação de treino de IA consistente com a política | Incompleto | Alegação na landing (`LandingView.tsx:526`) sem contrapartida na política |
| Preferência `prefers-reduced-motion` para reveal/glow | Atras-do-mercado | Animações `opacity-0`/`translate-y-4` (`LandingView.tsx:166-168`) sem respeito a acessibilidade de movimento |

### 6. Melhorias recomendadas (lista numerada concreta)

1. Adicionar no rodapé da landing (`LandingView.tsx:740-772`) links reais para `/terms-of-service` e `/privacy-policy`, e cross-links entre Termos e Privacidade.
2. Corrigir o CTA "Ver Como Funciona" (`LandingView.tsx:200-205`) para rolar até `#como-funciona` (ex. `document.getElementById('como-funciona')?.scrollIntoView({ behavior: 'smooth' })`) em vez de `navigateToLogin('login')`.
3. Remover `onEnterApp` da interface/props de `LandingView` e usar o helper único `enterApp` de `useAppAuth` (ou extrair `navigateToLogin` para um utilitário compartilhado).
4. Padronizar o idioma: manter pt-BR na landing e nas páginas legais (ou pt-PT em tudo, dado o mercado Angola) e corrigir `index.html:2` para `lang="pt-BR"` (ou `pt-PT`).
5. Substituir "Organiza Hub © 2026" por ano dinâmico (`LandingView.tsx:749`).
6. Implementar banner de consentimento de cookies alinhado à `PrivacyPolicyPage.tsx:102` (apenas essenciais), com `localStorage` de aceite.
7. Preencher SEO por rota: `document.title`/meta/OG dinâmicos por página (landing vs termos vs privacidade), canonical e `sitemap.xml`/`robots.txt` no `public/` (o `googleaa50508c97d4ce85.html` já indica Search Console ativo).
8. Adicionar menu hambúrguer no header da landing para `hidden md:flex` (`LandingView.tsx:125`) e `scroll-margin-top` nas seções `#como-funciona/#recursos/#filosofia`.
9. Sanear os Markdown legais: remover a sintaxe `{#id}` dos títulos (ou adicionar plugin `remark-heading-id`) para evitar texto literal visível; manter a atribuição de `id` via `slugFromHeading`.
10. Alinhar a alegação de não-uso de dados em treino: adicionar à Política de Privacidade uma seção sobre IA/Gemini (dados usados apenas para gerar sugestões, não para treino) para respaldar `LandingView.tsx:526`.
11. Unificar a lista de prestadores: "Google Cloud (autenticação)" (`PrivacyPolicyPage.tsx:86`) vs "Google Cloud (Vertex AI / Gemini)" (`TermsOfServicePage.tsx:102`) e "Railway (hospedagem)" ausente dos Termos.
12. Definir entidade legal e contacto formal (nome da empresa/NIF/endereço) em ambos os documentos, substituindo o e-mail pessoal como único canal.

### 7. Prioridade (tabela: Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa)

| Melhoria | Tipo | Impacto | Esforco | Prioridade | Justificativa |
|---|---|---|---|---|---|
| Links Termos/Privacidade no rodapé da landing | Legal/UX | Alto | Baixo | 1 | Requisito legal básico; zero esforço |
| Correção do CTA "Ver Como Funciona" | Funcional | Alto | Baixo | 2 | Funil de conversão enganoso |
| Padronização de idioma + `lang="pt"` | Qualidade/SEO | Alto | Baixo | 3 | Afeta todo o público e acessibilidade |
| Ano dinâmico no rodapé da landing | Consistência | Médio | Trivial | 4 | Evita data errada a partir de 2027 |
| Remoção do dead prop/duplicação de navegação | Manutenção | Médio | Baixo | 5 | Evita regressões futuras |
| Banner de consentimento de cookies | Legal | Alto | Médio | 6 | Exposição legal declarada pela própria política |
| Sanear `{#id}` nos títulos legais | Correção de UI | Médio | Baixo | 7 | Texto provável visível nos documentos |
| SEO por rota (title/OG/canonical/sitemap) | SEO | Médio | Médio | 8 | Landing é o único canal de aquisição |
| Menu mobile da landing | UX | Médio | Médio | 9 | Tráfego móvel sem navegação |
| Seção de IA/treino na política | Legal | Médio | Baixo | 10 | Respalda alegação da landing |
| Entidade legal nos documentos | Legal | Alto | Médio | 11 | Identidade do controlador ausente |
| Unificar prestadores entre Termos e Privacidade | Consistência | Baixo | Baixo | 12 | Evita contradição documental |
| `prefers-reduced-motion` | Acessibilidade | Baixo | Baixo | 13 | Conformidade WCAG |

### 8. Veredito do modulo (nota 0-10 + frase)

**Nota: 5.5/10** — A landing é visualmente forte e tecnicamente sólida (mockup CSS nativo, CTAs, rotas públicas corretas), mas o módulo público falha em fundamentos: idioma fraturado (pt-BR × pt-PT × `lang="en"`), ausência de links legais no rodapé, CTA enganoso, sem SEO por rota, sem consentimento de cookies e documentos legais sem identidade do controlador — apresentação de nível alto com governança de nível médio-baixo.

### Conflitos documentais (subsecao final)

- **Idioma:** landing em pt-BR (`LandingView.tsx:196, 686`) vs. Termos/Privacidade em pt-PT (`TermsOfServicePage.tsx:53, 118`; `PrivacyPolicyPage.tsx:91`) vs. `index.html lang="en"` (linha 2).
- **Data de copyright:** "© 2026" fixo (`LandingView.tsx:749`) vs. ano dinâmico nos legais (`TermsOfServicePage.tsx:269`, `PrivacyPolicyPage.tsx:253`).
- **Prestadores de terceiros:** Privacidade lista "Google Cloud (autenticação)" e "Railway (hospedagem)" (`PrivacyPolicyPage.tsx:86`); Termos lista "Google Cloud (Vertex AI / Gemini)" e não menciona Railway (`TermsOfServicePage.tsx:100-102`).
- **Uso de dados de IA:** landing afirma "DADOS NUNCA REPASSADOS PARA TREINO" (`LandingView.tsx:526`); a Política não aborda treino de IA.
- **Força normativa:** ambos os documentos citam `LAST_UPDATED = '07 de agosto de 2026'` e `lucianoamos@gmail.com` — consistentes entre si; nenhum dos dois referencia domínio próprio (nem certo nem errado — simplesmente ausente).
- **Sem conflito:** rotas públicas acessíveis sem login confirmadas (`App.tsx:222-266`); fluxo `?mode=register` funciona (`AuthView.tsx:11-13`); sem imagens/screenshots externos — mockups 100% CSS, item (2) de revalidação **RESOLVIDO**.

---

**Itens de revalidação Rodada 2:**
1. **Idioma inconsistente — PERSISTE**: pt-BR (landing) × pt-PT (legais) × `lang="en"` (`index.html:2`).
2. **Imagens/screenshots externos — RESOLVIDO**: nenhuma URL `s3.amazonaws.com`/`http(s)` em `LandingView.tsx` (grep sem matches); mockups em CSS puro não quebram.
3. **Navegação/âncoras — PERSISTE (parcialmente)**: âncoras `#como-funciona/#recursos/#filosofia` existem e batem com os `id` das seções (`LandingView.tsx:126-128, 393, 534, 632`); porém o CTA "Ver Como Funciona" desvia para o login (`LandingView.tsx:200-205`).
4. **Domínio/data — PERSISTE (parcial)**: nenhum documento referencia domínio (ausente, não errado); datas internas consistentes (07/08/2026), mas rodapé da landing hardcoded "© 2026" diverge do ano dinâmico dos legais.
5. **Seções de preço/FAQ/produtos — PERSISTE**: não existe seção de preço nem FAQ; "É Grátis"/"Sem Custos Ocultos" (`LandingView.tsx:196, 732`) não têm página que os sustente; cards de "Recursos" são descritivos (não decorativos falsos — os módulos existem: `useAutomationEngine`, `useCalendarSync` em `App.tsx`), mas as alegações de preço ficam sem suporte.

**Informação insuficiente:** (a) renderização real dos `{#id}` nos títulos dos documentos legais (não executei o app — só análise estática; sintaxe `{#id}` não é GFM e o `components.h2` não limpa o texto, mas confirmação exige runtime); (b) se `slugFromHeading` com `startsWith` colide quando o texto do título inclui o marcador; (c) sincronização real do tema landing↔app (duas fontes de verdade em `prefs`); (d) se o domínio de produção corresponde ao público angolano e qual URL canônica seria "certa" (nenhum domínio é citado em lugar algum); (e) quem é a entidade legal por trás de "nós" nos documentos (nenhuma menção).
