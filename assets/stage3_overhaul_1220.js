'use strict';
/* ============================================================================
   STAGE 3 — ICE STILL CAN'T SEE: SECOND-HALF DIRECTOR'S CUT (1220)
   Scope: STRICTLY Stage 3 (run.stage === 3) regular waves & Act 2 escalation
   leading into Cryo Spear (zero changes to Cryo Spear boss or other stages).

   Inspired by Raiden II, Fire Shark, Aero Fighters 2 & Elemental Master:
   1. Opts Stage 3 out of WV13 random clutter (window.WV13_OFF_3 = 1) so jets
      never stack/stall mid-air and chunky orange shock rings never pop on ice.
   2. GPT Modular Arctic Ground Armor locked strictly to cleared central snow
      corridors (T.mapY terrain lock — ZERO sideways drift, ZERO stacking):
      - Cryo-Cannon Heavy Tank (rotating cryogenic railgun turret + bore tell +
        accelerating Cryo Lance & frost flankers + scorched crater wreck).
      - Frost-Flak Twin-MG Tank (rotating twin rapid-fire barrels with alternating
        left/right muzzle flashes + tight frost-flak bursts + scorched wreck).
   3. Destructible Cryo-Coolant Barrel Clusters along snow clearings — shoot one
      for a crisp 16-bit CRYO CHAIN! frost-shatter blast that damages nearby
      tanks/drones and chain-detonates adjacent drums!
   4. Five choreographed Act 2 SHMUP formations (t = 25.5s .. 47.5s):
      - W2A (26.0s): Aero Fighters 2 Twin Diagonal V-Wedge + Flak Tank + Barrels
      - W2B (30.5s): Fire Shark Symmetrical Corner Pincer + Cryo-Cannon Tank
      - W2C (35.2s): Elemental Master Sweeping Glacier Ribbon + Dual Tank Convoy
      - W2D (40.0s): Raiden II Dual Glacier Carrier Spotlight + Flanking Strikers
      - W2E (44.8s): Pre-Boss Blizzard Vanguard Chevron into Cryo Spear Boss
   5. Soft translucent hit flashes (0.34 cyan-white, 0.50 fiery-red for Fire 2x),
      Zero-Gen Pixel-Extracted cyan emissive glow, sleek cyan-white sightlines,
      and world-space icy-cyan rectangular HP bars on heavy Arctic elites.
   Kill switch: window.S3O_OFF = 1
   ============================================================================ */
