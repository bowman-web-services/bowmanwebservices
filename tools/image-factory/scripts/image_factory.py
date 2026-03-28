#!/usr/bin/env python3
"""
Image Factory — Fetch stock photos from Unsplash/Pexels and apply branded overlays.
Part of the BWS Image Factory skill.
"""

import argparse
import os
import sys
import json
import hashlib
from io import BytesIO
from urllib.request import urlopen, Request
from urllib.parse import quote_plus
from pathlib import Path

try:
    from PIL import Image, ImageDraw, ImageFont, ImageFilter
except ImportError:
    print("ERROR: Pillow not installed. Run: pip install Pillow --break-system-packages")
    sys.exit(1)

# ---------------------------------------------------------------------------
# Size presets
# ---------------------------------------------------------------------------
SIZE_PRESETS = {
    "blog": (1200, 630),
    "social": (1080, 1080),
    "hero": (1920, 1080),
    "story": (1080, 1920),
}

# ---------------------------------------------------------------------------
# API fetchers
# ---------------------------------------------------------------------------

def search_unsplash(query, count, api_key):
    """Search Unsplash for photos. Returns list of dicts with url, photographer, link."""
    url = f"https://api.unsplash.com/search/photos?query={quote_plus(query)}&per_page={min(count * 2, 30)}&orientation=landscape"
    req = Request(url, headers={"Authorization": f"Client-ID {api_key}"})
    try:
        with urlopen(req, timeout=15) as resp:
            data = json.loads(resp.read())
        results = []
        for r in data.get("results", []):
            results.append({
                "url": r["urls"]["regular"],
                "download_url": r["urls"]["full"],
                "photographer": r["user"]["name"],
                "source": "unsplash",
                "link": r["links"]["html"],
                "id": r["id"],
            })
        return results
    except Exception as e:
        print(f"  ⚠ Unsplash search failed: {e}")
        return []


def search_pexels(query, count, api_key):
    """Search Pexels for photos. Returns list of dicts with url, photographer, link."""
    url = f"https://api.pexels.com/v1/search?query={quote_plus(query)}&per_page={min(count * 2, 30)}&orientation=landscape"
    req = Request(url, headers={"Authorization": api_key, "User-Agent": "ImageFactory/1.0"})
    try:
        with urlopen(req, timeout=15) as resp:
            data = json.loads(resp.read())
        results = []
        for p in data.get("photos", []):
            results.append({
                "url": p["src"]["large2x"],
                "download_url": p["src"]["original"],
                "photographer": p["photographer"],
                "source": "pexels",
                "link": p["url"],
                "id": str(p["id"]),
            })
        return results
    except Exception as e:
        print(f"  ⚠ Pexels search failed: {e}")
        return []


def download_image(url):
    """Download an image from URL and return as PIL Image."""
    req = Request(url, headers={"User-Agent": "ImageFactory/1.0"})
    with urlopen(req, timeout=30) as resp:
        return Image.open(BytesIO(resp.read())).convert("RGBA")


# ---------------------------------------------------------------------------
# Image processing
# ---------------------------------------------------------------------------

def hex_to_rgba(hex_color, alpha=255):
    """Convert hex color string to RGBA tuple."""
    hex_color = hex_color.lstrip("#")
    r, g, b = int(hex_color[0:2], 16), int(hex_color[2:4], 16), int(hex_color[4:6], 16)
    return (r, g, b, alpha)


def crop_and_resize(img, target_width, target_height):
    """Smart crop and resize to target dimensions, preserving aspect ratio."""
    img_ratio = img.width / img.height
    target_ratio = target_width / target_height

    if img_ratio > target_ratio:
        # Image is wider — crop sides
        new_width = int(img.height * target_ratio)
        left = (img.width - new_width) // 2
        img = img.crop((left, 0, left + new_width, img.height))
    else:
        # Image is taller — crop top/bottom (favor top third for portraits)
        new_height = int(img.width / target_ratio)
        top = min((img.height - new_height) // 3, img.height - new_height)
        img = img.crop((0, top, img.width, top + new_height))

    return img.resize((target_width, target_height), Image.LANCZOS)


def find_font(size):
    """Find a usable font, falling back through common system paths."""
    font_paths = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
        "/usr/share/fonts/truetype/freefont/FreeSansBold.ttf",
        "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf",
        "/usr/share/fonts/TTF/DejaVuSans-Bold.ttf",
    ]
    for path in font_paths:
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    # Last resort — Pillow's built-in font (small but works)
    return ImageFont.load_default()


