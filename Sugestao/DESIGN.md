---
name: Stellar AI Design System
colors:
  surface: '#111317'
  surface-dim: '#111317'
  surface-bright: '#37393e'
  surface-container-lowest: '#0c0e12'
  surface-container-low: '#1a1c20'
  surface-container: '#1e2024'
  surface-container-high: '#282a2e'
  surface-container-highest: '#333539'
  on-surface: '#e2e2e8'
  on-surface-variant: '#c2c6d7'
  inverse-surface: '#e2e2e8'
  inverse-on-surface: '#2f3035'
  outline: '#8c90a0'
  outline-variant: '#424754'
  surface-tint: '#afc6ff'
  primary: '#afc6ff'
  on-primary: '#002d6d'
  primary-container: '#528dff'
  on-primary-container: '#00275f'
  inverse-primary: '#0059c7'
  secondary: '#d0bcff'
  on-secondary: '#3b0091'
  secondary-container: '#5417be'
  on-secondary-container: '#c0a7ff'
  tertiary: '#ffb68d'
  on-tertiary: '#532200'
  tertiary-container: '#df732b'
  on-tertiary-container: '#491d00'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#d9e2ff'
  primary-fixed-dim: '#afc6ff'
  on-primary-fixed: '#001944'
  on-primary-fixed-variant: '#004299'
  secondary-fixed: '#e9ddff'
  secondary-fixed-dim: '#d0bcff'
  on-secondary-fixed: '#23005c'
  on-secondary-fixed-variant: '#5417be'
  tertiary-fixed: '#ffdbc9'
  tertiary-fixed-dim: '#ffb68d'
  on-tertiary-fixed: '#331200'
  on-tertiary-fixed-variant: '#763300'
  background: '#111317'
  on-background: '#e2e2e8'
  surface-variant: '#333539'
typography:
  display-lg:
    fontFamily: Inter
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 56px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: -0.01em
  headline-lg-mobile:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  title-md:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.05em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  unit: 4px
  container-margin: 24px
  gutter: 16px
  stack-sm: 8px
  stack-md: 16px
  stack-lg: 32px
  max-width-desktop: 1200px
---

## Brand & Style
The design system embodies a **Premium Corporate Modern** aesthetic tailored for high-performance AI productivity. It aims to evoke a sense of advanced intelligence, reliability, and focus. 

The visual language uses a deep, "ink-pool" background to eliminate distractions, while employing vibrant, energetic gradients to represent AI "spark" or activity. High-contrast typography ensures maximum readability during long sessions, while subtle glassmorphic elements and soft shadows provide the tactile depth expected of modern SaaS tools. The atmosphere is sophisticated and quiet, punctuated by purposeful "electric" accents.

## Colors
The palette is rooted in a **Dark Mode First** philosophy. 
- **Neutrals:** The base is a near-black charcoal (`#0A0B0D`) to ground the interface. Surfaces use a slightly lighter grey (`#16191E`) to create depth.
- **Accents:** Electric Blue serves as the primary action color. Royal Purple and Soft Orange are reserved for specific AI states (e.g., "processing" or "creative mode") and are primarily used in subtle mesh gradients and thin border strokes.
- **Readability:** Text colors are strictly high-contrast, using off-whites to prevent eye strain while maintaining clarity.

## Typography
The system relies exclusively on **Inter** for its neutral, systematic, and utilitarian qualities. 
- **Hierarchy:** Dramatic weight differences are used to distinguish between AI-generated titles and user inputs. 
- **Legibility:** Paragraph text utilizes a generous 1.5x line height to ensure comfortable reading of long-form AI responses.
- **Scale:** On mobile devices, display and headline sizes are aggressively reduced to ensure the prompt window remains the focal point without excessive scrolling.

## Layout & Spacing
This design system uses a **Fluid Grid** with a strict 4px baseline rhythm. 
- **Desktop:** A 12-column system centered within a max-width container. Sidebars are fixed-width (280px) to maintain a consistent navigation experience.
- **Tablet:** Transitions to an 8-column layout with reduced horizontal margins (32px).
- **Mobile:** A 4-column layout with 16px gutters and margins.
- **Rhythm:** Elements are spaced using multiples of 8px (stacking units) to maintain a tight, professional density suitable for productivity software.

## Elevation & Depth
Hierarchy is established through **Tonal Layering** and **Subtle Glassmorphism**:
- **Base Level:** The background canvas is the darkest value.
- **Middle Level:** Modals and prompt inputs use the `surface_container` color with a 1px border (`surface_border`) to define edges.
- **Top Level:** Floating elements like tooltips or active AI status indicators utilize a subtle backdrop blur (12px) and a very soft, diffused shadow (0px 8px 24px rgba(0,0,0,0.5)) to appear lifted.
- **Glows:** Primary buttons and active AI states may have a very low-opacity outer glow using the primary or secondary accent colors to suggest "energy."

## Shapes
The shape language follows a **Rounded** philosophy to soften the technical nature of AI.
- **Core Elements:** Main action buttons and cards use a 12px radius (`rounded-lg`).
- **Input Fields:** Large input containers for AI prompts use a 16px radius (`rounded-xl`) to feel like a friendly, contained space.
- **Small Elements:** Chips, tags, and checkboxes use a 4px-6px radius for a sharper, more precise look.

## Components
- **Buttons:** Primary buttons feature a solid electric blue fill with white text. Secondary buttons use a ghost style with a subtle `surface_border`.
- **AI Prompt Input:** A large, prominent container with a gradient border (Blue-to-Purple). It should feature a "shimmer" effect when the AI is processing.
- **Cards:** Used for history or suggestion templates. They feature a slight hover state where the background color lightens by 2% and the border opacity increases.
- **Chips:** Small, rounded indicators for "Skills" or "Agents." These use a semi-transparent background of the primary color with high-contrast text.
- **Lists:** Clean, borderless entries with 8px vertical padding and a subtle divider line for organization.
- **Status Indicators:** Use the Royal Purple and Soft Orange for pulses and progress bars to differentiate from standard system alerts.