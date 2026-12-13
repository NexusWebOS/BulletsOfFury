"""Build/upgrade the Archon eight-view turntable to 16 directional frames (8 purple + 8 fiery orange glow) + 8 hit masks."""
from pathlib import Path
from PIL import Image
import numpy as np
import sys


def smoothstep(edge0, edge1, x):
    t = np.clip((x - edge0) / max(edge1 - edge0, 1e-6), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def make_orange_glow(rgba_img: Image.Image) -> Image.Image:
    """Transform the purple brain cortex into the fiery orange-gold laser-charge glow
    matching NB23_ART charge frame 6, while keeping the dark metallic crown, ribs, and tendrils intact."""
    arr = np.array(rgba_img.convert("RGBA"), dtype=np.float32)
    r, g, b, a = arr[..., 0], arr[..., 1], arr[..., 2], arr[..., 3]

    mx = np.maximum(np.maximum(r, g), b)
    mn = np.minimum(np.minimum(r, g), b)
    delta = mx - mn
    sat = delta / np.maximum(mx, 1.0)

    # Compute hue in degrees [0, 360)
    hue = np.zeros_like(mx)
    nz = delta > 1e-3
    mr = nz & (mx == r)
    mg = nz & (mx == g)
    mb = nz & (mx == b)
    hue[mr] = (60.0 * ((g[mr] - b[mr]) / delta[mr])) % 360.0
    hue[mg] = (60.0 * ((b[mg] - r[mg]) / delta[mg]) + 120.0) % 360.0
    hue[mb] = (60.0 * ((r[mb] - g[mb]) / delta[mb]) + 240.0) % 360.0

    # Purple brain cortex mask: hue ~242..328 deg, sufficient saturation & brightness.
    # Avoids neutral dark iron/silver crown, ribs, and shadows.
    in_purple = smoothstep(236.0, 254.0, hue) * (1.0 - smoothstep(322.0, 340.0, hue))
    sat_mask = smoothstep(0.17, 0.32, sat)
    val_mask = smoothstep(26.0, 58.0, mx)
    alpha_mask = smoothstep(10.0, 40.0, a)
    cortex = in_purple * sat_mask * val_mask * alpha_mask

    # Normalized cortical brightness (matches sulci -> mid folds -> bright ridges)
    lum = (0.38 * r + 0.22 * g + 0.40 * b) / 255.0
    t = np.clip((lum - 0.13) / 0.62, 0.0, 1.0)
    # Slight gamma lift so the brain radiates inner heat like charge.webp frame 6
    t_glow = np.power(t, 0.82)

    # Fiery orange-gold gradient stops sampled from NB23 charge.webp frame 6
    stops = np.array([0.00, 0.22, 0.46, 0.70, 0.88, 1.00], dtype=np.float32)
    cr = np.array([92, 186, 245, 255, 255, 255], dtype=np.float32)
    cg = np.array([12, 30, 78, 152, 214, 246], dtype=np.float32)
    cb = np.array([22, 16, 18, 42, 118, 206], dtype=np.float32)

    or_ = np.interp(t_glow, stops, cr)
    og_ = np.interp(t_glow, stops, cg)
    ob_ = np.interp(t_glow, stops, cb)

    # Also ignite the red/orange eyes into blazing yellow-white cores
    in_eye = ((hue < 42.0) | (hue > 342.0)) & (sat > 0.35) & (r > 110.0) & (a > 40.0)
    eye_m = in_eye.astype(np.float32) * smoothstep(100.0, 190.0, r)

    out_r = r * (1.0 - cortex) + or_ * cortex
    out_g = g * (1.0 - cortex) + og_ * cortex
    out_b = b * (1.0 - cortex) + ob_ * cortex

    # Boost eyes toward fiery yellow-white
    eye_t = np.clip((r - 110.0) / 145.0, 0.0, 1.0)
    er = np.clip(255.0, 0, 255)
    eg = 155.0 + 98.0 * eye_t
    eb = 45.0 + 185.0 * (eye_t * eye_t)
    out_r = out_r * (1.0 - eye_m) + er * eye_m
    out_g = out_g * (1.0 - eye_m) + eg * eye_m
    out_b = out_b * (1.0 - eye_m) + eb * eye_m

    out = np.stack([np.clip(out_r, 0, 255), np.clip(out_g, 0, 255), np.clip(out_b, 0, 255), a], axis=-1).astype(np.uint8)
    return Image.fromarray(out, "RGBA")


def main():
    root = Path(__file__).resolve().parents[1]
    dest = root / "assets/game/levels/stage_08/boss/archon_1212/rotation.png"
    out = Image.new("RGBA", (1536, 2304))

    if len(sys.argv) > 1:
        source = Image.open(sys.argv[1]).convert("RGBA")
        cells = []
        for i in range(8):
            col, row = i % 4, i // 4
            cx = (222, 665, 1108, 1553)[col]
            top = (0, 440)[row]
            cell = source.crop((cx - 202, top, cx + 202, top + 416))
            cell = cell.resize((298, 308), Image.Resampling.NEAREST)
            frame = Image.new("RGBA", (384, 384))
            frame.paste(cell, (43, 43))
            cells.append(frame)
    else:
        existing = Image.open(dest).convert("RGBA")
        cells = []
        for i in range(8):
            col, row = i % 4, i // 4
            cells.append(existing.crop((col * 384, row * 384, (col + 1) * 384, (row + 1) * 384)))

    for i, frame in enumerate(cells):
        col, row = i % 4, i // 4
        x, y = col * 384, row * 384
        # Rows 0-1: 8 base purple directional frames
        out.paste(frame, (x, y))
        # Rows 2-3: 8 fiery orange-glowing directional frames
        orange = make_orange_glow(frame)
        out.paste(orange, (x, y + 768))
        # Rows 4-5: 8 white hit-flash silhouettes
        white = Image.new("RGBA", frame.size, "white")
        white.putalpha(frame.getchannel("A"))
        out.paste(white, (x, y + 1536))

    out.save(dest, optimize=True)
    print(f"Saved {dest} ({out.size[0]}x{out.size[1]})")


if __name__ == "__main__":
    main()
