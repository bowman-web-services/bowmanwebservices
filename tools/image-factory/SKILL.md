---
name: image-factory
description: "Create branded images from free stock photo APIs (Unsplash + Pexels) with text overlays, color bars, and consistent sizing. Use this skill whenever the user asks to create blog images, social media graphics, branded headers, promotional images, website hero images, or any visual content that combines stock photography with text/branding. Also trigger when the user mentions 'image factory', 'make me images', 'blog graphics', 'header images', 'social cards', 'branded images', or wants batch image creation for any website or business. Works across all BWS properties — SandosPromo, DaytonaHandy, BWS, VacationClubPromo, AllegedFraud."
---

# Image Factory Skill

Creates professional branded images by combining free stock photos (Unsplash + Pexels) with text overlays, gradient bars, and consistent sizing.

## How It Works

1. **Search** both Unsplash and Pexels APIs for relevant photos
2. **Download** the best matches at high resolution
3. **Apply branding** — text overlay, gradient color bar, optional subtitle, consistent sizing
4. **Output** finished images ready for Hugo blogs, social media, or web use

## Quick Start

Run the script at `scripts/image_factory.py` with the appropriate arguments.

### Basic Usage

```bash
python3 /mnt/skills/user/image-factory/scripts/image_factory.py \
  --query "beach resort cancun" \
  --title "Sandos Caracol Resort" \
  --count 3 \
  --size blog \
  --output /home/claude/images \
  --source both
```

### Parameters

| Param | Description | Default |
|-------|-------------|---------|
| `--query` | Search term for stock photos | Required |
| `--title` | Main text overlay on the image | Optional |
| `--subtitle` | Smaller text below the title | Optional |
| `--count` | Number of images to generate (1-10) | 3 |
| `--size` | Preset size: `blog` (1200x630), `social` (1080x1080), `hero` (1920x1080), `story` (1080x1920) | blog |
| `--width` | Custom width (overrides --size) | — |
| `--height` | Custom height (overrides --size) | — |
| `--output` | Output directory | /home/claude/images |
| `--source` | Image source: `unsplash`, `pexels`, or `both` | both |
| `--bar-color` | Hex color for gradient bar (e.g., #1a5276) | #1a1a2e |
| `--bar-position` | Position of gradient bar: `bottom`, `top`, `none` | bottom |
| `--bar-height` | Height of gradient bar as fraction of image (0.0-0.5) | 0.35 |
| `--font-size` | Title font size in pixels | Auto-calculated |
| `--text-color` | Hex color for text | #ffffff |
| `--opacity` | Gradient bar opacity (0.0-1.0) | 0.85 |
| `--no-text` | Download images without any overlay | false |

### Size Presets

- **blog**: 1200×630 — Hugo blog headers, OpenGraph images
- **social**: 1080×1080 — Instagram, Facebook posts
- **hero**: 1920×1080 — Website hero banners
- **story**: 1080×1920 — Instagram/Facebook stories

### Brand Presets (use --bar-color)

- SandosPromo: `#0e4b6e` (ocean blue)
- DaytonaHandy: `#2d5016` (forest green)
- BWS: `#1a1a2e` (dark navy)
- AllegedFraud: `#8b0000` (dark red)

### Examples

**SandosPromo blog headers:**
```bash
python3 /mnt/skills/user/image-factory/scripts/image_factory.py \
  --query "luxury resort pool mexico" \
  --title "All-Inclusive Paradise" \
  --subtitle "Sandos Caracol • Playa del Carmen" \
  --count 5 \
  --size blog \
  --bar-color "#0e4b6e" \
  --output /home/claude/images
```

**DaytonaHandy social posts:**
```bash
python3 /mnt/skills/user/image-factory/scripts/image_factory.py \
  --query "home repair handyman tools" \
  --title "Expert Handyman Service" \
  --subtitle "Daytona Beach • Port Orange" \
  --size social \
  --bar-color "#2d5016" \
  --output /home/claude/images
```

**Raw stock photos (no overlay):**
```bash
python3 /mnt/skills/user/image-factory/scripts/image_factory.py \
  --query "caribbean beach sunset" \
  --count 5 \
  --no-text \
  --size hero \
  --output /home/claude/images
```

## API Keys

The script reads API keys from environment variables:
- `UNSPLASH_ACCESS_KEY` — Get from unsplash.com/developers
- `PEXELS_API_KEY` — Get from pexels.com/api

If env vars are not set, pass them directly:
```bash
UNSPLASH_ACCESS_KEY="xxx" PEXELS_API_KEY="yyy" python3 scripts/image_factory.py ...
```

## Output

- Images are saved as `{query}_{N}.png` in the output directory
- Script prints the full path of each generated image
- Attribution info is printed for each image (Unsplash requires attribution)

## After Running

After generating images, copy them to `/mnt/user-data/outputs/` and use `present_files` to make them available for download. Or copy directly into a Hugo site's `static/images/` directory for deployment.

## Licensing Notes

- **Unsplash**: Free for commercial use. Attribution appreciated but not required.
- **Pexels**: Free for commercial use. No attribution required.
