"""Chronos SpriteCook motion banks (CS1209), December 9, 2026 (Claude Code).

    python _BUILD_SOURCE/build_chronos_spritecook_1209.py [--review]

Mike: better animations for Chronos forming out of the ship into the chaingunner, his SSJR
transformation, side chaingun fire, laser-beam flying attacks and the chromium armour sequence,
with the same look 1:1. Every SpriteCook job (detailed mode, 640x640 frames) was animated FROM an
exact in-game cell (sources.json: bank/frame/bbox, sources/x2_*.png = 2x nearest upscale that was
uploaded). Frame 0 of each job is that cell, so frame 0's alpha box gives the exact scale and
offset back into the game cell. Every frame of the job is placed with that same transform, which
keeps the camera fixed and puts frame 0 back on the original pixels.

AI animations drift by their last frame. Where a sequence has to END on a real in-game cell too, a
second job was animated from that end cell doing the opposite motion and is played reversed; the
two halves are spliced where both are half-way (unfold, chromium assembly). The SSJR ends by easing
its last frames onto the real rage cell.

Output: assets/game/shared/combat/chronos_spritecook_1209/<bank>.webp (+ _hit white masks),
assets/chronos_spritecook_art_1209.js (CS1209_ART: cell, pivot, count, spans, per-frame core/gun),
_ART_SOURCES/chronos_spritecook_1209/build_report.json. --review writes contact sheets to _shots.
"""
from pathlib import Path
from PIL import Image, ImageDraw
import numpy as np, json, sys, hashlib

R = Path(__file__).resolve().parents[1]
SRC = R / '_ART_SOURCES' / 'chronos_spritecook_1209'
DEST = R / 'assets' / 'game' / 'shared' / 'combat' / 'chronos_spritecook_1209'
REVIEW = R / '_shots' / 'chronos_spritecook_1209'
PAD = 32
SOURCES = json.loads((SRC / 'sources.json').read_text())
CELLS = {
    'unfold_identity': ('assets/game/shared/combat/chronos_finish_1206/unfold_identity.webp', 336, 336, 5, (168, 104)),
    'chromium_assembly': ('assets/game/shared/combat/chronos_arsenal_1205/chromium_assembly.webp', 336, 336, 10, (168, 104)),
    'rotary_actor': ('assets/game/shared/combat/chronos_arsenal_1205/rotary_actor.webp', 224, 244, 8, (112, 68)),
    'unarmed_actor': ('assets/game/shared/combat/chronos_finish_1206/unarmed_actor.webp', 256, 256, 4, (128, 90)),
    'rage_unarmed_actor': ('assets/game/shared/combat/chronos_finish_1206/rage_unarmed_actor.webp', 256, 256, 4, (128, 90)),
}
# job -> the sc/ source it was animated from
JOB_SOURCE = {'ship_unfold': 'ship', 'gun_fold': 'gunform', 'armor_fwd': 'assembly0', 'armor_strip': 'chrome_end',
              'ssjr': 'regular', 'pilot': 'gunner_side', 'front_fire': 'gunner_front', 'gun_fire': 'gunform',
              'fly': 'regular', 'rage_fly': 'rage'}


