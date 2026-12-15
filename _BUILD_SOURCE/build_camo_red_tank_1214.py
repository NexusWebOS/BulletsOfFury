"""Cut, chroma-clean, and pack all three GPT 16-bit arcade assets:
1. Red/Camo Double-Barrel MG Tank -> assets/game/shared/combat/camo_red_tank_1214/
2. Gray/Camo Panzer (Long Cannon + Dual MGs) -> assets/game/shared/combat/panzer_tank_1214/
3. Square-Facing Nuclear Missile Silo Pad -> assets/game/levels/stage_04/enemies/highway_missiles_1017/

All dimensions are even integers per docs/FRAME_RESOLUTION_RULES.md.
"""
from collections import deque
from pathlib import Path
import json
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
DL = Path(r"C:\Users\Mike\.gemini\antigravity\brain\981e2c41-c486-4317-954f-a276e270a360\browser_sandbox\downloads")

CAMO_SRC   = DL / "16-Bit_Tank_Sprite_Sheet.png"
PANZER_SRC = DL / "Pixel_Art_Armored_Tank_Sprite_Sheet.png"
SILO_SRC   = DL / "Pixel-Art_Missile_Silo_Pad.png"

CAMO_OUT   = ROOT / "assets/game/shared/combat/camo_red_tank_1214"
PANZER_OUT = ROOT / "assets/game/shared/combat/panzer_tank_1214"
SILO_OUT   = ROOT / "assets/game/levels/stage_04/enemies/highway_missiles_1017"
for d in (CAMO_OUT, PANZER_OUT, SILO_OUT):
    d.mkdir(parents=True, exist_ok=True)

HULL_W, HULL_H = 76, 88


def chroma_cutout(im: Image.Image) -> Image.Image:
    rgba = im.convert("RGBA")
    arr = np.array(rgba, dtype=np.int32)
    h, w, _ = arr.shape
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
    is_mag = (r > 135) & (b > 135) & (g < 120) & ((r + b - 2 * g) > 120)

    bg = np.zeros((h, w), dtype=bool)
    q = deque()
    for x in range(w):
        if is_mag[0, x]: bg[0, x] = True; q.append((0, x))
        if is_mag[h - 1, x]: bg[h - 1, x] = True; q.append((h - 1, x))
    for y in range(h):
        if is_mag[y, 0]: bg[y, 0] = True; q.append((y, 0))
        if is_mag[y, w - 1]: bg[y, w - 1] = True; q.append((y, w - 1))

    while q:
        cy, cx = q.popleft()
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < h and 0 <= nx < w and not bg[ny, nx] and is_mag[ny, nx]:
                bg[ny, nx] = True
                q.append((ny, nx))

    pure_mag = (r > 180) & (b > 180) & (g < 85) & (np.abs(r - b) < 55)
    bg |= pure_mag

    padded = np.pad(bg, 1, constant_values=True)
    adj = padded[:-2, 1:-1] | padded[2:, 1:-1] | padded[1:-1, :-2] | padded[1:-1, 2:]
    fringe = adj & (~bg) & (r > 105) & (b > 105) & (g < 115) & ((r + b - 2 * g) > 70)
    bg |= fringe

    out = arr.copy()
    out[bg, 3] = 0

    # Despill any residual pink fringe
    padded2 = np.pad(bg, 1, constant_values=True)
    border = (padded2[:-2, 1:-1] | padded2[2:, 1:-1] | padded2[1:-1, :-2] | padded2[1:-1, 2:]) & (~bg)
    pink = border & (b > g + 18) & (r > g + 18)
    out[pink, 2] = np.minimum(out[pink, 2], out[pink, 1] + 8)
    out[pink, 0] = np.minimum(out[pink, 0], out[pink, 1] + 20)

    res = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGBA")
    bb = res.getchannel("A").point(lambda a: 255 if a >= 32 else 0).getbbox()
    return res.crop(bb) if bb else res


def crisp_resize(im: Image.Image, nw: int, nh: int) -> Image.Image:
    rs = im.resize((nw, nh), Image.Resampling.LANCZOS)
    arr = np.array(rs, dtype=np.uint8)
    arr[..., 3] = np.where(arr[..., 3] < 64, 0, 255)
    return Image.fromarray(arr, "RGBA")


