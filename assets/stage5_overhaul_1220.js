'use strict';
/* ============================================================================
   STAGE 5 — ALL FOR ONE, NONE FOR ALL: TOE-EDGING SPACE COMBAT OVERHAUL (1220 v2)
   - Strict Velocity-Aligned Banking Flight across ALL Stage 5 fighters:
     NO enemy EVER crabs sideways left/right while shooting straight south!
   - s5skimmer ("Ace J-Hook Swoop-Banker"): high-speed flank entry nose-aligned,
     sweeping J-hook dive turn onto player, nose-aligned twin plasma bursts ONLY
     once pointed at player, high-G pull-out escape + incoming-fire barrel juke.
   - s5interceptor ("Warp-Blink Predator"): curved orbital entry, 16-bit Warp-Blink
     ambush with 5 holographic ghost afterimages + rift ring, nose-locked twin
     16-bit sweeping violet laser beams, banking afterburner exit.
   - s5rammer ("Overdrive Scythe-Hunter"): curved predator approach, 16-bit triple
     chevron supersonic Scythe-Ram + sweeping hull-rotating Prow Laser Lance.
   - s5frigate ("Rotating Prism Sweeper"): rotates entire hull in sync with its
     sweeping 16-bit violet beam.
   - s5gravity ("Singularity Weaver"): Paired Fractal-Lightning Tripwire Orbs
     (shoot either orb to sever for +250 EMP) + Pulsing Gravity Well Vortex pull!
   - s5satellite ("Aegis Seeker Pod"): orbiting relay launching curving shootable
     16-bit homing missiles that flare wide & curve back onto the player.
   - s5minelayer / s5portalmine: curved velocity-aligned flight + Chain-Reaction
     EMP Mine Blasts (shoot 1 mine -> chain-detonates neighbors & damages ships!).
   - s5repair ("Tactical Medic Drone"): fractal cyan repair tether + EMP overload
     that staggers & damages linked warships when sniped.
   - s5leech ("Serpentine Void Viper"): tangent-aligned S-curve + nose-aligned
     predator lunge & fang snap.
   - s5station ("Orbital Dreadnought"): hull-rotating capital beam, paired
     fractal tripwires, reactor rumble, zero double HP bars.
   Kill switch: window.S5O_OFF = 1
   ============================================================================ */
