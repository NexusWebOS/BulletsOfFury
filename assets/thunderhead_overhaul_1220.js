'use strict';
/* ============================================================================
   THUNDERHEAD — STORM CANNON BOSS DIRECTOR'S-CUT OVERHAUL v2 (1220)
   Scope: STRICTLY Stage 6 Furious Boss THUNDERHEAD (tc119Own(b)).
   Zero side effects on Stages 1-5, 7-9, Razorwake, Warhive Harrier, or Rebels.

   Upgrades (100% Mike-Directed):
   1. ZERO health bars on turrets or sub-sections (native top boss bar ONLY!).
   2. INTACT BATTLE-DAMAGED SILHOUETTE (never breaks off / amputates left &
      right cannon pods!): left & right compressors animate smoothly from
      intact -> battle-damaged (<55% HP) -> charred smoking/burning wreck (0 HP)
      with stopped burning turbine fan & glowing molten fissures.
   3. HQ 16-BIT BILLOWING SMOKE + FIRE PLUMES (hq_smoke_fire_strip) pouring
      out of destroyed cannons & turrets + rising embers & electric sparks.
   4. HQ CIRCULAR WIND-VORTEX CANNON LASERS (hq_wind_muzzle_strip +
      hq_wind_beam_strip) anchored dead-center inside each spinning turbine fan
      mouth — 100% circular vortex muzzle & helical wind beam, zero flat seams!
   5. TURRET WIND LASERS (hq_turret_lance_strip + circular muzzle ring) fired
      strictly outward/forward from all 4 gun batteries (zero hull cross-fire!).
   6. KEEP 1st WIND ORBS (storm-cyclone) + UPGRADE 2nd WIND ATTACKS & DEPTH
      CYCLONES TO ACTUAL HQ 16-BIT SPINNING CYCLONE FUNNELS (hq_cyclone_strip)
      with crackling lightning tendrils & ground shadow!
   7. FULL PIXEL-EXTRACTED LIVING GLOW & LIGHT EFFECTS across hull, left/right
      compressors, turbine intakes, gun optics, central glass reactor, electric
      power arcs, and Phase 2 CORE EXPOSED! STORM OVERLOAD! pivoting Mega Wind
      Cannon Beam!
   ============================================================================ */
