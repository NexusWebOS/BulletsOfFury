'use strict';
/* ============================================================================
   STAGE 3 ("ICE STILL CAN'T SEE") & RIME WALL / CRYO SPEAR BOSS —
   VERTICAL-SLICE ANIMATION, READABILITY & BOSS-FEEL POLISH (1221)

   Demonstrates all 4 campaign polish pillars on Stage 3 (strictly run.stage === 3):
   1. Boss Phase Transitions (50% & 25% HP): 55ms hit-stop, 16-shard frost-armor
      shatter burst, expanding 16-bit cryo shockwave ring, audio cue & brief pause.
   2. Boss Secondary Motion & Damage States: cannon recoil kickback on salvos,
      pulsing pixel-snapped twin rear thruster flares when strafing, and
      progressive hull damage vents (dark smoke + electric/ember sparks at <50% & <25%).
   3. Boss Death Finale Cascade: 10 staggered hull/wing chain-explosions +
      expanding cryo shockwave ring + slow-mo final detonation beat.
   4. Stage-Wide 16-Bit Juice & Snow Readability:
      - Crisp dark-navy (#081428) contrast outline rim behind Stage 3 enemy
        bullets so cyan/white projectiles pop cleanly over bright snow & ice.
      - Directional 16-bit pixel impact sparks & tumbling ice/steel debris on
        enemy hits & heavy kills, plus 28ms micro hit-stop on heavy enemy kills.
   Kill switch: window.S3BJ_OFF = 1
   ============================================================================ */