def game_cell(bank, i):
    p, w, h, cols, _ = CELLS[bank]
    im = Image.open(R / p).convert('RGBA')
    return np.array(im.crop(((i % cols) * w, (i // cols) * h, (i % cols) * w + w, (i // cols) * h + h)))


def frames_of(job):
    im = Image.open(SRC / f'{job}.webp'); out = []
    for k in range(im.n_frames):
        im.seek(k); out.append(im.convert('RGBA').copy())
    return out


def alpha_box(a, t=128):
    ys, xs = np.nonzero(a[..., 3] >= t)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def place(job):
    """Every frame of a job, in its source bank's cell (padded by PAD), plus the frame-0 error."""
    s = SOURCES[JOB_SOURCE[job]]
    bank = s['bank'] if s['bank'] in CELLS else 'unarmed_actor'
    w, h = CELLS[bank][1], CELLS[bank][2]
    fr = frames_of(job)
    ox0, oy0, ox1, oy1 = alpha_box(np.array(fr[0]))
    sx0, sy0, sx1, sy1 = s['bbox']
    k = ((sx1 - sx0) / (ox1 - ox0) + (sy1 - sy0) / (oy1 - oy0)) / 2
    W, H = w + 2 * PAD, h + 2 * PAD
    out = []
    for f in fr:
        big = f.resize((round(f.width * k), round(f.height * k)), Image.LANCZOS)
        cell = Image.new('RGBA', (W, H))
        cell.alpha_composite(big, (round(PAD + sx0 - ox0 * k), round(PAD + sy0 - oy0 * k)))
        a = np.array(cell); a[..., 3] = np.where(a[..., 3] >= 128, 255, 0); a[a[..., 3] == 0] = 0
        out.append(a)
    ref = np.zeros_like(out[0]); ref[PAD:PAD + h, PAD:PAD + w] = game_cell(s['bank'], s['frame']) if s['bank'] in CELLS else 0
    err = float(np.abs((out[0][..., 3] > 0).astype(int) - (ref[..., 3] > 0).astype(int)).mean() * 100)
    return out, dict(bank=bank, w=W, h=H, pivot=[CELLS[bank][4][0] + PAD, CELLS[bank][4][1] + PAD], scale=round(k, 4),
                     frame0_alpha_mismatch_pct=round(err, 2)), ref


DASH_CANVAS, DASH_PIVOT, DASH_LOOP = (400, 360), (200, 110), 12


def dash_bank(k):
    """Bank-dash strafe loop for aim step k: placed on the native strike_hover composite (pose 8 = held,
    support/grip/gun at slot k), which lives in a 400x360 canvas with the body pivot at (200,110)."""
    s = SOURCES[f'dash{k}']
    fr = frames_of(f'dash{k}')
    ox0, oy0, ox1, oy1 = alpha_box(np.array(fr[0]))
    sx0, sy0, sx1, sy1 = s['bbox']
    sc = ((sx1 - sx0) / (ox1 - ox0) + (sy1 - sy0) / (oy1 - oy0)) / 2
    W, H = DASH_CANVAS
    out = []
    for f in fr:
        big = f.resize((round(f.width * sc), round(f.height * sc)), Image.LANCZOS)
        cell = Image.new('RGBA', (W, H))
        cell.alpha_composite(big, (round(sx0 - ox0 * sc), round(sy0 - oy0 * sc)))
        a = np.array(cell); a[..., 3] = np.where(a[..., 3] >= 128, 255, 0); a[a[..., 3] == 0] = 0
        out.append(a)
    ref = np.array(Image.open(SRC / 'sources' / f'dash{k}_composite.png').convert('RGBA'))
    err = float(np.abs((out[0][..., 3] > 0).astype(int) - (ref[..., 3] > 0).astype(int)).mean() * 100)
    return out, dict(scale=round(sc, 4), frame0_alpha_mismatch_pct=round(err, 2)), ref


def flash_of(a):
    """Orange/yellow muzzle-flash pixels in a frame (the armour is blue/grey, so these are only flash)."""
    r, g, b, al = [a[..., i].astype(int) for i in range(4)]
    return int(((al > 0) & (r > 200) & (g > 110) & (b < 120) & (r - b > 120)).sum())


def ease_to(frames, target, n):
    """Blend the last n frames onto the real end cell (alpha union -> target by the end)."""
    out = frames[:]
    for j in range(n):
        u = (j + 1) / n; i = len(out) - n + j
        a = out[i].astype(np.float32); t = target.astype(np.float32)
        m = a * (1 - u) + t * u
        al = np.where(u < .5, np.maximum(a[..., 3], t[..., 3]), t[..., 3])
        m[..., 3] = al; m[al == 0] = 0
        out[i] = m.astype(np.uint8)
    out[-1] = target.copy()
    return out


def fit_toward(frames, target):
    """Ease frames from identity to the transform that maps the last frame's box onto target's box."""
    x0, y0, x1, y1 = alpha_box(frames[-1], 1); tx0, ty0, tx1, ty1 = alpha_box(target, 1)
    r = ((tx1 - tx0) / (x1 - x0) + (ty1 - ty0) / (y1 - y0)) / 2
    cx, cy, tcx, tcy = (x0 + x1) / 2, (y0 + y1) / 2, (tx0 + tx1) / 2, (ty0 + ty1) / 2
    out, n = [], len(frames)
    for i, a in enumerate(frames):
        t = (i / (n - 1)) ** 1.5; k = 1 + (r - 1) * t
        im = Image.fromarray(a); H, W = a.shape[:2]
        big = im.resize((max(1, round(W * k)), max(1, round(H * k))), Image.LANCZOS)
        ox = cx + (tcx - cx) * t - cx * k; oy = cy + (tcy - cy) * t - cy * k
        c = Image.new('RGBA', (W, H)); c.alpha_composite(big, (0, 0)) if False else c.paste(big, (round(ox), round(oy)), big)
        b = np.array(c); b[..., 3] = np.where(b[..., 3] >= 128, 255, 0); b[b[..., 3] == 0] = 0
        out.append(b)
    return out


def flash_cut(frames, at, peak=.55):
    """Energy flash across a splice: the frames either side are lit toward white (alpha untouched)."""
    out = frames[:]
    for i, k in ((at - 1, peak), (at, peak * .7), (at + 1, peak * .3)):
        if 0 <= i < len(out):
            a = out[i].astype(np.float32); a[..., :3] += (255 - a[..., :3]) * k; a[a[..., 3] == 0] = 0
            out[i] = a.astype(np.uint8)
    return out


def spans_of(a):
    res = []
    for row in a[..., 3] > 0:
        xs = np.flatnonzero(np.diff(np.concatenate([[0], row.astype(np.int8), [0]])))
        res.append([int(v) for v in xs])
    return res


def core_of(a, piv):
    """Brightest blue-white blob centre (the chest core) relative to the pivot."""
    r, g, b, al = [a[..., i].astype(int) for i in range(4)]
    m = (al > 0) & (b > 200) & (g > 170) & (r < 235) & (b + g > 420)
    ys, xs = np.nonzero(m)
    if len(xs) < 4: return None
    return [int(round(xs.mean())) - piv[0], int(round(ys.mean())) - piv[1]]


def save_bank(name, frames, meta, cols=6):
    if len(frames) > 60: cols = 12
    DEST.mkdir(parents=True, exist_ok=True)
    W, H = meta['w'], meta['h']; n = len(frames); rows = (n + cols - 1) // cols
    sheet = np.zeros((rows * H, cols * W, 4), np.uint8); hit = sheet.copy()
    for i, a in enumerate(frames):
        y, x = (i // cols) * H, (i % cols) * W
        sheet[y:y + H, x:x + W] = a
        wm = a.copy(); wm[..., :3] = np.where(wm[..., 3:] > 0, 255, 0); hit[y:y + H, x:x + W] = wm
    rel = f'assets/game/shared/combat/chronos_spritecook_1209/{name}.webp'
    Image.fromarray(sheet).save(R / rel, lossless=True, method=4)
    Image.fromarray(hit).save(R / rel.replace('.webp', '_hit.webp'), lossless=True, method=4)
    core = [core_of(a, meta['pivot']) for a in frames]
    for i in range(len(core)):
        if core[i] is None: core[i] = core[i - 1] if i else [0, 0]
    sha = hashlib.sha256((R / rel).read_bytes()).hexdigest()[:12]
    base = dict(w=W, h=H, cols=cols, pivot=meta['pivot'], count=n, pixelSnap=True, core=core)
    return {name: dict(base, path=rel, spans=[spans_of(a) for a in frames]),
            name + '_hit': dict(base, path=rel.replace('.webp', '_hit.webp'))}, sha


def contact(name, frames, ref=None, s=120):
    REVIEW.mkdir(parents=True, exist_ok=True)
    items = ([('SRC', ref)] if ref is not None else []) + [(str(i), f) for i, f in enumerate(frames)]
    cols = 12; rows = (len(items) + cols - 1) // cols
    o = Image.new('RGBA', (cols * s, rows * (s + 12)), (34, 34, 52, 255)); d = ImageDraw.Draw(o)
    for j, (lab, a) in enumerate(items):
        im = Image.fromarray(a); im.thumbnail((s - 4, s - 4), Image.NEAREST)
        x, y = (j % cols) * s, (j // cols) * (s + 12)
        o.alpha_composite(im, (x + 2, y + 2)); d.text((x + 2, y + s), lab, fill='white')
    o.save(REVIEW / f'{name}.png')


def main():
    review = '--review' in sys.argv
    P, M, REF = {}, {}, {}
    for job in JOB_SOURCE:
        P[job], M[job], REF[job] = place(job)
    art, report = {}, {'jobs': M}

    def emit(name, frames, meta, ref=None, **extra):
        a, sha = save_bank(name, frames, meta)
        a[name].update(extra); a[name + '_hit'].update(extra)
        art.update(a); report[name] = dict(count=len(frames), sha12=sha, **extra)
        if review: contact(name, frames, ref)

    # Ship -> chaingunner: forward from the ship, reversed fold from the real gun stance.
    # The ship job unfolds into a bigger robot than the real gun form, so its frames are eased (scale and
    # offset, 1 -> fitted) until its pod meets the reversed fold's pod at the splice.
    U_FWD, U_REV = 10, 16   # ship_unfold 0..9, then gun_fold 15..0 (ends on unfold_identity 14 exactly)
    unfold = fit_toward(P['ship_unfold'][:U_FWD], P['gun_fold'][U_REV - 1]) + P['gun_fold'][:U_REV][::-1]
    unfold = flash_cut(unfold, U_FWD)
    emit('sc_unfold', unfold, M['ship_unfold'], REF['ship_unfold'], splice=[U_FWD, U_REV])
    # Chromium armour: plates lock on from the assembly start, then the reversed strip of the real finished armour.
    A_FWD, A_REV = 15, 5    # cut inside the helmet flash (armor_fwd 14) onto the strip's still-raised fist
    armor = P['armor_fwd'][:A_FWD] + P['armor_strip'][:A_REV][::-1]
    armor = flash_cut(armor, A_FWD, .35)
    emit('sc_assembly', armor, M['armor_fwd'], REF['armor_fwd'], splice=[A_FWD, A_REV])
    # SSJR: graphite -> flames -> red, eased onto the real rage stance.
    rage0 = np.zeros_like(P['ssjr'][0]); rage0[PAD:PAD + 256, PAD:PAD + 256] = game_cell('rage_unarmed_actor', 0)
    emit('sc_ssjr', ease_to(P['ssjr'], rage0, 4), M['ssjr'], REF['ssjr'])
    # Side chaingun fire (yaw 4), and its whole-pose mirror for yaw 12 (rotary_actor 48 = mirror of 16, +1 px).
    side = P['pilot']
    mirror = [np.roll(a[:, ::-1], 1, axis=1) for a in side]
    emit('sc_side_fire', side, M['pilot'], REF['pilot'], yaw=4)
    emit('sc_side_fire_left', mirror, dict(M['pilot']), None, yaw=12)
    emit('sc_front_fire', P['front_fire'], M['front_fire'], REF['front_fire'])
    emit('sc_gun_fire', P['gun_fire'], M['gun_fire'], REF['gun_fire'])
    emit('sc_fly', P['fly'], M['fly'], REF['fly'], liftoff=4)
    emit('sc_rage_fly', P['rage_fly'], M['rage_fly'], REF['rage_fly'], liftoff=4)

    # Bank-dash strafe (Mike: strafing to the side and angling the chaingun). One loop per gun aim step,
    # 9 x 12 frames, cropped to a cell centred on the body pivot so the left bank is an exact mirror
    # (strike_hover left = right flipped about the pivot, +1 px).
    D, DM = [], {}
    for k in range(9):
        fr, DM[f'dash{k}'], _ = dash_bank(k); D += fr
    al = np.any(np.stack([a[..., 3] for a in D]) > 0, axis=0)
    ys, xs = np.nonzero(al)
    half = int(max(DASH_PIVOT[0] - xs.min(), xs.max() + 1 - DASH_PIVOT[0])) + 2
    y0, y1 = max(0, int(ys.min()) - 2), min(DASH_CANVAS[1], int(ys.max()) + 3)
    D = [np.ascontiguousarray(a[y0:y1, DASH_PIVOT[0] - half:DASH_PIVOT[0] + half]) for a in D]
    dmeta = dict(w=2 * half, h=y1 - y0, pivot=[half, DASH_PIVOT[1] - y0])
    flash = [flash_of(a) > 12 for a in D]
    report['jobs'].update(DM)
    emit('sc_dash', D, dmeta, None, loop=DASH_LOOP, aimSteps=9, holdPose=8, flash=flash)
    emit('sc_dash_left', [np.roll(a[:, ::-1], 1, axis=1) for a in D], dict(dmeta), None,
         loop=DASH_LOOP, aimSteps=9, holdPose=8, flash=flash)
    if review:
        contact('sc_dash_review', [D[k * DASH_LOOP + i] for k in (0, 4, 8) for i in range(DASH_LOOP)])

    js = "'use strict';\n/* Generated by _BUILD_SOURCE/build_chronos_spritecook_1209.py. Do not edit. */\nconst CS1209_ART=" + \
         json.dumps(art, separators=(',', ':')) + ";\n"
    (R / 'assets' / 'chronos_spritecook_art_1209.js').write_text(js, encoding='utf-8', newline='\n')
    (SRC / 'build_report.json').write_text(json.dumps(report, indent=1))
    for k, v in M.items(): print(k, v)
    print({k: (v['count'], v['sha12']) for k, v in report.items() if k != 'jobs'})


if __name__ == '__main__':
    main()