(function() {
  if (typeof window === 'undefined' || window.__BOF_THUNDERHEAD_OVERHAUL_1220) return;

  const HQ_BASE = 'assets/game/levels/stage_06/boss/thunderhead_hq_1220/';
  const HQ_ASSETS = {
    thhq_comp_l_dmg:        HQ_BASE + 'compressor_L_damaged.png',
    thhq_comp_r_dmg:        HQ_BASE + 'compressor_R_damaged.png',
    thhq_comp_l_dmg_emb:    HQ_BASE + 'compressor_L_damaged_embers.png',
    thhq_comp_r_dmg_emb:    HQ_BASE + 'compressor_R_damaged_embers.png',
    thhq_comp_l_brc:        HQ_BASE + 'compressor_L_breached.png',
    thhq_comp_r_brc:        HQ_BASE + 'compressor_R_breached.png',
    thhq_comp_l_brc_emb:    HQ_BASE + 'compressor_L_breached_embers.png',
    thhq_comp_r_brc_emb:    HQ_BASE + 'compressor_R_breached_embers.png',
    thhq_comp_l_wreck:      HQ_BASE + 'compressor_L_wreck.png',
    thhq_comp_r_wreck:      HQ_BASE + 'compressor_R_wreck.png',
    thhq_comp_l_wrk_emb:    HQ_BASE + 'compressor_L_wreck_embers.png',
    thhq_comp_r_wrk_emb:    HQ_BASE + 'compressor_R_wreck_embers.png',
    thhq_react_exposed:     HQ_BASE + 'reactor_gpt_exposed_16.png',
    thhq_react_exposed_g:   HQ_BASE + 'reactor_gpt_exposed_glow_16.png',
    thhq_react_cracked:     HQ_BASE + 'reactor_gpt_cracked_16.png',
    thhq_react_cracked_g:   HQ_BASE + 'reactor_gpt_cracked_glow_16.png',
    thhq_react_wreck:       HQ_BASE + 'reactor_gpt_wreck_16.png',
    thhq_react_wreck_g:     HQ_BASE + 'reactor_gpt_wreck_glow_16.png',
    thhq_fan_wreck:         HQ_BASE + 'fan_wreck.png',
    thhq_comp_l_dmg_cracks: HQ_BASE + 'compressor_L_dmg_cracks_glow.png',
    thhq_comp_r_dmg_cracks: HQ_BASE + 'compressor_R_dmg_cracks_glow.png',
    thhq_comp_l_wrk_cracks: HQ_BASE + 'compressor_L_wreck_cracks_glow.png',
    thhq_comp_r_wrk_cracks: HQ_BASE + 'compressor_R_wreck_cracks_glow.png',
    thhq_fan_wrk_cracks:    HQ_BASE + 'fan_wreck_cracks_glow.png',
    thhq_hull_glow:         HQ_BASE + 'thunder_glow.png',
    thhq_blue_metal_glow:   HQ_BASE + 'thunder_blue_metal_glow.png',
    thhq_comp_l_glow:       HQ_BASE + 'compressor_L_glow.png',
    thhq_comp_r_glow:       HQ_BASE + 'compressor_R_glow.png',
    thhq_react_glow:        HQ_BASE + 'reactor_glow.png',
    thhq_cyclone:           HQ_BASE + 'hq_cyclone_strip.png',
    thhq_cyclone_anim:      HQ_BASE + 'hq_cyclone_anim_strip.png',
    thhq_circular_fire:     HQ_BASE + 'hq_circular_fire_strip.png',
    thhq_thunderstrike:     HQ_BASE + 'hq_thunderstrike_strip.png',
    thhq_wind_muzzle:       HQ_BASE + 'hq_wind_muzzle_strip.png',
    thhq_wind_beam:         HQ_BASE + 'hq_wind_beam_strip.png',
    thhq_turret_lance:      HQ_BASE + 'hq_turret_lance_strip.png',
    thhq_wind_mg_muzzle:    HQ_BASE + 'hq_wind_mg_muzzle_strip.png',
    thhq_wind_mg_bullet:    HQ_BASE + 'hq_wind_mg_bullet_strip.png',
    thhq_smoke_fire:        HQ_BASE + 'hq_smoke_fire_strip.png',
  };
  const HQ_KEYS = Object.keys(HQ_ASSETS);
  if (typeof XART !== 'undefined' && XART._src) {
    for (const [k, p] of Object.entries(HQ_ASSETS)) XART._src[k] = p;
  }

  const THO = {
    clock: 0,
    stat: {
      flashesSoftened: 0,
      arcsClamped: 0,
      circularWindBeams: 0,
      turretWindMGBullets: 0,
      turretWindMGMuzzles: 0,
      centerFovBlocked: 0,
      blueMetalGlowPasses: 0,
      hqCycloneDraws: 0,
      hqThunderstrikes: 0,
      circularFireRings: 0,
      animatedCracks: 0,
      smartAllyTicks: 0,
      deathVanished: 0,
      wreckPodsDrawn: 0,
      smokeFirePlumes: 0,
      glowPasses: 0,
      coreExposures: 0,
      overloadBeams: 0,
      depthTwins: 0,
    },
    base: {
      load: typeof stageLoadBegin === 'function' ? stageLoadBegin : null,
      create: typeof fb112Create === 'function' ? fb112Create : null,
      tick: typeof fb112Tick === 'function' ? fb112Tick : null,
      draw: typeof fb112Draw === 'function' ? fb112Draw : null,
      damage: typeof fb112Damage === 'function' ? fb112Damage : null,
      cancel: typeof fb112Cancel === 'function' ? fb112Cancel : null,
      stormThunder: typeof stormThunder === 'function' ? stormThunder : null,
      tm115DrawBeams: typeof tm115DrawBeams === 'function' ? tm115DrawBeams : null,
      tm115Warnings: typeof tm115Warnings === 'function' ? tm115Warnings : null,
      tc119GunWarnings: typeof tc119GunWarnings === 'function' ? tc119GunWarnings : null,
      tc119Assign: typeof tc119Assign === 'function' ? tc119Assign : null,
      tc119Guns: typeof tc119Guns === 'function' ? tc119Guns : null,
      tc119Flow: typeof tc119Flow === 'function' ? tc119Flow : null,
      th114RoundDraw: typeof th114RoundDraw === 'function' ? th114RoundDraw : null,
      th114Retina: typeof th114Retina === 'function' ? th114Retina : null,
      s6WingNavigate: typeof s6WingNavigate === 'function' ? s6WingNavigate : null,
    }
  };

  function isTH(b) {
    return !!(b && typeof tc119Own === 'function' && tc119Own(b));
  }
  function warmAllHQ() {
    if (typeof XART === 'undefined' || !XART.rdy) return;
    for (const k of HQ_KEYS) XART.rdy(k);
  }
  function thState(b) {
    return b._tho1220 || (b._tho1220 = {
      clock: 0,
      wasOpen: false,
      bannerT: 0,
      bannerText: '',
      overloadBeam: null,
      overloadCd: 4.2,
      depthTwinQueued: false,
      depthTwinT: 0,
      strafePhase: 0,
      lastFireHit: 0,
      podBurstT: [0, 0],
      finalBlasted: false,
      deathNextBlast: 0,
      vanished: false,
    });
  }
  function isFireWeaponHit() {
    const q = typeof _dmgBullet !== 'undefined' ? _dmgBullet : null;
    if (!q) return false;
    return q.kind === 'flame' || q.el === 'fire' || q._el === 'fire' ||
           (typeof run !== 'undefined' && run && run.weapon === 2);
  }
  function clampGunAngle(p, rawAngle) {
    const isLeft = (p.mount ? p.mount[0] : (p.index % 2 === 0 ? 180 : 400)) < 288;
    const minA = isLeft ? (Math.PI / 2 - 0.14) : (Math.PI / 2 - 0.68);
    const maxA = isLeft ? (Math.PI / 2 + 0.68) : (Math.PI / 2 + 0.14);
    const clamped = clamp(rawAngle, minA, maxA);
    if (Math.abs(clamped - rawAngle) > 0.02) THO.stat.arcsClamped++;
    return clamped;
  }

  // Blit a cell from a 4x4 16-heading sheet (cw x ch)
  function blit16(key, dir, x, y, cw, ch, k, alpha) {
    if (!XART.rdy(key)) return false;
    const im = XART.get(key);
    const sx = (dir % 4) * cw, sy = Math.floor(dir / 4) * ch;
    const w = cw * k, h = ch * k;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha *= (alpha == null ? 1 : alpha);
    ctx.drawImage(im, sx, sy, cw, ch, Math.round(x - w / 2), Math.round(y - h / 2), w, h);
    ctx.restore();
    return true;
  }

  // Draw crisp electric lightning arc between two points (Zero-Gen reactor->cannon conduit!)
  function drawLightningConduit(x1, y1, x2, y2, alpha, width) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(130, 245, 255,' + alpha.toFixed(3) + ')';
    ctx.lineWidth = width || 2.5;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    const segs = 6;
    for (let i = 1; i < segs; i++) {
      const u = i / segs;
      const jit = Math.sin(THO.clock * 48 + i * 7.3 + x1 * 0.1) * 9;
      const nx = -(y2 - y1) / Math.max(1, Math.hypot(x2 - x1, y2 - y1));
      const ny =  (x2 - x1) / Math.max(1, Math.hypot(x2 - x1, y2 - y1));
      ctx.lineTo(lerp(x1, x2, u) + nx * jit, lerp(y1, y2, u) + ny * jit);
    }
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(240, 255, 255,' + (alpha * 0.85).toFixed(3) + ')';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  // Preload all HQ Thunderhead sheets on Stage 6 load
  if (THO.base.load) {
    stageLoadBegin = function(n, keys) {
      return THO.base.load.call(this, n, n === 6 ? [...(keys || []), ...HQ_KEYS] : keys);
    };
  }

  // =========================================================================
  // 1. TIGHT FURIOUS HP REBALANCE (~3,540 HP TOTAL) & INTACT BREAK-STATE HOOK
  // =========================================================================
  if (THO.base.create) {
    fb112Create = function(model, sub) {
      const b = THO.base.create.apply(this, arguments);
      if (model === 'thunder' && isTH(b)) {
        warmAllHQ();
        const q = b._fb112;
        const coop = (typeof coopActive === 'function' && coopActive()) ? (typeof COOP_BOSS_MUL === 'number' ? COOP_BOSS_MUL : 1.45) : 1.0;
        const gunHp = Math.round(370 * coop);
        const podHp = Math.round(540 * coop);
        const coreHp = Math.round(980 * coop);
        let total = coreHp;
        for (const p of q.parts) {
          p.hp = p.maxhp = (p.type === 'gun' ? gunHp : podHp);
          total += p.maxhp;
        }
        q.core.hp = q.core.maxhp = coreHp;
        b.hp = b.maxhp = total;
        thState(b);
      }
      return b;
    };
  }

  if (THO.base.damage) {
    fb112Damage = function(b, dmg, x, y, part) {
      const own = isTH(b);
      const fireHit = own && isFireWeaponHit();
      const wasOpen = own ? !!b._fb112.open : false;
      const beforePods = own ? b._fb112.parts.filter(p => p.type === 'pressure').map(p => p.hp) : null;
      const out = THO.base.damage.apply(this, arguments);
      if (own) {
        const S = thState(b);
        const C = b._tc119;
        if (fireHit && out > 0) S.lastFireHit = 0.24;

        // NEVER break away / amputate the giant left & right compressor pods into flying detached slabs!
        // Instead trigger a fiery in-place rupture explosion and transition them into smoking burning wrecks!
        if (C && C.debris && C.debris.length) {
          C.debris = C.debris.filter(d => d.type === 'gun');
        }
        const pods = b._fb112.parts.filter(p => p.type === 'pressure');
        pods.forEach((p, idx) => {
          if (beforePods && beforePods[idx] > 0 && p.hp <= 0) {
            S.podBurstT[idx] = 0.9;
            const m = fb112PartPoint(b, p);
            if (typeof explode === 'function') {
              explode(m.x, m.y - 24, 72, 'orange');
              explode(m.x, m.y + 38, 68, 'red');
            }
            if (typeof spawnShockRing === 'function') spawnShockRing(m.x, m.y + 10, 145, 'orange');
            if (typeof shake !== 'undefined') shake = Math.max(shake || 0, 8);
          }
        });

        if (!wasOpen && b._fb112.open) {
          S.wasOpen = true;
          S.bannerT = 3.2;
          S.bannerText = 'CORE EXPOSED! STORM OVERLOAD!';
          S.overloadCd = 1.6;
          THO.stat.coreExposures++;
          const core = fb112PartPoint(b, b._fb112.core);
          if (typeof spawnShockRing === 'function') {
            spawnShockRing(core.x, core.y, 210, 'blue');
            spawnShockRing(core.x, core.y, 130, 'orange');
          }
          if (typeof explode === 'function') explode(core.x, core.y, 88, 'blue');
          if (typeof shake !== 'undefined') shake = Math.max(shake || 0, 10);
          try {
            Audio.SFX.bossShieldTeleport?.();
            Audio.SFX.bossRoar?.();
            if (typeof Snd !== 'undefined' && Snd.play) Snd.play('chronosLightning1026', 0.85);
          } catch (_e) {}
        }
      }
      return out;
    };
  }

  if (THO.base.cancel) {
    fb112Cancel = function(b) {
      if (isTH(b)) {
        const S = thState(b);
        S.overloadBeam = null;
        S.depthTwinQueued = false;
      }
      return THO.base.cancel.apply(this, arguments);
    };
  }

  // =========================================================================
  // 2. OUTWARD-ONLY GUN BATTERIES FIRING CRISP WIND LASER LANCES!
  // =========================================================================
  if (THO.base.tc119Assign) {
    tc119Assign = function(b) {
      const out = THO.base.tc119Assign.apply(this, arguments);
      if (!isTH(b)) return out;
      const q = b._fb112;
      const guns = q.parts.filter(p => p.type === 'gun' && p.hp > 0);
      const friends = typeof tc119AliveAllies === 'function' ? tc119AliveAllies() : [];
      const pl = typeof targetShip === 'function' ? targetShip(b.x, b.y) : player;
      for (const p of guns) {
        if (!p._tc119Target || !p._tc119Target.ship) continue;
        const at = fb112PartPoint(b, p);
        const isLeft = p.mount[0] < 288;
        const tShip = p._tc119Target.ship;
        const crossHull = isLeft ? (tShip.x > at.x + 85) : (tShip.x < at.x - 85);
        if (crossHull) {
          const sameSideAlly = friends.find(f => isLeft ? f.ship.x <= at.x + 70 : f.ship.x >= at.x - 70);
          if (sameSideAlly) {
            p._tc119Target = sameSideAlly;
            p._tc119Lock = { x: sameSideAlly.ship.x, y: sameSideAlly.ship.y };
          } else if (pl && (isLeft ? pl.x <= at.x + 70 : pl.x >= at.x - 70)) {
            p._tc119Target = { kind: 'player', key: run.pilot, ship: pl };
            p._tc119Lock = { x: pl.x, y: pl.y };
          } else {
            p._tc119Lock = { x: at.x + (isLeft ? -45 : 45), y: (typeof VH === 'number' ? VH : 640) - 90 };
          }
        }
        if (p._tc119Lock) {
          const rawA = Math.atan2(p._tc119Lock.y - at.y, p._tc119Lock.x - at.x);
          p.angle = clampGunAngle(p, rawA);
          const dist = Math.max(120, Math.hypot(p._tc119Lock.x - at.x, p._tc119Lock.y - at.y));
          p._tc119Lock = { x: at.x + Math.cos(p.angle) * dist, y: at.y + Math.sin(p.angle) * dist };
        }
      }
      return out;
    };
  }

  if (THO.base.tc119Guns) {
    tc119Guns = function(b, dt) {
      const out = THO.base.tc119Guns.apply(this, arguments);
      if (!isTH(b)) return out;
      const q = b._fb112;
      for (const p of q.parts) {
        if (p.type !== 'gun' || p.hp <= 0) continue;
        p.angle = clampGunAngle(p, p.angle);
        if (p._tc119Lock) {
          const at = fb112PartPoint(b, p);
          const dist = Math.max(120, Math.hypot(p._tc119Lock.x - at.x, p._tc119Lock.y - at.y));
          p._tc119Lock = {
            x: clamp(at.x + Math.cos(p.angle) * dist, (typeof camLeftX === 'function' ? camLeftX() : 0) + 24, (typeof camRightX === 'function' ? camRightX() : 680) - 24),
            y: clamp(at.y + Math.sin(p.angle) * dist, (typeof PLAY !== 'undefined' ? PLAY.y : 0) + 120, (typeof VH === 'number' ? VH : 640) - 28),
          };
        }
      }
      return out;
    };
  }

  // Render:
  // - Turret rounds (_tc119Slug) -> Proper-sized HQ WIND MG BULLETS!
  // - 1st Wind Orbs (family === 'cyclone') -> Keep the cool spinning wind orbs intact!
  // - 2nd Wind Attacks (family === 'tornado' || family === 'tempest') & Depth Cyclones ->
  //   TRUE 12-FRAME ANIMATED SPINNING + WHIPPING CYCLONE FUNNELS WITH PERSPECTIVE SCALE-OUT!
  function drawHQCycloneFunnel(x, y, scale, age, alpha, isDepth) {
    const key = XART.rdy('thhq_cyclone_anim') ? 'thhq_cyclone_anim' : (XART.rdy('thhq_cyclone') ? 'thhq_cyclone' : null);
    if (!key) return false;
    const im = XART.get(key);
    const totalFrames = key === 'thhq_cyclone_anim' ? 12 : 8;
    const fps = isDepth ? 24 : 20;
    const fi = Math.floor(age * fps) % totalFrames;
    const w = 114 * scale, h = 144 * scale;
    const wobble = Math.sin(age * (isDepth ? 16 : 13)) * (isDepth ? 5.0 : 3.5) * scale;
    const tilt = Math.sin(age * 9.5) * 0.055;
    ctx.save();
    ctx.globalAlpha *= (alpha == null ? 1 : alpha);

    // 1) Swirling dark wind-suction ground shadow underneath the funnel tip
    ctx.fillStyle = isDepth ? 'rgba(4, 10, 26, 0.44)' : 'rgba(4, 10, 24, 0.34)';
    ctx.beginPath();
    ctx.ellipse(Math.round(x + wobble), Math.round(y + h * 0.45), w * 0.40, h * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2) Animated expanding & rotating wind-vortex gale rings around the funnel!
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(x + wobble, y - h * 0.06, 4, x + wobble, y - h * 0.06, w * 0.62);
    g.addColorStop(0, 'rgba(145, 252, 255, 0.48)');
    g.addColorStop(0.55, 'rgba(45, 185, 255, 0.22)');
    g.addColorStop(1, 'rgba(20, 110, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x + wobble, y - h * 0.06, w * 0.62, 0, Math.PI * 2); ctx.fill();

    // Animated rushing suction rings (especially dramatic when depth cyclones scale out right at us!)
    const ringCount = isDepth ? 3 : 2;
    for (let ri = 0; ri < ringCount; ri++) {
      const rp = (age * (isDepth ? 2.4 : 1.9) + ri / ringCount) % 1;
      const ry = y + lerp(h * 0.36, -h * 0.32, rp);
      const rrx = w * lerp(0.18, 0.58, rp);
      const rry = rrx * 0.24;
      const ra = Math.sin(rp * Math.PI) * (isDepth ? 0.68 : 0.46);
      ctx.strokeStyle = 'rgba(165, 250, 255,' + ra.toFixed(3) + ')';
      ctx.lineWidth = Math.max(1.5, 2.6 * scale * (1 - rp * 0.4));
      const arcStart = age * (9 + ri * 3) + ri * 2.1;
      ctx.beginPath();
      ctx.ellipse(Math.round(x + wobble * (1 - rp * 0.5)), Math.round(ry), rrx, rry, 0, arcStart, arcStart + Math.PI * 1.35);
      ctx.stroke();
    }
    ctx.restore();

    // 3) Crisp 16-bit 12-frame spinning & whipping Cyclone Funnel sprite!
    ctx.save();
    ctx.translate(Math.round(x + wobble), Math.round(y));
    ctx.rotate(tilt);
    ctx.globalCompositeOperation = 'source-over';
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(im, fi * 128, 0, 128, 160, Math.round(-w / 2), Math.round(-h / 2), Math.round(w), Math.round(h));
    ctx.restore();

    // 4) Occasional live electric storm spark crackling around the spinning upper rim!
    if (Math.sin(age * 38 + x * 0.2) > 0.35) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(215, 255, 255, 0.82)';
      ctx.lineWidth = Math.max(1.2, 1.8 * scale);
      const a0 = age * 14 + y * 0.05;
      const rx0 = x + wobble + Math.cos(a0) * w * 0.38;
      const ry0 = y - h * 0.28 + Math.sin(a0) * h * 0.08;
      const rx1 = x + wobble + Math.cos(a0 + 0.9) * w * 0.22;
      const ry1 = y + h * 0.04;
      ctx.beginPath();
      ctx.moveTo(rx0, ry0);
      ctx.lineTo((rx0 + rx1) * 0.5 + Math.sin(age * 60) * 8 * scale, (ry0 + ry1) * 0.5);
      ctx.lineTo(rx1, ry1);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
    THO.stat.hqCycloneDraws++;
    return true;
  }

  // HQ Animated Ground Retina Target + Sky-to-Ground Thunderstrike Pillar & Electric Ground Shatter!
  if (THO.base.th114Retina) {
    th114Retina = function(P) {
      if (!P || typeof boss === 'undefined' || !isTH(boss)) {
        return THO.base.th114Retina.apply(this, arguments);
      }
      const prog = clamp(P.age / Math.max(0.01, P.warm), 0, 1);
      const spin = THO.clock * (4.5 + prog * 14);
      const rad = lerp(46, 28, prog * prog);
      const hot = prog > 0.72;
      const flash = hot && (Math.floor(P.age * 22) % 2 === 0);
      ctx.save();
      ctx.translate(Math.round(P.x), Math.round(P.y));
      // Ground dark storm shadow ring
      ctx.fillStyle = 'rgba(4, 12, 28, 0.38)';
      ctx.beginPath();
      ctx.ellipse(0, 0, rad * 1.15, rad * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      // Outer spinning electric target ring (cyan -> blazing white-red right before strike!)
      ctx.strokeStyle = flash ? 'rgba(255, 255, 255, 0.96)' : (hot ? 'rgba(255, 95, 75, 0.92)' : 'rgba(95, 238, 255, 0.85)');
      ctx.lineWidth = hot ? 3.2 : 2.2;
      for (let k = 0; k < 4; k++) {
        const a0 = spin + k * (Math.PI / 2);
        ctx.beginPath();
        ctx.ellipse(0, 0, rad, rad * 0.48, 0, a0, a0 + 0.95);
        ctx.stroke();
      }
      // Inner converging high-voltage core ring
      const innerR = lerp(rad * 0.9, 6, prog);
      ctx.strokeStyle = hot ? 'rgba(255, 220, 120, 0.95)' : 'rgba(180, 252, 255, 0.88)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, innerR, innerR * 0.48, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Vertical precursor ion shimmer climbing toward the clouds during final 35% of lock!
      if (prog > 0.62) {
        const up = (prog - 0.62) / 0.38;
        const vg = ctx.createLinearGradient(0, 0, 0, -240 * up);
        vg.addColorStop(0, 'rgba(155, 248, 255,' + (0.65 * up).toFixed(3) + ')');
        vg.addColorStop(1, 'rgba(60, 180, 255, 0)');
        ctx.fillStyle = vg;
        ctx.fillRect(-3 - up * 4, -240 * up, 6 + up * 8, 240 * up);
      }
      ctx.restore();
    };
  }

  function drawHQThunderstrike(P) {
    if (!P) return;
    const life = 0.58;
    const u = clamp(P.age / life, 0, 1);
    const topY = (typeof viewTopY === 'function' ? viewTopY() : 0) - 24;
    const spanH = Math.max(240, P.y - topY + 56);
    const colW = Math.round(lerp(185, 210, Math.sin(u * Math.PI)));
    ctx.save();
    // Peak impact additive sky-pillar glow & expanding electric crater shockwave!
    if (u < 0.65) {
      const peak = Math.sin(clamp(u / 0.65, 0, 1) * Math.PI);
      if (u < 0.25 && typeof shake !== 'undefined') shake = Math.max(shake || 0, 4.2);
      ctx.globalCompositeOperation = 'lighter';
      // Vertical electric aura column
      const cg = ctx.createLinearGradient(P.x - 54, 0, P.x + 54, 0);
      cg.addColorStop(0, 'rgba(40, 150, 255, 0)');
      cg.addColorStop(0.5, 'rgba(195, 252, 255,' + (0.58 * peak).toFixed(3) + ')');
      cg.addColorStop(1, 'rgba(40, 150, 255, 0)');
      ctx.fillStyle = cg;
      ctx.fillRect(Math.round(P.x - 54), topY, 108, P.y - topY + 12);
      // Blazing ground shatter shockwave flash
      const gg = ctx.createRadialGradient(P.x, P.y, 4, P.x, P.y, lerp(36, 98, u));
      gg.addColorStop(0, 'rgba(255, 255, 255,' + (0.95 * peak).toFixed(3) + ')');
      gg.addColorStop(0.45, 'rgba(95, 232, 255,' + (0.62 * peak).toFixed(3) + ')');
      gg.addColorStop(1, 'rgba(30, 120, 255, 0)');
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.ellipse(Math.round(P.x), Math.round(P.y), lerp(36, 98, u), lerp(18, 48, u), 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Crisp 16-bit 6-frame HQ Sky-to-Ground Thunderstrike Pillar & Crater Shatter!
    if (XART.rdy('thhq_thunderstrike')) {
      const im = XART.get('thhq_thunderstrike');
      const fi = clamp(Math.floor(u * 6), 0, 5);
      const destY = Math.round(P.y - spanH * 0.89);
      ctx.globalCompositeOperation = 'source-over';
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(im, fi * 192, 0, 192, 512, Math.round(P.x - colW / 2), destY, colW, Math.round(spanH));
      // Additive high-voltage core boost on peak frames 1..3
      if (fi >= 1 && fi <= 3) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.55;
        ctx.drawImage(im, fi * 192, 0, 192, 512, Math.round(P.x - colW / 2), destY, colW, Math.round(spanH));
      }
    }
    ctx.restore();
    THO.stat.hqThunderstrikes++;
  }

  if (THO.base.th114RoundDraw) {
    th114RoundDraw = function(r) {
      if (!r || !r._th114Owner || !isTH(r._th114Owner)) {
        return THO.base.th114RoundDraw.apply(this, arguments);
      }
      if (r.dead) return true;
      const age = Math.max(0, r._th114Owner.t - (r._th114Born || 0));

      // 1) Twin Wind Machine Gun Turret Bullets & Phase 2 Overload Flankers -> Proper-Sized HQ Wind MG Bullets!
      if ((r._tc119Slug || r._thoWindLance) && XART.rdy('thhq_wind_mg_bullet')) {
        const im = XART.get('thhq_wind_mg_bullet');
        const fi = Math.floor(age * 24) % 4;
        const ang = (r._rw117Angle != null ? r._rw117Angle : Math.atan2(r.vy, r.vx)) - Math.PI / 2;
        const bw = r._thoWindLance ? 22 : 18;
        const bh = r._thoWindLance ? 44 : 36;
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.translate(Math.round(r.x), Math.round(r.y));
        ctx.rotate(ang);
        // Tight wind-aqua tracer halo (proper MG bullet scale, never oversized!)
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(0, 3, 1, 0, 3, bw * 0.65);
        g.addColorStop(0, 'rgba(200, 255, 248, 0.55)');
        g.addColorStop(0.55, 'rgba(65, 228, 222, 0.25)');
        g.addColorStop(1, 'rgba(20, 170, 200, 0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(0, 3, bw * 0.65, 0, Math.PI * 2); ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
        ctx.drawImage(im, fi * 32, 0, 32, 64, Math.round(-bw / 2), Math.round(-bh / 2), bw, bh);
        ctx.restore();
        THO.stat.turretWindMGBullets++;
        return true;
      }

      // 2) 2nd Wind Attacks (storm-tornado & storm-tempest) -> ACTUAL 12-FRAME ANIMATED SPINNING CYCLONE FUNNELS!
      if ((r._th114Family === 'tornado' || r._th114Family === 'tempest') && (XART.rdy('thhq_cyclone_anim') || XART.rdy('thhq_cyclone'))) {
        const life = r._th114Life || 4.5;
        const fadeIn = clamp(age / 0.25, 0, 1);
        const fadeOut = clamp((life - age) / 0.30, 0, 1);
        const grow = lerp(0.55, 1.18, clamp(age / 1.4, 0, 1));
        const sc = (r._th114Family === 'tempest' ? 1.42 : 1.04) * grow;
        return drawHQCycloneFunnel(r.x, r.y, sc, age, fadeIn * fadeOut, false);
      }

      // 3) 1st Wind Orbs (family === 'cyclone') -> Keep the cool native spinning wind balls intact!
      return THO.base.th114RoundDraw.apply(this, arguments);
    };
  }

  // =========================================================================
  // 3. SNAPPIER DEPTH-CYCLONE SEQUENCE + TWIN HQ CYCLONES ON FURIOUS
  // =========================================================================
  if (THO.base.tc119Flow) {
    tc119Flow = function(b, dt) {
      if (!isTH(b)) return THO.base.tc119Flow.apply(this, arguments);
      const S = thState(b);
      const C = b._tc119;
      const prevCount = C.cyclones ? C.cyclones.length : 0;
      const out = THO.base.tc119Flow.call(this, b, dt * 1.55);
      if (C.cyclones && C.cyclones.length > prevCount && !S.depthTwinQueued) {
        S.depthTwinQueued = true;
        S.depthTwinT = 0.52;
      }
      return out;
    };
  }

  // =========================================================================
  // 4. PHASE 2 CORE OVERLOAD CIRCULAR-VORTEX PIVOTING MEGA WIND CANNON BEAM
  // =========================================================================
  function startCoreOverloadBeam(b) {
    const S = thState(b);
    S.overloadBeam = {
      phase: 'charge',
      t: 0,
      angle: Math.PI / 2,
      warm: 1.30,
      cycCd: 0.65,
    };
    THO.stat.overloadBeams++;
    try {
      Audio.SFX.bossWeaponCharge?.();
      if (typeof Snd !== 'undefined' && Snd.play) Snd.play('overlordWind', 0.72);
    } catch (_e) {}
  }

  function tickCoreOverloadBeam(b, dt) {
    const S = thState(b);
    const OB = S.overloadBeam;
    if (!OB || b.dead || b._tc119?.flow) { S.overloadBeam = null; return; }
    OB.t += dt;
    const core = fb112PartPoint(b, b._fb112.core);

    if (OB.phase === 'charge') {
      OB.angle = Math.PI / 2;
      if (typeof combatWarningTick === 'function') combatWarningTick(b, 'tho-overload', OB.t, OB.warm);
      if (typeof shake !== 'undefined') shake = Math.max(shake || 0, 2.0 * clamp(OB.t / OB.warm, 0, 1));
      if (OB.t >= OB.warm) {
        OB.phase = 'hold_center'; OB.t = 0;
        if (typeof shake !== 'undefined') shake = Math.max(shake || 0, 6.5);
        try {
          Audio.SFX.enemyHeavyLaser?.();
          if (typeof Snd !== 'undefined' && Snd.play) Snd.play('chronosLightning1026', 0.85);
        } catch (_e) {}
      }
      return;
    }

    const PI2 = Math.PI / 2;
    if (OB.phase === 'hold_center') {
      OB.angle = PI2;
      if (OB.t >= 0.45) { OB.phase = 'sweep_left'; OB.t = 0; }
    } else if (OB.phase === 'sweep_left') {
      const u = clamp(OB.t / 0.95, 0, 1);
      OB.angle = lerp(PI2, PI2 + 0.56, u * u * (3 - 2 * u));
      if (u >= 1) { OB.phase = 'sweep_right'; OB.t = 0; }
    } else if (OB.phase === 'sweep_right') {
      const u = clamp(OB.t / 1.45, 0, 1);
      OB.angle = lerp(PI2 + 0.56, PI2 - 0.56, u * u * (3 - 2 * u));
      if (u >= 1) { OB.phase = 'return_center'; OB.t = 0; }
    } else if (OB.phase === 'return_center') {
      const u = clamp(OB.t / 0.65, 0, 1);
      OB.angle = lerp(PI2 - 0.56, PI2, u * u * (3 - 2 * u));
      if (u >= 1) { OB.phase = 'fade'; OB.t = 0; }
    } else if (OB.phase === 'fade') {
      if (OB.t >= 0.25) { S.overloadBeam = null; S.overloadCd = 4.8; return; }
    }

    if (OB.phase !== 'fade') {
      if (typeof shake !== 'undefined') shake = Math.max(shake || 0, 2.5);
      const ca = Math.cos(OB.angle), sa = Math.sin(OB.angle);
      if (typeof seatList === 'function' && typeof withSeat === 'function') {
        for (const seat of seatList()) withSeat(seat, () => {
          if (player.dead || player.invuln > 0) return;
          const dx = player.x - core.x, dy = player.y - core.y;
          const along = dx * ca + dy * sa;
          const across = Math.abs(-dx * sa + dy * ca);
          if (along > 18 && along < 900 && across < 28) playerHit('Thunderhead Overload Wind Cannon');
        });
      }
      // Launch crisp flanking HQ Wind Laser Lances while sweeping!
      OB.cycCd -= dt;
      if (OB.cycCd <= 0 && OB.phase !== 'hold_center') {
        OB.cycCd = 0.45;
        for (const off of [-0.46, 0.46]) {
          const a = OB.angle + off;
          const q = eShootT(core.x + Math.cos(a) * 32, core.y + Math.sin(a) * 32, a, 4.1, 'l6bolt', { owner: b, w: 14, h: 38, silent: true });
          if (q && !q.dead) {
            Object.assign(q, { _thoWindLance: true, _th114Owner: b, _th114Born: b.t, _th114Life: 3.3, _rw117Angle: a, _weaponProof: true, _shootable: false, _noArsenal: true, _boss: true });
          }
        }
      }
    }
  }

  function drawCircularWindLaserAt(x, y, angle, len, widthScale, fade) {
    const fi = Math.floor(THO.clock * 22) % 4;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(angle - Math.PI / 2);

    // 1) Spinning HQ Circular Wind-Vortex Laser Beam tiles (rounded helical rings!)
    if (XART.rdy('thhq_wind_beam')) {
      const bIm = XART.get('thhq_wind_beam');
      const bw = Math.round(108 * widthScale * fade);
      const segH = 196;
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = clamp(fade, 0, 1);
      // Tile smoothly downward along the beam axis so there's zero stretch distortion
      const scrollY = (THO.clock * 540) % segH;
      for (let z = -22; z < len; z += segH - 34) {
        const fSeg = (fi + Math.floor((z + 40) / 140)) % 4;
        ctx.drawImage(bIm, fSeg * 128, 0, 128, 256, -bw / 2, z + scrollY * 0.12, bw, segH);
      }
    }

    // 2) Additive cyan-white inner core luminance glow
    ctx.globalCompositeOperation = 'lighter';
    const gw = 44 * widthScale * fade;
    const og = ctx.createLinearGradient(-gw / 2, 0, gw / 2, 0);
    og.addColorStop(0, 'rgba(40,200,255,0)');
    og.addColorStop(0.5, 'rgba(215,255,255,' + (0.55 * fade).toFixed(3) + ')');
    og.addColorStop(1, 'rgba(40,200,255,0)');
    ctx.fillStyle = og;
    ctx.fillRect(-gw / 2, 0, gw, len);

    // 3) HQ Circular Turbine Wind-Cannon Muzzle Ring anchored DEAD-CENTER at the source fan!
    if (XART.rdy('thhq_wind_muzzle')) {
      const mIm = XART.get('thhq_wind_muzzle');
      const ms = Math.round(108 * widthScale * (0.92 + 0.08 * Math.sin(THO.clock * 44)) * fade);
      ctx.globalCompositeOperation = 'source-over';
      ctx.save();
      ctx.rotate(THO.clock * 9.5);
      ctx.drawImage(mIm, fi * 128, 0, 128, 128, -ms / 2, -ms / 2, ms, ms);
      ctx.restore();
      // Hot white-cyan circular center flare
      ctx.globalCompositeOperation = 'lighter';
      const mg = ctx.createRadialGradient(0, 0, 2, 0, 0, ms * 0.48);
      mg.addColorStop(0, 'rgba(255,255,255,' + (0.95 * fade).toFixed(3) + ')');
      mg.addColorStop(0.5, 'rgba(110,245,255,' + (0.65 * fade).toFixed(3) + ')');
      mg.addColorStop(1, 'rgba(30,140,255,0)');
      ctx.fillStyle = mg;
      ctx.beginPath(); ctx.arc(0, 0, ms * 0.48, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawCoreOverloadBeam(b) {
    const S = thState(b);
    const OB = S.overloadBeam;
    if (!OB || b.dead || b._tc119?.flow) return;
    const core = fb112PartPoint(b, b._fb112.core);

    if (OB.phase === 'charge') {
      const u = clamp(OB.t / OB.warm, 0, 1);
      if (typeof combatWarningDraw === 'function') {
        combatWarningDraw(b, {
          x: core.x, y: core.y + 18,
          ex: core.x, ey: (typeof VH === 'number' ? VH : 640) + 80,
          width: lerp(70, 46, u), progress: u, fieldOnly: true
        });
      }
      // Spinning Circular Muzzle Vortex charging up over the Glass Core!
      if (XART.rdy('thhq_wind_muzzle')) {
        const mIm = XART.get('thhq_wind_muzzle');
        const fi = Math.floor(THO.clock * 22) % 4;
        const ms = lerp(34, 118, u);
        ctx.save();
        ctx.translate(Math.round(core.x), Math.round(core.y + 10));
        ctx.rotate(THO.clock * (6 + u * 14));
        ctx.globalAlpha = 0.45 + 0.55 * u;
        ctx.drawImage(mIm, fi * 128, 0, 128, 128, -ms / 2, -ms / 2, ms, ms);
        ctx.restore();
      }
      return;
    }

    const fade = OB.phase === 'fade' ? clamp(1 - OB.t / 0.25, 0, 1) : 1;
    drawCircularWindLaserAt(core.x, core.y + 12, OB.angle, 820, 1.05, fade);
  }

  // =========================================================================
  // 5. MAIN TICK: DYNAMIC STRAFING, TWIN CYCLONES & PHASE 2 OVERLOAD SCHEDULER
  // =========================================================================
  if (THO.base.tick) {
    fb112Tick = function(b, dt) {
      const out = THO.base.tick.apply(this, arguments);
      if (!isTH(b)) return out;
      const step = Math.min(0.05, Math.max(0, dt || 0));
      THO.clock += step;
      const S = thState(b);
      S.clock += step;
      S.lastFireHit = Math.max(0, S.lastFireHit - step);
      S.bannerT = Math.max(0, S.bannerT - step);
      S.podBurstT[0] = Math.max(0, S.podBurstT[0] - step);
      S.podBurstT[1] = Math.max(0, S.podBurstT[1] - step);

      if (b.dead) {
        S.overloadBeam = null;
        const qd = b._fb112 ? (b._fb112.death || 0) : 0;
        const C = b._tc119;
        if (C && C.cyclones) C.cyclones.length = 0;
        if (typeof th114State === 'function') {
          const ts = th114State(b);
          if (ts) { ts.marks.length = 0; ts.impacts.length = 0; ts.fields.length = 0; }
        }
        if (typeof tm115State === 'function') {
          const ms = tm115State(b);
          if (ms) ms.beams.length = 0;
        }
        // Cascading internal meltdown blasts while Thunderhead breaks apart (0..1.25s)
        if (qd < 1.25 && qd >= S.deathNextBlast) {
          S.deathNextBlast = qd + 0.16;
          if (typeof explode === 'function') {
            const rx = b.x + (Math.random() - 0.5) * 260;
            const ry = b.y + (Math.random() - 0.5) * 180;
            explode(rx, ry, 58 + Math.random() * 34, Math.random() < 0.35 ? 'blue' : 'orange');
          }
          if (typeof shake !== 'undefined') shake = Math.max(shake || 0, 6);
        }
        // Climax annihilation blast at 1.25s — after 1.32s Thunderhead is 100% VAPORIZED & GONE!
        if (qd >= 1.25 && !S.finalBlasted) {
          S.finalBlasted = true;
          if (typeof explode === 'function') {
            explode(b.x, b.y, 130, 'orange');
            explode(b.x - 105, b.y + 15, 96, 'red');
            explode(b.x + 105, b.y + 15, 96, 'red');
            explode(b.x, b.y - 35, 108, 'blue');
          }
          if (typeof spawnShockRing === 'function') {
            spawnShockRing(b.x, b.y, 270, 'blue');
            spawnShockRing(b.x, b.y, 200, 'orange');
          }
          if (typeof shake !== 'undefined') shake = Math.max(shake || 0, 14);
          try { Audio.SFX.expBoss?.(); } catch (_e) {}
        }
        if (qd >= 1.32) {
          if (!S.vanished) { S.vanished = true; THO.stat.deathVanished++; }
          // Clear any lingering native q.fx burst dots once Thunderhead is gone
          if (b._fb112 && qd > 1.75) b._fb112.fx.length = 0;
        }
        return out;
      }

      const q = b._fb112, C = b._tc119;
      if (!b.enter && !C.flow) {
        const strafeSpd = q.open ? 0.92 : 0.62;
        const ampX = q.open ? 84 : 62;
        S.strafePhase += step * strafeSpd;
        const rumble = (q.phase === 'warn' || S.overloadBeam) ? Math.sin(S.clock * 46) * 2.2 : 0;
        b.x = (typeof worldWidth === 'function' ? worldWidth() : 680) * 0.5 + Math.sin(S.strafePhase) * ampX + rumble;
      }

      if (S.depthTwinQueued) {
        S.depthTwinT -= step;
        if (S.depthTwinT <= 0) {
          S.depthTwinQueued = false;
          if (C.cyclones && typeof th114Core === 'function' && typeof targetShip === 'function') {
            const at = th114Core(b);
            const T = targetShip(at.x, at.y);
            const offX = T.x < (typeof worldWidth === 'function' ? worldWidth() : 680) * 0.5 ? 118 : -118;
            const end = {
              x: clamp(T.x + offX, (typeof camLeftX === 'function' ? camLeftX() : 0) + 95, (typeof camRightX === 'function' ? camRightX() : 680) - 95),
              y: Math.max((typeof VH === 'number' ? VH : 640) * 0.76, T.y)
            };
            C.cyclones.push({ t: 0, from: { ...at }, to: end, x: at.x, y: at.y, size: 0, hits: new Set() });
            THO.stat.depthTwins++;
            try { if (typeof Snd !== 'undefined' && Snd.play) Snd.play('overlordWind', 0.45); } catch (_e) {}
          }
        }
      }

      if (q.open && !C.flow && !b.enter) {
        if (S.overloadBeam) tickCoreOverloadBeam(b, step);
        else {
          S.overloadCd -= step;
          if (S.overloadCd <= 0 && q.phase !== 'warn') startCoreOverloadBeam(b);
        }
      } else {
        S.overloadBeam = null;
      }

      return out;
    };
  }

  // =========================================================================
  // 5B. SMART SOUTH-HUGGING ALLY AI DURING THUNDERHEAD (HUGS SOUTH + DODGES!)
  // =========================================================================
  if (THO.base.s6WingNavigate) {
    s6WingNavigate = function(q, W, dt) {
      if (typeof boss === 'undefined' || !isTH(boss) || boss.dead) {
        return THO.base.s6WingNavigate.apply(this, arguments);
      }
      THO.stat.smartAllyTicks++;
      const left = (typeof camLeftX === 'function' ? camLeftX() : 0) + 36;
      const right = (typeof camRightX === 'function' ? camRightX() : 680) - 36;
      const vh = typeof VH === 'number' ? VH : 640;
      const southTop = vh * 0.72;
      const southBot = vh - 42;
      const supply = (W.boxes || []).find(p => !p.dead && p.key === q.key);

      // Build list of live Thunderhead target modules (guns -> pods -> core)
      const fb = boss._fb112;
      const liveParts = fb ? fb.parts.filter(p => p.hp > 0) : [];
      const aimPool = liveParts.length ? liveParts : (fb && fb.core && fb.core.hp > 0 ? [fb.core] : []);
      if (aimPool.length) {
        const chosen = aimPool[q.slot % aimPool.length];
        const pt = fb112PartPoint(boss, chosen);
        q.target = { x: pt.x, y: pt.y, vx: 0, vy: 0, dead: false };
      } else {
        q.target = { x: boss.x, y: boss.y, vx: 0, vy: 0, dead: false };
      }

      // Collect ALL live Thunderhead hazards so allies actively weave around them!
      const beams = typeof tm115State === 'function' ? (tm115State(boss).beams || []) : [];
      const ts = typeof th114State === 'function' ? th114State(boss) : null;
      const C = boss._tc119;
      const S = thState(boss);
      const preferredY = clamp(southTop + 14 + (q.slot % 2) * 34 + Math.sin(q.t * 1.4 + q.slot * 1.7) * 14, southTop, southBot);

      function laneDanger(cx, cy) {
        let pen = 0;
        // 1) Active circular fan beams
        for (const B of beams) {
          if (B.part.hp <= 0) continue;
          const dx = Math.abs(cx - B.x);
          if (dx < 82) pen += (82 - dx) * 9.5;
        }
        // 2) Charging cannon warning lanes
        if (fb && fb.phase === 'warn') {
          for (const p of fb.parts) {
            if (p.type !== 'pressure' || p.hp <= 0) continue;
            const m = fb112Bore(boss, p);
            const dx = Math.abs(cx - m.x);
            if (dx < 70) pen += (70 - dx) * 4.5;
          }
        }
        // 3) Phase 2 Core Overload sweeping Mega Wind Beam
        if (S.overloadBeam) {
          const core = fb112PartPoint(boss, fb.core);
          const ang = S.overloadBeam.angle || Math.PI / 2;
          const rayX = core.x + Math.cos(ang) / Math.max(0.25, Math.sin(ang)) * Math.max(0, cy - core.y);
          const dx = Math.abs(cx - rayX);
          if (dx < 96) pen += (96 - dx) * 12;
        }
        // 4) Tornado / Tempest cyclone fields
        if (ts && ts.fields) {
          for (const f of ts.fields) {
            if (f.dead) continue;
            const d = Math.hypot(cx - f.x, (cy - f.y) * 0.7);
            if (d < 105) pen += (105 - d) * 8.0;
          }
        }
        // 5) Perspective Depth Cyclones rushing down
        if (C && C.cyclones) {
          for (const f of C.cyclones) {
            const d = Math.hypot(cx - f.x, (cy - f.y) * 0.65);
            if (d < 120) pen += (120 - d) * 9.0;
          }
        }
        // 6) Ground Lightning Retinas & Active Thunderstrikes
        if (ts) {
          for (const P of [...(ts.marks || []), ...(ts.impacts || [])]) {
            const d = Math.hypot(cx - P.x, cy - P.y);
            if (d < 85) pen += (85 - d) * 10.5;
          }
        }
        // 7) Incoming enemy Wind MG bullets & Wind Orbs
        for (const eb of eBullets) {
          if (eb.dead || eb.y > cy + 28) continue;
          const vy = Math.max(120, (eb.vy || 3) * 60);
          const dtHit = (cy - eb.y) / vy;
          if (dtHit >= -0.05 && dtHit < 0.58) {
            const px = eb.x + (eb.vx || 0) * 60 * Math.max(0, dtHit);
            const dx = Math.abs(cx - px);
            const rad = 32 + (eb.w || 12) * 0.45;
            if (dx < rad) pen += (rad - dx) * 7.5;
          }
        }
        // 8) Spread cleanly away from player & fellow wingmen
        for (const other of [...W.ships, player]) {
          if (!other || other === q || other.dead || other.phase === 'leave') continue;
          const d = Math.hypot(cx - other.x, cy - other.y);
          if (d < 64) pen += (64 - d) * 4.2;
        }
        return pen;
      }

      // Score 9 candidate south lanes and pick the smartest safe firing lane!
      let bestX = q.x, bestScore = Infinity;
      const curPen = laneDanger(q.x, q.y);
      const aimX = q.target ? q.target.x : (left + right) * 0.5;
      for (let i = 0; i < 9; i++) {
        const cx = lerp(left + 12, right - 12, i / 8);
        const hazard = laneDanger(cx, preferredY);
        const align = Math.abs(cx - aimX) * 0.22;
        const travel = Math.abs(cx - q.x) * 0.14;
        const total = hazard + align + travel;
        if (total < bestScore) { bestScore = total; bestX = cx; }
      }

      let tx = bestX;
      let ty = preferredY;
      // Only chase a supply box if it's safely in the lower half!
      if (supply && supply.y >= vh * 0.55) { tx = supply.x; ty = clamp(supply.y + (supply.open ? 0 : 48), southTop - 20, southBot); }

      // Trigger crisp barrel-roll evasion if caught inside imminent hazard!
      if (curPen > 260 && q.dodgeCd <= 0 && q.phase === 'fight') {
        q.evadeX = clamp(bestX, left, right);
        q.evadeY = clamp(preferredY + (q.slot % 2 ? 12 : -10), southTop, southBot);
        if (typeof ally27Dodge === 'function') {
          ally27Dodge(q, { x: q.x + (bestX < q.x ? 40 : -40), y: q.y - 20 }, left, right, southTop, southBot);
          q.evadeY = clamp(q.evadeY, southTop, southBot);
        } else {
          q.dodgeT = 0.36; q.dodgeCd = 1.6; q.dodgeMode = 'roll';
        }
      }
      if (q.dodgeT > 0) {
        tx = clamp(q.evadeX, left, right);
        ty = clamp(q.evadeY, southTop, southBot);
      }

      tx = clamp(tx, left, right);
      ty = clamp(ty, southTop, southBot);
      const dx = tx - q.x, dy = ty - q.y, dist = Math.hypot(dx, dy);
      const spd = q.dodgeT > 0 ? 520 : q.phase === 'arrive' ? 400 : 340;
      const v = Math.min(spd, dist * 4.2);
      const blend = Math.min(1, dt * (q.dodgeT > 0 ? 16 : 9));
      q.vx = (q.vx || 0) + (dx / Math.max(1, dist) * v - (q.vx || 0)) * blend;
      q.vy = (q.vy || 0) + (dy / Math.max(1, dist) * v - (q.vy || 0)) * blend;
      q.x = clamp(q.x + q.vx * dt, left, right);
      q.y += q.vy * dt;
      if (q.phase === 'fight') q.y = clamp(q.y, southTop - 12, southBot);
      return supply;
    };
  }

  // =========================================================================
  // 6. CIRCULAR FAN WIND CANNON BEAMS & STRICT CANNON/TURRET FOV WARNINGS
  // =========================================================================
  if (THO.base.tm115DrawBeams) {
    tm115DrawBeams = function(b) {
      if (!isTH(b)) return THO.base.tm115DrawBeams.apply(this, arguments);
      const beams = typeof tm115State === 'function' ? tm115State(b).beams : [];
      if (!beams.length) return;
      for (const B of beams) {
        if (B.part.hp <= 0) continue;
        const fade = B.recovery ? clamp(1 - B.tail / 0.25, 0, 1) : clamp(B.age / 0.20, 0, 1);
        const at = fb112Bore(b, B.part);
        // Properly anchored DEAD-CENTER inside the circular spinning turbine fan!
        drawCircularWindLaserAt(at.x, at.y, Math.PI / 2, 740, 0.96, fade);
        THO.stat.circularWindBeams++;
      }
    };
  }

  // FOV warnings come STRICTLY from the live Storm Cannons (fan mouths) & Twin Wind MG Turrets —
  // NEVER out of the center yellow bar of the closed glass reactor chamber!
  if (THO.base.tm115Warnings) {
    tm115Warnings = function(b) {
      if (!isTH(b)) return THO.base.tm115Warnings.apply(this, arguments);
      const q = b._fb112;
      if (q.phase !== 'warn') return;
      const warm = typeof TM115 !== 'undefined' ? TM115.beamWarm : 1.7;
      const coreWarm = q.attack === 'storm-tempest' ? 2.8 : q.attack === 'storm-thunder' ? 1.9 : 1.6;
      const progress = clamp((q.t - (q.dur - coreWarm)) / coreWarm, 0, 1);
      const livePods = q.parts.filter(p => p.type === 'pressure' && p.hp > 0);

      // 1) Cannon Fan-Mouth FOV cones during wind beam wind-up!
      if (q.t < warm && typeof combatWarningDraw === 'function') {
        for (const p of livePods) {
          const m = fb112Bore(b, p);
          combatWarningDraw(p, { x: m.x, y: m.y, ex: m.x, ey: (typeof VH === 'number' ? VH : 640) + 100, width: 92, progress: q.t / warm, fieldOnly: true });
        }
      }

      // 2) Cannon Fan-Mouth FOV cones for Tornado / Cyclone barrages (originating from the cannons, NOT center glass bar!)
      if (progress > 0 && typeof combatWarningDraw === 'function') {
        if (q.attack === 'storm-tornado') {
          for (const p of livePods) {
            const m = fb112Bore(b, p);
            combatWarningDraw(p, { x: m.x, y: m.y, ex: m.x + (p.index === 0 ? 50 : -50), ey: (typeof VH === 'number' ? VH : 640) + 50, width: 72, progress, fieldOnly: true });
          }
        } else if (q.attack === 'storm-cyclone') {
          // Route cyclone volley warnings from the two live cannon fan mouths (never the center glass bar!)
          if (livePods.length > 0) {
            for (const p of livePods) {
              const m = fb112Bore(b, p);
              const spread = p.index === 0 ? -0.22 : 0.22;
              combatWarningDraw(p, { x: m.x, y: m.y, ex: m.x + Math.sin(spread) * 600, ey: m.y + Math.cos(spread) * 600, width: 54, progress, fieldOnly: true });
            }
          }
          THO.stat.centerFovBlocked++;
        } else if (q.attack === 'storm-tempest') {
          // Suppress false center-bar FOV cone while cannons/turrets are intact!
          THO.stat.centerFovBlocked++;
        }
      }
    };
  }

  // Crisp Twin Wind MG Turret FOV warnings during aim AND active twin-MG burst firing!
  if (THO.base.tc119GunWarnings) {
    tc119GunWarnings = function(b) {
      if (!isTH(b)) return THO.base.tc119GunWarnings.apply(this, arguments);
      const C = b._tc119;
      if (C.flow || (C.gunPhase !== 'aim' && C.gunPhase !== 'fire')) return;
      for (const p of b._fb112.parts) {
        if (p.type !== 'gun' || p.hp <= 0 || !p._tc119Lock) continue;
        if (C.gunPhase === 'aim') {
          if (typeof fb112Warn === 'function') fb112Warn(b, p, p.angle, C.gunT, 0.92, 24);
          if (typeof th114Retina === 'function') th114Retina({ x: p._tc119Lock.x, y: p._tc119Lock.y, age: C.gunT, warm: 0.92 });
        } else if (C.gunPhase === 'fire' && C.gunT < 0.72) {
          // Keep clean barrel-anchored firing FOV cone visible as the twin wind MG fires!
          const m = fb112Bore(b, p);
          const a = fb112Angle(p.angle);
          const fade = clamp(1 - C.gunT / 0.72, 0.25, 1);
          if (typeof combatWarningDraw === 'function') {
            combatWarningDraw(p, {
              x: m.x, y: m.y,
              ex: m.x + Math.cos(a) * 640,
              ey: m.y + Math.sin(a) * 640,
              width: 24, progress: 0.65 * fade, fieldOnly: true
            });
          }
        }
      }
    };
  }

  // =========================================================================
  // 7. INTACT BATTLE-DAMAGED & SMOKING/BURNING COMPRESSORS + PIXEL-EXTRACTED
  //    GLOW + HQ SMOKE/FIRE PLUMES + ZERO TURRET/SECTION HEALTH BARS!
  // =========================================================================
  function drawHQSmokeFirePlume(x, y, scale, phaseOffset, alpha) {
    if (!XART.rdy('thhq_smoke_fire')) return false;
    const im = XART.get('thhq_smoke_fire');
    const fi = Math.floor(THO.clock * 12 + phaseOffset) % 8;
    const w = Math.round(92 * scale), h = Math.round(115 * scale);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha *= (alpha == null ? 0.96 : alpha);
    // Anchor bottom fire base cleanly onto the damaged cannon/turret socket!
    ctx.drawImage(im, fi * 128, 0, 128, 160, Math.round(x - w / 2), Math.round(y - h * 0.84), w, h);
    ctx.restore();
    THO.stat.smokeFirePlumes++;
    return true;
  }

  // HQ 8-Frame Spinning Circular Ring of Blazing Fire for destroyed/damaged fans & circular cannons/turrets!
  function drawHQCircularFireRing(x, y, size, phaseOffset, alpha, spinDir) {
    if (!XART.rdy('thhq_circular_fire')) return false;
    const im = XART.get('thhq_circular_fire');
    const fi = Math.floor(THO.clock * 16 + phaseOffset) % 8;
    const sz = Math.round(size);
    const rot = THO.clock * 1.4 * (spinDir || 1);
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.globalAlpha *= (alpha == null ? 1 : alpha);
    // Warm circular ember aura inside/around the burning turbine socket
    ctx.globalCompositeOperation = 'lighter';
    const rg = ctx.createRadialGradient(0, 0, sz * 0.14, 0, 0, sz * 0.56);
    rg.addColorStop(0, 'rgba(255, 130, 30, 0.20)');
    rg.addColorStop(0.58, 'rgba(255, 165, 45, 0.52)');
    rg.addColorStop(1, 'rgba(220, 45, 0, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(0, 0, sz * 0.56, 0, Math.PI * 2); ctx.fill();
    // Crisp 16-bit swirling circular fire ring!
    ctx.rotate(rot);
    ctx.globalCompositeOperation = 'source-over';
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(im, fi * 128, 0, 128, 128, Math.round(-sz / 2), Math.round(-sz / 2), sz, sz);
    // Additive white-gold flame highlight pulse
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha *= 0.42;
    ctx.drawImage(im, fi * 128, 0, 128, 128, Math.round(-sz / 2), Math.round(-sz / 2), sz, sz);
    ctx.restore();
    THO.stat.circularFireRings++;
    return true;
  }

  if (THO.base.stormThunder) {
    stormThunder = function(b, charge) {
      if (!isTH(b)) return THO.base.stormThunder.apply(this, arguments);
      const q = b._fb112, C = b._tc119, S = thState(b);
      // ONCE THUNDERHEAD'S CLIMAX BLAST DETONATES (q.death >= 1.32s), HE IS 100% GONE — NEVER STILL SITTING THERE!
      if (b.dead && q.death >= 1.32) return;

      const deathU = b.dead ? clamp(q.death / 1.32, 0, 1) : 0;
      const deathScale = b.dead ? lerp(1.0, 0.84, deathU * deathU) : 1.0;
      const deathAlpha = b.dead ? clamp(1 - Math.max(0, (deathU - 0.72) / 0.28), 0, 1) : 1.0;
      const shakeX = b.dead ? Math.sin(q.death * 95) * (4 + deathU * 6) : 0;
      const shakeY = b.dead ? Math.cos(q.death * 78) * (2.5 + deathU * 4) : 0;

      ctx.save();
      if (b.dead) {
        ctx.globalAlpha *= deathAlpha;
        ctx.translate(shakeX, shakeY);
      }

      const k = (typeof tc119Scale === 'function' ? tc119Scale(b) : 1) * deathScale;
      const dir = typeof fb112Dir === 'function' ? fb112Dir(q.heading, 16) : 0;
      const step = Math.floor(C.clock * 24);
      const core = fb112PartPoint(b, q.core);
      const isFire = S.lastFireHit > 0;
      const hitCol = isFire ? '#ff4422' : '#dff8ff';
      const hitMaxA = isFire ? 0.62 : 0.36;

      // 1) Rear Jet Thrusters (native)
      if (!b.dead && typeof stormMounts !== 'undefined') {
        for (const m of stormMounts) {
          if (m.bank === 'thunder-jet') {
            const at = fb112Point(b, stormPartPoint([m.xy[0], m.xy[1] - 58]));
            stormBlit(m.bank, 16 * ((step + m.phase) % 16) + dir, at.x, at.y, k);
          }
        }
      }

      // 2) Main Central Hull + Vivid Amber Lights & Blue Metal Thruster / Side-Box Glow!
      stormBlit('thunder', dir, b.x, b.y, k);
      const amberPulse = 0.78 + 0.22 * Math.sin(S.clock * 7.2);
      const bluePulse = 0.82 + 0.18 * Math.sin(S.clock * 11.5) + charge * 0.25;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      // Pass A: All amber/yellow indicator lights, spine ladder, turret ring LEDs + blue ports
      if (blit16('thhq_hull_glow', dir, b.x, b.y, 660, 660, k, clamp(amberPulse, 0.55, 1.0))) THO.stat.glowPasses++;
      if (charge > 0.08 || q.open) {
        blit16('thhq_hull_glow', dir, b.x, b.y, 660, 660, k, clamp(0.35 + charge * 0.55, 0.2, 0.85));
      }
      // Pass B: Dedicated vivid electric-blue glow on ALL 4 top blue metal thruster domes & blue side boxes!
      if (blit16('thhq_blue_metal_glow', dir, b.x, b.y, 660, 660, k, clamp(bluePulse, 0.65, 1.0))) THO.stat.blueMetalGlowPasses++;
      // Extra radiant electric bloom on top blue thruster metal domes & blue side armor boxes!
      blit16('thhq_blue_metal_glow', dir, b.x, b.y, 660, 660, k, clamp(0.45 + 0.35 * Math.sin(S.clock * 15) + charge * 0.3, 0.3, 0.9));
      ctx.restore();

      // 3) Central Glass Storm Reactor — 3-Stage GPT Modular Destruction + Living Core Light + Non-Blinding Hit Rim
      const coreRatio = clamp((q.core ? q.core.hp : b.hp) / Math.max(1, (q.core ? q.core.maxhp : b.maxhp) || 1), 0, 1);
      let reactBodyKey = null, reactGlowKey = 'thhq_react_glow';
      if (b.hp <= 0 || (q.core && q.core.hp <= 0) || C.di) {
        reactBodyKey = 'thhq_react_wreck';
        reactGlowKey = 'thhq_react_wreck_g';
      } else if (q.open && coreRatio <= 0.48) {
        reactBodyKey = 'thhq_react_cracked';
        reactGlowKey = 'thhq_react_cracked_g';
      } else if (q.open) {
        reactBodyKey = 'thhq_react_exposed';
        reactGlowKey = 'thhq_react_exposed_g';
      }
      if (!reactBodyKey || !blit16(reactBodyKey, dir, core.x, core.y, 288, 288, k, 1)) {
        stormBlit('reactor', dir, core.x, core.y, k);
      }
      if (b.hp > 0 && !C.di) {
        stormBlit('core-light', 16 * (THS114.reduced ? 0 : step % 16) + dir, core.x, core.y, k, null, 0.72 + 0.22 * charge);
      }
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const reactA = q.open ? (0.82 + 0.18 * Math.sin(S.clock * 18)) : (0.62 + 0.32 * charge + 0.16 * Math.sin(S.clock * 8));
      if (!blit16(reactGlowKey, dir, core.x, core.y, 288, 288, k, clamp(reactA, 0.45, 1.0))) {
        if (blit16('thhq_react_glow', dir, core.x, core.y, 288, 288, k, clamp(reactA, 0.45, 1.0))) THO.stat.glowPasses++;
      } else {
        THO.stat.glowPasses++;
      }
      if (q.open && b.hp > 0) blit16(reactGlowKey, dir, core.x, core.y, 288, 288, k, 0.44);
      ctx.restore();
      if (q.open && coreRatio <= 0.48 && b.hp > 0 && !C.di) {
        drawHQSmokeFirePlume(core.x, core.y - 10, 0.62 * k, 7.4, 0.78);
      }
      if (q.open && q.core.flash > 0) {
        stormBlit('reactor', dir, core.x, core.y, k, hitCol, Math.min(hitMaxA, q.core.flash * 4.5));
        THO.stat.flashesSoftened++;
      }

      // 4) Left & Right Storm Cannon Compressor Pods (INTACT -> DAMAGED -> SMOKING BURNING WRECK — NEVER DISAPPEAR!)
      //    AND 4 Gun Batteries (with circular cyan muzzle ring flashes & smoke/fire when destroyed!)
      for (const p of q.parts) {
        const m = fb112PartPoint(b, p);
        if (p.type === 'pressure') {
          const at = fb112Bore(b, p);
          const isR = !!p.index;
          if (p.hp <= 0) {
            // DESTROYED CANNON POD STAYS ATTACHED AS CHARRED BATTLE-SCARRED WRECK + ANIMATED MOLTEN CRACKS + CIRCULAR FIRE!
            const wrkKey = isR ? 'thhq_comp_r_wreck' : 'thhq_comp_l_wreck';
            if (!blit16(wrkKey, dir, m.x, m.y, 384, 384, k, 1)) {
              stormBlit(isR ? 'compressor-R' : 'compressor-L', dir, m.x, m.y, k);
            }
            // Living animated molten embers & cracks pulsing & flickering across the GPT ruptured compressor hull!
            const crackPulse = 0.55 + 0.45 * Math.sin(S.clock * 12.5 + p.index * 2.4);
            const crackSpike = Math.sin(S.clock * 31 + p.index * 5) > 0.72 ? 0.45 : 0;
            const wrkEmbKey = isR ? 'thhq_comp_r_wrk_emb' : 'thhq_comp_l_wrk_emb';
            const wrkCracksKey = isR ? 'thhq_comp_r_wrk_cracks' : 'thhq_comp_l_wrk_cracks';
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            if (blit16(wrkEmbKey, dir, m.x, m.y, 384, 384, k, clamp(crackPulse + crackSpike, 0.38, 1.0)) ||
                blit16(wrkCracksKey, dir, m.x, m.y, 384, 384, k, clamp(crackPulse + crackSpike, 0.35, 1.0))) {
              THO.stat.animatedCracks++;
            }
            if (crackSpike > 0) blit16(wrkEmbKey, dir, m.x, m.y, 384, 384, k, 0.55);
            ctx.restore();

            if (XART.rdy('thhq_fan_wreck')) {
              const fIm = XART.get('thhq_fan_wreck');
              const fs = 96 * k;
              ctx.save(); ctx.imageSmoothingEnabled = false;
              ctx.drawImage(fIm, Math.round(at.x - fs / 2), Math.round(at.y - fs / 2), fs, fs);
              // Animated glowing molten cracks inside the stopped turbine fan!
              if (XART.rdy('thhq_fan_wrk_cracks')) {
                ctx.globalCompositeOperation = 'lighter';
                ctx.globalAlpha = clamp(0.60 + 0.40 * Math.sin(S.clock * 16 + p.index * 1.9), 0.35, 1.0);
                ctx.drawImage(XART.get('thhq_fan_wrk_cracks'), Math.round(at.x - fs / 2), Math.round(at.y - fs / 2), fs, fs);
                THO.stat.animatedCracks++;
              }
              ctx.restore();
            }

            // CIRCULAR RING OF BLAZING FIRE locked DEAD-CENTER inside the destroyed circular fan & cannon mouth!
            if (!C.di) {
              drawHQCircularFireRing(at.x, at.y, 114 * k, p.index * 3.7, 0.98, isR ? -1 : 1);
              // Billowing charcoal smoke + flame rising out of the cracked upper pod & burning circular fan!
              drawHQSmokeFirePlume(m.x + (isR ? -6 : 6), m.y - 18, 0.92 * k, p.index * 3.2, 0.92);
              drawHQSmokeFirePlume(at.x, at.y - 8, 0.72 * k, p.index * 3.2 + 4.1, 0.85);
              // Occasional crackling blue short-circuit spark jumping along the molten cracks
              if (Math.random() < 0.10 && typeof spark === 'function') {
                spark(m.x + (Math.random() - 0.5) * 38, m.y + (Math.random() - 0.5) * 44, '#8df8ff', 1);
              }
            }
            THO.stat.wreckPodsDrawn++;
          } else {
            // LIVE CANNON POD: intact (>55%), GPT damaged (25%..55%), or GPT breached (<=25%)!
            const ratio = p.hp / Math.max(1, p.maxhp);
            const brcKey = isR ? 'thhq_comp_r_brc' : 'thhq_comp_l_brc';
            const brcEmbKey = isR ? 'thhq_comp_r_brc_emb' : 'thhq_comp_l_brc_emb';
            const dmgKey = isR ? 'thhq_comp_r_dmg' : 'thhq_comp_l_dmg';
            const dmgEmbKey = isR ? 'thhq_comp_r_dmg_emb' : 'thhq_comp_l_dmg_emb';
            if (ratio <= 0.28 && XART.rdy(brcKey)) {
              blit16(brcKey, dir, m.x, m.y, 384, 384, k, 1);
              const cp = 0.55 + 0.45 * Math.sin(S.clock * 14 + p.index * 2.1);
              ctx.save();
              ctx.globalCompositeOperation = 'lighter';
              if (blit16(brcEmbKey, dir, m.x, m.y, 384, 384, k, clamp(cp, 0.35, 1.0))) THO.stat.animatedCracks++;
              ctx.restore();
            } else if (ratio <= 0.55 && XART.rdy(dmgKey)) {
              blit16(dmgKey, dir, m.x, m.y, 384, 384, k, 1);
              const dmgCracksKey = isR ? 'thhq_comp_r_dmg_cracks' : 'thhq_comp_l_dmg_cracks';
              const cp = 0.48 + 0.52 * Math.sin(S.clock * 11 + p.index * 2.1);
              ctx.save();
              ctx.globalCompositeOperation = 'lighter';
              if (blit16(dmgEmbKey, dir, m.x, m.y, 384, 384, k, clamp(cp, 0.3, 1.0)) ||
                  blit16(dmgCracksKey, dir, m.x, m.y, 384, 384, k, clamp(cp, 0.3, 1.0))) THO.stat.animatedCracks++;
              ctx.restore();
            } else {
              stormBlit(isR ? 'compressor-R' : 'compressor-L', dir, m.x, m.y, k);
            }
            // Pixel-extracted glowing amber vent grilles & blue armor highlights on the cannon pod!
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const gKey = isR ? 'thhq_comp_r_glow' : 'thhq_comp_l_glow';
            const podGlow = 0.74 + 0.26 * Math.sin(S.clock * 9.5 + p.index) + charge * 0.30;
            if (blit16(gKey, dir, m.x, m.y, 384, 384, k, clamp(podGlow, 0.55, 1.0))) {
              THO.stat.glowPasses++;
            }
            if (charge > 0.1) blit16(gKey, dir, m.x, m.y, 384, 384, k, clamp(charge * 0.65, 0.15, 0.7));
            ctx.restore();

            // Spinning Turbine Fan
            const fi = ((p.index ? -step : step) + dir * 2 + 32) & 31;
            stormBlit('fan', fi, at.x, at.y, k);

            // Soft non-blinding translucent hit flash
            if (p.flash > 0) {
              stormBlit(isR ? 'compressor-R' : 'compressor-L', dir, m.x, m.y, k, hitCol, Math.min(hitMaxA * 0.88, p.flash * 4.2));
              stormBlit('fan', fi, at.x, at.y, k, hitCol, Math.min(hitMaxA * 0.88, p.flash * 4.2));
              THO.stat.flashesSoftened++;
            }

            // Battle-damaged pod licks with a flickering circular fire rim inside the fan + warning smoke!
            if (ratio <= 0.55 && !C.di) {
              drawHQCircularFireRing(at.x, at.y, 82 * k, p.index * 2.5, 0.58, isR ? -1 : 1);
              drawHQSmokeFirePlume(m.x, m.y - 12, 0.54 * k, p.index * 2.1, 0.68);
            }

            // Circular Turbine Charge Vortex Ring + Electric Power Conduit from Glass Reactor!
            if (charge > 0.08 && !C.di) {
              const pulse = 0.65 + 0.35 * Math.sin(S.clock * 30 + p.index * 2);
              if (XART.rdy('thhq_wind_muzzle')) {
                const mIm = XART.get('thhq_wind_muzzle');
                const mf = Math.floor(S.clock * 22) % 4;
                const ms = lerp(38, 92, charge) * k;
                ctx.save();
                ctx.translate(Math.round(at.x), Math.round(at.y));
                ctx.rotate(S.clock * (p.index ? -12 : 12));
                ctx.globalAlpha = clamp(charge * 0.85 * pulse, 0, 0.92);
                ctx.drawImage(mIm, mf * 128, 0, 128, 128, -ms / 2, -ms / 2, ms, ms);
                ctx.restore();
              }
              drawLightningConduit(core.x + (isR ? 46 : -46) * k, core.y, at.x, at.y - 12 * k, 0.72 * charge * pulse, 2.4);
            }
          }
        } else {
          // GUN BATTERY (4 turrets) — ZERO turret HP bars! Circular ring of fire on destroyed turret sockets!
          if (p.hp <= 0) {
            stormBlit('battery', 7 * 32 + fb112Dir(p.angle), m.x, m.y, k);
            if (!C.di) {
              drawHQCircularFireRing(m.x, m.y, 70 * k, p.index * 2.3, 0.92, p.index % 2 ? -1 : 1);
              drawHQSmokeFirePlume(m.x, m.y - 6, 0.50 * k, p.index * 1.9, 0.82);
            }
          } else {
            const a = fb112Angle(p.angle), side = (p._tc119Side || 1) * 7 * k;
            stormBlit('battery', stormBattery(p) * 32 + fb112Dir(p.angle), m.x, m.y, k);
            // Soft non-blinding translucent hit flash
            if (p.flash > 0) {
              stormBlit('battery', stormBattery(p) * 32 + fb112Dir(p.angle), m.x, m.y, k, hitCol, Math.min(hitMaxA, p.flash * 4.5));
              THO.stat.flashesSoftened++;
            }
            // Living breech amber-cyan glow + glowing twin barrel tips on every active Twin Wind MG Turret!
            if (!C.di) {
              const gp = 0.55 + 0.45 * Math.sin(S.clock * 12 + p.index * 1.4);
              const z = fb112Bore(b, p);
              ctx.save();
              ctx.globalCompositeOperation = 'lighter';
              // Warm breech indicator light
              const bg = ctx.createRadialGradient(m.x, m.y, 1, m.x, m.y, 14 * k);
              bg.addColorStop(0, 'rgba(255, 205, 70,' + (0.55 * gp).toFixed(3) + ')');
              bg.addColorStop(0.55, 'rgba(110, 245, 235,' + (0.28 * gp).toFixed(3) + ')');
              bg.addColorStop(1, 'rgba(30, 140, 255, 0)');
              ctx.fillStyle = bg;
              ctx.beginPath(); ctx.arc(m.x, m.y, 14 * k, 0, Math.PI * 2); ctx.fill();
              // Glowing cyan-mint wind emitters on BOTH twin barrel tips!
              const tipA = p._tc119Target ? (0.72 * gp) : (0.38 * gp);
              for (const sgn of [-1, 1]) {
                const tx = z.x - Math.sin(a) * sgn * 7 * k;
                const ty = z.y + Math.cos(a) * sgn * 7 * k;
                const tg = ctx.createRadialGradient(tx, ty, 0.5, tx, ty, 7.5 * k);
                tg.addColorStop(0, 'rgba(225, 255, 252,' + tipA.toFixed(3) + ')');
                tg.addColorStop(0.55, 'rgba(70, 235, 225,' + (tipA * 0.65).toFixed(3) + ')');
                tg.addColorStop(1, 'rgba(20, 160, 210, 0)');
                ctx.fillStyle = tg;
                ctx.beginPath(); ctx.arc(tx, ty, 7.5 * k, 0, Math.PI * 2); ctx.fill();
              }
              ctx.restore();
            }
            // Proper Directional Wind-Palette Machine Gun Muzzle Flash anchored dead-center on the firing twin barrel!
            if (p._tc119Muzzle > 0 && XART.rdy('thhq_wind_mg_muzzle')) {
              const z = fb112Bore(b, p);
              const mx = z.x - Math.sin(a) * side, my = z.y + Math.cos(a) * side;
              const mIm = XART.get('thhq_wind_mg_muzzle');
              const fi = clamp(Math.floor((1 - p._tc119Muzzle / 0.09) * 4), 0, 3);
              const ms = 42 * k;
              ctx.save();
              ctx.imageSmoothingEnabled = false;
              ctx.translate(Math.round(mx), Math.round(my));
              ctx.rotate(a - Math.PI / 2);
              // Bright seafoam-wind muzzle flare glow at barrel mouth
              ctx.globalCompositeOperation = 'lighter';
              const fg = ctx.createRadialGradient(0, 4 * k, 1, 0, 4 * k, 16 * k);
              fg.addColorStop(0, 'rgba(235, 255, 252, 0.88)');
              fg.addColorStop(0.5, 'rgba(85, 242, 228, 0.45)');
              fg.addColorStop(1, 'rgba(25, 180, 215, 0)');
              ctx.fillStyle = fg;
              ctx.beginPath(); ctx.arc(0, 4 * k, 16 * k, 0, Math.PI * 2); ctx.fill();
              // Crisp 16-bit directional MG muzzle flash shooting straight along barrel angle!
              ctx.globalCompositeOperation = 'source-over';
              ctx.drawImage(mIm, fi * 96, 0, 96, 96, Math.round(-ms / 2), Math.round(-ms * 0.14), Math.round(ms), Math.round(ms));
              ctx.restore();
              THO.stat.turretWindMGMuzzles++;
            }
          }
        }
      }

      // 5) Central Reactor Living Energy Aura (intense cyan-gold in Phase 2 STORM OVERLOAD!)
      if (!b.dead && !C.di) {
        const pulse = 0.55 + 0.45 * Math.sin(S.clock * (q.open ? 18 : 7));
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const rad = (q.open ? 96 : 60) * k;
        const cg = ctx.createRadialGradient(core.x, core.y, 4, core.x, core.y, rad);
        if (q.open) {
          cg.addColorStop(0, 'rgba(255,255,235,' + (0.68 * pulse).toFixed(3) + ')');
          cg.addColorStop(0.45, 'rgba(95,248,255,' + (0.48 * pulse).toFixed(3) + ')');
          cg.addColorStop(0.8, 'rgba(255,205,65,' + (0.22 * pulse).toFixed(3) + ')');
          cg.addColorStop(1, 'rgba(40,140,255,0)');
        } else {
          cg.addColorStop(0, 'rgba(140,245,255,' + (0.34 * pulse).toFixed(3) + ')');
          cg.addColorStop(0.6, 'rgba(40,175,255,' + (0.16 * pulse).toFixed(3) + ')');
          cg.addColorStop(1, 'rgba(20,90,255,0)');
        }
        ctx.fillStyle = cg;
        ctx.beginPath(); ctx.arc(core.x, core.y, rad, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      // White-hot meltdown flash right before final disappearance on death!
      if (b.dead && deathU > 0.35) {
        const mf = clamp((deathU - 0.35) / 0.65, 0, 1);
        stormBlit('thunder', dir, b.x, b.y, k, '#ffeed8', mf * 0.78);
      }
      ctx.restore();
    };
  }

  // Override fb112Draw so depth cyclones (C.cyclones) scale-out & animate dramatically toward us,
  // ground lightning impacts (S.impacts) render as our HQ 6-Frame Sky-to-Ground Thunderstrike Pillars,
  // plus Phase 2 Circular Mega Wind Cannon Beam & CORE EXPOSED! banner!
  if (THO.base.draw) {
    fb112Draw = function(b) {
      if (!isTH(b)) return THO.base.draw.apply(this, arguments);
      const C = b._tc119;
      const TS = typeof th114State === 'function' ? th114State(b) : null;
      // Temporarily stash C.cyclones AND TS.impacts so native draw doesn't paint old flat disks or weak lightning bolts!
      const savedCyclones = (C && C.cyclones && (XART.rdy('thhq_cyclone_anim') || XART.rdy('thhq_cyclone'))) ? C.cyclones : null;
      const savedImpacts = (TS && TS.impacts && TS.impacts.length && XART.rdy('thhq_thunderstrike')) ? TS.impacts : null;
      if (savedCyclones) C.cyclones = [];
      if (savedImpacts) TS.impacts = [];
      let out;
      try { out = THO.base.draw.apply(this, arguments); }
      finally {
        if (savedCyclones) C.cyclones = savedCyclones;
        if (savedImpacts) TS.impacts = savedImpacts;
      }

      if (!b.dead) {
        // 1) HQ 6-Frame Sky-to-Ground Thunderstrike Lightning Pillars & Electric Crater Shatter!
        if (savedImpacts && savedImpacts.length) {
          for (const P of savedImpacts) drawHQThunderstrike(P);
        }
        // 2) Depth Cyclones coming in at us: dramatic animated spinning & exponential perspective scale-out!
        if (savedCyclones && savedCyclones.length) {
          for (const f of savedCyclones) {
            const u = clamp(f.t / 2.7, 0, 1);
            const post = Math.max(0, f.t - 2.7);
            const sc = lerp(0.22, 2.38, Math.pow(u, 1.32)) + post * 0.45;
            const fade = clamp(f.t / 0.18, 0, 1);
            drawHQCycloneFunnel(f.x, f.y, sc, f.t, fade, true);
            if (u > 0.55 && typeof shake !== 'undefined') shake = Math.max(shake || 0, 2.2 * u);
          }
        }
        drawCoreOverloadBeam(b);

        const S = thState(b);
        if (S.bannerT > 0 && S.bannerText) {
          const elapsed = 3.2 - S.bannerT;
          const chars = Math.min(S.bannerText.length, Math.floor(elapsed * 26) + 1);
          const shown = S.bannerText.slice(0, chars);
          const fade = S.bannerT < 0.55 ? clamp(S.bannerT / 0.55, 0, 1) : 1;
          const cx = (typeof camLeftX === 'function' && typeof camRightX === 'function') ? (camLeftX() + camRightX()) * 0.5 : 340;
          const cy = (typeof PLAY !== 'undefined' ? PLAY.y : 0) + 332;
          ctx.save();
          ctx.globalAlpha = fade;
          ctx.font = '900 22px "Orbitron", "Arial Black", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.lineWidth = 5;
          ctx.strokeStyle = 'rgba(4, 10, 26, 0.92)';
          ctx.strokeText(shown, cx, cy);
          ctx.fillStyle = (Math.floor(S.clock * 14) % 2 === 0) ? '#8ef8ff' : '#ffe47a';
          ctx.fillText(shown, cx, cy);
          ctx.restore();
        }
      }
      return out;
    };
  }

  window.__BOF_THUNDERHEAD_OVERHAUL_1220 = THO;
})();
