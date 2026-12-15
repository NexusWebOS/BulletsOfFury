"""Build 5-angle banked spritesheets + white hit-flash masks for Stage 5's
approved alien fighters (Rift-Lancer & Nebula-Dart) from the Stage 5 concept sheet.

Rules enforced (docs/FRAME_RESOLUTION_RULES.md):
- Even integer cell dimensions: 96 x 104 px per cell
- 4 animation frames (thruster/plasma pulse) x 5 banking angles (384 x 520 px)
- Matching 1 x 5 pure-white hit-flash silhouette sheets (96 x 520 px)
"""
from collections import deque
from pathlib import Path
import json
import hashlib
import numpy as np
from PIL import Image, ImageEnhance

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "_shots/s5_concepts/s5_alien_fighters_concept.jpg"
OUT = ROOT / "assets/game/levels/stage_05/enemies/roster_1214"
OUT.mkdir(parents=True, exist_ok=True)

CELL_W, CELL_H = 96, 104  # Even integers, uniform across all frames & rows


def cutout_dark_space(crop: Image.Image) -> Image.Image:
    """Flood-fill remove the solid deep-space navy-black background (#060913)
    while preserving dark interior pixel outlines and glowing plasma flames."""
    rgba = crop.convert("RGBA")
    arr = np.array(rgba, dtype=np.int32)
    h, w, _ = arr.shape
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]

    # Sample corner background color
    corners = np.array([arr[2, 2, :3], arr[2, w - 3, :3], arr[h - 3, 2, :3], arr[h - 3, w - 3, :3]])
    bg_rgb = np.median(corners, axis=0)

    dist = np.sqrt((r - bg_rgb[0]) ** 2 + (g - bg_rgb[1]) ** 2 + (b - bg_rgb[2]) ** 2)
    is_bg_cand = dist < 24

    bg = np.zeros((h, w), dtype=bool)
    q = deque()
    for x in range(w):
        if is_bg_cand[0, x]:
            bg[0, x] = True
            q.append((0, x))
        if is_bg_cand[h - 1, x]:
            bg[h - 1, x] = True
            q.append((h - 1, x))
    for y in range(h):
        if is_bg_cand[y, 0]:
            bg[y, 0] = True
            q.append((y, 0))
        if is_bg_cand[y, w - 1]:
            bg[y, w - 1] = True
            q.append((y, w - 1))

    while q:
        cy, cx = q.popleft()
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < h and 0 <= nx < w and not bg[ny, nx] and is_bg_cand[ny, nx]:
                bg[ny, nx] = True
                q.append((ny, nx))

    # Remove 1px soft halo fringe right next to background if very dark and low-chroma
    padded = np.pad(bg, 1, constant_values=True)
    adj = padded[:-2, 1:-1] | padded[2:, 1:-1] | padded[1:-1, :-2] | padded[1:-1, 2:]
    chroma = np.maximum(np.maximum(r, g), b) - np.minimum(np.minimum(r, g), b)
    fringe = adj & (~bg) & (dist < 36) & (chroma < 26)
    bg |= fringe

    out = arr.copy()
    out[bg, 3] = 0

    # Softly fade outer-edge dark-navy glow pixels so thruster plasma blends cleanly
    padded2 = np.pad(bg, 1, constant_values=True)
    edge = (padded2[:-2, 1:-1] | padded2[2:, 1:-1] | padded2[1:-1, :-2] | padded2[1:-1, 2:]) & (~bg)
    dark_edge = edge & (dist < 42) & (chroma < 32)
    out[dark_edge, 3] = np.clip((dist[dark_edge] - 18) * 9, 0, 220).astype(np.int32)

    im = Image.fromarray(out.astype(np.uint8), "RGBA")
    bbox = im.getchannel("A").point(lambda a: 255 if a >= 24 else 0).getbbox()
    return im.crop(bbox) if bbox else im


def fit_to_cell(sprite: Image.Image, target_w: int, target_h: int) -> Image.Image:
    """Scale proportionally to fit inside (target_w, target_h) with transparent margin."""
    sw, sh = sprite.size
    scale = min((target_w - 6) / sw, (target_h - 6) / sh)
    nw = max(2, int(round(sw * scale)))
    nh = max(2, int(round(sh * scale)))
    resized = sprite.resize((nw, nh), Image.Resampling.LANCZOS)
    # Sharpen alpha slightly to keep crisp pixel-art edges
    arr = np.array(resized, dtype=np.uint8)
    a = arr[..., 3]
    arr[..., 3] = np.where(a < 28, 0, np.where(a > 210, 255, a))
    resized = Image.fromarray(arr, "RGBA")

    canvas = Image.new("RGBA", (CELL_W, CELL_H), (0, 0, 0, 0))
    ox = (CELL_W - nw) // 2
    oy = (CELL_H - nh) // 2
    canvas.alpha_composite(resized, (ox, oy))
    return canvas


