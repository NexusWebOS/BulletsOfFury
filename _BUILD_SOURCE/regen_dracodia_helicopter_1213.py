"""Cut out and assemble the regenerated modular Dracodia Helicopter:
- Clean core fuselage (no rotor baked in, no static chin barrels)
- Fixed armored stub-wings (no static missiles, no static Gatling turret baked in — wings never twist!)
- Separate modular wing_turret.png (rotates +-45 deg at each wingtip!)
- Separate modular chin_cannon.png (heavy nose rifle barrels with independent kickback!)
- Separate modular rack_missile.png (3 per wing, visible launch + reload slide-out!)
- Separate 16-frame 16-bit pixel-shaded spinning rotor sheet (rotor_16bit.png, 4x4 x 256px) drawn ON TOP of everything!
"""
from pathlib import Path
from collections import deque
import math
import numpy as np
from PIL import Image, ImageOps

R = Path(__file__).resolve().parents[1]
OUT = R / "assets/game/levels/stage_08/boss/pixellab_1018"
MOD_OUT = R / "assets/game/levels/stage_08/boss/helicopter_1030"
MOD_OUT.mkdir(parents=True, exist_ok=True)

CORE_SRC = Path(r"C:\Users\Mdogg\.gemini\antigravity\brain\799cd0b2-36e7-4b43-8dc7-ca994308fd44\dracodia_heli_core_1797177520393.jpg")
POD_SRC  = Path(r"C:\Users\Mdogg\.gemini\antigravity\brain\799cd0b2-36e7-4b43-8dc7-ca994308fd44\dracodia_heli_pod_1797177520284.jpg")


