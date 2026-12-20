#!/usr/bin/env python3
"""Local-only source inventory. Never writes to sources, public/, or content/.

Run: python course-web/scripts/inventory.py
PDF requires the existing PyMuPDF/fitz installation; other parsing is stdlib.
ZIP archives are listed through their central directory, NEVER extracted/read.
"""
from __future__ import annotations

import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import posixpath
import re
import struct
import warnings
import xml.etree.ElementTree as ET
from collections import Counter, defaultdict
from datetime import datetime, timezone
from zipfile import ZipFile

with warnings.catch_warnings():
    warnings.simplefilter("ignore", FutureWarning)
    import fitz

COURSE = Path(__file__).resolve().parents[1]
WORKSPACE = COURSE.parent
PRIVATE = COURSE / "private"
EXTRACTED = PRIVATE / "extracted"
SOURCES = [WORKSPACE / "Lý thuyết", WORKSPACE / "Thực hành"]
SKIP = {"course-web", "private", ".git", "node_modules", "__pycache__"}
NS = {
    "a": "http://schemas.openxmlformats.org/drawingml/2006/main",
    "p": "http://schemas.openxmlformats.org/presentationml/2006/main",
    "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
}


def digest(path: Path) -> str:
    result = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            result.update(chunk)
    return result.hexdigest()


def source_files(root: Path):
    """Do not follow links or accidentally recurse into generated files."""
    for current, directories, files in os.walk(root, followlinks=False):
        directories[:] = sorted(
            d for d in directories
            if d.casefold() not in SKIP and not (Path(current) / d).is_symlink()
        )
        for name in sorted(files):
            path = Path(current) / name
            if not path.is_symlink():
                yield path


def pdf_pages(path: Path):
    with fitz.open(path) as document:
        if document.needs_pass:
            raise ValueError("Encrypted PDF: password required; not attempted")
        for index, page in enumerate(document, 1):
            yield index, page.get_text("text", sort=True), {"page": index}


def pptx_slides(path: Path):
    """Use presentation relationships, not ZIP order or numeric part names."""
    with ZipFile(path) as archive:
        presentation = ET.fromstring(archive.read("ppt/presentation.xml"))
        relationships = ET.fromstring(
            archive.read("ppt/_rels/presentation.xml.rels")
        )
        targets = {
            relationship.attrib["Id"]: relationship.attrib["Target"]
            for relationship in relationships
            if relationship.attrib.get("TargetMode") != "External"
        }
        for index, slide in enumerate(presentation.findall("p:sldIdLst/p:sldId", NS), 1):
            target = targets[slide.attrib[f"{{{NS['r']}}}id"]]
            part = (target.lstrip("/") if target.startswith("/")
                    else posixpath.normpath(posixpath.join("ppt", target)))
            if not part.startswith("ppt/slides/") or ".." in PurePosixPath(part).parts:
                raise ValueError("Unexpected slide relationship target")
            xml = ET.fromstring(archive.read(part))
            paragraphs = []
            for paragraph in xml.findall(".//a:p", NS):
                text = "".join(
                    item.text or "" if item.tag == f"{{{NS['a']}}}t" else "\n"
                    for item in paragraph.iter()
                    if item.tag in {f"{{{NS['a']}}}t", f"{{{NS['a']}}}br"}
                )
                if text.strip():
                    paragraphs.append(text)
            yield index, "\n".join(paragraphs), {"slide": index, "part": part}


