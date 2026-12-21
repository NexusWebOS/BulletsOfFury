'use strict';
/* ============================================================================
   STAGE 5 — HQ 16-BIT SKY-TO-SPACE ASCENT, JAGGED LIGHTNING TRANSFORM,
             SPACE WEAPON CLEANUP & ECLIPSE BOMBER 16-BIT OVERHAUL (1220 v2)
   - Preloads sky-to-space ascent strip + clouds immediately so flat blue sky
     & wrong default Yuri jet never flash on frame 0.
   - Crisp 16-bit pixel-snapped fractal jagged lightning + branching forks
     during Spaceship Transformation.
   - Disables Volley Missiles (slot 2) & Plasma Cannons (slot 4) AND all
     Volley/Plasma/Missile pickups in Space (Stages 5 & 9).
   - Upgrades ALL Stage 5 enemy laser bolts & beams to 16-bit pixel art
     (bolt_alien_16.png & beam_violet_16.png) with rounded emitter caps —
     ZERO flat square cut-off purple blocks!
   - Full 16-Bit Eclipse Bomber Miniboss Overhaul:
       * Always-on animated 16-bit blue engine thrusters on live engines
       * Hull stays facing NORTH cleanly on-screen (never clipped/upside-down)
       * Modular wing laser cannons visibly rotate 180 deg (8 <-> 0) to fire
         16-bit crimson laser beams downward when North, and upward when he
         brakes South behind us!
       * 16-bit retro-airbrake flames & triple chevron warning arrows
       * True per-module hit flashes + progressive 16-bit battle smoke plumes
       * Once BOTH laser cannons are destroyed: NO magic lasers — switches to
         16-bit Crimson Seeker Missiles, Plasma Bomb Carpets & Burning Dive Ram!
   Kill switch: window.S5AB_OFF = 1
   ============================================================================ */
