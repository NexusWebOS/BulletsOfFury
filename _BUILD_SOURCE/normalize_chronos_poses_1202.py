import copy
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
MATERIALS = ('regular', 'chrome', 'red', 'hit', 'red_hit')
CAPTION = 'Object.assign(BA119_ART,'


def normalize(registry, bank_name, source_group, start, ratio):
    owner = ROOT / 'assets' / registry
    script = owner.read_text(encoding='utf-8')
    prefix, body = script.split(CAPTION, 1)
    banks, end = json.JSONDecoder().raw_decode(body)
    bank = banks[bank_name]
    source_dir = ROOT / '_ART_SOURCES' / source_group / 'exports'
    manifest = json.loads((source_dir.parent / 'manifest.json').read_text(encoding='utf-8'))
    original = manifest[bank_name]
    bank['meta'] = copy.deepcopy(original['meta'])
    width, height = bank['cell']
    anchor_x, pivot_y = bank['pivot']
    anchor_y = pivot_y + 154
    new_w, new_h = round(width * ratio), round(height * ratio)
    offset = (round(anchor_x - anchor_x * new_w / width), round(anchor_y - anchor_y * new_h / height))

    def point(x, y):
        return [round(offset[0] + x * new_w / width), round(offset[1] + y * new_h / height)]

    for material in MATERIALS:
        filename = f'{bank_name}_{material}.webp'
        source_path = source_dir / filename
        with Image.open(source_path) as master:
            source = master.convert('RGBA')
        patched = source.copy()
        for frame in range(start, bank['count']):
            x, y = frame % bank['cols'] * width, frame // bank['cols'] * height
            pose = source.crop((x, y, x + width, y + height))
            fitted = Image.new('RGBA', (width, height))
            fitted.paste(pose.resize((new_w, new_h), Image.Resampling.NEAREST), offset)
            patched.paste(fitted, (x, y))
            if material == 'regular':
                alpha = np.asarray(fitted.getchannel('A')) > 0
                meta = bank['meta'][frame]
                meta['bounds'] = list(fitted.getbbox())
                meta['spans'] = [np.flatnonzero(np.diff(np.r_[False, row, False])).tolist() for row in alpha]
                for key in ('tip', 'headCenter', 'grip'):
                    if key in meta:
                        meta[key] = point(*meta[key])
                meta['bodyScaleCorrection'] = ratio
        target = ROOT / 'assets/game/shared/combat' / bank['folder'] / filename
        patched.save(target, lossless=True, exact=True, method=3)
        if isinstance(bank.get('sha256'), dict):
            bank['sha256'][material] = hashlib.sha256(target.read_bytes()).hexdigest()

    owner.write_text(prefix + CAPTION + json.dumps(banks, separators=(',', ':')) + body[end:],
                     encoding='utf-8', newline='\n')


if __name__ == '__main__':
    # Each oversized source group returns to the same planted body unit.
    normalize('overhead_slam_art_1111.js', 'blue-overhead', 'three_way_hammer_1111', 24, .88)
    for side in ('left', 'right'):
        normalize('overhead_slam_art_1111.js', 'blue-overhead-' + side, 'three_way_hammer_1111', 24, .90)
    normalize('rigid_hammer_art_1110.js', 'blue-empty', 'whole_hammer_1110', 0, .88)