def find_font_regular(size):
    """Find a regular weight font for subtitles."""
    font_paths = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
        "/usr/share/fonts/truetype/freefont/FreeSans.ttf",
        "/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf",
    ]
    for path in font_paths:
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def apply_gradient_bar(img, bar_color_hex, bar_position, bar_height_frac, opacity):
    """Apply a gradient color bar to the image."""
    w, h = img.size
    bar_h = int(h * bar_height_frac)

    # Create gradient overlay
    overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)

    base_color = hex_to_rgba(bar_color_hex)

    if bar_position == "bottom":
        for y in range(bar_h):
            # Gradient from transparent at top to opaque at bottom
            progress = y / bar_h
            alpha = int(progress * progress * 255 * opacity)  # Quadratic ease-in
            color = (*base_color[:3], alpha)
            draw.line([(0, h - bar_h + y), (w, h - bar_h + y)], fill=color)
    elif bar_position == "top":
        for y in range(bar_h):
            progress = 1 - (y / bar_h)
            alpha = int(progress * progress * 255 * opacity)
            color = (*base_color[:3], alpha)
            draw.line([(0, y), (w, y)], fill=color)

    return Image.alpha_composite(img, overlay)


def apply_text_overlay(img, title, subtitle, text_color_hex, font_size, bar_position, bar_height_frac):
    """Apply title and subtitle text to the image."""
    w, h = img.size
    draw = ImageDraw.Draw(img)
    text_color = hex_to_rgba(text_color_hex)

    # Auto-calculate font size if not specified
    if font_size is None:
        # Scale based on image width, capped for readability
        font_size = max(24, min(int(w * 0.045), 72))

    title_font = find_font(font_size)
    subtitle_font = find_font_regular(max(16, int(font_size * 0.55)))

    # Calculate text position
    margin_x = int(w * 0.05)

    if bar_position == "bottom":
        bar_h = int(h * bar_height_frac)
        # Position text in the lower portion of the gradient
        text_area_top = h - int(bar_h * 0.7)

        if title:
            # Word wrap if title is too long
            lines = wrap_text(title, title_font, w - margin_x * 2, draw)
            y = text_area_top
            for line in lines:
                # Draw shadow
                draw.text((margin_x + 2, y + 2), line, font=title_font, fill=(0, 0, 0, 180))
                draw.text((margin_x, y), line, font=title_font, fill=text_color)
                bbox = draw.textbbox((0, 0), line, font=title_font)
                y += bbox[3] - bbox[1] + 6

            if subtitle:
                y += 4
                draw.text((margin_x + 1, y + 1), subtitle, font=subtitle_font, fill=(0, 0, 0, 150))
                draw.text((margin_x, y), subtitle, font=subtitle_font, fill=text_color)
        elif subtitle:
            draw.text((margin_x + 1, text_area_top + 1), subtitle, font=subtitle_font, fill=(0, 0, 0, 150))
            draw.text((margin_x, text_area_top), subtitle, font=subtitle_font, fill=text_color)

    elif bar_position == "top":
        text_area_top = int(h * 0.05)
        if title:
            lines = wrap_text(title, title_font, w - margin_x * 2, draw)
            y = text_area_top
            for line in lines:
                draw.text((margin_x + 2, y + 2), line, font=title_font, fill=(0, 0, 0, 180))
                draw.text((margin_x, y), line, font=title_font, fill=text_color)
                bbox = draw.textbbox((0, 0), line, font=title_font)
                y += bbox[3] - bbox[1] + 6
            if subtitle:
                y += 4
                draw.text((margin_x + 1, y + 1), subtitle, font=subtitle_font, fill=(0, 0, 0, 150))
                draw.text((margin_x, y), subtitle, font=subtitle_font, fill=text_color)

    elif bar_position == "none":
        # Center text with shadow for readability
        if title:
            lines = wrap_text(title, title_font, w - margin_x * 2, draw)
            total_h = sum(draw.textbbox((0, 0), l, font=title_font)[3] for l in lines) + 6 * (len(lines) - 1)
            if subtitle:
                total_h += draw.textbbox((0, 0), subtitle, font=subtitle_font)[3] + 10
            y = (h - total_h) // 2
            for line in lines:
                bbox = draw.textbbox((0, 0), line, font=title_font)
                lw = bbox[2] - bbox[0]
                x = (w - lw) // 2
                # Heavier shadow for no-bar mode
                for dx, dy in [(-2,-2),(2,-2),(-2,2),(2,2),(0,-2),(0,2),(-2,0),(2,0)]:
                    draw.text((x+dx, y+dy), line, font=title_font, fill=(0,0,0,200))
                draw.text((x, y), line, font=title_font, fill=text_color)
                y += bbox[3] - bbox[1] + 6
            if subtitle:
                y += 4
                bbox = draw.textbbox((0, 0), subtitle, font=subtitle_font)
                lw = bbox[2] - bbox[0]
                x = (w - lw) // 2
                for dx, dy in [(-1,-1),(1,-1),(-1,1),(1,1)]:
                    draw.text((x+dx, y+dy), subtitle, font=subtitle_font, fill=(0,0,0,180))
                draw.text((x, y), subtitle, font=subtitle_font, fill=text_color)

    return img


def wrap_text(text, font, max_width, draw):
    """Wrap text to fit within max_width."""
    words = text.split()
    lines = []
    current = ""
    for word in words:
        test = f"{current} {word}".strip()
        bbox = draw.textbbox((0, 0), test, font=font)
        if bbox[2] - bbox[0] <= max_width:
            current = test
        else:
            if current:
                lines.append(current)
            current = word
    if current:
        lines.append(current)
    return lines or [text]


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

