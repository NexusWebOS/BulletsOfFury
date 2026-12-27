'use strict';
/* ============================================================================
   BULLETS OF FURY — GLOBAL ANTI-CLUTTER & BOSS ARENA HANDOFF DIRECTOR (1221)
   Solves pacifist / god-mode / barrel-roll-dodge screen clutter & boss-entry
   breakage across ALL 9 STAGES without touching game.js or boss internals:

   1. Finite Field Lifetime: every non-boss airborne enemy disengages cleanly
      (tactical peel-off retreat off-screen) after a bounded stay (13s fast,
      19s heavy) so skipped waves never pile up forever.
   2. Active Field Population Cap: max 14 active non-boss airborne enemies
      (oldest excess smoothly peel off & retreat; hard overflow cap at 18).
   3. Clean Miniboss & Boss Arena Handoff (warnT > 0, spawnSubBoss, spawnBoss):
      - Immediately silences & retreats all regular field mobs off-screen.
      - Cancels stray regular-mob ground retinas so they never fire mid-intro.
      - Hard-clears any stubborn regular stragglers once the boss/miniboss
        spawns (0 score/drop spam), while preserving ALL bosses, minibosses,
        and legitimate boss-owned adds/escorts.
   4. Bullet Safety Ceiling: keeps eBullets bounded (<= 180) during extreme
      pacifist/god-mode dodging so FPS and boss state machines never break.
   Kill switch: window.BOF_AC1221_OFF = 1
   ============================================================================ */
