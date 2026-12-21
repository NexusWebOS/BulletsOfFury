"use strict";
/* ==========================================================================
   STAGE 9 OVERHAUL — THE VELOCITY VOID (Director's Cut v2, 1220)
   100% Stage-9-isolated layer (zero impact on Stages 1–8):
   1. Visual Polish (Fixing every frame-audit flaw):
      - Non-blinding translucent hit flashes on ALL Stage 9 ships AND on
        Tidal Sovereign Jet's modular nacelles/keel (0.36 cyan-white / 0.62 Fire)
      - Replaces Tidal Sovereign Jet's giant flat mustard-yellow circle overlay
        during half-HP charge with an animated cyan hydro-vortex surge ring
      - Caps blocky white enemy-kill shock rings on Stage 9 into crisp aqua ripples
      - Pitch-black Leviathan Ark hangar bay interior that ONLY flashes bright
        electric cyan when a fighter launches out
      - Cleans up Current Breaker's overlapping checkerboard flight FOV cones
        into crisp readable vertical lane + staggered non-overlapping side bands
   2. Arcade-101 Wave AI & Guaranteed Elite Showcase:
      - Eliminates top-edge camping & mid-air freeze-hover: s9interceptor &
        s9comet execute sweeping diagonal S-curves facing exact flight vector
      - Guaranteed Stage 9 Elite roster every run: Abyssal Stealth Raiders
        (cloak shimmer -> uncloak retina lock -> twin rail bursts), Bioluminescent
        Kamikaze Mantas (retina lock -> curving dive), Modular Whipping-Tentacle
        Jelly-Brain (spinning 360 twin water lasers), Twin-Hull Hydro-Jets
        firing shootable curving Homing Hydro-Torpedoes with lock retinas!
      - Stage 9 Signature Shootable Hydro-Pressure Orbs -> 4-frame Vertical
        Mini Hydro-Geyser ruptures + radial aqua spray
      - Zero-Gen Pixel-Extracted Emissive Cyan Glow + World-Space Elite HP Bars
   3. Signature Set-Piece — Modular Abyssal Hydro-Carrier ("LEVIATHAN ARK"):
      - 1.6s clean sky recoup pause (all regular enemies + Stealth Raiders clear
        out BEFORE overflight!)
      - Dramatic bottom->top flyover ON TOP OF player -> full-screen descent
        with HP bar cleanly above blazing blue thrusters -> pitch-black open bay
        launching elite fighters that scale out, curve left/right & rocket NORTH
        off-screen before diving back in pincer formation -> destructible wing
        pods that physically shear off -> boss-style rupture death before
        Current Breaker enters onto a 100% spotless arena!
   4. Boss Pacing Polish (preserving Mike's bosses):
      - Rebalances Tidal Sovereign Jet miniboss (3450 HP Furious) & Current
        Breaker final boss (4800 HP Furious) across Easy–Insanity, disables
        stage9_tide_1210 stray jet clipping, adds rupture callouts & hydro arcs.
   ========================================================================== */
