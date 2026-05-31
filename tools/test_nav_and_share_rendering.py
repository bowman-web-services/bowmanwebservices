#!/usr/bin/env python3
"""Focused rendering checks for BWS navigation and blog sharing."""

from __future__ import annotations

import re
import subprocess
import sys
from pathlib import Path


SITE_ROOT = Path(__file__).resolve().parents[1]
PUBLIC_ROOT = SITE_ROOT / "public"


MOJIBAKE_MARKERS = ("ðŸ", "âœ", "âš", "â­", "ï¸")


def run_hugo() -> None:
    result = subprocess.run(
        ["hugo", "--gc", "--minify"],
        cwd=SITE_ROOT,
        capture_output=True,
        text=True,
    )
    if result.returncode != 0:
        sys.stdout.write(result.stdout)
        sys.stderr.write(result.stderr)
        raise SystemExit(result.returncode)


def read_text(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def header_html(page_html: str) -> str:
    match = re.search(r"<header\b.*?</header>", page_html, flags=re.S | re.I)
    if not match:
        raise AssertionError("Rendered homepage is missing the site header")
    return match.group(0)


def assert_clean_dropdown_header() -> None:
    home = read_text(PUBLIC_ROOT / "index.html")
    header = header_html(home)
    offenders = [marker for marker in MOJIBAKE_MARKERS if marker in header]
    if offenders:
        raise AssertionError(
            "Dropdown/header navigation still contains mojibake markers: "
            + ", ".join(offenders)
        )


def assert_each_blog_post_has_one_share_rail() -> None:
    blog_pages = sorted(
        path
        for path in (PUBLIC_ROOT / "blog").glob("*/index.html")
        if path.parent.name not in {"page", "tags", "categories"}
    )
    if not blog_pages:
        raise AssertionError("No rendered blog post pages found")

    missing: list[str] = []
    duplicated: list[str] = []

    for page in blog_pages:
        html = read_text(page)
        count = len(re.findall(r"<button\b[^>]*\bclass=(?:\"bws-share-tab\"|bws-share-tab)\b", html))
        if count == 0:
            missing.append(page.parent.name)
        elif count != 1:
            duplicated.append(f"{page.parent.name} ({count})")

    if missing or duplicated:
        details = []
        if missing:
            details.append("missing share rail: " + ", ".join(missing))
        if duplicated:
            details.append("duplicate share rails: " + ", ".join(duplicated))
        raise AssertionError("; ".join(details))


def main() -> None:
    run_hugo()
    failures = []
    for check in (assert_clean_dropdown_header, assert_each_blog_post_has_one_share_rail):
        try:
            check()
        except AssertionError as exc:
            failures.append(str(exc))
    if failures:
        raise AssertionError("\n".join(failures))
    print("Navigation dropdowns are clean and every blog post has one share rail.")


if __name__ == "__main__":
    main()
