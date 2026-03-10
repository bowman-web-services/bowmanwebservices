# Bowman Web Services - Website

Hugo static site for bowmanwebservices.com

## Tech Stack
- Hugo (static site generator)
- Netlify (hosting + CDN)
- Custom theme (no submodules)

## Development

```bash
# Install Hugo (if needed)
# brew install hugo (Mac) or download from gohugo.io

# Run local dev server
hugo server -D

# Build for production
hugo --gc --minify

# Deploy to Netlify
netlify deploy --dir=public --prod
```

## Structure

- `/content/` - All page content (Markdown)
- `/themes/bws-theme/` - Custom theme (vendored, not submodule)
- `/static/` - Images and static assets
- `/public/` - Build output (gitignored)

## DO NOT
- Commit /public directory
- Use git submodules
- Store large images in git history

## Deployment
Netlify is configured to auto-deploy on push to main branch.
Manual deploy: `hugo && netlify deploy --dir=public --prod`
