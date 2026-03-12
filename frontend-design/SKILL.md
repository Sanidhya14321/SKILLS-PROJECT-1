---
name: frontend-design
description: >
  Generates production-grade, visually distinctive frontend UIs for full-stack web projects.
  Trigger this skill whenever the user asks to build a webpage, UI component, dashboard, landing page,
  admin panel, SaaS frontend, or any visual interface — even if they just say "make it look good" or
  "build the frontend". Works in concert with themes-generator for consistent design tokens, and
  app-integration for wiring up API calls. Always use this skill for any frontend/UI task.
---

# Frontend Design Skill

Produces **complete, working, production-quality** frontend code — not mockups.
Integrates seamlessly with the `themes-generator` (for tokens/CSS vars) and `app-integration` (for API wiring).

---

## Step 0: Check for Theme

Before writing any code, check if a `theme.json` or `design-tokens.css` exists in the project.
- If yes → import/apply those tokens directly (never override them).
- If no → call `themes-generator` first, then proceed.

---

## Step 1: Design Thinking

Commit to a **bold, specific aesthetic direction** before writing a single line of code.

| Dimension | Questions to answer |
|---|---|
| **Purpose** | What problem does this UI solve? Who is the user? |
| **Tone** | Pick ONE extreme: brutalist, editorial, luxury, playful, retro, industrial, soft, etc. |
| **Differentiation** | What's the one thing a user will remember about this interface? |
| **Stack** | React (preferred), Vue, or vanilla HTML/CSS/JS? |

> **Rule**: Bold maximalism and refined minimalism both work — the key is **intentionality**.

---

## Step 2: Architecture

For any project > single component, scaffold this structure:

```
src/
  components/        # Atomic components (Button, Card, Input, Modal…)
  layouts/           # Page layouts (Shell, Sidebar, AuthLayout…)
  pages/             # Route-level pages
  hooks/             # Custom React hooks
  lib/               # API clients, utils
  styles/            # Global CSS, design tokens
  assets/            # Icons, images
```

---

## Step 3: Implementation Rules

### Typography
- Always choose **distinctive**, context-matched fonts from Google Fonts or Bunny Fonts.
- Pair a display font with a body font — never use Inter, Roboto, Arial, or system-ui as the primary.
- Define a clear type scale: `--text-xs` through `--text-6xl`.

### Color
- Use CSS custom properties (`--color-*`) sourced from `themes-generator`.
- Dominant color + 1–2 sharp accent colors beats evenly distributed palettes.
- Never use purple-gradient-on-white as a default.

### Motion
- CSS transitions for hover/focus states.
- Use `@keyframes` for page load reveals (staggered with `animation-delay`).
- Motion library for React when available.
- Rule: **one orchestrated entrance animation** > scattered micro-interactions.

### Layout
- Use CSS Grid for page structure, Flexbox for component internals.
- Embrace asymmetry, overlap, diagonal flow, and generous negative space.
- Mobile-first, responsive at `sm / md / lg / xl` breakpoints.

### Accessibility
- Semantic HTML (`<nav>`, `<main>`, `<article>`, `<section>`).
- ARIA labels on interactive elements.
- Min contrast ratio 4.5:1 for body text, 3:1 for large text.
- Keyboard navigation and visible focus rings.

### Code Quality
- No inline styles except dynamic values.
- All strings externalized (i18n-ready).
- PropTypes or TypeScript interfaces for all components.
- No hardcoded API URLs — use env vars (`VITE_API_BASE_URL`).

---

## Step 4: Component Checklist

For each component:
- [ ] Responsive across all breakpoints
- [ ] Loading state handled (skeleton or spinner)
- [ ] Empty state handled (meaningful placeholder)
- [ ] Error state handled (inline error message)
- [ ] Interactive states: hover, focus, active, disabled
- [ ] Accessible (keyboard + screen reader)

---

## Step 5: Handoff

After generating frontend code, output:

```
## Frontend Handoff
- **Framework**: [React/Vue/HTML]
- **Theme**: [Token file used or generated]
- **Entry point**: [src/main.jsx or index.html]
- **API integration points**: [list of endpoints consumed]
- **Next step**: Run `app-integration` to wire up backend API calls.
```

---

## Anti-patterns (NEVER do these)

- No generic AI-slop aesthetics (purple gradients, Inter font, card-heavy layouts).
- No hardcoded mock data left in production code.
- No `useState` for server state — use React Query or SWR.
- No business logic in components — extract to hooks or lib/.
- No `!important` in CSS.
