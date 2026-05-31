from __future__ import annotations

import argparse
import json
import re
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_PUBLIC = ROOT / "public"
DEFAULT_OUT = ROOT / ".tmp" / "schema" / "structured-data-audit.json"
SCRIPT_RE = re.compile(
    r'<script[^>]+type=(?:"|\')?application/ld\+json(?:"|\')?[^>]*>(.*?)</script>',
    re.IGNORECASE | re.DOTALL,
)

VIDEO_REQUIRED = ["name", "description", "thumbnailUrl", "uploadDate", "embedUrl", "duration"]


def iter_nodes(obj: Any):
    if isinstance(obj, dict):
        if "@graph" in obj and isinstance(obj["@graph"], list):
            for node in obj["@graph"]:
                yield from iter_nodes(node)
        else:
            yield obj
            for value in obj.values():
                if isinstance(value, (dict, list)):
                    yield from iter_nodes(value)
    elif isinstance(obj, list):
        for item in obj:
            yield from iter_nodes(item)


def node_types(node: dict[str, Any]) -> list[str]:
    value = node.get("@type")
    if isinstance(value, list):
        return [str(item) for item in value]
    if value:
        return [str(value)]
    return []


def audit_file(path: Path, public_dir: Path) -> dict[str, Any]:
    html = path.read_text(encoding="utf-8", errors="ignore")
    scripts = SCRIPT_RE.findall(html)
    result = {
        "path": str(path.relative_to(public_dir)).replace("\\", "/"),
        "scripts": len(scripts),
        "errors": [],
        "types": Counter(),
        "defined_ids": [],
    }

    for index, body in enumerate(scripts, start=1):
        try:
            parsed = json.loads(body)
        except json.JSONDecodeError as exc:
            result["errors"].append(
                f"script {index}: invalid JSON at line {exc.lineno} column {exc.colno}: {exc.msg}"
            )
            continue

        for node in iter_nodes(parsed):
            types = node_types(node)
            for schema_type in types:
                result["types"][schema_type] += 1

            if node.get("@id") and types:
                result["defined_ids"].append(str(node["@id"]))

            if "VideoObject" in types:
                missing = [key for key in VIDEO_REQUIRED if key not in node or not node[key]]
                if missing:
                    result["errors"].append(
                        f"VideoObject {node.get('@id', '(no id)')} missing {', '.join(missing)}"
                    )

            if "FAQPage" in types and not node.get("mainEntity"):
                result["errors"].append(f"FAQPage {node.get('@id', '(no id)')} missing mainEntity")

    duplicate_defined_ids = [
        schema_id for schema_id, count in Counter(result["defined_ids"]).items() if count > 1
    ]
    if duplicate_defined_ids:
        result["errors"].append(
            "duplicate defined @id on page: " + ", ".join(sorted(duplicate_defined_ids))
        )

    result["types"] = dict(result["types"])
    return result


def audit_site(public_dir: Path) -> dict[str, Any]:
    pages = []
    defined_ids: dict[str, list[str]] = defaultdict(list)

    for path in public_dir.rglob("*.html"):
        item = audit_file(path, public_dir)
        pages.append(item)
        for schema_id in item["defined_ids"]:
            defined_ids[schema_id].append(item["path"])

    duplicate_ids = {
        schema_id: paths
        for schema_id, paths in defined_ids.items()
        if len(set(paths)) > 1 and not schema_id.startswith("https://bowmanwebservices.com/#")
    }

    return {
        "page_count": len(pages),
        "pages_with_schema": sum(1 for page in pages if page["scripts"]),
        "pages_with_errors": [page for page in pages if page["errors"]],
        "duplicate_page_scoped_ids": duplicate_ids,
        "type_counts": dict(sum((Counter(page["types"]) for page in pages), Counter())),
        "pages": pages,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Audit rendered JSON-LD structured data.")
    parser.add_argument("--public", type=Path, default=DEFAULT_PUBLIC, help="Rendered public directory.")
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT, help="Audit JSON output path.")
    args = parser.parse_args()

    if not args.public.exists():
        raise SystemExit(f"Public directory not found: {args.public}")

    report = audit_site(args.public)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(report, indent=2), encoding="utf-8")

    print(f"Wrote {args.out}")
    print(f"Pages audited: {report['page_count']}")
    print(f"Pages with schema: {report['pages_with_schema']}")
    print(f"Pages with schema errors: {len(report['pages_with_errors'])}")
    print(f"Duplicate page-scoped ids: {len(report['duplicate_page_scoped_ids'])}")
    return 1 if report["pages_with_errors"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