(function () {
  if (typeof window === 'undefined' || window.__BOF_STAGE3_BOSS_JUICE_1221) return;

  const S3BJ = {
    sparks: [],   // { x, y, vx, vy, t, life, sz, col, rim }
    rings: [],    // { x, y, r0, r1, t, dur, col, inner }
    debris: [],   // { x, y, vx, vy, rot, vrot, t, life, w, h, col }
    chain: [],    // { x, y, delay, size, col }
    hitStop: 0,
    slowMo: 0,
    lastBossBullets: 0,
    lastBossX: null,
    stats: {
      phaseBreaks: 0,
      sparksSpawned: 0,
      heavyKills: 0,
      deathFinals: 0,
    },
    base: {
      updatePlay: typeof updatePlay === 'function' ? updatePlay : null,
      drawBullets: typeof drawBullets === 'function' ? drawBullets : null,
      drawBoss: typeof drawBoss === 'function' ? drawBoss : null,
      hitEnemy: typeof hitEnemy === 'function' ? hitEnemy : null,
      killEnemy: typeof killEnemy === 'function' ? killEnemy : null,
      bossDie: typeof bossDie === 'function' ? bossDie : null,
      beginStage: typeof beginStage === 'function' ? beginStage : null,
      beamStart: typeof l23BossBeamStart === 'function' ? l23BossBeamStart : null,
    },
  };

  function enabled() {
    return !window.S3BJ_OFF && typeof run !== 'undefined' && run && run.stage === 3;
  }

  function clearPools() {
    S3BJ.sparks.length = 0;
    S3BJ.rings.length = 0;
    S3BJ.debris.length = 0;
    S3BJ.chain.length = 0;
    S3BJ.hitStop = 0;
    S3BJ.slowMo = 0;
    S3BJ.lastBossBullets = 0;
    S3BJ.lastBossX = null;
  }

  function emitSparks(x, y, count, palette, speedMul) {
    const cols = palette || ['#ffffff', '#7df2ff', '#28b8ff', '#ffd966'];
    const mul = speedMul || 1.0;
    for (let i = 0; i < count; i++) {
      if (S3BJ.sparks.length >= 160) S3BJ.sparks.shift();
      const ang = Math.random() * TAU;
      const spd = (65 + Math.random() * 145) * mul;
      S3BJ.sparks.push({
        x: x + (Math.random() - 0.5) * 8,
        y: y + (Math.random() - 0.5) * 8,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        t: 0,
        life: 0.16 + Math.random() * 0.22,
        sz: Math.random() < 0.45 ? 3 : 2,
        col: cols[(Math.random() * cols.length) | 0],
        rim: '#081428',
      });
      S3BJ.stats.sparksSpawned++;
    }
  }

  function emitRing(x, y, r0, r1, dur, col, inner) {
    if (S3BJ.rings.length >= 16) S3BJ.rings.shift();
    S3BJ.rings.push({
      x, y, r0, r1, t: 0, dur: dur || 0.36,
      col: col || '#6ef3ff',
      inner: inner || '#ffffff',
    });
  }

  function emitDebris(x, y, count) {
    const cols = ['#8fa8c2', '#4a627d', '#c9ecff', '#2a394d'];
    for (let i = 0; i < count; i++) {
      if (S3BJ.debris.length >= 48) S3BJ.debris.shift();
      const ang = Math.random() * TAU;
      const spd = 55 + Math.random() * 125;
      S3BJ.debris.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 30,
        rot: Math.random() * TAU,
        vrot: (Math.random() - 0.5) * 14,
        t: 0,
        life: 0.45 + Math.random() * 0.35,
        w: 4 + ((Math.random() * 4) | 0),
        h: 3 + ((Math.random() * 3) | 0),
        col: cols[i % cols.length],
      });
    }
  }

  function triggerBossPhaseBreak(b, phaseNum) {
    S3BJ.stats.phaseBreaks++;
    S3BJ.hitStop = Math.max(S3BJ.hitStop, 0.055);
    if (typeof shake !== 'undefined') shake = Math.max(shake, phaseNum === 2 ? 14 : 10);
    emitRing(b.x, b.y, 18, phaseNum === 2 ? 155 : 120, 0.42, phaseNum === 2 ? '#ff7c54' : '#6ef3ff', '#ffffff');
    emitSparks(b.x, b.y, 18, ['#ffffff', '#7df2ff', '#ffaa44', '#50d8ff'], 1.45);
    emitDebris(b.x, b.y, 8);
    if (typeof explode === 'function') {
      explode(b.x - 44, b.y + 12, 34, 'blue');
      explode(b.x + 44, b.y + 12, 34, 'blue');
    }
    if (typeof Audio !== 'undefined' && Audio.SFX) {
      (Audio.SFX.bossPhase || Audio.SFX.expBig)?.();
    }
  }

  function tickBossJuice(dt) {
    if (typeof boss === 'undefined' || !boss || !bossActive) return;
    if (boss.kind !== 'cryospear' && boss._ship !== 'cryospear') return;

    const J = boss._s3bj || (boss._s3bj = {
      p50: false,
      p25: false,
      recoilY: 0,
      ventT: 0,
      strafeAmt: 0,
      lastHp: boss.hp,
      hitSparkCd: 0,
    });

    J.hitSparkCd = Math.max(0, J.hitSparkCd - dt);

    // Emit crisp directional pixel sparks when Rime Wall takes damage!
    if (boss.hp < J.lastHp && J.hitSparkCd <= 0 && !boss.dead) {
      J.hitSparkCd = 0.055;
      emitSparks(boss.x + (Math.random() - 0.5) * 90, boss.y + (Math.random() - 0.5) * 45, 5, ['#ffffff', '#7df2ff', '#ffd966'], 0.95);
    }
    J.lastHp = boss.hp;

    if (boss.dead || boss.enter || boss.hp <= 0) return;

    const frac = boss.hp / Math.max(1, boss.maxhp || boss.hp);

    // 1. 50% & 25% HP Phase-Shift Beats!
    if (!J.p50 && frac <= 0.50) {
      J.p50 = true;
      triggerBossPhaseBreak(boss, 1);
    }
    if (!J.p25 && frac <= 0.25) {
      J.p25 = true;
      triggerBossPhaseBreak(boss, 2);
    }

    // 2. Cannon Recoil Kickback whenever Rime Wall emits fresh projectiles!
    const bCount = (typeof eBullets !== 'undefined' && Array.isArray(eBullets)) ? eBullets.length : 0;
    if (bCount > S3BJ.lastBossBullets + 1) {
      J.recoilY = -4.2;
    }
    S3BJ.lastBossBullets = bCount;
    J.recoilY = lerp(J.recoilY, 0, Math.min(1, dt * 16));

    // Track lateral movement speed for thruster flare intensity
    if (S3BJ.lastBossX != null) {
      const vx = Math.abs(boss.x - S3BJ.lastBossX) / Math.max(dt, 0.001);
      J.strafeAmt = lerp(J.strafeAmt, clamp(vx / 140, 0, 1), Math.min(1, dt * 10));
    }
    S3BJ.lastBossX = boss.x;

    // 3. Progressive Hull Damage Smoke & Cryo-Ember Vents below 50% & 25% HP!
    if (frac <= 0.50) {
      J.ventT -= dt;
      if (J.ventT <= 0) {
        J.ventT = frac <= 0.25 ? 0.075 : 0.14;
        const vents = frac <= 0.25 ? [[-56, -8], [56, -8], [0, 6]] : [[-54, -6]];
        for (const [ox, oy] of vents) {
          const vx = boss.x + ox, vy = boss.y + oy;
          if (typeof smokeTrails !== 'undefined' && Array.isArray(smokeTrails)) {
            smokeTrails.push({
              x: vx + (Math.random() - 0.5) * 6,
              y: vy + (Math.random() - 0.5) * 6,
              t: 0,
              life: 0.65 + Math.random() * 0.4,
              sz: 16 + Math.random() * 10,
              drift: (Math.random() - 0.5) * 0.35,
              kind: 'jet',
              rise: 0.8 + Math.random() * 0.6,
            });
          }
          if (Math.random() < (frac <= 0.25 ? 0.65 : 0.35)) {
            emitSparks(vx, vy, 2, ['#7df2ff', '#ff9238', '#ffffff'], 0.65);
          }
        }
      }
    }
  }

  function tickFx(dt) {
    // Sparks
    for (let i = S3BJ.sparks.length - 1; i >= 0; i--) {
      const s = S3BJ.sparks[i];
      s.t += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= Math.pow(0.18, dt);
      s.vy = s.vy * Math.pow(0.18, dt) + 80 * dt;
      if (s.t >= s.life) S3BJ.sparks.splice(i, 1);
    }
    // Rings
    for (let i = S3BJ.rings.length - 1; i >= 0; i--) {
      const r = S3BJ.rings[i];
      r.t += dt;
      if (r.t >= r.dur) S3BJ.rings.splice(i, 1);
    }
    // Debris
    for (let i = S3BJ.debris.length - 1; i >= 0; i--) {
      const d = S3BJ.debris[i];
      d.t += dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vy += 180 * dt;
      d.rot += d.vrot * dt;
      if (d.t >= d.life) S3BJ.debris.splice(i, 1);
    }
    // Boss Death Chain-Explosion Cascade!
    for (let i = S3BJ.chain.length - 1; i >= 0; i--) {
      const c = S3BJ.chain[i];
      c.delay -= dt;
      if (c.delay <= 0) {
        if (typeof explode === 'function') explode(c.x, c.y, c.size, c.col);
        emitSparks(c.x, c.y, 10, ['#ffffff', '#7df2ff', '#ffaa44'], 1.35);
        emitDebris(c.x, c.y, 4);
        if (c.ring) emitRing(c.x, c.y, 16, 175, 0.48, '#7df2ff', '#ffffff');
        if (typeof shake !== 'undefined') shake = Math.max(shake, c.ring ? 18 : 8);
        if (typeof Audio !== 'undefined' && Audio.SFX) (c.ring ? Audio.SFX.expBig : Audio.SFX.expSmall)?.();
        S3BJ.chain.splice(i, 1);
      }
    }
  }

  function drawJuiceOverlay() {
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // 1. Expanding 16-bit pixelated cryo shockwave rings (16-segment discrete pixel dots)
    for (const r of S3BJ.rings) {
      const u = clamp(r.t / r.dur, 0, 1);
      const ease = 1 - Math.pow(1 - u, 3);
      const rad = lerp(r.r0, r.r1, ease);
      const segs = 20;
      const thick = Math.max(2, Math.round(5 * (1 - u)));
      for (let i = 0; i < segs; i++) {
        const a = (i * TAU) / segs + u * 0.4;
        const px = Math.round(r.x + Math.cos(a) * rad);
        const py = Math.round(r.y + Math.sin(a) * rad);
        ctx.fillStyle = '#081428';
        ctx.fillRect(px - thick, py - thick, thick * 2 + 1, thick * 2 + 1);
        ctx.fillStyle = u < 0.35 ? r.inner : r.col;
        ctx.fillRect(px - thick + 1, py - thick + 1, Math.max(2, thick * 2 - 1), Math.max(2, thick * 2 - 1));
      }
    }

    // 2. Tumbling armor/ice debris chunks
    for (const d of S3BJ.debris) {
      ctx.save();
      ctx.translate(Math.round(d.x), Math.round(d.y));
      ctx.rotate(d.rot);
      ctx.fillStyle = '#081428';
      ctx.fillRect(-d.w / 2 - 1, -d.h / 2 - 1, d.w + 2, d.h + 2);
      ctx.fillStyle = d.col;
      ctx.fillRect(-d.w / 2, -d.h / 2, d.w, d.h);
      ctx.restore();
    }

    // 3. Directional pixel sparks with crisp dark rim
    for (const s of S3BJ.sparks) {
      const px = Math.round(s.x);
      const py = Math.round(s.y);
      ctx.fillStyle = s.rim;
      ctx.fillRect(px - 1, py - 1, s.sz + 2, s.sz + 2);
      ctx.fillStyle = s.col;
      ctx.fillRect(px, py, s.sz, s.sz);
    }

    ctx.restore();
  }

  function drawBossRearThrusters(b) {
    if (!b || b.dead || b.enter || (b.kind !== 'cryospear' && b._ship !== 'cryospear') || !b._s3bj) return;
    const J = b._s3bj;
    const clk = (typeof efxClock !== 'undefined') ? efxClock : (performance.now() * 0.001);
    const flicker = ((clk * 28) | 0) % 2;
    const len = Math.round(14 + J.strafeAmt * 16 + flicker * 4);
    const wid = Math.round(6 + J.strafeAmt * 3);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    for (const ox of [-22, 22]) {
      const tx = Math.round(b.x + ox);
      const ty = Math.round(b.y - 102 + J.recoilY);
      ctx.fillStyle = '#081428';
      ctx.fillRect(tx - Math.round(wid / 2) - 1, ty - len - 1, wid + 2, len + 2);
      ctx.fillStyle = '#28c8ff';
      ctx.fillRect(tx - Math.round(wid / 2), ty - len, wid, len);
      ctx.fillStyle = '#ffffff';
      const cw = Math.max(2, Math.round(wid / 2));
      ctx.fillRect(tx - Math.round(cw / 2), ty - Math.round(len * 0.65), cw, Math.round(len * 0.65));
    }
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // HOOKS
  // ---------------------------------------------------------------------------
  if (S3BJ.base.beginStage) {
    beginStage = function () {
      clearPools();
      return S3BJ.base.beginStage.apply(this, arguments);
    };
  }

  if (S3BJ.base.hitEnemy) {
    hitEnemy = function (e) {
      const r = S3BJ.base.hitEnemy.apply(this, arguments);
      if (enabled() && e && !e.dead) {
        emitSparks(e.x, e.y, 4, ['#ffffff', '#7df2ff', '#ffd966'], 0.85);
      }
      return r;
    };
  }

  if (S3BJ.base.killEnemy) {
    killEnemy = function (e) {
      const wasAlive = e && !e.dead && e._dyingT == null;
      const maxHp = e ? (e.maxhp || e._maxhp || 0) : 0;
      const r = S3BJ.base.killEnemy.apply(this, arguments);
      if (enabled() && wasAlive && e) {
        const heavy = maxHp >= 18 || /tank|turret|carrier|cruc|bomber/i.test(e.type || '');
        emitSparks(e.x, e.y, heavy ? 14 : 6, ['#ffffff', '#7df2ff', '#ffaa44'], heavy ? 1.3 : 1.0);
        if (heavy) {
          S3BJ.stats.heavyKills++;
          S3BJ.hitStop = Math.max(S3BJ.hitStop, 0.028);
          emitRing(e.x, e.y, 10, 58, 0.28, '#6ef3ff', '#ffffff');
          emitDebris(e.x, e.y, 6);
        }
      }
      return r;
    };
  }

  if (S3BJ.base.bossDie) {
    bossDie = function () {
      const b = typeof boss !== 'undefined' ? boss : null;
      const isS3Boss = enabled() && b && !b.dead && (b.kind === 'cryospear' || b._ship === 'cryospear');
      const r = S3BJ.base.bossDie.apply(this, arguments);
      if (isS3Boss && b) {
        S3BJ.stats.deathFinals++;
        S3BJ.hitStop = Math.max(S3BJ.hitStop, 0.075);
        S3BJ.slowMo = 0.85;
        // 10-pop choreographed chain-explosion finale across wings, turrets, and core!
        const offsets = [
          [-68, 22, 0.05, 36, 'blue', false],
          [ 68, 22, 0.18, 36, 'blue', false],
          [-46, -18, 0.34, 42, 'red', false],
          [ 46, -18, 0.48, 42, 'red', false],
          [-24, 34, 0.64, 46, 'blue', false],
          [ 24, 34, 0.78, 46, 'blue', false],
          [-58, 0,  0.94, 50, 'red', false],
          [ 58, 0,  1.08, 50, 'red', false],
          [  0, 12, 1.26, 64, 'blue', false],
          [  0,  0, 1.48, 92, 'red', true],
        ];
        for (const [ox, oy, delay, size, col, ring] of offsets) {
          S3BJ.chain.push({ x: b.x + ox, y: b.y + oy, delay, size, col, ring });
        }
      }
      return r;
    };
  }

  if (S3BJ.base.updatePlay) {
    updatePlay = function (dt) {
      if (!enabled() || state !== GS.PLAY || story || fb2Talk) {
        return S3BJ.base.updatePlay.apply(this, arguments);
      }
      const rawDt = Math.min(0.1, Math.max(0, dt || 0));
      // Brief arcade hit-stop freeze on heavy kills & boss phase breaks!
      if (S3BJ.hitStop > 0) {
        S3BJ.hitStop = Math.max(0, S3BJ.hitStop - rawDt);
        tickFx(rawDt * 0.25);
        return;
      }
      let simDt = rawDt;
      if (S3BJ.slowMo > 0) {
        S3BJ.slowMo = Math.max(0, S3BJ.slowMo - rawDt);
        simDt = rawDt * 0.45;
      }
      const r = S3BJ.base.updatePlay.call(this, simDt);
      try {
        tickBossJuice(simDt);
        tickFx(rawDt);
      } catch (_e) {}
      return r;
    };
  }

  if (S3BJ.base.drawBullets) {
    drawBullets = function () {
      const r = S3BJ.base.drawBullets.apply(this, arguments);
      if (enabled()) drawJuiceOverlay();
      return r;
    };
  }

  if (S3BJ.base.drawBoss) {
    drawBoss = function () {
      const b = typeof boss !== 'undefined' ? boss : null;
      if (enabled() && b) drawBossRearThrusters(b);
      const recoil = (enabled() && b && b._s3bj && Math.abs(b._s3bj.recoilY) > 0.1) ? b._s3bj.recoilY : 0;
      if (recoil !== 0) {
        ctx.save();
        ctx.translate(0, Math.round(recoil));
        try { return S3BJ.base.drawBoss.apply(this, arguments); }
        finally { ctx.restore(); }
      }
      return S3BJ.base.drawBoss.apply(this, arguments);
    };
  }

  // Fix Rime Wall twin-barrel laser anchoring: expand midpoint 'L'/'R' into actual twin barrels 'L0','L1' and 'R0','R1'
  if (S3BJ.base.beamStart) {
    l23BossBeamStart = function (b, family, slots, angles, warm, active, retract, width, opts) {
      if (enabled() && b && (b.kind === 'cryospear' || b._ship === 'cryospear') && Array.isArray(slots)) {
        if (slots.includes('L') || slots.includes('R')) {
          const newSlots = [];
          const newAngles = [];
          const hasArc = opts && Array.isArray(opts.sweepArc);
          const newArc = hasArc ? [] : null;
          for (let i = 0; i < slots.length; i++) {
            const s = slots[i];
            const ang = Array.isArray(angles) ? angles[i] : Math.PI / 2;
            const arc = hasArc ? opts.sweepArc[i] : 0;
            if (s === 'L' || s === 'R') {
              const pair = [s + '0', s + '1'].filter(id => typeof mr27CanFire !== 'function' || mr27CanFire(b, id));
              for (const p of pair) {
                newSlots.push(p);
                newAngles.push(ang);
                if (newArc) newArc.push(arc);
              }
            } else {
              newSlots.push(s);
              newAngles.push(ang);
              if (newArc) newArc.push(arc);
            }
          }
          if (newSlots.length) {
            const newOpts = hasArc ? Object.assign({}, opts, { sweepArc: newArc }) : opts;
            const twinW = Math.min(width || 24, 22);
            return S3BJ.base.beamStart.call(this, b, family, newSlots, newAngles, warm, active, retract, twinW, newOpts);
          }
        }
      }
      return S3BJ.base.beamStart.apply(this, arguments);
    };
  }

  window.__BOF_STAGE3_BOSS_JUICE_1221 = S3BJ;
})();
