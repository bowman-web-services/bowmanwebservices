# DESIGN.md — Bowman Web Services Main Site (bowmanwebservices.com)

> **Purpose:** This file defines the visual design system for bowmanwebservices.com. This is Tom Bowman's agency/hire-me site and the hub of the BWS portfolio. The design communicates: one operator, AI-native, 25 years of results. Fractional CMO and AI Implementation Lead positioning.

---

## Visual Identity & Atmosphere

BWS Main is a portfolio and authority site for Tom Bowman / Bowman Web Services LLC. It must communicate:

- **One-man army credibility** — not a faceless agency; a single expert operator with 25 years and a proven stack
- **AI-native authority** — this person builds AI agents, automation pipelines, and 10-property content networks; the design reflects that sophistication
- **Portfolio confidence** — the work speaks; the site showcases results, not promises
- **Blue-collar hustle meets tech stack** — Tom built a handyman business AND a travel content network AND an AI agent pipeline. The design respects both ends of that spectrum.

The visual atmosphere: clean, dark-accented professional — think premium agency landing page meets personal brand authority. Confident without being cold. Technical without being nerdy.

---

## Color Palette

| Token | Hex | Usage |
|-------|-----|-------|
| `--color-primary` | `#1B4F72` | Deep navy — primary identity color, CTAs |
| `--color-primary-dark` | `#154060` | Hover states |
| `--color-accent` | `#2E86AB` | Mid blue — links, highlights, badges |
| `--color-accent-bright` | `#00B4D8` | Bright cyan — tech/AI callouts, featured labels |
| `--color-bg-darkest` | `#0D1B2A` | Deep navy-black — hero, dark sections |
| `--color-bg-dark` | `#1B2A3B` | Dark sections |
| `--color-bg-light` | `#F4F6F9` | Cool off-white — alternating light sections |
| `--color-bg-white` | `#FFFFFF` | Cards, clean content areas |
| `--color-text-dark` | `#1A1A2E` | Near-black body text on light |
| `--color-text-light` | `#E8EDF2` | Body text on dark |
| `--color-text-muted` | `#6B7C93` | Secondary text, metadata |
| `--color-success` | `#27AE60` | Results/wins indicators |

**Gradient (hero):**
```css
background: linear-gradient(135deg, #0D1B2A 0%, #1B4F72 100%);
```

---

## Typography

**Design principle:** Professional authority. Clean modern sans for body. Strong display for headlines. Not flashy — credible.

**Font Stack:**
```css
font-family: 'DM Sans', 'Helvetica Neue', Arial, sans-serif;    /* headings */
font-family: 'DM Sans', 'Helvetica Neue', Arial, sans-serif;    /* body — same family, different weight */
```

Single font family — DM Sans. Clean, modern, slightly technical without being cold.

```html
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700&display=swap" rel="stylesheet">
```

**Type Scale:**
| Element | Weight | Size | Notes |
|---------|--------|------|-------|
| H1 (hero) | 700 | clamp(2.4rem, 5vw, 4rem) | |
| H2 (section) | 600 | clamp(1.7rem, 3vw, 2.5rem) | |
| H3 (card/feature) | 600 | 1.25rem | |
| Body | 400 | 1rem | Line height 1.75 |
| Body large (intros) | 300 | 1.2rem | Used for section openers |
| Tech label | 500 | 0.75rem | UPPERCASE, letter-spacing 0.1em, cyan color |
| CTA | 600 | 1rem | |

---

## Layout & Spacing

```css
--max-width-content: 1200px;
--max-width-prose: 720px;

--space-xs: 0.5rem;
--space-sm: 1rem;
--space-md: 2rem;
--space-lg: 4rem;
--space-xl: 6rem;
```

**Centering standard** (BWS-wide):
```css
body { text-align: center; }
.container { max-width: var(--max-width-content); margin: 0 auto; display: flex; flex-direction: column; align-items: center; }
```

---

## Hero Section

Dark gradient background (no video required — this is a professional site, not a resort). Alex the AI agent widget visible in the sticky header or as a floating element.

```css
.hero {
  background: linear-gradient(135deg, #0D1B2A 0%, #1B4F72 100%);
  min-height: 90vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-xl) var(--space-md);
  position: relative;
  overflow: hidden;
}
/* Subtle grid overlay for tech feel */
.hero::before {
  content: '';
  position: absolute;
  inset: 0;
  background-image: 
    linear-gradient(rgba(0,180,216,0.03) 1px, transparent 1px),
    linear-gradient(90deg, rgba(0,180,216,0.03) 1px, transparent 1px);
  background-size: 60px 60px;
}
.hero-content { position: relative; z-index: 2; color: var(--color-text-light); }
.hero-label { font-size: 0.75rem; font-weight: 500; text-transform: uppercase; letter-spacing: 0.12em; color: var(--color-accent-bright); margin-bottom: var(--space-sm); }
```

