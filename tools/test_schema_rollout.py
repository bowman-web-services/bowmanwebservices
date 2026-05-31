from __future__ import annotations

import json
import re
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
SCHEMA_SCRIPT_RE = re.compile(
    r'<script[^>]+type=(?:"|\')?application/ld\+json(?:"|\')?[^>]*>(.*?)</script>',
    re.IGNORECASE | re.DOTALL,
)


def load_schema_nodes(relative_page: str) -> list[dict]:
    html_path = PUBLIC / relative_page / "index.html"
    if relative_page == "":
        html_path = PUBLIC / "index.html"
    html = html_path.read_text(encoding="utf-8", errors="ignore")
    nodes: list[dict] = []
    for body in SCHEMA_SCRIPT_RE.findall(html):
        parsed = json.loads(body)
        if isinstance(parsed, dict) and isinstance(parsed.get("@graph"), list):
            nodes.extend(node for node in parsed["@graph"] if isinstance(node, dict))
        elif isinstance(parsed, dict):
            nodes.append(parsed)
    return nodes


def ids_for(relative_page: str) -> set[str]:
    return {str(node.get("@id")) for node in load_schema_nodes(relative_page) if node.get("@id")}


def nodes_by_type(relative_page: str, schema_type: str) -> list[dict]:
    matches: list[dict] = []
    for node in load_schema_nodes(relative_page):
        node_type = node.get("@type")
        if node_type == schema_type or (isinstance(node_type, list) and schema_type in node_type):
            matches.append(node)
    return matches


class SchemaRolloutTest(unittest.TestCase):
    def test_marketing_page_has_connected_schema_graph(self):
        page = "ai-powered-digital-marketing-for-daytona-businesses"
        page_url = "https://bowmanwebservices.com/ai-powered-digital-marketing-for-daytona-businesses/"
        schema_ids = ids_for(page)

        self.assertIn(f"{page_url}#webpage", schema_ids)
        self.assertIn(f"{page_url}#service", schema_ids)
        self.assertIn(f"{page_url}#faq", schema_ids)
        self.assertIn(f"{page_url}#breadcrumbs", schema_ids)
        self.assertIn(f"{page_url}#service-list", schema_ids)
        self.assertIn(f"{page_url}#tools-list", schema_ids)

    def test_visible_video_objects_have_required_fields(self):
        page = "ai-powered-digital-marketing-for-daytona-businesses"
        videos = nodes_by_type(page, "VideoObject")
        required = {"name", "description", "thumbnailUrl", "uploadDate", "embedUrl", "duration", "contentUrl", "url"}

        self.assertGreaterEqual(len(videos), 2)
        for video in videos:
            missing = sorted(key for key in required if not video.get(key))
            self.assertEqual([], missing, f"{video.get('@id', '(missing id)')} missing {missing}")

    def test_core_service_pages_have_webpage_and_service_nodes(self):
        pages = [
            "services/local-seo",
            "services/google-business-profile",
            "services/lead-generation",
            "services/ai-voice-systems",
            "services/website-development",
            "services/website-rescue",
        ]

        for page in pages:
            with self.subTest(page=page):
                page_url = f"https://bowmanwebservices.com/{page}/"
                schema_ids = ids_for(page)
                self.assertIn(f"{page_url}#webpage", schema_ids)
                self.assertIn(f"{page_url}#service", schema_ids)
                self.assertIn(f"{page_url}#breadcrumbs", schema_ids)


if __name__ == "__main__":
    unittest.main()
