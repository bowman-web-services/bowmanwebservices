# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

**Owner:** Tom Bowman / Bowman Web Services LLC
**Stack:** Hugo - Netlify - Goldmark unsafe=true

---

## Build Commands

```bash
# Local dev server (with drafts)
hugo server -D

# Production build (matches Netlify)
hugo --gc --minify

# Build output goes to public/ -- never edit directly
```

No test suite, linter, or package manager -- pure Hugo static site.

---

## Architecture

**Business:** Bowman Web Services is Tom's web services agency. The site markets SEO, web development, and vacation club marketing services. Positioning: "one guy with AI" doing agency-level work, performance-based pricing, anti-agency philosophy where clients own their digital assets.

**Site structure:**
- 3 money pages: Performance-Based SEO, Website Rescue, Vacation Club Marketing
- 6 case studies with real Google Search Console data
- 12 service pages
- 8 location pages (Volusia County FL focus)
- Pricing tiers with revenue share option
- Full About page, Privacy Policy, Terms of Service (includes AI communication disclosures)

**Analytics:**
- GTM: GTM-TNBL4QW
- GA4: G-BQ4JY2J0TJ

**Deploy:** Netlify at tourmaline-mandazi-d6fb40.netlify.app (DNS flip from SiteGround pending)

---

## Folder Structure

| Path | Purpose |
|---|---|
| content/ | Hugo markdown pages |
| layouts/ | Hugo templates |
| static/ | Images, CSS, JS |
| public/ | Built output -- never edit directly |
| hugo.toml | Site config |
| context/ | Business knowledge -- read only what's relevant |
| skills/ | Repeatable task recipes -- follow exactly |
| inbox/ | Drop files here for processing |
| outbox/ | Finished deliverables go here for Tom's review |
| archive/ | Old versions and reference material |

---

## Rules

1. **Email:** Only use DBIM@live.com or contact@bowmanwebservices.com. Never fabricate email addresses.
2. **Phone:** Do not invent phone numbers. Check hugo.toml or context files for real numbers.
3. **No fabricated data.** Case studies reference real Search Console screenshots. Never invent metrics.
4. **Pricing:** Reference actual pricing tiers from content files. Do not make up pricing.
5. **Don't overwrite existing pages** without confirming with Tom first.
6. **Complex tasks:** Write a plan in outbox/ first, get Tom's approval, then execute.
7. **After corrections:** Update the relevant skill or context file immediately so it doesn't repeat.
8. **Check skills/ before content tasks.** If a skill exists for the task, follow its process exactly.
9. **public/ is build output.** Never edit, never commit to git.

---

## YouTube Playlists

Auto-curated video playlists feature installed 2026-03-30.

**Location**: scripts/youtube_playlist.py, layouts/shortcodes/youtube-playlist.html, data/playlists/

**Run playlists**: `export YOUTUBE_API_KEY=... && python3 scripts/youtube_playlist.py --config playlists.json`

**Usage in content**: `{{< youtube-playlist data="playlists/seo-tips" layout="player" heading="SEO Best Practices" >}}`

**Generated files**:
- data/playlists/seo-tips.json
- data/playlists/local-marketing.json
- data/playlists/hugo-tutorial.json

**Shortcode params**:
- data (required): path to playlists JSON file (without .json)
- layout: "player" (embedded playlist) or "grid" (thumbnail grid)
- heading: optional h2 title above playlist

---

## Quick Reference

- **Owner:** Tom Bowman, Bowman Web Services LLC, Port Orange FL
- **Email:** DBIM@live.com (personal) - contact@bowmanwebservices.com (business)
- **Experience:** 28+ years self-employed, web/SEO since 2009
- **Methodology:** Organic SEO only, zero ad spend, millions of impressions across portfolio
- **Tone:** Direct, no-fluff, actionable. Tom has deep business experience -- don't over-explain basics.
