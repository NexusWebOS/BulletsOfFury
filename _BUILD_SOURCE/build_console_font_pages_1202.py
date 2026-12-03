"""Extract intact Pixelmap palette planes for the busiest console sizes."""

import json
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / 'assets/game/shared/ui/pixelmap_console_1202'
BANKS = ('command_10', 'command_14', 'command_18', 'command_24', 'command_28', 'command_42',
         'fury_strike_14', 'fury_strike_18', 'fury_strike_20', 'fury_strike_22', 'fury_strike_26', 'fury_strike_28', 'fury_strike_32')


def main():
    source = (ROOT / 'assets/pixelmap_ui_art_1027.js').read_text(encoding='utf-8')
    art = json.JSONDecoder().raw_decode(source.split('const PM27_ART=', 1)[1].lstrip())[0]
    DEST.mkdir(parents=True, exist_ok=True)
    pages = {}
    for name in BANKS:
        bank = art['banks'][name]
        w, h = bank['planeW'] * 2, bank['planeH'] * 2
        keys = []
        with Image.open(ROOT / bank['path']) as original:
            assert original.size == (w, h * 4), name
            for group in range(4):
                part = original.crop((0, group * h, w, (group + 1) * h)).convert('RGBA')
                key = f'pm27_hud_{name}_{group}'
                path = DEST / f'{name}_{group}.webp'
                part.save(path, lossless=True, exact=True, method=3)
                with Image.open(path) as check:
                    assert check.convert('RGBA').tobytes() == part.tobytes(), key
                keys.append([key, path.relative_to(ROOT).as_posix()])
        pages[bank['key']] = keys
    registry = json.dumps(pages, separators=(',', ':'))
    (ROOT / 'assets/console_font_pages_1202.js').write_text(
        '"use strict";\nconst BOF_CONSOLE_FONT_PAGES=' + registry + ';\n',
        encoding='utf-8', newline='\n',
    )
    print(f'Verified {len(BANKS) * 4} intact console font pages.')


if __name__ == '__main__':
    main()
