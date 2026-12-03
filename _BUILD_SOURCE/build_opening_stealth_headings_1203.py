"""Bake the native Harrier stealth aircraft and its existing roll into heading cells."""

import json
import math
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / 'assets/game/levels/stage_06/enemies/opening_stealth_1203'
CELL = 288
DIRS = 32
SOURCE = 'assets/game/levels/stage_06/boss/bosses/skycarrier/ace_top.png'
ROLL = 'assets/game/shared/combat/part2_1010/stealth_roll_blue_{:02}.png'
TURN = 360 * 5 / DIRS


def heading(source, degrees):
    with Image.open(ROOT / source) as image:
        sprite = image.convert('RGBA')
    frame = Image.new('RGBA', (CELL, CELL))
    frame.paste(sprite, ((CELL - sprite.width) // 2, (CELL - sprite.height) // 2))
    frame = frame.rotate(-degrees, Image.Resampling.NEAREST)
    left, top, right, bottom = frame.getbbox()
    assert left > 0 and top > 0 and right < CELL and bottom < CELL, (source, degrees)
    return frame


def page(name, frames):
    assert len(frames) == 16
    sheet = Image.new('RGBA', (CELL * 4, CELL * 4))
    for i, frame in enumerate(frames):
        sheet.paste(frame, (i % 4 * CELL, i // 4 * CELL))
    target = DEST / f'{name}.webp'
    sheet.save(target, lossless=True, exact=True, method=4)
    with Image.open(target) as check:
        assert check.convert('RGBA').tobytes() == sheet.tobytes()
    return {'key': 'p2_opening_' + name, 'path': target.relative_to(ROOT).as_posix()}


def roll_socket(source, degrees):
    with Image.open(ROOT / source) as image:
        alpha = image.convert('RGBA').getchannel('A')
    y = alpha.getbbox()[3] - 8
    while not (row := alpha.crop((0, y, alpha.width, y + 1)).getbbox()):
        y -= 1
    dx = (row[0] + row[2]) / 2 - alpha.width / 2
    dy = y - alpha.height / 2
    angle = math.radians(degrees)
    return [round(dx * math.cos(angle) - dy * math.sin(angle), 3),
            round(dx * math.sin(angle) + dy * math.cos(angle), 3)]


def main():
    DEST.mkdir(parents=True, exist_ok=True)
    headings = [page(f'heading_{half}', [
        heading(SOURCE, i * 360 / DIRS) for i in range(half * 16, (half + 1) * 16)
    ]) for half in range(2)]
    rolls, sockets = [], []
    for side, name in [(-1, 'roll_left'), (1, 'roll_right')]:
        poses = [(ROLL.format((16 - i) % 16 if side < 0 else i), 180 + side * TURN * i / 15)
                 for i in range(16)]
        rolls.append(page(name, [heading(*pose) for pose in poses]))
        sockets.append([roll_socket(*pose) for pose in poses])
    data = dict(cell=CELL, dirs=DIRS, headings=headings, rolls=rolls, source=SOURCE, rollSource=ROLL)
    data['rollSockets'] = sockets
    (ROOT / 'assets/opening_stealth_art_1203.js').write_text(
        '"use strict";\nconst P2_OPENING_ART=' + json.dumps(data, separators=(',', ':')) + ';\n',
        encoding='utf-8', newline='\n',
    )


if __name__ == '__main__':
    main()
