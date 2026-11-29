"""Bounded cache and compression for public, file-backed assets only."""
from __future__ import annotations

import gzip
import hashlib
import mimetypes
from functools import lru_cache
from pathlib import Path
from typing import NamedTuple


class Asset(NamedTuple):
    raw: bytes
    compressed: bytes | None
    mime: str
    etag: str


@lru_cache(maxsize=128)
def _read(path: Path, modified: int, size: int) -> Asset:
    raw = path.read_bytes()
    mime = mimetypes.guess_type(str(path))[0] or "application/octet-stream"
    text = mime.startswith("text/") or mime in {
        "application/javascript", "application/json", "image/svg+xml",
    }
    compressed = gzip.compress(raw, compresslevel=6, mtime=0) if text and len(raw) > 1024 else None
    if compressed is not None and len(compressed) >= len(raw):
        compressed = None
    return Asset(raw, compressed, mime, 'W/"' + hashlib.sha256(raw).hexdigest() + '"')


def read_asset(path: Path) -> Asset:
    stat = path.stat()
    return _read(path, stat.st_mtime_ns, stat.st_size)


def accepts_gzip(header: str) -> bool:
    accepted = {}
    for entry in header.lower().split(","):
        encoding, *options = entry.strip().split(";")
        quality = 1.0
        for option in options:
            if option.strip().startswith("q="):
                try:
                    quality = float(option.strip()[2:])
                except ValueError:
                    quality = 0.0
        accepted[encoding] = quality
    return accepted.get("gzip", accepted.get("*", 0.0)) > 0


def matches_etag(header: str, etag: str) -> bool:
    return any(value.strip() == "*" or value.strip().removeprefix("W/") == etag.removeprefix("W/")
               for value in header.split(","))
