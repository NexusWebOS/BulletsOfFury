from pathlib import Path

from PIL import Image


def build():
    root = Path(__file__).resolve().parents[1]
    masters = root / '_BUILD_SOURCE/helicopter_death_1111/sources'
    cell = 272
    sheet = Image.new('RGBA', (cell * 3, cell * 4))
    for row, state in enumerate(('intact', 'critical')):
        body = Image.open(masters / f'ovbody_{state}-furious.png').convert('RGBA')
        padded = Image.new('RGBA', (cell, cell))
        padded.paste(body, ((cell - body.width) // 2, (cell - body.height) // 2))
        for column, angle in enumerate((45, 0, -45)):
            facing = padded.rotate(angle, resample=Image.Resampling.NEAREST)
            hit = Image.new('RGBA', facing.size, 'white')
            hit.putalpha(facing.getchannel('A'))
            sheet.paste(facing, (column * cell, row * cell))
            sheet.paste(hit, (column * cell, (row + 2) * cell))
    output = root / 'assets/game/levels/stage_01/boss/overlord_wall_facing_1202.webp'
    sheet.save(output, lossless=True, method=6)


if __name__ == '__main__':
    build()
