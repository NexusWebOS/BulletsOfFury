"""Build a standalone Windows browser-play folder from the current working tree."""

import argparse
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass
from hashlib import sha256
from html.parser import HTMLParser
import io
import json
from pathlib import Path, PurePosixPath
import shutil
import subprocess
from urllib.parse import urlsplit

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
ROOT_FILES = ("index.html", "HOW_TO_PLAY.txt", "PLAY_LOCAL.ps1", "START-BOF.cmd")
# XART loads the title/opener fallback directly from this historical location.
EXTRA_RUNTIME_FILES = ("docs/marketing_0916/cover_b_raw.png",)
EDITOR_FORMATS = {".ase", ".aseprite", ".kra", ".psd", ".xcf"}
IMAGE_CANDIDATE_BYTES = 16 * 1024
PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"
WEBP_SUFFIX = ".bof.webp"
ALIASES_FILE = "ASSET-ALIASES.tsv"
EXCLUSIONS = Path(__file__).with_name("play_asset_exclusions_1203.json")
MEDIA_EXTENSIONS = {".png", ".webp", ".gif", ".jpg", ".jpeg", ".wav", ".ogg", ".mp3", ".mp4", ".webm"}
# Preserve PNGs whose browser decoding may depend on color or orientation metadata.
PNG_METADATA = {"icc_profile", "gamma", "srgb", "chromaticity", "exif", "cicp"}


class EntryPointAssets(HTMLParser):
    def __init__(self):
        super().__init__()
        self.paths = set()

    def handle_starttag(self, tag, attrs):
        if tag not in {"script", "img", "link", "source"}:
            return
        for key, value in attrs:
            if key in {"src", "href"} and value:
                url = urlsplit(value)
                if not url.scheme and not url.netloc and url.path:
                    self.paths.add(url.path.lstrip("/"))


@dataclass(frozen=True)
class PackedFile:
    path: str
    stored_path: str
    source_bytes: int
    build_bytes: int
    digest: str
    transcoded: bool
    pixel_digest: str | None


def git(*args):
    return subprocess.check_output(["git", "-C", str(ROOT), *args])


def runtime_paths():
    # Include local gameplay changes and new runtime assets. Git's ignore rules
    # exclude backup files, intermediate sprite exports and local credentials.
    listed = git("ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", "assets", "extensions")
    paths = set(ROOT_FILES + EXTRA_RUNTIME_FILES)
    for raw in listed.split(b"\0")[:-1]:
        path = PurePosixPath(raw.decode("utf-8"))
        if path.parts[:2] in {("assets", "bossmode"), ("assets", "bulletsofdebug"), ("assets", "marketing")}:
            continue
        if path.suffix.lower() in EDITOR_FORMATS:
            continue
        paths.add(path.as_posix())
    return sorted(paths)


def rgba_image(data):
    if not (data.startswith(PNG_SIGNATURE) or data[8:16] == b"WEBPVP8L"):
        return None
    with Image.open(io.BytesIO(data)) as source:
        if (getattr(source, "n_frames", 1) != 1 or source.mode not in {"RGB", "RGBA", "P", "L", "LA", "1"}
                or PNG_METADATA.intersection(source.info) or max(source.size) > 16_383
                or source.width * source.height > 32_000_000):
            return None
        return source.convert("RGBA")


def pixel_hash(image):
    digest = sha256(f"{image.width}x{image.height}:RGBA\0".encode())
    digest.update(image.tobytes())
    return digest.hexdigest()


def exact_webp(path, pixels, original_size, digest):
    encoded = io.BytesIO()
    pixels.save(encoded, "WEBP", lossless=True, exact=True, quality=60, method=2)
    if encoded.tell() + 4096 >= original_size:
        return None
    with Image.open(encoded) as decoded:
        if pixel_hash(decoded.convert("RGBA")) != digest:
            raise ValueError(f"Lossless round trip changed pixels in {path}")
    return encoded.getvalue()


def existing_asset(folder, relative):
    path = folder / relative
    if not path.is_file() and path.suffix.lower() == ".png":
        path = folder / (relative + WEBP_SUFFIX)
    return path


def audited_exclusions(paths):
    if not EXCLUSIONS.is_file():
        return set()
    plan = json.loads(EXCLUSIONS.read_text(encoding="utf-8"))
    digest = sha256()
    for path in paths:
        if PurePosixPath(path).suffix.lower() in {".js", ".html", ".css"}:
            digest.update(path.encode() + b"\0" + sha256((ROOT / path).read_bytes()).digest())
    if digest.hexdigest() != plan["runtimeFingerprint"]:
        print("Runtime sources changed since the asset audit. Including all unaudited files.", flush=True)
        return set()
    return {path for group in plan["reasons"].values() for path in group}