def make_bank_pose(base: Image.Image, bank_idx: int) -> Image.Image:
    """Create 5-angle banked pose (0=hard left, 1=soft left, 2=level, 3=soft right, 4=hard right)
    using horizontal foreshortening + subtle directional lighting shift on the raised wing."""
    delta = bank_idx - 2  # -2, -1, 0, +1, +2
    if delta == 0:
        return base.copy()

    # Foreshorten width for authentic top-down arcade roll banking
    squeeze = {1: 0.90, 2: 0.78}[abs(delta)]
    nw = max(2, int(round(CELL_W * squeeze)))
    # Ensure even width for clean centering
    if nw % 2 != 0:
        nw += 1
    squished = base.resize((nw, CELL_H), Image.Resampling.LANCZOS)

    # Slight vertical shear on the outer edges for 3D wing roll feel
    arr = np.array(squished, dtype=np.float32)
    h, w, _ = arr.shape
    cx = w / 2.0
    xs = (np.arange(w) - cx) / max(1.0, cx)  # -1..1
    # Raised wing gets subtle specular lift, dipped wing gets subtle shadow
    sign = 1.0 if delta > 0 else -1.0
    shade = 1.0 + (xs * sign) * (0.10 if abs(delta) == 1 else 0.17)
    arr[..., :3] = np.clip(arr[..., :3] * shade[None, :, None], 0, 255)
    # Keep alpha crisp
    a = arr[..., 3]
    arr[..., 3] = np.where(a < 28, 0, np.where(a > 210, 255, a))
    banked = Image.fromarray(arr.astype(np.uint8), "RGBA")

    canvas = Image.new("RGBA", (CELL_W, CELL_H), (0, 0, 0, 0))
    ox = (CELL_W - nw) // 2
    canvas.alpha_composite(banked, (ox, 0))
    return canvas


def pulse_thruster_frame(pose: Image.Image, frame_idx: int) -> Image.Image:
    """Animate the glowing magenta/violet thrusters & energy vents across 4 frames."""
    arr = np.array(pose, dtype=np.float32)
    r, g, b, a = arr[..., 0], arr[..., 1], arr[..., 2], arr[..., 3]
    # Identify glowing violet/magenta/pink plasma pixels (high R & B relative to G)
    is_plasma = (a > 40) & (b > g + 28) & (r > g + 16) & ((r + b) > 220)
    # Identify top thruster zone (top 28% of cell) for flame length flicker
    yy = np.arange(CELL_H)[:, None]
    in_flame = is_plasma & (yy < int(CELL_H * 0.28))

    factors = [1.00, 1.14, 0.90, 1.08]
    f = factors[frame_idx % 4]
    out = arr.copy()
    out[is_plasma, 0] = np.clip(out[is_plasma, 0] * f, 0, 255)
    out[is_plasma, 1] = np.clip(out[is_plasma, 1] * (0.95 + (f - 1.0) * 1.4), 0, 255)
    out[is_plasma, 2] = np.clip(out[is_plasma, 2] * f, 0, 255)

    # Shift flame tip 1px up/down on alternate frames for lively exhaust flicker
    if frame_idx in (1, 3):
        shift = -1 if frame_idx == 1 else 1
        rolled = np.roll(out, shift, axis=0)
        mask = in_flame | np.roll(in_flame, shift, axis=0)
        # Only apply inside top 25% so hull never shifts
        mask &= (yy < int(CELL_H * 0.24))
        out[mask] = np.maximum(out[mask], rolled[mask]) if frame_idx == 1 else (out[mask] * 0.35 + rolled[mask] * 0.65)

    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGBA")


def make_hit_mask(pose: Image.Image) -> Image.Image:
    """Pure white silhouette matching pose alpha for native white hit-flash."""
    arr = np.array(pose, dtype=np.uint8)
    hit = np.zeros_like(arr)
    hit[..., :3] = 255
    hit[..., 3] = np.where(arr[..., 3] >= 32, 255, 0)
    return Image.fromarray(hit, "RGBA")


def build_unit(name: str, crop: Image.Image) -> dict:
    clean = cutout_dark_space(crop)
    base = fit_to_cell(clean, CELL_W, CELL_H)

    sheet = Image.new("RGBA", (CELL_W * 4, CELL_H * 5), (0, 0, 0, 0))
    hit_sheet = Image.new("RGBA", (CELL_W, CELL_H * 5), (0, 0, 0, 0))

    for bank_idx in range(5):
        pose = make_bank_pose(base, bank_idx)
        for frame_idx in range(4):
            fr = pulse_thruster_frame(pose, frame_idx)
            sheet.alpha_composite(fr, (frame_idx * CELL_W, bank_idx * CELL_H))
        hit_sheet.alpha_composite(make_hit_mask(pose), (0, bank_idx * CELL_H))

    sheet_path = OUT / f"{name}.png"
    hit_path = OUT / f"{name}_hit.png"
    sheet.save(sheet_path)
    hit_sheet.save(hit_path)

    return {
        "name": name,
        "cell": [CELL_W, CELL_H],
        "cols": 4,
        "rows": 5,
        "sheet": str(sheet_path.relative_to(ROOT)).replace("\\", "/"),
        "sheet_size": list(sheet.size),
        "sheet_sha256": hashlib.sha256(sheet_path.read_bytes()).hexdigest(),
        "hit": str(hit_path.relative_to(ROOT)).replace("\\", "/"),
        "hit_size": list(hit_sheet.size),
        "hit_sha256": hashlib.sha256(hit_path.read_bytes()).hexdigest(),
    }


def main():
    src_im = Image.open(SRC).convert("RGBA")
    w, h = src_im.size
    hw, hh = w // 2, h // 2

    # Approved keepers from Mike's selection:
    # Top-Right = Rift-Lancer Twin-Boom Alien Jet (s5skimmer / s5interceptor)
    # Bottom-Right = Nebula-Dart Bio-Rammer (s5rammer)
    crops = {
        "rift_lancer": src_im.crop((hw, 0, w, hh)),
        "nebula_dart": src_im.crop((hw, hh, w, h)),
    }

    manifest = {
        "owner": "_BUILD_SOURCE/build_stage5_roster_1214.py",
        "source": str(SRC.relative_to(ROOT)).replace("\\", "/"),
        "source_sha256": hashlib.sha256(SRC.read_bytes()).hexdigest(),
        "units": {},
    }
    for name, crop in crops.items():
        manifest["units"][name] = build_unit(name, crop)

    (OUT / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(manifest, indent=2))


if __name__ == "__main__":
    main()
