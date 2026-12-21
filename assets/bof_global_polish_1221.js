'use strict';
/* ============================================================================
   BULLETS OF FURY — WHOLE-GAME VISUAL & SHIELD POLISH PASS (1221)
   1. Anti-Blinding Translucent Hit-Flash Guard across ALL 9 Stages:
      Caps opaque pure-white (0.75-1.0) hit-flash cutouts in xartTint() to a
      crisp translucent arcade flash (0.38 white, 0.52 fire/elemental) so NO
      enemy or boss EVER turns into a solid white silhouette blob when hit!
   2. Unified 4-Frame 16-Bit Crackling Biome Bubble Shields across Stages 2, 6,
      7, 8 & 9 (Stage 5 retains its bespoke cosmic shield renderer):
      - Biome-tinted 4-frame crackling lightning bubble ring (pre-baked once per
        biome/frame into cached offscreen canvases for 60 FPS zero-GC speed)
      - Translucent Fresnel spherical dome interior (unit stays crystal-clear)
      - Electric impact ripple on shield hit + 6-way fractal shatter on break
      - Sleek micro shield-charge bar tucked cleanly above active bubbles
   Kill switch: window.BOF_GP1221_OFF = 1
   ============================================================================ */
(function () {
  if (typeof window === 'undefined' || window.__BOF_GLOBAL_POLISH_1221) return;

  const SHIELD_KEYS = [
    's5hq_cosmic_shield_0',
    's5hq_cosmic_shield_1',
    's5hq_cosmic_shield_2',
    's5hq_cosmic_shield_3',
  ];
  if (typeof XART !== 'undefined' && XART._src) {
    for (let i = 0; i < SHIELD_KEYS.length; i++) {
      if (!XART._src[SHIELD_KEYS[i]]) {
        XART._src[SHIELD_KEYS[i]] = 'assets/game/levels/stage_05/hq_overhaul/cosmic_shield_' + i + '.png';
      }
    }
  }

  const GP = {
    clock: 0,
    tintedShields: Object.create(null),
    stat: {
      softenedFlashes: 0,
      biomeShieldDraws: 0,
    },
    base: {
      xartTint: typeof xartTint === 'function' ? xartTint : null,
      shieldLayer: typeof drawEnemyShieldLayer === 'function' ? drawEnemyShieldLayer : null,
      shieldBack: typeof drawEnemyShieldBack === 'function' ? drawEnemyShieldBack : null,
      shieldFront: typeof drawEnemyShieldFront === 'function' ? drawEnemyShieldFront : null,
      updatePlay: typeof updatePlay === 'function' ? updatePlay : null,
    }
  };

  function enabled() { return !window.BOF_GP1221_OFF; }

  // =========================================================================
  // 1. GLOBAL ANTI-BLINDING TRANSLUCENT HIT-FLASH GUARD (STAGES 1-9)
  // =========================================================================
  function parseHexRGB(col) {
    if (typeof col !== 'string') return null;
    const s = col.trim().toLowerCase();
    if (s === 'white') return [255, 255, 255];
    if (s[0] !== '#') return null;
    if (s.length === 4) {
      return [parseInt(s[1] + s[1], 16), parseInt(s[2] + s[2], 16), parseInt(s[3] + s[3], 16)];
    }
    if (s.length === 7) {
      return [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
    }
    return null;
  }

  if (GP.base.xartTint) {
    xartTint = function (key, tint, alpha) {
      if (enabled() && typeof tint === 'string') {
        const a = (alpha == null) ? 0.75 : Number(alpha);
        const rgb = parseHexRGB(tint);
        if (rgb && Number.isFinite(a)) {
          const [r, g, b] = rgb;
          const isNearWhite = (r >= 225 && g >= 210 && b >= 180);
          const isWarmFlash = (r >= 225 && g <= 165 && b <= 125);
          if (isNearWhite && a > 0.42) {
            GP.stat.softenedFlashes++;
            return GP.base.xartTint.call(this, key, tint, 0.38);
          }
          if (isWarmFlash && a > 0.56) {
            GP.stat.softenedFlashes++;
            return GP.base.xartTint.call(this, key, tint, 0.52);
          }
        }
      }
      return GP.base.xartTint.apply(this, arguments);
    };
  }

  // =========================================================================
  // 2. UNIFIED 4-FRAME 16-BIT CRACKLING BIOME BUBBLE SHIELDS (STAGES 2,6,7,8,9)
  // =========================================================================
  const BIOME_PALETTES = {
    2: { name: 'magma', tint: '#ff6a18', rim: 'rgba(255, 138, 42,', inner: 'rgba(255, 58, 22,', bar: '#ff9038', stroke: 'rgba(255, 160, 72, 0.85)', sparkOuter: 'rgba(255, 92, 24, 0.80)' },
    6: { name: 'storm', tint: '#46dcff', rim: 'rgba(110, 238, 255,', inner: 'rgba(48, 148, 255,', bar: '#58e8ff', stroke: 'rgba(120, 240, 255, 0.85)', sparkOuter: 'rgba(84, 210, 255, 0.82)' },
    7: { name: 'toxic', tint: '#5aff38', rim: 'rgba(130, 255, 72,', inner: 'rgba(42, 210, 68,', bar: '#7cff58', stroke: 'rgba(155, 255, 98, 0.85)', sparkOuter: 'rgba(90, 255, 60, 0.82)' },
    8: { name: 'void',  tint: '#e442ff', rim: 'rgba(255, 86, 175,', inner: 'rgba(165, 42, 255,', bar: '#f06cff', stroke: 'rgba(255, 120, 225, 0.85)', sparkOuter: 'rgba(220, 64, 255, 0.82)' },
    9: { name: 'hydro', tint: '#38e6ff', rim: 'rgba(98, 242, 255,', inner: 'rgba(46, 138, 255,', bar: '#52f0ff', stroke: 'rgba(128, 245, 255, 0.85)', sparkOuter: 'rgba(72, 224, 255, 0.82)' },
  };

  function getBiomeShieldSprite(pal, fi) {
    const k = SHIELD_KEYS[fi & 3];
    if (typeof XART === 'undefined') return null;
    try { XART._touch?.(k); } catch (_e) {}
    if (!XART.rdy || !XART.rdy(k)) return null;
    const ck = pal.name + '_' + (fi & 3);
    if (GP.tintedShields[ck]) return GP.tintedShields[ck];
    const src = XART.get(k);
    if (!src || !src.naturalWidth) return null;
    const c = document.createElement('canvas');
    c.width = src.naturalWidth;
    c.height = src.naturalHeight;
    const g = c.getContext('2d');
    g.drawImage(src, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.globalAlpha = 0.68;
    g.fillStyle = pal.tint;
    g.fillRect(0, 0, c.width, c.height);
    // Preserve blazing white-hot lightning core arcs!
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.36;
    g.drawImage(src, 0, 0);
    GP.tintedShields[ck] = c;
    return c;
  }

  function prng(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  function drawQuickArc(x1, y1, x2, y2, outerCol, seed) {
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
    if (len < 6) return;
    const nx = -dy / len, ny = dx / len, segs = 6;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'square';
    ctx.beginPath();
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const zig = (i === 0 || i === segs) ? 0 : ((i % 2 === 0 ? 1 : -1) * (4 + prng(seed + i * 19) * 8) * Math.sin(u * Math.PI));
      const px = Math.round(x1 + dx * u + nx * zig);
      const py = Math.round(y1 + dy * u + ny * zig);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = outerCol;
    ctx.lineWidth = 3.2;
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }

  function isBossUnit(e) {
    return !!(e && (e._boss || e.boss || e._mini || e._bomber || e._amini));
  }

  function drawBiomeBubbleShield(e, front) {
    const stg = (typeof run !== 'undefined' && run) ? run.stage : 0;
    const pal = BIOME_PALETTES[stg];
    if (!pal) return false;
    const s = e && e._esh;
    if (!s || e.dead || e._dyingT != null || isBossUnit(e)) return false;

    const t = s.animT || 0;
    const frac = clamp((s.energy || 0) / Math.max(1, s.max || 1), 0, 1);
    const broken = s.phase === 'broken';
    if (broken && t > 0.36) return true;

    const rawSpan = Math.max(e._drawW || e.w || 40, e._drawH || e.h || 40);
    const baseDiam = clamp(rawSpan * 1.32, 58, 166);
    const hitK = s.hitT > 0 ? clamp(s.hitT / 0.18, 0, 1) : 0;
    const low = !broken && frac < 0.35;
    const seed = Math.round((e._order || 0) * 11 + e.x * 0.1);

    let sc = 1 + Math.sin(GP.clock * (low ? 11 : 4.5) + seed) * (low ? 0.04 : 0.024) + hitK * 0.08;
    let al = 0.64 + 0.32 * frac;
    if (s.phase === 'deploy') {
      const dp = clamp(t / 0.34, 0, 1);
      sc *= (0.35 + 0.65 * (1 - Math.pow(1 - dp, 3)));
      al *= dp;
    } else if (broken) {
      const bp = clamp(t / 0.34, 0, 1);
      sc *= (1.0 + bp * 0.48);
      al = (1 - bp) * 0.92;
    }
    const diam = baseDiam * sc, rad = diam * 0.5;

    if (!front) {
      if (broken) return true;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const bg = ctx.createRadialGradient(e.x, e.y, rad * 0.20, e.x, e.y, rad * 1.04);
      bg.addColorStop(0, pal.inner + (0.06 * al).toFixed(3) + ')');
      bg.addColorStop(0.75, pal.inner + (0.14 * al).toFixed(3) + ')');
      bg.addColorStop(0.92, pal.rim + (0.22 * al + hitK * 0.18).toFixed(3) + ')');
      bg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.arc(Math.round(e.x), Math.round(e.y), Math.round(rad * 1.04), 0, TAU); ctx.fill();
      ctx.restore();
      return true;
    }

    GP.stat.biomeShieldDraws++;
    const fps = hitK > 0.1 ? 22 : (low ? 16 : 11);
    const fi = Math.abs(Math.floor(GP.clock * fps + seed)) & 3;
    const rot = GP.clock * (low ? 1.7 : 0.78) * ((seed & 1) ? -1 : 1) + seed * 0.4;
    const spr = getBiomeShieldSprite(pal, fi);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // Translucent Fresnel dome sheen
    const dome = ctx.createRadialGradient(e.x, e.y, rad * 0.48, e.x, e.y, rad * 0.92);
    dome.addColorStop(0, 'rgba(0,0,0,0)');
    dome.addColorStop(0.70, pal.inner + (0.12 * al).toFixed(3) + ')');
    dome.addColorStop(0.91, pal.rim + (0.28 * al + hitK * 0.24).toFixed(3) + ')');
    dome.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = dome;
    ctx.beginPath(); ctx.arc(Math.round(e.x), Math.round(e.y), Math.round(rad * 0.94), 0, TAU); ctx.fill();

    if (spr) {
      ctx.save();
      ctx.translate(Math.round(e.x), Math.round(e.y));
      ctx.rotate(rot);
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = clamp(al * (low ? (0.72 + 0.28 * Math.sin(GP.clock * 28)) : 0.92), 0.15, 1.0);
      ctx.drawImage(spr, Math.round(-rad), Math.round(-rad), Math.round(diam), Math.round(diam));
      if (hitK > 0.05) {
        const spr2 = getBiomeShieldSprite(pal, (fi + 2) & 3) || spr;
        ctx.rotate(-rot * 1.85 + 0.8);
        ctx.globalAlpha = clamp(0.42 + hitK * 0.55, 0, 1);
        const hr = rad * (1.03 + hitK * 0.05);
        ctx.drawImage(spr2, Math.round(-hr), Math.round(-hr), Math.round(hr * 2), Math.round(hr * 2));
      }
      ctx.restore();
    }

    if (broken && t < 0.30) {
      const bp = clamp(t / 0.30, 0, 1);
      const r0 = rad * (0.45 + bp * 0.32), r1 = rad * (1.02 + bp * 0.50);
      for (let k = 0; k < 6; k++) {
        const a = (k * TAU / 6) + seed * 0.3 + bp * 0.5;
        drawQuickArc(e.x + Math.cos(a) * r0, e.y + Math.sin(a) * r0, e.x + Math.cos(a) * r1, e.y + Math.sin(a) * r1, pal.sparkOuter, Math.floor(GP.clock * 30) + k * 17);
      }
    } else if (hitK > 0.15) {
      const a = GP.clock * 14 + seed, rE = rad * 0.88;
      drawQuickArc(e.x + Math.cos(a) * rE, e.y + Math.sin(a) * rE, e.x + Math.cos(a + 1.0) * rE, e.y + Math.sin(a + 1.0) * rE, pal.sparkOuter, Math.floor(GP.clock * 36) + seed);
    }
    ctx.restore();

    // Sleek micro shield-charge bar tucked cleanly above active bubble!
    const topLim = (typeof PLAY !== 'undefined' ? PLAY.y : 0) + 12;
    const botLim = (typeof VH === 'number' ? VH : 512) - 12;
    if (!broken && e.y > topLim && e.y < botLim) {
      const bw = clamp(Math.round(rawSpan * 0.68), 32, 62), bh = 4;
      const bx = Math.round(e.x - bw * 0.5), by = Math.max(topLim - 6, Math.round(e.y - rad - 6));
      ctx.save();
      ctx.fillStyle = 'rgba(6, 10, 22, 0.85)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx.strokeStyle = low ? 'rgba(255, 92, 168, 0.85)' : pal.stroke;
      ctx.lineWidth = 1;
      ctx.strokeRect(bx - 1.5, by - 1.5, bw + 3, bh + 3);
      const fw = Math.max(1, Math.round(bw * frac));
      ctx.fillStyle = low ? '#ff5898' : (hitK > 0.2 ? '#ffffff' : pal.bar);
      ctx.fillRect(bx, by, fw, bh);
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.72;
      ctx.fillRect(bx, by, fw, 1);
      ctx.restore();
    }
    return true;
  }

  if (GP.base.updatePlay) {
    updatePlay = function (dt) {
      GP.clock += clamp(dt || 0, 0, 0.05);
      return GP.base.updatePlay.apply(this, arguments);
    };
  }
  if (GP.base.shieldLayer) {
    drawEnemyShieldLayer = function (e, front) {
      if (enabled() && drawBiomeBubbleShield(e, front)) return true;
      return GP.base.shieldLayer.apply(this, arguments);
    };
  }
  if (GP.base.shieldBack) {
    drawEnemyShieldBack = function (e) {
      if (enabled() && drawBiomeBubbleShield(e, false)) return true;
      return GP.base.shieldBack.apply(this, arguments);
    };
  }
  if (GP.base.shieldFront) {
    drawEnemyShieldFront = function (e) {
      if (enabled() && drawBiomeBubbleShield(e, true)) return true;
      return GP.base.shieldFront.apply(this, arguments);
    };
  }

  window.__BOF_GLOBAL_POLISH_1221 = GP;
})();
