# Assets Ausentes — Organiza Hub (Rodada 4)

> Status: inventário por leitura de código. Conferir visualmente na rodada de screenshots.

## Presentes (verificados no código)

| Asset | Onde | Observação |
|---|---|---|
| Ícones | lucide-react (todos os componentes) | Biblioteca padrão, coerente |
| Logotipo (wordmark) | Sidebar/Header/Landing/Auth: ícone `Target` + "Organiza **Hub**" (Syne) | Consistente entre telas |
| Fontes | Google Fonts: DM Sans, Syne, JetBrains Mono, Inter | Import via CSS remoto — **dependente de rede**; sem fallback local |
| Avatares | Iniciais do usuário (div com texto) | OK para uso individual |

## Ausentes / pendentes de verificação

| Asset | Impacto | Recomendação |
|---|---|---|
| **Favicon** | ✅ **EXISTE**: `public/favicon.svg` (gradiente índigo→violeta, "O" branco) referenciado em `index.html` L8 | Presente e coerente com a marca. Nota de qualidade: usa fonte Arial e gradiente linear — aceitável; opcional refinamento (Syne + raio mais suave) |
| **Logo SVG vetorial** | Nenhum asset vetorial próprio; só ícone de biblioteca | Aceitável para app pessoal; opcional um SVG no Sidebar para identidade |
| **Ícone de PWA / manifest** | Não localizado | Se o app for instalável, definir manifest + ícones; senão, ignorar |
| **Imagens de marca / ilustrações** | Landing usa mockups em CSS puro (sem imagens) | Coerente com a estética "terminal"; sem ação |
| **Fontes self-hosted** | Dependência do Google Fonts (privacidade + offline) | Considerar self-host futuro; não bloqueante |

## Assets falsos ou enganosos (Critério 8/7)

- Nenhum avatar/logo falso encontrado (sem fotos stock, sem branding inventado).
- LandingView exibe mockup com dados fictícios (pessoa "Alexandre Rivera") — é demonstração
  explícita de uma landing; manter apenas se claramente demonstrativo (está num "mockup" de
  janela). Nenhuma marca falsa (ex.: sem "Powered by Gemini" enganoso — os textos citam Gemini
  apenas como integração real; conferir política de marca).
- Badge "RLS SECURE" / "GEMINI IA" na landing: promessas técnicas que dependem do estado real
  da integração — não são "assets", mas conteúdo a validar.

## Critério de aceitação

Após a rodada de correção: favicon presente ou decisão registrada; nenhum asset de marca falso;
Landing sem promessas não verificáveis; fontes com fallback local documentado.
