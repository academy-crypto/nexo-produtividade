/**
 * Organiza Hub — Design System v2.0.0 — API TypeScript
 *
 * Tokens como `var(--…)`, helpers de classes e gestão de tema.
 * A fonte única da verdade é o tokens.css; este módido espelha-o para TS.
 */

/* ---------------------------------------------------------------------------
 * Tokens (espelho de tokens.css — NÃO editar valores aqui, editar o CSS)
 * ------------------------------------------------------------------------- */

export const color = {
  primary: 'var(--color-primary)',
  primaryHover: 'var(--color-primary-hover)',
  primaryActive: 'var(--color-primary-active)',
  onPrimary: 'var(--color-on-primary)',
  primaryInk: 'var(--color-primary-ink)',
  primarySoft: 'var(--color-primary-soft)',
  primarySofter: 'var(--color-primary-softer)',
  focus: 'var(--color-focus)',
  canvas: 'var(--color-canvas)',
  surface: 'var(--color-surface)',
  surfaceElevated: 'var(--color-surface-elevated)',
  surfaceSunken: 'var(--color-surface-sunken)',
  inkStrong: 'var(--color-ink-strong)',
  ink: 'var(--color-ink)',
  inkMuted: 'var(--color-ink-muted)',
  inkSoft: 'var(--color-ink-soft)',
  inkFaint: 'var(--color-ink-faint)',
  border: 'var(--color-border)',
  borderSoft: 'var(--color-border-soft)',
  borderStrong: 'var(--color-border-strong)',
  borderInput: 'var(--color-border-input)',
  success: 'var(--color-success)',
  successSoft: 'var(--color-success-soft)',
  successInk: 'var(--color-success-ink)',
  warning: 'var(--color-warning)',
  warningSoft: 'var(--color-warning-soft)',
  warningInk: 'var(--color-warning-ink)',
  error: 'var(--color-error)',
  errorSoft: 'var(--color-error-soft)',
  errorInk: 'var(--color-error-ink)',
  onError: 'var(--color-on-error)',
  info: 'var(--color-info)',
  infoSoft: 'var(--color-info-soft)',
  infoInk: 'var(--color-info-ink)',
  overlay: 'var(--color-overlay)',
} as const;

export const font = {
  display: 'var(--ds-font-display)',
  body: 'var(--ds-font-body)',
  mono: 'var(--ds-font-mono)',
} as const;

export const radius = {
  sm: 'var(--ds-radius-sm)',
  md: 'var(--ds-radius-md)',
  lg: 'var(--ds-radius-lg)',
  xl: 'var(--ds-radius-xl)',
  full: 'var(--ds-radius-full)',
} as const;

export const shadow = {
  none: 'none',
  xs: 'var(--ds-shadow-xs)',
  sm: 'var(--ds-shadow-sm)',
  md: 'var(--ds-shadow-md)',
  lg: 'var(--ds-shadow-lg)',
  xl: 'var(--ds-shadow-xl)',
} as const;

export const motion = {
  fast: 'var(--transition-fast)',
  base: 'var(--transition-base)',
  slow: 'var(--transition-slow)',
  easeOut: 'var(--ease-out)',
} as const;

/* ---------------------------------------------------------------------------
 * Helpers de classes — para código que prefere funções a strings
 * ------------------------------------------------------------------------- */

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'link';
export type ButtonSize = 'sm' | 'md' | 'lg';
export type BadgeRole = 'primary' | 'success' | 'warning' | 'error' | 'info' | 'neutral';
export type AlertRole = 'info' | 'success' | 'warning' | 'error';

/** Monta `className` de um botão do DS. Extras (w-full, mt-4…) vão em `extra`. */
export function buttonClass(
  variant: ButtonVariant = 'primary',
  size: ButtonSize = 'md',
  extra = '',
  iconOnly = false,
): string {
  return ['btn', `btn-${size}`, `btn-${variant}`, iconOnly ? 'btn-icon' : '', extra]
    .filter(Boolean)
    .join(' ');
}

/** Monta `className` de um badge. `caps` uppercase; `dot` com bola de estado. */
export function badgeClass(role: BadgeRole = 'neutral', extra = ''): string {
  return ['badge', `badge-${role}`, extra].filter(Boolean).join(' ');
}

/** Monta `className` de um alerta. Usar com `role="alert"` (erro/aviso) ou `role="status"`. */
export function alertClass(role: AlertRole, extra = ''): string {
  return ['alert', `alert-${role}`, extra].filter(Boolean).join(' ');
}

/* ---------------------------------------------------------------------------
 * Tema claro / escuro
 * O CSS aceita `.dark` ou `[data-theme="dark"]` no <html> (ambos equivalentes).
 * ------------------------------------------------------------------------- */

export type Theme = 'light' | 'dark';

const DARK_CLASS = 'dark';
const DARK_ATTR = 'data-theme';

function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  root.classList.toggle(DARK_CLASS, theme === 'dark');
  root.setAttribute(DARK_ATTR, theme);
  root.style.colorScheme = theme;
}

/** Tema atual, lido do DOM. */
export function getTheme(): Theme {
  if (typeof document === 'undefined') return 'light';
  return document.documentElement.classList.contains(DARK_CLASS) ? 'dark' : 'light';
}

/** Define o tema e (opcionalmente) persiste em localStorage. */
export function setTheme(theme: Theme, persist = true): void {
  applyTheme(theme);
  if (persist) {
    try {
      localStorage.setItem('theme', theme);
    } catch {
      /* localStorage pode estar bloqueado (modo privado); o tema já foi aplicado. */
    }
  }
}

/** Alterna entre claro e escuro. Devolve o tema resultante. */
export function toggleTheme(): Theme {
  const next: Theme = getTheme() === 'dark' ? 'light' : 'dark';
  setTheme(next);
  return next;
}

/**
 * Tema inicial: localStorage > preferência do sistema > claro.
 * Chamar uma vez (ex.: em main.tsx) para evitar flash de tema errado.
 */
export function initTheme(): Theme {
  let theme: Theme = 'light';
  try {
    const stored = localStorage.getItem('theme');
    if (stored === 'light' || stored === 'dark') theme = stored;
    else if (window.matchMedia('(prefers-color-scheme: dark)').matches) theme = 'dark';
  } catch {
    /* sem acesso a storage/matchMedia: fica o claro */
  }
  applyTheme(theme);
  return theme;
}

/** Subscreve mudanças de tema do sistema (só tem efeito antes de o usuário escolher). */
export function watchSystemTheme(cb: (theme: Theme) => void): () => void {
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  const handler = (e: MediaQueryListEvent) => cb(e.matches ? 'dark' : 'light');
  mq.addEventListener('change', handler);
  return () => mq.removeEventListener('change', handler);
}

/* ---------------------------------------------------------------------------
 * Movimento reduzido
 * ------------------------------------------------------------------------- */

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