---

## Portfolio Grid

The network IS the product. The portfolio section is the most important section on this site.

```css
.portfolio-card {
  background: var(--color-bg-white);
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 16px rgba(0,0,0,0.08);
  border-top: 4px solid var(--color-accent);
  transition: transform 0.2s, box-shadow 0.2s;
}
.portfolio-card:hover { transform: translateY(-5px); box-shadow: 0 12px 32px rgba(0,0,0,0.14); }
.portfolio-card-img { width: 100%; aspect-ratio: 16/9; object-fit: cover; }
.portfolio-card-body { padding: 1.5rem; text-align: center; }
.portfolio-card-category {
  font-size: 0.7rem; font-weight: 500; text-transform: uppercase;
  letter-spacing: 0.1em; color: var(--color-accent-bright);
  margin-bottom: 0.5rem;
}
.portfolio-card h3 { font-size: 1.2rem; font-weight: 600; margin-bottom: 0.5rem; }
.portfolio-card-stats {
  display: flex;
  justify-content: center;
  gap: var(--space-md);
  margin-top: var(--space-sm);
  font-size: 0.85rem;
  color: var(--color-text-muted);
}
```

Each portfolio card shows: site name, category tag, screenshot/image, one key stat (e.g., "1,700+ pages", "10 AI agents").

---

## Tech Stack / Skills Display

A visual representation of the BWS stack — used on the hire-me / services page:

```css
.tech-grid {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--space-sm);
  max-width: var(--max-width-prose);
}
.tech-badge {
  background: var(--color-bg-dark);
  color: var(--color-accent-bright);
  border: 1px solid rgba(0,180,216,0.2);
  border-radius: 4px;
  padding: 0.4rem 1rem;
  font-size: 0.85rem;
  font-weight: 500;
}
```

Stack includes: Hugo, Netlify, N8N, Telnyx AI, Airtable, Notion, GitHub Actions, Brevo, Fastmail, GA4/GTM, Claude API, Supabase, Cloudflare.

---

## Alex the AI Agent Widget

Alex is always present on BWS Main. Widget embed visible in header (sticky) or as floating action button.

- Phone: +1 (386) 384-8445
- Full agent ID: `assistant-7321e7b4-427f-4d22-b6ca-d153ee784cb8`
- The widget uses the canonical BWS Telnyx embed pattern (see Code Vault)
- `Permissions-Policy: microphone=(self)` REQUIRED in `netlify.toml`

---

## Section Rhythm — Homepage

1. **Hero** — dark gradient + grid texture — headline + Alex widget CTA
2. **Credibility band** — `--color-bg-light` — stat bar: years in business, sites built, AI agents deployed
3. **Portfolio grid** — white — all 10+ BWS properties with cards
4. **Services section** — `--color-bg-dark` — Fractional CMO, AI Implementation, Site Build offerings
5. **Tech stack** — `--color-bg-light` — visual badge grid of all tools
6. **About/origin story** — white — brief Tom bio, 25-year arc
7. **Pull quote / manifesto** — dark — the "one guy with a full agency stack" angle
8. **Contact / hire CTA** — `--color-primary` gradient — talk to Alex + contact form

---

## Offering Pages (Services)

Each service has its own page. Design tone shifts slightly per offering:

| Offering | Tone |
|----------|------|
| Fractional CMO | Corporate-adjacent — clean, results-first |
| AI Implementation Lead | Tech-forward — use cyan accents heavily |
| Site Build + SEO | Pragmatic — portfolio proof, clear deliverables |

---

## Design Guardrails

- ❌ No purple gradients or playful colors — this is a professional authority site
- ❌ No testimonials from fake-sounding names — real results and real metrics only
- ❌ No "agency speak" in copy ("leverage synergies", "holistic approach") — Tom's voice is direct
- ❌ No cluttered hero — one clear value prop, one CTA
- ✅ Alex widget always accessible — never buried
- ✅ Portfolio section always above the fold on scroll (within first 3 sections)
- ✅ Every page links to at least 3 BWS portfolio properties
- ✅ Mobile first — Tom's prospects will check on phone

---

## File Naming

All BWS Main assets prefixed `bws-`:
- `bws-styles.css`, `bws-DESIGN.md`
- Portfolio images: `bws-portfolio-{property}.webp`

---

*Last updated: 2026-04-15 by Claude for Tom Bowman / Bowman Web Services LLC*
*Alex agent widget: assistant-7321e7b4-427f-4d22-b6ca-d153ee784cb8*
