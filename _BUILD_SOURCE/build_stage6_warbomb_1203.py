"""Normalize the authored warbomb reel and derive a shadow from the existing hull."""

import hashlib
import json
from pathlib import Path

from PIL import Image, ImageFilter


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / '_BUILD_SOURCE/stage6_warbomb_1203/warbomb_reel_source.png'
DEST = ROOT / 'assets/game/levels/stage_06/effects/warbomb_1203'
CELL = 256
TIMES = [0.055, 0.075, 0.095, 0.11, 0.16, 0.23, 0.26, 0.38]


def export(path, expected):
    expected.save(path, lossless=True, exact=True, method=4)
    with Image.open(path) as image:
        assert image.convert('RGBA').tobytes() == expected.tobytes(), path


def danger_rows(frame):
    rows = []
    px = frame.load()
    for y in range(32):
        mask = 0
        for x in range(32):
            r, g, _, a = px[x * 8 + 4, y * 8 + 4]
            if a >= 152 and r >= 170 and g >= 80:
                mask |= 1 << x
        rows.append(mask)
    return rows


def main():
    DEST.mkdir(parents=True, exist_ok=True)
    source = Image.open(SOURCE).convert('RGBA')
    master = json.JSONDecoder().raw_decode((ROOT / 'assets/carrier_assault_art_1101.js').read_text().split('CA111_ART=', 1)[1])[0]
    hull_source = ROOT / master['banks']['nuclear_hull']['path']
    sheet = Image.new('RGBA', (CELL * 4, CELL * 2))
    frames, crops, hot = [], [], []
    for i in range(8):
        col, row = i % 4, i // 4
        crop = (round(source.width * col / 4), round(source.height * row / 2),
                round(source.width * (col + 1) / 4), round(source.height * (row + 1) / 2))
        im = source.crop(crop)
        # Remove transparent generation fringe. All cells share the same canvas and scale.
        im.putalpha(im.getchannel('A').point(lambda a: a if a >= 52 else 0))
        im = im.resize((240,240), Image.Resampling.NEAREST)
        cell = Image.new('RGBA',(CELL,CELL))
        cell.paste(im,(8,8))
        bounds = cell.getbbox()
        assert bounds and bounds[0] >= 8 and bounds[1] >= 8 and bounds[2] <= 248 and bounds[3] <= 248
        sheet.paste(cell,(col*CELL,row*CELL))
        frames.append([col*CELL,row*CELL,CELL,CELL])
        crops.append(crop)
        hot.append(danger_rows(cell))
    with Image.open(hull_source) as original:
        alpha = original.convert('RGBA').getchannel('A').filter(ImageFilter.GaussianBlur(6))
        shadow = Image.new('RGBA',original.size,(2,5,16,0))
        shadow.putalpha(alpha)
    assert all(dimen % 2 == 0 for dimen in (*sheet.size,*shadow.size,CELL))
    export(DEST/'detonation.webp',sheet)
    export(DEST/'airship_shadow.webp',shadow)
    data = dict(key='stage6_warbomb_impact',path=(DEST/'detonation.webp').relative_to(ROOT).as_posix(),
                shadowKey='stage6_warbomb_shadow',shadowPath=(DEST/'airship_shadow.webp').relative_to(ROOT).as_posix(),
                cell=CELL,anchor=[128,128],poses=frames,times=TIMES,hot=hot)
    (ROOT/'assets/stage6_warbomb_art_1203.js').write_text('"use strict";\nconst WB1203_ART='+json.dumps(data,separators=(',',':'))+';\n',encoding='utf-8',newline='\n')
    (DEST/'manifest.json').write_text(json.dumps({**data,'source':SOURCE.relative_to(ROOT).as_posix(),
        'sourceTool':'built-in image_gen','sourceFile':'exec-e1929ae7-7940-4e42-8d84-397dfbf10b1d.png',
        'sourceSHA256':hashlib.sha256(SOURCE.read_bytes()).hexdigest(),'sourceCrops':crops,
        'shadowSource':hull_source.relative_to(ROOT).as_posix(),'worldPivot':[128,128]},indent=2)+'\n',encoding='utf-8')


if __name__ == '__main__':
    main()