def pack_file(relative, output, existing_paths, reuse=None):
    source = ROOT / relative
    if source.resolve() != source or not source.is_file():
        raise ValueError(f"Expected a regular runtime file: {relative}")
    before = source.stat()
    data = source.read_bytes()
    pixels = None
    if len(data) >= IMAGE_CANDIDATE_BYTES and source.suffix.lower() in {".png", ".webp"}:
        pixels = rgba_image(data)
    pixels_digest = pixel_hash(pixels) if pixels is not None else None
    packed = None
    cached = existing_asset(reuse, relative) if reuse else None
    if cached and cached.is_file():
        previous = cached.read_bytes()
        if previous == data:
            pixels = None  # The previous build already tested compression for these bytes.
        elif pixels is not None and previous[8:16] == b"WEBPVP8L" and len(previous) < len(data):
            old_pixels = rgba_image(previous)
            if old_pixels is not None and pixel_hash(old_pixels) == pixels_digest:
                packed = previous
    if packed is None and pixels is not None:
        packed = exact_webp(source, pixels, len(data), pixels_digest)
    target = output / relative
    if packed is not None and source.suffix.lower() == ".png":
        target = target.with_name(target.name + WEBP_SUFFIX)
        if relative + WEBP_SUFFIX in existing_paths:
            raise ValueError(f"Packed filename collides with runtime input: {relative}")
    target.parent.mkdir(parents=True, exist_ok=True)
    payload = data if packed is None else packed
    target.write_bytes(payload)
    after = source.stat()
    if (before.st_size, before.st_mtime_ns) != (after.st_size, after.st_mtime_ns):
        raise ValueError(f"Runtime input changed during packaging: {relative}")
    return PackedFile(relative, target.relative_to(output).as_posix(), len(data), len(payload),
                      sha256(payload).hexdigest(), packed is not None, pixels_digest)


def deduplicate(records, stage):
    groups = defaultdict(list)
    for row in records:
        extension = PurePosixPath(row.stored_path).suffix.lower()
        if row.pixel_digest:
            groups[("pixels", row.pixel_digest)].append(row)
        elif extension in MEDIA_EXTENSIONS:
            groups[(extension, row.digest)].append(row)

    aliases = {}
    bytes_saved = 0
    for group in groups.values():
        if len(group) < 2:
            continue
        kept, *duplicates = sorted(group, key=lambda row: (row.build_bytes, row.path))
        for row in duplicates:
            aliases[row.path] = kept.stored_path
            (stage / row.stored_path).unlink()
            bytes_saved += row.build_bytes
    if aliases:
        (stage / ALIASES_FILE).write_bytes("".join(f"{path}\t{target}\n" for path, target in sorted(aliases.items())).encode())
    return aliases, bytes_saved


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="new path for the finished play folder")
    parser.add_argument("--reuse", type=Path, help="verify and reuse lossless derivatives from an earlier play build")
    args = parser.parse_args()
    output = args.output.resolve()
    if output.exists() or not output.parent.is_dir():
        parser.error("output must be a new directory with an existing parent")

    all_paths = [path for path in runtime_paths() if (ROOT / path).is_file()]
    excluded = audited_exclusions(all_paths)
    paths = [path for path in all_paths if path not in excluded]
    existing_paths = set(paths)
    entry = EntryPointAssets()
    entry.feed((ROOT / "index.html").read_text(encoding="utf-8"))
    missing = (entry.paths | set(ROOT_FILES + EXTRA_RUNTIME_FILES)) - existing_paths
    if missing:
        raise ValueError(f"Missing game entry point files: {', '.join(sorted(missing))}")

    source_commit = git("rev-parse", "HEAD").decode().strip()
    stage = output.with_name(output.name + ".building")
    stage.mkdir()
    records = []
    try:
        with ThreadPoolExecutor(max_workers=6) as executor:
            for index, record in enumerate(executor.map(lambda path: pack_file(path, stage, existing_paths, args.reuse), paths), 1):
                records.append(record)
                if index % 2000 == 0:
                    print(f"Packed {index:,} of {len(paths):,} files", flush=True)

        aliases, duplicate_bytes = deduplicate(records, stage)
        alias_bytes = (stage / ALIASES_FILE).stat().st_size if aliases else 0
        build_hash = sha256("".join(f"{row.path}\0{row.digest}\n" for row in records).encode()).hexdigest()
        info = {
            "title": "Bullets of Fury",
            "buildId": f"BOF-Play-{build_hash[:16]}",
            "sourceCommit": source_commit,
            "files": len(records) - len(aliases) + bool(aliases),
            "sourceBytes": sum(row.source_bytes for row in records),
            "buildBytes": sum(row.build_bytes for row in records) - duplicate_bytes + alias_bytes,
            "losslessWebpFiles": sum(row.transcoded for row in records),
            "excludedFiles": len(all_paths) - len(paths),
            "excludedSourceBytes": sum((ROOT / path).stat().st_size for path in all_paths if path in excluded),
            "duplicateAliases": len(aliases),
            "duplicateBytesSaved": duplicate_bytes - alias_bytes,
        }
        (stage / "BUILD-INFO.json").write_text(json.dumps(info, indent=2) + "\n", encoding="utf-8")
        stage.rename(output)
    except BaseException:
        if stage.resolve() == stage and stage.parent == output.parent:
            shutil.rmtree(stage)
        raise
    print(json.dumps(info, indent=2), flush=True)


if __name__ == "__main__":
    main()
