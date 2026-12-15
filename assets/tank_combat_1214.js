'use strict';
/* TC14: Tank Combat Overhaul, Stage 1 Coastline & Stage 4 Highway Reinforcements,
   and Stage 4 Opening 4 Nuclear Missile Bays.
   - Regular tanks (Stage 1/2/3/7) & Stage 4 highway armor (_armor17):
     * Roll purposefully toward the player / stage travel direction (always respecting
       ground_traffic_1018.js footprints & road masks — zero overlap / zero off-road).
     * Stop visibly to brace, rotate turrets smoothly toward the player, telegraph
       with native FOV warnings, and fire rapid tank missile blasts OR rapid machine
       gun turret bursts with proper muzzle flashes, recoil, and mixer SFX.
   - Stage 1 coastline & Stage 4 highway armored reinforcements (all queued through
     groundTrafficBeginEntry so hulls never stack).
   - Stage 4 opening 4 nuclear missiles visibly seated on their 4 roadside launch bays
     from frame 1 (before the stage intro finishes), with staggered launch arming.
   Set window.TC14_OFF = 1 to disable. */
(function(){
  const TC14 = {
    s1Waves: [
      { at: 37.8, done: false, units: [['s1tanklight', 0.24, -44], ['s1tankapc', 0.52, -78], ['s1tankheavy', 0.78, -112]] },
      { at: 43.0, done: false, units: [['s1tankheavy_b', 0.30, -48], ['s1tankheavy', 0.68, -96]] },
      { at: 50.5, done: false, units: [['s1tankheavy', 0.26, -50], ['s1tankheavy_b', 0.56, -96], ['s1tankheavy_b', 0.78, -142]] },
    ],
    s4Waves: [
      { at: 13.5, done: false, units: [['s4minitank', 0.34, -72], ['s4minitank', 0.66, -124]] },
      { at: 22.5, done: false, units: [['s4airfield', 0.48, -84], ['s4minitank', 0.70, -148]] },
      { at: 32.5, done: false, units: [['s4minitank', 0.32, -76], ['s4minitank', 0.64, -132]] },
      { at: 40.0, done: false, units: [['s4airfield', 0.52, -88]] },
      { at: 48.5, done: false, units: [['s4minitank', 0.36, -74], ['s4minitank', 0.66, -136]] },
    ],
    openingBaysPlaced: false,
    serial: 0,
  };

  function enabled() {
    return !window.TC14_OFF && typeof run !== 'undefined' && run;
  }

  function rankIdx() {
    if (typeof target17Rank === 'function') return clamp(target17Rank(), 0, 4);
    if (typeof ai27Level === 'function') return clamp(ai27Level() * 2, 0, 4);
    return 1;
  }

  function angleDelta(from, to) {
    return Math.atan2(Math.sin(to - from), Math.cos(to - from));
  }

  // ---------------------------------------------------------------------------
  // 1. STAGE 4 OPENING 4 NUCLEAR MISSILES ON THE BAYS (VISIBLE FROM FRAME 1)
  //    + SQUARE-FACING MISSILE SILO PADS (replacing diamond pads!)
  // ---------------------------------------------------------------------------
  if (typeof HM17_ART !== 'undefined' && HM17_ART.pad && HM17_ART.lamps) {
    const sqDir = 'assets/game/levels/stage_04/enemies/highway_missiles_1017/';
    Object.assign(HM17_ART.pad,   { path: sqDir + 'silo_square_1214.png',       w: 96, h: 96, pivot: [48, 48], scale: 0.78 });
    Object.assign(HM17_ART.lamps, { path: sqDir + 'silo_square_lamps_1214.png', w: 96, h: 96, pivot: [48, 48], scale: 0.78 });
    if (HM17_ART.missile) {
      Object.assign(HM17_ART.missile, { path: sqDir + 'missile_round_1214.png', w: 64, h: 192, pivot: [32, 86], scale: 0.64 });
    }
    if (typeof XART !== 'undefined' && XART._src) {
      XART._src[HM17_ART.pad.key]     = HM17_ART.pad.path;
      XART._src[HM17_ART.lamps.key]   = HM17_ART.lamps.path;
      if (HM17_ART.missile) XART._src[HM17_ART.missile.key] = HM17_ART.missile.path;
    }
  }

  function ensureOpeningNuclearBays() {
    if (!enabled() || run.stage !== 4 || TC14.openingBaysPlaced) return;
    if (typeof HM17 === 'undefined' || typeof HM17_ART === 'undefined' || typeof LA1007 === 'undefined') return;
    if (bossActive || subBossActive || bossDefeated) return;
    // Warm art keys immediately so pads & missiles draw on frame 1
    for (const a of Object.values(HM17_ART)) XART.rdy(a.key);
    if (typeof hm17Warm === 'function') hm17Warm();

    const top = typeof viewTopY === 'function' ? viewTopY() : 0;
    const C = typeof hm17Config === 'function' ? hm17Config() : { warm: 3.8, hp: 18, return: 3.2, radius: 58 };
    const hp = C.hp * (typeof coopActive === 'function' && coopActive() ? 1.5 : 1);
    const scrollNow = LA1007.scroll || 0;

    // 4 opening bays: measured pixel-exact centers of the 4 painted concrete silo squares on stage-4.png (680px wide):
    // Left concrete squares: x=[125..254] -> center 189; Right concrete squares: x=[425..552] -> center 489.
    // Upper gold border y=[54..160] -> center 107; Lower gold border y=[289..393] -> center 341.
    const leftBayX = 189;
    const rightBayX = 489;
    const slots = [
      { side: -1, x: leftBayX,  y: top + 341, warmAdd: 0.4 },
      { side:  1, x: rightBayX, y: top + 341, warmAdd: 1.0 },
      { side: -1, x: leftBayX,  y: top + 107, warmAdd: 1.7 },
      { side:  1, x: rightBayX, y: top + 107, warmAdd: 2.3 },
    ];
    for (const s of slots) {
      const e = {
        type: 'highway_missile17',
        x: s.x,
        y: s.y - 46,
        vx: 0, vy: 0, w: 56, h: 136,
        hp, maxhp: hp, _maxhp: hp,
        t: 0, flash: 0, dead: false, score: 650, dropOk: true,
        pattern: 'ballistic17', shoots: false, fireCd: 999, fireRate: 999, amp: 0,
        ground: true, prop: true, _prop: true, _vkind: 'tank', _noSep: true, _esw: null,
        _hm17: {
          id: ++HM17.serial,
          side: s.side,
          bayX: s.x,
          phase: 'loaded',
          t: 0,
          anchor: s.y - scrollNow,
          warm: C.warm + s.warmAdd,
          return: C.return,
          radius: C.radius,
          velocity: 24,
          openingBay: true,
        },
      };
      enemies.push(e);
      if (typeof stageStats !== 'undefined') stageStats.spawned++;
      if (typeof stageScoreOffer === 'function') stageScoreOffer(e.score);
    }
    HM17.next = Math.max(HM17.next || 100, scrollNow + 320);
    TC14.openingBaysPlaced = true;
  }

  function pinOpeningBayPositions() {
    if (!enabled() || run.stage !== 4) return;
    for (const e of enemies) {
      if (e._hm17 && e._hm17.openingBay && e._hm17.phase === 'loaded' && !e.dead && Number.isFinite(e._hm17.bayX)) {
        e.x = e._hm17.bayX;
      }
    }
  }

  if (typeof beginStage === 'function') {
    const baseBegin = beginStage;
    beginStage = function(n) {
      const r = baseBegin.apply(this, arguments);
      TC14.openingBaysPlaced = false;
      for (const w of TC14.s1Waves) w.done = false;
      for (const w of TC14.s4Waves) w.done = false;
      if (n === 4) ensureOpeningNuclearBays();
      return r;
    };
  }

  if (typeof drawLevelMaster === 'function') {
    const baseDrawMaster = drawLevelMaster;
    drawLevelMaster = function(dt) {
      if (enabled() && run.stage === 4 && !TC14.openingBaysPlaced) ensureOpeningNuclearBays();
      const r = baseDrawMaster.apply(this, arguments);
      pinOpeningBayPositions();
      return r;
    };
  }

  // ---------------------------------------------------------------------------
  // 2. STAGE 4 HIGHWAY TANKS (_armor17):
  //    - Roll purposefully down the highway toward the player & steer legally toward player X
  //    - Continuously rotate turret toward player
  //    - Stop visibly to brace, telegraph, and alternate:
  //      * Rapid Machine Gun Turret bursts (5-7 rounds)
  //      * Heavy Twin Cannon blasts
  //      * Rapid Tank Missile Blasts from side racks (2-3 staggered shootable missiles)
  // ---------------------------------------------------------------------------
  function steerHighwayTankX(e, targetX, dt) {
    if (typeof groundTrafficLegalAt !== 'function' || typeof groundTrafficCanPlace !== 'function' ||
        typeof groundTrafficFootprint !== 'function' || typeof groundTrafficSourceY !== 'function' ||
        typeof groundTrafficSet !== 'function') return;
    const dx = targetX - e.x;
    if (Math.abs(dx) < 14) return;
    const stepX = clamp(dx, -26 * dt, 26 * dt);
    const nx = e.x + stepX;
    const F = groundTrafficFootprint(e);
    const srcY = groundTrafficSourceY();
    if (groundTrafficLegalAt(nx, e.y, F, worldWidth(), srcY, run.stage) &&
        groundTrafficCanPlace(nx, e.y, F.w, F.h, e)) {
      groundTrafficSet(e, nx, e.y);
      if (e._s411Straight != null) e._s411Straight = nx;
    }
  }

  if (typeof modularTankTick === 'function') {
    const baseModTankTick = modularTankTick;
    modularTankTick = function(e, dt) {
      if (!enabled() || !e || e.dead || e._dyingT != null) return baseModTankTick.apply(this, arguments);

      // --- STAGE 4 HIGHWAY ARMOR (_armor17) ---
      if (run.stage === 4 && e._armor17) {
        const A = e._armor17;
        const rank = rankIdx();
        A.age += dt;
        if (typeof groundTrafficWaiting === 'function' && groundTrafficWaiting(e, dt)) return;

        const T = typeof targetShip === 'function' ? targetShip(e.x, e.y) : { x: worldWidth() / 2, y: 420 };
        const braced = A.parts.some(p => p.hp > 0 && (p.phase === 'tell' || p.phase === 'fire'));
        const topY = typeof PLAY !== 'undefined' ? PLAY.y : 0;
        const vh = typeof VH === 'number' ? VH : 512;

        // Roll purposefully down the highway toward the player; halt completely when braced to fire!
        let speed = 0;
        if (!braced) {
          if (e.y < topY + 110) speed = 78;
          else if (e.y < vh * 0.52) speed = 52;
          else speed = 64;
        }
        if (typeof groundTrafficTrack === 'function') groundTrafficTrack(e, speed, dt);
        if (!braced && e.y > topY + 20 && e.y < vh - 90) {
          steerHighwayTankX(e, T.x, dt);
        }

        // Smooth continuous turret rotation toward live player!
        const turretPart = A.parts.find(p => p.id === 'turret' && p.hp > 0);
        if (turretPart && turretPart.phase !== 'fire') {
          const wantA = Math.atan2(T.y - e.y, T.x - e.x);
          const haveA = Number.isFinite(e._modAngle) ? e._modAngle : Math.PI / 2;
          const turnRate = (typeof turretSpeed15 === 'function' ? turretSpeed15(2.8) : 2.8);
          e._modAngle = haveA + clamp(angleDelta(haveA, wantA), -dt * turnRate, dt * turnRate);
        }

        A.hullFlash = Math.max(0, A.hullFlash - dt);
        e._recoil = Math.max(0, (e._recoil || 0) - dt);
        if (Number.isFinite(A.poseAge)) A.poseAge += dt;

        for (const p of A.parts) {
          p.flash = Math.max(0, p.flash - dt);
          if (p.hp <= 0) continue;
          if (e._stagger > 0 || e._frozen || e._mercuryLock > 0 || e.y < topY + 32 || e.y > vh - 48) {
            p.phase = 'rest';
            p.cool = Math.max(0.4, p.cool);
            continue;
          }
          p.t += dt;
          p.cool -= dt;
          const turret = p.id === 'turret';
          const warm = turret ? [0.78, 0.70, 0.62, 0.56, 0.50][rank] : [0.92, 0.84, 0.76, 0.68, 0.62][rank];

          if (p.phase === 'rest' && p.cool <= 0) {
            const m = typeof armor17Mount === 'function' ? armor17Mount(e, p) : { x: e.x + p.dx, y: e.y + p.dy };
            const q = targetShip(m.x, m.y);
            p.aim = { x: q.x, y: q.y };
            p.angle = Math.atan2(q.y - m.y, q.x - m.x);
            p.phase = 'tell';
            p.t = 0;
            p.round = 0;
            p.shot = 0;
            // Alternate turret between Rapid Machine Gun Turret bursts and Heavy Twin Cannon blasts!
            if (turret) {
              p.mode = ((p.cycle || 0) % 2 === 0) ? 'mg' : 'cannon';
              p.cycle = (p.cycle || 0) + 1;
            }
            if (typeof Audio !== 'undefined' && Audio.SFX) Audio.SFX.bossWeaponCharge?.();
          } else if (p.phase === 'tell') {
            if (turret) {
              const q = targetShip(e.x, e.y);
              p.aim = { x: q.x, y: q.y };
              p.angle = Math.atan2(q.y - e.y, q.x - e.x);
              e._modAngle += clamp(angleDelta(e._modAngle, p.angle), -dt * 3.4, dt * 3.4);
            }
            if (typeof combatWarningTick === 'function') combatWarningTick(p, 'armor-' + Math.floor(A.age), p.t, warm);
            if (p.t >= warm) {
              p.phase = 'fire';
              p.t = 0;
              if (turret) {
                p.angle = e._modAngle;
                p.aim = { x: e.x + Math.cos(p.angle) * 900, y: e.y + Math.sin(p.angle) * 900 };
              }
            }
          } else if (p.phase === 'fire') {
            p.shot -= dt;
            if (turret && p.mode === 'mg') {
              // Rapid Machine Gun Turret burst (5-7 rounds)
              const n = [5, 5, 6, 7, 7][rank];
              if (p.shot <= 0 && p.round < n) {
                const m = typeof armor17TurretPoint === 'function' ? armor17TurretPoint(e, p.round % 2 ? 1 : -1) : { x: e.x, y: e.y + 30 };
                const spread = (p.round % 2 ? 0.04 : -0.04);
                const a = (e._modAngle ?? p.angle) + spread;
                const q = eShootT(m.x, m.y, a, 4.4 + rank * 0.25, 's4brass', { w: 7, h: 16, silent: true });
                if (q && !q.dead) {
                  Object.assign(q, { owner: e, _s411Art: 'slug', _weaponProof: true, _shootable: false, homing: false, _noArsenal: true });
                }
                if (typeof wm26Emit === 'function') wm26Emit(e, m.x, m.y, a, 'mg', null, { size: 30, life: 0.11 });
                if (p.round % 2 === 0 && typeof Audio !== 'undefined' && Audio.SFX) Audio.SFX.enemyMachineGunHeavy?.();
                e._recoil = 0.10;
                p.round++;
                p.shot = 0.085;
              }
              if (p.round >= n && p.t > 0.55) {
                p.phase = 'rest'; p.t = 0;
                p.cool = [1.5, 1.3, 1.1, 0.95, 0.85][rank];
              }
            } else if (turret) {
              // Heavy Twin Cannon Salvo (2-3 shells)
              const n = rank >= 2 ? 3 : 2;
              if (p.shot <= 0 && p.round < n) {
                const m = typeof armor17TurretPoint === 'function' ? armor17TurretPoint(e, p.round % 2 ? 1 : -1) : { x: e.x, y: e.y + 30 };
                const a = p.angle;
                const q = eShootT(m.x, m.y, a, 3.6 + rank * 0.22, 's4brass', { w: 9, h: 20, silent: true });
                if (q && !q.dead) {
                  Object.assign(q, { owner: e, _armor17Shell: true, _weaponProof: true, _shootable: false, homing: false, _noArsenal: true });
                }
                if (p.round === 0) A.poseAge = 0;
                if (typeof wm26Emit === 'function') wm26Emit(e, m.x, m.y, a, 'mg', null, { size: 38, life: 0.14 });
                if (typeof Audio !== 'undefined' && Audio.SFX) Audio.SFX.tankCannon?.();
                e._recoil = 0.24;
                p.round++;
                p.shot = 0.19;
              }
              if (p.round >= n && p.t > 0.55) {
                p.phase = 'rest'; p.t = 0;
                p.cool = [1.8, 1.5, 1.25, 1.05, 0.90][rank];
              }
            } else {
              // Side Missile Racks: Rapid Tank Missile Blasts (2-3 staggered shootable missiles!)
              const n = [2, 2, 3, 3, 3][rank];
              if (p.shot <= 0 && p.round < n) {
                const m = typeof armor17Mount === 'function' ? armor17Mount(e, p) : { x: e.x + p.dx, y: e.y + p.dy };
                const fan = (p.round - (n - 1) / 2) * 0.11;
                const a = p.angle + fan;
                const q = eShootT(m.x, m.y, a, 2.7 + rank * 0.16, 'emissile', { w: 11, h: 24, silent: true });
                if (q && !q.dead) {
                  Object.assign(q, { owner: e, _armor17Missile: true, _weaponProof: false, _shootable: true, homing: false, _noArsenal: true, hp: 2 });
                }
                if (typeof wm26Emit === 'function') wm26Emit(e, m.x, m.y, a, 'missile', null, { size: 30, life: 0.14 });
                if (typeof Audio !== 'undefined' && Audio.SFX) (Audio.SFX.enemyMissile || Audio.SFX.missile)?.();
                e._recoil = 0.16;
                p.round++;
                p.shot = 0.15;
              }
              if (p.round >= n && p.t > 0.55) {
                p.phase = 'rest'; p.t = 0;
                p.cool = [2.6, 2.2, 1.9, 1.65, 1.45][rank];
              }
            }
          }
        }
        return;
      }

      return baseModTankTick.apply(this, arguments);
    };
  }

  // ---------------------------------------------------------------------------
  // 3. REGULAR TANKS (STAGE 1 / 2 / 3 / 7):
  //    - Roll purposefully toward the player / down the coast & roads
  //    - Stop visibly, rotate turret smoothly onto the player, and unleash:
  //      * Heavy/Missile tanks (s1tankheavy, s1tankheavy_b): Rapid 3-4 missile salvos!
  //      * Light tanks & APCs (s1tanklight, s1tankapc): Rapid 5-6 round MG turret bursts!
  // ---------------------------------------------------------------------------
  function pickPlayerTankHeading(e) {
    if (typeof targetShip !== 'function' || typeof TANK_DIR8 === 'undefined') return;
    const T = targetShip(e.x, e.y);
    const want = Math.atan2(T.y - e.y, T.x - e.x);
    let bestDir = e._dir8 || 0;
    let bestScore = -Infinity;
    for (let d = 0; d < 8; d++) {
      const v = TANK_DIR8[d];
      const ang = Math.atan2(v.y, v.x);
      const nx = e.x + v.x * 16;
      const nly = (e._lvlY || 0) + v.y * 16;
      if (nx <= 20 || nx >= worldWidth() - 20) continue;
      if (typeof tankRoadOK === 'function' && !tankRoadOK(nx, nly)) continue;
      // Favor rolling toward the player + forward (south) travel
      const score = Math.cos(ang - want) * 1.4 + v.y * 0.45;
      if (score > bestScore) { bestScore = score; bestDir = d; }
    }
    e._dir8 = bestDir;
    e._gear = 1;
  }

  if (typeof tankTick === 'function') {
    const baseTankTick = tankTick;
    tankTick = function(e, dt) {
      if (!enabled() || !e || e.dead || e._dyingT != null) return baseTankTick.apply(this, arguments);
      // Only enhance live Stage 1/2/3/7 tanks (leave bosses & Stage 4 _armor17 to their owners)
      if (e._boss || e._amini || e._armor17 || ![1, 2, 3, 7].includes(run.stage)) {
        return baseTankTick.apply(this, arguments);
      }

      const rk = typeof rosterKey === 'function' ? rosterKey(e.type) : e.type;
      // Preserve Stage 1's jungle tank controller (stage1_amplify_1031.js):
      // regular tanks are dual missile launchers (no MG), black/gray variant is rapid missile launcher.
      if (run.stage === 1 && /^s1tank(?:heavy|light|apc)(?:_b)?$/.test(rk)) {
        return baseTankTick.apply(this, arguments);
      }
      const isHeavy = /^s1tankheavy(?:_b)?$/.test(rk) || e.type === 's7tank';
      const isLightOrApc = /^s1tank(?:light|apc)/.test(rk);
      if (!isHeavy && !isLightOrApc) return baseTankTick.apply(this, arguments);

      const rank = rankIdx();
      const T = typeof targetShip === 'function' ? targetShip(e.x, e.y) : { x: 240, y: 420 };
      const topY = typeof viewTopY === 'function' ? viewTopY() : 0;
      const vh = typeof VH === 'number' ? VH : 512;
      const left = typeof camLeftX === 'function' ? camLeftX() : 0;
      const right = typeof camRightX === 'function' ? camRightX() : 480;

      const S = e._tc14 || (e._tc14 = {
        phase: 'roll',
        t: 0,
        cd: 0.75 + (TC14.serial++ % 3) * 0.25,
        round: 0,
        beat: 0,
        warm: 0.55,
      });
      S.t += dt;
      S.cd -= dt;
      S.beat -= dt;
      e.shoots = false;
      e.fk = null;

      // Always smoothly rotate turret toward live player!
      const wantAngle = Math.atan2(T.y - e.y, T.x - e.x);
      const curAngle = Number.isFinite(e._modAngle) ? e._modAngle : Math.PI / 2;
      if (S.phase !== 'fire') {
        const turnSpd = S.phase === 'aim' ? 4.4 : 2.8;
        e._modAngle = curAngle + clamp(angleDelta(curAngle, wantAngle), -dt * turnSpd, dt * turnSpd);
      }

      // Steer rolling direction purposefully toward the player instead of random wandering
      if (e._phase === 'shift' && (e._phT || 0) <= dt * 2) {
        if (e.pattern === 's1tank') e._gear = 1; // Advance south toward player along beach lane
        else pickPlayerTankHeading(e);
      }

      // Halt tank tracks while aiming or firing so the player clearly sees it stop, rotate turret & blast!
      if (S.phase === 'aim' || S.phase === 'fire') {
        e._phase = 'brake';
        e._phT = 0.5;
        e._spd = Math.max(0, (e._spd || 0) - dt * 160);
      }
      if (typeof tankMotionTick === 'function') tankMotionTick(e, dt, typeof TANK_SPD === 'number' ? TANK_SPD : 28);
      if (e._r30 && e._r30.turret && e._r30.turret.hp <= 0) return;

      const inView = e.y > topY + 26 && e.y < vh - 64 && e.x > left + 16 && e.x < right - 16 &&
                     (typeof eb11Ready !== 'function' || eb11Ready(e));

      if (S.phase === 'roll') {
        if (S.cd <= 0 && inView) {
          S.phase = 'aim';
          S.t = 0;
          S.warm = isHeavy ? [0.68, 0.60, 0.52, 0.46, 0.40][rank] : [0.46, 0.40, 0.36, 0.32, 0.28][rank];
          if (isHeavy && typeof Audio !== 'undefined' && Audio.SFX) Audio.SFX.bossWeaponCharge?.();
        }
      } else if (S.phase === 'aim') {
        if (!inView) { S.phase = 'roll'; S.cd = 0.5; return; }
        if (isHeavy && typeof combatWarningTick === 'function') combatWarningTick(e, 'tc14-missile', S.t, S.warm);
        const aligned = Math.abs(angleDelta(e._modAngle, wantAngle)) < 0.24;
        if (S.t >= S.warm && (aligned || S.t >= S.warm + 0.35)) {
          S.phase = 'fire';
          S.t = 0;
          S.round = 0;
          S.beat = 0;
        }
      } else if (S.phase === 'fire') {
        if (isHeavy) {
          // Rapid Tank Missile Blasts (3-4 staggered missiles along turret angle!)
          const shots = [3, 3, 4, 4, 4][rank];
          if (S.beat <= 0 && S.round < shots) {
            const side = S.round % 2 ? 1 : -1;
            const mz = (typeof s1aTankMuzzle === 'function' && run.stage === 1)
              ? s1aTankMuzzle(e, side)
              : (typeof modularTankMuzzle === 'function' ? modularTankMuzzle(e) : { x: e.x, y: e.y + 24, angle: e._modAngle });
            const aim = mz.angle ?? mz.aim ?? e._modAngle ?? Math.PI / 2;
            const b = eShootT(mz.x, mz.y, aim + side * 0.05, 3.15 + rank * 0.16, 's1jungleMissile', {
              owner: e, noMuzzle: true, silent: true, szMul: 1.12, w: 8, h: 24,
            });
            if (b && !b.dead && !b._ai27Held) {
              b.homing = true;
              b.turn = 0.022;
              b._shootable = true;
              b._weaponProof = false;
              b._s1aOwner = e;
              b._s1aMissile = true;
            }
            if (typeof s1aFlash === 'function' && run.stage === 1) {
              s1aFlash(e, { x: mz.x, y: mz.y, angle: aim }, 'rocket_muzzle', 50);
            } else if (typeof navalFlash === 'function') {
              navalFlash(null, { x: mz.x, y: mz.y, aim }, 0.95, typeof S1_MUZZLE_MILITARY !== 'undefined' ? S1_MUZZLE_MILITARY : null, { n: 6, hpx: 38, life: 0.15 });
            }
            if (typeof Audio !== 'undefined' && Audio.SFX) (Audio.SFX.enemyMissile || Audio.SFX.missile)?.();
            e._recoil = 0.16;
            S.round++;
            S.beat = 0.16;
          }
          if (S.round >= shots && S.beat <= 0) {
            S.phase = 'roll';
            S.t = 0;
            S.cd = [2.4, 2.0, 1.65, 1.35, 1.15][rank];
            e._phase = 'drive';
            e._phT = 1.8;
          }
        } else {
          // Light Tanks & APCs: Rapid Machine Gun Turret Bursts (5-7 fast rounds!)
          const shots = [5, 5, 6, 7, 7][rank];
          if (S.beat <= 0 && S.round < shots) {
            const mz = typeof modularTankMuzzle === 'function'
              ? modularTankMuzzle(e)
              : { x: e.x + Math.cos(e._modAngle) * 24, y: e.y + Math.sin(e._modAngle) * 24, aim: e._modAngle };
            const aim = mz.aim ?? e._modAngle ?? Math.PI / 2;
            const b = eShootT(mz.x, mz.y, aim + (S.round % 2 ? 0.035 : -0.035), 4.6 + rank * 0.22, 's1bullet', {
              owner: e, noMuzzle: true, silent: true,
            });
            if (b && !b.dead && !b._ai27Held) {
              b._s1aOwner = e;
              b._s1aSlug = true;
            }
            if (typeof s1aFlash === 'function' && run.stage === 1) {
              s1aFlash(e, { x: mz.x, y: mz.y, angle: aim }, 'muzzle', 34);
            } else if (typeof navalFlash === 'function') {
              navalFlash(null, { x: mz.x, y: mz.y, aim }, 0.80, typeof S1_MUZZLE_ROTARY !== 'undefined' ? S1_MUZZLE_ROTARY : null, { n: 6, hpx: 32, life: 0.12 });
            }
            if (S.round % 2 === 0 && typeof Audio !== 'undefined' && Audio.SFX) {
              (Audio.SFX.enemyMachineGunHeavy || Audio.SFX.enemyMachineGunLight)?.();
            }
            e._recoil = 0.08;
            S.round++;
            S.beat = 0.09;
          }
          if (S.round >= shots && S.beat <= 0) {
            S.phase = 'roll';
            S.t = 0;
            S.cd = [1.85, 1.55, 1.30, 1.05, 0.90][rank];
            e._phase = 'drive';
            e._phT = 1.6;
          }
        }
      }
    };
  }

  // ---------------------------------------------------------------------------
  // 4. STAGE 1 COASTLINE & STAGE 4 HIGHWAY TANK REINFORCEMENTS
  // ---------------------------------------------------------------------------
  function tickTankReinforcements() {
    if (!enabled() || state !== GS.PLAY || story || fb2Talk || bossActive || subBossActive || bossDefeated || stageEnding) return;
    const W = typeof worldWidth === 'function' ? worldWidth() : (typeof VW === 'number' ? VW : 480);

    if (run.stage === 1) {
      // Only spawn Stage 1 reinforcements once the camera is over land (coastline & inland)!
      const cfg = typeof _levelCfg === 'function' ? _levelCfg() : null;
      const H = (cfg && cfg.h) || 4800;
      const coastY = typeof S1_COAST_Y === 'number' ? S1_COAST_Y : 3384;
      const onLand = (H - (mapScroll || 0)) <= coastY + 40;
      if (!onLand) return;
      for (const w of TC14.s1Waves) {
        if (w.done || stageTimer < w.at) continue;
        w.done = true;
        for (const [type, fx, dy] of w.units) {
          spawnEnemy(type, W * fx, dy, {});
        }
      }
    } else if (run.stage === 4) {
      ensureOpeningNuclearBays();
      pinOpeningBayPositions();
      for (const w of TC14.s4Waves) {
        if (w.done || stageTimer < w.at) continue;
        w.done = true;
        for (const [type, fx, dy] of w.units) {
          spawnEnemy(type, W * fx, dy, {});
        }
      }
    }
  }

  if (typeof updatePlay === 'function') {
    const baseUpdate = updatePlay;
    updatePlay = function(dt) {
      const r = baseUpdate.apply(this, arguments);
      try { tickTankReinforcements(); } catch (_e) {}
      return r;
    };
  }

  window.BOF_TANK_COMBAT_1214 = TC14;
})();
