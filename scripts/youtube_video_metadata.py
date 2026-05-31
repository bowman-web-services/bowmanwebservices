from __future__ import annotations

import argparse
import json
import os
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any


ROOT = Path(__file__).resolve().parents[1]
WORKSPACE = ROOT.parent
DEFAULT_OUT = ROOT / ".tmp" / "schema" / "youtube-video-metadata.json"
YOUTUBE_VIDEOS_URL = "https://www.googleapis.com/youtube/v3/videos"


def load_env_key(name: str) -> str:
    if os.environ.get(name):
        return os.environ[name]

    env_path = WORKSPACE / ".env"
    if not env_path.exists():
        raise SystemExit(f"Missing {name}; no workspace .env found")

    for line in env_path.read_text(encoding="utf-8", errors="ignore").splitlines():
        if line.startswith(f"{name}="):
            value = line.split("=", 1)[1].strip().strip('"').strip("'")
            if value:
                return value

    raise SystemExit(f"Missing {name}")


def fetch_video_metadata(api_key: str, video_ids: list[str]) -> list[dict[str, Any]]:
    params = urllib.parse.urlencode(
        {
            "part": "snippet,contentDetails,status",
            "id": ",".join(video_ids),
            "key": api_key,
        }
    )
    url = f"{YOUTUBE_VIDEOS_URL}?{params}"
    with urllib.request.urlopen(url, timeout=30) as response:
        payload = json.load(response)

    videos = []
    for item in payload.get("items", []):
        snippet = item.get("snippet", {})
        thumbnails = snippet.get("thumbnails", {})
        high_thumb = thumbnails.get("maxres", thumbnails.get("high", thumbnails.get("default", {})))
        videos.append(
            {
                "id": item.get("id"),
                "name": snippet.get("title"),
                "description": snippet.get("description"),
                "thumbnail_url": high_thumb.get("url"),
                "upload_date": snippet.get("publishedAt"),
                "duration": item.get("contentDetails", {}).get("duration"),
                "embed_url": f"https://www.youtube-nocookie.com/embed/{item.get('id')}",
                "content_url": f"https://www.youtube.com/watch?v={item.get('id')}",
                "privacy_status": item.get("status", {}).get("privacyStatus"),
            }
        )
    return videos


def main() -> int:
    parser = argparse.ArgumentParser(description="Fetch public YouTube metadata for visible page videos.")
    parser.add_argument("video_ids", nargs="+", help="YouTube video IDs to fetch.")
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT, help="Metadata JSON output path.")
    args = parser.parse_args()

    api_key = load_env_key("YOUTUBE_API_KEY")
    videos = fetch_video_metadata(api_key, args.video_ids)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps({"videos": videos}, indent=2), encoding="utf-8")

    print(f"Wrote {args.out}")
    print(f"Videos fetched: {len(videos)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
