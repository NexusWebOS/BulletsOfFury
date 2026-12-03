"""Export overlapping, lossless viewport windows from the existing terrain art."""

import json
from pathlib import Path

import numpy as np
from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
STRIDE = 768
HEIGHT = STRIDE * 2


def main():
    source = (ROOT / "assets/layered_stages_art_1102.js").read_text(encoding="utf-8")
    art = json.JSONDecoder().raw_decode(source.split("const LS112_ART=", 1)[1])[0]
    manifest = {}
    for stage in (6, 7, 8):
        bank = art["levels"][str(stage)]
        with Image.open(ROOT / bank["path"]) as image:
            master = image.convert("RGBA")
        assert master.width % 2 == master.height % 2 == 0
        out = ROOT / "assets/game/levels" / f"stage_{stage:02}" / "terrain_pages_1202"
        out.mkdir(parents=True, exist_ok=True)
        pages = []
        for top in range(0, master.height, STRIDE):
            bottom = min(top + HEIGHT, master.height)
            part = master.crop((0, top, master.width, bottom))
            key = f"terrain_master_{stage}_{top}"
            path = out / f"{key}.webp"
            part.save(path, lossless=True, method=3)
            with Image.open(path) as page:
                original = np.asarray(part)
                exported = np.asarray(page.convert("RGBA"))
            opaque = original[:, :, 3] > 0
            assert np.array_equal(original[:, :, 3], exported[:, :, 3]), key
            assert np.array_equal(original[opaque], exported[opaque]), key
            pages.append(dict(key=key, path=path.relative_to(ROOT).as_posix(), top=top, bottom=bottom))
            if bottom == master.height:
                break
        manifest[bank["key"]] = dict(stage=stage, stride=STRIDE, pages=pages)
        print(f"Stage {stage} verified {len(pages)} source-exact windows.")
    (ROOT / "assets/terrain_pages_art_1202.js").write_text(
        '"use strict";\nconst BOF_TERRAIN_PAGES='
        + json.dumps(manifest, separators=(",", ":"))
        + ";\n",
        encoding="utf-8",
        newline="\n",
    )


if __name__ == "__main__":
    main()