def ole_stream(path: Path, stream_name: str) -> bytes:
    """Minimal read-only Compound File reader for legacy PowerPoint streams.

    No macros/COM/Office programs are executed. Bounds and chain cycles fail closed.
    """
    data = path.read_bytes()
    if data[:8] != bytes.fromhex("d0cf11e0a1b11ae1"):
        raise ValueError("Not an OLE compound document")
    sector_size = 1 << struct.unpack_from("<H", data, 30)[0]
    mini_size = 1 << struct.unpack_from("<H", data, 32)[0]
    if sector_size not in (512, 4096) or mini_size != 64:
        raise ValueError("Unsupported OLE sector sizes")
    END = 0xFFFFFFFE
    FREE = 0xFFFFFFFF

    def sector(number):
        start = (number + 1) * sector_size
        if number >= 0xFFFFFFFA or start + sector_size > len(data):
            raise ValueError("Invalid OLE sector")
        return data[start:start + sector_size]

    difat = list(struct.unpack_from("<109I", data, 76))
    next_difat, difat_count = struct.unpack_from("<II", data, 68)
    seen = set()
    for _ in range(difat_count):
        if next_difat in seen:
            raise ValueError("Cyclic OLE DIFAT")
        seen.add(next_difat)
        entries = struct.unpack("<" + "I" * (sector_size // 4), sector(next_difat))
        difat.extend(entries[:-1])
        next_difat = entries[-1]
    fat = []
    for number in difat:
        if number != FREE:
            fat.extend(struct.unpack("<" + "I" * (sector_size // 4), sector(number)))

    def chain(first, allocation, get_sector):
        parts, visited = [], set()
        while first not in (END, FREE):
            if first in visited or first >= len(allocation):
                raise ValueError("Invalid/cyclic OLE chain")
            visited.add(first)
            parts.append(get_sector(first))
            first = allocation[first]
        return b"".join(parts)

    directory = chain(struct.unpack_from("<I", data, 48)[0], fat, sector)
    streams = {}
    for offset in range(0, len(directory), 128):
        entry = directory[offset:offset + 128]
        name_length = struct.unpack_from("<H", entry, 64)[0]
        if not 2 <= name_length <= 64:
            continue
        name = entry[:name_length - 2].decode("utf-16le", errors="replace")
        first = struct.unpack_from("<I", entry, 116)[0]
        size = struct.unpack_from("<Q", entry, 120)[0]
        streams[name] = (first, size)
    first, size = streams[stream_name]
    if size >= struct.unpack_from("<I", data, 56)[0]:
        return chain(first, fat, sector)[:size]
    root_first, root_size = streams["Root Entry"]
    mini_stream = chain(root_first, fat, sector)[:root_size]
    mini_fat_bytes = chain(struct.unpack_from("<I", data, 60)[0], fat, sector)
    mini_fat = struct.unpack("<" + "I" * (len(mini_fat_bytes) // 4), mini_fat_bytes)
    return chain(first, mini_fat,
                 lambda n: mini_stream[n * mini_size:(n + 1) * mini_size])[:size]


def ppt_slides(path: Path):
    """Best-effort legacy PPT text in SlideListWithText (instance 0) order.

    Does not extract images, notes, master text, embedded objects or animations.
    Repeated incremental save records fail closed rather than inventing ordering.
    """
    data = ole_stream(path, "PowerPoint Document")
    lists = []

    def records(start, end, depth=0):
        if depth > 32:
            raise ValueError("PPT container depth exceeded")
        position = start
        while position + 8 <= end:
            options, kind, length = struct.unpack_from("<HHI", data, position)
            body, stop = position + 8, position + 8 + length
            if stop > end:
                raise ValueError("Truncated PPT record")
            yield options, kind, body, stop
            position = stop

    def find_lists(start, end, depth=0):
        for options, kind, body, stop in records(start, end, depth):
            if kind == 4080 and options >> 4 == 0:
                lists.append((body, stop))
            elif options & 15 == 15:
                if depth >= 32:
                    raise ValueError("PPT container depth exceeded")
                find_lists(body, stop, depth + 1)

    find_lists(0, len(data))
    if len(lists) != 1:
        raise ValueError("Legacy PPT needs manual review: slide list not unique")
    # Persist directory maps SlidePersistAtom references to actual Slide containers.
    # Support the single-save layout found here; reject incremental ambiguity.
    persist_blocks = [(body, stop) for _, kind, body, stop in records(0, len(data))
                      if kind == 6002]
    if len(persist_blocks) != 1:
        raise ValueError("Legacy PPT needs manual review: persist directory not unique")
    offsets = {}
    position, end = persist_blocks[0]
    while position + 4 <= end:
        header = struct.unpack_from("<I", data, position)[0]
        position += 4
        start, count = header & 0xFFFFF, header >> 20
        if not count or position + count * 4 > end:
            raise ValueError("Invalid legacy PPT persist directory")
        for number in range(count):
            offsets[start + number] = struct.unpack_from("<I", data, position)[0]
            position += 4

    def shape_text(start, end, depth=0):
        texts = []
        for options, kind, body, stop in records(start, end, depth):
            if kind in (4000, 4008):
                encoding = "utf-16le" if kind == 4000 else "cp1252"
                texts.append(data[body:stop].decode(encoding, errors="replace"))
            elif options & 15 == 15:
                texts.extend(shape_text(body, stop, depth + 1))
        return texts

    groups, references, current = [], [], None
    for _, kind, body, stop in records(*lists[0]):
        if kind == 1011:
            current = []
            groups.append(current)
            references.append(struct.unpack_from("<I", data, body)[0])
        elif current is not None and kind in (4000, 4008):
            encoding = "utf-16le" if kind == 4000 else "cp1252"
            current.append(data[body:stop].decode(encoding, errors="replace"))
    if not groups:
        raise ValueError("No legacy PPT slide text list")
    for index, (texts, reference) in enumerate(zip(groups, references), 1):
        offset = offsets[reference]
        _, kind, length = struct.unpack_from("<HHI", data, offset)
        if kind != 1006 or offset + 8 + length > len(data):
            raise ValueError("Invalid legacy PPT slide reference")
        texts.extend(shape_text(offset + 8, offset + 8 + length))
        yield index, "\n".join(texts).replace("\r", "\n"), {
            "slide": index, "method": "legacy-persist-slide-and-shape-text-best-effort"
        }


def risk_flags(path: str, text: str) -> list[str]:
    flags = []
    if "studocu" in path.casefold():
        flags.append("third-party-provenance-unverified")
    if re.search(r"báo\s*cáo|bao\s*cao", path, re.I):
        flags.append("student-report-quarantine")
    # Signals only: faculty names/emails and generic student fields can be false positives.
    if re.search(r"[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}", text):
        flags.append("contains-email-review")
    if re.search(r"MSSV|mã\s*số\s*sinh\s*viên|student\s*id", text, re.I):
        flags.append("student-identifier-field-review")
    if re.search(r"(?<!\d)\d{8}(?!\d)", text):
        flags.append("eight-digit-number-review")
    return flags


def main() -> int:
    PRIVATE.mkdir(exist_ok=True)
    EXTRACTED.mkdir(exist_ok=True)
    entries, cache = [], {}
    for root in SOURCES:
        if not root.is_dir() or root.is_symlink():
            continue
        for path in source_files(root):
            relative = path.relative_to(WORKSPACE).as_posix()
            entry = {"path": relative, "extension": path.suffix.casefold(),
                     "bytes": path.stat().st_size, "visibility": "private-only"}
            try:
                sha = digest(path)
                entry.update(sha256=sha, source_id="sha256-" + sha[:16])
                if sha in cache:
                    entry.update(cache[sha])
                elif entry["extension"] == ".zip":
                    with ZipFile(path) as archive:
                        members = [
                            {"name": item.filename, "bytes": item.file_size,
                             "compressed_bytes": item.compress_size,
                             "crc32": f"{item.CRC:08x}", "directory": item.is_dir(),
                             "encrypted": bool(item.flag_bits & 1)}
                            for item in archive.infolist()
                        ]
                    entry.update(status="archive-inventoried-not-extracted",
                                 archive_members=members, archive_member_count=len(members))
                elif entry["extension"] in {".pdf", ".pptx", ".ppt"}:
                    parser = {".pdf": pdf_pages, ".pptx": pptx_slides,
                              ".ppt": ppt_slides}[entry["extension"]]
                    kind = "page" if entry["extension"] == ".pdf" else "slide"
                    directory = EXTRACTED / entry["source_id"]
                    directory.mkdir(exist_ok=True)
                    units, combined = [], []
                    for index, text, locator in parser(path):
                        destination = directory / f"{kind}-{index:03d}.txt"
                        destination.write_text(text.rstrip() + "\n", encoding="utf-8")
                        units.append({**locator, "text_file": destination.relative_to(COURSE).as_posix(),
                                      "characters": len(text), "empty": not bool(text.strip())})
                        combined.append(text)
                    entry.update(status="extracted", unit=kind, unit_count=len(units),
                                 units=units, empty_units=sum(item["empty"] for item in units),
                                 text_risk_signals=risk_flags("", "\n".join(combined)))
                    if units and all(item["empty"] for item in units):
                        entry["text_availability"] = "no-extractable-text-needs-human-review-or-ocr"
                    else:
                        entry["text_availability"] = "text-available-not-visual-fidelity-checked"
                else:
                    entry["status"] = "inventoried-unsupported-format"
                cache[sha] = {key: value for key, value in entry.items()
                              if key not in {"path", "extension", "bytes", "visibility", "sha256", "source_id"}}
                entry["risk_flags"] = sorted(set(
                    risk_flags(relative, "") + entry.get("text_risk_signals", [])))
                if entry.get("text_availability") == "no-extractable-text-needs-human-review-or-ocr":
                    entry["risk_flags"].append("no-text-pii-review-inconclusive")
                entry["release_decision"] = "quarantine" if (
                    "student-report-quarantine" in entry["risk_flags"]
                    or "student-identifier-field-review" in entry["risk_flags"]
                ) else "private-pending-human-review"
            except Exception as error:
                entry.update(status="error", error_type=type(error).__name__, error=str(error))
            entries.append(entry)
    groups = defaultdict(list)
    for entry in entries:
        if "sha256" in entry:
            groups[entry["sha256"]].append(entry["path"])
    duplicate_groups = [{"sha256": sha, "paths": paths, "copies": len(paths)}
                        for sha, paths in sorted(groups.items()) if len(paths) > 1]
    canonical = {}
    for entry in entries:
        canonical.setdefault(entry.get("sha256", entry["path"]), entry)
    summary = {
        "files": len(entries), "unique_sha256": len(groups),
        "by_extension": dict(sorted(Counter(e["extension"] for e in entries).items())),
        "by_status": dict(sorted(Counter(e["status"] for e in entries).items())),
        "duplicate_groups": len(duplicate_groups),
        "duplicate_extra_copies": sum(g["copies"] - 1 for g in duplicate_groups),
        "unique_pdf_pages": sum(e.get("unit_count", 0) for e in canonical.values() if e["extension"] == ".pdf"),
        "unique_presentation_slides": sum(e.get("unit_count", 0) for e in canonical.values() if e["extension"] in {".pptx", ".ppt"}),
        "empty_units": sum(e.get("empty_units", 0) for e in canonical.values()),
        "files_with_risk_signals": sum(bool(e.get("risk_flags")) for e in entries),
        "quarantined_files": sum(e.get("release_decision") == "quarantine" for e in entries),
        "pdf_files_without_extractable_text": sum(
            e["extension"] == ".pdf" and e.get("unit_count", 0) > 0
            and e.get("empty_units") == e.get("unit_count") for e in entries),
        "files_by_source_root": {root.name: sum(
            e["path"].startswith(root.name + "/") for e in entries) for root in SOURCES},
    }
    manifest = {"schema_version": 1, "generated_at": datetime.now(timezone.utc).isoformat(),
                "source_roots": [root.relative_to(WORKSPACE).as_posix() for root in SOURCES],
                "policy": {"visibility": "private-only", "archive_extraction": False,
                           "ocr": False, "pii_detection": "heuristic-not-clearance",
                           "pptx_notes": "not-collected", "legacy_ppt": "best-effort-persist-slide-and-shape-text"},
                "summary": summary, "duplicate_groups": duplicate_groups, "files": entries}
    (PRIVATE / "inventory.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    index = {entry["path"]: {"source_id": entry.get("source_id"),
                              "unit_count": entry.get("unit_count"),
                              "units": entry.get("units", []),
                              "release_decision": entry.get("release_decision")}
             for entry in entries}
    (PRIVATE / "source-index.json").write_text(
        json.dumps(index, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(summary, ensure_ascii=True, indent=2))
    return 1 if any(entry["status"] == "error" for entry in entries) else 0


if __name__ == "__main__":
    raise SystemExit(main())
