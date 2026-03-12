---
name: website-scraper
description: >
  Scrapes, analyzes, and extracts structured data from websites for use in project generation.
  Trigger this skill when the user says "scrape this website", "extract content from URL",
  "clone this site's structure", "use this site as reference", "replicate this design",
  "pull data from this page", or provides a URL with intent to build something similar.
  Output feeds directly into themes-generator (for brand extraction), frontend-design
  (for layout reference), and backend-crm (for data modeling). Always use this skill
  when a URL is the primary source of truth for a project.
---

# Website Scraper Skill

Extracts structured, actionable data from target websites to power the rest of the copilot pipeline.
This skill is typically the **first step** when a real-world site is the reference.

---

## Step 1: Determine Scrape Objective

Identify WHY we are scraping before choosing HOW.

| Objective | What to extract |
|---|---|
| **Clone / replicate** | Layout structure, colors, fonts, component patterns, copy |
| **Data extraction** | Tables, product listings, articles, pricing, contacts |
| **Brand analysis** | Logo, palette, typography, tone of voice |
| **Competitor analysis** | Features, content structure, UX patterns |
| **Content migration** | Posts, pages, metadata, media URLs |

---

## Step 2: Scrape Strategy

### 2a. Static Pages (HTML/CSS)
Use `web_fetch` to retrieve the raw HTML. Then parse:
- `<meta>` tags → title, description, OG data
- `<link rel="stylesheet">` → external stylesheet URLs (fetch each)
- Inline `<style>` blocks → design tokens, color variables
- Google Fonts `<link>` → extract font families
- CSS custom properties (`--*`) → design token candidates
- `<nav>`, `<header>`, `<footer>` → navigation structure
- `<main>` content sections → page layout regions
- All `<a href>` within nav → site map

### 2b. Color & Font Extraction
From fetched CSS:
```
1. Collect all hex (#xxx, #xxxxxx), rgb(), hsl() values
2. Cluster by frequency → top 5 = primary palette
3. Identify background vs foreground vs accent by usage context
4. Extract font-family declarations → map to Google Fonts names
```

### 2c. Component Pattern Recognition
Identify recurring HTML structures:
- Card patterns (`<div class="card">` or equivalent)
- CTA buttons (look for prominent `<a>` or `<button>` in hero sections)
- Navigation pattern (horizontal nav, sidebar, hamburger)
- Hero layout (full-width, split, centered)
- Footer structure (columns, links, copyright)

### 2d. Content Structure
Extract:
- H1–H3 text → hierarchy and tone of voice
- Primary CTA text → value proposition
- Feature lists → product capabilities
- Pricing tiers (if present) → data model for backend

---

## Step 3: Structured Output Format

Always output a `scrape-report.json`:

```json
{
  "url": "https://...",
  "scraped_at": "ISO8601 timestamp",
  "meta": {
    "title": "...",
    "description": "...",
    "og_image": "..."
  },
  "brand": {
    "primary_color": "#...",
    "palette": ["#...", "#...", "..."],
    "fonts": {
      "display": "...",
      "body": "..."
    },
    "logo_url": "...",
    "mood": "inferred mood descriptor"
  },
  "layout": {
    "navigation": "horizontal | sidebar | hamburger",
    "hero_style": "full-width | split | centered | none",
    "layout_columns": 1 | 2 | 3,
    "has_sidebar": true | false,
    "footer_columns": 3
  },
  "content": {
    "tagline": "...",
    "cta_primary": "...",
    "sections": ["hero", "features", "pricing", "testimonials", "footer"],
    "features": ["Feature 1", "Feature 2"],
    "pricing_tiers": [
      { "name": "Free", "price": "$0", "features": [] },
      { "name": "Pro", "price": "$29/mo", "features": [] }
    ]
  },
  "sitemap": ["/", "/about", "/pricing", "/blog"],
  "tech_stack": {
    "detected_frameworks": ["React", "Tailwind"],
    "analytics": ["Google Analytics", "Hotjar"],
    "chat_widgets": ["Intercom"]
  },
  "data_models": [
    {
      "name": "Product",
      "fields": ["id", "name", "price", "description", "category"]
    }
  ],
  "recommended_skills": ["themes-generator", "frontend-design", "backend-crm"]
}
```

---

## Step 4: Downstream Handoff

After scraping, automatically trigger downstream skills with extracted data:

1. **→ themes-generator**: Pass `brand.palette`, `brand.fonts`, `brand.mood`
2. **→ frontend-design**: Pass `layout`, `content.sections`, `content.features`
3. **→ backend-crm**: Pass `data_models`, `content.pricing_tiers`

Output a summary:

```
## Scrape Handoff
- **URL**: [url]
- **Brand mood**: [mood] | Primary color: [hex]
- **Fonts detected**: [display] + [body]
- **Page sections found**: [list]
- **Data models inferred**: [list]
- **Sitemap pages**: [count]
- **Next step**: themes-generator will receive palette + fonts. frontend-design will receive layout blueprint.
```

---

## Ethics & Compliance Rules

- Only scrape publicly accessible pages (no login-required content).
- Respect `robots.txt` — check `[domain]/robots.txt` before scraping.
- Do not reproduce copyrighted text verbatim — extract structure and metadata only.
- Do not extract personal data (emails, names, addresses) from public listings.
- Rate-limit requests: no more than 1 page/second.
