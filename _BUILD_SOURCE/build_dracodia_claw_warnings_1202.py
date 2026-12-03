"""Bake the four warning footprints from the equipped final-host claw contact spans."""

import json
import math
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'assets/game/levels/stage_08/boss/extended_claws_1031'
OUTPUT = SOURCE.parent / 'claw_warnings_1202'
COLORS = [(84, 230, 73), (255, 215, 45), (255, 65, 59)]


def build():
    rig = json.loads((SOURCE / 'manifest.json').read_text())
    registry = (ROOT / 'assets/boss_strike_art_1109b.js').read_text(encoding='utf-8')
    arms = json.JSONDecoder().raw_decode(registry[registry.index('{'):])[0]
    OUTPUT.mkdir(exist_ok=True)
    for name in ('sideL', 'sideR', 'jumpL', 'jumpR'):
        left = name.endswith('L')
        arm = arms['final-arm' if left else 'final-arm-right']
        side = 'left' if left else 'right'
        first = 12 if name.startswith('jump') else 16
        swept = Image.new('L', tuple(rig['logicalCell']))
        draw = ImageDraw.Draw(swept)
        for frame in range(16):
            pose = rig['banks'][name][first + frame]
            meta = arm['meta'][6 + frame * 6 // 16]
            tx, ty = meta['tip']
            sx, sy = pose['joints'][side]['shoulder']
            dx = sx + arm['mount'][0] - (420 if left else 155)
            dy = sy + arm['mount'][1] - 145
            # Same opaque tip region as the final-arm module in boss_animation_1109.js.
            for y in range(max(0, ty - 48), min(len(meta['spans']), ty + 49)):
                row = meta['spans'][y]
                for lo, hi in zip(row[::2], row[1::2]):
                    lo, hi = max(lo, tx - 52), min(hi, tx + 52)
                    if hi > lo:
                        draw.rectangle((math.floor(dx + lo), math.floor(dy + y),
                                        math.ceil(dx + hi) - 1, math.ceil(dy + y + 1) - 1), fill=255)
        # Native player contact samples extend four pixels from its center.
        inside = swept.filter(ImageFilter.MaxFilter(9))
        edge = ImageChops.subtract(inside.filter(ImageFilter.MaxFilter(3)), inside)
        alpha = ImageChops.lighter(inside.point(lambda x: 44 if x else 0), edge.point(lambda x: 160 if x else 0))
        for index, color in enumerate(COLORS):
            warning = Image.new('RGBA', inside.size, color)
            warning.putalpha(alpha)
            warning.save(OUTPUT / f'{name}_{index}.png', optimize=True)


if __name__ == '__main__':
    build()