def main():
    parser = argparse.ArgumentParser(description="Image Factory — branded stock photo generator")
    parser.add_argument("--query", required=True, help="Search query for stock photos")
    parser.add_argument("--title", default=None, help="Main text overlay")
    parser.add_argument("--subtitle", default=None, help="Subtitle text")
    parser.add_argument("--count", type=int, default=3, help="Number of images (1-10)")
    parser.add_argument("--size", default="blog", choices=SIZE_PRESETS.keys(), help="Size preset")
    parser.add_argument("--width", type=int, default=None, help="Custom width")
    parser.add_argument("--height", type=int, default=None, help="Custom height")
    parser.add_argument("--output", default="/home/claude/images", help="Output directory")
    parser.add_argument("--source", default="both", choices=["unsplash", "pexels", "both"])
    parser.add_argument("--bar-color", default="#1a1a2e", help="Hex color for gradient bar")
    parser.add_argument("--bar-position", default="bottom", choices=["bottom", "top", "none"])
    parser.add_argument("--bar-height", type=float, default=0.35, help="Bar height as fraction (0.0-0.5)")
    parser.add_argument("--font-size", type=int, default=None, help="Title font size in px")
    parser.add_argument("--text-color", default="#ffffff", help="Text color hex")
    parser.add_argument("--opacity", type=float, default=0.85, help="Gradient opacity (0.0-1.0)")
    parser.add_argument("--no-text", action="store_true", help="Download without overlay")

    args = parser.parse_args()
    args.count = max(1, min(10, args.count))

    # Resolve dimensions
    if args.width and args.height:
        target_w, target_h = args.width, args.height
    else:
        target_w, target_h = SIZE_PRESETS[args.size]

    # Get API keys
    unsplash_key = os.environ.get("UNSPLASH_ACCESS_KEY", "")
    pexels_key = os.environ.get("PEXELS_API_KEY", "")

    if not unsplash_key and args.source in ("unsplash", "both"):
        print("⚠ UNSPLASH_ACCESS_KEY not set, skipping Unsplash")
    if not pexels_key and args.source in ("pexels", "both"):
        print("⚠ PEXELS_API_KEY not set, skipping Pexels")

    # Search for images
    print(f"\n🔍 Searching for '{args.query}' ({target_w}x{target_h})...")
    all_results = []

    if args.source in ("unsplash", "both") and unsplash_key:
        results = search_unsplash(args.query, args.count, unsplash_key)
        print(f"  ✓ Unsplash: {len(results)} results")
        all_results.extend(results)

    if args.source in ("pexels", "both") and pexels_key:
        results = search_pexels(args.query, args.count, pexels_key)
        print(f"  ✓ Pexels: {len(results)} results")
        all_results.extend(results)

    if not all_results:
        print("❌ No images found. Try a different search query.")
        sys.exit(1)

    # Interleave sources for variety
    if args.source == "both":
        unsplash_imgs = [r for r in all_results if r["source"] == "unsplash"]
        pexels_imgs = [r for r in all_results if r["source"] == "pexels"]
        interleaved = []
        for i in range(max(len(unsplash_imgs), len(pexels_imgs))):
            if i < len(unsplash_imgs):
                interleaved.append(unsplash_imgs[i])
            if i < len(pexels_imgs):
                interleaved.append(pexels_imgs[i])
        all_results = interleaved

    # Limit to requested count
    all_results = all_results[:args.count]

    # Create output directory
    os.makedirs(args.output, exist_ok=True)

    # Process each image
    clean_query = args.query.replace(" ", "_")[:30]
    generated = []

    for i, photo in enumerate(all_results):
        print(f"\n📸 Processing image {i+1}/{len(all_results)} ({photo['source']})...")
        try:
            img = download_image(photo["url"])
            print(f"  Downloaded: {img.width}x{img.height}")

            # Crop and resize
            img = crop_and_resize(img, target_w, target_h)

            if not args.no_text:
                # Apply gradient bar
                if args.bar_position != "none":
                    img = apply_gradient_bar(img, args.bar_color, args.bar_position, args.bar_height, args.opacity)

                # Apply text
                if args.title or args.subtitle:
                    img = apply_text_overlay(
                        img, args.title, args.subtitle,
                        args.text_color, args.font_size,
                        args.bar_position, args.bar_height
                    )

            # Save as PNG
            filename = f"{clean_query}_{i+1}.png"
            filepath = os.path.join(args.output, filename)
            img.convert("RGB").save(filepath, "PNG", quality=95)
            generated.append(filepath)

            print(f"  ✅ Saved: {filepath}")
            print(f"  📷 Photo by {photo['photographer']} ({photo['source']})")
            print(f"  🔗 {photo['link']}")

        except Exception as e:
            print(f"  ❌ Failed: {e}")
            continue

    # Summary
    print(f"\n{'='*50}")
    print(f"✅ Generated {len(generated)} images in {args.output}/")
    for f in generated:
        print(f"  → {f}")
    print(f"{'='*50}")

    return generated


if __name__ == "__main__":
    main()
