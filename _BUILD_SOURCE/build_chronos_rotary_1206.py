"""Register the ImageGen Chromium turn poses and bake directional rotary effects."""
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / '_ART_SOURCES/chronos_unfold_1205/rotary-turnaround-1206.png'
OUT = ROOT / 'assets/game/shared/combat/chronos_arsenal_1205'
registry = (ROOT / 'assets/chronos_arsenal_art_1205.js').read_text().split('const CA1205_ART=', 1)[1]
BASE = json.JSONDecoder().raw_decode(registry)[0]
NEAREST = Image.Resampling.NEAREST
CELL = (224, 244)
PIVOT = (112, 68)
SCALE = .54
VIEWS = 16
LIGHTS = (.71, .91, 1.13, .91)
ROTOR_PHASES = 6

# Hip axis and physical gun sockets measured on the nine source views.
ROOTS = [(228, 81), (608, 81), (1002, 83), (218, 504), (608, 503),
         (1004, 504), (229, 928), (608, 928), (1010, 927)]
BORES = [(228, 339), (674, 336), (1114, 317), (349, 730), (737, 713),
         (1121, 705), (313, 1111), (679, 1097), None]
GRIPS = [(228, 226), (638, 225), (1050, 220), (267, 637), (650, 637),
         (1069, 642), (280, 1087), (668, 1082), None]


