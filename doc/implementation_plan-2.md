# Implementation Plan - Ajustes na Sidebar e Integração do Modo de Autenticação (Landing → Auth)

Implementar as correções apontadas na revisão visual ao vivo do layout autenticado e finalizar a transmissão de parâmetro de modo de autenticação da Landing Page para a AuthView.

## User Review Required

> [!IMPORTANT]
> **Ajustes Solicitados**:
> 1. **Sidebar.tsx (Remoção da Duplicação de Perfil)**:
>    - O rodapé da sidebar manterá **APENAS** o item "Configurações" (`Settings`).
>    - O bloco inferior de perfil (avatar, nome, "Pro Account") será **removido**, eliminando a redundância visual com as informações de usuário já exibidas no `Header.tsx`.
> 2. **Sidebar.tsx (Atalho Dev para Landing Page)**:
>    - Envolver a renderização do botão "Landing Page (Pública)" em `import.meta.env.DEV` (`{import.meta.env.DEV && ( ... )}`).
>    - Posicionar o atalho separado dos 3 grupos reais (Operacional/Estratégico/Sistema), abaixo do separador do rodapé, com estilo discreto (texto menor, cor mais apagada `zinc-400 dark:text-zinc-500`), destacando que é um utilitário exclusivo para desenvolvimento.
> 3. **Integração do Modo de Auth (LandingView → App.tsx → AuthView.tsx)**:
>    - Atualizar a prop `onEnterApp` no `LandingView.tsx` para aceitar um parâmetro opcional de modo: `onEnterApp: (mode?: 'login' | 'register') => void`.
>    - Ajustar os botões na Landing page:
>      - **"Entrar"**: Dispara `onEnterApp('login')`.
>      - **"Começar Agora" / "Criar Conta" / "Já Tenho uma Conta"**: Disparam `onEnterApp('register')` ou `onEnterApp('login')` conforme a intenção da ação.
>    - Atualizar a função `enterApp(mode?: 'login' | 'register')` no `App.tsx` para armazenar o estado `authMode` (`'login'` | `'register'`).
>    - Atualizar o `AuthView.tsx` para aceitar a prop `initialMode?: 'login' | 'register'`, inicializando o estado `isLogin = (initialMode === 'login')`.

## Proposed Changes

### Layout Autenticado & Autenticação

#### [MODIFY] [Sidebar.tsx](file:///c:/Dev/Produtividade/src/components/Sidebar.tsx)
- Remover o bloco visual de perfil (avatar, nome, "Pro Account") do rodapé da sidebar, mantendo unicamente o botão de navegação para "Configurações".
- Envolver a renderização do link "Landing Page (Pública)" na condição `{import.meta.env.DEV && ( ... )}`.
- Estilizar o link dev com texto em tamanho `text-[11px]` e cor `text-zinc-400 dark:text-zinc-500` abaixo da navegação principal.

#### [MODIFY] [LandingView.tsx](file:///c:/Dev/Produtividade/src/components/LandingView.tsx)
- Atualizar a tipagem de props: `onEnterApp: (mode?: 'login' | 'register') => void`.
- Atualizar todos os botões da landing page:
  - Botão "Entrar" do Header: `onClick={() => onEnterApp('login')}`.
  - Botão "Começar Agora" do Header e Hero: `onClick={() => onEnterApp('register')}`.
  - Botão "Já Tenho uma Conta" da faixa final CTA: `onClick={() => onEnterApp('login')}`.

#### [MODIFY] [App.tsx](file:///c:/Dev/Produtividade/src/App.tsx)
- Adicionar estado `authMode`: `const [authMode, setAuthMode] = useState<'login' | 'register'>('login');`.
- Atualizar a função `enterApp(mode: 'login' | 'register' = 'login')`:
  ```tsx
  const enterApp = (mode: 'login' | 'register' = 'login') => {
    setAuthMode(mode);
    prefs.setHasEnteredApp();
    setHasEnteredApp(true);
    window.history.pushState({}, '', '/');
  };
  ```
- Passar `<AuthView initialMode={authMode} />` ao renderizar a tela de autenticação.

#### [MODIFY] [AuthView.tsx](file:///c:/Dev/Produtividade/src/components/AuthView.tsx)
- Adicionar interface de props: `interface AuthViewProps { initialMode?: 'login' | 'register'; }`.
- Inicializar `isLogin`: `const [isLogin, setIsLogin] = useState(initialMode === 'login');`.
- Adicionar efeito para re-sincronizar `isLogin` caso a prop `initialMode` mude.

## Verification Plan

### Automated Tests
- Executar `npm run lint` (`tsc --noEmit`) para confirmar 0 erros de TypeScript.
- Executar `npm run build` (`vite build && esbuild...`) para validar a compilação.

### Manual Verification
- **Sidebar**: Confirmar a presença única de "Configurações" no rodapé e verificar se a indicação dev da Landing Page só aparece quando em desenvolvimento (`DEV`).
- **Navegação Auth**: Clicar em "Entrar" na Landing Page e confirmar que o `AuthView` abre diretamente na tela de login; clicar em "Começar Agora" e confirmar que o `AuthView` abre na aba de cadastro ("Crie sua conta para começar").