(function () {
  if (typeof window === 'undefined' || window.__BOF_STAGE3_OVERHAUL_1220) return;

  window.WV13_OFF_3 = 1;

  const HQ_BASE = 'assets/game/levels/stage_03/hq_overhaul/';
  const HQ_ASSETS = {
    s3hq_cryo_hull:   HQ_BASE + 'cryo_tank_hull.png',
    s3hq_cryo_turret: HQ_BASE + 'cryo_tank_turret.png',
    s3hq_cryo_wreck:  HQ_BASE + 'cryo_tank_wreck.png',
    s3hq_flak_hull:   HQ_BASE + 'flak_tank_hull.png',
    s3hq_flak_turret: HQ_BASE + 'flak_tank_turret.png',
    s3hq_barrels:     HQ_BASE + 'cryo_barrels.png',
    s3hq_mg_muzzle:   'assets/game/levels/stage_03/boss/hq_rime/cryo_mg_muzzle_strip.png',
    s3hq_laser_muz:   'assets/game/levels/stage_03/boss/hq_rime/cryo_laser_muzzle_strip.png',
    s3hq_blizz_orb:   'assets/game/levels/stage_03/projectiles/hq_cryo/blizzard_ball_strip.png',
    s3hq_frost_pel:   'assets/game/levels/stage_03/projectiles/hq_cryo/frost_pellet_strip.png',
    s3hq_frost_ndl:   'assets/game/levels/stage_03/projectiles/hq_cryo/frost_needle_strip.png',
  };
  const HQ_KEYS = Object.keys(HQ_ASSETS);
  if (typeof XART !== 'undefined' && XART._src) {
    for (const [k, p] of Object.entries(HQ_ASSETS)) XART._src[k] = p;
  }

  const GLOW_CACHE = Object.create(null);
  function getCyanGlowMask(key) {
    if (GLOW_CACHE[key] !== undefined) return GLOW_CACHE[key];
    if (typeof XART === 'undefined' || !XART.rdy || !XART.rdy(key)) return null;
    const im = XART.get(key);
    const w = im?.naturalWidth || im?.width || 0;
    const h = im?.naturalHeight || im?.height || 0;
    if (!w || !h) return null;
    try {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const g = c.getContext('2d');
      g.drawImage(im, 0, 0);
      const id = g.getImageData(0, 0, w, h);
      const d = id.data;
      let n = 0;
      for (let i = 0; i < d.length; i += 4) {
        const a = d[i + 3];
        if (a < 40) { d[i + 3] = 0; continue; }
        const r = d[i], gr = d[i + 1], b = d[i + 2];
        const isCyan = (b > 175 && gr > 145 && b > r + 28) || (b > 215 && gr > 195 && r > 140);
        if (isCyan) {
          d[i] = Math.min(255, Math.round(r * 0.7 + 55));
          d[i + 1] = Math.min(255, Math.round(gr * 0.9 + 55));
          d[i + 2] = 255;
          d[i + 3] = a;
          n++;
        } else {
          d[i + 3] = 0;
        }
      }
      if (n < 8) { GLOW_CACHE[key] = null; return null; }
      g.putImageData(id, 0, 0);
      GLOW_CACHE[key] = c;
      return c;
    } catch (_e) {
      GLOW_CACHE[key] = null;
      return null;
    }
  }

  const S3O = {
    clock: 0,
    prevScroll: null,
    firedAct2: new Set(),
    tanks: [],
    wrecks: [],
    barrels: [],
    shatterRings: [],
    muzzles: [],
    snowFlakes: [],
    stat: {
      tanksSpawned: 0,
      tanksDestroyed: 0,
      barrelsSpawned: 0,
      barrelsDestroyed: 0,
      cryoChains: 0,
      act2WavesFired: 0,
      modTurretsTrimmed: 0,
      shatterRingsDrawn: 0,
    },
    base: {
      load: typeof stageLoadBegin === 'function' ? stageLoadBegin : null,
      begin: typeof beginStage === 'function' ? beginStage : null,
      spawn: typeof spawnEnemy === 'function' ? spawnEnemy : null,
      update: typeof updatePlay === 'function' ? updatePlay : null,
      drawEnemy: typeof drawEnemy === 'function' ? drawEnemy : null,
      drawS3Ice: typeof drawS3Ice === 'function' ? drawS3Ice : null,
      drawBullets: typeof drawBullets === 'function' ? drawBullets : null,
      spawnShockRing: typeof spawnShockRing === 'function' ? spawnShockRing : null,
    }
  };

  function isS3() {
    return !window.S3O_OFF && typeof run !== 'undefined' && run && run.stage === 3;
  }
  function isLive(e) {
    return !!e && !e.dead && e.hp > 0 && e._dyingT == null;
  }
  function warmAllHQ() {
    if (typeof XART === 'undefined' || !XART.rdy) return;
    for (const k of HQ_KEYS) XART.rdy(k);
  }
  function rankIdx() {
    if (typeof target17Rank === 'function') return clamp(target17Rank(), 0, 4);
    const m = { easy: 0, normal: 1, hard: 2, furious: 3, insanity: 4 };
    return m[typeof diffKey === 'string' ? diffKey : 'normal'] ?? 1;
  }
  function viewL() { return typeof camLeftX === 'function' ? camLeftX() : 0; }
  function viewR() { return typeof camRightX === 'function' ? camRightX() : (typeof worldWidth === 'function' ? worldWidth() : 680); }
  function viewW() { return Math.max(320, viewR() - viewL()); }
  function viewH() { return typeof VH === 'number' ? VH : 640; }
  function laneX(fx) { return viewL() + viewW() * fx; }
  function angDiff(a) { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; }

  function spawnCryoShatter(x, y, maxR, tint) {
    S3O.shatterRings.push({
      x, y, t: 0, dur: 0.42, maxR: maxR || 76,
      tint: tint || '#7ceeff',
      spokes: 8 + ((Math.random() * 4) | 0),
      rot: Math.random() * TAU
    });
    S3O.stat.shatterRingsDrawn++;
  }

  function spawnMuzzle(x, y, angle, isLaser) {
    S3O.muzzles.push({
      x, y, angle, t: 0, dur: isLaser ? 0.24 : 0.14,
      key: isLaser ? 's3hq_laser_muz' : 's3hq_mg_muzzle',
      scale: isLaser ? 0.92 : 0.64
    });
  }

  // Ground-plate scroll delta (strict terrain adhesion — ZERO sideways drift!)
  function scrollDelta(dt) {
    const cur = (typeof mapScroll === 'number') ? mapScroll : null;
    if (cur == null) return 40 * dt;
    if (S3O.prevScroll == null) { S3O.prevScroll = cur; return 40 * dt; }
    const d = cur - S3O.prevScroll;
    S3O.prevScroll = cur;
    if (d < -4 || d > 40) return 40 * dt;
    return Math.max(0, d);
  }

  function s3LaneBlocked(self, laneTargetX, y, minGap) {
    for (const o of enemies) {
      if (!isLive(o) || o === self || !o._s3ModTank) continue;
      if (Math.abs(o.x - laneTargetX) < 52 && o.y > y && (o.y - y) < (minGap || 98)) return true;
    }
    return false;
  }

  // Spawn GPT Modular Arctic Tank (Cryo-Cannon Heavy or Frost-Flak Twin-MG)
  function spawnArcticTank(kind, fx, yOff) {
    if (!S3O.base.spawn) return null;
    warmAllHQ();
    const rk = rankIdx();
    const isCryo = kind === 'cryo';
    const x = laneX(fx);
    const y = (yOff != null ? yOff : -54);
    const e = S3O.base.spawn.call(this, 's3tank', x, y, {});
    if (!e) return null;
    const hpBase = isCryo ? (32 + rk * 7) : (26 + rk * 6);
    e.hp = hpBase;
    e._maxhp = hpBase;
    e.maxhp = hpBase;
    e.w = 72; e.h = 80;
    e.vx = 0; e.vy = 0;
    e.pattern = 's3modtank';
    e._s3ice = null;
    e.ground = true;
    e.isGround = true;
    e.score = isCryo ? 1850 : 1450;
    e._s3ModTank = {
      kind,
      laneX: x,
      turretA: Math.PI / 2,
      stopY: viewH() * (isCryo ? 0.30 : 0.36) + (Math.random() - 0.5) * 34,
      state: 'roll',
      stateT: 0,
      fireCd: isCryo ? 1.15 : 0.85,
      chargeT: 0,
      burstLeft: 0,
      burstCd: 0,
      altSide: 1,
      recoilL: 0,
      recoilR: 0,
      recoilC: 0,
      smokeCd: 0,
      rollSpd: isCryo ? 30 : 38,
    };
    S3O.stat.tanksSpawned++;
    return e;
  }

  // Spawn Destructible Cryo-Coolant Barrel Cluster
  function spawnCryoBarrels(fx, yOff) {
    if (!S3O.base.spawn) return null;
    warmAllHQ();
    const x = laneX(fx);
    const y = (yOff != null ? yOff : -36);
    const e = S3O.base.spawn.call(this, 's3mine', x, y, {});
    if (!e) return null;
    e.hp = 10;
    e._maxhp = 10;
    e.maxhp = 10;
    e.w = 46; e.h = 46;
    e.vx = 0; e.vy = 0;
    e.pattern = 's3cryobarrel';
    e._s3ice = null;
    e._prop = true;
    e.ground = true;
    e.isGround = true;
    e.score = 650;
    e._s3Barrel = { det: false, pulse: Math.random() * TAU };
    S3O.stat.barrelsSpawned++;
    return e;
  }

  function detonateCryoBarrel(e) {
    if (!e || !e._s3Barrel || e._s3Barrel.det) return;
    e._s3Barrel.det = true;
    S3O.stat.barrelsDestroyed++;
    spawnCryoShatter(e.x, e.y, 118, '#7cf4ff');
    if (typeof spawnBurst === 'function') spawnBurst(e.x, e.y, 18, '#9bf5ff', 3.4);
    if (typeof shake !== 'undefined') shake = Math.max(shake, 6.5);
    if (typeof Snd !== 'undefined' && Snd.play) { try { Snd.play('expIce', 0.9); } catch (_) {} }
    let chainHits = 0;
    const rad = 128;
    for (const o of enemies) {
      if (!isLive(o) || o === e) continue;
      const d = Math.hypot(o.x - e.x, o.y - e.y);
      if (d <= rad) {
        if (o._s3Barrel && !o._s3Barrel.det) {
          o.hp = 0; o.dead = true;
          detonateCryoBarrel(o);
          chainHits++;
        } else if (!o._boss && !o._mini) {
          const dmg = o._s3ModTank ? 18 : 24;
          o.hp -= dmg;
          o.flash = 0.24;
          chainHits++;
          if (o.hp <= 0) {
            if (typeof killEnemy === 'function') killEnemy(o, true);
            else o.dead = true;
          }
        }
      }
    }
    if (chainHits > 0) {
      S3O.stat.cryoChains++;
      if (typeof addFloatText === 'function') addFloatText(e.x, e.y - 18, 'CRYO CHAIN!', '#8cf6ff');
      if (typeof run !== 'undefined' && run) run.score = (run.score || 0) + 350 * chainHits;
    }
  }

  // Choreographed kinetic air squadrons (Aero Fighters 2 / Fire Shark / Elemental Master)
  function spawnKineticWing(type, startX, startY, opts) {
    if (!S3O.base.spawn) return null;
    const e = S3O.base.spawn.call(this, type, startX, startY, {});
    if (!e) return null;
    const rk = rankIdx();
    if (e._s3ice === 's3interceptor') e._s3ice = null; // owned by our continuous kinetic curve (never stalls!)
    e.pattern = 's3kinetic';
    e.hp = Math.min(e.hp || 14, (opts.hp || 12) + rk * 2);
    e._maxhp = e.hp; e.maxhp = e.hp;
    e._s3Kin = {
      mode: opts.mode || 'vee',
      t: 0,
      sx: startX,
      sy: startY,
      vx: opts.vx || 0,
      vy: opts.vy || 165,
      amp: opts.amp || 110,
      freq: opts.freq || 2.1,
      dir: opts.dir || 1,
      turnY: opts.turnY || viewH() * 0.44,
      fireCd: opts.fireCd != null ? opts.fireCd : 0.72,
      shotsLeft: opts.shotsLeft != null ? opts.shotsLeft : 2,
      firedOnce: false,
    };
    return e;
  }

  function tickKineticUnit(e, dt) {
    const K = e._s3Kin;
    if (!K) return;
    K.t += dt;
    const px = (typeof player !== 'undefined' && player) ? player.x : laneX(0.5);
    const py = (typeof player !== 'undefined' && player) ? player.y : viewH() * 0.78;
    const prevX = e.x, prevY = e.y;

    if (K.mode === 'vee') {
      // Aero Fighters 2 fast diagonal sweeping wedge — continuous motion, banks cleanly out
      e.x += K.vx * dt;
      e.y += K.vy * dt;
      if (e.y > K.turnY) K.vx += K.dir * 210 * dt;
    } else if (K.mode === 'pincer') {
      // Fire Shark corner pincer curve: sweeps inward toward center then peels outward
      const curve = Math.sin(Math.min(Math.PI, K.t * 1.45));
      e.x += (K.dir * 165 * curve + K.vx * 0.3) * dt;
      e.y += (145 + 75 * (1 - curve * 0.45)) * dt;
    } else if (K.mode === 'ribbon') {
      // Elemental Master sweeping sinusoidal glacier ribbon
      e.x = K.sx + Math.sin(K.t * K.freq) * K.amp * K.dir;
      e.y += K.vy * dt;
    } else if (K.mode === 'chevron') {
      // High-velocity pre-boss vanguard swoop
      e.x += K.vx * dt;
      e.y += (K.vy + K.t * 36) * dt;
    }

    const mvx = (e.x - prevX) / Math.max(0.001, dt);
    const mvy = (e.y - prevY) / Math.max(0.001, dt);
    e.vx = mvx; e.vy = mvy;
    e.spin = Math.atan2(mvy, mvx) - Math.PI / 2;

    // Velocity-aligned firing ONLY while facing generally downward toward arena!
    K.fireCd -= dt;
    if (K.fireCd <= 0 && K.shotsLeft > 0 && e.y > 42 && e.y < viewH() * 0.62 && mvy > 40) {
      K.shotsLeft--;
      K.fireCd = Math.max(0.55, 1.05 - rankIdx() * 0.11);
      const aimA = Math.atan2(py - e.y, px - e.x);
      const noseA = Math.atan2(mvy, mvx);
      // Only fire within 45 deg of flight nose (ZERO awkward sideways firing!)
      const fireA = noseA + clamp(angDiff(aimA - noseA), -0.68, 0.68);
      if (typeof eShootT === 'function') {
        const spd = 3.25 + rankIdx() * 0.32;
        eShootT(e.x, e.y + 12, fireA, spd, 's3shard', { _s3HqShot: 'pellet' });
        if (rankIdx() >= 3 && K.mode !== 'ribbon') {
          eShootT(e.x, e.y + 12, fireA - 0.14, spd * 0.92, 's3shard', { silent: true, _s3HqShot: 'pellet' });
          eShootT(e.x, e.y + 12, fireA + 0.14, spd * 0.92, 's3shard', { silent: true, _s3HqShot: 'pellet' });
        }
      }
      spawnMuzzle(e.x + Math.cos(fireA) * 16, e.y + Math.sin(fireA) * 16, fireA, false);
    }

    if (e.y > viewH() + 80 || e.x < viewL() - 95 || e.x > viewR() + 95) {
      e.dead = true;
    }
  }

  function tickArcticTank(e, dt, dScroll) {
    const T = e._s3ModTank;
    if (!T) return;
    T.stateT += dt;
    T.recoilL = Math.max(0, T.recoilL - dt * 6);
    T.recoilR = Math.max(0, T.recoilR - dt * 6);
    T.recoilC = Math.max(0, T.recoilC - dt * 5);

    // Strictly lock X to lane (ZERO sideways drift!)
    e.x = T.laneX;
    e.vx = 0;

    // Ground-plate adhesion: always rides terrain scroll, plus controlled forward roll until braced
    const aheadBlocked = s3LaneBlocked(e, T.laneX, e.y, 102);
    if (T.state === 'roll') {
      const adv = aheadBlocked ? 0 : T.rollSpd * dt;
      e.y += dScroll + adv;
      if (e.y >= T.stopY) {
        T.state = 'brace';
        T.stateT = 0;
      }
    } else {
      // Braced on snow road — treads planted dead-still relative to terrain!
      e.y += dScroll;
    }
    e.vy = dScroll / Math.max(0.001, dt);

    // Smoothly rotate modular turret toward player
    const px = (typeof player !== 'undefined' && player) ? player.x : laneX(0.5);
    const py = (typeof player !== 'undefined' && player) ? player.y : viewH() * 0.78;
    const wantA = Math.atan2(py - e.y, px - e.x);
    const maxTurn = (T.kind === 'cryo' ? 2.1 : 3.2) * dt;
    T.turretA += clamp(angDiff(wantA - T.turretA), -maxTurn, maxTurn);

    // Combat firing once clearly on screen
    const onScreen = e.y > 26 && e.y < viewH() - 95;
    if (onScreen && !bossActive && !subBossActive) {
      if (T.kind === 'cryo') {
        if (T.chargeT > 0) {
          T.chargeT -= dt;
          if (T.chargeT <= 0) {
            const reach = 34;
            const mx = e.x + Math.cos(T.turretA) * reach;
            const my = e.y + Math.sin(T.turretA) * reach;
            const spd = 3.5 + rankIdx() * 0.35;
            if (typeof eShootT === 'function') {
              const main = eShootT(mx, my, T.turretA, spd, 's3lance', { _s3HqShot: 'needle', szMul: 1.15 });
              if (main) { main._s3Accel = 1.25; main._s3Max = spd * 1.65; }
              eShootT(mx, my, T.turretA - 0.18, spd * 0.82, 's3shard', { silent: true, _s3HqShot: 'pellet' });
              eShootT(mx, my, T.turretA + 0.18, spd * 0.82, 's3shard', { silent: true, _s3HqShot: 'pellet' });
            }
            T.recoilC = 1;
            spawnMuzzle(mx, my, T.turretA, true);
            if (typeof shake !== 'undefined') shake = Math.max(shake, 2.2);
            T.fireCd = Math.max(1.55, 2.65 - rankIdx() * 0.28);
          }
        } else {
          T.fireCd -= dt;
          if (T.fireCd <= 0) T.chargeT = 0.42;
        }
      } else {
        // Frost-Flak Twin-MG Tank: rapid alternating left/right barrel bursts!
        if (T.burstLeft > 0) {
          T.burstCd -= dt;
          if (T.burstCd <= 0) {
            T.burstLeft--;
            T.burstCd = Math.max(0.085, 0.14 - rankIdx() * 0.015);
            T.altSide *= -1;
            const sideOff = T.altSide * 7.5;
            const reach = 29;
            const ca = Math.cos(T.turretA), sa = Math.sin(T.turretA);
            const mx = e.x + ca * reach - sa * sideOff;
            const my = e.y + sa * reach + ca * sideOff;
            const leadSpread = (Math.random() - 0.5) * 0.07;
            if (typeof eShootT === 'function') {
              eShootT(mx, my, T.turretA + leadSpread, 4.1 + rankIdx() * 0.35, 's3tracer', {
                silent: T.burstLeft % 2 === 1,
                _s3HqShot: 'pellet'
              });
            }
            if (T.altSide < 0) T.recoilL = 1; else T.recoilR = 1;
            spawnMuzzle(mx, my, T.turretA, false);
          }
        } else {
          T.fireCd -= dt;
          if (T.fireCd <= 0) {
            T.burstLeft = 4 + rankIdx();
            T.burstCd = 0;
            T.fireCd = Math.max(1.35, 2.25 - rankIdx() * 0.22);
          }
        }
      }
    }

    // Smoke puff when damaged < 55% HP
    const hpFrac = e.hp / Math.max(1, e._maxhp || 1);
    if (hpFrac < 0.55) {
      T.smokeCd -= dt;
      if (T.smokeCd <= 0) {
        T.smokeCd = 0.22;
        if (typeof spawnBurst === 'function') spawnBurst(e.x + (Math.random() - 0.5) * 18, e.y + (Math.random() - 0.5) * 14, 2, '#9ab2c8', 0.9);
      }
    }

    if (e.y > viewH() + 85) e.dead = true;
  }

  // Choreographed Stage 3 Act 2 Wave Schedule (Post-Miniboss -> Cryo Spear Boss)
  const ACT2_WAVES = [
    {
      id: 'W2A', at: 25.8,
      run() {
        // Aero Fighters 2 Twin Diagonal V-Wedges + Flak Tank + Tactical Cryo Barrels
        spawnCryoBarrels(0.47, -26);
        spawnArcticTank('flak', 0.58, -68);
        for (let i = 0; i < 3; i++) {
          spawnKineticWing('s3interceptor', laneX(0.18 + i * 0.09), -38 - i * 48, {
            mode: 'vee', vx: 68, vy: 170, dir: 1, turnY: viewH() * 0.42, fireCd: 0.55 + i * 0.22, shotsLeft: 2
          });
        }
      }
    },
    {
      id: 'W2B', at: 30.4,
      run() {
        // Fire Shark Symmetrical Corner Pincer + Heavy Cryo-Cannon Tank on Snow Road
        spawnArcticTank('cryo', 0.42, -56);
        spawnCryoBarrels(0.32, -96);
        for (let i = 0; i < 2; i++) {
          spawnKineticWing('sharddart', laneX(0.14), -34 - i * 64, {
            mode: 'pincer', dir: 1, vx: 35, vy: 165, fireCd: 0.65 + i * 0.28, shotsLeft: 2
          });
          spawnKineticWing('sharddart', laneX(0.86), -56 - i * 64, {
            mode: 'pincer', dir: -1, vx: -35, vy: 165, fireCd: 0.72 + i * 0.28, shotsLeft: 2
          });
        }
      }
    },
    {
      id: 'W2C', at: 35.2,
      run() {
        // Elemental Master Sweeping Glacier Ribbon + Dual Armored Tank Convoy + Chain Barrels!
        spawnCryoBarrels(0.50, -30);
        spawnCryoBarrels(0.50, -82);
        spawnArcticTank('cryo', 0.38, -64);
        spawnArcticTank('flak', 0.62, -138);
        for (let i = 0; i < 4; i++) {
          spawnKineticWing('ac10icejet', laneX(0.50), -34 - i * 54, {
            mode: 'ribbon', dir: (i % 2 === 0 ? 1 : -1), amp: viewW() * 0.28, freq: 2.35, vy: 150,
            fireCd: 0.62 + i * 0.18, shotsLeft: 2
          });
        }
      }
    },
    {
      id: 'W2D', at: 40.2,
      run() {
        // Raiden II Heavy Glacier Carrier Spotlight + Flanking Strikers + Center Cryo Tank
        spawnArcticTank('cryo', 0.50, -68);
        spawnCryoBarrels(0.64, -52);
        if (S3O.base.spawn) {
          S3O.base.spawn.call(this, 'glaciercarrier', laneX(0.26), -58, {});
          S3O.base.spawn.call(this, 'glaciercarrier', laneX(0.74), -98, {});
        }
        spawnKineticWing('s3interceptor', laneX(0.82), -42, {
          mode: 'vee', vx: -74, vy: 175, dir: -1, turnY: viewH() * 0.44, fireCd: 0.65, shotsLeft: 2
        });
      }
    },
    {
      id: 'W2E', at: 44.8,
      run() {
        // Pre-Boss Blizzard Vanguard Chevron + Twin Flak Escort
        spawnCryoBarrels(0.36, -34);
        spawnArcticTank('flak', 0.44, -64);
        const offsets = [-0.28, -0.14, 0, 0.14, 0.28];
        offsets.forEach((off, idx) => {
          spawnKineticWing('s3interceptor', laneX(0.50 + off), -36 - Math.abs(off) * 210, {
            mode: 'chevron', vx: off * 95, vy: 185, dir: off >= 0 ? 1 : -1,
            fireCd: 0.45 + idx * 0.12, shotsLeft: 2
          });
        });
      }
    }
  ];

  // Hook stage preload
  if (S3O.base.load) {
    stageLoadBegin = function (n, keys) {
      return S3O.base.load.call(this, n, n === 3 ? [...(keys || []), ...HQ_KEYS] : keys);
    };
  }

  // Hook beginStage
  if (S3O.base.begin) {
    beginStage = function (n) {
      if (n === 3) {
        S3O.clock = 0;
        S3O.prevScroll = null;
        S3O.firedAct2.clear();
        S3O.wrecks = [];
        S3O.shatterRings = [];
        S3O.muzzles = [];
        S3O.snowFlakes = [];
        for (let i = 0; i < 42; i++) {
          S3O.snowFlakes.push({
            x: Math.random() * 680, y: Math.random() * 640,
            vx: -38 - Math.random() * 55, vy: 110 + Math.random() * 140,
            sz: 1.5 + Math.random() * 2.2, a: 0.25 + Math.random() * 0.45
          });
        }
        for (const k of Object.keys(S3O.stat)) S3O.stat[k] = 0;
        warmAllHQ();
      }
      return S3O.base.begin.apply(this, arguments);
    };
  }

  // Replace giant chunky orange shock rings on Stage 3 with crisp Cryo Shatter Rings
  if (S3O.base.spawnShockRing) {
    spawnShockRing = function (x, y, maxR, col) {
      if (isS3()) {
        spawnCryoShatter(x, y, Math.min(92, maxR || 72), '#8cf4ff');
        return;
      }
      return S3O.base.spawnShockRing.apply(this, arguments);
    };
  }

  // Trim stray floating modturrets in Stage 3 Act 2 (replaced by our road-locked GPT Modular Arctic Tanks!)
  if (S3O.base.spawn) {
    spawnEnemy = function (type, x, y, opt) {
      if (isS3() && typeof stageTimer === 'number' && stageTimer >= 24.5) {
        if (type === 'modturret' || type === 'turret') {
          S3O.stat.modTurretsTrimmed++;
          return null;
        }
      }
      return S3O.base.spawn.apply(this, arguments);
    };
  }

  // Soft translucent hit flash on drawS3Ice (no more 0.92 blinding white blobs!)
  if (S3O.base.drawS3Ice) {
    drawS3Ice = function (e) {
      if (!isS3() || !e) return S3O.base.drawS3Ice.apply(this, arguments);
      const savedFlash = e.flash || 0;
      if (savedFlash > 0) e.flash = 0; // suppress base 0.92 solid-white blob
      const drawn = S3O.base.drawS3Ice.apply(this, arguments);
      if (savedFlash > 0) {
        e.flash = savedFlash;
        if (drawn) {
          const isFire = (typeof run !== 'undefined' && run && run.weapon === 2) || e._fireHit;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = isFire ? 0.46 : 0.32;
          ctx.fillStyle = isFire ? '#ff5822' : '#9cf2ff';
          ctx.beginPath();
          ctx.ellipse(e.x, e.y, (e._drawW || e.w || 42) * 0.42, (e._drawH || e.h || 42) * 0.42, 0, 0, TAU);
          ctx.fill();
          ctx.restore();
        }
      }
      return drawn;
    };
  }

  // Draw modular GPT Arctic Tanks, Destructible Cryo Barrels, and World-Space Frost Elite HP Bars
  function drawArcticTank(e) {
    const T = e._s3ModTank;
    if (!T) return false;
    const isCryo = T.kind === 'cryo';
    const hullKey = isCryo ? 's3hq_cryo_hull' : 's3hq_flak_hull';
    const turKey  = isCryo ? 's3hq_cryo_turret' : 's3hq_flak_turret';
    if (!XART.rdy(hullKey)) return false;

    const hull = XART.get(hullKey);
    const dw = 76, dh = 86;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(e.x), Math.round(e.y));

    // Crisp ground shadow
    ctx.save();
    ctx.fillStyle = 'rgba(6, 14, 28, 0.42)';
    ctx.beginPath();
    ctx.ellipse(2, 5, dw * 0.48, dh * 0.46, 0, 0, TAU);
    ctx.fill();
    ctx.restore();

    // Upright snow-road hull
    ctx.drawImage(hull, -dw / 2, -dh / 2, dw, dh);
    const hGlow = getCyanGlowMask(hullKey);
    if (hGlow) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.34 + 0.16 * Math.sin(S3O.clock * 5.2 + e.x);
      ctx.drawImage(hGlow, -dw / 2, -dh / 2, dw, dh);
      ctx.restore();
    }

    // Charge sightline tell before Cryo-Cannon Heavy fires
    if (isCryo && T.chargeT > 0) {
      const k = 1 - clamp(T.chargeT / 0.42, 0, 1);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(130, 245, 255,' + (0.28 + k * 0.55).toFixed(3) + ')';
      ctx.lineWidth = 1.6 + k * 2.2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(T.turretA) * 28, Math.sin(T.turretA) * 28);
      ctx.lineTo(Math.cos(T.turretA) * 240, Math.sin(T.turretA) * 240);
      ctx.stroke();
      ctx.restore();
    }

    // Rotating Modular Turret (source points straight DOWN = +PI/2)
    if (XART.rdy(turKey)) {
      const tur = XART.get(turKey);
      const tw = isCryo ? 62 : 58;
      const th = isCryo ? 74 : 62;
      const kick = isCryo ? T.recoilC * 4.5 : Math.max(T.recoilL, T.recoilR) * 2.5;
      ctx.save();
      ctx.rotate(T.turretA - Math.PI / 2);
      ctx.translate(0, -kick);
      ctx.drawImage(tur, -tw / 2, -th * 0.38, tw, th);
      const tGlow = getCyanGlowMask(turKey);
      if (tGlow) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = (isCryo && T.chargeT > 0) ? 0.85 : (0.36 + 0.18 * Math.sin(S3O.clock * 6.5));
        ctx.drawImage(tGlow, -tw / 2, -th * 0.38, tw, th);
        ctx.restore();
      }
      ctx.restore();
    }

    // Crisp translucent hit flash (never solid-white!)
    if ((e.flash || 0) > 0) {
      const isFire = (typeof run !== 'undefined' && run && run.weapon === 2) || e._fireHit;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = isFire ? 0.50 : 0.34;
      ctx.fillStyle = isFire ? '#ff5a22' : '#a8f6ff';
      ctx.beginPath();
      ctx.ellipse(0, 0, dw * 0.44, dh * 0.44, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // World-space Icy-Cyan Elite HP bar anchored cleanly above hull
    const maxHp = e._maxhp || e.maxhp || 1;
    if (e.hp > 0 && e.hp < maxHp * 0.999 || T.kind === 'cryo') {
      const bw = 44, bh = 5;
      const bx = Math.round(e.x - bw / 2);
      const by = Math.round(e.y - dh * 0.56 - 7);
      const frac = clamp(e.hp / maxHp, 0, 1);
      ctx.save();
      ctx.fillStyle = 'rgba(6, 16, 28, 0.84)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx.fillStyle = frac > 0.35 ? '#5be6ff' : '#ff6b4a';
      ctx.fillRect(bx, by, Math.round(bw * frac), bh);
      ctx.strokeStyle = 'rgba(190, 245, 255, 0.8)';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx - 0.5, by - 0.5, bw + 1, bh + 1);
      ctx.restore();
    }
    return true;
  }

  function drawCryoBarrels(e) {
    if (!e._s3Barrel) return false;
    if (!XART.rdy('s3hq_barrels')) return false;
    const im = XART.get('s3hq_barrels');
    const dw = 48, dh = 48;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(e.x), Math.round(e.y));
    ctx.drawImage(im, -dw / 2, -dh / 2, dw, dh);
    const gMask = getCyanGlowMask('s3hq_barrels');
    if (gMask) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.35 + 0.25 * Math.sin(S3O.clock * 7.5 + e._s3Barrel.pulse);
      ctx.drawImage(gMask, -dw / 2, -dh / 2, dw, dh);
      ctx.restore();
    }
    if ((e.flash || 0) > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = '#aaf8ff';
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    return true;
  }

  if (S3O.base.drawEnemy) {
    drawEnemy = function (e) {
      if (isS3() && e) {
        if (e._s3ModTank && drawArcticTank(e)) return;
        if (e._s3Barrel && drawCryoBarrels(e)) return;
        // Soften hit flash + add elite cyan HP bar on Glacier Carriers
        if (e._dr && e._dr.slug === 'glaciercarrier' && e.hp > 0) {
          const res = S3O.base.drawEnemy.apply(this, arguments);
          const maxHp = e._maxhp || e.maxhp || 40;
          const bw = 46, bh = 5;
          const bx = Math.round(e.x - bw / 2), by = Math.round(e.y - (e.h || 54) * 0.62 - 6);
          ctx.save();
          ctx.fillStyle = 'rgba(6,16,28,0.82)';
          ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
          ctx.fillStyle = '#70eeff';
          ctx.fillRect(bx, by, Math.round(bw * clamp(e.hp / maxHp, 0, 1)), bh);
          ctx.restore();
          return res;
        }
      }
      return S3O.base.drawEnemy.apply(this, arguments);
    };
  }

  // Main Stage 3 update tick
  if (S3O.base.update) {
    updatePlay = function (dt) {
      const res = S3O.base.update.apply(this, arguments);
      if (!isS3() || state !== GS.PLAY) return res;

      S3O.clock += dt;
      const dScroll = scrollDelta(dt);

      // Clear leftover Act 2 tanks/barrels/wrecks cleanly when Cryo Spear Boss warns or enters!
      if (bossWarned || bossActive) {
        S3O.wrecks.length = 0;
        for (const e of enemies) {
          if (e && !e.dead && (e._s3ModTank || e._s3Barrel)) {
            if (typeof spawnBurst === 'function') spawnBurst(e.x, e.y, 10, '#8cf4ff', 2.4);
            e.dead = true;
          }
        }
      }

      // Gentle air-to-air separation so Stage 3 fighters never overlap!
      for (let i = 0; i < enemies.length; i++) {
        const a = enemies[i];
        if (!isLive(a) || a._s3ModTank || a._s3Barrel || a._boss || a._mini) continue;
        for (let j = i + 1; j < enemies.length; j++) {
          const b = enemies[j];
          if (!isLive(b) || b._s3ModTank || b._s3Barrel || b._boss || b._mini) continue;
          const dx = b.x - a.x, dy = b.y - a.y;
          const d = Math.hypot(dx, dy);
          if (d > 0.1 && d < 54) {
            const push = (54 - d) * 0.35;
            const nx = dx / d, ny = dy / d;
            a.x -= nx * push; a.y -= ny * push * 0.4;
            b.x += nx * push; b.y += ny * push * 0.4;
          }
        }
      }

      // Fire choreographed Act 2 waves once post-miniboss
      if (!bossActive && !bossWarned && !subBossActive && typeof stageTimer === 'number' && stageTimer >= 25.0) {
        for (const w of ACT2_WAVES) {
          if (!S3O.firedAct2.has(w.id) && stageTimer >= w.at) {
            S3O.firedAct2.add(w.id);
            S3O.stat.act2WavesFired++;
            try { w.run(); } catch (_) {}
          }
        }
      }

      // Tick our modular Arctic tanks, cryo barrels, and kinetic air units
      for (const e of enemies) {
        if (!e) continue;
        if (e._s3ModTank) {
          if (e.dead || e.hp <= 0) {
            if (!e._s3ModTank.wrecked) {
              e._s3ModTank.wrecked = true;
              S3O.stat.tanksDestroyed++;
              S3O.wrecks.push({ x: e.x, y: e.y, t: 0, dur: 9.0 });
              spawnCryoShatter(e.x, e.y, 74, '#92f0ff');
            }
          } else {
            tickArcticTank(e, dt, dScroll);
          }
        } else if (e._s3Barrel) {
          if (e.dead || e.hp <= 0) {
            detonateCryoBarrel(e);
          } else {
            e.y += dScroll;
            if (e.y > viewH() + 65) e.dead = true;
          }
        } else if (e._s3Kin && isLive(e)) {
          tickKineticUnit(e, dt);
        }
      }

      // Tick scorched wrecks (scroll strictly locked to ground!)
      for (let i = S3O.wrecks.length - 1; i >= 0; i--) {
        const w = S3O.wrecks[i];
        w.t += dt;
        w.y += dScroll;
        if (w.t > w.dur || w.y > viewH() + 80) S3O.wrecks.splice(i, 1);
      }

      // Tick shatter rings & muzzle flashes
      for (let i = S3O.shatterRings.length - 1; i >= 0; i--) {
        S3O.shatterRings[i].t += dt;
        if (S3O.shatterRings[i].t >= S3O.shatterRings[i].dur) S3O.shatterRings.splice(i, 1);
      }
      for (let i = S3O.muzzles.length - 1; i >= 0; i--) {
        S3O.muzzles[i].t += dt;
        if (S3O.muzzles[i].t >= S3O.muzzles[i].dur) S3O.muzzles.splice(i, 1);
      }

      // Blizzard wind snow particles intensifying toward Cryo Spear Boss (t >= 34s)
      const bliz = clamp(((typeof stageTimer === 'number' ? stageTimer : 0) - 32) / 16, 0.25, 1);
      for (const f of S3O.snowFlakes) {
        f.x += f.vx * (0.7 + bliz * 1.1) * dt;
        f.y += f.vy * (0.8 + bliz * 0.9) * dt;
        if (f.x < viewL() - 10) f.x = viewR() + 10;
        if (f.y > viewH() + 10) { f.y = -10; f.x = viewL() + Math.random() * viewW(); }
      }
      return res;
    };
  }

  // Render scorched tank wrecks, Cryo Shatter Rings, HQ muzzle flashes, and blizzard wind streaks
  if (S3O.base.drawBullets) {
    drawBullets = function () {
      // Draw scorched wrecks under bullets
      if (isS3() && S3O.wrecks.length && XART.rdy('s3hq_cryo_wreck')) {
        const wr = XART.get('s3hq_cryo_wreck');
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        for (const w of S3O.wrecks) {
          const fade = clamp(1 - Math.max(0, w.t - (w.dur - 1.5)) / 1.5, 0, 1);
          ctx.globalAlpha = 0.92 * fade;
          ctx.drawImage(wr, Math.round(w.x - 38), Math.round(w.y - 43), 76, 86);
        }
        ctx.restore();
      }

      const res = S3O.base.drawBullets.apply(this, arguments);
      if (!isS3()) return res;

      // Crisp 16-bit Cryo Shatter Rings (replacing chunky orange circles!)
      for (const r of S3O.shatterRings) {
        const u = clamp(r.t / r.dur, 0, 1);
        const rad = 10 + (r.maxR - 10) * (1 - Math.pow(1 - u, 2.4));
        const a = (1 - u) * 0.85;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(130, 244, 255,' + a.toFixed(3) + ')';
        ctx.lineWidth = Math.max(1.2, (1 - u) * 4.5);
        ctx.beginPath();
        ctx.arc(r.x, r.y, rad, 0, TAU);
        ctx.stroke();
        // Crisp ice-crystal star spokes
        ctx.strokeStyle = 'rgba(225, 252, 255,' + (a * 0.85).toFixed(3) + ')';
        ctx.lineWidth = 1.5;
        for (let i = 0; i < r.spokes; i++) {
          const ang = r.rot + (i / r.spokes) * TAU;
          ctx.beginPath();
          ctx.moveTo(r.x + Math.cos(ang) * (rad * 0.55), r.y + Math.sin(ang) * (rad * 0.55));
          ctx.lineTo(r.x + Math.cos(ang) * (rad * 1.12), r.y + Math.sin(ang) * (rad * 1.12));
          ctx.stroke();
        }
        ctx.restore();
      }

      // Anchored Cryo Muzzle Flashes (4-frame strip)
      for (const m of S3O.muzzles) {
        if (!XART.rdy(m.key)) continue;
        const im = XART.get(m.key);
        const frames = 4;
        const fw = Math.floor(im.naturalWidth / frames);
        const fh = im.naturalHeight;
        const fi = Math.min(frames - 1, Math.floor((m.t / m.dur) * frames));
        const dw = 40 * m.scale, dh = 40 * m.scale;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.translate(m.x, m.y);
        ctx.rotate(m.angle - Math.PI / 2);
        ctx.drawImage(im, fi * fw, 0, fw, fh, -dw / 2, -dh / 2, dw, dh);
        ctx.restore();
      }

      // Subtle atmospheric Act 2 blizzard snow streaks (readable, never obscures bullets)
      if (typeof stageTimer === 'number' && stageTimer >= 26 && !bossActive) {
        ctx.save();
        ctx.strokeStyle = 'rgba(205, 240, 255, 0.34)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (const f of S3O.snowFlakes) {
          ctx.moveTo(f.x, f.y);
          ctx.lineTo(f.x - f.vx * 0.045, f.y - f.vy * 0.045);
        }
        ctx.stroke();
        ctx.restore();
      }
      return res;
    };
  }

  // Replace giant muddy yellow FOV wedges on Stage 3 regular enemies with crisp cyan-white arcade sightlines!
  if (typeof combatWarningDraw === 'function') {
    const _origS3Warn = combatWarningDraw;
    combatWarningDraw = function (owner, q) {
      if (isS3() && owner && q && q.progress != null && !owner._boss && !owner._mini) {
        const k = clamp(q.progress, 0, 1);
        const ang = Math.atan2((q.ey ?? q.y + 100) - q.y, (q.ex ?? q.x) - q.x);
        const len = Number.isFinite(q.len) ? q.len : 540;
        const ex = q.x + Math.cos(ang) * len, ey = q.y + Math.sin(ang) * len;
        const pulse = 0.5 + 0.5 * Math.sin(S3O.clock * 28);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(125, 240, 255,' + (0.30 + k * 0.55 * pulse).toFixed(3) + ')';
        ctx.lineWidth = 1.5 + k * 2.0;
        ctx.beginPath();
        ctx.moveTo(q.x, q.y);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.fillStyle = 'rgba(205, 252, 255,' + (0.45 + k * 0.50).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(q.x, q.y, 3.2 + k * 4.8, 0, TAU);
        ctx.fill();
        ctx.restore();
        return;
      }
      return _origS3Warn.apply(this, arguments);
    };
  }

  window.__BOF_STAGE3_OVERHAUL_1220 = S3O;
})();