(function () {
  const HQ_DIR = 'assets/game/levels/stage_09/hq_overhaul/';
  const HQ_ASSETS = {
    s9hq_carrier_closed:   HQ_DIR + 'carrier_closed.png',
    s9hq_carrier_open:     HQ_DIR + 'carrier_open.png',
    s9hq_carrier_pod_l:    HQ_DIR + 'carrier_pod_l.png',
    s9hq_carrier_pod_r:    HQ_DIR + 'carrier_pod_r.png',
    s9hq_carrier_thr:      HQ_DIR + 'carrier_thruster_strip.png',
    s9hq_hydro_comet:      HQ_DIR + 'hydro_comet.png',
    s9hq_hydro_stealth:    HQ_DIR + 'hydro_stealth.png',
    s9hq_hydro_orb_strip:  HQ_DIR + 'hydro_orb_strip.png',
    s9hq_hydro_gey_strip:  HQ_DIR + 'hydro_geyser_strip.png',
  };
  const HQ_KEYS = Object.keys(HQ_ASSETS);
  if (typeof XART !== 'undefined' && XART._src) {
    for (const [k, p] of Object.entries(HQ_ASSETS)) XART._src[k] = p;
  }

  const ELITE_TYPES = new Set([
    's9gunship', 's9prism', 's9singularity', 'vmanta',
    's9gateturret', 'echof', 's9_hydro_stealth', 'tsplit',
  ]);
  const HEAVY_AIR = new Set(['s9gunship', 's9prism', 's9singularity', 's9gateturret']);
  const ORB_CASTERS = new Set(['s9prism', 's9beacon', 's9ring', 'tsplit']);

  const S9_HYDRO_MAP = {
    s9interceptor:    { key: 's9h_delta',          w: 88,  h: 100, banked: true,  barrels: [[-20, 26], [20, 26]] },
    wskim:            { key: 's9h_delta',          w: 88,  h: 100, banked: true,  barrels: [[-20, 26], [20, 26]] },
    s9comet:          { key: 's9hq_hydro_comet',   w: 94,  h: 94,  banked: false, barrels: [[-22, 24], [22, 24]] },
    s9_hydro_stealth: { key: 's9hq_hydro_stealth', w: 96,  h: 96,  banked: false, barrels: [[-12, 34], [12, 34]] },
    s9gunship:        { key: 's9h_twinhull',       w: 104, h: 112, banked: true,  barrels: [[-21, 50], [21, 50]] },
    s9prism:          { key: 's9h_nozzle',         w: 92,  h: 100, banked: true,  barrels: [[-14, 46], [14, 46]] },
    vmanta:           { key: 's9h_manta',          w: 116, h: 102, banked: true,  barrels: [[-16, 40], [16, 40]] },
    echof:            { key: 's9h_nautilus',       w: 96,  h: 108, banked: true,  barrels: [[-14, 44], [0, 48], [14, 44]] },
    gleech:           { key: 's9h_nautilus',       w: 96,  h: 108, banked: true,  barrels: [[-14, 44], [0, 48], [14, 44]] },
    s9ring:           { key: 's9h_orb',            w: 88,  h: 88,  spin: true,    barrels: [[0, 24]] },
    s9beacon:         { key: 's9h_orb',            w: 88,  h: 88,  spin: true,    barrels: [[0, 24]] },
    pmine:            { key: 's9h_orb',            w: 88,  h: 88,  spin: true,    barrels: [[0, 24]] },
    s9gateturret:     { key: 's9h_sentinel',       w: 96,  h: 96,  banked: true,  barrels: [[-16, 42], [16, 42]] },
    tsplit:           { key: 's9h_sentinel',       w: 96,  h: 96,  banked: true,  barrels: [[-16, 42], [16, 42]] },
    s9singularity:    { key: 's9h_jelly_core',     w: 132, h: 168, modularJelly: true, barrels: [[-14, 78], [14, 78]] },
  };

  const JELLY_TENT_SOCKETS = [
    { side: 'L', idx: 0, sx: -22, sy: -58, phase: 0.0, amp: 0.26 },
    { side: 'L', idx: 1, sx: -42, sy: -46, phase: 1.1, amp: 0.30 },
    { side: 'L', idx: 2, sx: -52, sy: -26, phase: 2.2, amp: 0.34 },
    { side: 'R', idx: 0, sx:  22, sy: -58, phase: 0.4, amp: -0.26 },
    { side: 'R', idx: 1, sx:  42, sy: -46, phase: 1.5, amp: -0.30 },
    { side: 'R', idx: 2, sx:  52, sy: -26, phase: 2.6, amp: -0.34 },
  ];

  // Deterministic Stage 9 Signature Elite Beats so EVERY playthrough showcases the full aquatic arsenal!
  const SIGNATURE_WAVES = [
    { at:  8.6, done: false, kind: 'stealth', side: -1 },
    { at: 12.6, done: false, kind: 'manta',   side:  1 },
    { at: 16.8, done: false, kind: 'jelly',   side:  0 },
    { at: 21.0, done: false, kind: 'stealth', side:  1 },
    { at: 24.4, done: false, kind: 'manta',   side: -1 },
  ];

  const S9O = {
    clock: 0,
    glowCache: new Map(),
    tintCache: new Map(),
    carrier: null,
    carrierPending: false,
    carrierRecoupT: 0,
    carrierSpawned: false,
    carrierDestroyed: false,
    carrierDeploys: 0,
    carrierDark: 0,
    hydroOrbs: [],
    torpedoes: [],
    geysers: [],
    retinas: [],
    clearedForMini: false,
    clearedForBoss: false,
    tidalRebalanced: false,
    tidalBrokenFlags: [false, false, false, false],
    stat: {
      orbsFired: 0,
      torpedoesFired: 0,
      geysersErupted: 0,
      stealthSpawned: 0,
      mantasSpawned: 0,
      jelliesSpawned: 0,
      retinasLocked: 0,
      eliteBars: 0,
      glowDraws: 0,
      blockedTraffic: 0,
      sepPushes: 0,
      cometsUpgraded: 0,
    },
    base: {
      load: typeof stageLoadBegin === 'function' ? stageLoadBegin : null,
      begin: typeof beginStage === 'function' ? beginStage : null,
      spawn: typeof spawnEnemy === 'function' ? spawnEnemy : null,
      update: typeof updatePlay === 'function' ? updatePlay : null,
      drawEnemy: typeof drawEnemy === 'function' ? drawEnemy : null,
      drawBullets: typeof drawBullets === 'function' ? drawBullets : null,
      drawBG: typeof drawBG === 'function' ? drawBG : null,
      hitEnemy: typeof hitEnemy === 'function' ? hitEnemy : null,
      s911Tick: typeof s911Tick === 'function' ? s911Tick : null,
      spawnBoss: typeof spawnBoss === 'function' ? spawnBoss : null,
      spawnShockRing: typeof spawnShockRing === 'function' ? spawnShockRing : null,
      tidalJetDraw: typeof tidalJetDraw === 'function' ? tidalJetDraw : null,
      ts58Warn: typeof ts58Warn === 'function' ? ts58Warn : null,
      cb112FlightWarnings: typeof cb112FlightWarnings === 'function' ? cb112FlightWarnings : null,
    }
  };

  function isS9() {
    return typeof run !== 'undefined' && run && run.stage === 9 && !run._gp4StageX;
  }
  function isLive(e) {
    return !!e && !e.dead && e.hp > 0 && e._dyingT == null;
  }
  function rankIdx() {
    return ({ easy: 0, normal: 1, hard: 2, furious: 3, insanity: 4 }[typeof diffKey === 'string' ? diffKey : 'normal'] ?? 1);
  }
  function warmHQ() {
    if (typeof XART === 'undefined' || !XART.rdy) return;
    for (const k of HQ_KEYS) XART.rdy(k);
  }
  function isBossOrCarrier(e) {
    if (!e) return false;
    return !!(e._boss || e.boss || e._mini || e._ts58 || e._cb112 || e._s9Carrier ||
              (e._s911 && e._s911.model === 'current') ||
              (typeof boss !== 'undefined' && e === boss) ||
              (typeof subBoss !== 'undefined' && e === subBoss));
  }

  // =========================================================================
  // 1. ZERO-GEN PIXEL-EXTRACTED EMISSIVE CYAN/AQUA GLOW & SOFT HIT FLASH CACHE
  // =========================================================================
  function getCyanGlowCanvas(key) {
    if (S9O.glowCache.has(key)) return S9O.glowCache.get(key);
    const im = typeof XART !== 'undefined' ? XART.get(key) : null;
    if (!im || !im.complete || !im.naturalWidth) return null;
    try {
      const c = document.createElement('canvas');
      c.width = im.naturalWidth;
      c.height = im.naturalHeight;
      const g = c.getContext('2d');
      g.drawImage(im, 0, 0);
      const img = g.getImageData(0, 0, c.width, c.height);
      const d = img.data;
      let lit = 0;
      for (let i = 0; i < d.length; i += 4) {
        const a = d[i + 3];
        if (a < 32) { d[i + 3] = 0; continue; }
        const r = d[i], gr = d[i + 1], b = d[i + 2];
        const isAqua = (b > 138 && gr > 128 && (b - r > 30 || gr - r > 26)) || (b > 205 && gr > 180 && r > 150);
        if (isAqua) {
          d[i]     = Math.min(255, Math.round(r * 0.95 + 18));
          d[i + 1] = Math.min(255, Math.round(gr * 1.28 + 36));
          d[i + 2] = Math.min(255, Math.round(b * 1.35 + 48));
          d[i + 3] = a;
          lit++;
        } else {
          d[i + 3] = 0;
        }
      }
      g.putImageData(img, 0, 0);
      const res = lit > 16 ? c : null;
      S9O.glowCache.set(key, res);
      return res;
    } catch (_e) {
      S9O.glowCache.set(key, null);
      return null;
    }
  }

  function getSoftTintCanvas(key, color) {
    const ck = key + '|' + color;
    if (S9O.tintCache.has(ck)) return S9O.tintCache.get(ck);
    const im = typeof XART !== 'undefined' ? XART.get(key) : null;
    if (!im || !im.complete || !im.naturalWidth) return null;
    try {
      const c = document.createElement('canvas');
      c.width = im.naturalWidth;
      c.height = im.naturalHeight;
      const g = c.getContext('2d');
      g.drawImage(im, 0, 0);
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = color;
      g.fillRect(0, 0, c.width, c.height);
      S9O.tintCache.set(ck, c);
      return c;
    } catch (_e) {
      return null;
    }
  }

  // =========================================================================
  // 2. STAGE 9 SIGNATURE WATER ELEMENTAL ORBS, HOMING TORPEDOES & HYDRO-GEYSERS
  // =========================================================================
  function spawnHydroPressureOrb(owner, x, y, angle, spd) {
    if (!isS9() || S9O.hydroOrbs.length >= 6) return null;
    warmHQ();
    const rk = rankIdx();
    const hp = [12, 16, 20, 24, 28][rk];
    const o = {
      owner, x, y,
      vx: Math.cos(angle) * spd, vy: Math.sin(angle) * spd,
      hp, maxhp: hp, t: 0, maxT: 4.0, flash: 0, r: 22, dead: false,
    };
    S9O.hydroOrbs.push(o);
    S9O.stat.orbsFired++;
    try { Audio.SFX.combatOrb0927?.(); } catch (_e) {}
    return o;
  }

  // Shootable curving Homing Hydro-Torpedoes fired by Twin-Hull Hydro-Jets (s9gunship)!
  function spawnHomingHydroTorpedo(owner, x, y, angle, curveSide) {
    if (!isS9() || S9O.torpedoes.length >= 8) return null;
    const rk = rankIdx();
    const spd = 165 + rk * 18;
    const tp = {
      owner, x, y,
      vx: Math.cos(angle + curveSide * 0.42) * spd,
      vy: Math.sin(angle + curveSide * 0.42) * spd,
      spd, hp: 10 + rk * 2, t: 0, maxT: 4.5, flash: 0, r: 15, dead: false,
    };
    S9O.torpedoes.push(tp);
    S9O.stat.torpedoesFired++;
    try { Audio.SFX.enemyMissile?.(); } catch (_e) {}
    return tp;
  }

  function eruptMiniHydroGeyser(owner, x, y) {
    const g = {
      x: clamp(x, camLeftX() + 36, camRightX() - 36),
      y: clamp(y, viewTopY() + 100, VH - 26),
      t: 0, life: 0.72, damaged: false,
    };
    S9O.geysers.push(g);
    S9O.stat.geysersErupted++;
    const n = rankIdx() >= 3 ? 8 : 6;
    for (let i = 0; i < n; i++) {
      const a = (i * TAU) / n + (S9O.clock * 0.8);
      const q = eShootT(g.x, g.y - 26, a, 3.25, 's9needle', { owner: owner || null, noMuzzle: true, silent: true, w: 12, h: 24 });
      if (q && !q.dead) {
        q._vd14 = 1;
        q._vd14Proj = (i % 2 === 0) ? 'dart' : 'ring';
        q._weaponProof = true;
        q._shootable = false;
      }
    }
    try { (Audio.SFX.waterSplash || Audio.SFX.cfComboWater)?.(); } catch (_e) {}
    shake = Math.max(shake || 0, 3.0);
  }

  function tickHydroOrbsTorpedoesAndGeysers(dt) {
    const L = camLeftX() + 24, R = camRightX() - 24;
    for (const o of S9O.hydroOrbs) {
      if (o.dead) continue;
      o.t += dt;
      o.flash = Math.max(0, o.flash - dt);
      if (o.t < 0.7 && typeof player !== 'undefined' && player && !player.dead) {
        const want = Math.atan2(player.y - o.y, player.x - o.x);
        const cur = Math.atan2(o.vy, o.vx);
        const diff = Math.atan2(Math.sin(want - cur), Math.cos(want - cur));
        const spd = Math.hypot(o.vx, o.vy);
        const na = cur + clamp(diff, -1.15 * dt, 1.15 * dt);
        o.vx = Math.cos(na) * spd;
        o.vy = Math.sin(na) * spd;
      }
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      if (o.x < L) { o.x = L; o.vx = Math.abs(o.vx); }
      else if (o.x > R) { o.x = R; o.vx = -Math.abs(o.vx); }

      if (typeof pBullets !== 'undefined' && pBullets) {
        for (let i = 0; i < pBullets.length; i++) {
          const p = pBullets[i];
          if (!p || p.dead) continue;
          let hit = false;
          if (p.kind === 'beam') {
            hit = Math.abs(p.x - o.x) < o.r + (p.w || 12) * 0.5 && o.y + o.r >= (p.top ?? PLAY.y) && o.y - o.r <= (p.bot ?? player.y);
          } else {
            hit = Math.hypot(p.x - o.x, p.y - o.y) < o.r + Math.max(p.w || 6, p.h || 8) * 0.5;
          }
          if (hit) {
            o.hp -= Math.max(3, p.dmg || 6);
            o.flash = 0.12;
            if (!p.pierce && p.kind !== 'beam') p.dead = true;
            if (o.hp <= 0) {
              o.dead = true;
              if (typeof score !== 'undefined') score += 350;
              eruptMiniHydroGeyser(o.owner, o.x, o.y);
              break;
            }
          }
        }
      }
      if (o.dead) continue;

      if (typeof player !== 'undefined' && player && !player.dead && player.invuln <= 0 && Math.hypot(player.x - o.x, player.y - o.y) < o.r + 7) {
        o.dead = true;
        playerHit('Hydro-Pressure Orb');
        eruptMiniHydroGeyser(o.owner, o.x, o.y);
        continue;
      }
      if (o.y >= VH - 68 || o.t >= o.maxT) {
        o.dead = true;
        eruptMiniHydroGeyser(o.owner, o.x, Math.min(o.y, VH - 42));
      }
    }
    S9O.hydroOrbs = S9O.hydroOrbs.filter(o => !o.dead);

    // Tick shootable curving Homing Hydro-Torpedoes (accelerate + visibly bend toward Axel, break cleanly when shot!)
    for (const tp of S9O.torpedoes) {
      if (tp.dead) continue;
      tp.t += dt;
      tp.flash = Math.max(0, tp.flash - dt);
      tp.spd = Math.min(340, tp.spd + 95 * dt);
      if (tp.t < 2.2 && typeof player !== 'undefined' && player && !player.dead) {
        const want = Math.atan2(player.y - tp.y, player.x - tp.x);
        const cur = Math.atan2(tp.vy, tp.vx);
        const diff = Math.atan2(Math.sin(want - cur), Math.cos(want - cur));
        const turnRate = tp.t < 0.35 ? 1.8 : 2.6;
        const na = cur + clamp(diff, -turnRate * dt, turnRate * dt);
        tp.vx = Math.cos(na) * tp.spd;
        tp.vy = Math.sin(na) * tp.spd;
      }
      tp.x += tp.vx * dt;
      tp.y += tp.vy * dt;
      if (Math.random() < 0.35 && typeof spark === 'function') spark(tp.x, tp.y, '#58f4ff', 1);

      if (typeof pBullets !== 'undefined' && pBullets) {
        for (let i = 0; i < pBullets.length; i++) {
          const p = pBullets[i];
          if (!p || p.dead) continue;
          const hit = (p.kind === 'beam')
            ? (Math.abs(p.x - tp.x) < tp.r + (p.w || 12) * 0.5 && tp.y + tp.r >= (p.top ?? PLAY.y) && tp.y - tp.r <= (p.bot ?? player.y))
            : (Math.hypot(p.x - tp.x, p.y - tp.y) < tp.r + Math.max(p.w || 6, p.h || 8) * 0.5);
          if (hit) {
            tp.hp -= Math.max(3, p.dmg || 6);
            tp.flash = 0.10;
            if (!p.pierce && p.kind !== 'beam') p.dead = true;
            if (tp.hp <= 0) {
              tp.dead = true;
              if (typeof explode === 'function') explode(tp.x, tp.y, 18, 'cyan');
              if (typeof score !== 'undefined') score += 200;
              break;
            }
          }
        }
      }
      if (tp.dead) continue;
      if (typeof player !== 'undefined' && player && !player.dead && player.invuln <= 0 && Math.hypot(player.x - tp.x, player.y - tp.y) < tp.r + 5) {
        tp.dead = true;
        playerHit('Homing Hydro-Torpedo');
        if (typeof explode === 'function') explode(tp.x, tp.y, 20, 'cyan');
        continue;
      }
      if (tp.t >= tp.maxT || tp.x < camLeftX() - 48 || tp.x > camRightX() + 48 || tp.y < viewTopY() - 56 || tp.y > VH + 56) {
        tp.dead = true;
      }
    }
    S9O.torpedoes = S9O.torpedoes.filter(tp => !tp.dead);

    for (const g of S9O.geysers) {
      g.t += dt;
      if (!g.damaged && g.t > 0.14 && g.t < 0.52 && typeof player !== 'undefined' && player && !player.dead && player.invuln <= 0) {
        if (Math.abs(player.x - g.x) < 26 && player.y >= g.y - 116 && player.y <= g.y + 14) {
          g.damaged = true;
          playerHit('Vertical Mini Hydro-Geyser');
        }
      }
    }
    S9O.geysers = S9O.geysers.filter(g => g.t < g.life);
  }

  function addLockRetina(owner, x, y, dur, label) {
    S9O.retinas.push({ owner, x, y, t: 0, dur: dur || 0.72, label: label || 'LOCK' });
    S9O.stat.retinasLocked++;
    try { Audio.SFX.bossWeaponCharge?.(); } catch (_e) {}
  }

  function tickRetinas(dt) {
    for (const r of S9O.retinas) {
      r.t += dt;
      if (r.owner && (r.owner.dead || r.owner._dyingT != null)) r.t = r.dur + 1;
      else if (r.t < r.dur * 0.55 && typeof player !== 'undefined' && player && !player.dead) {
        r.x = lerp(r.x, player.x, Math.min(1, dt * 8));
        r.y = lerp(r.y, player.y, Math.min(1, dt * 8));
      }
    }
    S9O.retinas = S9O.retinas.filter(r => r.t < r.dur);
  }

  // =========================================================================
  // 3. ELITE ABYSSAL STEALTH RAIDER (Master Ruleset §2 Stealth Archetype)
  //    Supports true Arcade-101 carrier launch: burst out of open bay, curve
  //    left/right & rocket NORTH off-screen, then dive back down in pincer!
  // =========================================================================
  function spawnStealthRaider(side, fromCarrierPos) {
    if (!isS9()) return null;
    warmHQ();
    const rk = rankIdx();
    const coop = (typeof coopActive === 'function' && coopActive()) ? 1.45 : 1.0;
    const hp = Math.round([42, 54, 68, 82, 98][rk] * coop);
    const L = camLeftX(), R = camRightX(), top = viewTopY();
    const sx = fromCarrierPos ? fromCarrierPos.x : (side < 0 ? L + 74 : R - 74);
    const sy = fromCarrierPos ? fromCarrierPos.y : top - 56;
    const e = {
      type: 's9_hydro_stealth',
      x: sx, y: sy, vx: 0, vy: 0,
      w: 84, h: 86, _drawW: 96, _drawH: 96,
      hp, maxhp: hp, _maxhp: hp,
      t: 0, flash: 0, dead: false, score: 2600, dropOk: true,
      pattern: 's9stealth', shoots: false, fireCd: 999, fireRate: 999, amp: 0,
      ground: false, _noSep: false, _s9Elite: true,
      _v31KeepOffscreen: !!fromCarrierPos,
      _s9Stealth: {
        phase: fromCarrierPos ? 'carrier_launch' : 'cloak_flank',
        t: 0,
        side: side || (Math.random() < 0.5 ? -1 : 1),
        alpha: fromCarrierPos ? 1.0 : 0.28,
        scale: fromCarrierPos ? 0.34 : 1.0,
        cycles: 0,
        aim: Math.PI / 2,
        shotsLeft: 0,
        shotCd: 0,
        hullAngle: 0,
        vx: 0, vy: 0,
      }
    };
    enemies.push(e);
    S9O.stat.stealthSpawned++;
    if (typeof stageStats !== 'undefined') stageStats.spawned++;
    if (typeof stageScoreOffer === 'function') stageScoreOffer(e.score);
    return e;
  }

  function tickStealthRaider(e, dt) {
    const S = e._s9Stealth;
    if (!S || !isLive(e)) return;
    S.t += dt;
    const L = camLeftX() + 58, R = camRightX() - 58, top = viewTopY() + 62;
    const tgt = (typeof targetShip === 'function' ? targetShip(e.x, e.y) : player) || { x: (L + R) * 0.5, y: VH - 80 };
    const prevX = e.x, prevY = e.y;

    if (S.phase === 'carrier_launch') {
      // Scale smoothly out of Leviathan Ark's black hangar bay, bank sharply left/right & rocket NORTH off-screen!
      const u = clamp(S.t / 0.55, 0, 1);
      S.scale = lerp(0.18, 1.0, u);
      if (S.t < 0.45) {
        e.x += S.side * 225 * dt;
        e.y += 105 * dt;
      } else {
        e.x += S.side * 165 * dt;
        e.y -= 390 * dt; // Curve up and rocket NORTH off-screen!
      }
      if (e.y < top - 115) {
        // Re-enter cleanly from upper flank in a predatory cloaked pincer ambush!
        e._v31KeepOffscreen = false;
        e.x = S.side < 0 ? L + 40 : R - 40;
        e.y = top - 52;
        S.scale = 1.0;
        S.phase = 'cloak_flank';
        S.t = 0;
      }
    } else if (S.phase === 'cloak_flank') {
      S.alpha = lerp(S.alpha, 0.28, Math.min(1, dt * 7));
      const flankX = clamp(tgt.x + S.side * 165, L, R);
      const flankY = clamp(top + 78 + Math.sin(S.t * 3.1) * 34, top, VH * 0.46);
      e.x = clamp(e.x + clamp(flankX - e.x, -265 * dt, 265 * dt), L, R);
      e.y = clamp(e.y + clamp(flankY - e.y, -195 * dt, 195 * dt), top, VH * 0.50);
      if (S.t >= 1.15) {
        S.phase = 'uncloak_lock';
        S.t = 0;
        S.aim = Math.atan2(tgt.y - e.y, tgt.x - e.x);
        addLockRetina(e, tgt.x, tgt.y, 0.62, 'STEALTH LOCK');
        if (typeof spark === 'function') {
          for (let i = 0; i < 6; i++) spark(e.x + (Math.random() - 0.5) * 44, e.y + (Math.random() - 0.5) * 44, '#60f8ff', 1);
        }
      }
    } else if (S.phase === 'uncloak_lock') {
      S.alpha = lerp(S.alpha, 1.0, Math.min(1, dt * 14));
      e.x = clamp(e.x - S.side * 75 * dt, L, R);
      e.y = clamp(e.y + Math.sin(S.t * 5) * 30 * dt, top, VH * 0.50);
      if (S.t < 0.42) S.aim = Math.atan2(tgt.y - e.y, tgt.x - e.x);
      if (S.t >= 0.62) {
        S.phase = 'burst';
        S.t = 0;
        S.shotsLeft = rankIdx() >= 2 ? 4 : 3;
        S.shotCd = 0;
      }
    } else if (S.phase === 'burst') {
      S.alpha = 1.0;
      e.x = clamp(e.x - S.side * 165 * dt, L, R);
      e.y = clamp(e.y + 44 * dt, top, VH * 0.54);
      S.shotCd -= dt;
      if (S.shotsLeft > 0 && S.shotCd <= 0) {
        S.shotsLeft--;
        S.shotCd = 0.14;
        const a = S.aim + (Math.random() - 0.5) * 0.04;
        for (const ox of [-12, 12]) {
          const q = eShootT(e.x + ox, e.y + 30, a, 5.4, 's9needle', { owner: e, noMuzzle: true, silent: true, w: 12, h: 30 });
          if (q && !q.dead) { q._vd14 = 1; q._vd14Proj = 'bolt'; q._weaponProof = true; q._shootable = false; }
        }
        try { Audio.SFX.enemyHeavyLaser?.(); } catch (_e) {}
      }
      if (S.shotsLeft <= 0 && S.t >= 0.65) {
        S.cycles++;
        S.side = -S.side;
        S.phase = S.cycles >= 2 ? 'exit' : 'cloak_flank';
        S.t = 0;
      }
    } else if (S.phase === 'exit') {
      S.alpha = lerp(S.alpha, 0.35, Math.min(1, dt * 6));
      e.x += S.side * 240 * dt;
      e.y += 280 * dt;
      if (e.y > VH + 80 || e.x < camLeftX() - 90 || e.x > camRightX() + 90) e.dead = true;
    }

    S.vx = (e.x - prevX) / Math.max(0.008, dt);
    S.vy = (e.y - prevY) / Math.max(0.008, dt);
    if (S.phase === 'carrier_launch' && Math.hypot(S.vx, S.vy) > 10) {
      // Face exact flight vector as it bursts out & rockets north!
      S.hullAngle = Math.atan2(S.vy, S.vx) - Math.PI / 2;
    } else if (S.phase === 'uncloak_lock' || S.phase === 'burst') {
      S.hullAngle = lerp(S.hullAngle, clamp(S.aim - Math.PI / 2, -0.55, 0.55), Math.min(1, dt * 10));
    } else {
      S.hullAngle = lerp(S.hullAngle, clamp(-S.vx / 420, -0.32, 0.32), Math.min(1, dt * 8));
    }
  }

  // =========================================================================
  // 4. SIGNATURE SET-PIECE: MODULAR ABYSSAL HYDRO-CARRIER ("LEVIATHAN ARK")
  // =========================================================================
  function spawnAbyssalCarrier() {
    if (!isS9() || S9O.carrierSpawned || (S9O.carrier && !S9O.carrier.dead)) return null;
    warmHQ();
    S9O.carrierSpawned = true;
    const rk = rankIdx();
    const coop = (typeof coopActive === 'function' && coopActive()) ? 1.45 : 1.0;
    const totalHp = Math.round([520, 680, 860, 1080, 1300][rk] * coop);
    const podHp = Math.round(totalHp * 0.24);
    const W = typeof worldWidth === 'function' ? worldWidth() : 680;
    const vh = typeof VH === 'number' ? VH : 640;

    const e = {
      type: 's9_abyssal_carrier',
      x: W * 0.5, y: vh + 240, vx: 0, vy: 0,
      w: 310, h: 372, _drawW: 310, _drawH: 372,
      hp: totalHp, maxhp: totalHp, _maxhp: totalHp,
      t: 0, flash: 0, dead: false, score: 8500, dropOk: true,
      _noHit: true, _v31KeepOffscreen: true,
      pattern: 's9carrier', shoots: false, fireCd: 999, fireRate: 999, amp: 0,
      ground: false, _noSep: true, _mini: true,
      _s9Carrier: {
        phase: 'overflight_up',
        t: 0,
        stationX: W * 0.5,
        stationY: (typeof PLAY !== 'undefined' ? PLAY.y : 0) + 198,
        doorOpen: false,
        bayFlash: 0,
        waveNum: 0,
        deploysLeft: 3,
        deployCd: 0.50,
        podCd: 0.90,
        orbCd: 1.55,
        dyingT: 0,
        scale: 1.38,
        rot: Math.PI,
        smokeCd: 0,
        pods: [
          { id: 'podL', dx: -102, dy: -22, hp: podHp, maxhp: podHp, flash: 0, dead: false },
          { id: 'podR', dx:  102, dy: -22, hp: podHp, maxhp: podHp, flash: 0, dead: false },
        ]
      }
    };
    S9O.carrier = e;
    enemies.push(e);
    if (typeof floatText === 'function') floatText(W * 0.5, vh * 0.42, 'ABYSSAL CARRIER OVERHEAD!', '#5ef8ff');
    shake = Math.max(shake || 0, 6);
    try { Audio.SFX.jetDash?.(); Audio.SFX.bossWeaponCharge?.(); } catch (_e) {}
    return e;
  }

  function launchFighterFromCarrier(car) {
    const C = car._s9Carrier;
    const side = (S9O.carrierDeploys % 2 === 0) ? -1 : 1;
    const launchPt = { x: car.x, y: car.y + 34 };
    if (S9O.carrierDeploys % 2 === 0) {
      spawnStealthRaider(side, launchPt);
    } else {
      const jet = spawnEnemy('s9comet', launchPt.x, launchPt.y, { _fromCarrier: true });
      if (jet) {
        jet.x = launchPt.x;
        jet.y = launchPt.y;
        jet._v31KeepOffscreen = true;
        jet._s9CarrierLaunch = { t: 0, side, phase: 'climb' };
        jet._s9CarrierScale = 0.18;
      }
    }
    C.bayFlash = 0.42;
    S9O.carrierDeploys++;
    if (typeof spark === 'function') {
      for (let i = 0; i < 12; i++) spark(launchPt.x + (Math.random() - 0.5) * 38, launchPt.y + 8, '#5ef8ff', 1);
    }
    try { Audio.SFX.jetDash?.(); } catch (_e) {}
  }

  function tickAbyssalCarrier(e, dt) {
    const C = e._s9Carrier;
    if (!C || e.dead) return;
    C.t += dt;
    e.flash = Math.max(0, (e.flash || 0) - dt);
    C.bayFlash = Math.max(0, C.bayFlash - dt);
    for (const p of C.pods) p.flash = Math.max(0, p.flash - dt);

    const hpRatio = e.hp / Math.max(1, e.maxhp);
    C.smokeCd -= dt;
    if (hpRatio < 0.72 && C.smokeCd <= 0 && typeof spark === 'function') {
      C.smokeCd = hpRatio < 0.35 ? 0.08 : 0.20;
      spark(e.x + (Math.random() - 0.5) * 110, e.y + (Math.random() - 0.5) * 100, hpRatio < 0.35 ? '#4cf0ff' : '#99a8bb', 1);
    }

    if (C.phase === 'dying') {
      C.dyingT += dt;
      C.scale = Math.max(0.48, 1.0 - C.dyingT * 0.34);
      e.y += 42 * dt;
      e.x += Math.sin(C.dyingT * 36) * 2.8;
      if (Math.random() < 0.35 && typeof explode === 'function') {
        explode(e.x + (Math.random() - 0.5) * 120 * C.scale, e.y + (Math.random() - 0.5) * 120 * C.scale, 32, 'cyan');
      }
      if (C.dyingT >= 1.45) {
        if (typeof explode === 'function') explode(e.x, e.y, 108, 'cyan');
        if (typeof spawnShockRing === 'function') spawnShockRing(e.x, e.y, 120, 'frost');
        eruptMiniHydroGeyser(null, e.x - 55, e.y + 20);
        eruptMiniHydroGeyser(null, e.x + 55, e.y + 20);
        try { Audio.SFX.explosionBig?.(); } catch (_e) {}
        if (typeof spawnPowerup === 'function') { try { spawnPowerup(e.x, e.y, 'missile'); } catch (_e) {} }
        e.dead = true;
        S9O.carrier = null;
      }
      return;
    }

    const W = typeof worldWidth === 'function' ? worldWidth() : 680;
    const vh = typeof VH === 'number' ? VH : 640;

    if (C.phase === 'overflight_up') {
      e._noHit = true;
      C.rot = Math.PI;
      const dur = 1.80, u = clamp(C.t / dur, 0, 1);
      e.x = W * 0.5 + Math.sin(u * Math.PI) * 22;
      e.y = lerp(vh + 240, -250, u);
      C.scale = lerp(1.38, 1.15, u);
      shake = Math.max(shake || 0, 3.0 * (1 - Math.abs(u - 0.5) * 1.4));
      if (u >= 1) {
        C.phase = 'descend_deploy';
        C.t = 0;
        C.rot = 0;
        C.scale = 1.0;
        e.x = C.stationX;
        e.y = -210;
      }
    } else if (C.phase === 'descend_deploy') {
      e._noHit = e.y < 36;
      C.rot = 0;
      C.scale = 1.0;
      const dy = C.stationY - e.y;
      e.y += clamp(dy * 3.0, 150, 320) * dt;
      e.x = C.stationX + Math.sin(C.t * 2.5) * 12;
      if (e.y >= C.stationY - 6) {
        e.y = C.stationY;
        e._noHit = false;
        C.phase = 'open_deploy';
        C.t = 0;
        C.doorOpen = true;
        C.deploysLeft = 3;
        C.deployCd = 0.45;
        try { Audio.SFX.bossPhase?.(); } catch (_e) {}
      }
    } else if (C.phase === 'open_deploy') {
      e._noHit = false;
      e.x = C.stationX + Math.sin(C.t * 1.4) * 44;
      e.y = C.stationY + Math.cos(C.t * 2.0) * 6;
      C.deployCd -= dt;
      if (C.deploysLeft > 0 && C.deployCd <= 0) {
        C.deploysLeft--;
        launchFighterFromCarrier(e);
        C.deployCd = 0.65;
      }
      if (C.deploysLeft <= 0 && C.t >= 2.2) {
        C.doorOpen = false;
        C.phase = 'broadside';
        C.t = 0;
        C.podCd = 0.55;
        C.orbCd = 1.10;
      }
    } else if (C.phase === 'broadside') {
      e._noHit = false;
      e.x = C.stationX + Math.sin(C.t * 1.15) * 95;
      e.y = C.stationY + Math.cos(C.t * 1.8) * 10;
      const tgt = (typeof targetShip === 'function' ? targetShip(e.x, e.y) : player) || { x: W * 0.5, y: vh - 80 };
      C.podCd -= dt;
      if (C.podCd <= 0) {
        C.podCd = rankIdx() >= 3 ? 0.92 : 1.18;
        for (const pod of C.pods) {
          if (pod.dead) continue;
          const px = e.x + pod.dx, py = e.y + pod.dy + 68;
          const a = Math.PI / 2 + clamp(Math.atan2(tgt.y - py, tgt.x - px) - Math.PI / 2, -0.36, 0.36);
          for (const bx of [-10, 10]) {
            const q = eShootT(px + bx, py, a, 4.6, 's9needle', { owner: e, noMuzzle: true, silent: true, w: 12, h: 28 });
            if (q && !q.dead) { q._vd14 = 1; q._vd14Proj = 'bolt'; q._weaponProof = true; q._shootable = false; }
          }
        }
        try { Audio.SFX.enemyHeavyLaser?.(); } catch (_e) {}
      }
      C.orbCd -= dt;
      if (C.orbCd <= 0) {
        C.orbCd = rankIdx() >= 3 ? 2.15 : 2.75;
        for (const pod of C.pods) {
          if (pod.dead) continue;
          const px = e.x + pod.dx, py = e.y + pod.dy + 12;
          const a = Math.atan2(tgt.y - py, tgt.x - px) + (pod.dx < 0 ? -0.14 : 0.14);
          spawnHydroPressureOrb(e, px, py, a, 146);
        }
      }
      if (C.t >= 6.8) {
        C.waveNum++;
        if (C.waveNum < 2) {
          C.phase = 'open_deploy';
          C.t = 0;
          C.doorOpen = true;
          C.deploysLeft = 2;
          C.deployCd = 0.55;
        } else {
          C.phase = 'exit';
          C.t = 0;
        }
      }
    } else if (C.phase === 'exit') {
      e.y -= 235 * dt;
      if (e.y < -270) {
        e.dead = true;
        S9O.carrier = null;
      }
    }
  }

  function drawAbyssalCarrier(e) {
    const C = e._s9Carrier;
    if (!C || e.dead) return false;
    const key = C.doorOpen ? 's9hq_carrier_open' : 's9hq_carrier_closed';
    if (!XART.rdy(key)) return false;
    const im = XART.get(key);
    const sc = C.scale || 1;
    const w = e.w * sc, h = e.h * sc;

    if (C.phase === 'overflight_up') {
      ctx.save();
      ctx.globalAlpha = 0.36;
      ctx.fillStyle = '#010510';
      ctx.beginPath();
      ctx.ellipse(Math.round(e.x + 24), Math.round(e.y + 42), w * 0.44, h * 0.40, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.globalAlpha = 1;
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(e.x), Math.round(e.y));
    if (C.rot) ctx.rotate(C.rot);

    // 4-frame animated cyan hydro-ion thruster plumes anchored cleanly to twin rear nozzles!
    if (XART.rdy('s9hq_carrier_thr')) {
      const thrIm = XART.get('s9hq_carrier_thr');
      const fi = Math.floor(S9O.clock * 26) % 4;
      const stretch = C.phase === 'overflight_up' ? 1.45 : 1.05 + 0.12 * Math.sin(S9O.clock * 18);
      const tw = 56 * sc, th = 112 * sc * stretch;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const sx of [-42, 42]) {
        ctx.drawImage(thrIm, fi * 64, 0, 64, 128, sx * sc - tw / 2, -h * 0.46 - th * 0.56, tw, th);
      }
      ctx.restore();
    }

    // Clip off destroyed wing pod sides cleanly so modular pods physically shear off!
    const leftCut = C.pods[0].dead ? -w * 0.25 : -w * 0.55;
    const rightCut = C.pods[1].dead ? w * 0.25 : w * 0.55;
    ctx.save();
    ctx.beginPath();
    ctx.rect(leftCut, -h * 0.55, rightCut - leftCut, h * 1.1);
    ctx.clip();
    ctx.drawImage(im, -w / 2, -h / 2, w, h);

    // Pitch-black open hangar bay interior with catapult rails that ONLY pulses radially when launching a fighter!
    if (C.doorOpen) {
      ctx.save();
      ctx.fillStyle = '#030710';
      ctx.fillRect(-30 * sc, -12 * sc, 60 * sc, 96 * sc);
      ctx.strokeStyle = 'rgba(28, 72, 108, 0.55)';
      ctx.lineWidth = Math.max(1, 2 * sc);
      ctx.strokeRect(-29 * sc, -11 * sc, 58 * sc, 94 * sc);
      // Recessed deck catapult rails & faint launch-bay guide chevrons
      ctx.fillStyle = 'rgba(45, 165, 215, 0.34)';
      ctx.fillRect(-19 * sc, -6 * sc, 2.5 * sc, 84 * sc);
      ctx.fillRect(16.5 * sc, -6 * sc, 2.5 * sc, 84 * sc);
      if (C.bayFlash > 0) {
        ctx.globalCompositeOperation = 'lighter';
        const fk = Math.min(1, C.bayFlash * 2.3);
        const grd = ctx.createRadialGradient(0, 32 * sc, 4 * sc, 0, 32 * sc, 48 * sc);
        grd.addColorStop(0, 'rgba(215, 252, 255,' + (fk * 0.85).toFixed(3) + ')');
        grd.addColorStop(0.45, 'rgba(72, 232, 255,' + (fk * 0.55).toFixed(3) + ')');
        grd.addColorStop(1, 'rgba(20, 120, 220, 0)');
        ctx.fillStyle = grd;
        ctx.fillRect(-30 * sc, -12 * sc, 60 * sc, 96 * sc);
      }
      ctx.restore();
    }

    // Zero-Gen Pixel-Extracted Emissive Cyan Glow over carrier bridge & conduits!
    const glow = getCyanGlowCanvas(key);
    if (glow && e.flash <= 0) {
      const pulse = 0.45 + 0.35 * Math.sin(S9O.clock * 6.5) + 0.15 * Math.sin(S9O.clock * 17);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = clamp(pulse, 0, 0.92);
      ctx.drawImage(glow, -w / 2, -h / 2, w, h);
      ctx.restore();
    }

    if (e.flash > 0) {
      const isFire = typeof hitFlashColor === 'function' && /ff[4-7]|red|orange/i.test(hitFlashColor(e) || '');
      const fCol = isFire ? '#ff5522' : '#ccf8ff';
      const hf = getSoftTintCanvas(key, fCol);
      if (hf) {
        ctx.globalAlpha = Math.min(isFire ? 0.55 : 0.24, e.flash * 2.4);
        ctx.drawImage(hf, -w / 2, -h / 2, w, h);
        ctx.globalAlpha = 1;
      }
    }
    ctx.restore();

    for (const pod of C.pods) {
      if (pod.dead) continue;
      if (pod.flash > 0) {
        const pk = pod.id === 'podL' ? 's9hq_carrier_pod_l' : 's9hq_carrier_pod_r';
        const pf = getSoftTintCanvas(pk, '#d8fbff');
        if (pf) {
          ctx.save();
          ctx.globalAlpha = Math.min(0.45, pod.flash * 3.2);
          ctx.drawImage(pf, pod.dx * sc - 48 * sc, pod.dy * sc - 52 * sc, 96 * sc, 128 * sc);
          ctx.restore();
        }
      }
    }
    ctx.restore();

    // World-Space Elite Health Bar anchored cleanly ABOVE the rear thrusters once targetable!
    if (C.phase !== 'overflight_up' && C.phase !== 'dying' && e.y > 40) {
      const ratio = clamp(e.hp / Math.max(1, e.maxhp), 0, 1);
      const bw = 148, bh = 8;
      const bx = Math.round(e.x - bw / 2), by = Math.max(10, Math.round(e.y - h * 0.52 - 42));
      ctx.save();
      ctx.fillStyle = 'rgba(4, 10, 22, 0.90)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx.strokeStyle = 'rgba(100, 245, 255, 0.85)';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx - 1.5, by - 1.5, bw + 3, bh + 3);
      ctx.fillStyle = ratio < 0.30 ? '#ff4646' : '#35e8ff';
      ctx.fillRect(bx, by, Math.max(1, Math.round(bw * ratio)), bh);
      ctx.fillStyle = ratio < 0.30 ? '#ffb8b8' : '#d8ffff';
      ctx.fillRect(bx, by, Math.max(1, Math.round(bw * ratio)), 2);
      ctx.restore();
    }
    return true;
  }

  // =========================================================================
  // 5. UNIFIED STAGE 9 REGULAR SHIP VISUALS (PIXEL GLOW + SOFT HIT FLASH +
  //    ELITE HP BARS + AQUATIC HYDRO-COMET + STEALTH RAIDER)
  // =========================================================================
  function drawS9EliteBar(e) {
    if (!e || !isLive(e) || isBossOrCarrier(e)) return;
    if (!e._s9Elite && !ELITE_TYPES.has(e.type)) return;
    const topY = typeof PLAY !== 'undefined' ? PLAY.y : 0;
    if (e.y < topY + 8 || e.y > (typeof VH !== 'undefined' ? VH : 640) - 10) return;
    const maxhp = Math.max(1, e.maxhp || e._maxhp || e.hp || 1);
    const ratio = clamp((e.hp || 0) / maxhp, 0, 1);
    if (ratio <= 0) return;
    const bw = Math.round(clamp((e.w || 64) * 0.68, 42, 74));
    const bh = 5;
    const bx = Math.round(e.x - bw * 0.5);
    const by = Math.round(e.y - (e._drawH || e.h || 72) * 0.52 - 10);
    if (by < topY + 2) return;
    ctx.save();
    ctx.fillStyle = 'rgba(4, 10, 22, 0.88)';
    ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
    ctx.strokeStyle = 'rgba(95, 240, 255, 0.72)';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx - 1.5, by - 1.5, bw + 3, bh + 3);
    const fw = Math.max(1, Math.round(bw * ratio));
    ctx.fillStyle = ratio < 0.30 ? '#ff4646' : '#35e8ff';
    ctx.fillRect(bx, by, fw, bh);
    ctx.fillStyle = ratio < 0.30 ? '#ffc0c0' : '#d6ffff';
    ctx.fillRect(bx, by, fw, 1);
    ctx.restore();
    S9O.stat.eliteBars++;
  }

  function drawStage9HydroShip(e) {
    const sk = S9_HYDRO_MAP[e.type];
    if (!sk) return false;
    const im = typeof XART !== 'undefined' ? XART.get(sk.key) : null;
    if (!im || !im.complete || !im.naturalWidth) return false;

    const V = e._vd14;
    const S = e._s9Stealth;
    const t = S9O.clock + (e._et || 0);
    const ha = e._s9HeadOverride != null ? e._s9HeadOverride : (S ? S.hullAngle : (V ? V.hullAngle || 0 : 0));
    const sc = S ? (S.scale || 1) : (e._s9CarrierScale || 1);
    const alpha = S ? clamp(S.alpha, 0.24, 1) : 1;

    if (V && V.warnDur > 0 && typeof combatWarningDraw === 'function') {
      const prog = clamp(V.warnT / V.warnDur, 0, 1), a = V.warnAim, len = 760;
      if (V.warnKind === 'heavygun' && sk.barrels.length >= 2) {
        for (const [bx, by] of sk.barrels) {
          combatWarningDraw(e, { x: e.x + bx, y: e.y + by, ex: e.x + bx + Math.cos(a) * len, ey: e.y + by + Math.sin(a) * len, width: 22, progress: prog, fieldOnly: true });
        }
      } else {
        const w = V.warnKind === 'photon' ? 40 : 26;
        combatWarningDraw(e, { x: e.x, y: e.y + 22, ex: e.x + Math.cos(a) * len, ey: e.y + 22 + Math.sin(a) * len, width: w, progress: prog, fieldOnly: true });
      }
    }

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(e.x), Math.round(e.y));
    if (sc !== 1) ctx.scale(sc, sc);

    if (sk.modularJelly) {
      if (Math.abs(ha) > 0.005) ctx.rotate(ha);
      const firing = !!(V && V.beam);
      const whipMul = firing ? 1.65 : 1.0;
      const recoilY = firing ? -4 : 0;
      for (const ts of JELLY_TENT_SOCKETS) {
        const tk = 's9h_jt_' + ts.side + ts.idx;
        const tim = XART.get(tk);
        if (!tim || !tim.complete || !tim.naturalWidth) continue;
        const whip = (Math.sin(t * 4.5 * whipMul + ts.phase) * ts.amp + Math.sin(t * 9.3 + ts.phase * 1.7) * (ts.amp * 0.32)) * whipMul;
        ctx.save();
        ctx.translate(ts.sx, ts.sy + recoilY * 0.5);
        ctx.rotate(whip);
        const dx = ts.side === 'L' ? -tim.width + 8 : -8;
        const dy = -tim.height + 8;
        ctx.drawImage(tim, dx, dy);
        ctx.restore();
      }
      ctx.translate(0, recoilY);
    } else if (sk.spin) {
      ctx.rotate(t * 2.8);
    } else if (Math.abs(ha) > 0.005) {
      ctx.rotate(ha);
    }

    const isSheet = im.naturalWidth >= sk.w * 2;
    const f = isSheet ? (Math.floor(t * 14) % 4) : 0;
    const bankRow = (sk.banked && im.naturalHeight >= sk.h * 5) ? clamp(Math.round(((V?.vx || 0)) / 55) + 2, 0, 4) : 0;
    const sx = isSheet ? f * sk.w : 0;
    const sy = (sk.banked && im.naturalHeight >= sk.h * 5) ? bankRow * sk.h : 0;
    const sw = isSheet ? sk.w : im.naturalWidth;
    const sh = isSheet ? sk.h : im.naturalHeight;

    if ((e.type === 's9comet' || e.type === 's9_hydro_stealth') && XART.rdy('s9hq_carrier_thr')) {
      const thrIm = XART.get('s9hq_carrier_thr');
      const tf = Math.floor(S9O.clock * 26) % 4;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = alpha * 0.85;
      for (const tx of [-12, 12]) {
        ctx.drawImage(thrIm, tf * 64, 0, 64, 128, tx - 9, -sk.h * 0.54 - 16, 18, 34);
      }
      ctx.restore();
    }

    ctx.drawImage(im, sx, sy, sw, sh, -sk.w / 2, -sk.h / 2, sk.w, sk.h);

    const glow = getCyanGlowCanvas(sk.key);
    if (glow && e.flash <= 0) {
      const charging = !!((V && (V.warnDur > 0 || V.beam || V.kamiState === 'lock')) || (S && S.phase === 'uncloak_lock'));
      const gAlpha = charging
        ? (0.58 + 0.42 * Math.sin(S9O.clock * 28))
        : (0.34 + 0.28 * Math.sin(S9O.clock * 7.5 + e.x * 0.03) + 0.10 * Math.sin(S9O.clock * 19));
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = clamp(gAlpha * (S ? Math.max(0.55, alpha) : 1), 0, 0.95);
      ctx.drawImage(glow, sx, sy, sw, sh, -sk.w / 2, -sk.h / 2, sk.w, sk.h);
      ctx.restore();
      S9O.stat.glowDraws++;
    }

    if (e.flash > 0) {
      const isFire = typeof hitFlashColor === 'function' && /ff[4-7]|red|orange/i.test(hitFlashColor(e) || '');
      const fCol = isFire ? '#ff5522' : '#d8fbff';
      const tf = getSoftTintCanvas(sk.key, fCol);
      if (tf) {
        ctx.save();
        ctx.globalAlpha = Math.min(isFire ? 0.65 : 0.38, e.flash * 3.4);
        ctx.drawImage(tf, sx, sy, sw, sh, -sk.w / 2, -sk.h / 2, sk.w, sk.h);
        ctx.restore();
      }
    }

    if (typeof VD14 !== 'undefined' && VD14.muzzles && typeof er28Blit === 'function') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const m of VD14.muzzles) {
        if (m.owner !== e) continue;
        const mf = Math.min(3, Math.floor((m.t / m.life) * 4));
        er28Blit('ts58_jet_muzzle', mf, m.bx, m.by);
      }
      ctx.restore();
    }
    ctx.restore();

    drawS9EliteBar(e);
    return true;
  }

  // =========================================================================
  // 6. BOSS VISUAL POLISH HOOKS (TIDAL SOVEREIGN JET + CURRENT BREAKER + RINGS)
  // =========================================================================

  // FIX #1: Soft non-blinding translucent hit flashes on Tidal Sovereign Jet's modular pieces!
  if (S9O.base.tidalJetDraw) {
    tidalJetDraw = function (b) {
      if (!isS9() || !b || !b._ts58 || typeof tidalJetParts !== 'function' || typeof TIDAL_JET_DRAW_ORDER === 'undefined') {
        return S9O.base.tidalJetDraw.apply(this, arguments);
      }
      const T = b._ts58, y = b._drawY ?? b.y, parts = tidalJetParts(b), durations = TIDAL_JET_ART.durations;
      const sub = T.clock * (T.phase === 'charge' || T.mode === 'half' ? 26 : 16);
      const rotor = Math.floor(sub) % 8, rotorNext = (rotor + 1) % 8, blend = sub - Math.floor(sub);
      const ang = T.angle || 0;
      ctx.save();
      ctx.translate(Math.round(b.x), Math.round(y));
      if (Math.abs(ang) > 0.005) ctx.rotate(ang);
      for (const index of TIDAL_JET_DRAW_ORDER) {
        const p = parts[index];
        if (p.dead) continue;
        // Always draw crisp intact armor + spinning hydro-turbine FIRST, then soft translucent hit flash on top!
        ts58Blit('jet_hull', rotor * 4 + index, 0, 0);
        if (p.flash > 0) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = Math.min(0.36, p.flash * 2.6);
          ts58Blit('jet_hull', 8 * 4 + index, 0, 0);
          ctx.restore();
        }
      }
      const glow = typeof ts58JetGlowCanvas === 'function' ? ts58JetGlowCanvas() : null;
      if (glow && !b.dead) {
        const cw = TIDAL_JET_ART.hull.cw, ch = TIDAL_JET_ART.hull.ch, cols = TIDAL_JET_ART.hull.cols, [ox, oy] = TIDAL_JET_ART.hull.pivot;
        const pulse = 0.52 + 0.36 * Math.sin(T.clock * 9.5) + (T.charge || 0) * 0.42 + (T.mode === 'half' ? 0.35 : 0);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const index of TIDAL_JET_DRAW_ORDER) {
          const p = parts[index];
          if (p.dead) continue;
          const f0 = rotor * 4 + index, f1 = rotorNext * 4 + index;
          ctx.globalAlpha = clamp(pulse * (1 - blend * 0.45), 0, 0.95);
          ctx.drawImage(glow, (f0 % cols) * cw, Math.floor(f0 / cols) * ch, cw, ch, -ox, -oy, cw, ch);
          ctx.globalAlpha = clamp(pulse * (0.35 + blend * 0.55), 0, 0.95);
          ctx.drawImage(glow, (f1 % cols) * cw, Math.floor(f1 / cols) * ch, cw, ch, -ox, -oy, cw, ch);
        }
        ctx.restore();
      }
      ctx.restore();
      for (const p of parts) {
        const effect = p.rupture;
        if (!effect) continue;
        let age = T.clock + (b.dead ? b.dying : 0) - effect.time, frame = 0;
        while (frame < durations.length && age >= durations[frame]) age -= durations[frame++];
        if (frame < durations.length) ts58Blit('jet_break', frame * 4 + p.index, effect.x, effect.y);
      }
      if (!b.dead && T.deflect > 0) ts58Blit('muzzle', Math.floor((0.13 - T.deflect) * 90), b.x, y);
    };
  }

  // FIX #2: Replace giant flat mustard-yellow circle (rk50Blit 'field') on Tidal Sovereign Jet with a crisp cyan hydro-vortex surge ring!
  if (S9O.base.ts58Warn) {
    ts58Warn = function (b, T) {
      if (isS9() && T && (T.mode === 'half' || T.mode === 'lamp') && (T.phase === 'charge' || T.mode === 'half')) {
        const p = clamp(T.t / (T.mode === 'half' ? 3 : T.warm), 0, 1);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const r = 135 - p * 42 + Math.sin(T.clock * 22) * 6;
        ctx.strokeStyle = 'rgba(70, 245, 255,' + (0.35 + p * 0.55).toFixed(3) + ')';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(Math.round(b.x), Math.round(b.y), Math.max(36, r), 0, TAU);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(190, 255, 255,' + (0.45 + p * 0.50).toFixed(3) + ')';
        ctx.lineWidth = 2;
        ctx.setLineDash([14, 10]);
        ctx.beginPath();
        ctx.arc(Math.round(b.x), Math.round(b.y), Math.max(24, r * 0.72), T.clock * 4, T.clock * 4 + TAU);
        ctx.stroke();
        ctx.restore();
        if (typeof rk50Blit === 'function') {
          const colour = p < 0.45 ? 'green' : p < 0.8 ? 'yellow' : 'red';
          rk50Blit('symbol', colour, b.x, b.y - 145);
        }
        return;
      }
      return S9O.base.ts58Warn.apply(this, arguments);
    };
  }

  // FIX #3: Cap blocky low-res white enemy-kill shock rings on Stage 9 into sleek aqua ripples!
  if (S9O.base.spawnShockRing) {
    spawnShockRing = function (x, y, r, flavour) {
      if (isS9()) {
        const cappedR = Math.min(r || 36, 54);
        const s9Flav = (!flavour || flavour === 'fire' || flavour === 'orange') ? 'frost' : flavour;
        return S9O.base.spawnShockRing.call(this, x, y, cappedR, s9Flav);
      }
      return S9O.base.spawnShockRing.apply(this, arguments);
    };
  }

  // FIX #5: Clean up Current Breaker's overlapping checkerboard flight FOV cones into crisp readable lanes!
  if (S9O.base.cb112FlightWarnings) {
    cb112FlightWarnings = function (e) {
      if (!isS9() || !e || !e._cb112) return S9O.base.cb112FlightWarnings.apply(this, arguments);
      const q = e._cb112, north = q.phase === 'flight-warn-n';
      const prog = clamp(q.t / 0.85, 0, 1);
      q.warnLanes = [];
      // 1. Crisp central vertical flight corridor
      if (typeof cb112Warn === 'function') {
        cb112Warn(e, q.lane, north ? VH : PLAY.y, north ? -Math.PI / 2 : Math.PI / 2, prog, 56, 700);
      }
      // 2. Pulsing aqua direction chevrons along the rush corridor
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(95, 250, 255,' + (0.45 + prog * 0.50).toFixed(3) + ')';
      ctx.lineWidth = 3;
      const dir = north ? -1 : 1;
      for (let i = 0; i < 5; i++) {
        const cy = PLAY.y + 80 + ((i * 110 + S9O.clock * 220 * dir + 550) % 520);
        ctx.beginPath();
        ctx.moveTo(q.lane - 18, cy - dir * 10);
        ctx.lineTo(q.lane, cy + dir * 10);
        ctx.lineTo(q.lane + 18, cy - dir * 10);
        ctx.stroke();
      }
      // 3. Clean, non-overlapping staggered side-wave indicators (3 crisp bands instead of muddy 10-band checkerboard!)
      const L = camLeftX(), R = camRightX();
      for (let n = 0; n < 3; n++) {
        const yy = PLAY.y + 135 + n * 155;
        if (typeof cb112Warn === 'function') {
          cb112Warn(e, q.lane - 24, yy, Math.PI, prog * 0.72, 42, Math.max(40, q.lane - L));
          cb112Warn(e, q.lane + 24, yy, 0, prog * 0.72, 42, Math.max(40, R - q.lane));
        }
        q.warnLanes.push({ x: q.lane - 24, y: yy, angle: Math.PI, width: 42 });
        q.warnLanes.push({ x: q.lane + 24, y: yy, angle: 0, width: 42 });
      }
      ctx.restore();
    };
  }

  // =========================================================================
  // 7. HOOKS: SILENCE S911 CONFLICT, DYNAMIC WAVE FLIGHT, & BOSS COORDINATION
  // =========================================================================
  if (S9O.base.load) {
    stageLoadBegin = function (n, keys) {
      return S9O.base.load.call(this, n, n === 9 ? [...(keys || []), ...HQ_KEYS] : keys);
    };
  }

  if (S9O.base.begin) {
    beginStage = function (n) {
      if (n === 9) {
        window.S9T10_OFF = 1;
        S9O.clock = 0;
        S9O.carrier = null;
        S9O.carrierPending = false;
        S9O.carrierRecoupT = 0;
        S9O.carrierSpawned = false;
        S9O.carrierDestroyed = false;
        S9O.carrierDeploys = 0;
        S9O.carrierDark = 0;
        S9O.hydroOrbs = [];
        S9O.torpedoes = [];
        S9O.geysers = [];
        S9O.retinas = [];
        S9O.clearedForMini = false;
        S9O.clearedForBoss = false;
        S9O.tidalRebalanced = false;
        S9O.tidalBrokenFlags = [false, false, false, false];
        for (const w of SIGNATURE_WAVES) w.done = false;
        for (const k of Object.keys(S9O.stat)) S9O.stat[k] = 0;
        warmHQ();
      } else {
        window.S9T10_OFF = 0;
      }
      return S9O.base.begin.apply(this, arguments);
    };
  }

  if (S9O.base.s911Tick) {
    s911Tick = function (e, dt) {
      if (isS9() && e && e._s911 && e._s911.model !== 'current' && S9_HYDRO_MAP[e.type]) {
        if (e._s9CarrierLaunch) return; // owned by curved north-sweeping carrier launch controller!
        if (!e._s9Entered) {
          const L = camLeftX() + 56, R = camRightX() - 56, top = typeof viewTopY === 'function' ? viewTopY() : 0;
          if (e.x < L) e.x = Math.min(L + 8, e.x + 250 * dt);
          else if (e.x > R) e.x = Math.max(R - 8, e.x - 250 * dt);
          if (e.y < top + 96) e.y += 225 * dt;
          if (e.x >= L && e.x <= R && e.y >= top + 92) e._s9Entered = true;
        }
        return;
      }
      return S9O.base.s911Tick.apply(this, arguments);
    };
  }

  if (S9O.base.spawnBoss) {
    spawnBoss = function () {
      if (isS9() && (S9O.carrierPending || (S9O.carrier && !S9O.carrier.dead))) {
        return null;
      }
      return S9O.base.spawnBoss.apply(this, arguments);
    };
  }

  if (S9O.base.spawn) {
    spawnEnemy = function (type, x, y, opt) {
      if (!isS9()) return S9O.base.spawn.apply(this, arguments);
      if (type === 's9_abyssal_carrier' || type === 's9_hydro_stealth' || type === 'cbreak') {
        return S9O.base.spawn.apply(this, arguments);
      }
      const fromCarrier = !!(opt && opt._fromCarrier);
      const forcedSig = !!(opt && opt._s9Signature);
      const bossBusy = !!(
        (typeof subBossActive !== 'undefined' && subBossActive && subBoss && !subBoss.dead) ||
        (typeof bossActive !== 'undefined' && bossActive && boss && !boss.dead) ||
        (typeof warnT !== 'undefined' && warnT > 0 && (warnKind === 'sub' || warnKind === 'boss')) ||
        (!fromCarrier && (S9O.carrierPending || (S9O.carrier && !S9O.carrier.dead)))
      );
      if (bossBusy) {
        S9O.stat.blockedTraffic++;
        return null;
      }
      const live = (typeof enemies !== 'undefined' && enemies) ? enemies.filter(e => isLive(e) && !isBossOrCarrier(e)) : [];
      if (!fromCarrier && !forcedSig && live.length >= 6) {
        S9O.stat.blockedTraffic++;
        return null;
      }
      if (!forcedSig && HEAVY_AIR.has(type) && live.filter(e => HEAVY_AIR.has(e.type)).length >= 2) {
        S9O.stat.blockedTraffic++;
        return null;
      }
      const e = S9O.base.spawn.apply(this, arguments);
      if (e) {
        if (type === 's9comet') { e._s9CometUpgraded = true; S9O.stat.cometsUpgraded++; }
        if (ELITE_TYPES.has(type)) e._s9Elite = true;
        if (S9_HYDRO_MAP[type] && !e._s9HpTuned) {
          e._s9HpTuned = true;
          if (type === 's9singularity') e.hp = e.maxhp = e._maxhp = Math.round([110, 145, 180, 220, 260][rankIdx()]);
          else if (type === 's9gunship' || type === 's9prism') e.hp = e.maxhp = e._maxhp = Math.min(e.hp, Math.round([58, 74, 92, 114, 136][rankIdx()]));
        }
      }
      return e;
    };
  }

  if (S9O.base.hitEnemy) {
    hitEnemy = function (e, dmg) {
      if (isS9() && e && e._s9Carrier) {
        const C = e._s9Carrier;
        if (e.dead || e._noHit || C.phase === 'dying') return false;
        const d = Math.max(1, dmg || 1);
        const q = typeof _dmgBullet !== 'undefined' ? _dmgBullet : null;
        let hitPod = null;
        if (q && Number.isFinite(q.x)) {
          for (const pod of C.pods) {
            if (!pod.dead && Math.abs(q.x - (e.x + pod.dx)) < 46 && Math.abs(q.y - (e.y + pod.dy)) < 68) {
              hitPod = pod;
              break;
            }
          }
        }
        if (hitPod) {
          hitPod.hp = Math.max(0, hitPod.hp - d);
          hitPod.flash = 0.18;
          if (hitPod.hp <= 0) {
            hitPod.dead = true;
            if (typeof explode === 'function') explode(e.x + hitPod.dx, e.y + hitPod.dy, 54, 'cyan');
            if (typeof spawnShockRing === 'function') spawnShockRing(e.x + hitPod.dx, e.y + hitPod.dy, 52, 'frost');
            if (typeof floatText === 'function') floatText(e.x + hitPod.dx, e.y + hitPod.dy - 14, 'TURBINE POD BLOWN!', '#5ef8ff');
            try { Audio.SFX.explosion?.(); } catch (_e) {}
          }
        }
        e.hp = Math.max(0, e.hp - d);
        e.flash = 0.08;
        if (typeof weaponHitSfx === 'function') weaponHitSfx('normal');
        if (typeof stageStats !== 'undefined') stageStats.dmgDealt += d;
        if (e.hp <= 0) {
          C.phase = 'dying';
          C.dyingT = 0;
          C.doorOpen = false;
          S9O.carrierDestroyed = true;
          if (typeof score !== 'undefined') score += e.score;
          if (typeof floatText === 'function') floatText(e.x, e.y - 24, 'LEVIATHAN ARK SUNK!', '#78ffff');
          shake = Math.max(shake || 0, 10);
          try { Audio.SFX.explosionBig?.(); } catch (_e) {}
        }
        return true;
      }
      return S9O.base.hitEnemy.apply(this, arguments);
    };
  }

  function clearArenaForSetPiece() {
    if (typeof enemies === 'undefined' || !enemies) return;
    for (const e of enemies) {
      if (!e || e.dead || isBossOrCarrier(e)) continue;
      e._s9Retreat = true;
      e.shoots = false;
      e.fireCd = 999;
      if (e._vd14) { e._vd14.warnDur = 0; e._vd14.beam = null; }
    }
    S9O.retinas = [];
  }

  if (S9O.base.update) {
    updatePlay = function (dt) {
      const r = S9O.base.update.apply(this, arguments);
      if (!isS9() || typeof state === 'undefined' || state !== GS.PLAY) return r;
      const step = Math.min(0.05, Math.max(0, dt || 0));
      S9O.clock += step;

      // A. Tidal Sovereign Jet Miniboss Rebalance + Rupture Callouts + Damaged-Nacelle Sparks
      if (typeof subBossActive !== 'undefined' && subBossActive && subBoss && !subBoss.dead && subBoss._ts58) {
        if (!S9O.clearedForMini) { S9O.clearedForMini = true; clearArenaForSetPiece(); }
        if (!S9O.tidalRebalanced) {
          S9O.tidalRebalanced = true;
          const rk = rankIdx();
          const coop = (typeof coopActive === 'function' && coopActive()) ? 1.4 : 1.0;
          const targetHp = Math.round([1450, 1950, 2650, 3450, 4200][rk] * coop);
          if (subBoss.maxhp > targetHp * 1.15) {
            subBoss.maxhp = targetHp;
            subBoss.hp = targetHp;
            subBoss._ts58.nativeHP = targetHp;
            subBoss._ts58.parts = null;
          }
        }
        const parts = subBoss._ts58.parts;
        if (parts) {
          for (const p of parts) {
            if (p.dead && !S9O.tidalBrokenFlags[p.index]) {
              S9O.tidalBrokenFlags[p.index] = true;
              const lbl = p.index === 0 ? 'PORT NACELLE RUPTURED!' : p.index === 2 ? 'STARBOARD NACELLE RUPTURED!' : p.index === 3 ? 'PRESSURE CORE EXPOSED!' : null;
              if (lbl && typeof floatText === 'function') floatText(subBoss.x, (subBoss._drawY ?? subBoss.y) - 42, lbl, '#68f8ff');
            }
            if (!p.dead && p.hp < p.maxhp * 0.55 && Math.random() < 0.28 && typeof spark === 'function') {
              const ox = p.index === 0 ? -74 : p.index === 2 ? 72 : 0;
              spark(subBoss.x + ox + (Math.random() - 0.5) * 32, (subBoss._drawY ?? subBoss.y) + (Math.random() - 0.5) * 38, p.hp < p.maxhp * 0.25 ? '#48f8ff' : '#9aa8ba', 1);
            }
          }
        }
      }

      // B. Current Breaker Entrance Clearing + Balanced Final Boss HP
      const bossLive = !!(typeof bossActive !== 'undefined' && bossActive && boss && !boss.dead);
      const miniLive = !!(typeof subBossActive !== 'undefined' && subBossActive && subBoss && !subBoss.dead);
      const bossWarn = !!(typeof warnT !== 'undefined' && warnT > 0 && warnKind === 'boss');
      if (bossLive || bossWarn) {
        if (!S9O.clearedForBoss) { S9O.clearedForBoss = true; clearArenaForSetPiece(); }
        if (bossLive && boss._cb112Boss && !boss._s9BossRebalanced) {
          boss._s9BossRebalanced = true;
          const rk = rankIdx();
          const coop = (typeof coopActive === 'function' && coopActive()) ? 1.4 : 1.0;
          const targetBossHp = Math.round([2100, 2900, 3800, 4800, 5800][rk] * coop);
          if (boss.maxhp > targetBossHp * 1.15) {
            boss.maxhp = targetBossHp;
            boss.hp = targetBossHp;
          }
        }
      }

      // C. Leviathan Ark 1.6s Clean Recoup Pause -> Dramatic Uncluttered Overflight!
      if (!S9O.carrierSpawned && !S9O.carrierPending && !miniLive && !bossLive && typeof subBossDone !== 'undefined' && subBossDone && typeof stageTimer === 'number' && stageTimer >= 32.2) {
        S9O.carrierPending = true;
        S9O.carrierRecoupT = 1.65;
        clearArenaForSetPiece();
      }
      if (S9O.carrierPending) {
        S9O.carrierRecoupT -= step;
        if (S9O.carrierRecoupT <= 0) {
          S9O.carrierPending = false;
          spawnAbyssalCarrier();
        }
      }
      if ((S9O.carrierPending || (S9O.carrier && !S9O.carrier.dead)) && typeof stageTimer === 'number' && typeof curStage !== 'undefined' && curStage) {
        const capT = (curStage.length || 42) - 2.2;
        if (stageTimer > capT) stageTimer = capT;
      }

      const wantDark = (S9O.carrier && !S9O.carrier.dead && S9O.carrier._s9Carrier?.phase !== 'dying') ? 0.38 : 0;
      S9O.carrierDark = clamp(S9O.carrierDark + clamp(wantDark - S9O.carrierDark, -step * 1.4, step * 1.4), 0, 0.45);

      // D. Guaranteed Stage 9 Signature Elite Beats (Stealth Raiders, Kamikaze Mantas, Whipping-Tentacle Jelly-Brain!)
      if (!miniLive && !bossLive && !S9O.carrierPending && !(S9O.carrier && !S9O.carrier.dead) && typeof stageTimer === 'number') {
        const L0 = camLeftX(), R0 = camRightX(), top0 = viewTopY();
        for (const w of SIGNATURE_WAVES) {
          if (!w.done && stageTimer >= w.at) {
            w.done = true;
            if (w.kind === 'stealth') {
              spawnStealthRaider(w.side, null);
            } else if (w.kind === 'manta') {
              const mx = w.side < 0 ? L0 + 120 : R0 - 120;
              const m = spawnEnemy('vmanta', mx, top0 - 70, { _s9Signature: true });
              if (m) S9O.stat.mantasSpawned++;
            } else if (w.kind === 'jelly') {
              const j = spawnEnemy('s9singularity', (L0 + R0) * 0.5, top0 - 95, { _s9Role: 'orb', _s9Signature: true });
              if (j) S9O.stat.jelliesSpawned++;
            }
          }
        }
      }

      // E. Tick All Active Stage 9 Ships (Retreat First! Zero Stealth-Retreat Bug!)
      const L = camLeftX() + 44, R = camRightX() - 44, top = viewTopY() + 48;
      const live = (typeof enemies !== 'undefined' && enemies) ? enemies.filter(isLive) : [];
      for (const e of live) {
        if (e._s9Carrier) { tickAbyssalCarrier(e, step); continue; }
        // Retreat check runs BEFORE Stealth Raider & VD14 so arenas clear 100% cleanly!
        if (e._s9Retreat) {
          const mid = (L + R) * 0.5;
          e.x += (e.x < mid ? -1 : 1) * 380 * step;
          e.y -= 420 * step;
          if (e.y < top - 115 || e.x < L - 115 || e.x > R + 115) e.dead = true;
          continue;
        }
        if (e._s9Stealth) { tickStealthRaider(e, step); continue; }

        // Carrier-launched Hydro-Comet: scale out, curve sharply left/right & rocket NORTH off-screen, then dive back down!
        if (e._s9CarrierLaunch) {
          const CL = e._s9CarrierLaunch;
          CL.t += step;
          e._s9CarrierScale = Math.min(1, 0.34 + CL.t * 1.25);
          const px = e.x, py = e.y;
          if (CL.t < 0.45) {
            e.x += CL.side * 215 * step;
            e.y += 105 * step;
          } else {
            e.x += CL.side * 160 * step;
            e.y -= 395 * step;
          }
          e._s9HeadOverride = Math.atan2(e.y - py, e.x - px) - Math.PI / 2;
          if (e.y < top - 115) {
            e._s9CarrierLaunch = null;
            e._s9HeadOverride = null;
            e._v31KeepOffscreen = false;
            e._s9CarrierScale = 1;
            e.x = CL.side < 0 ? L + 45 : R - 45;
            e.y = top - 50;
            e._s9Entered = false;
          }
          continue;
        }

        // Dynamic Arcade-101 Sweeping S-Curve Flight for s9interceptor & s9comet (NEVER camp at top edge or freeze dead!)
        if (e._vd14 && e._vd14.role === 'laser') {
          if (e._vd14.zigState === 'lock') {
            e._vd14.zigState = 'dart';
            e._vd14.zigT = 0.95;
          }
          if (!e._vd14.zigTarget || e._vd14.zigTarget.y < top + 95) {
            const cx = (L + R) * 0.5;
            e._vd14.zigTarget = {
              x: clamp(e.x < cx ? lerp(cx + 45, R - 12, Math.random()) : lerp(L + 12, cx - 45, Math.random()), L, R),
              y: clamp(top + 115 + Math.random() * 145, top + 100, VH * 0.56),
            };
          }
        }

        // Target Lock-On Retina when Kamikaze Manta locks on!
        if (e._vd14 && e._vd14.role === 'kamikaze' && e._vd14.kamiState === 'lock' && !e._s9RetinaMarked) {
          e._s9RetinaMarked = true;
          if (typeof player !== 'undefined' && player && !player.dead) {
            addLockRetina(e, player.x, player.y, 0.55, 'MANTA LOCK');
          }
        }

        // Twin-Hull Hydro-Jet (s9gunship): Target Lock-On Retina -> Twin Curving Shootable Homing Hydro-Torpedoes!
        if (e.type === 's9gunship' && e.y > top + 20 && e.y < VH * 0.56) {
          e._s9TorpCd = (e._s9TorpCd == null ? 1.55 : e._s9TorpCd - step);
          if (e._s9TorpCd <= 0) {
            e._s9TorpCd = rankIdx() >= 3 ? 3.2 : 4.0;
            const tgt = (typeof targetShip === 'function' ? targetShip(e.x, e.y) : player) || { x: (L + R) * 0.5, y: VH - 80 };
            addLockRetina(e, tgt.x, tgt.y, 0.55, 'TORPEDO LOCK');
            const a = Math.atan2(tgt.y - e.y, tgt.x - e.x);
            spawnHomingHydroTorpedo(e, e.x - 22, e.y + 44, a, -1);
            spawnHomingHydroTorpedo(e, e.x + 22, e.y + 44, a, 1);
          }
        }

        // Stage 9 Orb Casters launch rupturing Hydro-Pressure Orbs!
        if (ORB_CASTERS.has(e.type) && e.y > top + 24 && e.y < VH * 0.56) {
          e._s9OrbCd = (e._s9OrbCd == null ? (1.15 + Math.random() * 0.85) : e._s9OrbCd - step);
          if (e._s9OrbCd <= 0) {
            e._s9OrbCd = rankIdx() >= 3 ? 3.1 : 3.9;
            const tgt = (typeof targetShip === 'function' ? targetShip(e.x, e.y) : player) || { x: (L + R) * 0.5, y: VH - 80 };
            const a = Math.atan2(tgt.y - e.y, tgt.x - e.x);
            spawnHydroPressureOrb(e, e.x, e.y + 30, a, 158);
          }
        }

        if (e._s9Elite && e.hp < (e.maxhp || e._maxhp || 100) * 0.45 && Math.random() < 0.14 && typeof spark === 'function') {
          spark(e.x + (Math.random() - 0.5) * 34, e.y + (Math.random() - 0.5) * 30, '#60f8ff', 1);
        }
      }

      // Pairwise anti-stacking separation across ALL active Stage 9 regular ships
      const air = live.filter(e => !isBossOrCarrier(e) && !e._s9Retreat && !e._s9CarrierLaunch && e.y > top - 40 && e.y < VH - 10);
      for (let i = 0; i < air.length; i++) {
        for (let j = i + 1; j < air.length; j++) {
          const a = air[i], b = air[j];
          const minD = (HEAVY_AIR.has(a.type) || HEAVY_AIR.has(b.type)) ? 94 : 78;
          let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
          if (d < minD) {
            if (d < 0.5) { dx = (i % 2 ? 1 : -1); dy = 0.25; d = 1; }
            const push = Math.min(265 * step, (minD - d) * 0.65);
            const nx = dx / d, ny = dy / d;
            a.x = clamp(a.x - nx * push, L, R);
            b.x = clamp(b.x + nx * push, L, R);
            a.y = clamp(a.y - ny * push * 0.55, top - 16, VH * 0.65);
            b.y = clamp(b.y + ny * push * 0.55, top - 16, VH * 0.65);
            S9O.stat.sepPushes++;
          }
        }
      }

      // Convert any legacy pink S911 or s9comet bullets to crisp glowing cyan hydro-darts!
      if (typeof eBullets !== 'undefined' && eBullets) {
        for (let i = 0; i < eBullets.length; i++) {
          const q = eBullets[i];
          if (!q || q.dead || q._ts58Owner || q._cb112Roller || q._cb112Wave) continue;
          const own = q._s911Owner || q.owner;
          if (q._s911Pink || (own && own.type === 's9comet' && !q._vd14Proj)) {
            q._s911Pink = false;
            q._vd14 = 1;
            q._vd14Proj = 'dart';
          }
        }
      }

      tickHydroOrbsTorpedoesAndGeysers(step);
      tickRetinas(step);
      return r;
    };
  }

  if (S9O.base.drawBG) {
    drawBG = function () {
      const r = S9O.base.drawBG.apply(this, arguments);
      if (isS9() && S9O.carrierDark > 0.01) {
        ctx.save();
        ctx.fillStyle = 'rgba(0, 6, 20,' + S9O.carrierDark.toFixed(3) + ')';
        ctx.fillRect(camLeftX(), viewTopY(), viewW(), VH - viewTopY());
        ctx.restore();
      }
      return r;
    };
  }

  if (S9O.base.drawEnemy) {
    drawEnemy = function (e) {
      if (isS9() && e && !e.dead && e._dyingT == null) {
        if (e._s9Carrier) {
          if (e._s9Carrier.phase === 'overflight_up') return true;
          return drawAbyssalCarrier(e);
        }
        if (S9_HYDRO_MAP[e.type]) {
          if (drawStage9HydroShip(e)) return true;
        }
      }
      return S9O.base.drawEnemy.apply(this, arguments);
    };
  }

  if (S9O.base.drawBullets) {
    drawBullets = function () {
      const r = S9O.base.drawBullets.apply(this, arguments);
      if (!isS9()) return r;

      // 1. Target Lock-On Retinas
      for (const rt of S9O.retinas) {
        const prog = clamp(rt.t / rt.dur, 0, 1);
        if (typeof groundTargetReticleDraw === 'function') {
          groundTargetReticleDraw(rt.x, rt.y, 76, prog, 0.92);
        } else {
          ctx.save();
          ctx.strokeStyle = prog > 0.65 ? '#ff5555' : '#4cf8ff';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(Math.round(rt.x), Math.round(rt.y), 24 + (1 - prog) * 18, 0, TAU);
          ctx.stroke();
          ctx.restore();
        }
      }

      // 2. Shootable Curving Homing Hydro-Torpedoes
      if (S9O.torpedoes.length) {
        const tIm = typeof XART !== 'undefined' ? XART.get('s9h_proj_torpedo') : null;
        for (const tp of S9O.torpedoes) {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.translate(Math.round(tp.x), Math.round(tp.y));
          ctx.rotate(Math.atan2(tp.vy, tp.vx) - Math.PI / 2);
          if (tIm && tIm.complete && tIm.naturalWidth) {
            ctx.drawImage(tIm, -15, -28, 30, 56);
            if (tp.flash > 0) {
              ctx.globalCompositeOperation = 'lighter';
              ctx.drawImage(tIm, -15, -28, 30, 56);
            }
          } else {
            ctx.fillStyle = '#58f4ff';
            ctx.fillRect(-5, -14, 10, 28);
          }
          ctx.restore();
        }
      }

      // 3. Spinning Shootable Hydro-Pressure Orbs
      if (S9O.hydroOrbs.length && XART.rdy('s9hq_hydro_orb_strip')) {
        const oIm = XART.get('s9hq_hydro_orb_strip');
        const fi = Math.floor(S9O.clock * 18) % 4;
        for (const o of S9O.hydroOrbs) {
          const sz = Math.round(52 + Math.sin(o.t * 16) * 4);
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.translate(Math.round(o.x), Math.round(o.y));
          ctx.rotate(o.t * 3.8);
          ctx.drawImage(oIm, fi * 64, 0, 64, 64, -sz / 2, -sz / 2, sz, sz);
          if (o.flash > 0) {
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = 0.65;
            ctx.drawImage(oIm, fi * 64, 0, 64, 64, -sz / 2, -sz / 2, sz, sz);
          }
          ctx.restore();
        }
      }

      // 4. Vertical Mini Hydro-Geyser Ruptures
      if (S9O.geysers.length && XART.rdy('s9hq_hydro_gey_strip')) {
        const gIm = XART.get('s9hq_hydro_gey_strip');
        for (const g of S9O.geysers) {
          const u = clamp(g.t / g.life, 0, 1);
          const fi = Math.min(3, Math.floor(u * 4));
          const gw = 108, gh = 144;
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.globalAlpha = u > 0.78 ? (1 - u) / 0.22 : 1;
          ctx.drawImage(gIm, fi * 96, 0, 96, 128, Math.round(g.x - gw / 2), Math.round(g.y - gh + 18), gw, gh);
          ctx.restore();
        }
      }

      // 5. Leviathan Ark Dramatic Overflight Pass ON TOP OF Player!
      if (S9O.carrier && !S9O.carrier.dead && S9O.carrier._s9Carrier?.phase === 'overflight_up') {
        drawAbyssalCarrier(S9O.carrier);
      }
      return r;
    };
  }

  // Replace giant muddy yellow FOV cones on Stage 9 regular units with sleek hydro-cyan arcade sightlines!
  if (typeof combatWarningDraw === 'function') {
    const _origS9Warn = combatWarningDraw;
    combatWarningDraw = function (owner, q) {
      if (isS9() && owner && q && q.progress != null && !owner._boss && !owner._mini) {
        const k = clamp(q.progress, 0, 1);
        const ang = Math.atan2((q.ey ?? q.y + 100) - q.y, (q.ex ?? q.x) - q.x);
        const len = Number.isFinite(q.len) ? q.len : 540;
        const ex = q.x + Math.cos(ang) * len, ey = q.y + Math.sin(ang) * len;
        const pulse = 0.5 + 0.5 * Math.sin(S9O.clock * 28);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(95, 240, 255,' + (0.28 + k * 0.55 * pulse).toFixed(3) + ')';
        ctx.lineWidth = 1.5 + k * 2.0;
        ctx.beginPath();
        ctx.moveTo(q.x, q.y);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.fillStyle = 'rgba(215, 252, 255,' + (0.45 + k * 0.50).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(q.x, q.y, 3.2 + k * 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return;
      }
      return _origS9Warn.apply(this, arguments);
    };
  }

  window.__BOF_STAGE9_OVERHAUL_1220 = S9O;
})();