(function () {
  if (typeof window === 'undefined' || window.__BOF_ANTI_CLUTTER_1221) return;

  const MAX_AIR_SOFT = 14;
  const MAX_AIR_HARD = 18;
  const MAX_GROUND_SOFT = 10;
  const MAX_BOSS_ADDS = 8;
  const MAX_EBULLETS = 180;

  const HEAVY_RE = /carrier|station|frigate|cruc|disc|minelayer|miner|basalt|gravity|satellite|corvette|dread|bomber|harrier|tank|turret|maw|pod|snake/i;
  const GROUND_RE = /tank|turret|truck|apc|boat|corvette|maw|pod|barrel|hut|tent|silo|missile17|vat|valve|pylon|hive|cyst/i;

  const AC = {
    stats: {
      retreatsOrdered: 0,
      overflowBlocked: 0,
      arenaClears: 0,
      bulletsTrimmed: 0,
    },
    wasBossGate: false,
    gateTime: 0,
    base: {
      spawnEnemy: typeof spawnEnemy === 'function' ? spawnEnemy : null,
      spawnBoss: typeof spawnBoss === 'function' ? spawnBoss : null,
      spawnSubBoss: typeof spawnSubBoss === 'function' ? spawnSubBoss : null,
      updatePlay: typeof updatePlay === 'function' ? updatePlay : null,
      beginStage: typeof beginStage === 'function' ? beginStage : null,
    },
  };

  function enabled() {
    return !window.BOF_AC1221_OFF && typeof run !== 'undefined' && run && run.stage >= 1 && run.stage <= 9;
  }

  function isBossOrSubActive() {
    return !!(
      (typeof bossActive !== 'undefined' && bossActive) ||
      (typeof subBossActive !== 'undefined' && subBossActive)
    );
  }

  function isBossWarning() {
    return typeof warnT === 'number' && warnT > 0;
  }

  function isProtectedUnit(e) {
    if (!e) return true;
    if (e._boss || e.boss || e._mini || e._amini || e._ac1221BossOwned) return true;
    if (typeof boss !== 'undefined' && e === boss) return true;
    if (typeof subBoss !== 'undefined' && e === subBoss) return true;
    if (e._bossAdd || e._bossPart || e._s4Harrier || e._whv || e._s6Nightwing || e._s6Harrier || e._thPart) return true;
    if (e._rival || e.type === 'rival') return true;
    return false;
  }

  function isGroundUnit(e) {
    if (!e) return false;
    return !!(
      e.ground || e.prop || e._prop || e._modTurret || e._v31Turret ||
      e._hm17 || e._armor17 || e._crt14 || e._s3Tank || e._s4Tank || e._s7Tank ||
      GROUND_RE.test(e.type || '')
    );
  }

  function maxLifetimeFor(e) {
    if (isGroundUnit(e)) return 24.0;
    if (HEAVY_RE.test(e.type || '')) return 19.0;
    return 13.0;
  }

  function silenceUnit(e) {
    e.shoots = false;
    e.armed = false;
    e.fk = null;
    e.fireCd = 999;
    if (e._s1aFlight) e._s1aFlight.volleys = 99;
    if (e._v31) { e._v31.cd = 999; e._v31.beams = []; e._v31.heavy = null; }
    if (e._s5o) e._s5o.cd = 999;
    if (e._modTurret) e._modTurret.mode = 'wait';
  }

  function orderRetreat(e, urgent) {
    if (!e || e.dead || e._dyingT != null || isProtectedUnit(e)) return;
    silenceUnit(e);
    if (e._ac1221Retreat) {
      if (urgent) e._ac1221Retreat.urgent = true;
      return;
    }
    const L = typeof camLeftX === 'function' ? camLeftX() : 0;
    const R = typeof camRightX === 'function' ? camRightX() : (typeof VW === 'number' ? VW : 480);
    const cx = (L + R) * 0.5;
    const ground = isGroundUnit(e);
    const side = e.x < cx ? -1 : 1;
    e._ac1221Retreat = {
      t: 0,
      side,
      ground,
      urgent: !!urgent,
      vx: ground ? 0 : side * (urgent ? 310 : 230),
      vy: ground ? (urgent ? 240 : 140) : (urgent ? -240 : -155),
    };
    e._noHit = !!urgent;
    AC.stats.retreatsOrdered++;
  }

  function stepRetreatingEnemy(e, dt) {
    const R = e._ac1221Retreat;
    if (!R || e.dead || e._dyingT != null) return;
    R.t += dt;
    silenceUnit(e);

    // Override position cleanly after stage scripts so custom controllers cannot pull it back in!
    const accel = R.urgent ? 1.55 : 1.25;
    const spdScale = 1 + Math.min(1.2, R.t * accel);
    e.x += R.vx * spdScale * dt;
    e.y += R.vy * spdScale * dt;
    e.vx = (R.vx * spdScale) / 60;
    e.vy = (R.vy * spdScale) / 60;

    // Align nose/heading with retreat vector for smooth visual peel-off
    if (!R.ground) {
      const head = Math.atan2(R.vy, R.vx);
      if (e._s1aFlight) e._s1aFlight.head = head;
      if (e._v31) e._v31.head = head;
      if (e._s5o) e._s5o.head = head;
      if (e._vp12 && e._vp12.q) e._vp12.q.head = head;
    }

    const L = typeof camLeftX === 'function' ? camLeftX() : 0;
    const Ri = typeof camRightX === 'function' ? camRightX() : (typeof VW === 'number' ? VW : 480);
    const topY = typeof viewTopY === 'function' ? viewTopY() : 0;
    const vh = typeof VH === 'number' ? VH : 512;
    const pad = Math.max(64, (e.w || 40), (e.h || 40));

    const offScreen = (e.x < L - pad) || (e.x > Ri + pad) || (e.y < topY - pad) || (e.y > vh + pad);
    const timedOut = R.urgent ? (R.t >= 1.6) : (R.t >= 2.6);

    if (offScreen || timedOut) {
      e.dead = true;
      e.dropOk = false;
      e.score = 0;
      AC.stats.arenaClears++;
    }
  }

  function purgeArenaForBoss(hardClear) {
    if (typeof enemies === 'undefined' || !Array.isArray(enemies)) return;
    for (const e of enemies) {
      if (!e || e.dead || e._dyingT != null || isProtectedUnit(e)) continue;
      if (hardClear) {
        silenceUnit(e);
        e.dead = true;
        e.dropOk = false;
        e.score = 0;
        AC.stats.arenaClears++;
      } else {
        orderRetreat(e, true);
      }
    }
    // Cancel lingering regular-mob ground targeting retinas (keep boss/subBoss retinas!)
    if (typeof groundTargetingFx !== 'undefined' && Array.isArray(groundTargetingFx)) {
      for (const q of groundTargetingFx) {
        if (!q || q.dead || q.impact) continue;
        const own = q.owner;
        const bossOwned = own && (own === (typeof boss !== 'undefined' ? boss : null) ||
          own === (typeof subBoss !== 'undefined' ? subBoss : null) || own._boss || own._mini);
        if (!bossOwned) q.dead = true;
      }
    }
    // On hard boss/miniboss spawn, clear stray regular-mob bullets so the boss intro is crisp & fair
    if (hardClear && typeof eBullets !== 'undefined' && Array.isArray(eBullets)) {
      for (const b of eBullets) {
        if (!b || b.dead) continue;
        const own = b.owner;
        const bossOwned = own && (own === (typeof boss !== 'undefined' ? boss : null) ||
          own === (typeof subBoss !== 'undefined' ? subBoss : null) || own._boss || own._mini);
        if (!bossOwned) b.dead = true;
      }
    }
  }

  function tickAntiClutter(dt) {
    if (!enabled() || state !== GS.PLAY || story || fb2Talk) return;
    if (typeof enemies === 'undefined' || !Array.isArray(enemies)) return;

    const bossGate = isBossWarning() || isBossOrSubActive();
    if (bossGate) {
      if (!AC.wasBossGate) {
        AC.wasBossGate = true;
        AC.gateTime = 0;
        purgeArenaForBoss(false);
      }
      AC.gateTime += dt;
      // Order any stray non-protected field enemies to urgently retreat; hard-clear after 1.6s
      for (const e of enemies) {
        if (!e || e.dead || e._dyingT != null || isProtectedUnit(e)) continue;
        if (!e._ac1221Retreat) orderRetreat(e, true);
        stepRetreatingEnemy(e, dt);
      }
    } else {
      AC.wasBossGate = false;
      AC.gateTime = 0;

      const air = [];
      const ground = [];
      for (const e of enemies) {
        if (!e || e.dead || e._dyingT != null || isProtectedUnit(e)) continue;
        if (e._ac1221Retreat) {
          stepRetreatingEnemy(e, dt);
          continue;
        }
        e._ac1221Age = (e._ac1221Age || 0) + dt;
        if (e._ac1221Age >= maxLifetimeFor(e)) {
          orderRetreat(e, false);
          stepRetreatingEnemy(e, dt);
          continue;
        }
        if (isGroundUnit(e)) ground.push(e);
        else air.push(e);
      }

      // Enforce smooth airborne population cap: oldest excess peel off & retreat!
      if (air.length > MAX_AIR_SOFT) {
        air.sort((a, b) => (b._ac1221Age || 0) - (a._ac1221Age || 0));
        const excess = air.length - MAX_AIR_SOFT;
        for (let i = 0; i < excess; i++) {
          orderRetreat(air[i], false);
        }
      }
      // Enforce ground cap so skipped ground convoys/props never pile up endlessly
      if (ground.length > MAX_GROUND_SOFT) {
        ground.sort((a, b) => (b._ac1221Age || 0) - (a._ac1221Age || 0));
        const excess = ground.length - MAX_GROUND_SOFT;
        for (let i = 0; i < excess; i++) {
          orderRetreat(ground[i], false);
        }
      }
    }

    // Bullet ceiling guard during extreme pacifist/god-mode runs
    if (typeof eBullets !== 'undefined' && Array.isArray(eBullets) && eBullets.length > MAX_EBULLETS) {
      const trim = eBullets.length - MAX_EBULLETS;
      eBullets.splice(0, trim);
      AC.stats.bulletsTrimmed += trim;
    }
  }

  // ---------------------------------------------------------------------------
  // HOOKS: spawnEnemy, spawnSubBoss, spawnBoss, updatePlay, beginStage
  // ---------------------------------------------------------------------------
  if (AC.base.spawnEnemy) {
    spawnEnemy = function (type, x, y, options) {
      if (enabled() && typeof state !== 'undefined' && state === GS.PLAY) {
        const opts = options || {};
        const bossIntent = !!(opts._bossAdd || opts._bossPart || opts._s4Harrier || opts._whv ||
          opts._s6Nightwing || opts._s6Harrier || opts._thPart || opts._boss || opts._mini);

        // During boss/miniboss warning siren, block stray regular wave spawns
        if (isBossWarning() && !bossIntent) {
          AC.stats.overflowBlocked++;
          return null;
        }

        // During active boss/miniboss fight, allow boss-owned adds (up to MAX_BOSS_ADDS) & tag them
        if (isBossOrSubActive()) {
          let bossAdds = 0;
          if (typeof enemies !== 'undefined' && Array.isArray(enemies)) {
            for (const q of enemies) if (q && !q.dead && q._ac1221BossOwned) bossAdds++;
          }
          if (bossAdds >= MAX_BOSS_ADDS && !bossIntent) {
            AC.stats.overflowBlocked++;
            return null;
          }
          const e = AC.base.spawnEnemy.apply(this, arguments);
          if (e) e._ac1221BossOwned = true;
          return e;
        }

        // Normal stage play: hard overflow cap prevents 30-50 enemy runaway clutter!
        if (!bossIntent && !GROUND_RE.test(type || '') && typeof enemies !== 'undefined' && Array.isArray(enemies)) {
          let liveAir = 0;
          for (const q of enemies) {
            if (q && !q.dead && q._dyingT == null && !q._ac1221Retreat && !isProtectedUnit(q) && !isGroundUnit(q)) {
              liveAir++;
            }
          }
          if (liveAir >= MAX_AIR_HARD) {
            AC.stats.overflowBlocked++;
            return null;
          }
        }
      }
      const e = AC.base.spawnEnemy.apply(this, arguments);
      if (e) e._ac1221Age = 0;
      return e;
    };
  }

  if (AC.base.spawnSubBoss) {
    spawnSubBoss = function () {
      if (enabled()) purgeArenaForBoss(true);
      return AC.base.spawnSubBoss.apply(this, arguments);
    };
  }

  if (AC.base.spawnBoss) {
    spawnBoss = function () {
      if (enabled()) purgeArenaForBoss(true);
      return AC.base.spawnBoss.apply(this, arguments);
    };
  }

  if (AC.base.beginStage) {
    beginStage = function () {
      AC.wasBossGate = false;
      AC.gateTime = 0;
      return AC.base.beginStage.apply(this, arguments);
    };
  }

  if (AC.base.updatePlay) {
    updatePlay = function (dt) {
      const r = AC.base.updatePlay.apply(this, arguments);
      try {
        tickAntiClutter(Math.min(0.1, Math.max(0, dt || 0)));
      } catch (_e) {}
      return r;
    };
  }

  window.__BOF_ANTI_CLUTTER_1221 = AC;
})();
