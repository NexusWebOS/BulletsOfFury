'use strict';
/* MLFX15: Stage 4 Nuclear Missile Authored Launch Flames, Billowing Silo Smoke,
   Slow Shaking Lift-Off -> Fast Afterburner Ascent -> Moving Ground Retinas ->
   Screaming Fast Crash-Down with Flames, Smoke Trail & Big Nuclear Explosion.
   Uses GPT-6.2 Sol Medium animated pixel-art strips (source-over blitting):
   - missile_flame_1215.png (12 frames @ 64x112, pivot [32, 2])
   - missile_smoke_1215.png (14 frames @ 96x96, pivot [48, 48])
   Set window.MLFX15_OFF = 1 to disable. */
(function () {
  const FX_DIR = 'assets/game/levels/stage_04/enemies/highway_missiles_1017/';
  const FLAME_KEY = 'hm17_flame_1215';
  const SMOKE_KEY = 'hm17_smoke_1215';
  const FLAME_FW = 64, FLAME_FH = 112, FLAME_N = 12, FLAME_PX = 32, FLAME_PY = 2;
  const SMOKE_FW = 96, SMOKE_FH = 96, SMOKE_N = 14, SMOKE_PX = 48, SMOKE_PY = 48;

  if (typeof XART !== 'undefined' && XART._src) {
    XART._src[FLAME_KEY] = FX_DIR + 'missile_flame_1215.png';
    XART._src[SMOKE_KEY] = FX_DIR + 'missile_smoke_1215.png';
  }

  const MLFX = {
    clouds: [], // detached billowing smoke rings/trails { x, y, vx, vy, t, dur, scale, frameStart, scrollAnchor }
    maxClouds: 48,
    serial: 0,
  };

  function enabled() {
    return !window.MLFX15_OFF && typeof run !== 'undefined' && run && run.stage === 4;
  }

  function warmFx() {
    if (typeof XART === 'undefined') return;
    XART.rdy(FLAME_KEY);
    XART.rdy(SMOKE_KEY);
  }

  function spawnSmokeCloud(x, y, opts) {
    if (MLFX.clouds.length >= MLFX.maxClouds) MLFX.clouds.shift();
    const o = opts || {};
    MLFX.clouds.push({
      x,
      y,
      vx: o.vx || 0,
      vy: o.vy || 0,
      t: 0,
      dur: o.dur || 1.05,
      scale: o.scale || 1.0,
      frameStart: o.frameStart || 0,
      anchorScroll: o.anchorToTerrain && typeof LA1007 !== 'undefined' ? (y - (LA1007.scroll || 0)) : null,
    });
  }

  function drawFlameFrame(x, y, frameIdx, angle, scale) {
    if (typeof XART === 'undefined' || !XART.rdy(FLAME_KEY)) return false;
    const im = XART.get(FLAME_KEY);
    const f = Math.max(0, Math.min(FLAME_N - 1, frameIdx | 0));
    const k = scale || 0.72;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(x), Math.round(y));
    if (angle) ctx.rotate(angle);
    ctx.drawImage(
      im,
      f * FLAME_FW, 0, FLAME_FW, FLAME_FH,
      -FLAME_PX * k, -FLAME_PY * k, FLAME_FW * k, FLAME_FH * k
    );
    ctx.restore();
    return true;
  }

  function drawSmokeFrame(x, y, frameIdx, scale) {
    if (typeof XART === 'undefined' || !XART.rdy(SMOKE_KEY)) return false;
    const im = XART.get(SMOKE_KEY);
    const f = Math.max(0, Math.min(SMOKE_N - 1, frameIdx | 0));
    const k = scale || 1.0;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(x), Math.round(y));
    ctx.drawImage(
      im,
      f * SMOKE_FW, 0, SMOKE_FW, SMOKE_FH,
      -SMOKE_PX * k, -SMOKE_PY * k, SMOKE_FW * k, SMOKE_FH * k
    );
    ctx.restore();
    return true;
  }

  // Reset clouds & warm art on stage begin
  if (typeof beginStage === 'function') {
    const baseBegin = beginStage;
    beginStage = function (n) {
      MLFX.clouds.length = 0;
      const r = baseBegin.apply(this, arguments);
      if (n === 4) warmFx();
      return r;
    };
  }

  // ---------------------------------------------------------------------------
  // 1. ENHANCED MISSILE LIFTOFF:
  //    Slow shaking ignition lift-off (~1.35s) -> fast full-throttle shoot-up!
  //    + anchored billowing silo smoke & ascent trail puffs.
  // ---------------------------------------------------------------------------
  if (typeof hm17Tick === 'function') {
    const baseHm17Tick = hm17Tick;
    hm17Tick = function (e, dt) {
      if (!enabled() || !e || !e._hm17 || e.dead || e._dyingT != null) {
        return baseHm17Tick.apply(this, arguments);
      }
      const A = e._hm17;
      if (A.phase === 'loaded') {
        const prevPhase = A.phase;
        baseHm17Tick.apply(this, arguments);
        if (prevPhase === 'loaded' && A.phase === 'boost') {
          // Just ignited! Start slow and shaking, anchor launch smoke at the circular silo pit!
          warmFx();
          const padY = A.anchor + (typeof LA1007 !== 'undefined' ? (LA1007.scroll || 0) : 0);
          A.velocity = 6;
          A.shakeX = 0;
          A.siloSmokeTimer = 0.42;
          A.trailTimer = 0.14;
          A.padX = e.x;
          A.padAnchor = A.anchor;
          A.boostStartY = e.y + 8; // undo instant 8px jump so lift-off begins smoothly from the pad
          e.y = A.boostStartY;
          spawnSmokeCloud(e.x, padY, { dur: 1.15, scale: 1.05, anchorToTerrain: true });
          if (typeof shake !== 'undefined') shake = Math.max(shake, 4.5);
        }
        return;
      }

      if (A.phase === 'boost') {
        if (e._frozen || e._mercuryLock > 0) return;
        A.t += dt;

        const slowDur = 1.35;
        const padY = (A.padAnchor != null ? A.padAnchor : A.anchor) + (typeof LA1007 !== 'undefined' ? (LA1007.scroll || 0) : 0);

        if (A.t < slowDur) {
          // STAGE A: Slow shaking lift-off straining off the launch pad!
          const p = A.t / slowDur; // 0..1
          A.velocity = 6 + 44 * (p * p);
          A.shakeX = Math.sin(A.t * 84 + A.id) * (3.0 - 1.4 * p);
          if (typeof shake !== 'undefined') shake = Math.max(shake, 2.0 * (1 - p * 0.4));

          // Periodic billowing silo smoke rings rolling out of the pit while it lifts slowly
          A.siloSmokeTimer = (A.siloSmokeTimer || 0) - dt;
          if (A.siloSmokeTimer <= 0) {
            A.siloSmokeTimer = 0.46;
            spawnSmokeCloud(e.x + (Math.random() - 0.5) * 6, padY + 2, {
              dur: 1.05,
              scale: 0.98 + p * 0.18,
              anchorToTerrain: true,
            });
          }
        } else {
          // STAGE B: Full afterburner — shoots up REALLY FAST!
          A.velocity = Math.min(760, A.velocity + 720 * dt);
          A.shakeX = Math.sin(A.t * 115 + A.id) * 0.9;

          // Trailing solid rocket exhaust smoke puffs peeling off behind the flame as it rockets upward
          A.trailTimer = (A.trailTimer || 0) - dt;
          if (A.trailTimer <= 0) {
            A.trailTimer = 0.04;
            if (typeof addTrail === 'function') {
              addTrail(e.x + (Math.random() - 0.5) * 6, e.y + 68, 'missile', 1.35);
              addTrail(e.x + (Math.random() - 0.5) * 10, e.y + 78, 'jet', 1.15);
            }
          }
        }

        e.y -= A.velocity * dt;
        const topY = typeof viewTopY === 'function' ? viewTopY() : 0;
        if (e.y + 70 < topY - 12 && typeof hm17Escape === 'function') {
          hm17Escape(e);
        }
        return;
      }

      return baseHm17Tick.apply(this, arguments);
    };
  }

  // ---------------------------------------------------------------------------
  // 2. MOVING GROUND RETINAS + FAST CRASH-DOWN + EXPLOSION SMOKE
  // ---------------------------------------------------------------------------
  function initMovingRetina(q) {
    if (q._mlfxInit) return;
    q._mlfxInit = true;
    q._mlfxSeed = (++MLFX.serial) * 1.73;
    q._mlfxLocked = false;
    q._mlfxTrailT = 0;
    q._mlfxFallDur = 0.62; // fast screaming crash-down duration
    q._mlfxLockTime = Math.max(0.85, q._mlfxFallDur + 0.25); // locks ~0.87s before impact
    q._mlfxVx = ((MLFX.serial % 2) ? 1 : -1) * 72;
    q._mlfxVy = 46;

    // Wrap onImpact to add dramatic billowing smoke ring burst + stronger shake
    const origImpact = q.onImpact;
    q.onImpact = function (g) {
      if (typeof origImpact === 'function') origImpact(g);
      // Big layered billowing smoke rings at impact point!
      spawnSmokeCloud(g.x, g.y, { dur: 1.25, scale: 1.55, frameStart: 0 });
      spawnSmokeCloud(g.x - 18, g.y + 10, { vx: -28, vy: 14, dur: 1.05, scale: 1.05, frameStart: 1 });
      spawnSmokeCloud(g.x + 18, g.y - 8, { vx: 28, vy: -12, dur: 1.05, scale: 1.05, frameStart: 1 });
      if (typeof shake !== 'undefined') shake = Math.max(shake, 18);
    };
  }

  function updateMovingRetinasAndClouds(dt) {
    if (!enabled()) return;
    const scrollNow = typeof LA1007 !== 'undefined' ? (LA1007.scroll || 0) : 0;

    // Update billowing smoke clouds
    for (let i = MLFX.clouds.length - 1; i >= 0; i--) {
      const c = MLFX.clouds[i];
      c.t += dt;
      if (c.anchorScroll != null) {
        c.y = c.anchorScroll + scrollNow;
      } else {
        c.x += c.vx * dt;
        c.y += c.vy * dt;
      }
      if (c.t >= c.dur) MLFX.clouds.splice(i, 1);
    }

    if (typeof groundTargetingFx === 'undefined') return;
    const left = typeof camLeftX === 'function' ? camLeftX() : 0;
    const right = typeof camRightX === 'function' ? camRightX() : 480;
    const topY = typeof viewTopY === 'function' ? viewTopY() : 0;
    const vh = typeof VH === 'number' ? VH : 512;

    for (const q of groundTargetingFx) {
      if (!q || !q._hm17Return || q.dead || q.impact) continue;
      initMovingRetina(q);

      const rem = (q.warn || 3.2) - (q.t || 0);
      const r = q.radius || 58;
      const minX = left + r + 14;
      const maxX = right - r - 14;
      const minY = topY + r + 58;
      const maxY = vh - r - 22;

      if (rem > q._mlfxLockTime) {
        // Actively move/sweep the ground retina around the screen hunting near the player!
        const T = typeof targetShip === 'function' ? targetShip(q.x, q.y) : { x: (left + right) / 2, y: vh * 0.65 };
        const weaveX = Math.sin(q.t * 3.1 + q._mlfxSeed) * 68;
        const weaveY = Math.cos(q.t * 2.4 + q._mlfxSeed * 0.7) * 44;
        const wantX = clamp(T.x + weaveX, minX, maxX);
        const wantY = clamp(T.y + weaveY, minY, maxY);
        const dx = wantX - q.x;
        const dy = wantY - q.y;
        const dist = Math.hypot(dx, dy) || 1;
        const spd = 148;
        const step = Math.min(dist, spd * dt);
        q.x = clamp(q.x + (dx / dist) * step, minX, maxX);
        q.y = clamp(q.y + (dy / dist) * step, minY, maxY);
      } else if (!q._mlfxLocked) {
        // Lock the retina in place right before the screaming crash-down!
        q._mlfxLocked = true;
        if (typeof Audio !== 'undefined' && Audio.SFX) Audio.SFX.alertDanger?.();
      }

      // During the screaming crash-down, stream thick solid rocket exhaust smoke behind the diving tail!
      const fall = q._mlfxFallDur;
      if (rem <= fall && rem > 0) {
        q._mlfxTrailT -= dt;
        if (q._mlfxTrailT <= 0) {
          q._mlfxTrailT = 0.025;
          const u = clamp((fall - rem) / fall, 0, 1);
          const a = typeof HM17_ART !== 'undefined' ? HM17_ART.missile : { pivot: [32, 86] };
          const k = 0.56;
          const cy = lerp(topY - 150, q.y - (a.pivot[1] - 4) * k, u * u * u);
          if (typeof addTrail === 'function') {
            addTrail(q.x + (Math.random() - 0.5) * 6, cy - 58, 'missile', 1.45);
            addTrail(q.x + (Math.random() - 0.5) * 10, cy - 68, 'jet', 1.25);
          }
        }
      }
    }
  }

  if (typeof updatePlay === 'function') {
    const baseUpdate = updatePlay;
    updatePlay = function (dt) {
      const r = baseUpdate.apply(this, arguments);
      if (state === GS.PLAY && !story && !fb2Talk) {
        try { updateMovingRetinasAndClouds(Math.min(0.1, Math.max(0, dt))); } catch (_e) {}
      }
      return r;
    };
  }

  // ---------------------------------------------------------------------------
  // 3. DRAW ANCHORED LAUNCH FLAMES ON BOOSTING MISSILES (replacing wm26Draw)
  // ---------------------------------------------------------------------------
  if (typeof drawEnemy === 'function') {
    const baseDrawEnemy = drawEnemy;
    drawEnemy = function (e) {
      if (!enabled() || !e || !e._hm17 || e.dead || e._dyingT != null) {
        return baseDrawEnemy.apply(this, arguments);
      }
      const A = e._hm17;
      if (A.phase !== 'boost') {
        return baseDrawEnemy.apply(this, arguments);
      }
      warmFx();
      const sx = A.shakeX || 0;
      const drawX = e.x + sx;
      const drawY = e.y;

      // Determine flame frame: 0..2 during initial 0.22s ignition, then seamless 3..11 loop!
      let flameIdx;
      if (A.t < 0.22) {
        flameIdx = Math.min(2, Math.floor((A.t / 0.22) * 3));
      } else {
        flameIdx = 3 + (Math.floor((A.t - 0.22) * 16) % 9);
      }

      // Scale flame up from compact ignition during slow liftoff to roaring torch during full-throttle shoot-up!
      const flameScale = A.t < 1.35
        ? lerp(0.56, 0.78, A.t / 1.35)
        : 0.90;

      // Draw anchored roaring flame RIGHT beneath the circular bottom of the missile!
      // Missile base sits at drawY + 62 (since h=192, pivotY=86, scale=0.64 -> bottom = (192-86)*0.64 = 67.8px)
      drawFlameFrame(drawX, drawY + 56, flameIdx, 0, flameScale);

      // Draw missile body itself with horizontal lift-off shake
      if (typeof hm17Blit === 'function') {
        hm17Blit('missile', drawX, drawY, e.flash);
      }
      e._drawW = 41;
      e._drawH = 123;
      return true;
    };
  }

  // ---------------------------------------------------------------------------
  // 4. DRAW BILLOWING SMOKE CLOUDS + MOVING RETINA + FAST CRASH-DOWN MISSILE
  //    WITH ANCHORED FLAMES & SMOKE TRAIL
  // ---------------------------------------------------------------------------
  if (typeof groundTargetingDraw === 'function') {
    const baseGroundDraw = groundTargetingDraw;
    groundTargetingDraw = function () {
      if (!enabled()) return baseGroundDraw.apply(this, arguments);

      // Draw detached smoke clouds (silo launch rings, ascent trails, crash trails, impact smoke)
      for (const c of MLFX.clouds) {
        const u = clamp(c.t / c.dur, 0, 1);
        const f = Math.min(SMOKE_N - 1, c.frameStart + Math.floor(u * (SMOKE_N - c.frameStart)));
        drawSmokeFrame(c.x, c.y, f, c.scale);
      }

      // Let non-hm17 ground targeting draw normally; handle hm17Return ourselves so we get
      // our authored fast crash-down flame + smoke + moving retina visuals!
      if (typeof groundTargetingFx === 'undefined') return baseGroundDraw.apply(this, arguments);
      const all = groundTargetingFx;
      const own = all.filter(q => q && q._hm17Return && !q.dead);
      groundTargetingFx = all.filter(q => !q || !q._hm17Return);
      let r;
      try {
        r = baseGroundDraw.apply(this, arguments);
      } finally {
        groundTargetingFx = all;
      }

      warmFx();
      const topY = typeof viewTopY === 'function' ? viewTopY() : 0;

      for (const q of own) {
        if (q.impact) continue;
        initMovingRetina(q);
        const progress = clamp((q.t || 0) / (q.warn || 3.2), 0, 1);
        const locked = !!q._mlfxLocked;

        // 1. Draw the moving / locked nuclear ground retina
        if (typeof XART !== 'undefined' && XART.rdy('s3thermo_nuclear_retina')) {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          const pulse = locked
            ? (0.72 + 0.28 * Math.abs(Math.sin(q.t * 24)))
            : (0.62 + 0.28 * Math.abs(Math.sin(q.t * 8)));
          ctx.globalAlpha = pulse;
          const tint = !locked ? '#85ec62' : (progress < 0.85 ? '#ffdc64' : '#ff4840');
          const img = (typeof xartTint === 'function' && xartTint('s3thermo_nuclear_retina', tint, 1))
            || XART.get('s3thermo_nuclear_retina');
          // Subtle rotation while hunting around the screen so movement reads unmistakably!
          ctx.translate(q.x, q.y);
          if (!locked) ctx.rotate(q.t * 1.4);
          ctx.drawImage(img, -q.radius, -q.radius, q.radius * 2, q.radius * 2);
          ctx.restore();
          if (typeof HM17 !== 'undefined' && HM17.draws) {
            HM17.draws.returnRetina = (HM17.draws.returnRetina || 0) + 1;
          }
        }

        // 2. Fast screaming crash-down missile with anchored upside-down roaring exhaust flame!
        const fall = q._mlfxFallDur || 0.62;
        const u = clamp((q.t - (q.warn - fall)) / fall, 0, 1);
        if (u <= 0) continue;

        const a = typeof HM17_ART !== 'undefined' ? HM17_ART.missile : { pivot: [32, 86] };
        const k = 0.56;
        // Steep cubic acceleration (u*u*u) so it slams down REALLY FAST!
        const cy = lerp(topY - 150, q.y - (a.pivot[1] - 4) * k, u * u * u);
        const flameIdx = 3 + (Math.floor(q.t * 20) % 9);

        // Draw anchored roaring exhaust flame rotated 180° (Math.PI) blazing straight UP behind the diving tail!
        drawFlameFrame(q.x, cy - 48, flameIdx, Math.PI, 0.84);

        // Draw diving nose-down missile
        if (typeof hm17Blit === 'function') {
          hm17Blit('missile', q.x, cy, 0, Math.PI, k);
        }
      }
      return r;
    };
  }

  window.BOF_MISSILE_LAUNCH_FX_1215 = MLFX;
})();
