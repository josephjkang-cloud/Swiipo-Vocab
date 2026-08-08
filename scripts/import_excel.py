#!/usr/bin/env python3
"""
Import an Excel vocab sheet into public/data/words.json.

Expected columns (case-insensitive, flexible names):
  word | definition | example | source | pos

Usage:
  python3 scripts/import_excel.py path/to/words.xlsx
  python3 scripts/import_excel.py path/to/words.csv
"""

from __future__ import annotations

import csv
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "data" / "words.json"


def norm_header(h: str) -> str:
    return (h or "").strip().lower().replace(" ", "_")


ALIASES = {
    "word": {"word", "vocab", "vocabulary", "term"},
    "definition": {"definition", "def", "meaning", "gloss"},
    "example": {"example", "sentence", "usage", "clear_example", "sat-style_example"},
    "source": {"source", "list", "level", "tag"},
    "pos": {"pos", "part_of_speech", "part-of-speech"},
}


def map_row(headers: list[str], row: list[str]) -> dict | None:
    keyed = {norm_header(h): (row[i] if i < len(row) else "").strip() for i, h in enumerate(headers)}
    fields: dict[str, str] = {}
    for field, names in ALIASES.items():
        for name in names:
            if name in keyed and keyed[name]:
                fields[field] = keyed[name]
                break
    word = fields.get("word", "")
    definition = fields.get("definition", "")
    if not word or not definition:
        return None
    source = fields.get("source", "custom").lower()
    slug = word.lower().strip()
    return {
        "id": f"{source}-{slug}",
        "word": slug,
        "display": word.strip(),
        "pos": fields.get("pos", ""),
        "definition": definition,
        "example": fields.get("example")
        or f"Students should learn how to use “{word.strip()}” in context.",
        "source": source,
    }


def read_csv(path: Path) -> list[dict]:
    with path.open(newline="", encoding="utf-8-sig") as f:
        reader = csv.reader(f)
        rows = list(reader)
    if not rows:
        return []
    headers, data = rows[0], rows[1:]
    out = []
    for row in data:
        item = map_row(headers, row)
        if item:
            out.append(item)
    return out


def read_xlsx(path: Path) -> list[dict]:
    try:
        import openpyxl  # type: ignore
    except ImportError as exc:
        raise SystemExit(
            "openpyxl is required for .xlsx files.\n"
            "  pip install openpyxl\n"
            "Or export your sheet as CSV and re-run."
        ) from exc

    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    ws = wb.active
    rows = list(ws.iter_rows(values_only=True))
    if not rows:
        return []
    headers = [str(c or "") for c in rows[0]]
    out = []
    for row in rows[1:]:
        values = ["" if c is None else str(c) for c in row]
        item = map_row(headers, values)
        if item:
            out.append(item)
    return out


def merge(existing: list[dict], incoming: list[dict]) -> list[dict]:
    by_word = {w["word"]: w for w in existing}
    for item in incoming:
        by_word[item["word"]] = item
    return sorted(by_word.values(), key=lambda w: w["word"])


def main() -> None:
    if len(sys.argv) < 2:
        print(__doc__)
        raise SystemExit(1)

    path = Path(sys.argv[1]).expanduser().resolve()
    if not path.exists():
        raise SystemExit(f"File not found: {path}")

    if path.suffix.lower() == ".csv":
        incoming = read_csv(path)
    elif path.suffix.lower() in {".xlsx", ".xlsm"}:
        incoming = read_xlsx(path)
    else:
        raise SystemExit("Supported formats: .csv, .xlsx")

    existing = json.loads(OUT.read_text(encoding="utf-8")) if OUT.exists() else []
    merged = merge(existing, incoming)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(merged, indent=2), encoding="utf-8")
    print(f"Imported {len(incoming)} rows → {len(merged)} total words in {OUT}")


if __name__ == "__main__":
    main()