def fit_centered(im: Image.Image, cw: int, ch: int, pad: int = 2) -> Image.Image:
    sw, sh = im.size
    sc = min((cw - pad * 2) / sw, (ch - pad * 2) / sh)
    nw, nh = max(2, int(round(sw * sc))), max(2, int(round(sh * sc)))
    rs = crisp_resize(im, nw, nh)
    canvas = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    canvas.alpha_composite(rs, ((cw - nw) // 2, (ch - nh) // 2))
    return canvas


def make_hit(im: Image.Image) -> Image.Image:
    arr = np.array(im, dtype=np.uint8)
    hit = np.zeros_like(arr)
    hit[..., :3] = 255
    hit[..., 3] = np.where(arr[..., 3] >= 32, 255, 0)
    return Image.fromarray(hit, "RGBA")


def make_barrel_recoil(turret: Image.Image, x0: int, x1: int, y0: int, kick_px: int = 4) -> Image.Image:
    arr = np.array(turret, dtype=np.uint8)
    out = arr.copy()
    h, w, _ = arr.shape
    region = arr[y0:h, x0:x1].copy()
    out[y0:h, x0:x1] = 0
    for dy in range(h - y0):
        ny = y0 - kick_px + dy
        if 0 <= ny < h:
            row_r = region[dy]
            if ny >= y0:
                out[ny, x0:x1] = row_r
            else:
                m = out[ny, x0:x1, 3] < 128
                out[ny, x0:x1][m] = row_r[m]
    return Image.fromarray(out, "RGBA")


def pack_tank_1x3(src_path: Path, out_dir: Path, tur_w: int, tur_h: int, tur_target_w: int, is_panzer: bool):
    sheet = Image.open(src_path)
    tw3 = sheet.width // 3
    hull_intact = fit_centered(chroma_cutout(sheet.crop((0, 0, tw3, sheet.height))), HULL_W, HULL_H, pad=2)
    hull_crater = fit_centered(chroma_cutout(sheet.crop((tw3, 0, tw3 * 2, sheet.height))), HULL_W, HULL_H, pad=2)
    hull_hit = make_hit(hull_intact)

    tur_cut = chroma_cutout(sheet.crop((tw3 * 2, 0, sheet.width, sheet.height)))
    sw, sh = tur_cut.size
    sc = tur_target_w / sw
    nw, nh = int(round(sw * sc)), int(round(sh * sc))
    if nh > tur_h - 8:
        sc = (tur_h - 8) / sh
        nw, nh = int(round(sw * sc)), int(round(sh * sc))
    tur_rs = crisp_resize(tur_cut, nw, nh)

    turret = Image.new("RGBA", (tur_w, tur_h), (0, 0, 0, 0))
    tx = (tur_w - nw) // 2
    ty = 8
    turret.alpha_composite(tur_rs, (tx, ty))
    tur_hit = make_hit(turret)

    piv_x, piv_y = tur_w // 2, 32
    ta = np.array(turret)[..., 3]

    if not is_panzer:
        # Twin parallel MG barrels
        recoil_l = make_barrel_recoil(turret, 10, piv_x, 52, 4)
        recoil_r = make_barrel_recoil(turret, piv_x, tur_w - 10, 52, 4)
        ly, lx = np.where(ta[54:, :piv_x] > 40)
        ry, rx = np.where(ta[54:, piv_x:] > 40)
        gun_l = [int(np.median(lx[ly >= ly.max() - 2])) - piv_x, int(ly.max() + 54) - piv_y]
        gun_r = [int(np.median(rx[ry >= ry.max() - 2])) + piv_x - piv_x, int(ry.max() + 54) - piv_y]
        recoil_l.save(out_dir / "turret_recoil_l.png")
        recoil_r.save(out_dir / "turret_recoil_r.png")
        guns = {"left": gun_l, "right": gun_r}
    else:
        # Panzer: long central main cannon + dual coaxial MGs on left & right!
        recoil_l = make_barrel_recoil(turret, 10, piv_x - 6, 52, 3)
        recoil_r = make_barrel_recoil(turret, piv_x + 6, tur_w - 10, 52, 3)
        recoil_c = make_barrel_recoil(turret, piv_x - 7, piv_x + 7, 52, 5)
        ly, lx = np.where(ta[54:, 10:piv_x - 6] > 40)
        ry, rx = np.where(ta[54:, piv_x + 6:tur_w - 10] > 40)
        cy, cx = np.where(ta[54:, piv_x - 7:piv_x + 7] > 40)
        gun_l = [int(np.median(lx[ly >= ly.max() - 2])) + 10 - piv_x, int(ly.max() + 54) - piv_y]
        gun_r = [int(np.median(rx[ry >= ry.max() - 2])) + (piv_x + 6) - piv_x, int(ry.max() + 54) - piv_y]
        gun_c = [int(np.median(cx[cy >= cy.max() - 2])) + (piv_x - 7) - piv_x, int(cy.max() + 54) - piv_y]
        recoil_l.save(out_dir / "turret_recoil_l.png")
        recoil_r.save(out_dir / "turret_recoil_r.png")
        recoil_c.save(out_dir / "turret_recoil_c.png")
        guns = {"left": gun_l, "right": gun_r, "center": gun_c}

    hull_intact.save(out_dir / "hull.png")
    hull_crater.save(out_dir / "hull_crater.png")
    hull_hit.save(out_dir / "hull_hit.png")
    turret.save(out_dir / "turret.png")
    tur_hit.save(out_dir / "turret_hit.png")

    manifest = {
        "owner": "_BUILD_SOURCE/build_camo_red_tank_1214.py",
        "source": src_path.name,
        "hull_size": [HULL_W, HULL_H],
        "hull_ring_pivot": [38, 42],
        "turret_size": [tur_w, tur_h],
        "turret_pivot": [piv_x, piv_y],
        "guns": guns,
    }
    (out_dir / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    return manifest


def pack_square_silo():
    silo_cut = chroma_cutout(Image.open(SILO_SRC))
    silo = fit_centered(silo_cut, 96, 96, pad=2)
    silo.save(SILO_OUT / "silo_square_1214.png")

    # Extract glowing red/amber corner lamps into a separate additive overlay
    arr = np.array(silo, dtype=np.uint8)
    r, g, b, a = arr[..., 0].astype(int), arr[..., 1].astype(int), arr[..., 2].astype(int), arr[..., 3]
    is_lamp = (a > 128) & (r > 185) & (r > b + 90)
    lamps = np.zeros_like(arr)
    lamps[is_lamp] = arr[is_lamp]
    Image.fromarray(lamps, "RGBA").save(SILO_OUT / "silo_square_lamps_1214.png")
    return {"silo": "silo_square_1214.png", "size": [96, 96]}


def main():
    m_camo = pack_tank_1x3(CAMO_SRC, CAMO_OUT, 76, 96, 54, is_panzer=False)
    m_panzer = pack_tank_1x3(PANZER_SRC, PANZER_OUT, 76, 104, 58, is_panzer=True)
    m_silo = pack_square_silo()
    print(json.dumps({"camo_red": m_camo, "panzer": m_panzer, "silo": m_silo}, indent=2))


if __name__ == "__main__":
    main()