def chroma_cutout(path: Path) -> Image.Image:
    im = Image.open(path).convert("RGBA")
    arr = np.array(im, dtype=np.int32)
    h, w, _ = arr.shape
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
    is_mag = (r > 135) & (b > 135) & (g < 120) & ((r + b - 2 * g) > 125)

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
    adj_bg = padded[:-2, 1:-1] | padded[2:, 1:-1] | padded[1:-1, :-2] | padded[1:-1, 2:]
    fringe = adj_bg & (~bg) & (r > 105) & (b > 105) & (g < 115) & ((r + b - 2 * g) > 75)
    bg |= fringe

    out = arr.copy()
    out[bg, 3] = 0

    padded2 = np.pad(bg, 1, constant_values=True)
    border = (padded2[:-2, 1:-1] | padded2[2:, 1:-1] | padded2[1:-1, :-2] | padded2[1:-1, 2:]) & (~bg)
    pink = border & (b > g + 22) & (r > g + 22)
    out[pink, 2] = np.minimum(out[pink, 2], out[pink, 1] + 10)
    out[pink, 0] = np.minimum(out[pink, 0], np.maximum(out[pink, 1] + 24, out[pink, 0] // 2))

    res = Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGBA")
    return res.crop(res.getbbox())


def draw_16bit_rotor_cell(angle_deg: float, size: int = 256) -> Image.Image:
    """True 16-bit pixel-art shaded 4-blade gunship rotor cell (256x256, centered at 128,128)."""
    arr = np.zeros((size, size, 4), dtype=np.uint8)
    cx = cy = size // 2
    ys, xs = np.mgrid[0:size, 0:size]
    dx = xs - cx
    dy = ys - cy
    dist_hub = np.hypot(dx, dy)

    blade_len = 122.0
    for k in range(4):
        a = math.radians(angle_deg + k * 90.0)
        ca, sa = math.cos(a), math.sin(a)
        u = dx * ca + dy * sa
        v = -dx * sa + dy * ca
        hw = 6.6 - 1.4 * np.clip((u - 12.0) / (blade_len - 12.0), 0.0, 1.0)
        in_out = (u >= 10.0) & (u <= blade_len + 1.5) & (np.abs(v) <= hw + 1.2)
        in_body = (u >= 11.5) & (u <= blade_len) & (np.abs(v) <= hw)

        arr[in_out] = [14, 16, 22, 248]

        lead_hi = in_body & (v <= -hw * 0.42)
        mid_hi  = in_body & (v > -hw * 0.42) & (v <= 0.4)
        mid_lo  = in_body & (v > 0.4) & (v <= hw * 0.55)
        trail   = in_body & (v > hw * 0.55)

        arr[lead_hi] = [168, 178, 196, 245]
        arr[mid_hi]  = [90, 98, 114, 242]
        arr[mid_lo]  = [50, 56, 68, 240]
        arr[trail]   = [28, 32, 40, 242]

        groove = in_body & (u > 20.0) & (u < blade_len - 20.0) & (np.abs((u % 18.0) - 9.0) < 0.85) & (np.abs(v) < hw * 0.72)
        arr[groove] = [22, 24, 32, 245]

        rib = in_body & (u > 16.0) & (u < blade_len - 18.0) & (np.abs(v + 0.6) < 0.75) & (((xs + ys) % 2) == 0)
        arr[rib] = [128, 138, 154, 245]

        tip = in_body & (u >= blade_len - 19.0)
        arr[tip & (v <= -0.5)] = [245, 76, 58, 250]
        arr[tip & (v > -0.5)]  = [168, 22, 34, 250]
        stripe = in_body & (u >= blade_len - 21.5) & (u < blade_len - 19.0)
        arr[stripe] = [220, 226, 238, 250]

    hub_out  = dist_hub <= 15.0
    hub_rim  = (dist_hub > 11.0) & (dist_hub <= 13.8)
    hub_mid  = (dist_hub > 6.8) & (dist_hub <= 11.0)
    hub_core = dist_hub <= 6.8
    hub_spec = (dx <= -1) & (dy <= -1) & (dist_hub <= 4.5) & (dist_hub >= 1.2)

    arr[hub_out] = [16, 18, 24, 255]
    arr[hub_rim & (dy < 0)]  = [156, 166, 184, 255]
    arr[hub_rim & (dy >= 0)] = [66, 72, 86, 255]
    arr[hub_mid]  = [34, 38, 48, 255]
    arr[hub_core] = [228, 48, 38, 255]
    arr[hub_spec] = [255, 206, 128, 255]

    return Image.fromarray(arr, "RGBA")


def main():
    core_raw = chroma_cutout(CORE_SRC)
    pod_raw = chroma_cutout(POD_SRC)

    # --- 1. Core fuselage (320x320, NO rotor, NO static chin barrels) ---
    cw, ch = core_raw.size
    target_h = 244
    target_w = round(cw * target_h / ch)
    core_fit = core_raw.resize((target_w, target_h), Image.Resampling.LANCZOS)
    core_base = Image.new("RGBA", (320, 320), (0, 0, 0, 0))
    core_base.paste(core_fit, ((320 - target_w) // 2, (320 - target_h) // 2))

    # Extract modular heavy chin cannon barrel (16x40)
    chin_mod = core_base.crop((128, 244, 146, 282)).resize((16, 40), Image.Resampling.NEAREST)
    chin_mod.save(MOD_OUT / "chin_cannon.png")

    ca = np.array(core_base)
    ca[250:286, 126:146, 3] = 0
    ca[250:286, 174:194, 3] = 0
    core_base = Image.fromarray(ca, "RGBA")

    # --- 2. Fixed stub-wing ONLY + separate modular wing_turret.png + rack_missile.png ---
    pw, ph = pod_raw.size
    pod_w = 72
    pod_h = round(ph * pod_w / pw)
    pod_fit = pod_raw.resize((pod_w, pod_h), Image.Resampling.LANCZOS)
    left_frame = Image.new("RGBA", (320, 320), (0, 0, 0, 0))
    left_frame.paste(pod_fit, (46, 134))

    # Extract single crisp modular rack_missile.png (11x34)
    pa_hi = np.array(pod_raw)
    wh_hi = (pa_hi[..., 3] > 120) & (pa_hi[..., 0] > 175) & (pa_hi[..., 1] > 175) & (pa_hi[..., 2] > 175)
    mid_band = wh_hi[int(ph * 0.55):int(ph * 0.78), int(pw * 0.44):int(pw * 0.58)]
    my, mx = np.where(mid_band)
    if len(mx):
        mcx = int(pw * 0.44) + int(mx.mean())
        m_crop = pod_raw.crop((max(0, mcx - int(pw * 0.065)), int(ph * 0.45), min(pw, mcx + int(pw * 0.065)), int(ph * 0.87)))
        mb = m_crop.getbbox()
        if mb: m_crop = m_crop.crop(mb)
        rack_missile = m_crop.resize((11, 34), Image.Resampling.LANCZOS)
    else:
        rack_missile = left_frame.crop((75, 174, 86, 208))
    rack_missile.save(MOD_OUT / "rack_missile.png")

    # Extract crisp modular outer Gatling wingtip turret (from left side of pod_raw: x=0..25%)
    tur_crop = pod_raw.crop((0, int(ph * 0.14), int(pw * 0.255), ph))
    tb = tur_crop.getbbox()
    if tb: tur_crop = tur_crop.crop(tb)
    wing_turret = tur_crop.resize((20, 74), Image.Resampling.LANCZOS)
    wing_turret.save(MOD_OUT / "wing_turret.png")

    # Cleanly remove BOTH the 3 static missiles (x=66..97, y>=175) AND the outer Gatling turret (x<64)
    # from the fixed stub-wing sprite so ONLY the armored stub-wing stays fixed to the hull!
    la = np.array(left_frame)
    la[175:225, 64:97, 3] = 0
    la[:, :64, 3] = 0
    left_frame = Image.fromarray(la, "RGBA")
    right_frame = ImageOps.mirror(left_frame)

    # --- 3. Write 16-frame 16-bit spinning rotor sheet (1024x1024 = 4x4 x 256px) ---
    rotor_sheet = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    for i in range(16):
        ang = 45.0 + i * (90.0 / 16.0)
        cell = draw_16bit_rotor_cell(ang, 256)
        rotor_sheet.paste(cell, ((i % 4) * 256, (i // 4) * 256))
    rotor_sheet.save(MOD_OUT / "rotor_16bit.png", optimize=True)

    # --- 4. Write clean core (no rotor!) and fixed stub-wing frames ---
    for i in range(16):
        core_base.save(OUT / f"v18_helicopter_core_{i:02d}.png")
        left_frame.save(OUT / f"v18_helicopter_left_{i:02d}.png")
        right_frame.save(OUT / f"v18_helicopter_right_{i:02d}.png")

    print(f"Built clean fixed wings + wing_turret.png ({wing_turret.size}) + rotor_16bit.png (1024x1024)")


if __name__ == "__main__":
    main()
