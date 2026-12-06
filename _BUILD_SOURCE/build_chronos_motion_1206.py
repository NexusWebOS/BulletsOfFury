"""Chronos living-body motion banks (CM1206), December 6, 2026.

    python _BUILD_SOURCE/build_chronos_motion_1206.py

Through his whole gun form and Chromium form Chronos was drawn as ONE frozen stance cell
(unfold_identity 14 / chromium_identity 6) while he glides between lanes; only the held rotor
moved. PixelLab animate_image jobs made FROM those exact stance cells (sources, prompts and job
ids in _ART_SOURCES/chronos_pixellab_1206/) supply:
    hover  8 frames  loop     gentle bob, breath, core pulse
    fire   6 frames  loop     shoulder/arm recoil shudder (first prompt rejected: invented muzzle
                              blasts and a dark core; see that folder's *_fire/ vs *_fire2/)
    lean   3 frames           progressive bank to the right; frames 4-6 of the job turned into a
                              stumbling leg kick and are not used. Left lean = whole-pose mirror.
Each 128x216 PixelLab frame is the crop at (104,56) of the 336x336 stance cell, so it is placed
back at that exact offset: same cell, same pivot [168,104], same scale. Alpha is made hard (>=128).
Per frame this measures, against the stance:
    gun  - offset of the gun receiver/barrels (the held rotor and the shot origin follow it)
    torso- offset of the chest (the stance's lamp/core light overlay follows it on hover/fire)
    spans- the frame's own alpha rows for hit testing
White hit masks share each frame's exact alpha.
"""
from pathlib import Path
from PIL import Image
import numpy as np, json

R = Path(__file__).resolve().parents[1]
SRC = R / '_ART_SOURCES' / 'chronos_pixellab_1206'
DEST = R / 'assets' / 'game' / 'shared' / 'combat' / 'chronos_motion_1206'; DEST.mkdir(parents=True, exist_ok=True)
CELL, PIV, CROP, COLS = 336, (168, 104), (104, 56), 8
FORMS = {
    'gun': dict(stance=('assets/game/shared/combat/chronos_arsenal_1205/unfold_identity.webp', 14, 5),
                hover='gun_idle_try1', fire='gun_fire2', lean='gun_lean'),
    'chrome': dict(stance=('assets/game/shared/combat/chronos_arsenal_1205/chromium_identity.webp', 6, 5),
                   hover='chrome_idle', fire='chrome_fire2', lean='chrome_lean'),
}
GUN_BOX = (148, 196, 190, 268)    # receiver + barrels in the stance cell
TORSO_BOX = (128, 96, 210, 170)   # chest/core in the stance cell


def cell_of(path, i, cols):
    im = Image.open(R / path).convert('RGBA')
    return np.array(im.crop(((i % cols) * CELL, (i // cols) * CELL, (i % cols) * CELL + CELL, (i // cols) * CELL + CELL)))


def place(frame_png):
    a = np.zeros((CELL, CELL, 4), np.uint8)
    f = np.array(Image.open(frame_png).convert('RGBA'))
    a[CROP[1]:CROP[1] + f.shape[0], CROP[0]:CROP[0] + f.shape[1]] = f
    a[..., 3] = np.where(a[..., 3] >= 128, 255, 0); a[a[..., 3] == 0] = 0
    return a


def offset(ref, img, box, r=12):
    x0, y0, x1, y1 = box
    t = ref[y0:y1, x0:x1].astype(np.float32); ta = t[..., 3:] / 255
    best = None
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            s = img[y0 + dy:y1 + dy, x0 + dx:x1 + dx].astype(np.float32)
            if s.shape != t.shape: continue
            sa = s[..., 3:] / 255
            err = (np.abs(t[..., :3] * ta - s[..., :3] * sa).sum() + 255 * np.abs(ta - sa).sum() * 3) / t[..., 0].size
            if best is None or err < best[0]: best = (err, dx, dy)
    return [best[1], best[2]], round(float(best[0]), 1)


def spans_of(a):
    out = []
    for row in a[..., 3] > 0:
        xs = np.flatnonzero(np.diff(np.concatenate([[0], row.astype(np.int8), [0]])))
        out.append([int(v) for v in xs])  # alternating start, end(excl)
    return out


report, art = {}, {}
for form, F in FORMS.items():
    stance = cell_of(*F['stance'])
    frames, plan = [], {}
    for kind, n, pick in (('hover', F['hover'], range(1, 9)), ('fire', F['fire'], range(1, 7)), ('lean', F['lean'], range(1, 4))):
        plan[kind] = [len(frames) + i for i in range(len(pick))]
        for k in pick: frames.append((kind, place(SRC / n / f'frame_{k:02d}.png'), False))
    plan['leanLeft'] = [len(frames) + i for i in range(len(plan['lean']))]
    for i in plan['lean']:
        kind, a, _ = frames[i]
        # whole-pose mirror about the cell pivot (x=168): flip the cell, then shift by 2*168-336+... = 0
        frames.append(('leanLeft', a[:, ::-1].copy(), True))
    rows = (len(frames) + COLS - 1) // COLS
    sheet = np.zeros((rows * CELL, COLS * CELL, 4), np.uint8); hit = sheet.copy()
    meta = dict(gun=[], torso=[], spans=[], err=[])
    for i, (kind, a, mirrored) in enumerate(frames):
        y, x = (i // COLS) * CELL, (i % COLS) * CELL
        sheet[y:y + CELL, x:x + CELL] = a
        w = a.copy(); w[..., :3] = np.where(w[..., 3:] > 0, 255, 0); hit[y:y + CELL, x:x + CELL] = w
        ref = stance[:, ::-1] if mirrored else stance
        g, ge = offset(ref, a, GUN_BOX if not mirrored else (CELL - GUN_BOX[2], GUN_BOX[1], CELL - GUN_BOX[0], GUN_BOX[3]))
        t, te = offset(ref, a, TORSO_BOX if not mirrored else (CELL - TORSO_BOX[2], TORSO_BOX[1], CELL - TORSO_BOX[0], TORSO_BOX[3]))
        meta['gun'].append(g); meta['torso'].append(t); meta['spans'].append(spans_of(a)); meta['err'].append([ge, te])
    Image.fromarray(sheet).save(DEST / f'{form}.webp', lossless=True, method=4)
    Image.fromarray(hit).save(DEST / f'{form}_hit.webp', lossless=True, method=4)
    base = dict(w=CELL, h=CELL, cols=COLS, pivot=list(PIV), count=len(frames), plan=plan, gun=meta['gun'], torso=meta['torso'])
    art['motion_' + form] = dict(base, path=f'assets/game/shared/combat/chronos_motion_1206/{form}.webp', spans=meta['spans'])
    art['motion_' + form + '_hit'] = dict(base, path=f'assets/game/shared/combat/chronos_motion_1206/{form}_hit.webp')
    report[form] = dict(count=len(frames), plan=plan, gun=meta['gun'], torso=meta['torso'], match_error=meta['err'])

js = "'use strict';\n/* Generated by _BUILD_SOURCE/build_chronos_motion_1206.py. Do not edit. */\nconst CM1206_ART=" + json.dumps(art, separators=(',', ':')) + ";\n"
(R / 'assets' / 'chronos_motion_art_1206.js').write_text(js, encoding='utf-8', newline='\n')
(SRC / 'build_report.json').write_text(json.dumps(report, indent=1))
for f, v in report.items():
    print(f, v['count'], 'gun', v['gun'], '\n   torso', v['torso'], '\n   err', v['match_error'])
