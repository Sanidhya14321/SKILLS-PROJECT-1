---
name: themes-generator
description: >
  Generates a complete, consistent design system — color palettes, typography scales, spacing,
  shadows, border radii, and CSS/JSON design tokens — for any web project.
  Always trigger this skill FIRST in any new project before frontend-design or app-integration.
  Also use when the user says "give it a theme", "style the app", "make a design system",
  "create a color palette", "brand the app", or "generate tokens". The output of this skill
  is consumed by frontend-design and all other UI-related skills.
---

# Themes Generator Skill

Produces a **complete, production-ready design system** that every other UI skill consumes.
Run this ONCE per project, early. Re-run only when the brand direction changes.

---

## Step 1: Capture Brand Intent

Ask (or infer from context) the following. If a project brief or scraper output exists, extract from it.

| Signal | Examples |
|---|---|
| **Industry** | SaaS, e-commerce, fintech, healthcare, creative agency, blog |
| **Mood** | Trust/authoritative, playful/fun, luxury/premium, minimal/clean, bold/disruptive |
| **Audience** | Developers, consumers, enterprise, Gen Z, professionals |
| **Existing brand** | Logo colors, fonts, any existing style guide |
| **Dark / Light** | Preference or both? |

---

## Step 2: Generate Palette

Derive a palette from the brand intent using these slots:

```
Primary        — Brand identity color (actions, links, CTAs)
Primary Dark   — Hover/pressed variant of primary
Secondary      — Supporting accent (highlights, badges)
Neutral 50–900 — Gray scale (backgrounds → text)
Success        — Green family (#10b981 range)
Warning        — Amber family (#f59e0b range)
Error          — Red family (#ef4444 range)
Info           — Blue family (#3b82f6 range)
Surface        — Card/panel background
Background     — Page background
On-Primary     — Text color on primary buttons
```

Rules:
- Primary color WCAG AA contrast against On-Primary (min 4.5:1).
- Neutral scale must have at least 9 steps.
- Never default to generic purple — choose something fitting the brand mood.

---

## Step 3: Generate Typography Scale

```
Font Pair:
  Display  — Distinctive character font for headings (Google Fonts / Bunny Fonts)
  Body     — Legible, neutral font for paragraphs and UI

Scale (rem-based, 1rem = 16px):
  --text-xs:   0.75rem  / 1rem line-height
  --text-sm:   0.875rem / 1.25rem
  --text-base: 1rem     / 1.5rem
  --text-lg:   1.125rem / 1.75rem
  --text-xl:   1.25rem  / 1.75rem
  --text-2xl:  1.5rem   / 2rem
  --text-3xl:  1.875rem / 2.25rem
  --text-4xl:  2.25rem  / 2.5rem
  --text-5xl:  3rem     / 1
  --text-6xl:  3.75rem  / 1

Weights: 400 (regular), 500 (medium), 600 (semibold), 700 (bold)
```

---

## Step 4: Generate Spacing, Radii, Shadows

```
Spacing (4px base grid):
  --space-1: 4px   --space-2: 8px    --space-3: 12px
  --space-4: 16px  --space-6: 24px   --space-8: 32px
  --space-12: 48px --space-16: 64px  --space-24: 96px

Border Radius:
  --radius-sm: 4px   --radius-md: 8px
  --radius-lg: 12px  --radius-xl: 16px  --radius-full: 9999px

Shadows (match brand mood — sharp for brutalist, soft for luxury):
  --shadow-sm, --shadow-md, --shadow-lg, --shadow-xl
  --shadow-inner, --shadow-none

Z-index scale:
  --z-base: 0  --z-dropdown: 10  --z-sticky: 20
  --z-overlay: 30  --z-modal: 40  --z-toast: 50
```

---

## Step 5: Output Files

### `design-tokens.css`
```css
:root {
  /* Colors */
  --color-primary: #...;
  --color-primary-dark: #...;
  /* ... all tokens ... */

  /* Typography */
  --font-display: 'FontName', serif;
  --font-body: 'FontName', sans-serif;
  /* ... scale ... */

  /* Spacing, radius, shadow */
  /* ... */
}

[data-theme="dark"] {
  /* Dark mode overrides */
}
```

### `theme.json`
```json
{
  "brand": "...",
  "mood": "...",
  "fonts": { "display": "...", "body": "..." },
  "colors": { "primary": "...", ... },
  "spacing": { ... },
  "radii": { ... }
}
```

### `tailwind.config.js` (if Tailwind is used)
Extend the `theme` block with all generated tokens so Tailwind utility classes stay in sync.

---

## Step 6: Dark Mode Strategy

Always generate both light and dark themes.
- Use `[data-theme="dark"]` selector on `:root` or `<html>`.
- All color tokens must have dark-mode overrides.
- Provide a `ThemeToggle` React component stub:

```jsx
const ThemeToggle = () => {
  const toggle = () => {
    const html = document.documentElement;
    html.dataset.theme = html.dataset.theme === 'dark' ? 'light' : 'dark';
  };
  return <button onClick={toggle}>Toggle Theme</button>;
};
```

---

## Handoff

After generating themes, output:

```
## Theme Handoff
- **Brand mood**: [descriptor]
- **Primary color**: [hex] — contrast ratio: [X:1]
- **Fonts**: [Display font] + [Body font] — Google Fonts import URL included
- **Files generated**: design-tokens.css, theme.json, tailwind.config.js
- **Dark mode**: ✅ Included via [data-theme="dark"]
- **Next step**: Pass design-tokens.css to frontend-design skill.
```