(function () {
  if (window.__BOF_STAGE5_ASCENT_BOMBER_1220) return;

  const HQ_DIR = 'assets/game/levels/stage_05/hq_overhaul/';
  const HQ_MAP = {
    s5ab_sky:        'ascent_sky_strip.png',
    s5ab_cloud_0:    'cloud_cumulus.png',
    s5ab_cloud_1:    'cloud_ridge.png',
    s5ab_cloud_2:    'cloud_streaks.png',
    s5ab_cloud_3:    'cloud_cirrus_ice.png',
    s5ab_vortex:     'fx_fusion_vortex.png',
    s5ab_mach:       'fx_mach_cone.png',
    s5ab_red_core:   'fx_crimson_core.png',
    s5ab_red_muzzle: 'fx_crimson_muzzle.png',
    s5ab_beam_red:   'beam_crimson_16.png',
    s5ab_beam_vio:   'beam_violet_16.png',
    s5ab_bolt_alien: 'bolt_alien_16.png',
    s5ab_thruster:   'thruster_blue_16.png',
    s5ab_airbrake:   'airbrake_flame_16.png',
    s5ab_chevron:    'warn_chevron_16.png',
    s5ab_smoke:      'smoke_puff_16.png',
    s5ab_seeker:     'seeker_missile_16.png',
    s5ab_cannon:     'bomber_cannon_turret.png',
    s5ab_cannon_chg: 'bomber_cannon_charged.png',
    s5ab_cannon_wrk: 'bomber_cannon_wreck.png',
  };
  const HQ_KEYS = Object.keys(HQ_MAP);

  if (typeof XART !== 'undefined' && XART._src) {
    for (const [k, f] of Object.entries(HQ_MAP)) XART._src[k] = HQ_DIR + f;
    // Immediately kick off background decode of ascent sky & clouds so frame 0 is NEVER solid blue!
    for (const k of ['s5ab_sky', 's5ab_cloud_0', 's5ab_cloud_1', 's5ab_cloud_2', 's5ab_cloud_3', 's5ab_mach', 's5ab_vortex']) {
      try { XART._touch?.(k); XART.rdy?.(k); } catch (_e) {}
    }
  }

  const S5AB = {
    clock: 0,
    smokes: [],
    stat: {
      ascentFrames: 0,
      vortexFrames: 0,
      wingBeamsFired: 0,
      airbrakesStarted: 0,
      rearBeamsFired: 0,
      cannonSwivels: 0,
      seekersFired: 0,
      burnRams: 0,
      smokePuffs: 0,
      blockedSpacePickups: 0,
      partFlashes: 0,
      turretVolleys: 0,
    },
    base: {
      load: typeof stageLoadBegin === 'function' ? stageLoadBegin : null,
      updatePlay: typeof updatePlay === 'function' ? updatePlay : null,
      ascentBg: typeof stage5AscentBackgroundDraw === 'function' ? stage5AscentBackgroundDraw : null,
      introClouds: typeof furyIntroClouds === 'function' ? furyIntroClouds : null,
      introDraw: typeof furyIntroDraw === 'function' ? furyIntroDraw : null,
      shipPhase: typeof furyShipDrawPhase === 'function' ? furyShipDrawPhase : null,
      introWhite: typeof furyIntroWhite === 'function' ? furyIntroWhite : null,
      bomberTick: typeof siegeBomberTick === 'function' ? siegeBomberTick : null,
      bomberDraw: typeof siegeBomberDraw === 'function' ? siegeBomberDraw : null,
      bomberHit: typeof siegeBomberHit === 'function' ? siegeBomberHit : null,
      // Space weapon & pickup cleanup
      cratePool: typeof crateWeaponPool === 'function' ? crateWeaponPool : null,
      spawnContainer: typeof spawnContainer === 'function' ? spawnContainer : null,
      breakContainer: typeof breakContainer === 'function' ? breakContainer : null,
      dropPowerup: typeof dropPowerup === 'function' ? dropPowerup : null,
      spawnPowerup: typeof spawnPowerup === 'function' ? spawnPowerup : null,
      spacePickupIdx: typeof spaceWeaponPickupIndex === 'function' ? spaceWeaponPickupIndex : null,
      spaceWeaponFire: typeof spaceWeaponFire === 'function' ? spaceWeaponFire : null,
      spaceVolleyFire: typeof spaceVolleyFire === 'function' ? spaceVolleyFire : null,
      spaceVolleyAuto: typeof spaceVolleyAutoTick === 'function' ? spaceVolleyAutoTick : null,
      spaceVolleyRack: typeof spaceVolleyLaunchRack === 'function' ? spaceVolleyLaunchRack : null,
      // 16-bit alien projectile & beam renderer
      ovShot: typeof ovSonicProjectileDraw === 'function' ? ovSonicProjectileDraw : null,
      finalShot: typeof drawCombatFinalProjectile === 'function' ? drawCombatFinalProjectile : null,
      drawEnemy: typeof drawEnemy === 'function' ? drawEnemy : null,
      begin: typeof beginStage === 'function' ? beginStage : null,
    }
  };

  function enabled() { return !window.S5AB_OFF; }
  function inSpace() {
    return typeof run !== 'undefined' && run && (run.stage === 5 || run.stage === 9 || (typeof spaceWeaponsActive === 'function' && spaceWeaponsActive()));
  }
  function warmHQ() {
    if (typeof XART === 'undefined' || !XART.rdy) return false;
    let ok = true;
    for (const k of HQ_KEYS) if (!XART.rdy(k)) ok = false;
    return ok;
  }
  function rankIdx() {
    const map = { easy: 0, normal: 1, hard: 2, furious: 3, insanity: 4 };
    return map[typeof diffKey === 'string' ? diffKey : 'normal'] ?? 1;
  }

  // Deterministic pseudo-random for crisp 16-bit snapping lightning
  function prng(n) {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  }

  // =========================================================================
  // 0. TRUE 16-BIT PIXEL-SNAPPED FRACTAL JAGGED LIGHTNING WITH FORK BRANCHES!
  //    Replaces smooth curved noodles with authentic electric arcade arcs.
  // =========================================================================
  function drawPixelLightning(x1, y1, x2, y2, outerCol, coreCol, pxSize, seed, forks) {
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
    if (len < 6) return;
    const nx = -dy / len, ny = dx / len;
    const segs = Math.max(8, Math.min(18, Math.round(len / 13)));
    const pts = [];
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const env = Math.sin(u * Math.PI);
      const jitter = (i === 0 || i === segs) ? 0 : ((prng(seed * 31 + i * 17.3) * 2 - 1) * (10 + pxSize * 2.5) * env);
      // Snap vertices to a 2px pixel grid for crisp authentic 16-bit electric sharpness!
      const px = Math.round((x1 + dx * u + nx * jitter) / 2) * 2;
      const py = Math.round((y1 + dy * u + ny * jitter) / 2) * 2;
      pts.push([px, py]);
    }

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.imageSmoothingEnabled = false;
    ctx.lineJoin = 'miter';
    ctx.lineCap = 'square';

    // Outer stepped electric halo
    ctx.strokeStyle = outerCol;
    ctx.lineWidth = pxSize * 2.6;
    ctx.beginPath();
    pts.forEach(([px, py], i) => i ? ctx.lineTo(px, py) : ctx.moveTo(px, py));
    ctx.stroke();

    // Inner bright jagged bolt
    ctx.strokeStyle = coreCol;
    ctx.lineWidth = Math.max(1.5, pxSize);
    ctx.beginPath();
    pts.forEach(([px, py], i) => i ? ctx.lineTo(px, py) : ctx.moveTo(px, py));
    ctx.stroke();

    // Secondary crackling side-fork branches!
    if (forks && pts.length > 5) {
      for (let f = 0; f < forks; f++) {
        const idx = 2 + Math.floor(prng(seed * 19 + f * 7.1) * (pts.length - 4));
        const [bx, by] = pts[idx];
        const ang = Math.atan2(dy, dx) + (prng(seed + f * 13) > 0.5 ? 1 : -1) * (0.55 + prng(seed * 3 + f) * 0.6);
        const blen = 12 + prng(seed * 5 + f) * 18;
        const mx = Math.round((bx + Math.cos(ang) * blen * 0.55) / 2) * 2;
        const my = Math.round((by + Math.sin(ang) * blen * 0.55) / 2) * 2;
        const ex = Math.round((bx + Math.cos(ang + 0.25) * blen) / 2) * 2;
        const ey = Math.round((by + Math.sin(ang + 0.25) * blen) / 2) * 2;
        ctx.strokeStyle = outerCol;
        ctx.lineWidth = Math.max(2, pxSize * 1.4);
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(mx, my); ctx.lineTo(ex, ey); ctx.stroke();
        ctx.strokeStyle = coreCol;
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(mx, my); ctx.lineTo(ex, ey); ctx.stroke();
      }
    }

    // Bright racing pixel charge spark bead moving along the bolt!
    const beadU = (S5AB.clock * 3.4 + prng(seed * 11)) % 1;
    const bi = clamp(Math.floor(beadU * (pts.length - 1)), 0, pts.length - 2);
    const bt = beadU * (pts.length - 1) - bi;
    const sx = Math.round(lerp(pts[bi][0], pts[bi + 1][0], bt));
    const sy = Math.round(lerp(pts[bi][1], pts[bi + 1][1], bt));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx - 2, sy - 2, 5, 5);
    ctx.restore();
  }

  function segmentHitPlayer(x1, y1, x2, y2, halfW) {
    if (!player || player.dead || player.out || player.invuln > 0) return false;
    const dx = x2 - x1, dy = y2 - y1, len2 = dx * dx + dy * dy;
    if (len2 < 4) return false;
    const u = clamp(((player.x - x1) * dx + (player.y - y1) * dy) / len2, 0, 1);
    const px = x1 + u * dx, py = y1 + u * dy;
    return Math.hypot(player.x - px, player.y - py) <= halfW + (player._hx || 7);
  }

  // =========================================================================
  // 1. DISABLE VOLLEY MISSILES (SLOT 2) & PLASMA CANNONS (SLOT 4) IN SPACE!
  //    Blocks weapon firing, equipping, AND all Volley/Plasma/Missile pickups.
  // =========================================================================
  function cleanSpaceWeaponSlot(w) {
    // Allowed space primary slots: 0 (LASER CANNON), 1 (FUSION CANNON), 3 (SPREAD LASERS)
    if (w === 2 || w === 4) return (Math.random() < 0.55) ? 0 : 3;
    return w;
  }

  function sanitizeSpacePowerups() {
    if (!enabled() || !inSpace()) return;
    if (typeof run !== 'undefined' && run) {
      if (run.spaceWeapon === 2 || run.spaceWeapon === 4) run.spaceWeapon = 0;
      if (Array.isArray(run.spaceLevels)) { run.spaceLevels[2] = 0; run.spaceLevels[4] = 0; }
      if (Array.isArray(run._wbag)) run._wbag = run._wbag.filter(w => w !== 2 && w !== 4);
    }
    if (typeof powerups === 'undefined' || !Array.isArray(powerups)) return;
    for (let i = powerups.length - 1; i >= 0; i--) {
      const p = powerups[i];
      if (!p) continue;
      // Purge ALL missile crates & single-missile ('bomb') pickups (red M / green MISSILES / missileupbox_* / missilepack* / x5 ammo / MISSILE+) in space!
      if (p.kind === 'mcrate' || p.kind === 'ammo' || p.kind === 'bomb' || /^missile/i.test(p.kind || '')) {
        powerups.splice(i, 1);
        S5AB.stat.blockedSpacePickups++;
        continue;
      }
      // Remap Volley Missile (2) & Plasma Cannon (4) crates and weapon drops to Laser (0) or Spread (3)!
      if (p.kind === 'crate' || p.kind === 'weapon') {
        const bad = p.spaceType === 2 || p.spaceType === 4 || p.wtype === 2 || p.wtype === 4 || p.weapon === 2 || p.weapon === 4;
        if (bad) {
          const nw = cleanSpaceWeaponSlot(p.spaceType ?? p.wtype ?? p.weapon);
          p.spaceType = nw;
          p.wtype = nw;
          if ('weapon' in p) p.weapon = nw;
          if (p.kind === 'crate') p.w = p.h = (nw === 3 ? 40 : 32);
          else p.w = p.h = (nw === 3 ? 28 : 24);
          S5AB.stat.blockedSpacePickups++;
        }
      }
    }
  }

  if (S5AB.base.updatePlay) {
    updatePlay = function () {
      const out = S5AB.base.updatePlay.apply(this, arguments);
      sanitizeSpacePowerups();
      return out;
    };
  }

  if (S5AB.base.cratePool) {
    crateWeaponPool = function () {
      if (enabled() && inSpace()) return [0, 1, 3];
      return S5AB.base.cratePool.apply(this, arguments);
    };
  }
  if (S5AB.base.spacePickupIdx) {
    spaceWeaponPickupIndex = function (p) {
      const idx = S5AB.base.spacePickupIdx.apply(this, arguments);
      if (enabled() && inSpace() && (idx === 2 || idx === 4)) return 0;
      return idx;
    };
  }
  if (S5AB.base.spawnContainer) {
    spawnContainer = function () {
      const out = S5AB.base.spawnContainer.apply(this, arguments);
      sanitizeSpacePowerups();
      return out;
    };
  }
  if (S5AB.base.breakContainer) {
    breakContainer = function (p) {
      if (enabled() && inSpace() && p && (p.spaceType === 2 || p.spaceType === 4 || p.wtype === 2 || p.wtype === 4)) {
        const nw = cleanSpaceWeaponSlot(p.spaceType ?? p.wtype);
        p.spaceType = nw; p.wtype = nw;
      }
      const out = S5AB.base.breakContainer.apply(this, arguments);
      sanitizeSpacePowerups();
      return out;
    };
  }
  if (S5AB.base.dropPowerup) {
    dropPowerup = function (x, y, kind) {
      if (enabled() && inSpace() && (kind === 'missile' || kind === 'mcrate' || kind === 'missiles' || kind === 'ammo' || kind === 'bomb')) {
        S5AB.stat.blockedSpacePickups++;
        return null;
      }
      const out = S5AB.base.dropPowerup.apply(this, arguments);
      sanitizeSpacePowerups();
      return out;
    };
  }
  if (S5AB.base.spawnPowerup) {
    spawnPowerup = function (x, y, kind) {
      if (enabled() && inSpace() && (kind === 'missile' || kind === 'mcrate' || kind === 'missiles' || kind === 'ammo' || kind === 'bomb')) {
        S5AB.stat.blockedSpacePickups++;
        return null;
      }
      const out = S5AB.base.spawnPowerup.apply(this, arguments);
      sanitizeSpacePowerups();
      return out;
    };
  }
  if (typeof collectPowerup === 'function') {
    const _origS5Collect = collectPowerup;
    collectPowerup = function (p) {
      if (enabled() && inSpace() && p && (p.kind === 'bomb' || p.kind === 'mcrate' || p.kind === 'ammo' || /^missile/i.test(p.kind || ''))) {
        S5AB.stat.blockedSpacePickups++;
        return;
      }
      return _origS5Collect.apply(this, arguments);
    };
  }
  if (S5AB.base.spaceWeaponFire) {
    spaceWeaponFire = function () {
      if (enabled() && inSpace() && typeof run !== 'undefined' && run) {
        if (run.spaceWeapon === 2 || run.spaceWeapon === 4) run.spaceWeapon = 0;
      }
      return S5AB.base.spaceWeaponFire.apply(this, arguments);
    };
  }
  if (S5AB.base.spaceVolleyFire) {
    spaceVolleyFire = function () {
      if (enabled() && inSpace()) return false;
      return S5AB.base.spaceVolleyFire.apply(this, arguments);
    };
  }
  if (S5AB.base.spaceVolleyAuto) {
    spaceVolleyAutoTick = function () {
      if (enabled() && inSpace()) return false;
      return S5AB.base.spaceVolleyAuto.apply(this, arguments);
    };
  }
  if (S5AB.base.spaceVolleyRack) {
    spaceVolleyLaunchRack = function () {
      if (enabled() && inSpace()) return false;
      return S5AB.base.spaceVolleyRack.apply(this, arguments);
    };
  }

  if (S5AB.base.load) {
    stageLoadBegin = function (n, keys) {
      return S5AB.base.load.call(this, n, n === 5 ? [...(keys || []), ...HQ_KEYS] : keys);
    };
  }
  if (S5AB.base.begin) {
    beginStage = function (n) {
      if (n === 5) {
        S5AB.smokes = [];
        warmHQ();
        // Sync pilotIndex cleanly with run.pilot so Yuri's red jet NEVER accidentally shows on frame 0!
        if (typeof run !== 'undefined' && run && run.pilot && typeof PILOTS !== 'undefined' && Array.isArray(PILOTS)) {
          const idx = PILOTS.findIndex(p => p && p.key === run.pilot);
          if (idx >= 0 && typeof pilotIndex !== 'undefined') pilotIndex = idx;
        }
      }
      const r = S5AB.base.begin.apply(this, arguments);
      if (n === 5 && typeof run !== 'undefined' && run) {
        if (run.spaceWeapon === 2 || run.spaceWeapon === 4) run.spaceWeapon = 0;
        if (Array.isArray(run.spaceLevels)) { run.spaceLevels[2] = 0; run.spaceLevels[4] = 0; }
      }
      return r;
    };
  }

  // =========================================================================
  // 2. 16-BIT PIXEL-ART ENEMY SPACE LASERS & TAPERED PLASMA BOLTS
  //    Fixes ALL cut-off flat rectangular purple bolts & disconnected enemy beams!
  // =========================================================================
  function draw16BitTiledBeam(imgKey, x, y, angle, len, width, scrollSpeed, muzzleKey, muzzleSz, alpha) {
    const im = (typeof XART !== 'undefined' && XART.rdy(imgKey)) ? XART.get(imgKey) : null;
    const ex = x + Math.cos(angle) * len, ey = y + Math.sin(angle) * len;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = clamp(alpha == null ? 1 : alpha, 0, 1);
    ctx.imageSmoothingEnabled = false;

    if (im) {
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y));
      ctx.rotate(angle - Math.PI / 2);
      const tileH = Math.max(48, Math.round(width * 2.2));
      const scrollOff = Math.floor((S5AB.clock * (scrollSpeed || 460)) % tileH);
      // Clip cleanly from y=0 (exact cannon emitter!) out to y=len so beam NEVER overflows behind the gun!
      ctx.beginPath();
      ctx.rect(-width * 0.9, 0, width * 1.8, len);
      ctx.clip();
      for (let d = -tileH + scrollOff; d < len + tileH; d += tileH) {
        ctx.drawImage(im, Math.round(-width * 0.72), Math.round(d), Math.round(width * 1.44), tileH + 2);
      }
      ctx.restore();
    } else {
      // Crisp 16-bit pixel-stepped fallback (never blurry!)
      ctx.strokeStyle = imgKey === 's5ab_beam_red' ? '#ff2a3c' : '#b838ff';
      ctx.lineWidth = Math.round(width);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(2, Math.round(width * 0.34));
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ex, ey); ctx.stroke();
    }

    // Anchored circular 16-bit emitter muzzle starburst dead-center on gun barrel tip!
    if (muzzleKey && typeof XART !== 'undefined' && XART.rdy(muzzleKey)) {
      const mim = XART.get(muzzleKey);
      const sz = Math.round(muzzleSz || width * 2.1);
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y));
      ctx.rotate(S5AB.clock * 11);
      ctx.drawImage(mim, Math.round(-sz / 2), Math.round(-sz / 2), sz, sz);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawStage5AlienBolt16(b) {
    if (!b || b.dead) return false;
    // Seeker missiles fired by Eclipse Bomber in Cannon-Destroyed Desperation Mode!
    if (b._s5abSeeker && typeof XART !== 'undefined' && XART.rdy('s5ab_seeker')) {
      const im = XART.get('s5ab_seeker');
      const ang = Math.atan2(b.vy, b.vx) + Math.PI / 2;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(Math.round(b.x), Math.round(b.y));
      ctx.rotate(ang);
      if (XART.rdy('s5ab_airbrake')) {
        const fl = XART.get('s5ab_airbrake');
        const flH = 18 + Math.floor(S5AB.clock * 28) % 6;
        ctx.drawImage(fl, -7, 10, 14, flH);
      }
      ctx.drawImage(im, -10, -18, 20, 36);
      ctx.restore();
      return true;
    }
    // Replace flat cut-off rectangular purple bolts (slug / laser / s5prism / s5fracture) with tapered 16-bit bolt_alien_16.png!
    const isAlienBolt = b._s511Kind === 'slug' || b._s511Kind === 'laser' || b.kind === 's5prism' || b.kind === 's5fracture';
    if (typeof run !== 'undefined' && run && run.stage === 5 && isAlienBolt) {
      if (typeof XART !== 'undefined' && XART.rdy('s5ab_bolt_alien')) {
        const im = XART.get('s5ab_bolt_alien');
        const ang = Math.atan2(b.vy, b.vx) - Math.PI / 2;
        const w = (b._s511Kind === 'laser' || b.kind === 's5prism') ? 18 : 15;
        const h = (b._s511Kind === 'laser' || b.kind === 's5prism') ? 44 : 36;
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.globalCompositeOperation = 'lighter';
        ctx.translate(Math.round(b.x), Math.round(b.y));
        ctx.rotate(ang);
        ctx.drawImage(im, Math.round(-w / 2), Math.round(-h / 2), w, h);
        ctx.restore();
        return true;
      }
    }
    return false;
  }

  if (S5AB.base.ovShot) {
    ovSonicProjectileDraw = function (b) {
      if (enabled() && drawStage5AlienBolt16(b)) return true;
      return S5AB.base.ovShot.apply(this, arguments);
    };
  }
  if (S5AB.base.finalShot) {
    drawCombatFinalProjectile = function (b) {
      if (enabled() && drawStage5AlienBolt16(b)) return true;
      return S5AB.base.finalShot.apply(this, arguments);
    };
  }

  // Upgrade S511 & S5R14 enemy continuous laser beams on Stage 5 to seamless 16-bit beam_violet_16.png!
  if (S5AB.base.drawEnemy) {
    drawEnemy = function (e) {
      if (!enabled() || typeof run === 'undefined' || !run || run.stage !== 5 || !e || e.dead) {
        return S5AB.base.drawEnemy.apply(this, arguments);
      }
      // Temporarily stash S511/S5R14 raw beams so base draw doesn't stamp disconnected square blocks,
      // then render seamless 16-bit pixel-art violet beams cleanly anchored to emitter tips!
      const s11Beams = (e._s511 && e._s511.beams && e._s511.beams.length) ? e._s511.beams : null;
      const r14Beams = (e._s5r14 && e._s5r14.beams && e._s5r14.beams.length) ? e._s5r14.beams : null;
      if (s11Beams) e._s511.beams = [];
      if (r14Beams) e._s5r14.beams = [];
      let out;
      try {
        out = S5AB.base.drawEnemy.apply(this, arguments);
      } finally {
        if (s11Beams) e._s511.beams = s11Beams;
        if (r14Beams) e._s5r14.beams = r14Beams;
      }
      if (s11Beams) {
        for (const bm of s11Beams) {
          const u = clamp(bm.t / Math.max(0.05, bm.life), 0, 1);
          const fade = u < 0.08 ? u / 0.08 : (u > 0.82 ? (1 - u) / 0.18 : 1);
          draw16BitTiledBeam('s5ab_beam_vio', bm.p.x, bm.p.y, bm.p.angle, 950, (bm.p.width || 24) * 1.15, 520, 's5ab_vortex', (bm.p.width || 24) * 1.6, fade);
        }
      }
      if (r14Beams) {
        for (const bm of r14Beams) {
          const u = clamp(bm.t / Math.max(0.05, bm.life), 0, 1);
          const fade = u < 0.08 ? u / 0.08 : (u > 0.82 ? (1 - u) / 0.18 : 1);
          draw16BitTiledBeam('s5ab_beam_vio', bm.x, bm.y, bm.angle, 950, (bm.width || 18) * 1.15, 560, 's5ab_vortex', (bm.width || 18) * 1.7, fade);
        }
      }
      return out;
    };
  }

  // =========================================================================
  // 3. REGENERATED HQ 16-BIT SKY-TO-SPACE ASCENT & JAGGED LIGHTNING TRANSFORM
  // =========================================================================
  function ascentAltitude(S, G) {
    if (!S) return 0;
    if (S.space) return 1;
    const skyFrac = clamp((S.t || 0) / 4.4, 0, 1);
    let asmFrac = 0;
    if (G && G.phase !== 'drift') {
      const order = ['charge', 'scatter', 'snap', 'pixelglow', 'whiteout', 'reveal', 'active'];
      const durs = [
        typeof GRAVITY_CHARGE_DUR === 'number' ? GRAVITY_CHARGE_DUR : 4.1,
        typeof GRAVITY_SCATTER_DUR === 'number' ? GRAVITY_SCATTER_DUR : 0.82,
        typeof GRAVITY_SNAP_DUR === 'number' ? GRAVITY_SNAP_DUR : 0.64,
        typeof GRAVITY_PIXEL_DUR === 'number' ? GRAVITY_PIXEL_DUR : 0.92,
        typeof GRAVITY_WHITE_DUR === 'number' ? GRAVITY_WHITE_DUR : 0.50,
      ];
      const idx = order.indexOf(G.phase);
      if (idx >= 5) asmFrac = 1;
      else if (idx >= 0) {
        let el = 0, tot = 0;
        for (let i = 0; i < durs.length; i++) {
          tot += durs[i];
          if (i < idx) el += durs[i];
          else if (i === idx) el += clamp(G.t || 0, 0, durs[i]);
        }
        asmFrac = clamp(el / Math.max(0.1, tot), 0, 1);
      }
    }
    return clamp(skyFrac * 0.56 + asmFrac * 0.44, 0, 1);
  }

  function drawHQSpaceBase(scroll) {
    const W = typeof VW === 'number' ? VW : 480;
    const H = typeof VH === 'number' ? VH : 512;
    ctx.fillStyle = '#040715';
    ctx.fillRect(0, 0, W, H);
    if (typeof XART !== 'undefined' && XART.rdy('bg_stage05_loop_0923')) {
      const sp = XART.get('bg_stage05_loop_0923');
      const sc = W / Math.max(1, sp.naturalWidth);
      const dh = sp.naturalHeight * sc;
      if (dh > 0) {
        let y = ((scroll * 0.36) % dh + dh) % dh - dh;
        for (; y < H + dh; y += dh) ctx.drawImage(sp, 0, Math.round(y), W, Math.ceil(dh));
      }
    }
  }

  function drawHQAscentSky(alt, scroll) {
    const W = typeof VW === 'number' ? VW : 480;
    const H = typeof VH === 'number' ? VH : 512;
    warmHQ();
    drawHQSpaceBase(scroll);

    if (typeof XART !== 'undefined' && XART.rdy('s5ab_sky')) {
      const im = XART.get('s5ab_sky');
      const drawW = W;
      const drawH = Math.round(im.naturalHeight * (drawW / Math.max(1, im.naturalWidth)));
      const startY = H - drawH, endY = H + 28;
      const e = alt * alt * (3 - 2 * alt);
      const drawY = lerp(startY, endY, clamp(e * 1.04, 0, 1));
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(im, 0, Math.round(drawY), drawW, drawH);
      ctx.restore();
    } else {
      // Rich sunlit cerulean->cobalt->indigo gradient fallback (NEVER flat ugly #062a8e blue!)
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, alt > 0.45 ? '#060c24' : '#144496');
      g.addColorStop(0.55, alt > 0.45 ? '#0d2666' : '#2678cc');
      g.addColorStop(1, alt > 0.45 ? '#1c5eb8' : '#76c6f0');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }

    const windAmt = clamp(1 - (alt - 0.15) / 0.72, 0, 1);
    if (windAmt > 0.02) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 20; i++) {
        const x = Math.round(((i * 73.17 + 19) % W));
        const len = 32 + (i % 4) * 24;
        const y = Math.round(((scroll * (0.85 + (i % 4) * 0.25) + i * 91) % (H + len * 2)) - len);
        ctx.fillStyle = alt > 0.45
          ? `rgba(145, 228, 255, ${(0.22 * windAmt).toFixed(3)})`
          : `rgba(225, 245, 255, ${(0.28 * windAmt).toFixed(3)})`;
        ctx.fillRect(x, y, (i % 3 === 0) ? 2 : 1, len);
      }
      ctx.restore();
    }
    S5AB.stat.ascentFrames++;
  }

  function drawHQParallaxClouds(alt, scroll, backLayer) {
    if (alt >= 0.88) return;
    const W = typeof VW === 'number' ? VW : 480;
    const H = typeof VH === 'number' ? VH : 512;
    const layers = backLayer
      ? [
          { key: 's5ab_cloud_0', count: 5, spd: 0.52, sc: 1.05, minA: 0.00, maxA: 0.56, alpha: 0.92, seed: 11 },
          { key: 's5ab_cloud_1', count: 5, spd: 0.72, sc: 0.95, minA: 0.08, maxA: 0.68, alpha: 0.84, seed: 37 },
        ]
      : [
          { key: 's5ab_cloud_2', count: 6, spd: 1.15, sc: 0.88, minA: 0.20, maxA: 0.78, alpha: 0.68, seed: 73 },
          { key: 's5ab_cloud_3', count: 5, spd: 1.48, sc: 0.82, minA: 0.40, maxA: 0.88, alpha: 0.56, seed: 109 },
        ];
    for (const L of layers) {
      if (!XART.rdy(L.key) || alt < L.minA - 0.05 || alt > L.maxA + 0.08) continue;
      const a = L.alpha * clamp((alt - (L.minA - 0.05)) / 0.14, 0, 1) * clamp((L.maxA + 0.06 - alt) / 0.18, 0, 1);
      if (a <= 0.02) continue;
      const im = XART.get(L.key);
      const dw = im.naturalWidth * L.sc, dh = im.naturalHeight * L.sc;
      const spanY = H + dh * 2.2;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = a;
      for (let i = 0; i < L.count; i++) {
        const lane = ((i * 0.37 + L.seed * 0.013) % 1);
        const cx = lerp(-dw * 0.18, W + dw * 0.18, lane);
        const cy = ((scroll * L.spd + i * (spanY / L.count) + L.seed * 29) % spanY) - dh;
        ctx.drawImage(im, Math.round(cx - dw / 2), Math.round(cy - dh / 2), Math.round(dw), Math.round(dh));
      }
      ctx.restore();
    }
  }

  if (S5AB.base.ascentBg) {
    stage5AscentBackgroundDraw = function (scroll) {
      if (!enabled()) return S5AB.base.ascentBg.apply(this, arguments);
      const alt = clamp((scroll || 0) / 3600, 0, 0.85);
      drawHQAscentSky(alt, scroll || 0);
      drawHQParallaxClouds(alt, scroll || 0, true);
      return true;
    };
  }
  if (S5AB.base.introClouds) {
    furyIntroClouds = function () {
      if (!enabled()) return S5AB.base.introClouds.apply(this, arguments);
      return;
    };
  }

  if (S5AB.base.shipPhase) {
    furyShipDrawPhase = function (G, x, y, size, planeH, pilot) {
      if (!enabled() || !G || run.stage !== 5 || state !== GS.LAUNCH) {
        return S5AB.base.shipPhase.apply(this, arguments);
      }
      const ph = G.phase, age = G.age || 0;
      const S = (typeof drawLaunch !== 'undefined' && drawLaunch._furyIntro) ? drawLaunch._furyIntro : null;
      const alt = ascentAltitude(S, G);

      // 1. Rotating HQ Cyan-Gold Magnetic Fusion Vortex
      if (['charge', 'scatter', 'snap', 'pixelglow'].includes(ph) && XART.rdy('s5ab_vortex')) {
        const im = XART.get('s5ab_vortex');
        const band = Math.max(0, G.chargeBand | 0);
        let sc = 1.15, alpha = 0.72, rotSpd = 2.6;
        if (ph === 'charge') {
          const u = clamp(G.t / Math.max(0.1, GRAVITY_CHARGE_DUR), 0, 1);
          sc = lerp(0.85, 2.25, u); alpha = lerp(0.32, 0.92, u); rotSpd = lerp(1.6, 7.2, u);
        } else if (ph === 'scatter') {
          const u = clamp(G.t / Math.max(0.1, GRAVITY_SCATTER_DUR), 0, 1);
          sc = lerp(2.25, 2.95, u); alpha = lerp(0.95, 0.55, u); rotSpd = 8.5;
        } else if (ph === 'snap') {
          const u = clamp(G.t / Math.max(0.1, GRAVITY_SNAP_DUR), 0, 1);
          sc = lerp(2.6, 0.95, u * u); alpha = 0.96; rotSpd = 11.5;
        } else if (ph === 'pixelglow') {
          const u = clamp(G.t / Math.max(0.1, GRAVITY_PIXEL_DUR), 0, 1);
          sc = lerp(1.0, 2.75, u); alpha = (1 - u * 0.55); rotSpd = 5.5;
        }
        const sz = Math.round(size * sc);
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = clamp(alpha, 0, 1);
        ctx.translate(Math.round(x), Math.round(y));
        ctx.rotate(age * rotSpd);
        ctx.drawImage(im, -sz / 2, -sz / 2, sz, sz);
        if (band >= 2 || ph !== 'charge') {
          ctx.rotate(-age * rotSpd * 1.85);
          ctx.globalAlpha = clamp(alpha * 0.55, 0, 1);
          ctx.drawImage(im, -sz * 0.34, -sz * 0.34, sz * 0.68, sz * 0.68);
        }
        ctx.restore();
        S5AB.stat.vortexFrames++;
      }

      // 2. TRUE 16-BIT CRISP FRACTAL JAGGED LIGHTNING + SIDE FORKS from every kit part!
      if (['drift', 'charge', 'scatter', 'snap'].includes(ph) && typeof FURY_KIT !== 'undefined' && typeof furyPartPose === 'function') {
        const band = Math.max(0, G.chargeBand | 0);
        const tickFrame = Math.floor(age * 24);
        for (let i = 0; i < FURY_KIT.length; i++) {
          const p = furyPartPose(G, i, x, y, size);
          if (!p) continue;
          if (p.entry < 0.98) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.fillStyle = 'rgba(110, 240, 255, 0.85)';
            ctx.fillRect(Math.round(p.x - 2), Math.round(p.y), 4, 34);
            ctx.fillStyle = 'rgba(60, 160, 255, 0.45)';
            ctx.fillRect(Math.round(p.x - 1), Math.round(p.y + 30), 2, 28);
            ctx.restore();
          }
          if ((ph === 'charge' && p.entry >= 0.96) || ph === 'snap') {
            const strong = ph === 'snap' || band >= 2;
            // Stagger lightning flicker slightly per part so the whole ring crackles violently like 16-bit electricity!
            if (ph === 'snap' || ((tickFrame + i) % 3 !== 0) || band >= 3) {
              const colOuter = (i % 2 === 0) ? 'rgba(56, 224, 255, 0.62)' : 'rgba(255, 206, 62, 0.56)';
              const colCore = strong ? '#ffffff' : '#d2fbff';
              drawPixelLightning(p.x, p.y, x, y, colOuter, colCore, strong ? 2.0 : 1.5, tickFrame * 7 + i * 19, strong ? 2 : 1);
            }
          }
        }
      }

      const out = S5AB.base.shipPhase.apply(this, arguments);

      // 3. Blazing Cyan Mach Shock-Cone Aura over the nose during high-speed climb
      if ((ph === 'drift' || ph === 'charge') && alt < 0.86 && XART.rdy('s5ab_mach')) {
        const coneFade = clamp(1 - Math.max(0, alt - 0.56) / 0.30, 0, 1);
        const pulse = 0.74 + 0.26 * Math.sin(age * 28);
        const im = XART.get('s5ab_mach');
        const cw = Math.round((planeH || 52) * 1.95), ch = Math.round(cw * 1.15);
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = clamp(0.68 * coneFade * pulse, 0, 0.92);
        ctx.drawImage(im, Math.round(x - cw / 2), Math.round(y - ch * 0.58), cw, ch);
        ctx.restore();
      }
      return out;
    };
  }

  if (S5AB.base.introWhite) {
    furyIntroWhite = function (G) {
      if (!enabled() || !G) return S5AB.base.introWhite.apply(this, arguments);
      if (G.phase === 'pixelglow') return 0.74 * clamp((G.t / Math.max(0.1, GRAVITY_PIXEL_DUR) - 0.72) / 0.28, 0, 1);
      if (G.phase === 'whiteout') return 0.74 * clamp(1 - Math.max(0, G.t / Math.max(0.1, GRAVITY_WHITE_DUR) - 0.45) / 0.55, 0.22, 1);
      if (G.phase === 'reveal') return 0.60 * clamp(1 - G.t / 0.26, 0, 1);
      return 0;
    };
  }

  if (S5AB.base.introDraw) {
    furyIntroDraw = function (dt) {
      if (!enabled()) return S5AB.base.introDraw.apply(this, arguments);
      const step = Math.max(0, Math.min(0.05, dt || 0));
      S5AB.clock += step;
      let S = drawLaunch._furyIntro;
      if (!S || stateT < (S.lastT || 0) - 0.001 || drawLaunch._phase === undefined) {
        S = drawLaunch._furyIntro = {
          t: 0, scroll: 0, phase: 'sky', pt: 0, lastT: stateT,
          build: !run.gravityShipReady, space: false, num: 99, go: false
        };
        drawLaunch._phase = 'run'; drawLaunch._pt = 0; drawLaunch._dist = 0; drawLaunch._bgScroll = 0; drawLaunch._build = S.build;
        drawLaunch._mus = true;
        if (typeof Audio !== 'undefined' && Audio.startMusic) Audio.startMusic((curStage && curStage.music) || 'lvl3-alt');
        if (typeof furyShipWarm === 'function') furyShipWarm();
        warmHQ();
        if (S.build) gravityModeStart();
        else { gravityModeRetain(); S.space = true; S.phase = 'load'; }
      }
      // Keep pilotIndex locked to run.pilot so Yuri's red jet never accidentally renders for another pilot!
      if (typeof run !== 'undefined' && run && run.pilot && typeof PILOTS !== 'undefined' && Array.isArray(PILOTS)) {
        const idx = PILOTS.findIndex(p => p && p.key === run.pilot);
        if (idx >= 0 && typeof pilotIndex !== 'undefined') pilotIndex = idx;
      }

      S.lastT = stateT; S.t += step; S.pt += step;
      const climbSpeed = S.space ? 220 : (S.phase === 'assembly' ? 1150 : 920);
      S.scroll += climbSpeed * step;
      if (typeof furyFlightTime === 'number') furyFlightTime += step;
      drawLaunch._spd = climbSpeed; drawLaunch._bgScroll = S.scroll; drawLaunch._dist = S.scroll;

      const G = gravityMode;
      if (S.phase === 'sky') {
        gravityModeTick(step);
        if (G && G.partStartAge == null && G.age >= 1.0 && furyShipReady()) G.partStartAge = G.age;
        if (typeof furyPartsTick === 'function') furyPartsTick(G);
        const skyMin = (G && G.narrative === false) ? 3.8 : 4.4;
        if (S.t >= skyMin && (!G || G.dialogueDone) && furyPartsReadyToFuse(G) && furyShipReady()) {
          gravityModeBeginCharge(); S.phase = 'assembly'; S.pt = 0;
        }
      } else if (S.phase === 'assembly') {
        const running = gravityModeTick(step * (G && G.phase === 'charge' ? 1.35 : 1.05));
        if (G && (G.phase === 'whiteout' || G.phase === 'reveal' || G.phase === 'active')) S.space = true;
        if (!running) { S.phase = 'load'; S.pt = 0; }
      } else if (S.phase === 'load') {
        if (furyShipReady() && (S.pt >= 1.0 || typeof stageLoadReady !== 'function' || stageLoadReady(5))) {
          S.phase = 'countdown'; S.pt = 0;
        }
      }

      drawLaunch._phase = S.phase === 'assembly' ? 'gravity' : S.phase === 'countdown' ? 'cd' : S.phase === 'load' ? 'load' : 'run';
      drawLaunch._pt = S.pt;
      shake = Math.max(0, (shake || 0) - step * 28);
      flashScreen = Math.max(0, (flashScreen || 0) - step * 3);

      const pose = playShipPose();
      const k = S.phase === 'countdown' ? _ease(clamp(S.pt / 2.8, 0, 1)) : 0;
      const hoverX = S.phase === 'sky' ? Math.sin(S.t * 3.1) * 5 : (G && G.phase === 'charge' ? Math.sin(S.t * 42) * (1.2 + (G.chargeBand || 0) * 0.5) : 0);
      const x = lerp(VW / 2 + hoverX, pose.x, k);
      const y = lerp(S.build ? VH * 0.58 : pose.y, pose.y, k);
      const size = SPACE_SHIP_SIZE;
      S.ship = { x, y, size };

      const alt = ascentAltitude(S, G);
      if (S.space) {
        if (typeof _stage5SpaceScroll !== 'undefined') _stage5SpaceScroll = S.scroll;
        if (typeof entryConnectorDraw === 'function') entryConnectorDraw(5, 0);
        else drawHQSpaceBase(S.scroll);
      } else {
        drawHQAscentSky(alt, S.scroll);
        drawHQParallaxClouds(alt, S.scroll, true);
      }

      if (S.build && S.phase === 'sky' && G && G.partStartAge == null) {
        drawShipSprite(x, y, SHIP_DRAW_H, '');
        if (alt < 0.85 && XART.rdy('s5ab_mach')) {
          const im = XART.get('s5ab_mach');
          const cw = Math.round(SHIP_DRAW_H * 1.95), ch = Math.round(cw * 1.15);
          ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.68 * (0.76 + 0.24 * Math.sin(S.t * 28));
          ctx.drawImage(im, Math.round(x - cw / 2), Math.round(y - ch * 0.58), cw, ch);
          ctx.restore();
        }
      } else if (furyShipReady()) {
        furyShipDrawPhase(G, x, y, size, SHIP_DRAW_H, _pilotKey());
      } else {
        drawShipSprite(x, y, SHIP_DRAW_H, '');
      }

      if (!S.space) drawHQParallaxClouds(alt, S.scroll, false);
      if (typeof furyIntroDialogue === 'function') furyIntroDialogue(G);

      if (S.phase === 'assembly' && G && G.phase !== 'drift') {
        const bw = Math.round(VW * 0.72), bh = 30;
        const bx = Math.round((VW - bw) / 2), by = Math.round(VH * 0.86);
        const pulse = 0.78 + 0.22 * Math.sin(S.t * 14);
        ctx.save();
        ctx.fillStyle = 'rgba(6, 14, 32, 0.84)';
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeStyle = `rgba(92, 235, 255, ${pulse.toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, by, bw, bh);
        ctx.textAlign = 'center';
        ctx.font = 'bold 14px "BOFmil", monospace';
        ctx.fillStyle = '#e8fbff';
        (typeof bofLocaleFill === 'function' ? bofLocaleFill : ctx.fillText.bind(ctx))(spaceFighterName(_pilotKey()), VW / 2, by + 20);
        ctx.restore();
      }

      if (typeof drawScanlines === 'function') drawScanlines();
      const white = furyIntroWhite(G); S.white = white;
      if (white > 0.01 && typeof gravityWhite === 'function') gravityWhite(white);
      if (S.phase === 'load' && typeof drawStageLoadOverlay === 'function') drawStageLoadOverlay();

      if (S.phase === 'countdown') {
        const art = typeof curArt === 'function' && curArt();
        if (S.pt < 3) {
          const n = 3 - Math.floor(S.pt);
          if (S.num !== n) { S.num = n; if (Audio.SFX && Audio.SFX.getready) Audio.SFX.getready(); }
          if (art) {
            stageText(art, 'GET READY', VW / 2, VH * 0.34, 20, null, null, 1, 0.12);
            stageText(art, String(n), VW / 2, VH * 0.48, 52, null, null, 1, 0.1);
          } else {
            ctx.save(); ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
            ctx.font = 'bold 20px "BOFmil", monospace'; ctx.fillText('GET READY', VW / 2, VH * 0.34);
            ctx.font = 'bold 52px "BOFmil", monospace'; ctx.fillText(String(n), VW / 2, VH * 0.48);
            ctx.restore();
          }
        } else {
          if (!S.go) { S.go = true; if (Audio.SFX && Audio.SFX.go) Audio.SFX.go(); }
          msgText('GO!', VW / 2, VH * 0.46, 64, '#fff', 0, 1, 0.08);
          if (S.pt >= 3.75) finishLaunch();
        }
      }
      return true;
    };
  }

  // =========================================================================
  // 4. ECLIPSE BOMBER MINIBOSS — COMPLETE 16-BIT GRAPHICAL & AI OVERHAUL!
  //    - Hull ALWAYS faces NORTH cleanly on-screen (never clipped/upside-down)
  //    - Modular wing laser cannons visibly rotate 180 deg (8 <-> 0)!
  //    - Always-on animated 16-bit blue engine thrusters on live engines!
  //    - 16-bit tiled crimson laser beams + 16-bit retro-airbrakes + chevrons!
  //    - True per-module hit flashes + progressive 16-bit battle smoke plumes!
  //    - Once BOTH laser cannons are destroyed: NO magic lasers! Switches to
  //      16-bit Crimson Seeker Missiles, Plasma Bomb Carpets & Burning Dive Ram!
  // =========================================================================
  function isS5Bomber(b) {
    return enabled() && typeof run !== 'undefined' && run && run.stage === 5 &&
           typeof s5b14Own === 'function' && s5b14Own(b);
  }

  function initBomberFX(b) {
    if (!b._s5ab) {
      b._s5ab = {
        mode: null,
        t: 0,
        dur: 1,
        beams: [],
        cannonRot: 0,         // legacy compat
        wantCannonRot: 0,
        // Continuous radian aiming per modular circular turret (Math.PI/2 = SOUTH, -Math.PI/2 = NORTH!)
        ang: { laserL: Math.PI / 2, laserR: Math.PI / 2 },
        wantAng: { laserL: Math.PI / 2, laserR: Math.PI / 2 },
        recoil: { laserL: 0, laserR: 0 },
        charge: { laserL: 0, laserR: 0 },
        muzzleFlash: { laserL: 0, laserR: 0 },
        flipDir: { laserL: 0, laserR: 0 },   // +1/-1 forced symmetric 180-deg swivel direction during brake/recover!
        flipProgress: 0,
        turretShotCd: 1.05,
        flankSide: 1,
        brakeTargetX: 240,
        brakeTargetY: 425,
        fromX: 240, fromY: 138,
        cycleCount: 0,
        rearLocked: [],
        partFlash: { core: 0, engineL: 0, engineR: 0, laserL: 0, laserR: 0 },
        smokeCd: 0,
        ramLaneX: 240,
        seekerShot: 0,
        seekerCd: 0,
        mineCd: 0,
      };
    }
    return b._s5ab;
  }

  const BOMBER_TURRET_DRAW_SZ = 88;
  const BOMBER_TURRET_MOUNT_Y_OFFSET = 6;   // Centers circular armored ring flush inside flat inner-wing pad!
  const BOMBER_TURRET_TIP_REACH = BOMBER_TURRET_DRAW_SZ * (43.7 / 128); // Exact measured pixel distance from gimbal center (64,64) to twin muzzle tips!

  function wrapAngle(a) {
    while (a > Math.PI) a -= TAU;
    while (a < -Math.PI) a += TAU;
    return a;
  }

  function bomberTurretMount(b, id) {
    const m = S5B14_ART.mounts[id] || [0, 0];
    return { x: b.x + m[0], y: b.y + m[1] + (id.startsWith('laser') ? BOMBER_TURRET_MOUNT_Y_OFFSET : 0) };
  }

  function stepBomberTurretAngles(b, dt, target) {
    const X = initBomberFX(b);
    const r = rankIdx();
    const slewRate = [3.6, 4.4, 5.2, 6.2, 7.0][r];
    for (const id of ['laserL', 'laserR']) {
      X.recoil[id] = Math.max(0, (X.recoil[id] || 0) - dt * 4.5);
      X.muzzleFlash[id] = Math.max(0, (X.muzzleFlash[id] || 0) - dt);
      if (!s5b14Live(b, id)) {
        X.charge[id] = 0;
        continue;
      }
      const bm = X.beams.find(q => q.id === id);
      if (bm) {
        // 1:1 laser-beam angle lock! Barrel ALWAYS points directly down the live laser beam!
        X.ang[id] = bm.angle;
        X.wantAng[id] = bm.angle;
        X.charge[id] = 1.0;
        X.flipDir[id] = 0;
        continue;
      }
      const mp = bomberTurretMount(b, id);
      if (X.mode === 'brake_drop') {
        // Mirrored symmetric 180-deg flip-over! Left cannon sweeps CW through West, Right sweeps CCW through East!
        const want = target ? Math.atan2(target.y - mp.y, target.x - mp.x) : (-Math.PI / 2);
        const clampedRear = clamp(wrapAngle(want - (-Math.PI / 2)), -0.95, 0.95) - Math.PI / 2;
        X.wantAng[id] = clampedRear;
        const diff = wrapAngle(X.wantAng[id] - X.ang[id]);
        if (Math.abs(diff) > 0.28 && X.flipDir[id]) {
          X.ang[id] = wrapAngle(X.ang[id] + X.flipDir[id] * Math.min(Math.abs(diff), (slewRate * 1.18) * dt));
        } else {
          X.flipDir[id] = 0;
          X.ang[id] = wrapAngle(X.ang[id] + clamp(diff, -slewRate * dt, slewRate * dt));
        }
        X.charge[id] = Math.max(0.28, (X.charge[id] || 0) * 0.96);
      } else if (X.mode === 'rear_lock') {
        const L0 = X.rearLocked.find(q => q.id === id);
        if (L0) X.wantAng[id] = L0.angle;
        const diff = wrapAngle(X.wantAng[id] - X.ang[id]);
        X.ang[id] = wrapAngle(X.ang[id] + clamp(diff, -slewRate * 1.3 * dt, slewRate * 1.3 * dt));
        X.charge[id] = clamp(X.t / Math.max(0.1, X.dur), 0.25, 1.0);
      } else if (X.mode === 'super_charge') {
        X.wantAng[id] = (X.superAim ?? Math.PI / 2) + (id === 'laserL' ? 0.03 : -0.03);
        const diff = wrapAngle(X.wantAng[id] - X.ang[id]);
        X.ang[id] = wrapAngle(X.ang[id] + clamp(diff, -slewRate * 1.2 * dt, slewRate * 1.2 * dt));
        X.charge[id] = clamp(X.t / Math.max(0.1, X.dur), 0.25, 1.0);
      } else if (X.mode === 'brake_recover') {
        X.wantAng[id] = Math.PI / 2;
        const diff = wrapAngle(X.wantAng[id] - X.ang[id]);
        if (Math.abs(diff) > 0.28 && X.flipDir[id]) {
          X.ang[id] = wrapAngle(X.ang[id] + X.flipDir[id] * Math.min(Math.abs(diff), (slewRate * 1.18) * dt));
        } else {
          X.flipDir[id] = 0;
          X.ang[id] = wrapAngle(X.ang[id] + clamp(diff, -slewRate * dt, slewRate * dt));
        }
        X.charge[id] = Math.max(0, (X.charge[id] || 0) - dt * 2.2);
      } else {
        // Default active continuous degree-tracking of player!
        const aim = target ? Math.atan2(target.y - mp.y, target.x - mp.x) : (Math.PI / 2);
        const rel = clamp(wrapAngle(aim - Math.PI / 2), -1.05, 1.05);
        X.wantAng[id] = Math.PI / 2 + rel;
        const diff = wrapAngle(X.wantAng[id] - X.ang[id]);
        X.ang[id] = wrapAngle(X.ang[id] + clamp(diff, -slewRate * dt, slewRate * dt));
        const locking = !!(b._s5b14 && b._s5b14.phase === 'lock' && !X.mode);
        X.charge[id] = locking
          ? clamp((b._s5b14.t || 0) / Math.max(0.1, b._s5b14.warn || 0.8), 0.25, 1.0)
          : Math.max(0, (X.charge[id] || 0) - dt * 1.8);
      }
    }
    // Keep legacy cannonRot roughly synced for any fallback consumers
    const avg = (X.ang.laserL + X.ang.laserR) * 0.5;
    X.cannonRot = (((Math.PI / 2 - avg) / TAU) * 16 + 16) % 16;
  }

  // Exact cannon muzzle tip using the turret's real continuous radian angle + barrel recoil kickback!
  function bomberCannonTip(b, id) {
    const X = initBomberFX(b);
    const mp = bomberTurretMount(b, id);
    const ang = Number.isFinite(X.ang?.[id]) ? X.ang[id] : (Math.PI / 2);
    const kick = (X.recoil?.[id] || 0) * 6.5;
    const reach = Math.max(12, BOMBER_TURRET_TIP_REACH - kick);
    return {
      x: mp.x + Math.cos(ang) * reach,
      y: mp.y + Math.sin(ang) * reach,
      ang,
    };
  }

  function fireBomberTurretSnapVolley(b, target) {
    const X = initBomberFX(b), guns = s5b14Guns(b);
    if (!guns.length || !target) return;
    const r = rankIdx();
    const spd = 4.5 + r * 0.35;
    for (const id of guns) {
      const tip = bomberCannonTip(b, id);
      const aim = Math.atan2(target.y - tip.y, target.x - tip.x);
      // Only fire along the barrel's true facing angle so bullets NEVER fly sideways out of a turret!
      const err = Math.abs(wrapAngle(aim - tip.ang));
      if (err > 0.52) continue;
      X.recoil[id] = 1.0;
      X.muzzleFlash[id] = 0.14;
      const perp = tip.ang + Math.PI / 2;
      for (const side of [-4.5, 4.5]) {
        const q = eShootT(tip.x + Math.cos(perp) * side, tip.y + Math.sin(perp) * side, tip.ang, spd, 's5fracture', {
          owner: b, noMuzzle: true, silent: true, w: 9, h: 24
        });
        if (q && !q.dead) {
          q._s511Kind = 'slug';
          q._s5b14Owner = b;
          q._noArsenal = true;
          q._weaponProof = true;
          q._shootable = false;
        }
      }
    }
    S5AB.stat.turretVolleys++;
    try { Audio.SFX.enemyPulseLaserAlien?.(); } catch (_e) {}
  }

  function spawnBomberSmoke(x, y, big, fiery) {
    S5AB.smokes.push({
      x: x + (Math.random() - 0.5) * 10,
      y: y + (Math.random() - 0.5) * 8,
      vx: (Math.random() - 0.5) * 20,
      vy: 48 + Math.random() * 44, // drifts downward in crisp trailing space-wake ribbon!
      t: 0,
      life: big ? (0.52 + Math.random() * 0.24) : (0.38 + Math.random() * 0.18),
      sz: big ? (24 + Math.random() * 10) : (18 + Math.random() * 8),
      rot: Math.random() * TAU,
      fiery: !!fiery,
    });
    if (S5AB.smokes.length > 28) S5AB.smokes.shift();
    S5AB.stat.smokePuffs++;
  }

  function spawnBomberSeeker(b, sx, sy, angle) {
    const q = eShootT(sx, sy, angle, 3.2 + rankIdx() * 0.25, 'emissile', { owner: b, w: 16, h: 28, silent: true });
    if (q && !q.dead) {
      q._s5abSeeker = true;
      q._s5b14Owner = b;
      q._shootable = true;
      q._weaponProof = false;
      q.hp = 3;
      q.homing = true;
      q.turn = 0.055;
      q.life = 7.0;
    }
    S5AB.stat.seekersFired++;
    try { Audio.SFX.enemyMissile?.(); } catch (_e) {}
    return q;
  }

  // Record exact per-module hit flash every time ANY player weapon strikes Eclipse Bomber!
  if (S5AB.base.bomberHit) {
    siegeBomberHit = function (b, dmg, x, y, id) {
      if (isS5Bomber(b) && !b.dead && !b.enter && dmg > 0) {
        const X = initBomberFX(b);
        const target = id || (typeof siegeBomberAt === 'function' && Number.isFinite(x) && Number.isFinite(y)
          ? siegeBomberAt(b, x, y, Math.max(4, (_dmgBullet?.w || 0) * 0.4))
          : null);
        const closed = b._bomber?.parts?.some(p => p.hp > 0);
        const hitId = (target && target !== 'core') ? target : (!closed ? 'core' : null);
        if (hitId) {
          X.partFlash[hitId] = 0.16;
          S5AB.stat.partFlashes++;
        }
      }
      return S5AB.base.bomberHit.apply(this, arguments);
    };
  }

  function enterBomberMode(b, mode) {
    const M = b._s5b14, X = initBomberFX(b), r = rankIdx();
    const L = camLeftX(), R = camRightX(), mid = (L + R) * 0.5;
    const T = typeof targetShip === 'function' ? targetShip(b.x, b.y) : { x: mid, y: VH - 80 };
    const guns = s5b14Guns(b);

    // SAFETY RULE: If BOTH laser cannons are destroyed, NEVER enter a laser-beam state!
    if ((mode === 'wing_beam' || mode === 'super_charge' || mode === 'super_fire') && !guns.length) {
      mode = (X.cycleCount % 2 === 0) ? 'burn_ram_warn' : 'brake_warn';
    }

    X.mode = mode;
    X.t = 0;
    X.fromX = b.x;
    X.fromY = b.y;
    M.air = false;
    M.fore = false;
    M.depth = 1;
    M.head = 0; // Hull ALWAYS stays cleanly facing NORTH!
    b._s4MiniSafe = false;

    if (mode === 'wing_beam') {
      X.wantCannonRot = 0;
      X.dur = [0.95, 1.05, 1.15, 1.25, 1.35][r];
      const oneGun = guns.length === 1;
      X.beams = guns.map(id => {
        const mp = bomberTurretMount(b, id);
        const aim = Math.PI / 2 + clamp(wrapAngle(Math.atan2(T.y - mp.y, T.x - mp.x) - Math.PI / 2), -0.58, 0.58);
        const sideSign = id === 'laserL' ? 1 : -1;
        const startA = aim + sideSign * (oneGun ? 0 : 0.10);
        X.ang[id] = startA;
        X.recoil[id] = 1.0;
        X.muzzleFlash[id] = 0.22;
        const p = bomberCannonTip(b, id);
        const sweepBase = [0.16, 0.22, 0.28, 0.34, 0.40][r] * (oneGun ? 1.35 : 1.0);
        return { id, x: p.x, y: p.y, angle: startA, sweep: -sideSign * sweepBase, width: oneGun ? 30 : 24, isSuper: false, t: 0, life: X.dur };
      });
      S5AB.stat.wingBeamsFired++;
      shake = Math.max(shake || 0, 5);
      try { Audio.SFX.enemyHeavyLaser?.(); } catch (_e) {}
    } else if (mode === 'super_charge') {
      X.wantCannonRot = 0;
      X.dur = [1.15, 1.02, 0.90, 0.80, 0.72][r];
      X.beams = [];
      X.superAim = Math.PI / 2 + clamp(wrapAngle(Math.atan2(T.y - b.y, T.x - b.x) - Math.PI / 2), -0.44, 0.44);
      if (typeof floatText === 'function') floatText(b.x, b.y - 42, 'OVERCHARGED LASER!', '#ff4438');
      try { Audio.SFX.bossWeaponCharge?.(); } catch (_e) {}
    } else if (mode === 'super_fire') {
      X.wantCannonRot = 0;
      X.dur = [1.20, 1.32, 1.44, 1.54, 1.64][r];
      const sw = (T.x >= b.x ? 1 : -1) * [0.12, 0.18, 0.24, 0.30, 0.36][r];
      // Fires ONLY from the surviving modular laser cannon(s) — NEVER out of flat belly!
      X.beams = guns.map(id => {
        const sideSign = id === 'laserL' ? 1 : -1;
        const startA = X.superAim + sideSign * 0.04;
        X.ang[id] = startA;
        X.recoil[id] = 1.0;
        X.muzzleFlash[id] = 0.26;
        const p = bomberCannonTip(b, id);
        return { id, x: p.x, y: p.y, angle: startA, sweep: sw, width: guns.length === 1 ? 42 : 34, isSuper: true, t: 0, life: X.dur };
      });
      S5AB.stat.wingBeamsFired++;
      shake = Math.max(shake || 0, 9);
      try { Audio.SFX.enemyHeavyLaser?.(); } catch (_e) {}
    } else if (mode === 'brake_warn') {
      X.dur = [0.80, 0.72, 0.65, 0.58, 0.52][r];
      X.beams = [];
      // Brake behind us to the SOUTH, strictly 100% ON-SCREEN (clamped >= 140px from edges so wings NEVER clip!)
      X.flankSide = (T.x > mid) ? -1 : 1;
      X.brakeTargetX = clamp(X.flankSide < 0 ? L + 148 : R - 148, L + 138, R - 138);
      X.brakeTargetY = clamp(VH - 94, viewTopY() + 300, VH - 84);
      S5AB.stat.airbrakesStarted++;
      if (typeof floatText === 'function') floatText(b.x, b.y - 40, 'AIRBRAKE REAR FLANK!', '#ff5544');
      try { Audio.SFX.dangerAlert?.(); Audio.SFX.jetDash?.(); } catch (_e) {}
    } else if (mode === 'brake_drop') {
      X.dur = [1.02, 0.94, 0.86, 0.78, 0.72][r];
      X.wantCannonRot = 8; // Modular turrets visibly flip 180 deg in mirrored arcs to aim NORTH at Axel's tail!
      X.flipDir.laserL = 1;   // CW through West (+90 -> 180 -> -90)
      X.flipDir.laserR = -1;  // CCW through East (+90 -> 0 -> -90)
      S5AB.stat.cannonSwivels++;
      try { Audio.SFX.chargeDash?.(); } catch (_e) {}
    } else if (mode === 'rear_lock') {
      X.wantCannonRot = 8;
      X.dur = [0.82, 0.72, 0.64, 0.56, 0.50][r];
      if (guns.length) {
        X.rearLocked = guns.map(id => {
          const mp = bomberTurretMount(b, id);
          const aimUp = Math.atan2(T.y - mp.y, T.x - mp.x);
          return { id, angle: aimUp };
        });
        try { Audio.SFX.bossWeaponCharge?.(); } catch (_e) {}
      } else {
        // Cannons destroyed -> lock on 16-bit Seeker Missiles from dorsal bay instead of magic lasers!
        X.rearLocked = [];
        X.seekerShot = 0;
        X.seekerCd = 0.05;
        if (typeof floatText === 'function') floatText(b.x, b.y - 44, 'SEEKER BARRAGE!', '#ffaa38');
        try { Audio.SFX.dangerAlert?.(); } catch (_e) {}
      }
    } else if (mode === 'rear_beam') {
      X.wantCannonRot = 8;
      if (guns.length && X.rearLocked.length) {
        X.dur = [1.05, 1.15, 1.25, 1.35, 1.45][r];
        const sw = (Math.sin(Math.atan2(T.y - b.y, T.x - b.x) - X.rearLocked[0].angle) >= 0 ? 1 : -1) * [0.16, 0.22, 0.28, 0.34, 0.40][r];
        X.beams = X.rearLocked.filter(L0 => s5b14Live(b, L0.id)).map(L0 => {
          X.ang[L0.id] = L0.angle;
          X.recoil[L0.id] = 1.0;
          X.muzzleFlash[L0.id] = 0.24;
          const p = bomberCannonTip(b, L0.id);
          return { id: L0.id, x: p.x, y: p.y, angle: L0.angle, sweep: sw, width: guns.length === 1 ? 30 : 24, isSuper: false, t: 0, life: X.dur };
        });
        S5AB.stat.rearBeamsFired++;
        shake = Math.max(shake || 0, 7);
        try { Audio.SFX.enemyHeavyLaser?.(); } catch (_e) {}
      } else {
        // Cannon-less Desperation Seeker Salvo from behind us!
        X.dur = 1.45;
        X.seekerShot = 0;
        X.seekerCd = 0;
      }
    } else if (mode === 'brake_recover') {
      X.dur = 0.85;
      X.beams = [];
      X.wantCannonRot = 0; // Rotate turrets cleanly back 180 deg in mirrored arcs as he climbs back ahead!
      X.flipDir.laserL = -1;  // CCW back through West (-90 -> 180 -> +90)
      X.flipDir.laserR = 1;   // CW back through East (-90 -> 0 -> +90)
      try { Audio.SFX.jetDash?.(); } catch (_e) {}
    } else if (mode === 'burn_ram_warn') {
      // Cannon-less Desperation Move: Smoking Afterburner Dive-Ram + Trail Plasma Mines!
      X.dur = [0.95, 0.85, 0.76, 0.68, 0.62][r];
      X.beams = [];
      X.ramLaneX = clamp(T.x, L + 120, R - 120);
      S5AB.stat.burnRams++;
      if (typeof floatText === 'function') floatText(b.x, b.y - 42, 'OVERDRIVE BURN DIVE!', '#ff5522');
      try { Audio.SFX.dangerAlert?.(); Audio.SFX.bossWeaponCharge?.(); } catch (_e) {}
    } else if (mode === 'burn_ram_dive') {
      X.dur = 1.05;
      X.mineCd = 0.18;
      shake = Math.max(shake || 0, 7);
      try { Audio.SFX.chargeDash?.(); } catch (_e) {}
    } else if (mode === 'burn_ram_return') {
      X.dur = 0.88;
      try { Audio.SFX.jetDash?.(); } catch (_e) {}
    }
  }

  function tickBomberSmokesAndDamage(b, dt) {
    const X = initBomberFX(b);
    for (const k of Object.keys(X.partFlash)) X.partFlash[k] = Math.max(0, X.partFlash[k] - dt);

    // Tick active 16-bit smoke puffs
    for (const s of S5AB.smokes) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; }
    S5AB.smokes = S5AB.smokes.filter(s => s.t < s.life);

    if (b.dead || !b._bomber) return;
    X.smokeCd -= dt;
    if (X.smokeCd > 0) return;

    const hpRatio = clamp(b.hp / Math.max(1, b.maxhp), 0, 1);
    X.smokeCd = hpRatio < 0.35 ? 0.18 : (hpRatio < 0.65 ? 0.28 : 0.42);

    // 1. Crisp trailing battle smoke from 1 damaged/broken socket per pulse (readable, never obscures hull!)
    const damagedSockets = (b._bomber.parts || []).filter(p => p.hp <= 0 || (p.maxhp && p.hp / p.maxhp < 0.55));
    if (damagedSockets.length) {
      const p = damagedSockets[Math.floor(Math.random() * damagedSockets.length)];
      const mp = bomberTurretMount(b, p.id);
      if (mp) {
        const mx = mp.x, my = mp.y;
        spawnBomberSmoke(mx, my, p.hp <= 0, p.hp <= 0 && Math.random() < 0.45);
        if (p.hp <= 0 && Math.random() < 0.45 && typeof spark === 'function') spark(mx, my, '#ff6622', 1);
      }
    }
    // 2. Overall core distress smoke when heavily damaged (< 55% HP)
    if (hpRatio < 0.55) {
      spawnBomberSmoke(b.x + (Math.random() - 0.5) * 32, b.y + (Math.random() - 0.5) * 18, hpRatio < 0.30, hpRatio < 0.35);
    }
  }

  function tickBomberSpecial(b, dt) {
    const M = b._s5b14, B = b._bomber, X = b._s5ab;
    const L = camLeftX(), R = camRightX(), mid = (L + R) * 0.5;
    const T = typeof targetShip === 'function' ? targetShip(b.x, b.y) : { x: mid, y: VH - 80 };
    X.t += dt; M.clock += dt; M.t += dt; B.clock += dt; B.t += dt;
    b.flash = Math.max(0, (b.flash || 0) - dt);
    for (const p of B.parts) p.flash = Math.max(0, p.flash - dt);
    M.head = 0; // Always keep Eclipse Bomber facing NORTH cleanly!

    // Tick active 16-bit crimson laser beams (drop immediately if that cannon gets blown off mid-beam!)
    for (const bm of X.beams) {
      bm.t += dt;
      bm.angle += bm.sweep * dt;
      X.ang[bm.id] = bm.angle; // Turret barrel stays 1:1 locked to sweeping beam!
      const p = bomberCannonTip(b, bm.id);
      bm.x = p.x; bm.y = p.y;
      if (bm.t > 0.08 && bm.t < bm.life - 0.10 && typeof seatList === 'function' && typeof withSeat === 'function') {
        const ex = bm.x + Math.cos(bm.angle) * 1100, ey = bm.y + Math.sin(bm.angle) * 1100;
        for (const seat of seatList()) {
          withSeat(seat, () => {
            if (segmentHitPlayer(bm.x, bm.y, ex, ey, bm.width * 0.36)) playerHit();
          });
        }
      }
    }
    X.beams = X.beams.filter(bm => bm.t < bm.life && s5b14Live(b, bm.id));

    // Smooth continuous degree-rotation + recoil + charge update for both modular turrets!
    stepBomberTurretAngles(b, dt, T);

    if (X.mode === 'wing_beam' || X.mode === 'super_fire') {
      b.y = X.fromY - Math.sin(clamp(X.t / X.dur, 0, 1) * Math.PI) * 9;
      if (X.t >= X.dur || !X.beams.length) {
        X.beams = [];
        X.cycleCount++;
        if (X.mode === 'wing_beam') enterBomberMode(b, 'brake_warn');
        else { X.mode = null; s5b14Mode(b, s5b14Guns(b).length ? 'stalk' : 'core-barrage'); }
      }
    } else if (X.mode === 'super_charge') {
      const u = clamp(X.t / X.dur, 0, 1);
      if (u < 0.45) {
        b.x += clamp(clamp(T.x, L + 135, R - 135) - b.x, -120 * dt, 120 * dt);
        X.superAim = Math.PI / 2 + clamp(Math.atan2(T.y - b.y, T.x - b.x) - Math.PI / 2, -0.22, 0.22);
      } else {
        b.x += Math.sin(X.t * 62) * 2.2;
      }
      if (typeof combatWarningTick === 'function') combatWarningTick(b, 's5ab-super', X.t, X.dur);
      if (X.t >= X.dur) enterBomberMode(b, 'super_fire');
    } else if (X.mode === 'brake_warn') {
      b.x = X.fromX + Math.sin(X.t * 54) * 3.0;
      if (typeof combatWarningTick === 'function') combatWarningTick(b, 's5ab-brake', X.t, X.dur);
      if (X.t >= X.dur) enterBomberMode(b, 'brake_drop');
    } else if (X.mode === 'brake_drop') {
      const u = clamp(X.t / X.dur, 0, 1), e = u * u * (3 - 2 * u);
      const arcOut = Math.sin(u * Math.PI) * 38 * X.flankSide;
      // Keep 100% INSIDE screen margins so his wings NEVER get cut off!
      b.x = clamp(lerp(X.fromX, X.brakeTargetX, e) + arcOut, L + 128, R - 128);
      b.y = lerp(X.fromY, X.brakeTargetY, e);
      if (u >= 1) enterBomberMode(b, 'rear_lock');
    } else if (X.mode === 'rear_lock') {
      b.x = clamp(X.fromX + Math.sin(X.t * 28) * 1.5, L + 128, R - 128);
      if (X.rearLocked.length && X.t < X.dur * 0.68) {
        for (const L0 of X.rearLocked) {
          const mp = bomberTurretMount(b, L0.id);
          L0.angle = Math.atan2(T.y - mp.y, T.x - mp.x);
        }
      }
      if (typeof combatWarningTick === 'function') combatWarningTick(b, 's5ab-rear', X.t, X.dur);
      if (X.t >= X.dur) enterBomberMode(b, 'rear_beam');
    } else if (X.mode === 'rear_beam') {
      if (X.beams.length) {
        b.y = clamp(X.fromY + Math.sin(clamp(X.t / X.dur, 0, 1) * Math.PI) * 7, viewTopY() + 260, VH - 78);
      } else {
        // Cannon-less Desperation: fire staggered 16-bit Crimson Seeker Missiles from behind us!
        X.seekerCd -= dt;
        const maxS = 4 + rankIdx();
        if (X.seekerShot < maxS && X.seekerCd <= 0) {
          const side = (X.seekerShot % 2 === 0) ? -1 : 1;
          spawnBomberSeeker(b, b.x + side * 26, b.y - 36, -Math.PI / 2 + side * 0.35);
          X.seekerShot++;
          X.seekerCd = 0.24;
        }
      }
      if (X.t >= X.dur) { X.beams = []; enterBomberMode(b, 'brake_recover'); }
    } else if (X.mode === 'brake_recover') {
      const u = clamp(X.t / X.dur, 0, 1), e = u * u * (3 - 2 * u);
      b.x = lerp(X.fromX, mid, e);
      b.y = lerp(X.fromY, b.ty || 138, e);
      if (u >= 1) {
        if (s5b14Guns(b).length) enterBomberMode(b, 'super_charge');
        else enterBomberMode(b, 'burn_ram_warn');
      }
    } else if (X.mode === 'burn_ram_warn') {
      const u = clamp(X.t / X.dur, 0, 1);
      if (u < 0.55) X.ramLaneX = clamp(T.x, L + 128, R - 128);
      b.x += clamp(X.ramLaneX - b.x, -190 * dt, 190 * dt);
      b.y = (b.ty || 138) + Math.sin(X.t * 48) * 2.5;
      if (X.t >= X.dur) enterBomberMode(b, 'burn_ram_dive');
    } else if (X.mode === 'burn_ram_dive') {
      const u = clamp(X.t / X.dur, 0, 1);
      b.y = lerp(X.fromY, VH - 84, u * u);
      // Drop staggered radial crimson plasma bursts along his burning wake!
      X.mineCd -= dt;
      if (X.mineCd <= 0 && u < 0.85) {
        X.mineCd = 0.22;
        spawnBomberSmoke(b.x, b.y + 38, true, true);
        for (const off of [-0.55, 0.55]) {
          const q = eShootT(b.x, b.y + 20, Math.PI / 2 + off, 3.3, 's6orb', { owner: b, w: 12, h: 12, silent: true });
          if (q) { q._s5b14Owner = b; q._shootable = false; }
        }
      }
      if (u >= 1) enterBomberMode(b, 'burn_ram_return');
    } else if (X.mode === 'burn_ram_return') {
      const u = clamp(X.t / X.dur, 0, 1), e = u * u * (3 - 2 * u);
      b.x = lerp(X.fromX, mid, e);
      b.y = lerp(X.fromY, b.ty || 138, e);
      if (u >= 1) {
        X.cycleCount++;
        X.mode = null;
        s5b14Mode(b, 'core-barrage');
      }
    }
    b._drawY = b.y;
  }

  function drawBomberAnimatedThrusters(b) {
    if (!b._s5b14 || b._s5b14.air || b.dead || !XART.rdy('s5ab_thruster')) return;
    const X = initBomberFX(b);
    const im = XART.get('s5ab_thruster');
    const dashing = ['brake_recover', 'burn_ram_dive', 'burn_ram_return'].includes(X.mode);
    const braking = ['brake_warn', 'brake_drop'].includes(X.mode);
    const flick = 0.86 + 0.22 * ((Math.floor(S5AB.clock * 28) % 3) * 0.5);
    const hScale = dashing ? 1.55 : (braking ? 0.45 : 1.0);
    for (const id of ['engineL', 'engineR']) {
      if (!s5b14Live(b, id)) continue;
      const m = S5B14_ART.mounts[id];
      const nx = b.x + m[0], ny = b.y + m[1] + 49;
      const pw = Math.round(38 * (dashing ? 1.15 : 1.0));
      const ph = Math.round(52 * hScale * flick);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(im, Math.round(nx - pw / 2), Math.round(ny - 6), pw, ph);
      ctx.restore();
    }
  }

  function drawBomberModularHullAndFlashes(b) {
    const M = b._s5b14, X = initBomberFX(b);
    if (!M || M.air || b.dead || typeof s5b14Blit !== 'function') return false;
    const hullHead = 0; // Always NORTH!

    // 1. Always-on animated 16-bit engine thrusters behind engine nozzles!
    drawBomberAnimatedThrusters(b);

    // 2. Core hull + crisp translucent per-module hit flash if core was struck!
    s5b14Blit('core_cruise', hullHead, b.x, b.y, false);
    if (X.partFlash.core > 0 || b.flash > 0) {
      ctx.save();
      ctx.globalAlpha = clamp(Math.max(X.partFlash.core, b.flash) * 3.2, 0.18, 0.42);
      s5b14Blit('core_cruise', hullHead, b.x, b.y, true);
      ctx.restore();
    }

    // 2B. Subtle crimson reactor/cockpit idle glow pulse on Eclipse Bomber core!
    {
      const gPulse = 0.42 + 0.32 * Math.sin(S5AB.clock * 6.5);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const cg = ctx.createRadialGradient(b.x, b.y - 34, 1, b.x, b.y - 34, 24);
      cg.addColorStop(0, `rgba(255, 72, 92, ${(0.34 * gPulse).toFixed(3)})`);
      cg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath(); ctx.arc(Math.round(b.x), Math.round(b.y - 34), 24, 0, TAU); ctx.fill();
      ctx.restore();
    }

    // 3. Wing Engines + crisp per-module translucent hit flashes!
    for (const id of ['engineL', 'engineR']) {
      if (!s5b14Live(b, id)) continue;
      const m = S5B14_ART.mounts[id];
      const px = b.x + m[0], py = b.y + m[1];
      s5b14Blit('engine_cruise', hullHead, px, py, false);
      const partObj = b._bomber?.parts?.find(q => q.id === id);
      const fl = Math.max(X.partFlash[id] || 0, partObj?.flash || 0);
      if (fl > 0) {
        ctx.save();
        ctx.globalAlpha = clamp(fl * 3.4, 0.20, 0.46);
        s5b14Blit('engine_cruise', hullHead, px, py, true);
        ctx.restore();
      }
    }

    // 4. TRULY MODULAR CONTINUOUS DEGREE-ROTATING & 180-FLIPPING LASER CANNON TURRETS!
    const useHQTurret = typeof XART !== 'undefined' && XART.rdy('s5ab_cannon');
    const imBase = useHQTurret ? XART.get('s5ab_cannon') : null;
    const imChg = (typeof XART !== 'undefined' && XART.rdy('s5ab_cannon_chg')) ? XART.get('s5ab_cannon_chg') : null;
    const imWrk = (typeof XART !== 'undefined' && XART.rdy('s5ab_cannon_wrk')) ? XART.get('s5ab_cannon_wrk') : null;
    const sz = BOMBER_TURRET_DRAW_SZ;

    for (const id of ['laserL', 'laserR']) {
      const mp = bomberTurretMount(b, id);
      const live = s5b14Live(b, id);

      if (!live) {
        // Destroyed modular cannon -> scorched circular crater socket wreck with sparking conduits!
        if (imWrk) {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.translate(Math.round(mp.x), Math.round(mp.y));
          if (id === 'laserR') ctx.scale(-1, 1);
          ctx.drawImage(imWrk, Math.round(-sz / 2), Math.round(-sz / 2), sz, sz);
          // Occasional orange-red electrical short-circuit glow inside crater!
          const spk = Math.sin(S5AB.clock * 23 + (id === 'laserL' ? 0 : 2.1));
          if (spk > 0.65) {
            ctx.globalCompositeOperation = 'lighter';
            const sg = ctx.createRadialGradient(0, 0, 1, 0, 0, 18);
            sg.addColorStop(0, 'rgba(255, 130, 52, 0.55)');
            sg.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = sg;
            ctx.beginPath(); ctx.arc(0, 0, 18, 0, TAU); ctx.fill();
          }
          ctx.restore();
        }
        continue;
      }

      if (!useHQTurret) {
        const cannonFrame = ((Math.round(X.cannonRot) % 16) + 16) % 16;
        s5b14Blit('cannon_cruise', cannonFrame, mp.x, mp.y - BOMBER_TURRET_MOUNT_Y_OFFSET, false);
        continue;
      }

      const ang = Number.isFinite(X.ang?.[id]) ? X.ang[id] : (Math.PI / 2);
      const chg = clamp(X.charge?.[id] || 0, 0, 1);
      const kick = (X.recoil?.[id] || 0) * 6.5;
      const flipping = (X.mode === 'brake_drop' || X.mode === 'brake_recover') && Math.abs(Math.cos(ang)) > 0.25;
      // Subtle mechanical servo pitch foreshortening as barrel flips past 0/180 deg!
      const flipPitch = flipping ? (1 - 0.14 * Math.abs(Math.cos(ang))) : 1;
      const partObj = b._bomber?.parts?.find(q => q.id === id);
      const fl = Math.max(X.partFlash[id] || 0, partObj?.flash || 0);

      // Recoil kicks barrel backward opposite its true aiming angle while circular mount ring stays anchored!
      const rx = mp.x - Math.cos(ang) * (kick * 0.42);
      const ry = mp.y - Math.sin(ang) * (kick * 0.42);

      ctx.save();
      ctx.translate(Math.round(rx), Math.round(ry));
      ctx.rotate(ang - Math.PI / 2);
      if (flipPitch < 0.995) ctx.scale(1, flipPitch);
      ctx.imageSmoothingEnabled = false;

      // Subtle glowing rotary servo ring pulse while turret is actively slewing/flipping!
      if (flipping || chg > 0.15) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = flipping
          ? `rgba(110, 235, 255, ${(0.35 + 0.25 * Math.sin(S5AB.clock * 26)).toFixed(3)})`
          : `rgba(255, 68, 72, ${(0.22 + chg * 0.45).toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, Math.round(sz * 0.23), 0, TAU);
        ctx.stroke();
        ctx.restore();
      }

      // Base dark-gunmetal circular rotary laser cannon turret
      ctx.drawImage(imBase, Math.round(-sz / 2), Math.round(-sz / 2), sz, sz);

      // Smoothly cross-fade in the blazing white-hot OVERCHARGED turret frame as charge ramps 0 -> 1!
      if (imChg && chg > 0.04) {
        ctx.save();
        ctx.globalAlpha = clamp(chg * (0.78 + 0.22 * Math.sin(S5AB.clock * 32)), 0, 1);
        ctx.drawImage(imChg, Math.round(-sz / 2), Math.round(-sz / 2), sz, sz);
        ctx.restore();
      }

      // Crisp translucent additive hit flash strictly matching the rotated turret (NEVER solid white!)
      if (fl > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = clamp(fl * 3.2, 0.18, 0.46);
        ctx.drawImage(imChg || imBase, Math.round(-sz / 2), Math.round(-sz / 2), sz, sz);
        ctx.restore();
      }
      ctx.restore();

      // Quick crisp muzzle starburst flash on barrel tip when firing snap plasma volleys!
      if ((X.muzzleFlash?.[id] || 0) > 0 && XART.rdy('s5ab_red_muzzle')) {
        const tip = bomberCannonTip(b, id);
        const mf = clamp(X.muzzleFlash[id] / 0.20, 0, 1);
        const msz = Math.round(28 + mf * 26);
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = mf;
        ctx.translate(Math.round(tip.x), Math.round(tip.y));
        ctx.rotate(S5AB.clock * 16);
        ctx.drawImage(XART.get('s5ab_red_muzzle'), Math.round(-msz / 2), Math.round(-msz / 2), msz, msz);
        ctx.restore();
      }
    }
    return true;
  }

  function drawBomberSightline(x, y, ang, u, isSuper) {
    const k = clamp(u, 0, 1);
    const len = 980;
    const ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len;
    const pulse = 0.55 + 0.45 * Math.sin(S5AB.clock * (24 + k * 22));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // Soft outer crimson lock glow
    ctx.strokeStyle = `rgba(255, 42, 68, ${((0.18 + k * 0.34) * pulse).toFixed(3)})`;
    ctx.lineWidth = (isSuper ? 10 : 6) * (0.45 + k * 0.55);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ex, ey); ctx.stroke();
    // Crisp needle-sharp targeting laser sightline!
    ctx.strokeStyle = `rgba(255, 195, 205, ${(0.45 + k * 0.52).toFixed(3)})`;
    ctx.lineWidth = isSuper ? 2.4 : 1.6;
    ctx.setLineDash(k > 0.72 ? [] : [12, 8]);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.restore();
  }

  function drawBomber16BitFX(b) {
    const M = b._s5b14, X = initBomberFX(b);
    if (!M || b.dead) return;
    warmHQ();

    // 1. Progressive 16-bit Battle Smoke Puffs!
    if (S5AB.smokes.length && XART.rdy('s5ab_smoke')) {
      const sim = XART.get('s5ab_smoke');
      for (const s of S5AB.smokes) {
        const u = clamp(s.t / s.life, 0, 1);
        const sz = Math.round(s.sz * (0.65 + u * 0.85));
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.globalAlpha = clamp((1 - u) * 0.68, 0, 1);
        ctx.translate(Math.round(s.x), Math.round(s.y));
        ctx.rotate(s.rot + u * 0.6);
        ctx.drawImage(sim, Math.round(-sz / 2), Math.round(-sz / 2), sz, sz);
        ctx.restore();
      }
    }

    // 2. Wing Cannon Lock-On Barrel-Aligned Sightlines + 16-bit Muzzle Starbursts during 'lock' or 'super_charge'
    if (((M.phase === 'lock' && !X.mode) || X.mode === 'super_charge') && XART.rdy('s5ab_red_muzzle')) {
      const u = X.mode === 'super_charge' ? clamp(X.t / X.dur, 0, 1) : clamp(M.t / Math.max(0.1, M.warn || 1), 0, 1);
      const isSup = X.mode === 'super_charge';
      const im = XART.get(isSup ? 's5ab_red_core' : 's5ab_red_muzzle');
      for (const id of s5b14Guns(b)) {
        const p = bomberCannonTip(b, id);
        drawBomberSightline(p.x, p.y, p.ang, u, isSup);
        const sz = Math.round((isSup ? 32 : 22) + u * 48);
        ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalCompositeOperation = 'lighter';
        ctx.translate(Math.round(p.x), Math.round(p.y)); ctx.rotate(S5AB.clock * 11);
        ctx.drawImage(im, Math.round(-sz / 2), Math.round(-sz / 2), sz, sz);
        ctx.restore();
      }
    }

    // 3. 16-Bit Retro-Airbrake Flames + 16-Bit Triple Chevron Warning Arrows (NO blurry HTML circles!)
    if (X.mode === 'brake_warn' || X.mode === 'brake_drop') {
      if (XART.rdy('s5ab_airbrake')) {
        const aim = XART.get('s5ab_airbrake');
        const fl = 0.85 + 0.25 * (Math.floor(S5AB.clock * 26) % 2);
        for (const side of [-1, 1]) {
          // Upward-pointing forward retro-thruster brakes flaring off both wing pods!
          const rx = b.x + side * 72, ry = b.y - 26;
          const rw = Math.round(34 * fl), rh = Math.round(58 * fl);
          ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalCompositeOperation = 'lighter';
          ctx.translate(Math.round(rx), Math.round(ry));
          ctx.rotate(Math.PI); // Retro brake points FORWARD (North) to decelerate backward (South)!
          ctx.drawImage(aim, Math.round(-rw / 2), Math.round(-8), rw, rh);
          ctx.restore();
        }
      }
      if (X.mode === 'brake_warn' && XART.rdy('s5ab_chevron')) {
        const cim = XART.get('s5ab_chevron');
        const pulse = 0.55 + 0.45 * Math.sin(S5AB.clock * 26);
        for (let i = 0; i < 3; i++) {
          const u = (i + ((S5AB.clock * 2.2) % 1)) / 3;
          const cx = lerp(b.x, X.brakeTargetX, u) + Math.sin(u * Math.PI) * 32 * X.flankSide;
          const cy = lerp(b.y + 42, X.brakeTargetY, u);
          ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = pulse;
          ctx.drawImage(cim, Math.round(cx - 18), Math.round(cy - 30), 36, 60);
          ctx.restore();
        }
      }
    }

    // 4. Burning Ram Dive 16-Bit Triple Chevron Warning Lane!
    if (X.mode === 'burn_ram_warn' && XART.rdy('s5ab_chevron')) {
      const cim = XART.get('s5ab_chevron');
      const pulse = 0.55 + 0.45 * Math.sin(S5AB.clock * 30);
      for (let i = 0; i < 4; i++) {
        const cy = b.y + 68 + ((i * 92 + S5AB.clock * 260) % 360);
        ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = pulse;
        ctx.drawImage(cim, Math.round(X.ramLaneX - 24), Math.round(cy - 36), 48, 72);
        ctx.restore();
      }
    }

    // 5. Upward Barrel-Aligned Crimson Sightlines & 16-Bit Tip Charge Orbs during 'rear_lock'
    if (X.mode === 'rear_lock' && X.rearLocked.length) {
      const u = clamp(X.t / X.dur, 0, 1);
      for (const L0 of X.rearLocked) {
        if (!s5b14Live(b, L0.id)) continue;
        const p = bomberCannonTip(b, L0.id);
        drawBomberSightline(p.x, p.y, p.ang, u, false);
        if (XART.rdy('s5ab_red_muzzle')) {
          const im = XART.get('s5ab_red_muzzle'), sz = Math.round(24 + u * 44);
          ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalCompositeOperation = 'lighter';
          ctx.translate(Math.round(p.x), Math.round(p.y)); ctx.rotate(S5AB.clock * 12);
          ctx.drawImage(im, Math.round(-sz / 2), Math.round(-sz / 2), sz, sz);
          ctx.restore();
        }
      }
    }

    // 6. Active Continuous 16-Bit Pixel-Art Crimson Laser Beams (beam_crimson_16.png!)
    for (const bm of X.beams) {
      const u = clamp(bm.t / Math.max(0.05, bm.life), 0, 1);
      const fade = u < 0.08 ? u / 0.08 : (u > 0.84 ? (1 - u) / 0.16 : 1);
      const pulse = 0.92 + 0.14 * (Math.floor(S5AB.clock * 30) % 2);
      draw16BitTiledBeam(
        's5ab_beam_red', bm.x, bm.y, bm.angle, 1050,
        bm.width * pulse, bm.isSuper ? 680 : 540,
        bm.isSuper ? 's5ab_red_core' : 's5ab_red_muzzle',
        bm.isSuper ? 104 : 62, fade
      );
    }
  }

  if (S5AB.base.bomberTick) {
    siegeBomberTick = function (b, dt) {
      const step = clamp(dt || 0, 0, 0.05);
      S5AB.clock += step;
      if (isS5Bomber(b)) tickBomberSmokesAndDamage(b, step);
      if (!isS5Bomber(b) || b.dead || b.enter || b._bomber?.mode === 'entry') {
        return S5AB.base.bomberTick.apply(this, arguments);
      }
      const X = initBomberFX(b);
      if (X.mode) {
        if (!b._s5b14 && typeof s5b14Init === 'function') s5b14Init(b);
        tickBomberSpecial(b, step);
        return;
      }
      const out = S5AB.base.bomberTick.apply(this, arguments);
      const M = b._s5b14;
      if (!M || b.dead) return out;

      // Continuous real-degree turret tracking & occasional barrel-aligned snap plasma volleys during stalk!
      const T = typeof targetShip === 'function' ? targetShip(b.x, b.y) : { x: 240, y: VH - 80 };
      stepBomberTurretAngles(b, step, T);
      if (M.phase === 'stalk' && s5b14Guns(b).length) {
        X.turretShotCd -= step;
        if (X.turretShotCd <= 0) {
          fireBomberTurretSnapVolley(b, T);
          X.turretShotCd = [1.45, 1.25, 1.05, 0.88, 0.74][rankIdx()];
        }
      }

      if (M.phase === 'burst') {
        enterBomberMode(b, 'wing_beam');
        return out;
      }
      if (M.phase === 'spool' || (M.phase === 'core-barrage' && M.t >= 1.65)) {
        X.cycleCount++;
        enterBomberMode(b, (X.cycleCount % 2 === 1) ? 'brake_warn' : 'burn_ram_warn');
        return out;
      }
      if (['boost', 'charge', 'pass', 'turnback', 'return'].includes(M.phase)) {
        M.t += step * 0.45;
      }
      return out;
    };
  }

  if (S5AB.base.bomberDraw) {
    siegeBomberDraw = function (b) {
      if (!isS5Bomber(b) || !b._s5b14 || b.dead) {
        return S5AB.base.bomberDraw.apply(this, arguments);
      }
      const M = b._s5b14;
      if (M.air) {
        const out = S5AB.base.bomberDraw.apply(this, arguments);
        drawBomber16BitFX(b);
        return out;
      }
      // Draw warnings/bombs from base, then render our upgraded modular hull (always NORTH, animated blue thrusters,
      // 180-deg rotating laser cannons, crisp per-module hit flashes) + 16-bit crimson beams & smoke!
      if (typeof s5b14Warnings === 'function' && M.phase !== 'lock') s5b14Warnings(b);
      drawBomberModularHullAndFlashes(b);
      drawBomber16BitFX(b);
      return true;
    };
  }

  window.__BOF_STAGE5_ASCENT_BOMBER_1220 = S5AB;
})();