(function () {
  if (window.__BOF_STAGE5_OVERHAUL_1220) return;

  const HEAVY_TYPES = new Set([
    's5station', 's5frigate', 's5gravity', 's5satellite',
    's5minelayer', 's5portalmine', 's5repair', 's5leech'
  ]);
  const FAST_TYPES = new Set(['s5skimmer', 's5interceptor', 's5rammer']);
  const COMET_TYPES = new Set(['cometsm', 'cometbig', 'cometmega']);
  const REPAIRABLE = new Set(['s5station', 's5frigate', 's5gravity', 's5satellite', 's5minelayer', 's5portalmine', 's5leech']);

  const S5O_SHIELD_KEYS = [
    's5hq_cosmic_shield_0',
    's5hq_cosmic_shield_1',
    's5hq_cosmic_shield_2',
    's5hq_cosmic_shield_3',
  ];
  if (typeof XART !== 'undefined' && XART._src) {
    for (let i = 0; i < S5O_SHIELD_KEYS.length; i++) {
      XART._src[S5O_SHIELD_KEYS[i]] = 'assets/game/levels/stage_05/hq_overhaul/cosmic_shield_' + i + '.png';
    }
  }
  function warmS5Shields() {
    if (typeof XART === 'undefined') return false;
    let ok = true;
    for (const k of S5O_SHIELD_KEYS) {
      try { XART._touch?.(k); } catch (_e) {}
      if (!XART.rdy || !XART.rdy(k)) ok = false;
    }
    return ok;
  }

  const S5O = {
    clock: 0,
    dimAlpha: 0,
    clearedForMini: false,
    clearedForBoss: false,
    tripwires: [],      // Paired Stage 5 Arc-Orb Tripwires linked by 16-bit fractal lightning!
    repairTethers: [],  // Active cyan-teal fractal repair tethers (s5repair -> wounded ally)
    gravityWells: [],   // Active pulsing Singularity Gravity Wells pulling player gently!
    warpGhosts: [],     // Holographic afterimages left by Warp-Blink Interceptors!
    warpRings: [],      // Crackling 16-bit Warp-Rift & Chain-Blast rings!
    contrails: [],      // Wingtip plasma contrail sparks behind banking fighters!
    flares: [],         // Thruster juke / EMP / muzzle flares
    formations: [],     // Active Curtain, Triangle & Rotating Hexagon squadrons!
    firedWaves: new Set(),
    glowCache: new Map(),
    serial: 0,
    stat: {
      tripwiresSpawned: 0,
      tripwiresSevered: 0,
      gravityWellsActivated: 0,
      warpBlinks: 0,
      jHookPasses: 0,
      scytheRams: 0,
      chainBlasts: 0,
      repairsApplied: 0,
      jukes: 0,
      sepPushes: 0,
      blockedTraffic: 0,
      eliteBars: 0,
      curvingMissiles: 0,
      noseAlignedShots: 0,
      formationsSpawned: 0,
      formationScatters: 0,
      formationLasers: 0,
      cosmicShieldDraws: 0,
    },
    base: {
      begin: typeof beginStage === 'function' ? beginStage : null,
      spawn: typeof spawnEnemy === 'function' ? spawnEnemy : null,
      s5Tick: typeof s5SpaceTick === 'function' ? s5SpaceTick : null,
      update: typeof updatePlay === 'function' ? updatePlay : null,
      drawLevelMaster: typeof drawLevelMaster === 'function' ? drawLevelMaster : null,
      drawEnemy: typeof drawEnemy === 'function' ? drawEnemy : null,
      drawBullets: typeof drawBullets === 'function' ? drawBullets : null,
      killEnemy: typeof killEnemy === 'function' ? killEnemy : null,
      intercept: typeof enemyOrdnanceCanIntercept === 'function' ? enemyOrdnanceCanIntercept : null,
      shieldLayer: typeof drawEnemyShieldLayer === 'function' ? drawEnemyShieldLayer : null,
      shieldBack: typeof drawEnemyShieldBack === 'function' ? drawEnemyShieldBack : null,
      shieldFront: typeof drawEnemyShieldFront === 'function' ? drawEnemyShieldFront : null,
    }
  };

  function isS5() {
    return !window.S5O_OFF && typeof run !== 'undefined' && run && run.stage === 5;
  }
  function isLive(e) {
    return !!e && !e.dead && e.hp > 0 && e._dyingT == null;
  }
  function rankIdx() {
    if (typeof target17Rank === 'function') return clamp(target17Rank(), 0, 4);
    const map = { easy: 0, normal: 1, hard: 2, furious: 3, insanity: 4 };
    return map[typeof diffKey === 'string' ? diffKey : 'normal'] ?? 1;
  }
  function isBossOrSpecial(e, opt) {
    if (!e && !opt) return false;
    if (e && (e._boss || e.boss || e._mini || e._bomber || e._amini || COMET_TYPES.has(e.type))) return true;
    if (opt && (opt._boss || opt._mini)) return true;
    return false;
  }
  function worldW() { return typeof worldWidth === 'function' ? worldWidth() : 480; }
  function leftX() { return typeof camLeftX === 'function' ? camLeftX() : 0; }
  function rightX() { return typeof camRightX === 'function' ? camRightX() : worldW(); }
  function topY() { return typeof PLAY !== 'undefined' ? PLAY.y : 0; }
  function viewHVal() { return typeof VH === 'number' ? VH : 512; }
  function angDiff(a) {
    while (a > Math.PI) a -= TAU;
    while (a < -Math.PI) a += TAU;
    return a;
  }
  function prng(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }
  function fighterSkin(type) {
    return (typeof window.BOF_STAGE5_ROSTER_1214 !== 'undefined' && window.BOF_STAGE5_ROSTER_1214.skins)
      ? window.BOF_STAGE5_ROSTER_1214.skins[type]
      : null;
  }
  function worldPt(e, lx, ly, rot) {
    const c = Math.cos(rot), s = Math.sin(rot);
    return { x: e.x + lx * c - ly * s, y: e.y + lx * s + ly * c };
  }

  // =========================================================================
  // 1. ZERO-GEN PIXEL-EXTRACTED EMISSIVE GLOW CACHE + 16-BIT FRACTAL LIGHTNING
  // =========================================================================
  function getEmissiveMask(cacheKey, img, sx, sy, sw, sh, isCyan) {
    if (!img || !img.complete || !img.naturalWidth) return null;
    if (S5O.glowCache.has(cacheKey)) return S5O.glowCache.get(cacheKey);
    try {
      const c = document.createElement('canvas');
      c.width = sw; c.height = sh;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
      const id = g.getImageData(0, 0, sw, sh);
      const d = id.data;
      let lit = 0;
      for (let i = 0; i < d.length; i += 4) {
        const a = d[i + 3];
        if (a < 40) { d[i + 3] = 0; continue; }
        const r = d[i], gr = d[i + 1], b = d[i + 2];
        const maxC = Math.max(r, gr, b), minC = Math.min(r, gr, b);
        const sat = maxC - minC;
        const isRedEye = r > 170 && r > gr * 1.38 && r > b * 1.20;
        const isMagentaGlow = r > 140 && b > 160 && gr < 165 && sat > 38;
        const isCyanGlow = b > 160 && gr > 135 && r < 145 && sat > 38;
        const isHotCore = maxC > 215 && sat > 26 && (isCyan ? (b > r) : (r > gr || b > gr));
        if (isRedEye || isMagentaGlow || isCyanGlow || isHotCore) {
          d[i]     = Math.min(255, Math.round(r * 1.22 + 28));
          d[i + 1] = Math.min(255, Math.round(gr * 1.14 + (isCyanGlow ? 34 : 12)));
          d[i + 2] = Math.min(255, Math.round(b * 1.24 + 32));
          d[i + 3] = Math.min(255, Math.round(a * 0.98));
          lit++;
        } else {
          d[i + 3] = 0;
        }
      }
      if (lit < 6) { S5O.glowCache.set(cacheKey, null); return null; }
      g.putImageData(id, 0, 0);
      S5O.glowCache.set(cacheKey, c);
      return c;
    } catch (_e) {
      S5O.glowCache.set(cacheKey, null);
      return null;
    }
  }

  function addFlare(x, y, col, r, life) {
    S5O.flares.push({ x, y, col: col || '#c05cff', r: r || 24, t: 0, life: life || 0.22 });
    if (S5O.flares.length > 48) S5O.flares.shift();
  }

  function addWarpRing(x, y, col, r0, r1, life) {
    S5O.warpRings.push({ x, y, col: col || '#6cf4ff', r0: r0 || 12, r1: r1 || 74, t: 0, life: life || 0.34 });
    if (S5O.warpRings.length > 36) S5O.warpRings.shift();
  }

  function addContrail(x, y, col) {
    S5O.contrails.push({ x, y, col: col || '#c85cff', t: 0, life: 0.22 });
    if (S5O.contrails.length > 140) S5O.contrails.shift();
  }

  function drawPixelFractalLightning(x1, y1, x2, y2, outerCol, coreCol, width, seed, forks) {
    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 6) return;
    const nx = -dy / len, ny = dx / len;
    const segs = clamp(Math.round(len / 14), 6, 14);
    const pts = [];
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const env = Math.sin(u * Math.PI);
      const zig = (i === 0 || i === segs) ? 0 : ((i % 2 === 0 ? 1 : -1) * (5 + prng(seed * 17 + i * 31) * 10) * env);
      pts.push([
        Math.round((x1 + dx * u + nx * zig) / 2) * 2,
        Math.round((y1 + dy * u + ny * zig) / 2) * 2
      ]);
    }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'square';
    ctx.lineJoin = 'miter';
    ctx.strokeStyle = outerCol;
    ctx.lineWidth = Math.max(3, width * 2.2);
    ctx.beginPath();
    pts.forEach(([px, py], i) => i ? ctx.lineTo(px, py) : ctx.moveTo(px, py));
    ctx.stroke();

    ctx.strokeStyle = coreCol;
    ctx.lineWidth = Math.max(1.5, width);
    ctx.beginPath();
    pts.forEach(([px, py], i) => i ? ctx.lineTo(px, py) : ctx.moveTo(px, py));
    ctx.stroke();

    if (forks) {
      const midIdx = Math.max(1, Math.min(pts.length - 2, Math.floor(pts.length * 0.5)));
      const [bx, by] = pts[midIdx];
      const side = prng(seed * 73) < 0.5 ? 1 : -1;
      const ang = Math.atan2(dy, dx) + side * 0.72;
      const blen = 12 + prng(seed * 91) * 14;
      const ex = Math.round((bx + Math.cos(ang) * blen) / 2) * 2;
      const ey = Math.round((by + Math.sin(ang) * blen) / 2) * 2;
      ctx.strokeStyle = coreCol;
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(ex, ey); ctx.stroke();
    }
    ctx.restore();
  }

  // =========================================================================
  // 2. STAGE 5 SIGNATURE MECHANICS:
  //    - PAIRED FRACTAL TRIPWIRE ORBS (shoot either orb -> +250 EMP snap!)
  //    - CHAIN-REACTION RIFT MINES (shoot 1 mine -> 130px chain blast!)
  //    - PULSING SINGULARITY GRAVITY WELLS (tugs player gently in space!)
  // =========================================================================
  function spawnPairedTripwireOrbs(owner, cx, cy, aimAngle, spreadDist, speed) {
    if (!isLive(owner) || S5O.tripwires.length >= 4) return null;
    const perp = aimAngle + Math.PI / 2;
    const half = (spreadDist || 56);
    const vx = Math.cos(aimAngle) * speed;
    const vy = Math.sin(aimAngle) * speed;
    const makeOrb = (sign) => {
      const ox = cx + Math.cos(perp) * half * sign;
      const oy = cy + Math.sin(perp) * half * sign;
      const b = eShootT(ox, oy, aimAngle, speed, 's5split', {
        owner, noMuzzle: true, silent: true, w: 18, h: 18
      });
      if (!b || b.dead || b._ai27Held) return null;
      b._s511Kind = 'orb';
      b._s511Owner = owner;
      b._s5oTripOrb = true;
      b._noArsenal = true;
      b._weaponProof = false;
      b._shootable = true;
      b._energyOrdnance = true;
      b.homing = false;
      b.hp = 4;
      b.life = 7.5;
      b.vx = vx;
      b.vy = vy;
      return b;
    };
    const orbA = makeOrb(-1);
    const orbB = makeOrb(1);
    if (!orbA || !orbB) {
      if (orbA) orbA.dead = true;
      if (orbB) orbB.dead = true;
      return null;
    }
    const pair = {
      a: orbA, b: orbB, t: 0, cx, cy, vx, vy, half,
      ang: perp,
      spinDir: (Math.random() < 0.5 ? 1 : -1) * (0.85 + rankIdx() * 0.14),
      severed: false,
    };
    S5O.tripwires.push(pair);
    S5O.stat.tripwiresSpawned++;
    addWarpRing(cx, cy, '#72f4ff', 10, 56, 0.28);
    try { Audio.SFX.enemyElectricBolt?.() || Audio.SFX.magmaOrb?.(); } catch (_e) {}
    return pair;
  }

  function segmentHitsShip(x1, y1, x2, y2, ship, pad) {
    if (!ship || ship.dead || ship.out || ship.invuln > 0) return false;
    const dx = x2 - x1, dy = y2 - y1;
    const len2 = dx * dx + dy * dy;
    if (len2 < 4) return false;
    const u = clamp(((ship.x - x1) * dx + (ship.y - y1) * dy) / len2, 0, 1);
    const px = x1 + u * dx, py = y1 + u * dy;
    const r = (ship._hx || 8) + (pad || 6);
    return Math.hypot(ship.x - px, ship.y - py) <= r;
  }

  function tickTripwires(dt) {
    const kept = [];
    for (const tw of S5O.tripwires) {
      const aAlive = tw.a && !tw.a.dead && eBullets.includes(tw.a);
      const bAlive = tw.b && !tw.b.dead && eBullets.includes(tw.b);
      if (!aAlive || !bAlive) {
        if (!tw.severed && (aAlive || bAlive)) {
          tw.severed = true;
          S5O.stat.tripwiresSevered++;
          const mx = ((tw.a?.x || 0) + (tw.b?.x || 0)) * 0.5;
          const my = ((tw.a?.y || 0) + (tw.b?.y || 0)) * 0.5;
          addWarpRing(mx, my, '#70f8ff', 12, 72, 0.30);
          if (typeof spark === 'function') {
            for (let i = 0; i < 8; i++) spark(mx + (Math.random() - 0.5) * 38, my + (Math.random() - 0.5) * 38, '#7af5ff', 1);
          }
          if (typeof floatText === 'function') floatText(mx, my - 12, 'TRIPWIRE SEVERED +250', '#7ef8ff');
          if (typeof score !== 'undefined') score += 250;
          try { Audio.SFX.shieldBreak?.() || Audio.SFX.enemyElectricBolt?.(); } catch (_e) {}
        }
        continue;
      }
      tw.t += dt;
      tw.cx = (tw.a.x + tw.b.x) * 0.5;
      tw.cy = (tw.a.y + tw.b.y) * 0.5;
      tw.ang += tw.spinDir * dt;
      const dx = Math.cos(tw.ang) * tw.half;
      const dy = Math.sin(tw.ang) * tw.half;
      tw.a.x = tw.cx - dx; tw.a.y = tw.cy - dy;
      tw.b.x = tw.cx + dx; tw.b.y = tw.cy + dy;
      tw.a.vx = tw.vx; tw.a.vy = tw.vy;
      tw.b.vx = tw.vx; tw.b.vy = tw.vy;

      if (tw.t > 0.14 && typeof seatList === 'function' && typeof withSeat === 'function') {
        for (const seat of seatList()) {
          withSeat(seat, () => {
            if (segmentHitsShip(tw.a.x, tw.a.y, tw.b.x, tw.b.y, player, 6)) {
              if (typeof playerHit === 'function') playerHit();
            }
          });
        }
      }
      kept.push(tw);
    }
    S5O.tripwires = kept;
  }

  // Chain-Reaction Rift Mines: shooting any Stage 5 mine blasts nearby enemies & chains nearby mines!
  function triggerMineChainBlast(mx, my, depth) {
    if ((depth || 0) > 3) return;
    S5O.stat.chainBlasts++;
    addWarpRing(mx, my, '#e066ff', 14, 132, 0.36);
    addWarpRing(mx, my, '#70f8ff', 8, 96, 0.28);
    if (typeof explode === 'function') explode(mx, my, 96, 'purple', 'electric');
    if (typeof floatText === 'function' && (depth || 0) === 0) floatText(mx, my - 18, 'CHAIN BLAST! +300', '#e688ff');
    if (typeof score !== 'undefined') score += 300;
    try { Audio.SFX.expBig?.(); } catch (_e) {}

    // Blast nearby enemies cleanly!
    for (const o of (enemies || [])) {
      if (!isLive(o) || isBossOrSpecial(o)) continue;
      if (Math.hypot(o.x - mx, o.y - my) < 135) {
        o.hp -= 46;
        o.flash = 0.16;
        o._stagger = Math.max(o._stagger || 0, 0.30);
        if (o.hp <= 0 && typeof killEnemy === 'function') killEnemy(o);
      }
    }
    // Chain-detonate neighboring mines!
    if (typeof S511 !== 'undefined' && S511.mines) {
      for (const m of Array.from(S511.mines)) {
        if (!m || m.dead || m._s5oChained) continue;
        if (Math.hypot(m.x - mx, m.y - my) < 155) {
          m._s5oChained = true;
          m.dead = true;
          triggerMineChainBlast(m.x, m.y, (depth || 0) + 1);
        }
      }
    }
  }

  function tickMineChainWatch() {
    if (typeof S511 === 'undefined' || !S511.mines) return;
    for (const m of S511.mines) {
      if (!m) continue;
      if (!m._s5oWatched) { m._s5oWatched = true; m._s5oLastX = m.x; m._s5oLastY = m.y; }
      else { m._s5oLastX = m.x; m._s5oLastY = m.y; }
      // If shot down by player (hp <= 0 or dead without proximity player trigger) -> CHAIN BLAST!
      if ((m.dead || (typeof m.hp === 'number' && m.hp <= 0)) && !m._s511Detonate && !m._s5oChained && (m.t || 0) < 7.6) {
        m._s5oChained = true;
        triggerMineChainBlast(m._s5oLastX || m.x, m._s5oLastY || m.y, 0);
      }
    }
  }

  function tickGravityWells(dt) {
    const kept = [];
    for (const w of S5O.gravityWells) {
      w.t += dt;
      if (isLive(w.owner)) { w.x = w.owner.x; w.y = w.owner.y; }
      if (w.t >= w.life || !isLive(w.owner)) continue;
      // Gently tug player toward the active Singularity Vortex (100% fair & counterable with normal thrust!)
      if (typeof player !== 'undefined' && player && !player.dead && !player.out) {
        const dx = w.x - player.x, dy = w.y - player.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 44 && dist < w.radius) {
          const pull = (1 - dist / w.radius) * w.strength;
          player.x = clamp(player.x + (dx / dist) * pull * dt, leftX() + 18, rightX() - 18);
          player.y = clamp(player.y + (dy / dist) * pull * dt, topY() + 36, viewHVal() - 28);
        }
      }
      kept.push(w);
    }
    S5O.gravityWells = kept;
  }

  // =========================================================================
  // 3. TOE-EDGING BANKING FIGHTER ENGINE (FULL TAKEOVER OF s5skimmer, s5interceptor, s5rammer)
  //    STRICT LAW: Every fighter's nose follows its velocity vector during flight,
  //    and ONLY fires AFTER banking nose-first onto the player!
  // =========================================================================
  function initFighterState(e) {
    if (e._s5r14 && e._s5r14._v2) return e._s5r14;
    const id = ++S5O.serial;
    const L = leftX(), R = rightX(), mid = (L + R) * 0.5;
    const fromLeft = e.x < mid;
    const side = e._side || (fromLeft ? 1 : -1);
    const startHead = e.type === 's5skimmer'
      ? (side > 0 ? 0.14 : Math.PI - 0.14) // Enters nose-pointed strictly EAST or WEST along flight path!
      : Math.PI / 2;
    const st = {
      _v2: true,
      id,
      phase: 'entry',
      t: 0,
      age: 0,
      beat: 0,
      round: 0,
      head: startHead,
      wantHead: startHead,
      vx: Math.cos(startHead) * 240,
      vy: Math.sin(startHead) * 240,
      side,
      home: clamp(e.x, L + 76, R - 76),
      thrustBoost: 1.2,
      lanes: [],
      beams: [],
      muzzles: [],
      warm: 0.60,
      prevX: e.x,
      bank: 0,
      warped: false,
      jukeCd: 0,
      jukeT: 0,
      jukeVx: 0,
      mode: (e.type === 's5rammer' && (id % 2 === 0)) ? 'lance' : 'ram',
      trailCd: 0,
    };
    e._s5r14 = st;
    return st;
  }

  function setFighterPhase(e, phase) {
    const S = e._s5r14;
    S.phase = phase;
    S.t = 0;
    S.round = 0;
    S.beat = 0;
  }

  function fireFighterBolt(e, lx, ly, angle, speed, silent) {
    if (!isLive(e)) return null;
    const S = e._s5r14;
    const rot = S.head - Math.PI / 2;
    const p = worldPt(e, lx, ly, rot);
    const b = eShootT(p.x, p.y, angle, speed, 's5fracture', {
      owner: e, noMuzzle: true, silent: true, w: 9, h: 24,
    });
    if (!b || b.dead || b._ai27Held) return null;
    b._s511Kind = 'slug';
    b._s511Owner = e;
    b._noArsenal = true;
    b._weaponProof = true;
    b._shootable = false;
    b._energyOrdnance = true;
    S.muzzles.push({ lx, ly, t: 0, life: 0.14, size: 32 });
    S5O.stat.noseAlignedShots++;
    if (!silent && typeof Audio !== 'undefined' && Audio.SFX) Audio.SFX.enemyPulseLaserAlien?.();
    return b;
  }

  function emitWingtipContrails(e, S, sk, col, dt) {
    S.trailCd -= dt;
    if (S.trailCd > 0) return;
    S.trailCd = 0.032;
    const rot = S.head - Math.PI / 2;
    for (const [gx, gy] of sk.guns) {
      const p = worldPt(e, gx * 1.05, gy - 34, rot);
      addContrail(p.x, p.y, col);
    }
  }

  function tickFighterBeams(e, S, dt) {
    if (!S.beams.length) return;
    const rot = S.head - Math.PI / 2;
    for (const B of S.beams) {
      B.t += dt;
      if (B.sweepRate) S.head += B.sweepRate * dt; // Hull rotates WITH the sweeping beam!
      if (B.sweepRate || B.followHead) B.lockAngle = S.head;
      const p = worldPt(e, B.lx, B.ly, S.head - Math.PI / 2);
      B.x = p.x; B.y = p.y;
      B.angle = B.lockAngle != null ? B.lockAngle : S.head;
      const activeHit = B.t > 0.06 && B.t < B.life - 0.08;
      if (activeHit && typeof seatList === 'function' && typeof withSeat === 'function' && typeof ep13BeamTouches === 'function') {
        for (const seat of seatList()) {
          withSeat(seat, () => {
            if (!player.dead && !player.out && player.invuln <= 0 &&
                ep13BeamTouches({ x: B.x, y: B.y, a: B.angle, width: B.width, len: 1200, active: true }, player)) {
              playerHit();
            }
          });
        }
      }
    }
    S.beams = S.beams.filter(B => B.t < B.life);
  }

  function tryAceBarrelJuke(e, S, dt) {
    if (S.phase === 'beam-fire' || S.phase === 'lance-fire' || S.phase === 'ram' || S.phase === 'warp-hold') return;
    if (e.y < topY() + 36 || e.y > viewHVal() * 0.65) return;
    S.jukeCd = Math.max(0, (S.jukeCd || 0) - dt);
    if (S.jukeT > 0) {
      S.jukeT -= dt;
      e.x = clamp(e.x + S.jukeVx * dt, leftX() + 44, rightX() - 44);
      S.thrustBoost = Math.max(S.thrustBoost, 1.55);
      return;
    }
    if (S.jukeCd > 0 || typeof pBullets === 'undefined') return;
    const r = rankIdx();
    let threat = null;
    for (let i = 0; i < pBullets.length; i++) {
      const p = pBullets[i];
      if (!p || p.dead) continue;
      if (p.y > e.y && p.y - e.y < 145 && Math.abs(p.x - e.x) < 32) { threat = p; break; }
    }
    if (!threat) return;
    S.jukeCd = [1.8, 1.45, 1.15, 0.90, 0.75][r];
    if (Math.random() > [0.22, 0.38, 0.56, 0.70, 0.82][r]) return;
    let dir = threat.x >= e.x ? -1 : 1;
    if (e.x + dir * 70 < leftX() + 44 || e.x + dir * 70 > rightX() - 44) dir = -dir;
    S.jukeVx = dir * (250 + r * 24);
    S.jukeT = 0.22;
    S5O.stat.jukes++;
    addFlare(e.x - dir * 20, e.y, '#c252ff', 28, 0.20);
  }

  // --- A. S5SKIMMER: ACE J-HOOK SWOOP-BANKER (NEVER fires south while flying sideways!) ---
  function tickSkimmerAce(e, S, dt) {
    const sk = fighterSkin('s5skimmer');
    const r = rankIdx();
    const L = leftX() + 56, R = rightX() - 56, mid = (L + R) * 0.5;
    const T = typeof targetShip === 'function' ? targetShip(e.x, e.y) : { x: mid, y: 420 };
    const spd = [235, 260, 285, 310, 330][r];

    if (S.phase === 'entry') {
      // Fly cleanly INWARD along true flight heading (East or West) with wingtip trails — ZERO firing sideways!
      S.thrustBoost = 1.45;
      const targetX = S.side > 0 ? clamp(L + (R - L) * 0.34, L + 40, mid) : clamp(R - (R - L) * 0.34, mid, R - 40);
      const wantA = Math.atan2((topY() + 110) - e.y, targetX - e.x);
      S.head += clamp(angDiff(wantA - S.head), -4.5 * dt, 4.5 * dt);
      e.x += Math.cos(S.head) * spd * dt;
      e.y += Math.sin(S.head) * spd * dt;
      emitWingtipContrails(e, S, sk, '#a855ff', dt);
      const inside = e.x > L + 22 && e.x < R - 22;
      if ((inside && Math.abs(e.x - targetX) < 42) || S.t > 1.15) {
        S5O.stat.jHookPasses++;
        setFighterPhase(e, 'jhook-bank');
      }
    } else if (S.phase === 'jhook-bank') {
      // Sweeping J-Hook banking curve: visibly turns nose onto Axel BEFORE opening fire!
      S.thrustBoost = 1.30;
      const aimA = Math.atan2(T.y - e.y, T.x - e.x);
      const err = angDiff(aimA - S.head);
      S.head += clamp(err, -5.6 * dt, 5.6 * dt);
      const curSpd = spd * 0.84;
      e.x = clamp(e.x + Math.cos(S.head) * curSpd * dt, leftX() + 34, rightX() - 34);
      e.y += Math.sin(S.head) * curSpd * dt;
      emitWingtipContrails(e, S, sk, '#6cf4ff', dt);

      // ONLY fire once the jet has physically banked its nose onto Axel (|err| < 0.28 rad)!
      if (Math.abs(err) < 0.28 && e.y < viewHVal() - 150) {
        S.attackHead = S.head;
        setFighterPhase(e, 'dive-burst');
      } else if (S.t > 1.25 || e.y > viewHVal() - 140) {
        setFighterPhase(e, 'pullout');
      }
    } else if (S.phase === 'dive-burst') {
      // High-speed diagonal dive-by firing nose-aligned twin bolts strictly along S.head!
      S.thrustBoost = 1.45;
      const aimA = Math.atan2(T.y - e.y, T.x - e.x);
      S.head += clamp(angDiff(aimA - S.head), -2.2 * dt, 2.2 * dt);
      const diveSpd = spd * 0.92;
      e.x += Math.cos(S.head) * diveSpd * dt;
      e.y += Math.sin(S.head) * diveSpd * dt;
      emitWingtipContrails(e, S, sk, '#ff55cc', dt);

      const maxVolleys = [3, 4, 4, 5, 6][r];
      if (S.beat <= 0 && S.round < maxVolleys && e.y < viewHVal() - 100) {
        const bSpd = 5.1 + r * 0.30;
        fireFighterBolt(e, sk.guns[0][0], sk.guns[0][1], S.head - 0.04, bSpd, false);
        fireFighterBolt(e, sk.guns[1][0], sk.guns[1][1], S.head + 0.04, bSpd, true);
        S.round++;
        S.beat = [0.22, 0.19, 0.16, 0.14, 0.12][r];
      }
      if (S.round >= maxVolleys || S.t > 0.92 || e.y > viewHVal() - 125) {
        // Pick sweeping pull-out bank direction toward opposite flank!
        S.exitDir = (e.x < mid) ? 1 : -1;
        setFighterPhase(e, 'pullout');
        try { Audio.SFX.jetDash?.(); } catch (_e) {}
      }
    } else {
      // High-G curved afterburner banking peel-off!
      S.thrustBoost = 1.80;
      const exitAngle = S.exitDir > 0 ? 0.38 : Math.PI - 0.38;
      S.head += clamp(angDiff(exitAngle - S.head), -4.2 * dt, 4.2 * dt);
      const exitSpd = spd * 1.28;
      e.x += Math.cos(S.head) * exitSpd * dt;
      e.y += Math.sin(S.head) * exitSpd * dt;
      emitWingtipContrails(e, S, sk, '#a855ff', dt);
    }
  }

  // --- B. S5INTERCEPTOR: WARP-BLINK FLANK PREDATOR (Ghost Afterimages + Nose-Locked Twin Beams!) ---
  function tickInterceptorPredator(e, S, dt) {
    const sk = fighterSkin('s5interceptor');
    const r = rankIdx();
    const L = leftX() + 56, R = rightX() - 56, mid = (L + R) * 0.5;
    const T = typeof targetShip === 'function' ? targetShip(e.x, e.y) : { x: mid, y: 420 };
    const spd = [220, 242, 265, 290, 315][r];

    if (S.phase === 'entry') {
      // Sleek curved orbital entry (nose strictly along flight curve — zero sideways firing!)
      S.thrustBoost = 1.40;
      const curveX = clamp(S.home + Math.sin(S.t * 3.4) * 58 * S.side, L, R);
      const tgtY = topY() + 112;
      const wantA = Math.atan2(tgtY - e.y, curveX - e.x);
      S.head += clamp(angDiff(wantA - S.head), -5.0 * dt, 5.0 * dt);
      e.x += Math.cos(S.head) * spd * dt;
      e.y += Math.sin(S.head) * spd * dt;
      emitWingtipContrails(e, S, sk, '#6cf4ff', dt);
      if (e.y >= topY() + 92 || S.t > 0.95) {
        setFighterPhase(e, 'warp-charge');
        addWarpRing(e.x, e.y, '#6cf4ff', 42, 8, 0.24);
      }
    } else if (S.phase === 'warp-charge') {
      // Brief 0.24s warp-fold shimmer before blinking to Axel's flank!
      S.thrustBoost = 1.8;
      e.x += Math.sin(S.t * 72) * 2.2;
      if (S.t >= 0.24) {
        const oldX = e.x, oldY = e.y;
        const flankDir = (T.x > mid) ? -1 : 1;
        const newX = clamp(T.x + flankDir * (105 + (S.id % 2) * 32), L + 16, R - 16);
        const newY = clamp(topY() + 108 + (S.id % 3) * 30, topY() + 86, topY() + 188);
        // Leave 3 crisp spaced holographic afterimages along the warp-blink vector!
        for (let g = 0; g < 3; g++) {
          const u = (g + 0.35) / 3.2;
          S5O.warpGhosts.push({
            key: sk.key, w: sk.w, h: sk.h,
            x: lerp(oldX, newX, u), y: lerp(oldY, newY, u),
            rot: S.head - Math.PI / 2,
            t: g * 0.04, life: 0.32,
          });
        }
        e.x = newX; e.y = newY;
        S.head = Math.atan2(T.y - e.y, T.x - e.x); // Snap nose onto Axel cleanly out of warp!
        S.wantHead = S.head;
        S.warm = [0.68, 0.60, 0.52, 0.45, 0.40][r];
        S.lanes = sk.guns.map(([lx, ly]) => ({ lx, ly, width: 15 }));
        S5O.stat.warpBlinks++;
        addWarpRing(oldX, oldY, '#b455ff', 10, 54, 0.26);
        addWarpRing(newX, newY, '#6cf4ff', 8, 66, 0.30);
        try { Audio.SFX.jetDash?.(); Audio.SFX.bossWeaponCharge?.(); } catch (_e) {}
        setFighterPhase(e, 'beam-tell');
      }
    } else if (S.phase === 'beam-tell') {
      // Smoothly tracks nose onto Axel during the first 60% of sightline lock, then commits!
      S.thrustBoost = 0.85;
      if (S.t < S.warm * 0.60) {
        const aimA = Math.atan2(T.y - e.y, T.x - e.x);
        S.head += clamp(angDiff(aimA - S.head), -4.5 * dt, 4.5 * dt);
      }
      if (typeof combatWarningTick === 'function') combatWarningTick(e, 's5o-warp-beam', S.t, S.warm);
      if (S.t >= S.warm) {
        S.lanes = [];
        const dur = [0.64, 0.72, 0.80, 0.88, 0.94][r];
        const sw = (angDiff(Math.atan2(T.y - e.y, T.x - e.x) - S.head) >= 0 ? 1 : -1) * [0.16, 0.22, 0.28, 0.34, 0.40][r];
        const rot = S.head - Math.PI / 2;
        S.beams = sk.guns.map(([lx, ly], idx) => {
          const p = worldPt(e, lx, ly, rot);
          S.muzzles.push({ lx, ly, t: 0, life: 0.16, size: 36 });
          return { lx, ly, x: p.x, y: p.y, angle: S.head, lockAngle: S.head, sweepRate: idx === 0 ? sw : 0, followHead: true, width: 16, t: 0, life: dur };
        });
        setFighterPhase(e, 'beam-fire');
        try { Audio.SFX.enemyHeavyLaser?.(); } catch (_e) {}
      }
    } else if (S.phase === 'beam-fire') {
      S.thrustBoost = 1.05;
      // Recoil subtly backward along reverse nose vector while hull rotates with the sweeping twin beams!
      e.x -= Math.cos(S.head) * 18 * dt;
      e.y -= Math.sin(S.head) * 18 * dt;
      if (!S.beams.length) {
        S.exitDir = (e.x < mid) ? 1 : -1;
        setFighterPhase(e, 'exit');
        try { Audio.SFX.jetDash?.(); } catch (_e) {}
      }
    } else {
      // High-speed banking exit curve!
      S.thrustBoost = 1.85;
      const exitAngle = S.exitDir > 0 ? 0.55 : Math.PI - 0.55;
      S.head += clamp(angDiff(exitAngle - S.head), -4.5 * dt, 4.5 * dt);
      e.x += Math.cos(S.head) * (spd * 1.35) * dt;
      e.y += Math.sin(S.head) * (spd * 1.35) * dt;
      emitWingtipContrails(e, S, sk, '#b455ff', dt);
    }
  }

  // --- C. S5RAMMER: OVERDRIVE SCYTHE-HUNTER (Curved Approach + Chevron Ram OR Sweeping Prow Lance!) ---
  function tickRammerHunter(e, S, dt) {
    const sk = fighterSkin('s5rammer');
    const r = rankIdx();
    const L = leftX() + 56, R = rightX() - 56, mid = (L + R) * 0.5;
    const T = typeof targetShip === 'function' ? targetShip(e.x, e.y) : { x: mid, y: 420 };

    if (S.phase === 'entry') {
      // Sweeping curved predator drop-in (nose strictly tangent to curve!)
      S.thrustBoost = 1.40;
      const arcX = clamp(S.home + Math.sin(S.t * 3.8) * 76 * S.side, L, R);
      const wantA = Math.atan2((topY() + 118) - e.y, arcX - e.x);
      S.head += clamp(angDiff(wantA - S.head), -5.0 * dt, 5.0 * dt);
      const entrySpd = [200, 225, 250, 275, 295][r];
      e.x += Math.cos(S.head) * entrySpd * dt;
      e.y += Math.sin(S.head) * entrySpd * dt;
      emitWingtipContrails(e, S, sk, '#d455ff', dt);
      if (e.y >= topY() + 98 || S.t > 0.90) {
        const aim = Math.atan2(T.y - e.y, T.x - e.x);
        S.wantHead = aim;
        if (S.mode === 'lance') {
          S.warm = [0.78, 0.68, 0.60, 0.52, 0.46][r];
          S.lanes = [{ lx: sk.nose[0], ly: sk.nose[1], width: 28 }];
          setFighterPhase(e, 'lance-tell');
          try { Audio.SFX.bossWeaponCharge?.(); } catch (_e) {}
        } else {
          S.warm = [0.64, 0.54, 0.46, 0.38, 0.34][r];
          S.lanes = [{ lx: sk.nose[0], ly: sk.nose[1], width: 32 }];
          S5O.stat.scytheRams++;
          setFighterPhase(e, 'ram-tell');
          try { Audio.SFX.dangerAlert?.(); } catch (_e) {}
        }
      }
    } else if (S.phase === 'ram-tell') {
      // Visibly pivots nose onto Axel with crisp warning corridor & trembling overdrive engines!
      S.thrustBoost = 1.65;
      if (S.t < S.warm * 0.65) {
        const aim = Math.atan2(T.y - e.y, T.x - e.x);
        S.head += clamp(angDiff(aim - S.head), -6.5 * dt, 6.5 * dt);
      }
      e.x += Math.sin(S.t * 64) * 1.8;
      if (typeof combatWarningTick === 'function') combatWarningTick(e, 's5o-ram', S.t, S.warm);
      if (S.t >= S.warm) {
        S.lanes = [];
        setFighterPhase(e, 'ram');
        try { Audio.SFX.chargeDash?.() || Audio.SFX.jetDash?.(); } catch (_e) {}
      }
    } else if (S.phase === 'ram') {
      // Blazing supersonic scythe charge strictly along locked nose + mid-charge wing plasma burst!
      S.thrustBoost = 2.15;
      const sp = [440, 530, 620, 710, 790][r];
      e.x += Math.cos(S.head) * sp * dt;
      e.y += Math.sin(S.head) * sp * dt;
      emitWingtipContrails(e, S, sk, '#ff4878', dt);
      if (S.round === 0 && S.t >= 0.14) {
        fireFighterBolt(e, sk.guns[0][0], sk.guns[0][1], S.head - 0.26, 4.7 + r * 0.28, false);
        fireFighterBolt(e, sk.guns[1][0], sk.guns[1][1], S.head + 0.26, 4.7 + r * 0.28, true);
        S.round = 1;
      }
    } else if (S.phase === 'lance-tell') {
      S.thrustBoost = 0.95;
      if (S.t < S.warm * 0.60) {
        const aim = Math.atan2(T.y - e.y, T.x - e.x);
        S.head += clamp(angDiff(aim - S.head), -5.5 * dt, 5.5 * dt);
      }
      if (typeof combatWarningTick === 'function') combatWarningTick(e, 's5o-lance', S.t, S.warm);
      if (S.t >= S.warm) {
        S.lanes = [];
        const dur = [0.74, 0.82, 0.90, 0.98, 1.06][r];
        const sw = (angDiff(Math.atan2(T.y - e.y, T.x - e.x) - S.head) >= 0 ? 1 : -1) * [0.18, 0.24, 0.30, 0.36, 0.42][r];
        const p = worldPt(e, sk.nose[0], sk.nose[1], S.head - Math.PI / 2);
        S.muzzles.push({ lx: sk.nose[0], ly: sk.nose[1], t: 0, life: 0.18, size: 46 });
        S.beams = [{ lx: sk.nose[0], ly: sk.nose[1], x: p.x, y: p.y, angle: S.head, lockAngle: S.head, sweepRate: sw, width: 26, t: 0, life: dur }];
        setFighterPhase(e, 'lance-fire');
        try { Audio.SFX.enemyHeavyLaser?.(); } catch (_e) {}
      }
    } else if (S.phase === 'lance-fire') {
      S.thrustBoost = 1.15;
      e.x -= Math.cos(S.head) * 20 * dt;
      e.y -= Math.sin(S.head) * 20 * dt;
      if (!S.beams.length) {
        S.exitDir = (e.x < mid) ? 1 : -1;
        setFighterPhase(e, 'exit');
        try { Audio.SFX.jetDash?.(); } catch (_e) {}
      }
    } else {
      S.thrustBoost = 1.85;
      const exitAngle = S.exitDir > 0 ? 0.62 : Math.PI - 0.62;
      S.head += clamp(angDiff(exitAngle - S.head), -4.0 * dt, 4.0 * dt);
      e.x += Math.cos(S.head) * 350 * dt;
      e.y += Math.sin(S.head) * 350 * dt;
      emitWingtipContrails(e, S, sk, '#d455ff', dt);
    }
  }

  function tickStage5FighterV2(e, dt) {
    if (!isLive(e)) return;
    if (e._stagger > 0) { e._stagger = Math.max(0, e._stagger - dt); return; }
    if (e._s5Form) {
      tickFormationFighter(e, dt);
      return;
    }
    const S = initFighterState(e);
    S.age += dt;
    S.t += dt;
    S.beat -= dt;
    e.shoots = e.armed = false;
    e.fireCd = e._fcd = 999;
    e._s5Act = null;

    for (const m of S.muzzles) m.t += dt;
    S.muzzles = S.muzzles.filter(m => m.t < m.life);

    if (e._shieldStun > 0 || e._frozen || e._mercuryLock > 0) {
      S.beams = []; S.lanes = [];
      return;
    }

    tickFighterBeams(e, S, dt);
    tryAceBarrelJuke(e, S, dt);

    if (e.type === 's5skimmer') tickSkimmerAce(e, S, dt);
    else if (e.type === 's5interceptor') tickInterceptorPredator(e, S, dt);
    else if (e.type === 's5rammer') tickRammerHunter(e, S, dt);

    e.spin = S.head - Math.PI / 2;
    if (e._s511) e._s511.head = S.head;

    const vh = viewHVal(), L = leftX(), R = rightX();
    if (S.age > 20 || e.y > vh + 130 || e.x < L - 190 || e.x > R + 190 || (S.phase === 'exit' && e.y < -150)) {
      e.dead = true;
      S.beams = []; S.lanes = []; S.muzzles = [];
    }
  }

  // =========================================================================
  // 3B. STAGE 5 GEOMETRIC SQUADRON FORMATIONS: CURTAIN, TRIANGLE & HEXAGON!
  //     Descend in crisp glowing geometric lattice -> SCATTER in banking curves
  //     firing nose-aligned 16-bit alien bolts & sweeping 16-bit violet lasers!
  // =========================================================================
  function spawnFormationWave(shape, waveId) {
    if (!isS5() || !S5O.base.spawn) return null;
    const bossBusy = !!(
      (typeof subBossActive !== 'undefined' && subBossActive && subBoss && !subBoss.dead) ||
      (typeof bossActive !== 'undefined' && bossActive && boss && !boss.dead) ||
      (typeof warnT !== 'undefined' && warnT > 0 && (warnKind === 'sub' || warnKind === 'boss'))
    );
    if (bossBusy) return null;

    const L = leftX(), R = rightX(), mid = (L + R) * 0.5, r = rankIdx();
    const span = R - L;
    const squad = {
      id: waveId || (++S5O.serial),
      shape,
      t: 0,
      cx: mid,
      cy: topY() - 56,
      targetY: shape === 'curtain' ? (topY() + 128) : (shape === 'triangle' ? (topY() + 162) : (topY() + 166)),
      holdDur: shape === 'hexagon' ? 2.25 : (shape === 'triangle' ? 1.95 : 1.85),
      rot: -Math.PI / 2,
      radius: 84,
      scattered: false,
      scatterFlash: 0,
      members: [],
    };

    const slots = [];
    if (shape === 'curtain') {
      // 6-ship horizontal Curtain Wall spanning the arena evenly!
      const count = 6;
      const x0 = L + 50, x1 = R - 50;
      for (let i = 0; i < count; i++) {
        const ox = lerp(x0, x1, i / (count - 1)) - mid;
        const type = (i === 0 || i === count - 1) ? 's5interceptor' : 's5skimmer';
        const isLaserAce = (i === 1 || i === 3 || i === 4);
        const scatterAng = Math.PI / 2 + ((i - 2.5) / 2.5) * 1.05;
        slots.push({ type, ox, oy: 0, scatterAng, isLaserAce, slot: i });
      }
    } else if (shape === 'triangle') {
      // 6-ship Delta Spearhead (1 apex + 2 mid + 3 rear flankers!)
      const triPts = [
        { ox: 0,    oy:  52, type: 's5rammer',      scatterAng: Math.PI / 2,         isLaserAce: true  },
        { ox: -58,  oy:   0, type: 's5skimmer',     scatterAng: Math.PI * 0.76,      isLaserAce: false },
        { ox:  58,  oy:   0, type: 's5skimmer',     scatterAng: Math.PI * 0.24,      isLaserAce: false },
        { ox: -116, oy: -50, type: 's5interceptor', scatterAng: Math.PI * 0.88,      isLaserAce: true  },
        { ox: 0,    oy: -50, type: 's5skimmer',     scatterAng: Math.PI / 2 + 0.14,  isLaserAce: false },
        { ox:  116, oy: -50, type: 's5interceptor', scatterAng: Math.PI * 0.12,      isLaserAce: true  },
      ];
      triPts.forEach((pt, i) => slots.push({ ...pt, slot: i }));
    } else {
      // 6-ship Rotating Hexagon Ring!
      for (let i = 0; i < 6; i++) {
        const a = squad.rot + (i * TAU) / 6;
        const type = (i % 2 === 0) ? 's5interceptor' : 's5skimmer';
        slots.push({
          type,
          ox: Math.cos(a) * squad.radius,
          oy: Math.sin(a) * squad.radius,
          hexIdx: i,
          scatterAng: a,
          isLaserAce: (i % 2 === 0),
          slot: i,
        });
      }
    }

    for (const s of slots) {
      const sx = clamp(squad.cx + s.ox, L + 34, R - 34);
      const sy = squad.cy + s.oy;
      const e = S5O.base.spawn.call(window, s.type, sx, sy, { _s5FormSpawn: true });
      if (!e) continue;
      const baseHp = Math.round(([16, 20, 24, 28, 32][r]) * (s.type === 's5rammer' ? 1.25 : 1.0));
      e.hp = e.maxhp = e._maxhp = baseHp;
      e.w = Math.round((e.w || 68) * 0.68);
      e.h = Math.round((e.h || 70) * 0.68);
      e._s5FormScale = 0.66;
      e._s5Form = {
        squad,
        slot: s.slot,
        ox: s.ox,
        oy: s.oy,
        hexIdx: s.hexIdx,
        scatterAng: s.scatterAng,
        isLaserAce: s.isLaserAce,
        state: 'hold',
        st: 0,
        shots: 0,
        shotCd: 0.12 + (s.slot % 3) * 0.08,
        beamDone: false,
      };
      const S = initFighterState(e);
      S.head = Math.PI / 2;
      S.phase = 'form-hold';
      S.thrustBoost = 1.25;
      // Equip Squadron Leaders & Ace Anchor slots with our Stage 5 Cosmic Plasma Bubble Shield!
      if ((s.slot === 0 || (shape === 'hexagon' && s.slot === 3)) && typeof enemyShieldEquip === 'function' && !e._esh) {
        enemyShieldEquip(e, 'bubble_volt', Math.max(8, Math.round(baseHp * 0.42)), { once: 1, drawScale: 2.35 });
      }
      squad.members.push(e);
    }

    if (squad.members.length) {
      S5O.formations.push(squad);
      S5O.stat.formationsSpawned++;
      const label = shape === 'curtain' ? 'CURTAIN SQUADRON!' : shape === 'triangle' ? 'DELTA SPEARHEAD!' : 'HEXAGON FORMATION!';
      if (typeof floatText === 'function') floatText(mid, topY() + 68, label, '#7cf8ff');
      try { Audio.SFX.jetDash?.(); } catch (_e) {}
    }
    return squad;
  }

  function tickFormations(dt) {
    const bossBusy = !!(
      (typeof subBossActive !== 'undefined' && subBossActive && subBoss && !subBoss.dead) ||
      (typeof bossActive !== 'undefined' && bossActive && boss && !boss.dead) ||
      (typeof warnT !== 'undefined' && warnT > 0 && (warnKind === 'sub' || warnKind === 'boss'))
    );

    // Trigger Stage 5 Curtain, Triangle & Hexagon formations cleanly along Stage 5 timeline!
    if (!bossBusy && typeof stageTimer === 'number') {
      const plan = [
        { id: 'f1_curtain',  t: 3.6,  shape: 'curtain'  },
        { id: 'f2_triangle', t: 11.8, shape: 'triangle' },
        { id: 'f3_hexagon',  t: 19.6, shape: 'hexagon'  },
        { id: 'f4_triangle', t: 34.5, shape: 'triangle' },
        { id: 'f5_curtain',  t: 41.5, shape: 'curtain'  },
        { id: 'f6_hexagon',  t: 48.5, shape: 'hexagon'  },
      ];
      for (const w of plan) {
        if (stageTimer >= w.t && !S5O.firedWaves.has(w.id)) {
          S5O.firedWaves.add(w.id);
          spawnFormationWave(w.shape, w.id);
        }
      }
    }

    const kept = [];
    for (const sq of S5O.formations) {
      sq.members = sq.members.filter(m => isLive(m));
      if (!sq.members.length) continue;
      sq.t += dt;
      sq.scatterFlash = Math.max(0, sq.scatterFlash - dt);

      if (!sq.scattered) {
        const descSpd = sq.shape === 'curtain' ? 158 : 172;
        if (sq.cy < sq.targetY) {
          sq.cy = Math.min(sq.targetY, sq.cy + descSpd * dt);
        }
        if (sq.shape === 'hexagon') {
          sq.rot += 1.65 * dt; // Visibly spins as a crisp centered 6-ship Hexagon in deep space!
        } else {
          sq.cx = (leftX() + rightX()) * 0.5 + Math.sin(sq.t * 2.2) * 14;
        }
        // Trigger SCATTER once arrived & locked!
        if (sq.t >= sq.holdDur) {
          sq.scattered = true;
          sq.scatterFlash = 0.34;
          S5O.stat.formationScatters++;
          addWarpRing(sq.cx, sq.cy, '#72f8ff', 14, 138, 0.36);
          addWarpRing(sq.cx, sq.cy, '#d864ff', 10, 96, 0.28);
          try { Audio.SFX.jetDash?.(); Audio.SFX.bossWeaponCharge?.(); } catch (_e) {}
          for (const m of sq.members) {
            const F = m._s5Form;
            if (!F) continue;
            F.state = 'scatter';
            F.st = 0;
            if (sq.shape === 'hexagon') {
              F.scatterAng = sq.rot + (F.hexIdx * TAU) / 6;
            }
          }
        }
      }
      kept.push(sq);
    }
    S5O.formations = kept;
  }

  function tickFormationFighter(e, dt) {
    const F = e._s5Form;
    const sq = F.squad;
    const S = initFighterState(e);
    const sk = fighterSkin(e.type);
    const r = rankIdx();
    const sc = e._s5FormScale || 0.66;
    const L = leftX() + 34, R = rightX() - 34, mid = (L + R) * 0.5;
    const T = typeof targetShip === 'function' ? targetShip(e.x, e.y) : { x: mid, y: 420 };

    S.age += dt;
    S.t += dt;
    F.st += dt;
    e.shoots = e.armed = false;
    e.fireCd = e._fcd = 999;
    e._s5Act = null;

    for (const m of S.muzzles) m.t += dt;
    S.muzzles = S.muzzles.filter(m => m.t < m.life);

    if (e._shieldStun > 0 || e._frozen || e._mercuryLock > 0) {
      S.beams = []; S.lanes = [];
      return;
    }

    // Tick any active formation violet beams cleanly in world space!
    if (S.beams.length) {
      for (const B of S.beams) {
        B.t += dt;
        if (B.sweepRate) S.head += B.sweepRate * dt;
        B.lockAngle = S.head;
        const p = worldPt(e, B.lx * sc, B.ly * sc, S.head - Math.PI / 2);
        B.x = p.x; B.y = p.y;
        B.angle = S.head;
        const activeHit = B.t > 0.06 && B.t < B.life - 0.08;
        if (activeHit && typeof seatList === 'function' && typeof withSeat === 'function' && typeof ep13BeamTouches === 'function') {
          for (const seat of seatList()) {
            withSeat(seat, () => {
              if (!player.dead && !player.out && player.invuln <= 0 &&
                  ep13BeamTouches({ x: B.x, y: B.y, a: B.angle, width: B.width, len: 900, active: true }, player)) {
                playerHit();
              }
            });
          }
        }
      }
      S.beams = S.beams.filter(B => B.t < B.life);
    }

    if (F.state === 'hold') {
      S.phase = 'form-hold';
      S.thrustBoost = 1.25;
      let tx, ty;
      if (sq.shape === 'hexagon') {
        const a = sq.rot + (F.hexIdx * TAU) / 6;
        tx = clamp(sq.cx + Math.cos(a) * sq.radius, L, R);
        ty = sq.cy + Math.sin(a) * sq.radius;
        // As scatter approaches, subtly pivot hexagon noses outward along their hex spokes!
        const prep = clamp((sq.t - (sq.holdDur - 0.45)) / 0.45, 0, 1);
        const wantH = prep > 0.05 ? a : Math.PI / 2;
        S.head += clamp(angDiff(wantH - S.head), -6.0 * dt, 6.0 * dt);
      } else {
        tx = clamp(sq.cx + F.ox, L, R);
        ty = sq.cy + F.oy;
        S.head += clamp(angDiff(Math.PI / 2 - S.head), -5.0 * dt, 5.0 * dt);
      }
      // Lock razor-sharp to geometric slot so Curtain, Triangle & Rotating Hexagon never warp!
      e.x = tx;
      e.y = ty;
      if (e.y > topY() - 10) emitWingtipContrails(e, S, sk, '#6cf4ff', dt);
    } else if (F.state === 'scatter') {
      // Dramatic radial/flanking burst outward — nose STRICTLY aligned to flight angle!
      S.phase = 'dive-burst';
      S.thrustBoost = 1.75;
      S.head += clamp(angDiff(F.scatterAng - S.head), -8.5 * dt, 8.5 * dt);
      const sp = 240 + r * 18;
      e.x = clamp(e.x + Math.cos(S.head) * sp * dt, L - 12, R + 12);
      e.y += Math.sin(S.head) * sp * dt;
      emitWingtipContrails(e, S, sk, '#e058ff', dt);
      if (F.shots === 0 && F.st >= 0.14 && e.y > topY() + 18 && e.y < viewHVal() - 100) {
        // Immediate burst of nose-aligned 16-bit alien bolts on scatter break!
        const bSpd = 4.9 + r * 0.25;
        fireFighterBolt(e, sk.guns[0][0] * sc, sk.guns[0][1] * sc, S.head - 0.04, bSpd, false);
        fireFighterBolt(e, sk.guns[1][0] * sc, sk.guns[1][1] * sc, S.head + 0.04, bSpd, true);
        F.shots++;
      }
      if (F.st >= 0.34) {
        F.state = 'bank';
        F.st = 0;
        F.shotCd = 0.06 + (F.slot % 3) * 0.08;
      }
    } else if (F.state === 'bank') {
      // Bank nose smoothly back toward Axel & fire crisp nose-aligned 16-bit bolts + sweeping violet lasers!
      S.phase = 'dive-burst';
      S.thrustBoost = 1.35;
      const aimA = Math.atan2(T.y - e.y, T.x - e.x);
      if (!S.beams.length) {
        S.head += clamp(angDiff(aimA - S.head), -6.8 * dt, 6.8 * dt);
      }
      const bankSpd = S.beams.length ? 65 : (170 + r * 14);
      e.x = clamp(e.x + Math.cos(S.head) * bankSpd * dt, L - 10, R + 10);
      e.y += Math.sin(S.head) * bankSpd * dt;
      emitWingtipContrails(e, S, sk, '#ff58cc', dt);

      const err = Math.abs(angDiff(aimA - S.head));
      F.shotCd -= dt;
      // Fire sweeping 16-bit violet beam on designated Ace slots immediately once nose aligns!
      if (F.isLaserAce && !F.beamDone && err < 0.46 && F.st >= 0.12 && e.y > topY() + 24 && e.y < viewHVal() - 110) {
        F.beamDone = true;
        const dur = 0.72 + r * 0.06;
        const sw = (angDiff(aimA - S.head) >= 0 ? 1 : -1) * (0.20 + r * 0.04);
        const nosePt = worldPt(e, sk.nose[0] * sc, sk.nose[1] * sc, S.head - Math.PI / 2);
        S.muzzles.push({ lx: sk.nose[0], ly: sk.nose[1], t: 0, life: 0.18, size: 42 });
        S.beams = [{ lx: sk.nose[0], ly: sk.nose[1], x: nosePt.x, y: nosePt.y, angle: S.head, lockAngle: S.head, sweepRate: sw, width: 18, t: 0, life: dur }];
        S5O.stat.formationLasers++;
        try { Audio.SFX.enemyHeavyLaser?.(); } catch (_e) {}
      } else if (!S.beams.length && F.shotCd <= 0 && F.shots < (3 + Math.floor(r / 2)) && err < 0.44 && e.y < viewHVal() - 100) {
        const bSpd = 4.9 + r * 0.28;
        fireFighterBolt(e, sk.guns[0][0] * sc, sk.guns[0][1] * sc, S.head - 0.05, bSpd, false);
        fireFighterBolt(e, sk.guns[1][0] * sc, sk.guns[1][1] * sc, S.head + 0.05, bSpd, true);
        F.shots++;
        F.shotCd = 0.24;
      }

      if (F.st >= 1.75 || e.y > viewHVal() - 115) {
        F.state = 'exit';
        F.st = 0;
        F.exitAng = (e.x < mid) ? 0.45 : (Math.PI - 0.45);
      }
    } else {
      // Sweeping banking exit off screen!
      S.phase = 'exit';
      S.thrustBoost = 1.85;
      S.head += clamp(angDiff(F.exitAng - S.head), -4.5 * dt, 4.5 * dt);
      e.x += Math.cos(S.head) * 320 * dt;
      e.y += Math.sin(S.head) * 320 * dt;
      emitWingtipContrails(e, S, sk, '#a855ff', dt);
    }

    e.spin = S.head - Math.PI / 2;
    if (e._s511) e._s511.head = S.head;
    const vh = viewHVal();
    if (S.age > 16 || e.y > vh + 110 || e.x < leftX() - 160 || e.x > rightX() + 160 || (F.state === 'exit' && e.y < topY() - 140)) {
      e.dead = true;
      S.beams = []; S.lanes = []; S.muzzles = [];
    }
  }

  function drawFormationLattices() {
    for (const sq of S5O.formations) {
      const alive = sq.members.filter(m => isLive(m) && m._s5Form && (m._s5Form.state === 'hold' || sq.scatterFlash > 0));
      if (alive.length < 2) continue;
      const flashing = sq.scatterFlash > 0;
      const pulse = flashing ? 1.0 : (0.58 + 0.32 * Math.sin(S5O.clock * 14));
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = flashing ? `rgba(235, 255, 255, ${(sq.scatterFlash * 2.9).toFixed(3)})`
                                 : `rgba(92, 236, 255, ${pulse.toFixed(3)})`;
      ctx.lineWidth = flashing ? 3.5 : 2.2;
      ctx.setLineDash(flashing ? [] : [8, 5]);
      ctx.beginPath();
      if (sq.shape === 'curtain') {
        alive.sort((a, b) => a.x - b.x);
        alive.forEach((m, i) => i ? ctx.lineTo(Math.round(m.x), Math.round(m.y)) : ctx.moveTo(Math.round(m.x), Math.round(m.y)));
      } else if (sq.shape === 'hexagon') {
        alive.sort((a, b) => (a._s5Form.hexIdx || 0) - (b._s5Form.hexIdx || 0));
        alive.forEach((m, i) => i ? ctx.lineTo(Math.round(m.x), Math.round(m.y)) : ctx.moveTo(Math.round(m.x), Math.round(m.y)));
        if (alive.length >= 3) ctx.closePath();
      } else {
        const bySlot = new Map(alive.map(m => [m._s5Form.slot, m]));
        const ring = [0, 1, 3, 4, 5, 2].map(s => bySlot.get(s)).filter(Boolean);
        ring.forEach((m, i) => i ? ctx.lineTo(Math.round(m.x), Math.round(m.y)) : ctx.moveTo(Math.round(m.x), Math.round(m.y)));
        if (ring.length >= 3) ctx.closePath();
      }
      ctx.stroke();
      // Crisp glowing vertex node diamonds on every locked squadron ship!
      ctx.setLineDash([]);
      ctx.fillStyle = flashing ? '#ffffff' : 'rgba(160, 250, 255, 0.85)';
      for (const m of alive) {
        ctx.fillRect(Math.round(m.x - 3), Math.round(m.y - 3), 6, 6);
      }
      ctx.restore();
    }
  }

  // =========================================================================
  // 4. LIVING ORBITAL WARSHIPS (HULL-ROTATING BEAMS, GRAVITY WELLS, CURVING SEEKERS)
  // =========================================================================
  function enhanceOrbitalUnit(e, dt) {
    if (!isLive(e) || !e._s511) return;
    const A = e._s511;
    const K = A.model;
    const r = rankIdx();
    const L = leftX() + 54, R = rightX() - 54, mid = (L + R) * 0.5;
    const T = typeof targetShip === 'function' ? targetShip(e.x, e.y) : (player || { x: mid, y: 420 });

    // Low-HP distress embers (<45% HP) on heavy orbital warships
    const maxhp = Math.max(1, e._maxhp || e.maxhp || e.hp || 1);
    if (HEAVY_TYPES.has(e.type) && e.hp / maxhp < 0.45) {
      A._distressCd = (A._distressCd || 0) - dt;
      if (A._distressCd <= 0 && typeof spark === 'function') {
        A._distressCd = 0.22;
        spark(e.x + (Math.random() - 0.5) * 34, e.y + (Math.random() - 0.5) * 28, '#c860ff', 1);
      }
    }

    // 1. S5FRIGATE: Brisk orbital patrol + ROTATING HULL synced cleanly to its sweeping 16-bit Violet Beam!
    if (K === 'frigate') {
      if (A.phase === 'entry') {
        e.y += 105 * dt;
        const aim = Math.atan2(T.y - e.y, T.x - e.x);
        A.head += clamp(angDiff(aim - A.head), -3.2 * dt, 3.2 * dt);
        if (A.cd > 0.14) A.cd = 0.14;
      } else {
        const patrolX = mid + Math.sin(A.age * (0.95 + r * 0.14) + A.id * 1.7) * Math.min(130, (R - L) * 0.36);
        e.x = clamp(e.x + clamp(patrolX - e.x, -92 * dt, 92 * dt), L, R);
        e.y = clamp(e.y + Math.cos(A.age * 1.8 + A.id) * 18 * dt, topY() + 74, topY() + 195);

        if (A.phase === 'beam' && A.beams && A.beams.length) {
          const sweepDir = (A._sweepDir ??= (T.x >= e.x ? 1 : -1));
          const sweepRate = [0.24, 0.32, 0.40, 0.48, 0.54][r];
          for (const b of A.beams) {
            b.p.angle = clamp(b.p.angle + sweepDir * sweepRate * dt, Math.PI * 0.30, Math.PI * 0.70);
            A.head = b.p.angle; // Entire Frigate hull visibly rotates WITH the sweeping laser!
            const pt = typeof s511Point === 'function' ? s511Point(e, 'centre') : { x: e.x, y: e.y + 30 };
            b.p.x = pt.x; b.p.y = pt.y;
          }
          e.y = Math.max(topY() + 62, e.y - 12 * dt);
        } else if (A.phase === 'tell' && A.lanes && A.lanes.length) {
          A._sweepDir = (T.x >= e.x ? 1 : -1);
          const aim = Math.PI / 2 + clamp(Math.atan2(T.y - e.y, T.x - e.x) - Math.PI / 2, -0.36, 0.36);
          A.head += clamp(angDiff(aim - A.head), -4.5 * dt, 4.5 * dt);
          for (const ln of A.lanes) {
            const pt = typeof s511Point === 'function' ? s511Point(e, 'centre') : { x: e.x, y: e.y + 30 };
            ln.x = pt.x; ln.y = pt.y; ln.angle = A.head;
          }
        } else {
          const aim = Math.PI / 2 + clamp(Math.atan2(T.y - e.y, T.x - e.x) - Math.PI / 2, -0.45, 0.45);
          A.head += clamp(angDiff(aim - A.head), -3.0 * dt, 3.0 * dt);
        }
      }
      e.spin = A.head - Math.PI / 2;
      return;
    }

    // 2. S5GRAVITY: Figure-8 Orbit + Paired Fractal Tripwire Orbs + Pulsing SINGULARITY GRAVITY WELL!
    if (K === 'gravity') {
      A.head += dt * 1.65;
      if (A.phase === 'entry') {
        e.y += 100 * dt;
      } else {
        const tx = clamp(A.home + Math.sin(A.age * 1.15 + A.id) * 92, L, R);
        const ty = clamp(topY() + 138 + Math.sin(A.age * 2.3 + A.id) * 32, topY() + 78, topY() + 210);
        e.x += clamp(tx - e.x, -95 * dt, 95 * dt);
        e.y += clamp(ty - e.y, -70 * dt, 70 * dt);
      }
      if (e.y > topY() + 44) {
        A._twCd = (A._twCd == null ? 0.30 : A._twCd) - dt;
        if (A._twCd <= 0) {
          const aim = Math.atan2(T.y - e.y, T.x - e.x);
          const spd = [2.15, 2.45, 2.75, 3.05, 3.35][r];
          if (spawnPairedTripwireOrbs(e, e.x, e.y + 22, aim, 58, spd)) {
            A._twCd = [3.5, 3.0, 2.5, 2.15, 1.85][r];
            A.cd = Math.max(A.cd, 1.30);
          } else {
            A._twCd = 0.6;
          }
        }
        // Periodically activate a pulsing Singularity Gravity Well!
        A._gwCd = (A._gwCd == null ? 0.55 : A._gwCd) - dt;
        if (A._gwCd <= 0 && !S5O.gravityWells.some(w => w.owner === e)) {
          S5O.gravityWells.push({
            owner: e, x: e.x, y: e.y, t: 0, life: 2.55,
            radius: 270, strength: [44, 52, 60, 68, 76][r],
          });
          S5O.stat.gravityWellsActivated++;
          A._gwCd = 4.2;
          try { Audio.SFX.bossWeaponCharge?.(); } catch (_e) {}
        }
      }
      return;
    }

    // 3. S5SATELLITE: Smooth elliptical orbit + spinning hull + rapid Curving 16-Bit Seeker Missiles!
    if (K === 'satellite') {
      A.head += dt * 1.1;
      if (A.phase === 'entry') {
        e.y += 100 * dt;
        if (A.cd > 0.22) A.cd = 0.22;
      } else {
        const ox = clamp(A.home + Math.cos(A.age * 1.25 + A.id * 1.3) * 105, L, R);
        const oy = clamp(topY() + 126 + Math.sin(A.age * 1.9 + A.id) * 30, topY() + 72, topY() + 195);
        e.x += clamp(ox - e.x, -110 * dt, 110 * dt);
        e.y += clamp(oy - e.y, -75 * dt, 75 * dt);
      }
      return;
    }

    // 4. S5PORTALMINE: Brisk orbital warp-drift!
    if (K === 'portalmine') {
      if (A.phase === 'entry') {
        e.y += 92 * dt;
        if (A.cd > 0.30) A.cd = 0.30;
      } else {
        const px = clamp(A.home + Math.sin(A.age * 1.35 + A.id * 2.1) * 86, L, R);
        const py = clamp(topY() + 148 + Math.cos(A.age * 1.6 + A.id) * 34, topY() + 80, topY() + 215);
        e.x += clamp(px - e.x, -85 * dt, 85 * dt);
        e.y += clamp(py - e.y, -65 * dt, 65 * dt);
      }
      return;
    }

    // 5. S5STATION: Commanding Orbital Dreadnought with hull-rotating Capital Beam + Paired Tripwires!
    if (K === 'station') {
      if (A.phase === 'entry') {
        e.y += 90 * dt;
        if (A.cd > 0.35) A.cd = 0.35;
      } else {
        const sx = clamp(mid + Math.sin(A.age * 0.62 + A.id) * Math.min(115, (R - L) * 0.34), L + 34, R - 34);
        e.x += clamp(sx - e.x, -68 * dt, 68 * dt);
        e.y = clamp(topY() + 118 + Math.sin(A.age * 1.3) * 14, topY() + 88, topY() + 156);
        const aim = Math.PI / 2 + clamp(Math.atan2(T.y - e.y, T.x - e.x) - Math.PI / 2, -0.28, 0.28);
        if (A.phase === 'tell' || A.phase === 'beam') {
          e.x += Math.sin(S5O.clock * 48) * 1.2;
          if (A.phase === 'tell') {
            A.head += clamp(angDiff(aim - A.head), -2.4 * dt, 2.4 * dt);
            for (const ln of (A.lanes || [])) ln.angle = A.head;
          } else if (A.phase === 'beam') {
            const sw = (A._stSw ??= (T.x >= e.x ? 1 : -1)) * [0.16, 0.20, 0.24, 0.28, 0.32][r];
            for (const b of (A.beams || [])) {
              b.p.angle = clamp(b.p.angle + sw * dt, Math.PI * 0.34, Math.PI * 0.66);
              A.head = b.p.angle;
              const pt = typeof s511Point === 'function' ? s511Point(e, 'centre') : { x: e.x, y: e.y + 34 };
              b.p.x = pt.x; b.p.y = pt.y;
            }
          }
        } else {
          A.head += clamp(angDiff(aim - A.head), -1.8 * dt, 1.8 * dt);
          A._stSw = (T.x >= e.x ? 1 : -1);
        }
        e.spin = A.head - Math.PI / 2;
      }
      if (r >= 2 && e.y > topY() + 52) {
        A._stTwCd = (A._stTwCd == null ? 0.85 : A._stTwCd) - dt;
        if (A._stTwCd <= 0) {
          const aim = Math.atan2(T.y - e.y, T.x - e.x);
          if (spawnPairedTripwireOrbs(e, e.x, e.y + 42, aim, 68, 2.55 + r * 0.18)) {
            A._stTwCd = [4.8, 4.2, 3.6, 3.1, 2.7][r];
          } else {
            A._stTwCd = 0.7;
          }
        }
      }
      return;
    }

    // 6. S5REPAIR: Tactical Orbital Medic Drone with Fractal Cyan Repair Tether!
    if (K === 'repair') {
      let best = null, bestScore = 1e9;
      for (const ally of enemies) {
        if (ally === e || !isLive(ally) || !REPAIRABLE.has(ally.type)) continue;
        const mhp = Math.max(1, ally._maxhp || ally.maxhp || ally.hp);
        const ratio = ally.hp / mhp;
        const dist = Math.hypot(ally.x - e.x, ally.y - e.y);
        const sc = dist + ratio * 220;
        if (sc < bestScore) { bestScore = sc; best = ally; }
      }
      if (best && A.phase !== 'beam' && A.phase !== 'tell') {
        const orbitX = clamp(best.x + Math.cos(A.age * 1.9 + A.id) * 76, L, R);
        const orbitY = clamp(best.y - 44 + Math.sin(A.age * 2.2 + A.id) * 24, topY() + 62, topY() + 210);
        e.x += clamp(orbitX - e.x, -155 * dt, 155 * dt);
        e.y += clamp(orbitY - e.y, -120 * dt, 120 * dt);
        A.head = Math.atan2(best.y - e.y, best.x - e.x);
        e.spin = A.head - Math.PI / 2;
        if (Math.hypot(best.x - e.x, best.y - e.y) < 195) {
          S5O.repairTethers.push({ src: e, dst: best });
          A._healTick = (A._healTick || 0) - dt;
          if (A._healTick <= 0) {
            A._healTick = 0.35;
            const mhp = Math.max(1, best._maxhp || best.maxhp || best.hp);
            if (best.hp < mhp) best.hp = Math.min(mhp, best.hp + Math.max(3, Math.round(mhp * 0.08)));
            else best.hp = Math.min(Math.round(mhp * 1.15), best.hp + 2);
            S5O.stat.repairsApplied++;
            if (typeof spark === 'function') spark(best.x, best.y, '#60fff0', 1);
          }
          if (A.phase === 'exit') A.phase = 'entry';
        }
      }
      return;
    }

    // 7. S5LEECH: Serpentine S-curve with tangent-aligned heading + nose-aligned fang snap!
    if (K === 'leech') {
      if (A.phase === 'entry') {
        const vx = Math.sin(A.age * 4.5 + A.id) * 95;
        e.x = clamp(e.x + vx * dt, L, R);
        const wantA = Math.atan2(135, vx);
        A.head += clamp(angDiff(wantA - A.head), -4.5 * dt, 4.5 * dt);
        e.spin = A.head - Math.PI / 2;
      } else if (A.phase === 'pounce' && !A._fangFired && A.t > 0.32) {
        A._fangFired = true;
        if (typeof s511Shot === 'function') {
          const nose = typeof s511Point === 'function' ? s511Point(e, 'centre') : { x: e.x, y: e.y + 18, angle: A.head };
          for (const off of [-0.14, 0.14]) {
            s511Shot(e, { x: nose.x, y: nose.y, angle: A.head + off }, 'slug', 4.6, off > 0);
          }
        }
      } else if (A.phase === 'recover') {
        A._fangFired = false;
      }
    }
  }

  // Curve freshly launched satellite missiles outward/upward before accelerating onto Axel!
  function enhanceCurvingMissiles(dt) {
    if (typeof eBullets === 'undefined' || !eBullets) return;
    const tgt = (typeof player !== 'undefined' && player && !player.dead) ? player : null;
    for (const b of eBullets) {
      if (!b || b.dead || b._s511Kind !== 'missile') continue;
      if (!b._s5oCurvedInit) {
        b._s5oCurvedInit = true;
        b._s5oAge = 0;
        b._s5abSeeker = true; // Use crisp 16-bit seeker_missile_16.png art + animated tail flame!
        const side = (b._s511Owner && b.x < b._s511Owner.x) ? -1 : 1;
        // Dramatic outward flare arc (like Stage 2 Thunder Lance curving seekers!)
        const flareA = -Math.PI / 2 + side * 1.15;
        const sp = Math.hypot(b.vx, b.vy) || 3.4;
        b.vx = Math.cos(flareA) * sp * 0.88;
        b.vy = Math.sin(flareA) * sp * 0.88;
        b._s5oSpd = sp;
        S5O.stat.curvingMissiles++;
      }
      b._s5oAge += dt;
      if (tgt && b._s5oAge > 0.22 && b._s5oAge < 2.6) {
        const curA = Math.atan2(b.vy, b.vx);
        const wantA = Math.atan2(tgt.y - b.y, tgt.x - b.x);
        const dA = angDiff(wantA - curA);
        const nextA = curA + clamp(dA, -3.4 * dt, 3.4 * dt);
        const sp = Math.min((b._s5oSpd || 3.5) * 1.55, Math.hypot(b.vx, b.vy) + 2.2 * dt);
        b.vx = Math.cos(nextA) * sp;
        b.vy = Math.sin(nextA) * sp;
      }
    }
  }

  // =========================================================================
  // 5. DRAW SPACE COMBAT FX (CONTRAILS, WARP GHOSTS, GRAVITY WELLS, FRACTAL TETHERS)
  // =========================================================================
  function drawSpaceCombatFX() {
    // 0. Glowing Geometric Formation Lattice Lines (Curtain / Triangle / Rotating Hexagon!)
    drawFormationLattices();

    // 1. 16-Bit Wingtip Plasma Contrails behind banking fighters!
    if (S5O.contrails.length) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const c of S5O.contrails) {
        const u = clamp(c.t / c.life, 0, 1);
        const sz = Math.max(2, Math.round((1 - u) * 5));
        ctx.globalAlpha = (1 - u) * 0.72;
        ctx.fillStyle = c.col;
        ctx.fillRect(Math.round(c.x - sz / 2), Math.round(c.y - sz / 2), sz, sz);
      }
      ctx.restore();
    }

    // 2. Crisp Holographic Cyan-Violet Warp-Blink Ghost Afterimages!
    if (S5O.warpGhosts.length && typeof XART !== 'undefined') {
      for (const g of S5O.warpGhosts) {
        const im = XART.get(g.key);
        if (!im || !im.complete || !im.naturalWidth) continue;
        const u = clamp(g.t / g.life, 0, 1);
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = (1 - u) * 0.42;
        ctx.translate(Math.round(g.x), Math.round(g.y));
        if (Math.abs(g.rot) > 0.005) ctx.rotate(g.rot);
        ctx.drawImage(im, 0, g.h * 2, g.w, g.h, -g.w / 2, -g.h / 2, g.w, g.h);
        ctx.restore();
      }
    }

    // 3. Pulsing Singularity Gravity Wells (concentric inward-pulling space rings!)
    for (const w of S5O.gravityWells) {
      const fade = clamp(w.t / 0.25, 0, 1) * clamp((w.life - w.t) / 0.30, 0, 1);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 3; k++) {
        const phase = (1 - ((S5O.clock * 1.45 + k / 3) % 1));
        const rad = 26 + phase * (w.radius * 0.78);
        ctx.strokeStyle = k === 0 ? `rgba(115, 245, 255, ${(0.42 * fade * (1 - phase * 0.4)).toFixed(3)})`
                                  : `rgba(195, 86, 255, ${(0.48 * fade * (1 - phase * 0.4)).toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(Math.round(w.x), Math.round(w.y), Math.round(rad), 0, TAU);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4. Crackling 16-Bit Warp-Rift & Chain-Blast Shock Rings!
    for (const r of S5O.warpRings) {
      const u = clamp(r.t / r.life, 0, 1);
      const rad = lerp(r.r0, r.r1, u);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = (1 - u) * 0.88;
      ctx.strokeStyle = r.col;
      ctx.lineWidth = Math.max(1.5, (1 - u) * 4);
      ctx.beginPath();
      ctx.arc(Math.round(r.x), Math.round(r.y), Math.round(rad), 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    // 5. Live 16-Bit Fractal Electric-Violet Tripwire Beams linking Paired Arc Orbs
    for (const tw of S5O.tripwires) {
      if (!tw.a || tw.a.dead || !tw.b || tw.b.dead) continue;
      const seed = Math.floor(S5O.clock * 24) + tw.half * 0.1;
      drawPixelFractalLightning(tw.a.x, tw.a.y, tw.b.x, tw.b.y, 'rgba(182, 62, 255, 0.62)', 'rgba(205, 252, 255, 0.98)', 2.4, seed, true);
      drawPixelFractalLightning(tw.a.x, tw.a.y, tw.b.x, tw.b.y, 'rgba(72, 224, 255, 0.36)', '#ffffff', 1.3, seed + 19, false);
    }

    // 6. Active 16-Bit Fractal Cyan-Teal Repair Drone Energy Tethers!
    for (const rt of S5O.repairTethers) {
      if (!isLive(rt.src) || !isLive(rt.dst)) continue;
      const pulse = 0.65 + 0.35 * Math.sin(S5O.clock * 18);
      const seed = Math.floor(S5O.clock * 20) + rt.src.x * 0.05;
      drawPixelFractalLightning(rt.src.x, rt.src.y, rt.dst.x, rt.dst.y,
        `rgba(40, 245, 220, ${(0.52 * pulse).toFixed(3)})`,
        `rgba(220, 255, 252, ${(0.95 * pulse).toFixed(3)})`,
        2.2, seed, true);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(85, 255, 230, ${(0.55 * pulse).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(Math.round(rt.dst.x), Math.round(rt.dst.y), Math.max(28, (rt.dst.w || 64) * 0.52), 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    // 7. Proximity Mine Trigger-Radius Telegraph Rings!
    if (typeof S511 !== 'undefined' && S511.mines && S511.mines.size && player && !player.dead) {
      for (const m of S511.mines) {
        if (!m || m.dead) continue;
        const dist = Math.hypot(player.x - m.x, player.y - m.y);
        if (dist < 155) {
          const hot = clamp(1 - dist / 155, 0, 1);
          const pulse = 0.5 + 0.5 * Math.sin(S5O.clock * (12 + hot * 22));
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = `rgba(255, 78, 195, ${(0.28 + 0.52 * hot * pulse).toFixed(3)})`;
          ctx.lineWidth = 1.6;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.arc(Math.round(m.x), Math.round(m.y), Math.round(48 + pulse * 6), 0, TAU);
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    // 8. Crisp 16-Bit Juke / EMP Flares
    for (const f of S5O.flares) {
      const u = clamp(f.t / f.life, 0, 1);
      const rad = f.r * (0.45 + 0.85 * u);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = (1 - u) * 0.68;
      ctx.strokeStyle = f.col;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(Math.round(f.x), Math.round(f.y), Math.round(rad), 0, TAU); ctx.stroke();
      ctx.restore();
    }
  }

  // =========================================================================
  // 6. HOOKS: RESET, TRAFFIC DISCIPLINE, ANTI-STACKING, EMP ON REPAIR KILL
  // =========================================================================
  if (S5O.base.begin) {
    beginStage = function (n) {
      if (n === 5) {
        warmS5Shields();
        S5O.clock = 0;
        S5O.dimAlpha = 0;
        S5O.clearedForMini = false;
        S5O.clearedForBoss = false;
        S5O.tripwires = [];
        S5O.repairTethers = [];
        S5O.gravityWells = [];
        S5O.warpGhosts = [];
        S5O.warpRings = [];
        S5O.contrails = [];
        S5O.flares = [];
        S5O.formations = [];
        S5O.firedWaves.clear();
        for (const k of Object.keys(S5O.stat)) S5O.stat[k] = 0;
      }
      return S5O.base.begin.apply(this, arguments);
    };
  }

  if (S5O.base.intercept) {
    enemyOrdnanceCanIntercept = function (b) {
      if (b && b._s5oTripOrb) return true;
      return S5O.base.intercept.apply(this, arguments);
    };
  }

  if (S5O.base.spawn) {
    spawnEnemy = function (type, x, y, opt) {
      if (!isS5() || isBossOrSpecial(null, opt) || COMET_TYPES.has(type) || (opt && opt._s5FormSpawn)) {
        return S5O.base.spawn.apply(this, arguments);
      }
      const bossBusy = !!(
        (typeof subBossActive !== 'undefined' && subBossActive && subBoss && !subBoss.dead) ||
        (typeof bossActive !== 'undefined' && bossActive && boss && !boss.dead) ||
        (typeof warnT !== 'undefined' && warnT > 0 && (warnKind === 'sub' || warnKind === 'boss'))
      );
      if (bossBusy) {
        S5O.stat.blockedTraffic++;
        return null;
      }

      const live = (typeof enemies !== 'undefined' && enemies) ? enemies.filter(e => isLive(e) && !COMET_TYPES.has(e.type) && !isBossOrSpecial(e)) : [];
      if (live.length >= 7) { S5O.stat.blockedTraffic++; return null; }
      if (type === 's5station' && live.some(e => e.type === 's5station')) { S5O.stat.blockedTraffic++; return null; }
      const uniqueSpecial = (type === 's5gravity' || type === 's5repair' || type === 's5minelayer') && !live.some(e => e.type === type);
      if (!uniqueSpecial && HEAVY_TYPES.has(type) && live.filter(e => HEAVY_TYPES.has(e.type)).length >= 4) {
        S5O.stat.blockedTraffic++; return null;
      }
      if (Number.isFinite(x) && Number.isFinite(y)) {
        for (const o of live) {
          if (Math.hypot(o.x - x, o.y - y) < 76) {
            x = clamp(x + (x < worldW() * 0.5 ? 96 : -96), leftX() + 56, rightX() - 56);
          }
        }
      }
      const spawned = S5O.base.spawn.call(this, type, x, y, opt);
      if (spawned && HEAVY_TYPES.has(spawned.type) && rankIdx() >= 2) {
        const mul = spawned.type === 's5station' ? 1.18 : 1.28;
        spawned.hp = Math.round(spawned.hp * mul);
        spawned.maxhp = spawned._maxhp = spawned.hp;
      }
      // Equip standalone elite Space Interceptors / Rammers with crackling Cosmic Plasma Bubble Shields on Normal+!
      if (spawned && (spawned.type === 's5interceptor' || spawned.type === 's5rammer') && !spawned._esh &&
          typeof enemyShieldEquip === 'function' && rankIdx() >= 1 && ((S5O.serial++) % 2 === 0)) {
        enemyShieldEquip(spawned, 'bubble_void', Math.max(10, Math.round((spawned.hp || 24) * 0.36)), { once: 1, drawScale: 2.38 });
      }
      return spawned;
    };
  }

  function clearArenaForBossS5() {
    if (typeof enemies === 'undefined' || !enemies) return;
    for (const e of enemies) {
      if (!e || e.dead || isBossOrSpecial(e)) continue;
      e._s5oRetreat = true;
      e.shoots = false;
      e.fireCd = 99;
      if (e._s511) { e._s511.beams = []; e._s511.lanes = []; }
      if (e._s5r14) { e._s5r14.beams = []; e._s5r14.lanes = []; }
    }
  }

  if (S5O.base.s5Tick) {
    s5SpaceTick = function (e, dt) {
      if (isS5() && isLive(e) && FAST_TYPES.has(e.type) && fighterSkin(e.type)) {
        // FULL TAKEOVER: Velocity-aligned banking Ace Skimmers, Warp-Blink Interceptors & Overdrive Rammers!
        tickStage5FighterV2(e, clamp(dt || 0, 0, 0.05));
        return;
      }
      const r = S5O.base.s5Tick.apply(this, arguments);
      if (isS5() && isLive(e) && e._s511) {
        enhanceOrbitalUnit(e, clamp(dt || 0, 0, 0.05));
      }
      return r;
    };
  }

  if (S5O.base.killEnemy) {
    killEnemy = function (e) {
      const wasRepair = isS5() && e && e.type === 's5repair' && !e._s5oEmpDone;
      const r = S5O.base.killEnemy.apply(this, arguments);
      if (wasRepair && (!e || e.dead || e.hp <= 0 || e._dyingT != null)) {
        e._s5oEmpDone = true;
        addWarpRing(e.x, e.y, '#60fff0', 14, 136, 0.36);
        if (typeof spawnShockRing === 'function') spawnShockRing(e.x, e.y, 124, 'blue');
        if (typeof floatText === 'function') floatText(e.x, e.y - 20, 'REPAIR LINK SEVERED!', '#7cf8ff');
        for (const o of (enemies || [])) {
          if (o !== e && isLive(o) && !isBossOrSpecial(o) && Math.hypot(o.x - e.x, o.y - e.y) < 175) {
            o._stagger = Math.max(o._stagger || 0, 0.65);
            if (o._esh && o._esh.energy > 0) o._esh.energy = Math.max(0, o._esh.energy - Math.round(o._esh.max * 0.6));
            o.hp -= 18;
            o.flash = 0.16;
          }
        }
      }
      return r;
    };
  }

  if (S5O.base.update) {
    updatePlay = function (dt) {
      if (isS5()) S5O.repairTethers = [];
      const r = S5O.base.update.apply(this, arguments);
      if (!isS5() || typeof state === 'undefined' || state !== GS.PLAY) return r;
      const step = Math.min(0.1, Math.max(0, dt || 0));
      S5O.clock += step;

      const bossOn = !!(
        (typeof subBossActive !== 'undefined' && subBossActive && subBoss && !subBoss.dead) ||
        (typeof bossActive !== 'undefined' && bossActive && boss && !boss.dead)
      );
      S5O.dimAlpha = lerp(S5O.dimAlpha, bossOn ? 0.24 : 0.0, Math.min(1, step * 2.6));

      const miniWarn = (typeof warnT !== 'undefined' && warnT > 0 && warnKind === 'sub') ||
                       (typeof subBossActive !== 'undefined' && subBossActive && subBoss && !subBoss.dead);
      if (miniWarn && !S5O.clearedForMini) { S5O.clearedForMini = true; clearArenaForBossS5(); }
      const bossWarn = (typeof warnT !== 'undefined' && warnT > 0 && warnKind === 'boss') ||
                       (typeof bossActive !== 'undefined' && bossActive && boss && !boss.dead);
      if (bossWarn && !S5O.clearedForBoss) { S5O.clearedForBoss = true; clearArenaForBossS5(); }

      tickFormations(step);
      tickTripwires(step);
      tickMineChainWatch();
      tickGravityWells(step);
      enhanceCurvingMissiles(step);

      for (const f of S5O.flares) f.t += step;
      S5O.flares = S5O.flares.filter(f => f.t < f.life);
      for (const g of S5O.warpGhosts) g.t += step;
      S5O.warpGhosts = S5O.warpGhosts.filter(g => g.t < g.life);
      for (const wr of S5O.warpRings) wr.t += step;
      S5O.warpRings = S5O.warpRings.filter(wr => wr.t < wr.life);
      for (const c of S5O.contrails) c.t += step;
      S5O.contrails = S5O.contrails.filter(c => c.t < c.life);

      const live = (enemies || []).filter(e => isLive(e) && !isBossOrSpecial(e));
      for (const e of live) {
        if (e._s5oRetreat) {
          const mid = (leftX() + rightX()) * 0.5;
          e.x += (e.x < mid ? -1 : 1) * 260 * step;
          e.y -= 290 * step;
          if (e.y < topY() - 95 || e.x < leftX() - 95 || e.x > rightX() + 95) e.dead = true;
        }
      }

      const activeAir = live.filter(e => !e._s5oRetreat && !(e._s5Form && e._s5Form.state === 'hold') && e.y > topY() - 40 && e.y < viewHVal());
      const L = leftX() + 44, R = rightX() - 44;
      for (let i = 0; i < activeAir.length; i++) {
        for (let j = i + 1; j < activeAir.length; j++) {
          const a = activeAir[i], b = activeAir[j];
          const minD = (a.type === 's5station' || b.type === 's5station') ? 106 : 78;
          let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
          if (d < minD) {
            if (d < 0.01) { dx = (i % 2 ? 1 : -1); dy = 0.25; d = 1; }
            const push = Math.min(230 * step, (minD - d) * 0.58);
            const nx = dx / d, ny = dy / d;
            a.x = clamp(a.x - nx * push, L, R);
            b.x = clamp(b.x + nx * push, L, R);
            a.y -= ny * push * 0.42;
            b.y += ny * push * 0.42;
            S5O.stat.sepPushes++;
          }
        }
      }
      return r;
    };
  }

  // =========================================================================
  // 7. RENDERING HOOKS (NEBULA DIM, PIXEL GLOW, SOFT HIT FLASH, CLEAN HP BARS)
  // =========================================================================
  if (S5O.base.drawLevelMaster) {
    drawLevelMaster = function (dt) {
      const r = S5O.base.drawLevelMaster.apply(this, arguments);
      if (isS5() && S5O.dimAlpha > 0.01) {
        ctx.save();
        ctx.fillStyle = `rgba(3, 5, 14, ${S5O.dimAlpha.toFixed(3)})`;
        ctx.fillRect(leftX() - 32, topY() - 32, worldW() + 64, viewHVal() + 64);
        ctx.restore();
      }
      return r;
    };
  }

  function drawS5PixelGlow(e) {
    if (!isLive(e) || COMET_TYPES.has(e.type) || isBossOrSpecial(e)) return;
    const isCyan = e.type === 's5repair' || e.type === 's5gravity';
    const sh = e._esh;
    const shActive = !!(sh && sh.phase !== 'broken' && sh.energy > 0);
    const shHit = shActive && sh.hitT > 0 ? clamp(sh.hitT / 0.18, 0, 1) : 0;
    const telling = !!(
      (e._s511 && ['tell', 'spread-tell', 'lock', 'beam', 'open', 'pounce'].includes(e._s511.phase)) ||
      (e._s5r14 && ['beam-tell', 'beam-fire', 'ram-tell', 'ram', 'lance-tell', 'lance-fire', 'warp-charge', 'dive-burst'].includes(e._s5r14.phase))
    );
    const freq = (telling || shHit > 0.1) ? 28 : (shActive ? 8.2 : 5.6);
    const basePulse = telling
      ? (0.62 + 0.38 * Math.sin(S5O.clock * freq))
      : (0.44 + 0.32 * Math.sin(S5O.clock * freq + e.x * 0.05) + 0.12 * Math.sin(S5O.clock * 13.5));
    const pulse = clamp(basePulse * (shActive ? 1.26 : 1.0) + shHit * 0.48, 0.28, 1.0);

    // Subtle glowing unit reactor aura beneath/around shielded or charging units so EVERY Stage 5 unit feels alive!
    if (shActive || telling) {
      const auraR = Math.max(22, Math.max(e._drawW || e.w || 42, e._drawH || e.h || 42) * (shActive ? 0.54 : 0.44));
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const gr = ctx.createRadialGradient(e.x, e.y, 2, e.x, e.y, auraR);
      if (isCyan || shHit > 0.25) {
        gr.addColorStop(0, `rgba(140, 252, 255, ${(0.24 * pulse + shHit * 0.22).toFixed(3)})`);
        gr.addColorStop(0.55, `rgba(92, 185, 255, ${(0.12 * pulse).toFixed(3)})`);
      } else {
        gr.addColorStop(0, `rgba(218, 128, 255, ${(0.22 * pulse).toFixed(3)})`);
        gr.addColorStop(0.55, `rgba(96, 224, 255, ${(0.11 * pulse).toFixed(3)})`);
      }
      gr.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(Math.round(e.x), Math.round(e.y), Math.round(auraR), 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    if (e._s5r14 && fighterSkin(e.type)) {
      const sk = fighterSkin(e.type);
      if (typeof XART === 'undefined') return;
      const im = XART.get(sk.key);
      const bankRow = e._s5r14Rendered ? e._s5r14Rendered.bankRow : 2;
      const f = e._s5r14Rendered ? e._s5r14Rendered.frame : 0;
      const sy = im && im.height >= sk.h * 5 ? bankRow * sk.h : 0;
      const mask = getEmissiveMask(sk.key + '_' + bankRow + '_' + f, im, f * sk.w, sy, sk.w, sk.h, isCyan);
      if (!mask) return;
      const rot = (typeof e._s5r14.head === 'number') ? e._s5r14.head - Math.PI / 2 : 0;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = clamp(pulse, 0.28, 0.98);
      ctx.translate(Math.round(e.x), Math.round(e.y));
      if (Math.abs(rot) > 0.005) ctx.rotate(rot);
      ctx.drawImage(mask, -sk.w / 2, -sk.h / 2, sk.w, sk.h);
      if (shActive) {
        ctx.globalAlpha = clamp(0.35 + shHit * 0.45, 0.25, 0.82);
        ctx.drawImage(mask, -sk.w * 0.52, -sk.h * 0.52, sk.w * 1.04, sk.h * 1.04);
      }
      ctx.restore();
      return;
    }

    if (e._s511 && e._s511Rendered && typeof S511_ART !== 'undefined') {
      const m = S511_ART.models?.[e._s511.model];
      if (!m || !m.bank) return;
      const B = m.bank;
      const im = typeof XART !== 'undefined' ? XART.get(B.key) : null;
      if (!im || !im.complete || !im.naturalWidth) return;
      const dir = e._s511Rendered.dir || 0;
      const frame = e._s511Rendered.frame || 0;
      const cell = B.cell || 160;
      const cols = B.cols || B.dirs || 16;
      let sx = 0, sy = 0;
      if (m.reuse) {
        sx = (dir % cols) * cell;
        sy = frame * cell;
      } else {
        const dirRows = B.dirRows || 1;
        sx = (dir % cols) * cell;
        sy = (frame * dirRows + Math.floor(dir / cols)) * cell;
      }
      const mask = getEmissiveMask(B.key + '_' + sx + '_' + sy, im, sx, sy, cell, cell, isCyan);
      if (!mask) return;
      const sz = e._s511Rendered.size || m.spanWorld || 96;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = clamp(pulse * (telling || shActive ? 1.18 : 0.92), 0.28, 1.0);
      ctx.drawImage(mask, Math.round(e.x - sz / 2), Math.round(e.y - sz / 2), sz, sz);
      if (shActive) {
        ctx.globalAlpha = clamp(0.32 + shHit * 0.48, 0.22, 0.85);
        ctx.drawImage(mask, Math.round(e.x - sz * 0.52), Math.round(e.y - sz * 0.52), sz * 1.04, sz * 1.04);
      }
      ctx.restore();
    }
  }

  // =========================================================================
  // 7B. STAGE 5 16-BIT CRACKLING COSMIC PLASMA LIGHTNING BUBBLE SHIELD!
  //     Inspired by Stage 4's electric lightning shield, tuned for Deep Space:
  //     - 4-frame animated 16-bit cyan/violet crackling lightning bubble
  //     - Translucent spherical Fresnel dome sheen (ship stays crystal-clear!)
  //     - Bright impact ripple + fractal electric sparks on hit
  //     - Dramatic expanding plasma-shatter arc burst on SHIELD BREAK!
  // =========================================================================
  function drawS5CosmicBubbleShield(e, front) {
    const s = e && e._esh;
    if (!s || e.dead || e._dyingT != null) return true;
    warmS5Shields();
    const t = s.animT || 0;
    const frac = clamp((s.energy || 0) / Math.max(1, s.max || 1), 0, 1);
    const broken = s.phase === 'broken';
    if (broken && t > 0.38) return true;

    const formScale = (e._s5Form && e._s5FormScale) ? e._s5FormScale : 1;
    const rawSpan = Math.max(
      (e._s511Rendered && e._s511Rendered.size) ? e._s511Rendered.size * 0.80 : 0,
      (e._drawW || e.w || 42),
      (e._drawH || e.h || 42)
    ) * formScale;
    const baseDiam = clamp(rawSpan * (e.type === 's5station' ? 1.24 : 1.32), 62, 168);
    const hitK = s.hitT > 0 ? clamp(s.hitT / 0.18, 0, 1) : 0;
    const low = !broken && frac < 0.35;
    const seedBase = ((e._s5r14 && e._s5r14.id) || Math.round((e._order || 0) * 7 + e.x * 0.1));

    let sc = 1 + Math.sin(S5O.clock * (low ? 11.5 : 4.6) + seedBase) * (low ? 0.042 : 0.026) + hitK * 0.085;
    let al = 0.68 + 0.30 * frac;
    if (s.phase === 'deploy') {
      const dp = clamp(t / 0.34, 0, 1);
      sc *= (0.35 + 0.65 * (1 - Math.pow(1 - dp, 3)));
      al *= dp;
    } else if (broken) {
      const bp = clamp(t / 0.36, 0, 1);
      sc *= (1.0 + bp * 0.52);
      al = (1 - bp) * 0.95;
    }
    const diam = baseDiam * sc;
    const rad = diam * 0.5;

    if (!front) {
      // Back pass: translucent deep-space spherical glow halo behind the enemy hull!
      if (broken) return true;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const bg = ctx.createRadialGradient(e.x, e.y, rad * 0.18, e.x, e.y, rad * 1.06);
      bg.addColorStop(0, `rgba(48, 128, 255, ${(0.08 * al).toFixed(3)})`);
      bg.addColorStop(0.72, low
        ? `rgba(255, 64, 185, ${(0.16 * al).toFixed(3)})`
        : `rgba(148, 74, 255, ${(0.15 * al).toFixed(3)})`);
      bg.addColorStop(0.92, `rgba(92, 244, 255, ${(0.22 * al + hitK * 0.18).toFixed(3)})`);
      bg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(Math.round(e.x), Math.round(e.y), Math.round(rad * 1.06), 0, TAU);
      ctx.fill();
      ctx.restore();
      return true;
    }

    // Front pass: translucent Fresnel plasma dome + 4-frame crackling 16-bit lightning bubble!
    S5O.stat.cosmicShieldDraws++;
    const fps = hitK > 0.1 ? 22 : (low ? 16 : 11);
    const fi = Math.abs(Math.floor(S5O.clock * fps + seedBase)) & 3;
    const key = S5O_SHIELD_KEYS[fi];
    const rotDir = (seedBase & 1) ? -1 : 1;
    const rot = S5O.clock * (low ? 1.75 : 0.78) * rotDir + (seedBase * 0.45);

    ctx.save();
    // 1. Crisp translucent Fresnel energy bubble dome (hollow center, glowing cosmic rim!)
    ctx.globalCompositeOperation = 'lighter';
    const dome = ctx.createRadialGradient(e.x, e.y, rad * 0.46, e.x, e.y, rad * 0.92);
    dome.addColorStop(0, 'rgba(0, 0, 0, 0)');
    dome.addColorStop(0.68, low
      ? `rgba(255, 76, 175, ${(0.14 * al).toFixed(3)})`
      : `rgba(128, 72, 255, ${(0.13 * al).toFixed(3)})`);
    dome.addColorStop(0.90, hitK > 0.1
      ? `rgba(215, 252, 255, ${(0.44 * al + hitK * 0.25).toFixed(3)})`
      : `rgba(92, 244, 255, ${(0.28 * al).toFixed(3)})`);
    dome.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = dome;
    ctx.beginPath();
    ctx.arc(Math.round(e.x), Math.round(e.y), Math.round(rad * 0.94), 0, TAU);
    ctx.fill();

    // 2. Animated 4-frame 16-bit Crackling Cosmic Plasma Lightning Bubble sprite!
    if (typeof XART !== 'undefined' && XART.rdy(key)) {
      const im = XART.get(key);
      ctx.save();
      ctx.translate(Math.round(e.x), Math.round(e.y));
      ctx.rotate(rot);
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = clamp(al * (low ? (0.72 + 0.28 * Math.sin(S5O.clock * 28)) : 0.94), 0.15, 1.0);
      ctx.drawImage(im, Math.round(-rad), Math.round(-rad), Math.round(diam), Math.round(diam));

      // Counter-rotated impact electric surge when absorbing player fire!
      if (hitK > 0.05) {
        const fi2 = (fi + 2) & 3;
        const im2 = XART.rdy(S5O_SHIELD_KEYS[fi2]) ? XART.get(S5O_SHIELD_KEYS[fi2]) : im;
        ctx.rotate(-rot * 1.9 + 0.9);
        ctx.globalAlpha = clamp(0.45 + hitK * 0.55, 0, 1);
        const hr = rad * (1.03 + hitK * 0.06);
        ctx.drawImage(im2, Math.round(-hr), Math.round(-hr), Math.round(hr * 2), Math.round(hr * 2));
      }
      ctx.restore();
    }

    // 3. Electric impact arcs (on hit) OR 6-way Plasma Shatter Lightning Burst (on SHIELD BREAK!)
    if (broken && t < 0.32) {
      const bp = clamp(t / 0.32, 0, 1);
      const r0 = rad * (0.45 + bp * 0.35), r1 = rad * (1.05 + bp * 0.55);
      for (let k = 0; k < 6; k++) {
        const a = (k * TAU / 6) + seedBase * 0.3 + bp * 0.6;
        drawPixelFractalLightning(
          e.x + Math.cos(a) * r0, e.y + Math.sin(a) * r0,
          e.x + Math.cos(a) * r1, e.y + Math.sin(a) * r1,
          'rgba(195, 76, 255, 0.72)', '#e6ffff', 2.0 * (1 - bp) + 0.8, Math.floor(S5O.clock * 30) + k * 13, true
        );
      }
    } else if (hitK > 0.15) {
      const a = S5O.clock * 14 + seedBase;
      const rEdge = rad * 0.88;
      drawPixelFractalLightning(
        e.x + Math.cos(a) * rEdge, e.y + Math.sin(a) * rEdge,
        e.x + Math.cos(a + 1.05) * rEdge, e.y + Math.sin(a + 1.05) * rEdge,
        'rgba(86, 240, 255, 0.78)', '#ffffff', 1.8, Math.floor(S5O.clock * 36) + seedBase, false
      );
    }
    ctx.restore();

    // 4. Sleek micro Shield-Charge Bar tucked above the bubble (only while active & on-screen!)
    if (!broken && e.y > topY() + 14 && e.y < viewHVal() - 14) {
      const bw = e.type === 's5station' ? 78 : (HEAVY_TYPES.has(e.type) ? 48 : 34);
      const bh = 4;
      const bx = Math.round(e.x - bw * 0.5);
      const by = Math.max(topY() + 6, Math.round(e.y - rad - 6));
      ctx.save();
      ctx.fillStyle = 'rgba(6, 10, 24, 0.86)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx.strokeStyle = low ? 'rgba(255, 92, 188, 0.85)' : 'rgba(92, 245, 255, 0.82)';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx - 1.5, by - 1.5, bw + 3, bh + 3);
      const fw = Math.max(1, Math.round(bw * frac));
      ctx.fillStyle = low ? '#ff58b8' : (hitK > 0.2 ? '#ffffff' : '#4cf4ff');
      ctx.fillRect(bx, by, fw, bh);
      ctx.fillStyle = '#e8ffff';
      ctx.fillRect(bx, by, fw, 1);
      ctx.restore();
    }
    return true;
  }

  if (S5O.base.shieldLayer) {
    drawEnemyShieldLayer = function (e, front) {
      if (isS5() && e && e._esh && !isBossOrSpecial(e)) {
        return drawS5CosmicBubbleShield(e, front);
      }
      return S5O.base.shieldLayer.apply(this, arguments);
    };
  }
  if (S5O.base.shieldBack) {
    drawEnemyShieldBack = function (e) {
      if (isS5() && e && e._esh && !isBossOrSpecial(e)) {
        return drawS5CosmicBubbleShield(e, false);
      }
      return S5O.base.shieldBack.apply(this, arguments);
    };
  }
  if (S5O.base.shieldFront) {
    drawEnemyShieldFront = function (e) {
      if (isS5() && e && e._esh && !isBossOrSpecial(e)) {
        return drawS5CosmicBubbleShield(e, true);
      }
      return S5O.base.shieldFront.apply(this, arguments);
    };
  }

  function drawS5EliteHealthBar(e) {
    if (!isLive(e) || !HEAVY_TYPES.has(e.type) || isBossOrSpecial(e)) return;
    if (e._esh && e._esh.phase !== 'broken' && e._esh.energy > 0) return; // Clean: never double-bar while shield bar is active!
    if (e.y < topY() + 10 || e.y > viewHVal() - 10) return;
    const maxhp = Math.max(1, e._maxhp || e.maxhp || e.hp || 1);
    const ratio = clamp(e.hp / maxhp, 0, 1);
    if (ratio <= 0) return;
    const isCyan = e.type === 's5repair' || e.type === 's5gravity';
    const bw = e.type === 's5station' ? 92 : 54;
    const bh = e.type === 's5station' ? 6 : 5;
    const bx = Math.round(e.x - bw * 0.5);
    const by = Math.max(topY() + 6, Math.round(e.y - (e._drawH || e.h || 72) * 0.44 - 10));

    ctx.save();
    ctx.fillStyle = 'rgba(8, 8, 18, 0.88)';
    ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
    ctx.strokeStyle = isCyan ? 'rgba(95, 245, 255, 0.72)' : 'rgba(210, 115, 255, 0.72)';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx - 1.5, by - 1.5, bw + 3, bh + 3);
    const fw = Math.max(1, Math.round(bw * ratio));
    ctx.fillStyle = ratio < 0.30 ? '#ff4664' : (isCyan ? '#3cf0ff' : '#c658ff');
    ctx.fillRect(bx, by, fw, bh);
    ctx.fillStyle = ratio < 0.30 ? '#ffc0cb' : (isCyan ? '#d0ffff' : '#f2c8ff');
    ctx.fillRect(bx, by, fw, 1);
    ctx.restore();
    S5O.stat.eliteBars++;
  }

  function drawSoftHitFlash(e, flashVal) {
    if (!e || e.dead || flashVal <= 0) return;
    const isFire = !!(e._hitCol && String(e._hitCol).toLowerCase().includes('ff3') || e._burnT > 0);
    const alpha = clamp(flashVal * (isFire ? 4.2 : 2.6), 0.14, isFire ? 0.56 : 0.34);

    if (COMET_TYPES.has(e.type)) {
      const k = e.type === 'cometmega' ? 'ns9c_mega_idle' : e.type === 'cometbig' ? 'ns9c_big_idle' : 'ns9c_sm_idle';
      const im = typeof XART !== 'undefined' && XART.rdy(k) ? XART.get(k) : null;
      if (im) {
        const w = (e._drawW || e.w * (e._foot || 1.65)), h = (e._drawH || e.h * (e._foot || 1.65));
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = alpha * 0.85;
        ctx.translate(Math.round(e.x), Math.round(e.y));
        if (e.spin) ctx.rotate(e.spin);
        ctx.drawImage(im, -w / 2, -h / 2, w, h);
        ctx.restore();
      }
      return;
    }

    if (e._s5r14 && fighterSkin(e.type)) {
      const sk = fighterSkin(e.type);
      const im = typeof XART !== 'undefined' ? XART.get(sk.key + '_hit') : null;
      if (im && im.complete && im.naturalWidth) {
        const bankRow = e._s5r14Rendered ? e._s5r14Rendered.bankRow : 2;
        const rot = (typeof e._s5r14.head === 'number') ? e._s5r14.head - Math.PI / 2 : 0;
        const sy = im.height >= sk.h * 5 ? bankRow * sk.h : 0;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(Math.round(e.x), Math.round(e.y));
        if (Math.abs(rot) > 0.005) ctx.rotate(rot);
        ctx.drawImage(im, 0, sy, sk.w, sk.h, -sk.w / 2, -sk.h / 2, sk.w, sk.h);
        ctx.restore();
      }
      return;
    }

    if (e._s511 && e._s511Rendered && typeof S511_ART !== 'undefined') {
      const m = S511_ART.models?.[e._s511.model];
      if (!m || !m.bank) return;
      const B = m.bank;
      const a = typeof s511Angle === 'function' ? s511Angle(e) : Math.PI / 2;
      const sz = e._s511Rendered.size || m.spanWorld || 96;
      const col = typeof hitFlashColor === 'function' ? hitFlashColor(e) : '#ffffff';
      ctx.save();
      ctx.globalAlpha = alpha;
      if (m.reuse && typeof r46Blit === 'function') r46Blit(B, e._s511Rendered.frame || 0, a, e.x, e.y, sz, col);
      else if (typeof v31Blit === 'function') v31Blit(B, e._s511Rendered.frame || 0, a, e.x, e.y, sz, col);
      ctx.restore();
    }
  }

  // Draw crisp 16-bit crimson chevron danger lane ahead of Scythe-Ramming Nebula-Darts!
  function drawRammerChevrons(e) {
    if (!isLive(e) || e.type !== 's5rammer' || !e._s5r14 || e._s5r14.phase !== 'ram-tell') return;
    if (typeof XART === 'undefined' || !XART.rdy('s5ab_chevron')) return;
    const im = XART.get('s5ab_chevron');
    const S = e._s5r14;
    const pulse = 0.55 + 0.45 * Math.sin(S5O.clock * 32);
    for (let i = 1; i <= 3; i++) {
      const d = 64 + i * 74 + ((S5O.clock * 220) % 74);
      const cx = e.x + Math.cos(S.head) * d;
      const cy = e.y + Math.sin(S.head) * d;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = pulse;
      ctx.translate(Math.round(cx), Math.round(cy));
      ctx.rotate(S.head - Math.PI / 2);
      ctx.drawImage(im, -18, -28, 36, 56);
      ctx.restore();
    }
  }

  if (S5O.base.drawEnemy) {
    drawEnemy = function (e) {
      if (isS5() && e && !e.dead && (COMET_TYPES.has(e.type) || e._s5r14 || e._s511)) {
        const savedFlash = e.flash || 0;
        if (savedFlash > 0) e.flash = 0;
        const sc = (e._s5Form && e._s5FormScale && e._s5FormScale !== 1) ? e._s5FormScale : 1;
        let r;
        ctx.save();
        if (sc !== 1) {
          ctx.translate(Math.round(e.x), Math.round(e.y));
          ctx.scale(sc, sc);
          ctx.translate(-Math.round(e.x), -Math.round(e.y));
        }
        try {
          r = S5O.base.drawEnemy.apply(this, arguments);
        } finally {
          if (savedFlash > 0) e.flash = savedFlash;
        }
        drawRammerChevrons(e);
        drawS5PixelGlow(e);
        if (savedFlash > 0) drawSoftHitFlash(e, savedFlash);
        ctx.restore();
        drawS5EliteHealthBar(e);
        return r;
      }
      return S5O.base.drawEnemy.apply(this, arguments);
    };
  }

  if (S5O.base.drawBullets) {
    drawBullets = function () {
      const r = S5O.base.drawBullets.apply(this, arguments);
      if (isS5()) drawSpaceCombatFX();
      return r;
    };
  }

  // Replace chunky orange fire shock rings in Space (Stage 5) with crisp cosmic plasma rings!
  if (typeof spawnShockRing === 'function') {
    const _origS5Shock = spawnShockRing;
    spawnShockRing = function (x, y, r, flavour) {
      if (isS5()) {
        S5O.warpRings.push({
          x, y, t: 0, dur: 0.36,
          r0: Math.max(8, (r || 50) * 0.18),
          r1: Math.min(96, Math.max(38, (r || 50) * 0.95)),
          col: flavour === 'blue' ? '#68f2ff' : '#c87cff'
        });
        if (S5O.warpRings.length > 24) S5O.warpRings.shift();
        return;
      }
      return _origS5Shock.apply(this, arguments);
    };
  }

  // Replace giant flat yellow FOV cones in Space (Stage 5) with sleek violet-cyan cosmic laser sightlines!
  if (typeof combatWarningDraw === 'function') {
    const _origS5Warn = combatWarningDraw;
    combatWarningDraw = function (owner, q) {
      if (isS5() && owner && q && q.progress != null && !owner._boss && !owner._mini) {
        const k = clamp(q.progress, 0, 1);
        const ang = Math.atan2((q.ey ?? q.y + 100) - q.y, (q.ex ?? q.x) - q.x);
        const len = Number.isFinite(q.len) ? q.len : 560;
        const ex = q.x + Math.cos(ang) * len, ey = q.y + Math.sin(ang) * len;
        const pulse = 0.5 + 0.5 * Math.sin(S5O.clock * 28);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(185, 115, 255,' + (0.30 + k * 0.55 * pulse).toFixed(3) + ')';
        ctx.lineWidth = 1.5 + k * 2.1;
        ctx.beginPath();
        ctx.moveTo(q.x, q.y);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.fillStyle = 'rgba(220, 245, 255,' + (0.45 + k * 0.50).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(q.x, q.y, 3.2 + k * 4.8, 0, TAU);
        ctx.fill();
        ctx.restore();
        return;
      }
      return _origS5Warn.apply(this, arguments);
    };
  }

  window.__BOF_STAGE5_OVERHAUL_1220 = S5O;
})();
