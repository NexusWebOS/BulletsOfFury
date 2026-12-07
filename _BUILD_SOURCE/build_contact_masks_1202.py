"""Pack exact collision thresholds from the registered, unchanged source art."""

import gzip
import json
import struct
from pathlib import Path

import numpy as np
from PIL import Image


ROOT = Path(__file__).resolve().parents[1]


def registry(path, name):
    source = (ROOT / "assets" / path).read_text(encoding="utf-8")
    return json.JSONDecoder().raw_decode(source.split(f"const {name}=", 1)[1])[0]


def art_layout(bank):
    width = bank.get("cell") or bank["cw"]
    height = bank.get("cell") or bank["ch"]
    directions = bank.get("dirs", 1)
    columns = bank["cols"]
    direction_rows = bank.get("dirRows", 1)
    frames = bank["frames"]
    for frame in range(frames):
        for direction in range(directions):
            if "cell" in bank:
                x = direction % columns
                y = frame * direction_rows + direction // columns
            else:
                x, y = frame % columns, frame // columns
            yield x * width, y * height, width, height


def model_banks(source, extras):
    for model in source["models"].values():
        yield model["bank"]
        for key in extras:
            if model.get(key):
                yield model[key]
        if model.get("hatch"):
            yield model["hatch"]["bank"]
        for module in model.get("modules", []):
            yield module["bank"]
        for arm in model.get("arms", []):
            for link in arm["links"]:
                yield link["bank"]


def pack(stage, banks):
    entries, pixels = {}, bytearray()
    for bank, threshold in banks:
        key = bank["key"]
        if key in entries:
            continue
        offset = len(pixels)
        min_channel = bank.get("minChannel")
        with Image.open(ROOT / bank["path"]) as image:
            rgba = image.convert("RGBA")
            alpha = np.asarray(rgba.getchannel("A"))
            bright = np.asarray(rgba)[:, :, :3].max(axis=2) > min_channel if min_channel is not None else None
        for x, y, width, height in art_layout(bank):
            cell = alpha[y : y + height, x : x + width]
            assert cell.shape == (height, width) and width % 2 == height % 2 == 0, key
            opaque = cell > threshold
            if bright is not None:
                opaque &= bright[y : y + height, x : x + width]
            opaque = opaque.ravel()
            packed = np.packbits(opaque, bitorder="little")
            assert np.array_equal(np.unpackbits(packed, count=opaque.size, bitorder="little"), opaque)
            pixels.extend(packed.tobytes())
        entries[key] = {
            "offset": offset, "width": width, "height": height, "stride": packed.size,
            "frames": bank["frames"], "directions": bank.get("dirs", 1),
        }
    header = json.dumps({"banks": entries, "bytes": len(pixels)}, separators=(",", ":")).encode()
    payload = struct.pack("<I", len(header)) + header + pixels
    path = ROOT / "assets" / "game" / "levels" / f"stage_{stage:02}" / "contact-masks-1202.gz"
    compressed = gzip.compress(payload, mtime=0)
    path.write_bytes(compressed)
    print(f"Stage {stage}: {len(entries)} banks, {len(pixels):,} packed bytes, {len(compressed):,} on disk")


def pack_chronos_wave():
    directory = Path("assets/game/shared/combat/chronos_wave_1025")
    source = directory / "wave_smooth.png"
    with Image.open(ROOT / source) as image:
        pixels = np.asarray(image.convert("RGBA"))
    # Preserve the old runtime recolor, including the original alpha and cell layout.
    Image.fromarray(pixels[:, :, [2, 0, 0, 3]]).save(ROOT / directory / "wave_smooth_red.png")
    pack(5, [(dict(key="c41_wave", path=source, cw=320, ch=640, cols=8, frames=28, minChannel=150), 180)])


def main():
    stage_one = []
    stage_one_sources = {
        key: f"assets/game/levels/stage_01/stage/{key}.png"
        for key in ("bg_stage01_intact", "bg_stage01_destroyed")
    }
    legacy_map = "assets/game/shared/combat/mapJungle.png"
    stage_one_sources[legacy_map] = legacy_map
    for key, path in stage_one_sources.items():
        with Image.open(ROOT / path) as image:
            width, height = image.size
        stage_one.append((dict(key=key, path=path, cw=width, ch=height, cols=1, frames=1), 140))
    pack(1, stage_one)
    pack_chronos_wave()
    stage_eight = registry("stage8_amplify_art_1101.js", "S811_ART")
    pack(8, [(bank, 80) for bank in model_banks(stage_eight, ("spin",))] + [(stage_eight["banks"]["flame"], 80)])
    stage_nine = registry("stage9_amplify_art_1101.js", "S911_ART")
    horizon = registry("horizon_symbiote_art_1029.js", "EH57_ART")
    pack(9, [(bank, 80) for bank in model_banks(stage_nine, ("morph", "orb"))] + [(horizon["ship_hit"], 48)])


if __name__ == "__main__":
    main()
