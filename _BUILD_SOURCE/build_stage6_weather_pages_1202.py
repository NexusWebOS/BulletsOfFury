"""Pack the existing Stage 6 weather cells into small lossless draw pages."""

import json
import re
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / 'assets/game/levels/stage_06/stage/weather_pages_1202'
ATLAS = ROOT / 'assets/game/shared/atlases'


def main():
    source = (ROOT / 'assets/manifest.js').read_text(encoding='utf-8')
    families = ('low_rolling_bank', 'rain_cloud', 'heavy_rain_cloud')
    groups = {
        'clouds': (6, 256, 192, [f'nl6c_{family}_{f}' for family in families for f in range(6)]),
        'bolts': (2, 680, 510, [f'bg6_bolt_{f}' for f in range(8)]),
        'flashes': (2, 680, 510, [f'bg6_flash_{f}' for f in range(4)]),
    }
    DEST.mkdir(parents=True, exist_ok=True)
    sources = {}
    pages = {}
    cells = {}
    for group, (cols, cell_w, cell_h, keys) in groups.items():
        stride_w, stride_h = cell_w + 4, cell_h + 4
        page = Image.new('RGBA', (cols * stride_w, (len(keys) // cols) * stride_h))
        page_key = f'stage6_weather_master_{group}_1202'
        for index, key in enumerate(keys):
            match = re.search(r'"' + key + r'":(\["fx_weather_[0-9]"[^\]]+\])', source)
            atlas, x, y, width, height = json.loads(match[1])
            if atlas not in sources:
                with Image.open(ATLAS / f'{atlas}.png') as image:
                    sources[atlas] = image.convert('RGBA')
            dx, dy = (index % cols) * stride_w + 2, (index // cols) * stride_h + 2
            assert width <= cell_w and height <= cell_h, key
            page.paste(sources[atlas].crop((x, y, x + width, y + height)), (dx, dy))
            cells[key] = [page_key, dx, dy, width, height]
        path = DEST / f'{group}.webp'
        page.save(path, lossless=True, method=3, exact=True)
        with Image.open(path) as check:
            assert check.convert('RGBA').tobytes() == page.tobytes(), group
        pages[page_key] = path.relative_to(ROOT).as_posix()
    registry = json.dumps(dict(pages=pages, cells=cells), separators=(',', ':'))
    (ROOT / 'assets/stage6_weather_pages_1202.js').write_text(
        '"use strict";\nconst BOF_STAGE6_WEATHER=' + registry + ';\n'
        'for(const [key,path] of Object.entries(BOF_STAGE6_WEATHER.pages))XART._src[key]=path;\n',
        encoding='utf-8', newline='\n',
    )
    print(f'Packed and verified {len(cells)} cells on {len(pages)} lossless pages.')


if __name__ == '__main__':
    main()
