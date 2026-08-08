#!/usr/bin/env python3
"""Extract C1/C2/SAT Master PDFs into public/data/words.json and lesson lists."""

from __future__ import annotations

import json
import re
from pathlib import Path

from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "source"
OUT_DIR = ROOT / "public" / "data"
LISTS_DIR = OUT_DIR / "lists"


def extract_all_text(pdf_path: Path) -> str:
    reader = PdfReader(str(pdf_path))
    return "\n".join((page.extract_text() or "") for page in reader.pages)


def normalize_spaces(s: str) -> str:
    return re.sub(r"[ \t]+", " ", s).strip()


def find_example(after: str) -> str:
    patterns = [
        r"((?:The|A|An|She|He|They|Many|Several|New|Scientists|Using|His|Her|After|"
        r"Parliament|Sediment|Researchers|Students|Additional|Subsequent|Several|"
        r"Using|In|On|By|When|While|Although|Despite|Most|Some|This|These|Those|"
        r"Public|Local|Modern|Early|Recent)\s+[^.]{8,200}\.)",
    ]
    for pattern in patterns:
        match = re.search(pattern, after)
        if match:
            return match.group(1).strip()
    # Last sentence-like fragment
    sentences = re.findall(r"([A-Z][^.]{8,200}\.)", after)
    return sentences[-1].strip() if sentences else ""


def parse_numbered_entries(text: str, source: str, require_pos: bool) -> list[dict]:
    text = normalize_spaces(text.replace("\n", " "))
    words: list[dict] = []
    parts = re.split(r"(?=\b\d{1,3}\s+[a-zA-Z])", text)

    for part in parts:
        if require_pos:
            match = re.match(
                r"^(\d{1,3})\s+([a-zA-Z][a-zA-Z\-']+)\s+"
                r"(adj\.|v\.|n\.|v\./n\.|adv\.|prep\.|conj\.)\s+(.+)$",
                part,
            )
            if not match:
                continue
            _num, word, pos, rest = match.groups()
        else:
            match = re.match(r"^(\d{1,3})\s+([a-zA-Z][a-zA-Z\-']+)\s+(.+)$", part)
            if not match:
                continue
            _num, word, rest = match.groups()
            pos = ""

        skip = {
            "vocabulary",
            "master",
            "list",
            "word",
            "definition",
            "unit",
            "batch",
            "strengthen",
        }
        if word.lower() in skip:
            continue

        etym = re.search(
            r"\b(Latin|Greek|Old English|Old French|French|Middle English|"
            r"From|German|Italian|Spanish|Arabic|Sanskrit)\b",
            rest,
        )
        if etym:
            definition = rest[: etym.start()].strip()
            example = find_example(rest[etym.start() :])
        else:
            sentences = re.split(r"(?<=\.)\s+", rest)
            definition = sentences[0] if sentences else rest[:120]
            example = find_example(rest) if len(sentences) < 2 else sentences[-1]

        definition = re.sub(r"\s+", " ", definition).strip(" .")
        definition = re.sub(r"\bPOS\b.*$", "", definition).strip()
        # If etymology leaked into definition, keep the leading gloss only
        leak = re.search(
            r"\b(Latin|Greek|Old English|Old French|French|Middle English|"
            r"From|German|Italian|Spanish|Dutch|Arabic)\b",
            definition,
        )
        if leak:
            definition = definition[: leak.start()].strip(" .")
        # Drop trailing capitalized example fragments stuck on definition
        def_cut = re.split(r"(?<=[a-z])\s+(?=[A-Z][a-z]+(?:\s+[a-z]+)*\s+(?:the|a|an|to|of)\b)", definition)
        if len(def_cut) > 1 and len(def_cut[0]) >= 8:
            if not example:
                example = find_example(definition)
            definition = def_cut[0].strip(" .")
        if len(definition) < 5 or len(definition) > 220:
            continue

        if not example:
            # Synthesize a minimal usage line so intro flash still has content
            example = f"Students should learn how to use “{word}” in context."

        words.append(
            {
                "id": f"{source}-{word.lower()}",
                "word": word.lower(),
                "display": word,
                "pos": pos,
                "definition": definition,
                "example": example.strip(),
                "source": source,
            }
        )
    return words


def merge_words(*groups: list[dict]) -> list[dict]:
    by_word: dict[str, dict] = {}
    for group in groups:
        for item in group:
            key = item["word"]
            if key not in by_word:
                by_word[key] = dict(item)
                continue
            existing = by_word[key]
            sources = set(existing["source"].split("+")) | set(item["source"].split("+"))
            existing["source"] = "+".join(sorted(sources))
            if len(item.get("example", "")) > len(existing.get("example", "")):
                existing["example"] = item["example"]
            if not existing.get("pos") and item.get("pos"):
                existing["pos"] = item["pos"]
            # Prefer cleaner short definitions
            if 10 < len(item["definition"]) < len(existing["definition"]):
                existing["definition"] = item["definition"]
    return sorted(by_word.values(), key=lambda w: w["word"])


def chunk_lists(words: list[dict], size: int = 20) -> list[dict]:
    lists = []
    for i in range(0, len(words), size):
        batch = words[i : i + size]
        if len(batch) < 8:
            break
        n = len(lists) + 1
        source = batch[0]["source"].split("+")[0]
        lists.append(
            {
                "id": f"lesson-{n:02d}",
                "title": f"Lesson {n}",
                "subtitle": f"{len(batch)} words · {source.upper()}",
                "wordIds": [w["id"] for w in batch],
            }
        )
    return lists


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    LISTS_DIR.mkdir(parents=True, exist_ok=True)

    c1_path = next(SOURCE.glob("C1*.pdf"), None)
    c2_path = next(SOURCE.glob("C2*.pdf"), None)
    sat_path = next(SOURCE.glob("SAT*.pdf"), None)

    groups: list[list[dict]] = []
    if c1_path:
        groups.append(parse_numbered_entries(extract_all_text(c1_path), "c1", True))
        print(f"C1: {len(groups[-1])} from {c1_path.name}")
    if c2_path:
        groups.append(parse_numbered_entries(extract_all_text(c2_path), "c2", False))
        print(f"C2: {len(groups[-1])} from {c2_path.name}")
    if sat_path:
        groups.append(parse_numbered_entries(extract_all_text(sat_path), "dsat", True))
        print(f"DSAT: {len(groups[-1])} from {sat_path.name}")

    words = merge_words(*groups)
    (OUT_DIR / "words.json").write_text(json.dumps(words, indent=2), encoding="utf-8")
    print(f"Wrote {len(words)} words → public/data/words.json")

    # Prefer C2 (harder) early lessons, then C1/DSAT mix
    c2_words = [w for w in words if "c2" in w["source"]]
    other = [w for w in words if "c2" not in w["source"]]
    ordered = c2_words + other
    lists = chunk_lists(ordered, 20)

    index = []
    for lesson in lists:
        path = LISTS_DIR / f"{lesson['id']}.json"
        path.write_text(json.dumps(lesson, indent=2), encoding="utf-8")
        index.append(
            {
                "id": lesson["id"],
                "title": lesson["title"],
                "subtitle": lesson["subtitle"],
                "count": len(lesson["wordIds"]),
            }
        )

    (OUT_DIR / "lists.json").write_text(json.dumps(index, indent=2), encoding="utf-8")
    print(f"Wrote {len(lists)} lessons → public/data/lists/")


if __name__ == "__main__":
    main()
