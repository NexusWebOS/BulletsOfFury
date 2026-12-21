'use strict';
/* CRT14: Modular Heavy Tank Roster (GPT 16-bit style matched to tankHull.png):
   1. Red/Camo Double-Barrel Machine-Gun Tank (camored_mgtank):
      - Sweeping left -> right -> left alternating twin-barrel MG bursts + rapid center barrage.
   2. Gray/Camo Panzer with Dual Machine Guns + Long Main Barrel (panzer_tank):
      - Sweeping dual coaxial MG bursts + committed-FOV heavy long-barrel Panzer cannon blasts.
   Both feature tough 2-stage modular HP:
   - Medium-tough modular turret HP first (flashes white independently).
   - When turret blows off: explosion + spinning debris + scorched ember crater hull,
     stops shooting, keeps HALF of turret's max HP, and either halts in its tracks
     OR panics and slams into EMERGENCY REVERSE up the road!
   Set window.CRT14_OFF = 1 to disable. */
(function(){
  const SPECS = {
    camored_mgtank: {
      dir: 'assets/game/shared/combat/camo_red_tank_1214/',
      prefix: 'crt14_',
      hullW: 76, hullH: 88, turW: 76, turH: 96, pivX: 38, pivY: 32,
      guns: { left: [-9, 46], right: [8, 46] },
      hasCenter: false,
      score: 1800,
    },
    panzer_tank: {
      dir: 'assets/game/shared/combat/panzer_tank_1214/',
      prefix: 'pnz14_',
      hullW: 76, hullH: 88, turW: 76, turH: 104, pivX: 38, pivY: 32,
      guns: { left: [-16, 29], right: [14, 29], center: [0, 50] },
      hasCenter: true,
      score: 2100,
    },
    s2_flametank: {
      dir: 'assets/game/levels/stage_02/enemies/volcanic_flametank/',
      prefix: 's2ft_',
      hullW: 76, hullH: 88, turW: 76, turH: 96, pivX: 38, pivY: 32,
      guns: { left: [-10, 52], right: [9, 52] },
      hasCenter: false,
      volcanic: true,
      flamer: true,
      score: 2200,
    },
    s2_siegetank: {
      dir: 'assets/game/levels/stage_02/enemies/volcanic_siegetank/',
      prefix: 's2st_',
      hullW: 76, hullH: 88, turW: 76, turH: 104, pivX: 38, pivY: 32,
      guns: { left: [-20, 39], right: [19, 39], center: [0, 69] },
      hasCenter: true,
      volcanic: true,
      flamer: false,
      score: 2500,
    },
    s4_desert_mgtank: {
      dir: 'assets/game/levels/stage_04/enemies/desert_mgtank/',
      prefix: 's4dm_',
      hullW: 64, hullH: 74, turW: 64, turH: 81, pivX: 32, pivY: 27,
      guns: { left: [-8, 39], right: [7, 39] },
      hasCenter: false,
      score: 1900,
    },
    s4_desert_panzer: {
      dir: 'assets/game/levels/stage_04/enemies/desert_panzer/',
      prefix: 's4dp_',
      hullW: 64, hullH: 74, turW: 64, turH: 88, pivX: 32, pivY: 27,
      guns: { left: [-14, 24], right: [12, 24], center: [0, 42] },
      hasCenter: true,
      score: 2300,
    },
  };

  const LOAD_KEYS = [];
  if (typeof XART !== 'undefined' && XART._src) {
    for (const sp of Object.values(SPECS)) {
      const p = sp.prefix;
      const map = {
        hull: 'hull.png', crater: 'hull_crater.png', hullHit: 'hull_hit.png',
        turret: 'turret.png', turretL: 'turret_recoil_l.png', turretR: 'turret_recoil_r.png', turretHit: 'turret_hit.png',
      };
      if (sp.hasCenter) map.turretC = 'turret_recoil_c.png';
      sp.keys = {};
      for (const [k, file] of Object.entries(map)) {
        const key = p + k;
        sp.keys[k] = key;
        XART._src[key] = sp.dir + file;
        LOAD_KEYS.push(key);
      }
    }
  }

  if (typeof stageLoadBegin === 'function') {
    const baseLoad = stageLoadBegin;
    stageLoadBegin = function(n, keys) {
      return baseLoad.call(this, n, (n === 1 || n === 2 || n === 4) ? [...(keys || []), ...LOAD_KEYS] : keys);
    };
  }

  const CRT14 = {
    serial: 0,
    debris: [],
    // Red/Camo MG tank is Stage 4 highway only (not Level 1).
    s1Waves: [],
    // Stage 2 volcanic cliff-road Fire Tanks (3 curated flat-mountain-mesa encounters,
    // timed cleanly to wide inland mesas well clear of mini-volcanoes, bridges, buildings, and cliff edges).
    s2Waves: [
      { at: 11.8, done: false, kind: 's2_flametank', fx: 0.50, dy: -64 },
      { at: 25.4, done: false, kind: 's2_siegetank', fx: 0.50, dy: -64 },
      { at: 44.8, done: false, kind: 's2_flametank', fx: 0.50, dy: -64 },
    ],
    s4Waves: [
      { at: 7.8,  done: false, kind: 's4_desert_mgtank', fx: 0.474, dy: -82 },
      { at: 19.2, done: false, kind: 's4_desert_panzer', fx: 0.526, dy: -82 },
      { at: 33.5, done: false, kind: 's4_desert_mgtank', fx: 0.474, dy: -82 },
      { at: 41.5, done: false, kind: 's4_desert_panzer', fx: 0.526, dy: -82 },
    ],
  };

  function enabled() {
    return !window.CRT14_OFF && typeof run !== 'undefined' && run;
  }

  function rankIdx() {
    if (typeof target17Rank === 'function') return clamp(target17Rank(), 0, 4);
    if (typeof ai27Level === 'function') return clamp(ai27Level() * 2, 0, 4);
    return 1;
  }

  function angleDelta(from, to) {
    return Math.atan2(Math.sin(to - from), Math.cos(to - from));
  }

  function gunPoint(e, slot) {
    const sp = SPECS[e._crt14.kind];
    const [lx, ly] = sp.guns[slot] || sp.guns.left;
    const rot = (e._crt14.angle ?? Math.PI / 2) - Math.PI / 2;
    const c = Math.cos(rot), s = Math.sin(rot);
    return {
      x: e.x + lx * c - ly * s,
      y: (e.y - 2) + lx * s + ly * c,
      angle: e._crt14.angle ?? Math.PI / 2,
    };
  }

  function s2RoadOk(x, y) {
    if (typeof levelSrcY !== 'function') return true;
    const sy = levelSrcY() + y;
    if (window.S2_TERRAIN_GEO && typeof window.S2_TERRAIN_GEO.tankSafe === 'function') {
      return window.S2_TERRAIN_GEO.tankSafe(x, sy);
    }
    if (typeof tankDrivable !== 'function') return true;
    return tankDrivable(x, sy, false) && tankDrivable(x - 68, sy, false) && tankDrivable(x + 68, sy, false) &&
           tankDrivable(x, sy - 48, false) && tankDrivable(x, sy + 48, false);
  }

  function s2FindRoadX(preferX, y) {
    const W = typeof worldWidth === 'function' ? worldWidth() : 680;
    const center = W * 0.5;
    const base = clamp(Number.isFinite(preferX) ? preferX : center, 130, W - 130);
    if (s2RoadOk(base, y)) return base;
    for (let d = 8; d <= 200; d += 8) {
      for (const s of [-1, 1]) {
        const q = clamp(center + s * d, 130, W - 130);
        if (s2RoadOk(q, y)) return q;
      }
    }
    return null;
  }

  function s2BestMesaSpot(preferX, y) {
    // Search slight vertical & horizontal offsets near spawn so the tank always enters solidly
    // centered on flat inland mountain rock — never on a bridge, cone, or cliff edge.
    const W = typeof worldWidth === 'function' ? worldWidth() : 680;
    for (let row = 0; row <= 160; row += 16) {
      const sy = y - row;
      const rx = s2FindRoadX(preferX || W * 0.5, sy);
      if (rx != null && s2RoadOk(rx, sy + 48)) return { x: rx, y: sy };
    }
    const rx = s2FindRoadX(preferX || W * 0.5, Math.max(y, 16));
    return rx != null ? { x: rx, y } : null;
  }

  function spawnHeavyModularTank(x, y, opt = {}) {
    if (!enabled()) return null;
    const kind = (opt.kind && SPECS[opt.kind]) ? opt.kind : 'camored_mgtank';
    const sp = SPECS[kind];
    for (const k of LOAD_KEYS) XART.rdy(k);

    if (typeof run !== 'undefined' && run && run.stage === 4) {
      const teslaPad = !!(typeof PR118 !== 'undefined' && PR118 && PR118.padGuy);
      const nearBoss = typeof stageTimer !== 'undefined' && typeof curStage !== 'undefined' && curStage && stageTimer >= (curStage.length || 52) - 8.5;
      if (teslaPad || nearBoss ||
          (typeof subBossActive !== 'undefined' && subBossActive && subBoss && !subBoss.dead) ||
          (typeof bossActive !== 'undefined' && bossActive && boss && !boss.dead)) return null;
      x = clamp(x, 255, 425);
      const liveGnd = (typeof enemies !== 'undefined' && enemies)
        ? enemies.filter(o => o && !o.dead && o._dyingT == null && (o._armor17 || o._crt14 || o._s4ElecTank || o.type === 'sandtank' || o.type === 's4missile' || o.type === 's4tanker' || o.type === 's4tractor' || o.type === 's4sam'))
        : [];
      if (liveGnd.length >= 3 || liveGnd.some(o => Math.abs(o.x - x) < 88 && Math.abs(o.y - y) < 195)) return null;
    }
    if (sp.volcanic) {
      const spot = s2BestMesaSpot(x, y);
      if (!spot) return null; // Never spawn a volcanic tank near lava, bridges, or mini-volcanoes!
      x = spot.x;
      y = spot.y;
    }

    const rank = rankIdx();
    const coop = (typeof coopActive === 'function' && coopActive()) ? 1.5 : 1.0;
    const s1 = (typeof run !== 'undefined' && run && run.stage === 1);
    const s2 = !!sp.volcanic;
    const baseHp = s1
      ? (kind === 'panzer_tank' ? [52, 64, 78, 92, 108][rank] : [44, 54, 66, 78, 92][rank])
      : s2
        ? (kind === 's2_siegetank' ? [58, 72, 88, 106, 124][rank] : [50, 62, 76, 92, 108][rank])
        : (kind === 'panzer_tank' ? [110, 132, 158, 185, 210][rank] : [95, 115, 138, 165, 185][rank]);
    const turretMax = Math.round(baseHp * coop);
    const hullMax = Math.max(30, Math.round(turretMax * 0.5));
    const totalHp = turretMax + hullMax;
    const id = ++CRT14.serial;

    const e = {
      type: kind,
      x, y, vx: 0, vy: 0,
      w: 74, h: 86, _drawW: sp.hullW, _drawH: sp.hullH,
      hp: totalHp, maxhp: totalHp, _maxhp: totalHp,
      t: 0, flash: 0, dead: false, score: sp.score, dropOk: true,
      pattern: 'crt14', shoots: false, armed: false, fireCd: 999, fireRate: 999, amp: 0,
      ground: true, _tank: true, _groundTraffic: true, _noSep: true,
      _groundTrafficSize: { w: sp.hullW, h: sp.hullH + 2 },
      _modAngle: Math.PI / 2,
      _crt14: {
        id, kind,
        turretHp: turretMax, turretMax,
        hullHp: hullMax, hullMax,
        turretAlive: true,
        turretFlash: 0, hullFlash: 0,
        angle: Math.PI / 2,
        phase: 'roll',
        panicMode: opt.panicMode || ((id % 2 === 0) ? 'panic_reverse' : 'halt'),
        t: 0, cd: 0.65, beat: 0, round: 0, warm: 0.62,
        barrelSide: -1,
        recoilL: 0, recoilR: 0, recoilC: 0,
        smokeCd: 0,
        sweepDir: (id % 2 === 0) ? 1 : -1,
        sweepCenter: Math.PI / 2,
        attackCycle: 0,
        aimAngle: Math.PI / 2,
      },
    };

    enemies.push(e);
    if (typeof groundTrafficBeginEntry === 'function') groundTrafficBeginEntry(e);
    if (typeof stageStats !== 'undefined') stageStats.spawned++;
    if (typeof stageScoreOffer === 'function') stageScoreOffer(e.score);
    return e;
  }

  function fireMgRound(e, side) {
    const C = e._crt14;
    const sp = SPECS[C.kind];
    const p = gunPoint(e, side < 0 ? 'left' : 'right');
    const rank = rankIdx();
    const kind = sp.volcanic ? 's2needle' : (run.stage === 4 ? 's4brass' : 's1bullet');
    const spd = 4.6 + rank * 0.24;
    const b = eShootT(p.x, p.y, p.angle, spd, kind, {
      owner: e, noMuzzle: true, silent: true, w: 8, h: 18,
    });
    if (b && !b.dead && !b._ai27Held) {
      b._weaponProof = true;
      b._shootable = false;
      if (sp.volcanic) { b._v31Kind = 'slug'; b._noArsenal = true; }
      else if (run.stage === 4) b._s411Art = 'slug';
      else b._s1aSlug = true;
    }
    if (side < 0) C.recoilL = 0.095;
    else C.recoilR = 0.095;

    if (sp.volcanic && typeof v31Flash === 'function') {
      v31Flash(e, { x: p.x, y: p.y, angle: p.angle }, 34);
    } else if (typeof wm26Emit === 'function' && run.stage === 4) {
      wm26Emit(e, p.x, p.y, p.angle, 'mg', null, { size: 30, life: 0.11 });
    } else if (typeof s1aFlash === 'function' && run.stage === 1) {
      s1aFlash(e, { x: p.x, y: p.y, angle: p.angle }, 'muzzle', 34);
    } else if (typeof navalFlash === 'function') {
      navalFlash(null, { x: p.x, y: p.y, aim: p.angle }, 0.85,
        typeof S1_MUZZLE_ROTARY !== 'undefined' ? S1_MUZZLE_ROTARY : null, { n: 6, hpx: 32, life: 0.12 });
    }
    if (typeof Audio !== 'undefined' && Audio.SFX) {
      (Audio.SFX.enemyMachineGunHeavy || Audio.SFX.enemyMachineGunLight)?.();
    }
  }

  function fireFlameRocket(e, side) {
    const C = e._crt14;
    const p = gunPoint(e, side < 0 ? 'left' : 'right');
    const rank = rankIdx();
    const spd = 3.1 + rank * 0.22;
    const b = eShootT(p.x, p.y, p.angle + (side < 0 ? -0.06 : 0.06), spd, 's1jungleMissile', {
      owner: e, noMuzzle: true, silent: true, w: 10, h: 22,
    });
    if (b && !b.dead && !b._ai27Held) {
      b._v31Kind = 'fire_missile';
      b._noArsenal = true;
      b._shootable = true;
      b._weaponProof = false;
      b._isPhysicalMissile = true;
      b.hp = 2;
    }
    if (side < 0) C.recoilL = 0.12;
    else C.recoilR = 0.12;
    if (typeof v31Flash === 'function') v31Flash(e, { x: p.x, y: p.y, angle: p.angle }, 38);
    if (typeof enemyShotSfx === 'function') enemyShotSfx('s1jungleMissile');
    else if (typeof Audio !== 'undefined' && Audio.SFX) Audio.SFX.enemyMissile?.();
  }

  function firePanzerCannon(e) {
    const C = e._crt14;
    const sp = SPECS[C.kind];
    const p = gunPoint(e, 'center');
    const rank = rankIdx();
    const isDesertPanzer = C.kind === 's4_desert_panzer';
    const spd = isDesertPanzer ? (3.1 + rank * 0.22) : (3.85 + rank * 0.25);
    const kind = sp.volcanic ? 's2slag' : (isDesertPanzer ? 's4missile' : (run.stage === 4 ? 's4brass' : 's1cannon'));
    const b = eShootT(p.x, p.y, p.angle, spd, kind, {
      owner: e, noMuzzle: true, silent: true,
      w: sp.volcanic ? 18 : (isDesertPanzer ? 13 : 12),
      h: sp.volcanic ? 18 : (isDesertPanzer ? 28 : 24),
      szMul: 1.25,
    });
    if (b && !b.dead && !b._ai27Held) {
      b._weaponProof = !(sp.volcanic || isDesertPanzer);
      b._shootable = !!(sp.volcanic || isDesertPanzer);
      if (sp.volcanic) { b._v31Kind = 'orb'; b._noArsenal = true; b.hp = 3; }
      else if (isDesertPanzer) { b.hp = 2; b._s4Accel = 1.15; b._s4Max = spd + 2.2; }
      else if (run.stage === 4) b._armor17Shell = true;
    }
    C.recoilC = 0.22;
    if (sp.volcanic && typeof v31Flash === 'function') {
      v31Flash(e, { x: p.x, y: p.y, angle: p.angle }, 48);
    } else if (typeof wm26Emit === 'function' && run.stage === 4) {
      wm26Emit(e, p.x, p.y, p.angle, isDesertPanzer ? 'missile' : 'mg', null, { size: isDesertPanzer ? 52 : 44, life: 0.18 });
    } else if (typeof s1aFlash === 'function' && run.stage === 1) {
      s1aFlash(e, { x: p.x, y: p.y, angle: p.angle }, 'rocket_muzzle', 48);
    } else if (typeof navalFlash === 'function') {
      navalFlash(null, { x: p.x, y: p.y, aim: p.angle }, 1.0,
        typeof S1_MUZZLE_MILITARY !== 'undefined' ? S1_MUZZLE_MILITARY : null, { n: 6, hpx: 44, life: 0.16 });
    }
    if (typeof Audio !== 'undefined' && Audio.SFX) (isDesertPanzer ? (Audio.SFX.enemyMissile || Audio.SFX.missile) : (Audio.SFX.tankCannon || Audio.SFX.magmaOrb || Audio.SFX.enemyHeavyLaser))?.();
    if (typeof shake === 'number') shake = Math.max(shake, 4);
  }

  function blowTurretOff(e) {
    const C = e._crt14;
    if (!C.turretAlive) return;
    C.turretAlive = false;
    C.turretHp = 0;
    C.recoilL = C.recoilR = C.recoilC = 0;
    C.phase = C.panicMode; // 'halt' or 'panic_reverse'
    C.t = 0;
    if (typeof explode === 'function') explode(e.x, e.y - 2, 68, 'orange');
    if (typeof Audio !== 'undefined' && Audio.SFX) (Audio.SFX.expBig || Audio.SFX.expSmall)?.();
    if (typeof shake === 'number') shake = Math.max(shake, 6);
    CRT14.debris.push({
      kind: C.kind,
      x: e.x, y: e.y - 2,
      vx: (C.id % 2 ? 1 : -1) * 78,
      vy: -95,
      angle: C.angle - Math.PI / 2,
      spin: (C.id % 2 ? 1 : -1) * 5.8,
      t: 0, life: 0.95,
    });
  }

  function tickHeavyTank(e, dt) {
    const C = e._crt14;
    if (!C || e.dead || e._dyingT != null) return;
    if (typeof groundTrafficWaiting === 'function' && groundTrafficWaiting(e, dt)) return;

    C.t += dt;
    C.cd -= dt;
    C.beat -= dt;
    C.turretFlash = Math.max(0, C.turretFlash - dt);
    C.hullFlash = Math.max(0, C.hullFlash - dt);
    C.recoilL = Math.max(0, C.recoilL - dt);
    C.recoilR = Math.max(0, C.recoilR - dt);
    C.recoilC = Math.max(0, C.recoilC - dt);
    e.shoots = false;
    e.fireCd = 999;

    const topY = typeof PLAY !== 'undefined' ? PLAY.y : 0;
    const vh = typeof VH === 'number' ? VH : 512;
    const T = typeof targetShip === 'function' ? targetShip(e.x, e.y) : { x: worldWidth() / 2, y: 420 };
    const rank = rankIdx();
    const sp = SPECS[C.kind];
    const isPanzer = C.kind === 'panzer_tank' || C.kind === 's2_siegetank' || C.kind === 's4_desert_panzer';
    const isFlamer = !!sp.flamer;

    // Keep Volcanic Fire Tanks strictly inland on Stage 2's flat mountain mesas —
    // never colliding with mini-volcano cones and never drifting near cliff edges or bridges!
    if (sp.volcanic && e.y > topY - 90 && e.y < vh + 40) {
      const W = typeof worldWidth === 'function' ? worldWidth() : 680;
      const curOk = s2RoadOk(e.x, e.y);
      const laneX = s2FindRoadX(curOk ? clamp(e.x, W * 0.36, W * 0.64) : W * 0.5, e.y);
      if (laneX != null && Math.abs(laneX - e.x) > 4) {
        e.x += clamp(laneX - e.x, -85 * dt, 85 * dt);
      }
    }

    // --- STAGE B: TURRET BLOWN OFF (NO SHOOTING; HALT OR PANIC EMERGENCY REVERSE!) ---
    if (!C.turretAlive) {
      C.smokeCd -= dt;
      if (C.smokeCd <= 0) {
        C.smokeCd = 0.14;
        if (typeof addTrail === 'function') addTrail(e.x + (Math.random() - 0.5) * 12, e.y - 4, 'jet');
        else if (typeof explode === 'function') explode(e.x + (Math.random() - 0.5) * 10, e.y - 4, 16, 'orange');
      }
      if (C.phase === 'panic_reverse' && (!sp.volcanic || s2RoadOk(e.x, e.y - 34))) {
        const revSpeed = -74;
        if (typeof groundTrafficTrack === 'function') groundTrafficTrack(e, revSpeed, dt);
        else e.y += revSpeed * dt;
        if (e.y < topY - 110) e.dead = true;
      } else {
        if (typeof groundTrafficTrack === 'function') groundTrafficTrack(e, 0, dt);
      }
      if (e.y > vh + 120) e.dead = true;
      return;
    }

    // --- STAGE A: TURRET INTACT ---
    if (e._stagger > 0 || e._frozen || e._mercuryLock > 0) {
      if (typeof groundTrafficTrack === 'function') groundTrafficTrack(e, 0, dt);
      return;
    }

    const inView = e.y > topY + 42 && e.y < vh - 82;
    const wantPlayer = Math.atan2(T.y - (e.y - 2), T.x - e.x);

    if (C.phase === 'roll') {
      let spd = e.y < topY + 115 ? 72 : 44;
      // Convoy brake on Stage 4: never roll into or stack on top of a tank ahead in the same lane!
      if (typeof run !== 'undefined' && run && run.stage === 4 && typeof window.s4LaneAheadBlocked === 'function' && window.s4LaneAheadBlocked(e, 126)) {
        spd = 0;
      }
      // Lookahead cliff & mini-volcano guard: if rolling further south would approach a cone,
      // cliff bend, or bridge, steer smoothly onto safe flat rock OR halt firmly to fire!
      if (sp.volcanic && e.y > topY + 24) {
        const aheadOk = s2RoadOk(e.x, e.y + 38);
        if (!aheadOk) {
          const altX = s2FindRoadX(e.x, e.y + 38);
          if (altX != null && Math.abs(altX - e.x) <= 72 && s2RoadOk(altX, e.y)) {
            e.x += clamp(altX - e.x, -75 * dt, 75 * dt);
            spd *= 0.65;
          } else {
            spd = 0; // Hold firmly on flat mountain plateau instead of ever touching a cone or cliff edge!
            if (inView) C.cd = Math.min(C.cd, 0.08);
          }
        }
      }
      if (typeof groundTrafficTrack === 'function') groundTrafficTrack(e, spd, dt);
      else e.y += spd * dt;
      C.angle += clamp(angleDelta(C.angle, wantPlayer), -dt * 3.0, dt * 3.0);
      e._modAngle = C.angle;

      if (inView && C.cd <= 0) {
        C.sweepCenter = clamp(wantPlayer, Math.PI * 0.22, Math.PI * 0.78);
        if (isFlamer) {
          if (C.attackCycle % 2 === 0) {
            // Volcanic Flamethrower Tank: sweeping twin flamethrower blast!
            C.phase = 'flame-tell';
            C.t = 0; C.round = 0; C.beat = 0;
            C.warm = [0.74, 0.66, 0.58, 0.50, 0.45][rank];
            C.aimAngle = wantPlayer;
            if (typeof Audio !== 'undefined' && Audio.SFX) Audio.SFX.bossWeaponCharge?.();
          } else {
            // Alternate with shootable volcanic flame rockets!
            C.phase = 'rocket-salvo';
            C.t = 0; C.round = 0; C.beat = 0.20;
          }
        } else if (C.attackCycle % 2 === 0) {
          C.phase = 'sweep';
          C.t = 0; C.round = 0; C.beat = 0.20;
          C.sweepDir = (C.attackCycle % 4 === 0) ? 1 : -1;
        } else if (isPanzer) {
          // Panzer / Volcanic Siege Tank commits FOV warning then fires giant center cannon!
          C.phase = 'cannon-tell';
          C.t = 0; C.round = 0; C.beat = 0;
          C.warm = [0.76, 0.68, 0.60, 0.52, 0.46][rank];
          C.aimAngle = wantPlayer;
          if (typeof Audio !== 'undefined' && Audio.SFX) Audio.SFX.bossWeaponCharge?.();
        } else {
          C.phase = 'barrage';
          C.t = 0; C.round = 0; C.beat = 0.24;
        }
        C.attackCycle++;
      }
    } else if (C.phase === 'flame-tell') {
      // STOPPED ON CLIFF: Aims twin flamethrower barrels smoothly at player with warning tell!
      if (typeof groundTrafficTrack === 'function') groundTrafficTrack(e, 0, dt);
      C.aimAngle = wantPlayer;
      C.angle += clamp(angleDelta(C.angle, C.aimAngle), -dt * 4.2, dt * 4.2);
      e._modAngle = C.angle;
      if (typeof combatWarningTick === 'function') combatWarningTick(e, 's2ft-flame', C.t, C.warm);
      if (C.t >= C.warm) {
        C.phase = 'flame-fire'; C.t = 0;
        C.sweepDir = (C.attackCycle % 4 === 0) ? 1 : -1;
        C.sweepCenter = C.angle;
        if (typeof Audio !== 'undefined' && Audio.SFX) (Audio.SFX.flameThrowerStart || Audio.SFX.enemyFlameBolt)?.();
      }
    } else if (C.phase === 'flame-fire') {
      // STOPPED ON CLIFF: Blazing twin volcanic flamethrower cone sweep!
      if (typeof groundTrafficTrack === 'function') groundTrafficTrack(e, 0, dt);
      const dur = 1.45;
      const u = clamp(C.t / dur, 0, 1);
      const sweepOffset = Math.sin(u * Math.PI) * 0.34 * C.sweepDir;
      C.angle = C.sweepCenter + sweepOffset;
      e._modAngle = C.angle;
      // Real flamethrower cone collision from both brass barrels
      const flameLen = 175;
      for (const slot of ['left', 'right']) {
        const p = gunPoint(e, slot);
        if (typeof seatList === 'function') {
          for (const seat of seatList()) withSeat(seat, () => {
            if (player.dead || player.out) return;
            const dx = player.x - p.x, dy = player.y - p.y;
            const c = Math.cos(p.angle), s = Math.sin(p.angle);
            const along = dx * c + dy * s, across = Math.abs(-dx * s + dy * c);
            if (along > 0 && along < flameLen && across < (12 + along * 0.14) + (player._hx || 8)) {
              playerHit('Volcanic tank flamethrower');
            }
          });
        }
      }
      if (C.t >= dur) {
        C.phase = 'roll'; C.t = 0;
        C.cd = [1.45, 1.25, 1.05, 0.88, 0.76][rank];
      }
    } else if (C.phase === 'rocket-salvo') {
      // STOPPED ON CLIFF: Fires shootable volcanic flame rockets!
      if (typeof groundTrafficTrack === 'function') groundTrafficTrack(e, 0, dt);
      C.angle += clamp(angleDelta(C.angle, wantPlayer), -dt * 4.4, dt * 4.4);
      e._modAngle = C.angle;
      const rockets = [2, 2, 3, 4, 4][rank];
      if (C.beat <= 0 && C.round < rockets) {
        fireFlameRocket(e, C.barrelSide);
        C.barrelSide *= -1;
        C.round++;
        C.beat = 0.24;
      }
      if (C.round >= rockets && C.beat <= 0) {
        C.phase = 'roll'; C.t = 0;
        C.cd = [1.5, 1.3, 1.1, 0.92, 0.78][rank];
      }
    } else if (C.phase === 'sweep') {
      // STOPPED: Sweeping left -> right -> left alternating twin-MG fire!
      if (typeof groundTrafficTrack === 'function') groundTrafficTrack(e, 0, dt);
      const dur = 2.15;
      const u = clamp(C.t / dur, 0, 1);
      const sweepOffset = Math.sin(u * Math.PI * 2.0) * 0.92 * C.sweepDir;
      const targetA = C.sweepCenter + sweepOffset;
      C.angle += clamp(angleDelta(C.angle, targetA), -dt * 5.2, dt * 5.2);
      e._modAngle = C.angle;

      if (C.beat <= 0 && C.t >= 0.16 && u < 0.95) {
        fireMgRound(e, C.barrelSide);
        C.barrelSide *= -1;
        C.round++;
        // Desert Panzer fires its center rocket launcher mid-sweep AND on dedicated rocket turns so all 3 barrels shine!
        if (C.kind === 's4_desert_panzer' && C.round === 4) firePanzerCannon(e);
        C.beat = [0.11, 0.095, 0.085, 0.075, 0.068][rank];
      }
      if (C.t >= dur) {
        C.phase = 'roll'; C.t = 0;
        C.cd = [1.4, 1.2, 1.0, 0.85, 0.72][rank];
      }
    } else if (C.phase === 'barrage') {
      // STOPPED: Center rapid alternating twin-barrel MG barrage
      if (typeof groundTrafficTrack === 'function') groundTrafficTrack(e, 0, dt);
      C.angle += clamp(angleDelta(C.angle, wantPlayer), -dt * 4.5, dt * 4.5);
      e._modAngle = C.angle;
      const totalShots = [10, 12, 14, 16, 18][rank];
      if (C.beat <= 0 && C.round < totalShots) {
        fireMgRound(e, C.barrelSide);
        C.barrelSide *= -1;
        C.round++;
        C.beat = [0.085, 0.075, 0.068, 0.060, 0.055][rank];
      }
      if (C.round >= totalShots && C.beat <= 0) {
        C.phase = 'roll'; C.t = 0;
        C.cd = [1.6, 1.35, 1.15, 0.95, 0.80][rank];
      }
    } else if (C.phase === 'cannon-tell') {
      // STOPPED: Panzer aims long main barrel with committed FOV warning
      if (typeof groundTrafficTrack === 'function') groundTrafficTrack(e, 0, dt);
      C.aimAngle = wantPlayer;
      C.angle += clamp(angleDelta(C.angle, C.aimAngle), -dt * 4.2, dt * 4.2);
      e._modAngle = C.angle;
      if (typeof combatWarningTick === 'function') combatWarningTick(e, 'pnz14-cannon', C.t, C.warm);
      if (C.t >= C.warm) {
        C.phase = 'cannon-fire';
        C.t = 0; C.round = 0; C.beat = 0;
      }
    } else if (C.phase === 'cannon-fire') {
      if (typeof groundTrafficTrack === 'function') groundTrafficTrack(e, 0, dt);
      const shells = [2, 2, 3, 3, 3][rank];
      if (C.beat <= 0 && C.round < shells) {
        firePanzerCannon(e);
        C.round++;
        C.beat = 0.22;
      }
      if (C.round >= shells && C.beat <= 0) {
        C.phase = 'roll'; C.t = 0;
        C.cd = [1.6, 1.35, 1.15, 0.95, 0.80][rank];
      }
    }

    if (e.y > vh + 130) e.dead = true;
  }

  if (typeof hitEnemy === 'function') {
    const baseHit = hitEnemy;
    hitEnemy = function(e, dmg) {
      if (!enabled() || !e || !e._crt14) return baseHit.apply(this, arguments);
      if (e.dead || e._dyingT != null || e._noHit) return false;
      const C = e._crt14;
      const q = typeof _dmgBullet !== 'undefined' ? _dmgBullet : null;
      const res = typeof elementalDamageResult === 'function' ? elementalDamageResult(e, 'enemy', q, dmg, e.x, e.y) : { dmg };
      const d = Math.max(0, res.dmg || 0);
      if (!d) return false;

      if (C.turretAlive) {
        C.turretHp = Math.max(0, C.turretHp - d);
        C.turretFlash = 0.14;
        if (C.turretHp <= 0) blowTurretOff(e);
      } else {
        C.hullHp = Math.max(0, C.hullHp - d);
        C.hullFlash = 0.16;
      }
      if (typeof markHit === 'function') markHit(e);
      if (typeof weaponHitSfx === 'function') weaponHitSfx('normal');
      if (typeof stageStats !== 'undefined') stageStats.dmgDealt += d;
      e.hp = C.turretHp + C.hullHp;
      if (C.hullHp <= 0) {
        e.hp = 0;
        killEnemy(e);
      }
      return true;
    };
  }

  if (typeof drawEnemy === 'function') {
    const baseDraw = drawEnemy;
    drawEnemy = function(e) {
      if (enabled() && e && e._crt14 && !e.dead && e._dyingT == null) {
        const C = e._crt14;
        const sp = SPECS[C.kind];
        const K = sp.keys;
        const hullIm = XART.get(C.turretAlive ? K.hull : K.crater);
        if (hullIm && hullIm.complete && hullIm.naturalWidth) {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(hullIm, Math.round(e.x - sp.hullW / 2), Math.round(e.y - sp.hullH / 2), sp.hullW, sp.hullH);
          if (C.hullFlash > 0) {
            const hhIm = XART.get(K.hullHit);
            if (hhIm && hhIm.complete && hhIm.naturalWidth) {
              ctx.globalAlpha = Math.min(0.40, C.hullFlash * 3.0);
              ctx.drawImage(hhIm, Math.round(e.x - sp.hullW / 2), Math.round(e.y - sp.hullH / 2), sp.hullW, sp.hullH);
              ctx.globalAlpha = 1;
            }
          }
          if (C.turretAlive) {
            if (C.phase === 'flame-fire' && typeof v31Blit === 'function' && typeof V31_ART !== 'undefined' && V31_ART.banks?.flamethrower) {
              // Draw twin roaring flamethrower cones right beneath the brass barrel tips so the nozzles sit seamlessly on top!
              for (const slot of ['left', 'right']) {
                const p = gunPoint(e, slot);
                v31Blit(V31_ART.banks.flamethrower, Math.floor(C.t * 22) % 4, p.angle,
                  p.x + Math.cos(p.angle) * 52, p.y + Math.sin(p.angle) * 52, 168);
              }
            }
            let tKey = K.turret;
            if (C.recoilC > 0 && K.turretC) tKey = K.turretC;
            else if (C.recoilL > 0) tKey = K.turretL;
            else if (C.recoilR > 0) tKey = K.turretR;
            const tIm = XART.get(tKey) || XART.get(K.turret);
            if (tIm && tIm.complete && tIm.naturalWidth) {
              ctx.save();
              ctx.translate(Math.round(e.x), Math.round(e.y - 2));
              ctx.rotate((C.angle ?? Math.PI / 2) - Math.PI / 2);
              ctx.drawImage(tIm, -sp.pivX, -sp.pivY, sp.turW, sp.turH);
              if (C.turretFlash > 0) {
                const thIm = XART.get(K.turretHit);
                if (thIm && thIm.complete && thIm.naturalWidth) {
                  ctx.globalAlpha = Math.min(0.40, C.turretFlash * 3.0);
                  ctx.drawImage(thIm, -sp.pivX, -sp.pivY, sp.turW, sp.turH);
                }
              }
              ctx.restore();
            }
            if (C.phase === 'cannon-tell' && typeof combatWarningDraw === 'function') {
              const p = gunPoint(e, 'center');
              combatWarningDraw(e, {
                x: p.x, y: p.y,
                ex: p.x + Math.cos(p.angle) * 900,
                ey: p.y + Math.sin(p.angle) * 900,
                progress: clamp(C.t / Math.max(0.05, C.warm), 0, 1),
                width: sp.volcanic ? 26 : 18,
                fieldOnly: true,
              });
            }
            if (C.phase === 'flame-tell' && typeof combatWarningDraw === 'function') {
              for (const slot of ['left', 'right']) {
                const p = gunPoint(e, slot);
                combatWarningDraw(e, {
                  x: p.x, y: p.y,
                  ex: p.x + Math.cos(p.angle) * 195,
                  ey: p.y + Math.sin(p.angle) * 195,
                  progress: clamp(C.t / Math.max(0.05, C.warm), 0, 1),
                  width: 34,
                  fieldOnly: true,
                });
              }
            }
          }
          ctx.restore();
          e._drawW = sp.hullW;
          e._drawH = sp.hullH;
          return true;
        }
      }
      return baseDraw.apply(this, arguments);
    };
  }

  if (typeof drawEffects === 'function') {
    const baseDrawFx = drawEffects;
    drawEffects = function() {
      const r = baseDrawFx.apply(this, arguments);
      for (const d of CRT14.debris) {
        const sp = SPECS[d.kind] || SPECS.camored_mgtank;
        const tIm = XART.get(sp.keys.turret);
        if (!tIm || !tIm.complete || !tIm.naturalWidth) continue;
        const fade = clamp(1 - d.t / d.life, 0, 1);
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(Math.round(d.x), Math.round(d.y));
        ctx.rotate(d.angle);
        ctx.drawImage(tIm, -sp.turW / 2, -sp.turH / 2, sp.turW, sp.turH);
        ctx.restore();
      }
      return r;
    };
  }

  if (typeof updatePlay === 'function') {
    const baseUpdate = updatePlay;
    updatePlay = function(dt) {
      const r = baseUpdate.apply(this, arguments);
      if (!enabled() || state !== GS.PLAY || story || fb2Talk) return r;
      const step = Math.min(0.05, Math.max(0, dt || 1 / 60));

      for (const e of enemies) {
        if (e && e._crt14 && !e.dead && e._dyingT == null) tickHeavyTank(e, step);
      }
      for (const d of CRT14.debris) {
        d.t += step;
        d.x += d.vx * step;
        d.y += d.vy * step;
        d.vy += 180 * step;
        d.angle += d.spin * step;
      }
      CRT14.debris = CRT14.debris.filter(d => d.t < d.life);

      if (!bossActive && !subBossActive && !bossDefeated && !stageEnding) {
        const W = typeof worldWidth === 'function' ? worldWidth() : 680;
        if (run.stage === 1) {
          const cfg = typeof _levelCfg === 'function' ? _levelCfg() : null;
          const H = (cfg && cfg.h) || 4800;
          const coastY = typeof S1_COAST_Y === 'number' ? S1_COAST_Y : 3384;
          if ((H - (mapScroll || 0)) <= coastY + 40) {
            for (const w of CRT14.s1Waves) {
              if (!w.done && stageTimer >= w.at) {
                w.done = true;
                spawnHeavyModularTank(W * w.fx, w.dy, { kind: w.kind });
              }
            }
          }
        } else if (run.stage === 2) {
          for (const w of CRT14.s2Waves) {
            if (!w.done && stageTimer >= w.at) {
              w.done = true;
              const L = typeof camLeftX === 'function' ? camLeftX() : 0;
              const R = typeof camRightX === 'function' ? camRightX() : W;
              spawnHeavyModularTank(L + (R - L) * w.fx, w.dy, { kind: w.kind });
            }
          }
        } else if (run.stage === 4) {
          for (const w of CRT14.s4Waves) {
            if (!w.done && stageTimer >= w.at) {
              w.done = true;
              spawnHeavyModularTank(W * w.fx, w.dy, { kind: w.kind });
            }
          }
        }
      }
      return r;
    };
  }

  if (typeof beginStage === 'function') {
    const baseBegin = beginStage;
    beginStage = function(n) {
      const r = baseBegin.apply(this, arguments);
      CRT14.debris = [];
      for (const w of CRT14.s1Waves) w.done = false;
      for (const w of CRT14.s2Waves) w.done = false;
      for (const w of CRT14.s4Waves) w.done = false;
      return r;
    };
  }

  window.BOF_CAMO_RED_TANK_1214 = { state: CRT14, spawn: spawnHeavyModularTank, specs: SPECS };
})();