def emit(key, frames, pivot, columns):
    width, height = frames[0].size
    assert width % 2 == height % 2 == 0
    sheet = Image.new('RGBA', (width * columns, height * math.ceil(len(frames) / columns)))
    for i, frame in enumerate(frames):
        assert frame.size == (width, height), (key, frame.size)
        sheet.paste(frame, (i % columns * width, i // columns * height))
    target = OUT / (key + '.webp')
    sheet.save(target, lossless=True, exact=True)
    return {'path': target.relative_to(ROOT).as_posix(), 'w': width, 'h': height,
            'cols': columns, 'pivot': pivot, 'count': len(frames), 'pixelSnap': True}


def spans(frame):
    a = np.asarray(frame.getchannel('A')) > 96
    return [np.flatnonzero(np.diff(np.r_[False, row, False])).tolist() for row in a]


def base_cells(key, first, count):
    a = BASE[key]
    with Image.open(ROOT / a['path']) as image:
        frames = []
        for i in range(first, first + count):
            x, y = i % a['cols'] * a['w'], i // a['cols'] * a['h']
            frames.append(image.crop((x, y, x + a['w'], y + a['h'])).convert('RGBA'))
    return frames, a['pivot']


def wrap(frame, anchor, cell, pivot):
    plate = Image.new('RGBA', cell)
    plate.paste(frame, (pivot[0] - anchor[0], pivot[1] - anchor[1]))
    return plate


def make_body():
    faces = Image.open(SOURCE).convert('RGBA')
    plates, muzzles, grips = [], [], []
    for yaw in range(VIEWS):
        i = yaw if yaw <= 8 else VIEWS - yaw
        col, row = i % 3, i // 3
        x, y = col * faces.width // 3, row * faces.height // 3
        piece = faces.crop((x, y, (col + 1) * faces.width // 3, (row + 1) * faces.height // 3))
        crop = piece.resize((round(piece.width * SCALE), round(piece.height * SCALE)), NEAREST)
        pixels = np.array(crop)
        pixels[pixels[:, :, 3] < 80] = 0
        crop = Image.fromarray(pixels)
        root = ROOTS[i]
        plate = wrap(crop, (round((root[0] - x) * SCALE), round((root[1] - y) * SCALE)), CELL, PIVOT)
        flip = yaw > 8
        if flip:
            plate = plate.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
            # Keep the center at the same integer pivot after the mirror.
            plate = wrap(plate, (PIVOT[0] - 1, PIVOT[1]), CELL, PIVOT)
        l, t, r, b = plate.getbbox()
        assert 0 < l < r < CELL[0] and 0 < t < b < CELL[1], (yaw, plate.getbbox())
        plates.append(plate)

        def offset(point):
            return None if point is None else [(-1 if flip else 1) * round((point[0] - root[0]) * SCALE),
                                                round((point[1] - root[1]) * SCALE)]

        muzzles.append(offset(BORES[i]))
        grips.append(offset(GRIPS[i]))
    # The live front plate remains the exact pre-existing actor and rotor.
    muzzles[0] = BASE['chromium_identity']['muzzle']
    return plates, muzzles, grips


def light(frame, level):
    a = np.array(frame)
    rgb = a[:, :, :3].astype(float)
    r, g, b = np.moveaxis(rgb, -1, 0)
    mask = (g > 74) & (g - r > 34) & (g >= b * .8) & (a[:, :, 3] > 150)
    a[:, :, :3][mask] = np.rint((rgb[mask] * level).clip(0, 255)).astype(np.uint8)
    return Image.fromarray(a)


def flash(frame):
    image = Image.new('RGBA', CELL, 'white')
    image.putalpha(frame.getchannel('A'))
    return image


def rotor_cels(plates, muzzles, grips):
    frames, anchors = [], []
    cell, pivot = (76, 76), (38, 38)
    yy, xx = np.indices((cell[1], cell[0]))
    for yaw, (plate, muzzle, grip) in enumerate(zip(plates, muzzles, grips)):
        if yaw == 0 or muzzle is None:
            frames.extend([Image.new('RGBA', cell)] * ROTOR_PHASES)
            anchors.append(None)
            continue
        dx, dy = muzzle[0] - grip[0], muzzle[1] - grip[1]
        length = math.hypot(dx, dy)
        u, v = dx / length, dy / length
        x, y = muzzle[0], muzzle[1]
        anchors.append([x,y])
        bx, by = PIVOT[0] + x - pivot[0], PIVOT[1] + y - pivot[1]
        patch = np.array(plate.crop((bx, by, bx + cell[0], by + cell[1])))
        rgb = patch[:, :, :3].astype(float)
        along = (xx - pivot[0]) * u + (yy - pivot[1]) * v
        across = (xx - pivot[0]) * v - (yy - pivot[1]) * u
        mask = (along < 3) & (along > -length * .84) & (abs(across) < min(17, length * .62))
        mask &= (rgb.max(axis=2) - rgb.min(axis=2) < 23) & (rgb.max(axis=2) > 28) & (patch[:,:,3] > 220)
        for k in range(ROTOR_PHASES):
            pulse = (.91 + .29 * np.cos(across * .77 + k * math.tau / ROTOR_PHASES))[:, :, None]
            frame = np.zeros_like(patch)
            frame[:, :, :3][mask] = np.rint((rgb * pulse)[mask].clip(0, 255)).astype(np.uint8)
            frame[:, :, 3][mask] = 255
            frames.append(Image.fromarray(frame))
    return frames, anchors, pivot


def directions(key, first, count, cell, pivot, angles, columns):
    seed, anchor = base_cells(key, first, count)
    frames = [wrap(cel, anchor, cell, pivot) for cel in seed]
    sprites = [frame.rotate(angle, resample=NEAREST, center=pivot) for angle in angles for frame in frames]
    return sprites, columns


def trim_effect(frames, pivot):
    bounds = [f.getbbox() for f in frames]
    left, top = min(a[0] for a in bounds), min(a[1] for a in bounds)
    right, bottom = max(a[2] for a in bounds), max(a[3] for a in bounds)
    right += (right - left) % 2
    bottom += (bottom - top) % 2
    return [f.crop((left, top, right, bottom)) for f in frames], (pivot[0] - left, pivot[1] - top)


body, muzzles, grips = make_body()
art = {}
art['rotary_actor'] = emit('rotary_actor', [light(plate, k) for plate in body for k in LIGHTS], PIVOT, 8)
art['rotary_actor'].update(lights=len(LIGHTS), muzzles=muzzles, spans=[spans(f) for f in body])
art['rotary_actor_hit'] = emit('rotary_actor_hit', [flash(plate) for plate in body], PIVOT, 8)
rotors, anchors, pivot = rotor_cels(body, muzzles, grips)
art['rotary_actor_barrel'] = emit('rotary_actor_barrel', rotors, pivot, 12)
art['rotary_actor_barrel'].update(phases=ROTOR_PHASES, anchors=anchors)

angles = [k * 360 / VIEWS for k in range(VIEWS)]
for dest, source, first, n, cell, pivot, cols in (
    ('rotary_actor_muzzle', 'rotary_muzzle', 48, 8, (228, 228), (114, 114), 8),
    ('rotary_actor_tracer', 'rotary_round', 24, 4, (64, 64), (32, 32), 16),
):
    frames, columns = directions(source, first, n, cell, pivot, angles, cols)
    frames, pivot = trim_effect(frames, pivot)
    art[dest] = emit(dest, frames, pivot, columns)

warnings = []
for starting_index in (6, 19, 32):
    frames, _ = directions('rotary_warning', starting_index, 1, (376, 222), (188, 26), (-45, 0, 45), 3)
    warnings.extend(frames)
warnings, pivot = trim_effect(warnings, (188, 26))
art['rotary_actor_warning'] = emit('rotary_actor_warning', warnings, pivot, 3)

path = ROOT / 'assets/chronos_rotary_art_1206.js'
path.write_text("'use strict';\n/* Generated by _BUILD_SOURCE/build_chronos_rotary_1206.py. */\n"
                'const CA1206_ROTARY_ART=' + json.dumps(art, separators=(',', ':')) + ';\n', encoding='utf-8')
