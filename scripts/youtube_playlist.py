#!/usr/bin/env python3
"""YouTube Playlist Builder for BWS Properties"""
import argparse, json, os, sys, urllib.request, urllib.parse
from datetime import datetime, timedelta

YOUTUBE_SEARCH_URL = "https://www.googleapis.com/youtube/v3/search"
YOUTUBE_VIDEOS_URL = "https://www.googleapis.com/youtube/v3/videos"

def get_api_key():
    key = os.environ.get("YOUTUBE_API_KEY")
    if key: return key
    for env_path in [".env", "../.env", "../../.env"]:
        if os.path.exists(env_path):
            with open(env_path) as f:
                for line in f:
                    line = line.strip()
                    if line.startswith("YOUTUBE_API_KEY="): return line.split("=", 1)[1].strip().strip('"').strip("'")
    print("ERROR: No YOUTUBE_API_KEY found", file=sys.stderr); sys.exit(1)

def youtube_search(api_key, query, max_results=50, published_after=None, region_code="US", language="en"):
    params = {"part": "snippet", "q": query, "type": "video", "maxResults": min(max_results, 50), "order": "relevance", "regionCode": region_code, "relevanceLanguage": language, "videoEmbeddable": "true", "safeSearch": "moderate", "key": api_key}
    if published_after: params["publishedAfter"] = published_after
    url = f"{YOUTUBE_SEARCH_URL}?{urllib.parse.urlencode(params)}"
    with urllib.request.urlopen(urllib.request.Request(url)) as resp: return json.loads(resp.read().decode())

def get_video_details(api_key, video_ids):
    all_items = []
    for i in range(0, len(video_ids), 50):
        chunk = video_ids[i:i+50]
        params = {"part": "statistics,contentDetails,snippet", "id": ",".join(chunk), "key": api_key}
        url = f"{YOUTUBE_VIDEOS_URL}?{urllib.parse.urlencode(params)}"
        with urllib.request.urlopen(urllib.request.Request(url)) as resp:
            data = json.loads(resp.read().decode()); all_items.extend(data.get("items", []))
    return all_items

def parse_duration(iso_duration):
    import re
    match = re.match(r'PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?', iso_duration)
    if not match: return 0
    return int(match.group(1) or 0)*3600 + int(match.group(2) or 0)*60 + int(match.group(3) or 0)

def filter_and_rank(videos, min_views=1000, min_duration=60, max_duration=3600, max_results=30):
    filtered = []
    for v in videos:
        stats = v.get("statistics", {}); views = int(stats.get("viewCount", 0)); likes = int(stats.get("likeCount", 0))
        duration_sec = parse_duration(v.get("contentDetails", {}).get("duration", "PT0S"))
        if views < min_views or duration_sec < min_duration or duration_sec > max_duration: continue
        like_ratio = likes / max(views, 1); score = (views * 0.4) + (like_ratio * 1000000 * 0.6)
        filtered.append({"video_id": v["id"], "title": v["snippet"]["title"], "channel": v["snippet"]["channelTitle"], "description": v["snippet"]["description"][:200], "thumbnail": v["snippet"]["thumbnails"].get("high", v["snippet"]["thumbnails"].get("default", {})).get("url", ""), "views": views, "likes": likes, "duration_seconds": duration_sec, "published_at": v["snippet"]["publishedAt"], "score": score})
    filtered.sort(key=lambda x: x["score"], reverse=True)
    return filtered[:max_results]

def generate_embed_url(video_ids):
    if not video_ids: return ""
    first = video_ids[0]; rest = ",".join(video_ids[1:]) if len(video_ids) > 1 else ""
    url = f"https://www.youtube.com/embed/{first}"
    if rest: url += f"?playlist={rest}"
    return url

def generate_hugo_data(topic, videos, embed_url):
    return {"topic": topic, "generated_at": datetime.utcnow().isoformat() + "Z", "video_count": len(videos), "embed_url": embed_url, "video_ids": [v["video_id"] for v in videos], "videos": videos}

def build_playlist(topic, api_key, max_results=30, min_views=1000, min_duration=60, max_duration=3600, published_after=None, region_code="US", language="en"):
    print(f"Searching YouTube for: {topic}")
    search_results = youtube_search(api_key, topic, max_results=50, published_after=published_after, region_code=region_code, language=language)
    video_ids = [item["id"]["videoId"] for item in search_results.get("items", [])]
    if not video_ids: print(f"No videos found for: {topic}", file=sys.stderr); return None
    print(f"Found {len(video_ids)} candidates, fetching details...")
    details = get_video_details(api_key, video_ids)
    ranked = filter_and_rank(details, min_views, min_duration, max_duration, max_results)
    print(f"Selected {len(ranked)} videos")
    return generate_hugo_data(topic, ranked, generate_embed_url([v["video_id"] for v in ranked]))

def process_config(config_path, api_key):
    with open(config_path) as f: config = json.load(f)
    results = {}
    for playlist in config.get("playlists", []):
        topic = playlist["topic"]; output = playlist.get("output", f"data/playlists/{topic.lower().replace(' ', '-')}.json")
        try:
            data = build_playlist(topic, api_key, max_results=playlist.get("max_results", 30), min_views=playlist.get("min_views", 1000))
            if data:
                os.makedirs(os.path.dirname(output), exist_ok=True)
                with open(output, "w") as f: json.dump(data, f, indent=2)
                print(f"Wrote: {output}"); results[topic] = output
        except Exception as e:
            print(f"ERROR processing '{topic}': {e}", file=sys.stderr); results[topic] = f"FAILED: {e}"
    return results

def main():
    parser = argparse.ArgumentParser(description="YouTube Playlist Builder")
    parser.add_argument("--topic"); parser.add_argument("--config"); parser.add_argument("--output", "-o", default="playlist.json")
    parser.add_argument("--max-results", type=int, default=30); parser.add_argument("--min-views", type=int, default=1000)
    parser.add_argument("--min-duration", type=int, default=60); parser.add_argument("--max-duration", type=int, default=3600)
    parser.add_argument("--region", default="US"); parser.add_argument("--language", default="en"); parser.add_argument("--recent-days", type=int)
    args = parser.parse_args(); api_key = get_api_key()
    if args.config: process_config(args.config, api_key); return
    if not args.topic: parser.error("Either --topic or --config is required")
    published_after = None
    if args.recent_days: dt = datetime.utcnow() - timedelta(days=args.recent_days); published_after = dt.strftime("%Y-%m-%dT00:00:00Z")
    data = build_playlist(args.topic, api_key, max_results=args.max_results, min_views=args.min_views, min_duration=args.min_duration, max_duration=args.max_duration, published_after=published_after, region_code=args.region, language=args.language)
    if data:
        os.makedirs(os.path.dirname(args.output) if os.path.dirname(args.output) else ".", exist_ok=True)
        with open(args.output, "w") as f: json.dump(data, f, indent=2)
        print(f"Playlist written to: {args.output}")

if __name__ == "__main__": main()
