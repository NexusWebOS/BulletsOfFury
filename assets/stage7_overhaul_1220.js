"use strict";
/* ============================================================================
   STAGE 7 — NOT ANOTHER SEWER LEVEL: DIRECTOR'S CUT v4 (stage7_overhaul_1220.js)
   Clean, Spacious, Crisp-TTK Arcade Overhaul:
   1. NO HARRIER / BIO-CARRIER on Stage 7 (removed completely per Mike).
   2. Grounded 1-Frame-Hull Modular Rolling Tanks (Dual-Missile, Charcoal
      Rapid-Missile, Acid-Spitter): hulls stay 100% upright on concrete tracks
      synced to actual terrain scroll delta (ZERO moonwalking/scrolling drift!),
      rolling forward smoothly and planting treads dead-still on the floor while
      only their modular turrets rotate to aim & fire.
   3. Crisp Arcade TTK (~40% less bullet-sponge HP across regular units, tanks,
      turrets, and giant shields) + Wave-Clear Pacing so tough enemies never
      pile up across waves.
   4. Lane-Locked MG Ships & Anti-Overlap Separation: disables chaotic sine
      circling & barrel-rolls on cp22relay / cp22slime so rotating MG gunships
      NEVER overlap each other or hover over tanks (strong air-to-air AND
      air-to-tank separation + max 2 simultaneous FOV warnings).
   5. Cohesive HQ 16-bit roster art (Acid Wasp, Dual/Rapid Missile Tanks,
      Acid-Spitter Tank, Toxic Twin-MG / Bio-Laser / Sludge-Plasma Turrets,
      Curving Bio-Missiles, Spinning Acid Orbs -> Drifting Acid Mist Clouds,
      24 Zero-Bloat Destructible Sewer Props) + True Pixel-Extracted Glow +
      Non-Blinding Translucent Hit Flashes (regular units + Sumpjaw Pair) +
      World-Space Toxic-Green Elite HP Bars + 34% Sewer-Gloom Boss Darken.
   ============================================================================ */
(function () {
  if (window.__BOF_STAGE7_OVERHAUL_1220) return;

  window.SC13_OFF_7 = 1;
  window.WV13_OFF_7 = 1;

  const HQ_BASE = "assets/game/levels/stage_07/hq_overhaul/";
  const HQ_ASSETS = {
    s7hq_vat_intact:       "vat_intact.png",
    s7hq_vat_wreck:        "vat_wreck.png",
    s7hq_valve_intact:     "valve_intact.png",
    s7hq_valve_wreck:      "valve_wreck.png",
    s7hq_barrel_intact:    "acid_barrel_cluster.png",
    s7hq_barrel_wreck:     "acid_barrel_crater.png",
    s7hq_atank_hull:       "acid_tank_hull.png",
    s7hq_atank_turret:     "acid_tank_turret.png",
    s7hq_atank_wreck:      "acid_tank_wreck.png",
    s7hq_ptur_base:        "pipe_turret_base.png",
    s7hq_ptur_head:        "pipe_turret_head.png",
    s7hq_tur_mg:           "s7_turret_mg.png",
    s7hq_tur_laser:        "s7_turret_laser.png",
    s7hq_wasp:             "acid_wasp.png",
    s7hq_mtank_hull:       "toxic_msl_tank_hull.png",
    s7hq_mtank_turret:     "toxic_msl_tank_turret.png",
    s7hq_rtank_hull:       "toxic_rapid_tank_hull.png",
    s7hq_rtank_turret:     "toxic_rapid_tank_turret.png",
    s7hq_missile_strip:    "toxic_missile_strip.png",
    s7hq_orb_strip:        "toxic_orb_strip.png",
    s7hq_cloud_strip:      "acid_cloud_strip.png",
    s7hq_thr_strip:        "bio_thruster_strip.png",
  };
  const HQ_KEYS = Object.keys(HQ_ASSETS);
  if (typeof XART !== "undefined" && XART._src) {
    for (const [k, fn] of Object.entries(HQ_ASSETS)) XART._src[k] = HQ_BASE + fn;
  }

  // Crisp, airy proportions for Stage 7 s711 units
  const SLEEK_SPANS = {
    relay: 102, slime: 90, missilejet: 98, crescent: 88,
    barge: 146, brood: 158, crawler: 90, tank: 82,
  };
  function applySleekS711Spans() {
    if (typeof S711_ART !== "undefined" && S711_ART && S711_ART.models) {
      for (const [m, sp] of Object.entries(SLEEK_SPANS)) {
        if (S711_ART.models[m]) S711_ART.models[m].spanWorld = sp;
      }
    }
  }
  applySleekS711Spans();

  // True Pixel-Extracted Emissive Glow Cache (BOF Ruleset §1.1)
  const GLOW_CACHE = Object.create(null);
  function getPixelGlowMask(key) {
    if (GLOW_CACHE[key] !== undefined) return GLOW_CACHE[key];
    if (typeof XART === "undefined" || !XART.rdy || !XART.rdy(key)) return null;
    const im = XART.get(key);
    const w = im?.naturalWidth || im?.width || 0;
    const h = im?.naturalHeight || im?.height || 0;
    if (!w || !h) return null;
    try {
      const cv = document.createElement("canvas");
      cv.width = w; cv.height = h;
      const g = cv.getContext("2d");
      g.drawImage(im, 0, 0);
      const id = g.getImageData(0, 0, w, h);
      const d = id.data;
      let count = 0;
      for (let i = 0; i < d.length; i += 4) {
        const a = d[i + 3];
        if (a < 40) { d[i + 3] = 0; continue; }
        const r = d[i], gr = d[i + 1], b = d[i + 2];
        const isToxicGlow = (gr > 115 && gr > r + 18 && gr > b + 28) || (gr > 175 && r > 130 && b < 110);
        if (isToxicGlow) {
          d[i] = Math.min(255, Math.round(r * 0.85 + 60));
          d[i + 1] = 255;
          d[i + 2] = Math.min(255, Math.round(b * 0.75 + 35));
          d[i + 3] = a;
          count++;
        } else {
          d[i + 3] = 0;
        }
      }
      if (count < 8) { GLOW_CACHE[key] = null; return null; }
      g.putImageData(id, 0, 0);
      GLOW_CACHE[key] = cv;
      return cv;
    } catch (_e) {
      GLOW_CACHE[key] = null;
      return null;
    }
  }

  function blitPixelGlow(key, dx, dy, dw, dh, alpha) {
    const mask = getPixelGlowMask(key);
    if (!mask || alpha <= 0.01) return;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(mask, dx, dy, dw, dh);
    ctx.restore();
  }

  const PROP_SPECS = {
    vat:    { intact: "s7hq_vat_intact",    wreck: "s7hq_vat_wreck",    w: 54, h: 54, hp: 14, score: 450, barrel: false },
    valve:  { intact: "s7hq_valve_intact",  wreck: "s7hq_valve_wreck",  w: 58, h: 58, hp: 16, score: 520, barrel: false },
    barrel: { intact: "s7hq_barrel_intact", wreck: "s7hq_barrel_wreck", w: 44, h: 44, hp: 6,  score: 350, barrel: true  },
  };

  // Scroll-locked strictly onto solid concrete walkways of nst7_master_v3.png (680x4716)
  const SEWER_PROP_LAYOUT = [
    { kind: "vat",    x: 248, mapY: 4470 },
    { kind: "barrel", x: 294, mapY: 4445 },
    { kind: "valve",  x: 426, mapY: 4425 },
    { kind: "barrel", x: 382, mapY: 4400 },
    { kind: "barrel", x: 254, mapY: 4135 },
    { kind: "vat",    x: 242, mapY: 4080 },
    { kind: "valve",  x: 432, mapY: 4055 },
    { kind: "barrel", x: 420, mapY: 4000 },
    { kind: "vat",    x: 246, mapY: 3630 },
    { kind: "barrel", x: 292, mapY: 3600 },
    { kind: "barrel", x: 392, mapY: 3560 },
    { kind: "valve",  x: 432, mapY: 3530 },
    { kind: "valve",  x: 246, mapY: 3250 },
    { kind: "barrel", x: 290, mapY: 3220 },
    { kind: "vat",    x: 432, mapY: 3170 },
    { kind: "barrel", x: 388, mapY: 3145 },
    { kind: "vat",    x: 248, mapY: 2540 },
    { kind: "barrel", x: 294, mapY: 2515 },
    { kind: "valve",  x: 430, mapY: 2430 },
    { kind: "barrel", x: 386, mapY: 2405 },
    { kind: "vat",    x: 246, mapY: 1680 },
    { kind: "barrel", x: 292, mapY: 1655 },
    { kind: "valve",  x: 432, mapY: 1470 },
    { kind: "barrel", x: 388, mapY: 1445 },
  ];

  // 4 Stationary HQ Pipe-Ledge Turrets spaced cleanly apart (max 1 on screen at a time)
  const PIPE_TURRET_LAYOUT = [
    { x: 238, mapY: 3900, side: -1, kind: "mg" },
    { x: 442, mapY: 3280, side:  1, kind: "laser" },
    { x: 238, mapY: 2240, side: -1, kind: "plasma" },
    { x: 442, mapY: 1520, side:  1, kind: "laser" },
  ];

  const HEAVY_TYPES = new Set(["ll18brood", "s7barge", "cp22relay"]);
  const ELITE_TYPES = new Set([
    "ll18brood", "s7barge", "cp22relay", "s7missilejet", "s8crescent",
    "s7tank", "s7pipe", "s7_acid_tank", "s7_msl_tank", "s7_rapid_tank", "s7_pipe_turret"
  ]);
  const GROUND_TANKS = new Set(["s7tank", "s7_acid_tank", "s7_msl_tank", "s7_rapid_tank"]);

  const S7O = {
    clock: 0,
    lastSrcY: null,
    scrollDy: 0,
    clearedForMini: false,
    clearedForBoss: false,
    sepPushes: 0,
    blockedTraffic: 0,
    propsSpawned: 0,
    propsDestroyed: 0,
    barrelChains: 0,
    pipeTurretsSpawned: 0,
    acidTanksSpawned: 0,
    missileTanksSpawned: 0,
    waspsSpawned: 0,
    acidCloudsSpawned: 0,
    postMiniWaves: 0,
    postMiniCd: 2.2,
    eliteBarDraws: 0,
    fovFrameIds: new Set(),
    props: [],
    pendingTurrets: [],
    clouds: [],
    spores: [],
    propInitDone: false,
    act1MaxLive: 0,
    base: {
      load: typeof stageLoadBegin === "function" ? stageLoadBegin : null,
      begin: typeof beginStage === "function" ? beginStage : null,
      spawn: typeof spawnEnemy === "function" ? spawnEnemy : null,
      update: typeof updatePlay === "function" ? updatePlay : null,
      drawEnemy: typeof drawEnemy === "function" ? drawEnemy : null,
      hitEnemy: typeof hitEnemy === "function" ? hitEnemy : null,
      drawBullets: typeof drawBullets === "function" ? drawBullets : null,
      drawLevelMaster: typeof drawLevelMaster === "function" ? drawLevelMaster : null,
      v31Blit: typeof v31Blit === "function" ? v31Blit : null,
      ss116Blit: typeof ss116Blit === "function" ? ss116Blit : null,
      sr110Blit: typeof sr110Blit === "function" ? sr110Blit : null,
      s7ToxicTick: typeof s7ToxicTick === "function" ? s7ToxicTick : null,
      s711Air: typeof s711Air === "function" ? s711Air : null,
      combatWarningDraw: typeof combatWarningDraw === "function" ? combatWarningDraw : null,
      intercept: typeof enemyOrdnanceCanIntercept === "function" ? enemyOrdnanceCanIntercept : null,
    },
  };

  function isS7() {
    return typeof run !== "undefined" && run && run.stage === 7;
  }
  function isLive(e) {
    return !!e && !e.dead && e.hp > 0 && e._dyingT == null;
  }
  function isBossOrSpecial(e, opt) {
    if (!e && !opt) return false;
    if (e && (e._boss || e.boss || e._mini || e._amini || e._s7PipeTurret || e._s7AcidTank || e._s7MslTank)) return true;
    if (opt && (opt._boss || opt._mini)) return true;
    return false;
  }
  function rankIdx() {
    if (typeof target17Rank === "function") return clamp(target17Rank(), 0, 4);
    return diffKey === "furious" || diffKey === "insanity" ? 3 : diffKey === "hard" ? 2 : 1;
  }
  function warmAllHQ() {
    if (typeof XART === "undefined" || !XART.rdy) return;
    for (const k of HQ_KEYS) XART.rdy(k);
  }
  function srcYNow() {
    return typeof levelSrcY === "function" ? levelSrcY() : 0;
  }

  // =========================================================================
  // 0. NON-BLINDING TRANSLUCENT HIT FLASHES + MAX-2 SIMULTANEOUS FOV CAP
  // =========================================================================
  if (S7O.base.v31Blit) {
    v31Blit = function (B, f, a, x, y, size, tint = null, alpha = 1) {
      if (isS7() && tint && typeof tint === "string") {
        const isFire = /ff[4-8]|e[0-9a-f]3|f[0-9a-f]4|red|orange/i.test(tint);
        const flashAlpha = isFire ? 0.54 : 0.28;
        const ok = S7O.base.v31Blit.call(this, B, f, a, x, y, size, null, alpha);
        S7O.base.v31Blit.call(this, B, f, a, x, y, size, tint, alpha * flashAlpha);
        return ok;
      }
      return S7O.base.v31Blit.apply(this, arguments);
    };
  }
  if (S7O.base.ss116Blit) {
    ss116Blit = function (n, f, x, y) {
      if (isS7() && n === "hit") {
        S7O.base.ss116Blit.call(this, "body0", f, x, y);
        ctx.save();
        ctx.globalAlpha *= 0.34;
        const r = S7O.base.ss116Blit.call(this, n, f, x, y);
        ctx.restore();
        return r;
      }
      return S7O.base.ss116Blit.apply(this, arguments);
    };
  }
  if (S7O.base.sr110Blit) {
    sr110Blit = function (k, f, x, y, pivot) {
      if (isS7() && typeof k === "string" && /^rib\d+-hit$/.test(k)) {
        S7O.base.sr110Blit.call(this, k.replace("-hit", "-body"), f, x, y, pivot);
        ctx.save();
        ctx.globalAlpha *= 0.34;
        const r = S7O.base.sr110Blit.call(this, k, f, x, y, pivot);
        ctx.restore();
        return r;
      }
      return S7O.base.sr110Blit.apply(this, arguments);
    };
  }
  if (S7O.base.combatWarningDraw) {
    combatWarningDraw = function (owner, opt) {
      if (isS7() && owner && !owner._boss && !owner.boss && owner !== boss && owner !== subBoss && !owner._sj98) {
        if (!S7O.fovFrameIds.has(owner)) {
          if (S7O.fovFrameIds.size >= 2) return;
          S7O.fovFrameIds.add(owner);
        }
      }
      return S7O.base.combatWarningDraw.apply(this, arguments);
    };
  }
  if (S7O.base.intercept) {
    enemyOrdnanceCanIntercept = function (b) {
      if (b && b._s7BioMissile) return true;
      return S7O.base.intercept.apply(this, arguments);
    };
  }

  // =========================================================================
  // 0B. LANE-LOCKED NON-OVERLAPPING AI FOR cp22relay & cp22slime
  //     Replaces wild sine-circling & barrel-rolls that caused MG ships to
  //     rotate right on top of each other and over ground tanks!
  // =========================================================================
  if (S7O.base.s711Air) {
    s711Air = function (e, dt) {
      if (isS7() && e && e._s711 && (e._s711.model === "relay" || e._s711.model === "slime")) {
        const A = e._s711, K = A.model, r = typeof s711Rank === "function" ? s711Rank() : 1;
        const top = typeof PLAY !== "undefined" ? PLAY.y : 0;
        const L = camLeftX() + 68, R = camRightX() - 68;
        const mid = (L + R) * 0.5;
        // Lock each MG ship to an UNOCCUPIED flank lane (left or right of center tank corridor!)
        // Guarantees two MG ships NEVER share a lane or rotate/overlap on top of each other!
        if (!A._laneLocked) {
          A._laneLocked = true;
          const others = (typeof enemies !== "undefined" && enemies)
            ? enemies.filter(o => o && o !== e && !o.dead && o._dyingT == null && (o.type === "cp22relay" || o.type === "cp22slime"))
            : [];
          const leftBusy = others.some(o => (o._s711?.laneX ?? o.x) < mid);
          const rightBusy = others.some(o => (o._s711?.laneX ?? o.x) >= mid);
          let wantRight = e.x >= mid;
          if (wantRight && rightBusy && !leftBusy) wantRight = false;
          else if (!wantRight && leftBusy && !rightBusy) wantRight = true;
          const laneOffset = K === "relay" ? 156 : 148;
          A.laneX = wantRight ? clamp(mid + laneOffset, L + 36, R) : clamp(mid - laneOffset, L, R - 36);
          A.stopY = top + (wantRight ? 114 : 146);
          A.head = Math.PI / 2;
        }
        // Keep hull & rotary guns aimed strictly straight down — zero spinning over each other!
        A.head = Math.PI / 2;
        if (Array.isArray(A.angles)) {
          for (let gi = 0; gi < A.angles.length; gi++) A.angles[gi] = Math.PI / 2;
        }
        if (typeof s711MountGuns === "function") s711MountGuns(e, dt, false);

        if (A.phase === "entry") {
          const dx = clamp(A.laneX - e.x, -210 * dt, 210 * dt);
          e.x += dx;
          e.y += (K === "relay" ? 155 : 190) * dt;
          if (e.y >= (A.stopY || (top + 118))) {
            if (typeof s711Tell === "function") s711Tell(e, "rev", K === "relay" ? 0.78 : 0.62);
          }
        } else if (A.phase === "rev") {
          const dx = clamp(A.laneX - e.x, -160 * dt, 160 * dt);
          e.x += dx;
          A.rotor += dt * (4 + 16 * clamp(A.t / Math.max(0.1, A.warm || 0.7), 0, 1));
          if (typeof combatWarningTick === "function") combatWarningTick(e, "s711-guns", A.t, A.warm || 0.7);
          if (A.t >= (A.warm || 0.7)) {
            if (typeof s711Phase === "function") s711Phase(e, "fire");
          }
        } else if (A.phase === "fire") {
          const dx = clamp(A.laneX - e.x, -140 * dt, 140 * dt);
          e.x += dx;
          A.rotor += dt * 24;
          // Gentle vertical cruise along its OWN dedicated flank lane — NEVER swings across screen!
          e.y += (K === "relay" ? 36 : 75) * dt;
          if (A.beat <= 0 && typeof s711Ready === "function" && s711Ready(e)) {
            if (K === "slime") {
              // Toxic Skimmer fires twin curving shootable Bio-Missiles cleanly!
              for (const side of [-1, 1]) {
                fireCurvingBioMissile(e, e.x + side * 22, e.y + 24, Math.PI / 2 + side * 0.22, 2.9 + r * 0.25);
              }
              try { Audio.SFX.enemyMissile?.(); } catch (_e) {}
              A.beat = [0.68, 0.58, 0.50][r];
            } else {
              // Heavy Relay fires clean crisp straight-down twin rotary bursts!
              for (let i = 0; i < 2; i++) {
                if (typeof s711Part === "function" && typeof s711Shot === "function") {
                  const tip = s711Part(e, i).tip;
                  s711Shot(e, { x: tip.x, y: tip.y, angle: Math.PI / 2 }, "slug", 5.0, i > 0, i);
                }
              }
              A.beat = [0.22, 0.18, 0.15][r];
            }
            A.round++;
          }
          if (A.round >= (K === "slime" ? 2 : 5) || A.t > 1.85 || e.y > (typeof VH === "number" ? VH : 640) - 140) {
            if (typeof s711Phase === "function") s711Phase(e, "exit");
          }
        } else {
          // Clean smooth peel-off exit along its own side flank (zero 360 looping or crossing!)
          const outDir = A.laneX < mid ? -1 : 1;
          const vx = outDir * 175, vy = K === "relay" ? -195 : 225;
          A.head = Math.atan2(vy, vx);
          e.x += vx * dt;
          e.y += vy * dt;
          if (e.y < top - 140 || e.y > (typeof VH === "number" ? VH : 640) + 120 || e.x < camLeftX() - 120 || e.x > camRightX() + 120) {
            e.dead = true;
          }
        }
        return;
      }
      return S7O.base.s711Air.apply(this, arguments);
    };
  }

  // =========================================================================
  // 1. STAGE 7 CLEAN, SPACIOUS, CRISP-TTK PACING PLAN (ZERO HARRIER!)
  // =========================================================================
  function buildCleanStage7Plan() {
    const W = typeof worldWidth === "function" ? worldWidth() : 680;
    const plan = [];
    const add = (t, fn) => plan.push({ t, done: false, fn });

    // ACT 1 (4.0s - 14.5s): Crisp, calm, spacious intro — max 2-3 light/medium units!
    add(4.0, () => {
      spawnEnemy("s7sampler", W * 0.30, -68, { _side: 1 });
      spawnEnemy("s7sampler", W * 0.70, -104, { _side: -1 });
    });
    add(8.6, () => {
      // Single grounded 1-frame-hull modular rolling Dual-Missile Tank + 1 wall crawler
      spawnMissileTank({ x: 340, rapid: false });
      spawnEnemy("s7pipe", W * 0.14, -84, {});
    });
    add(13.2, () => {
      spawnEnemy("s7skimmer", W * 0.24, -76, { _side: 1 });
      spawnEnemy("s7skimmer", W * 0.76, -112, { _side: -1 });
    });

    // ACT 2 (17.2s - 27.0s): Measured escalation into Sumpjaw Pair (NO overlapping blobs!)
    add(17.4, () => {
      spawnAcidTank({ x: 340 });
      spawnEnemy("s8crescent", W * 0.74, -88, { _side: -1 });
    });
    add(22.2, () => {
      // Spotlight Apex Encounter: Brood Sentinel alone with 1 nimble Acid Wasp
      spawnEnemy("ll18brood", W * 0.50, -108, {});
      spawnEnemy("s7sampler", W * 0.24, -76, { _side: 1 });
    });
    // 26.0s -> ~30s: Clean breather right into Sumpjaw Pair miniboss!

    plan.sort((a, b) => a.t - b.t);
    return plan;
  }

  if (S7O.base.load) {
    stageLoadBegin = function (n, keys) {
      if (n === 7) applySleekS711Spans();
      return S7O.base.load.call(this, n, n === 7 ? [...(keys || []), ...HQ_KEYS] : keys);
    };
  }

  if (S7O.base.begin) {
    beginStage = function (n) {
      if (n === 7) {
        applySleekS711Spans();
        S7O.clock = 0;
        S7O.lastSrcY = null;
        S7O.scrollDy = 0;
        S7O.clearedForMini = false;
        S7O.clearedForBoss = false;
        S7O.sepPushes = 0;
        S7O.blockedTraffic = 0;
        S7O.propsSpawned = 0;
        S7O.propsDestroyed = 0;
        S7O.barrelChains = 0;
        S7O.pipeTurretsSpawned = 0;
        S7O.acidTanksSpawned = 0;
        S7O.missileTanksSpawned = 0;
        S7O.waspsSpawned = 0;
        S7O.acidCloudsSpawned = 0;
        S7O.postMiniWaves = 0;
        S7O.postMiniCd = 2.4;
        S7O.eliteBarDraws = 0;
        S7O.act1MaxLive = 0;
        S7O.props = [];
        S7O.pendingTurrets = PIPE_TURRET_LAYOUT.map(t => ({ ...t, spawned: false }));
        S7O.clouds = [];
        S7O.spores = Array.from({ length: 14 }, (_, i) => ({
          x: i % 2 === 0 ? (24 + Math.random() * 145) : (512 + Math.random() * 145),
          y: Math.random() * 640,
          vy: 14 + Math.random() * 18,
          ph: Math.random() * 6.28,
          r: 1.5 + Math.random() * 2.0,
        }));
        S7O.propInitDone = false;
        warmAllHQ();
      }
      const res = S7O.base.begin.apply(this, arguments);
      if (n === 7 && typeof stagePlan !== "undefined") {
        stagePlan = buildCleanStage7Plan();
        if (typeof SEWER17 !== "undefined" && SEWER17) SEWER17.next = 9999;
        if (typeof S7H10 !== "undefined" && S7H10 && S7H10.wave) S7H10.wave.cd = 9999;
      }
      return res;
    };
  }

  // =========================================================================
  // 2. STAGE 7 ORDNANCE: TOXIC ACID ORBS -> ACID CLOUDS + CURVING BIO-MISSILES
  // =========================================================================
  function spawnAcidCloud(x, y, radius) {
    if (S7O.clouds.length >= 6) S7O.clouds.shift();
    S7O.clouds.push({
      x, y,
      vx: (Math.random() - 0.5) * 14,
      vy: 24 + Math.random() * 10,
      r: radius || 34,
      t: 0,
      life: 2.15,
      hitCd: 0,
      phase: Math.random() * 6.28,
    });
    S7O.acidCloudsSpawned++;
    if (typeof spark === "function") {
      for (let i = 0; i < 6; i++) spark(x + (Math.random() - 0.5) * 24, y + (Math.random() - 0.5) * 24, "#88ff44", 1);
    }
    try { Audio.SFX.combatToxic0927?.(); } catch (_e) {}
  }

  function fireToxicOrb(owner, x, y, angle, spd, burstAfter) {
    const q = eShootT(x, y, angle, spd, "s7acid", { owner, w: 20, h: 20, noMuzzle: true, silent: true });
    if (!q || q.dead) return null;
    q._s7ToxicOrb = true;
    q._s7BurstAt = burstAfter || 1.15;
    q._s7OrbAge = 0;
    q._weaponProof = true;
    q._shootable = false;
    q._noArsenal = true;
    return q;
  }

  function fireCurvingBioMissile(owner, x, y, launchAngle, spd) {
    const q = eShootT(x, y, launchAngle, spd || 2.8, "emissile", { owner, w: 14, h: 26, noMuzzle: true, silent: true });
    if (!q || q.dead) return null;
    q._s7BioMissile = true;
    q._s7MslAge = 0;
    q._s7MslSpd = spd || 2.8;
    q._s7MslMax = (spd || 2.8) + 2.4;
    q._shootable = true;
    q._weaponProof = false;
    q._noArsenal = true;
    q.hp = 1; // crisp shoot-down!
    q.homing = false;
    return q;
  }

  function lobAcidMortarOrb(owner, sx, sy, tx, ty, flight) {
    const dur = flight || 1.15;
    const q = eShootT(sx, sy, Math.PI / 2, 0.01, "s7acid", { owner, w: 22, h: 22, noMuzzle: true, silent: true });
    if (!q || q.dead) return null;
    q.vx = 0; q.vy = 0;
    q._s7ToxicOrb = true;
    q._s7Lob = { sx, sy, tx, ty, t: 0, dur, arc: 80 };
    q._s7OrbAge = 0;
    q._weaponProof = true;
    q._shootable = false;
    q._noArsenal = true;
    if (typeof groundTargetingSpawn === "function") {
      const mk = groundTargetingSpawn({ kind: "missile", owner, x: tx, y: ty, warn: dur, active: 0.18, radius: 28, size: 54, track: false, shake: 0, onImpact: () => {} });
      if (mk) mk._s7AcidRetina = true;
    }
    return q;
  }

  function tickStage7Ordnance(dt) {
    const vh = typeof VH === "number" ? VH : 640;
    const L = typeof camLeftX === "function" ? camLeftX() : 0;
    const R = typeof camRightX === "function" ? camRightX() : 680;
    if (typeof eBullets !== "undefined" && eBullets) {
      for (const q of eBullets) {
        if (!q || q.dead) continue;
        if (q._s7ToxicOrb) {
          q._s7OrbAge = (q._s7OrbAge || 0) + dt;
          if (q._s7Lob) {
            const Lb = q._s7Lob;
            Lb.t += dt;
            const u = clamp(Lb.t / Lb.dur, 0, 1);
            q.x = lerp(Lb.sx, Lb.tx, u);
            q.y = lerp(Lb.sy, Lb.ty, u) - Math.sin(u * Math.PI) * Lb.arc;
            q.vx = 0; q.vy = 0;
            if (u >= 1) {
              q.dead = true;
              if (typeof explode === "function") explode(Lb.tx, Lb.ty, 20, "green");
              spawnAcidCloud(Lb.tx, Lb.ty, 35);
            }
          } else if (q._s7OrbAge >= (q._s7BurstAt || 1.25)) {
            q.dead = true;
            if (q.y > 24 && q.y < vh - 24) spawnAcidCloud(q.x, q.y, 32);
          }
        } else if (q._s7BioMissile) {
          q._s7MslAge = (q._s7MslAge || 0) + dt;
          const curA = Math.atan2(q.vy, q.vx);
          const spd = Math.min(q._s7MslMax || 5.0, Math.hypot(q.vx, q.vy) + 2.2 * dt);
          let nextA = curA;
          if (q._s7MslAge > 0.16 && q._s7MslAge < 2.0 && q.x > L + 10 && q.x < R - 10 && q.y > 10 && q.y < vh - 24) {
            const tgt = (typeof targetShip === "function" ? targetShip(q.x, q.y) : player);
            if (tgt && !tgt.dead) {
              const want = Math.atan2(tgt.y - q.y, tgt.x - q.x);
              const dA = Math.atan2(Math.sin(want - curA), Math.cos(want - curA));
              nextA = curA + clamp(dA, -1.65 * dt, 1.65 * dt);
            }
          }
          q.vx = Math.cos(nextA) * spd;
          q.vy = Math.sin(nextA) * spd;
        }
      }
    }
    for (const c of S7O.clouds) {
      c.t += dt;
      c.hitCd = Math.max(0, c.hitCd - dt);
      c.x += (c.vx + Math.sin(c.t * 3.2 + c.phase) * 12) * dt;
      c.y += c.vy * dt;
      if (c.t > 0.18 && c.t < c.life - 0.35 && c.hitCd <= 0 && typeof player !== "undefined" && player && !player.dead && !player.out) {
        if (Math.hypot(player.x - c.x, player.y - c.y) < c.r * 0.64) {
          c.hitCd = 0.55;
          if (typeof playerHit === "function") playerHit("toxic acid cloud");
        }
      }
    }
    S7O.clouds = S7O.clouds.filter(c => c.t < c.life && c.y < vh + 60);
  }

  function drawAcidClouds() {
    if (!S7O.clouds.length) return;
    const im = XART.rdy("s7hq_cloud_strip") ? XART.get("s7hq_cloud_strip") : null;
    for (const c of S7O.clouds) {
      const fadeIn = clamp(c.t / 0.22, 0, 1);
      const fadeOut = clamp((c.life - c.t) / 0.45, 0, 1);
      const alpha = fadeIn * fadeOut;
      const sc = (0.78 + 0.24 * Math.sin(Math.min(1, c.t / 0.4) * Math.PI * 0.5)) * (c.r / 35);
      const sz = Math.round(84 * sc);
      ctx.save();
      ctx.globalAlpha = 0.70 * alpha;
      if (im) {
        const fi = Math.floor((S7O.clock * 9 + c.phase) % 4);
        ctx.drawImage(im, fi * 128, 0, 128, 128, Math.round(c.x - sz / 2), Math.round(c.y - sz / 2), sz, sz);
      } else {
        ctx.fillStyle = "rgba(110,255,60,0.45)";
        ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 0.50 * alpha;
      ctx.strokeStyle = "#9eff4d";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(Math.round(c.x), Math.round(c.y), Math.round(c.r * 0.68), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // =========================================================================
  // 3. ZERO-BLOAT DESTRUCTIBLE SEWER PROPS & STATIONARY HQ PIPE-LEDGE TURRETS
  // =========================================================================
  function initStage7Props() {
    if (S7O.propInitDone || !isS7()) return;
    S7O.propInitDone = true;
    warmAllHQ();
    for (const cfg of SEWER_PROP_LAYOUT) {
      const sp = PROP_SPECS[cfg.kind];
      if (!sp) continue;
      S7O.props.push({
        kind: cfg.kind, mapX: cfg.x, mapY: cfg.mapY, x: cfg.x, y: -999,
        w: sp.w, h: sp.h, hp: sp.hp, maxhp: sp.hp, score: sp.score, barrel: sp.barrel,
        flash: 0, destroyed: false, beamCd: 0,
      });
      S7O.propsSpawned++;
    }
  }

  function destroyStage7Prop(p, fromChain) {
    if (!p || p.destroyed) return;
    p.destroyed = true;
    p.hp = 0;
    S7O.propsDestroyed++;
    if (typeof score !== "undefined") score += p.score;
    if (typeof stageStats !== "undefined") stageStats.killed++;

    if (p.barrel) {
      S7O.barrelChains++;
      if (typeof explode === "function") explode(p.x, p.y, 60, "green");
      if (typeof spawnShockRing === "function") spawnShockRing(p.x, p.y, 128, "green");
      if (typeof floatText === "function") floatText(p.x, p.y - 16, fromChain ? "ACID CHAIN!" : "BIO-BLAST!", "#9eff4d");
      shake = Math.max(shake || 0, 5.0);
      try { Audio.SFX.explosionBig?.(); Audio.SFX.combatToxic0927?.(); } catch (_e) {}

      for (const other of S7O.props) {
        if (other === p || other.destroyed) continue;
        if (Math.hypot(other.x - p.x, other.y - p.y) <= 135) destroyStage7Prop(other, true);
      }
      if (typeof enemies !== "undefined" && enemies) {
        for (const o of enemies) {
          if (!isLive(o) || o._boss || o._mini) continue;
          if (Math.hypot(o.x - p.x, o.y - p.y) <= 135) {
            if (typeof hitEnemy === "function") hitEnemy(o, 40);
          }
        }
      }
    } else {
      if (typeof explode === "function") explode(p.x, p.y, 40, "green");
      if (typeof spark === "function") {
        for (let i = 0; i < 8; i++) spark(p.x + (Math.random() - 0.5) * 30, p.y + (Math.random() - 0.5) * 30, "#88ff44", 1);
      }
      try { Audio.SFX.explosion?.(); } catch (_e) {}
      if (!fromChain && Math.random() < 0.35 && typeof dropPowerup === "function") {
        try { dropPowerup(p.x, p.y, Math.random() < 0.5 ? "medal" : "missile"); } catch (_e) {}
      }
    }
  }

  function tickStage7Props(dt) {
    if (!S7O.propInitDone) initStage7Props();
    const sy = srcYNow();
    if (sy <= 10) return;
    const top = typeof viewTopY === "function" ? viewTopY() : 0;
    const vh = typeof VH === "number" ? VH : 640;
    const bossBusy = !!(typeof subBossActive !== "undefined" && subBossActive) || !!(typeof bossActive !== "undefined" && bossActive);

    for (const p of S7O.props) {
      p.x = p.mapX;
      p.y = p.mapY - sy;
      p.flash = Math.max(0, p.flash - dt);
      p.beamCd = Math.max(0, p.beamCd - dt);
      if (p.destroyed || bossBusy || p.y < top + 12 || p.y > vh - 18) continue;

      if (typeof pBullets !== "undefined" && pBullets) {
        const rx = p.w * 0.46, ry = p.h * 0.46;
        for (const b of pBullets) {
          if (!b || b.dead || p.destroyed) continue;
          if (b.kind === "beam") {
            if (p.beamCd > 0) continue;
            const rng = typeof playerBeamRange === "function" ? playerBeamRange(b) : null;
            if (rng && p.y + ry >= rng.top && p.y - ry <= rng.bot && Math.abs(p.x - rng.x) <= rx + (rng.half || 10)) {
              p.hp -= Math.max(2, b.dmg || 4);
              p.flash = 0.14; p.beamCd = 0.08;
              if (typeof spark === "function") spark(p.x, p.y, "#c8ff90", 1);
              if (p.hp <= 0) destroyStage7Prop(p, false);
            }
          } else {
            if (Math.abs(b.x - p.x) <= rx + (b.w || 6) * 0.5 && Math.abs(b.y - p.y) <= ry + (b.h || 10) * 0.5) {
              p.hp -= Math.max(1, b.dmg || 2);
              p.flash = 0.14;
              if (!b.pierce && b.kind !== "flame") b.dead = true;
              if (typeof spark === "function") spark(b.x, b.y, "#c8ff90", 1);
              if (typeof weaponHitSfx === "function") weaponHitSfx("normal");
              if (p.hp <= 0) destroyStage7Prop(p, false);
            }
          }
        }
      }
    }
  }

  function drawStage7PropsLayer() {
    if (!isS7() || !S7O.props.length) return;
    const top = typeof viewTopY === "function" ? viewTopY() : 0;
    const vh = typeof VH === "number" ? VH : 640;
    for (const p of S7O.props) {
      const sp = PROP_SPECS[p.kind];
      if (!sp || p.y < top - 90 || p.y > vh + 90) continue;
      const key = p.destroyed ? sp.wreck : sp.intact;
      if (!XART.rdy(key)) continue;
      const im = XART.get(key);
      if (!im) continue;
      const dx = Math.round(p.x - sp.w / 2), dy = Math.round(p.y - sp.h / 2);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(im, dx, dy, sp.w, sp.h);
      if (!p.destroyed && p.flash > 0 && typeof xartTint === "function") {
        const t = xartTint(key, "#d8ffaa", 1);
        if (t) { ctx.globalAlpha = Math.min(0.36, p.flash * 2.8); ctx.drawImage(t, dx, dy, sp.w, sp.h); }
      }
      ctx.restore();
      if (!p.destroyed) {
        const pulse = 0.35 + 0.45 * Math.sin(S7O.clock * (p.barrel ? 8.5 : 4.8) + p.x * 0.08);
        blitPixelGlow(key, dx, dy, sp.w, sp.h, pulse);
      }
    }
  }

  // Stationary HQ Pipe-Ledge Turrets (crisp TTK: 32-48 HP!)
  function tickPendingPipeTurrets() {
    const sy = srcYNow();
    if (sy <= 100) return;
    if ((typeof subBossActive !== "undefined" && subBossActive) || (typeof bossActive !== "undefined" && bossActive)) return;
    const top = typeof viewTopY === "function" ? viewTopY() : 0;
    const rank = rankIdx();
    for (const cfg of S7O.pendingTurrets) {
      if (cfg.spawned) continue;
      const scrY = cfg.mapY - sy;
      if (scrY >= top - 45 && scrY <= top + 160) {
        cfg.spawned = true;
        warmAllHQ();
        const hp = Math.round([28, 34, 40, 48, 56][rank]);
        const e = {
          type: "s7_pipe_turret",
          x: cfg.x, y: scrY, vx: 0, vy: 0,
          w: 56, h: 56, _drawW: 64, _drawH: 64,
          hp, maxhp: hp, _maxhp: hp,
          t: 0, flash: 0, dead: false, score: 1500, dropOk: true,
          pattern: "s7pipeturret", shoots: false, fireCd: 999, fireRate: 999, amp: 0,
          ground: true, _noSep: true, _noHit: false, _v31KeepOffscreen: true, _s7Elite: true,
          _s7PipeTurret: {
            mapX: cfg.x, mapY: cfg.mapY, side: cfg.side, kind: cfg.kind || "plasma",
            angle: Math.PI / 2, phase: "idle", t: 0, cd: 0.48,
            shotsLeft: 0, shotGap: 0, recoil: 0, aimAngle: Math.PI / 2,
          },
        };
        enemies.push(e);
        S7O.pipeTurretsSpawned++;
      }
    }
  }

  function tickPipeTurret(e, dt) {
    const T = e._s7PipeTurret;
    if (!T || e.dead || e._dyingT != null) return;
    const sy = srcYNow();
    if (sy <= 10) return;
    const top = typeof viewTopY === "function" ? viewTopY() : 0;
    const vh = typeof VH === "number" ? VH : 640;
    e.x = T.mapX;
    e.y = T.mapY - sy;
    T.t += dt;
    T.recoil = Math.max(0, T.recoil - dt * 28);
    e.flash = Math.max(0, (e.flash || 0) - dt);

    if (e.y > vh + 85) { e.dead = true; return; }
    const bossBusy = !!(typeof subBossActive !== "undefined" && subBossActive) || !!(typeof bossActive !== "undefined" && bossActive);
    const onScreen = !bossBusy && e.y > top + 20 && e.y < vh - 42;
    e._noHit = !onScreen;
    if (!onScreen) return;

    const rank = rankIdx();
    const tgt = (typeof targetShip === "function" ? targetShip(e.x, e.y) : player) || { x: 340, y: 480 };
    const wantA = Math.atan2(tgt.y - e.y, tgt.x - e.x);
    const dA = Math.atan2(Math.sin(wantA - T.angle), Math.cos(wantA - T.angle));
    T.angle += clamp(dA, -3.4 * dt, 3.4 * dt);

    if (T.phase === "idle") {
      T.cd -= dt;
      if (T.cd <= 0) {
        T.phase = "tell"; T.t = 0; T.aimAngle = T.angle;
        try { Audio.SFX.bossWeaponCharge?.(); } catch (_e) {}
      }
    } else if (T.phase === "tell") {
      const warm = T.kind === "laser" ? [0.80, 0.72, 0.64, 0.56, 0.50][rank] : [0.68, 0.60, 0.52, 0.46, 0.40][rank];
      if (T.t < warm * 0.60) T.aimAngle = T.angle;
      if (typeof combatWarningTick === "function") combatWarningTick(e, "s7-ptur", T.t, warm);
      if (T.t >= warm) {
        T.phase = "fire"; T.t = 0;
        T.shotsLeft = T.kind === "mg" ? 4 : T.kind === "laser" ? 2 : 3;
        T.shotGap = 0;
      }
    } else if (T.phase === "fire") {
      T.shotGap -= dt;
      if (T.shotsLeft > 0 && T.shotGap <= 0) {
        const a = T.aimAngle;
        const px = -Math.sin(a), py = Math.cos(a);
        const spd = (T.kind === "laser" ? 5.0 : 4.4) + rank * 0.28;
        if (T.kind === "laser") {
          const mx = e.x + Math.cos(a) * 34, my = e.y + Math.sin(a) * 34;
          const q = eShootT(mx, my, a, spd, "s7laser", { owner: e, w: 10, h: 26, silent: false });
          if (q && !q.dead) { q._weaponProof = true; q._shootable = false; }
          if (typeof spark === "function") spark(mx, my, "#b4ff70", 2);
          T.shotGap = 0.24;
        } else {
          const offsets = T.kind === "mg" ? [-10, 10] : [-8, 8];
          for (const off of offsets) {
            const mx = e.x + Math.cos(a) * 32 + px * off;
            const my = e.y + Math.sin(a) * 32 + py * off;
            const q = eShootT(mx, my, a, spd, T.kind === "mg" ? "mg" : "s7laser", { owner: e, w: 7, h: 18, silent: off > 0 });
            if (q && !q.dead) { q._weaponProof = true; q._shootable = false; }
            if (typeof spark === "function") spark(mx, my, "#a8ff60", 1);
          }
          T.shotGap = T.kind === "mg" ? 0.14 : 0.18;
        }
        T.recoil = 5.5;
        T.shotsLeft--;
        try { (T.kind === "laser" ? Audio.SFX.enemyHeavyLaser : Audio.SFX.enemyMachineGunHeavy)?.(); } catch (_e) {}
      }
      if (T.shotsLeft <= 0 && T.shotGap <= 0) {
        T.phase = "idle"; T.t = 0;
        T.cd = [1.95, 1.65, 1.42, 1.22, 1.05][rank];
      }
    }
  }

  function drawPipeTurret(e) {
    const T = e._s7PipeTurret;
    if (!T || e.dead || e._dyingT != null) return false;
    const top = typeof viewTopY === "function" ? viewTopY() : 0;
    const vh = typeof VH === "number" ? VH : 640;
    if (e.y < top - 70 || e.y > vh + 70) return true;
    const headKey = T.kind === "mg" ? "s7hq_tur_mg" : T.kind === "laser" ? "s7hq_tur_laser" : "s7hq_ptur_head";
    if (!XART.rdy("s7hq_ptur_base") || !XART.rdy(headKey)) return false;
    const bIm = XART.get("s7hq_ptur_base"), hIm = XART.get(headKey);
    const tellGlow = T.phase === "tell" || T.phase === "fire";
    const glowAlpha = tellGlow ? (0.58 + 0.42 * Math.sin(S7O.clock * 28)) : (0.28 + 0.25 * Math.sin(S7O.clock * 6.5));

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const bx = Math.round(e.x - 32), by = Math.round(e.y - 32);
    ctx.drawImage(bIm, bx, by, 64, 64);
    blitPixelGlow("s7hq_ptur_base", bx, by, 64, 64, glowAlpha * 0.85);

    const rx = -Math.cos(T.angle) * T.recoil;
    const ry = -Math.sin(T.angle) * T.recoil;
    ctx.save();
    ctx.translate(Math.round(e.x + rx), Math.round(e.y + ry));
    ctx.rotate(T.angle - Math.PI / 2);
    ctx.drawImage(hIm, -30, -28, 60, 70);
    blitPixelGlow(headKey, -30, -28, 60, 70, glowAlpha);
    if (e.flash > 0 && typeof xartTint === "function") {
      const f = xartTint(headKey, "#d8ffaa", 1);
      if (f) { ctx.globalAlpha = Math.min(0.34, e.flash * 2.8); ctx.drawImage(f, -30, -28, 60, 70); }
    }
    ctx.restore();

    if (T.phase === "tell" && typeof combatWarningDraw === "function") {
      combatWarningDraw(e, {
        x: e.x, y: e.y,
        ex: e.x + Math.cos(T.aimAngle) * 650, ey: e.y + Math.sin(T.aimAngle) * 650,
        progress: clamp(T.t / 0.55, 0, 1), width: T.kind === "laser" ? 24 : 18,
      });
    }
    ctx.restore();
    return true;
  }

  // =========================================================================
  // 4. GROUNDED 1-FRAME-HULL MODULAR ROLLING TANKS (ZERO SCROLLING DRIFT!)
  //    Treads stay 100% synced to real terrain scrollDy: rolls forward cleanly
  //    to its concrete firing spot, PLANTS dead-still on the concrete floor
  //    (moving strictly with terrain scrollDy, ZERO moonwalking!) while ONLY
  //    its modular turret rotates to aim & fire!
  // =========================================================================
  function spawnMissileTank(w) {
    if (!isS7()) return null;
    if ((typeof subBossActive !== "undefined" && subBossActive && subBoss && !subBoss.dead) ||
        (typeof bossActive !== "undefined" && bossActive && boss && !boss.dead)) return null;
    warmAllHQ();
    const rapid = !!w.rapid;
    const rank = rankIdx();
    const coop = (typeof coopActive === "function" && coopActive()) ? 1.3 : 1.0;
    // Crisp, punchy TTK (no bullet sponges!)
    const hp = Math.round((rapid ? [50, 60, 72, 84, 96][rank] : [38, 46, 56, 66, 76][rank]) * coop);
    const x = clamp(w.x || 340, 304, 376);

    const e = {
      type: rapid ? "s7_rapid_tank" : "s7_msl_tank",
      x, y: -70, vx: 0, vy: 0,
      w: 74, h: 84, _drawW: 74, _drawH: 84,
      hp, maxhp: hp, _maxhp: hp,
      t: 0, flash: 0, dead: false, score: rapid ? 2400 : 1850, dropOk: true,
      pattern: "s7msltank", shoots: false, fireCd: 999, fireRate: 999, amp: 0,
      ground: true, _tank: true, _noSep: true, _s7Elite: true, _v31KeepOffscreen: true,
      _s7MslTank: {
        rapid,
        turretAngle: Math.PI / 2,
        recoil: 0, phase: "roll", t: 0, cd: 0.35, shotsLeft: 0, shotGap: 0,
        rollPhase: 0,
      },
    };
    enemies.push(e);
    S7O.missileTanksSpawned++;
    if (typeof stageStats !== "undefined") stageStats.spawned++;
    return e;
  }

  function tickMissileTank(e, dt) {
    const T = e._s7MslTank;
    if (!T || e.dead || e._dyingT != null) return;
    T.t += dt;
    T.recoil = Math.max(0, T.recoil - dt * 24);
    e.x = clamp(e.x, 300, 380);
    const top = typeof PLAY !== "undefined" ? PLAY.y : 0;
    const vh = typeof VH === "number" ? VH : 640;
    const rank = rankIdx();
    const tgt = (typeof targetShip === "function" ? targetShip(e.x, e.y) : player) || { x: 340, y: 480 };

    const wantA = Math.atan2(tgt.y - e.y, tgt.x - e.x);
    const dA = Math.atan2(Math.sin(wantA - T.turretAngle), Math.cos(wantA - T.turretAngle));
    T.turretAngle += clamp(dA, -4.4 * dt, 4.4 * dt);

    // Sync treads 100% to terrain scroll! Roll forward smoothly onto screen, then PLANT cleanly on concrete!
    const groundDy = S7O.scrollDy || (38 * dt);
    if (T.phase === "roll") {
      e.y += groundDy + 44 * dt;
      T.rollPhase += dt * 16;
      if (e.y >= top + 128) { T.phase = "planted"; T.t = 0; T.cd = 0.28; }
    } else if (T.phase === "planted") {
      e.y += groundDy; // 100% planted dead-still on concrete tiles — ZERO sliding!
      if (e.y > vh + 85) { e.dead = true; return; }
      T.cd -= dt;
      if (T.cd <= 0 && e.y > top + 34 && e.y < vh - 95) {
        T.phase = "lock"; T.t = 0;
        const warm = [0.76, 0.68, 0.60, 0.52, 0.46][rank];
        T.warm = warm;
        if (typeof enemyLockOn === "function") enemyLockOn(e, warm, { fire: () => {} });
        try { Audio.SFX.bossWeaponCharge?.(); } catch (_e) {}
      }
    } else if (T.phase === "lock") {
      e.y += groundDy;
      if (T.t >= (T.warm || 0.56)) {
        T.phase = "fire"; T.t = 0;
        T.shotsLeft = T.rapid ? 4 : 2;
        T.shotGap = 0;
      }
    } else if (T.phase === "fire") {
      e.y += groundDy;
      T.shotGap -= dt;
      if (T.shotsLeft > 0 && T.shotGap <= 0) {
        const idx = (T.rapid ? 4 : 2) - T.shotsLeft;
        const side = idx % 2 === 0 ? -1 : 1;
        const a = T.turretAngle;
        const px = -Math.sin(a), py = Math.cos(a);
        const mx = e.x + Math.cos(a) * 32 + px * side * 16;
        const my = e.y + Math.sin(a) * 32 + py * side * 16;
        fireCurvingBioMissile(e, mx, my, a + side * 0.24, 2.7 + rank * 0.20);
        if (typeof spark === "function") spark(mx, my, "#a8ff60", 2);
        T.recoil = 5.5;
        T.shotGap = T.rapid ? 0.14 : 0.20;
        T.shotsLeft--;
        try { Audio.SFX.enemyMissile?.(); } catch (_e) {}
      }
      if (T.shotsLeft <= 0 && T.shotGap <= 0) {
        T.phase = "planted"; T.t = 0;
        T.cd = T.rapid ? [1.80, 1.55, 1.35, 1.18, 1.02][rank] : [2.15, 1.90, 1.65, 1.42, 1.25][rank];
      }
    }
    if (e.y > vh + 85) e.dead = true;
  }

  function drawMissileTank(e) {
    const T = e._s7MslTank;
    if (!T || e.dead || e._dyingT != null) return false;
    const hKey = T.rapid ? "s7hq_rtank_hull" : "s7hq_mtank_hull";
    const tKey = T.rapid ? "s7hq_rtank_turret" : "s7hq_mtank_turret";
    if (!XART.rdy(hKey)) return false;
    const hIm = XART.get(hKey);
    const tellGlow = T.phase === "lock" || T.phase === "fire";
    const glowAlpha = tellGlow ? (0.62 + 0.38 * Math.sin(S7O.clock * 28)) : (0.30 + 0.28 * Math.sin(S7O.clock * 6.0));
    // Subtle 1px mechanical engine rumble while treads are actively rolling!
    const vibX = T.phase === "roll" ? Math.round(Math.sin(T.rollPhase) * 0.8) : 0;
    const hx = Math.round(e.x - e.w / 2 + vibX), hy = Math.round(e.y - e.h / 2);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(hIm, hx, hy, e.w, e.h);
    blitPixelGlow(hKey, hx, hy, e.w, e.h, glowAlpha);
    if (e.flash > 0 && typeof xartTint === "function") {
      const f = xartTint(hKey, "#d8ffaa", 1);
      if (f) { ctx.globalAlpha = Math.min(0.36, e.flash * 2.8); ctx.drawImage(f, hx, hy, e.w, e.h); ctx.globalAlpha = 1; }
    }
    if (XART.rdy(tKey)) {
      const tIm = XART.get(tKey);
      const rx = -Math.cos(T.turretAngle) * T.recoil;
      const ry = -Math.sin(T.turretAngle) * T.recoil;
      ctx.save();
      ctx.translate(Math.round(e.x + rx + vibX), Math.round(e.y + ry));
      ctx.rotate(T.turretAngle - Math.PI / 2);
      ctx.drawImage(tIm, -32, -32, 64, 72);
      blitPixelGlow(tKey, -32, -32, 64, 72, glowAlpha);
      if (e.flash > 0 && typeof xartTint === "function") {
        const f = xartTint(tKey, "#d8ffaa", 1);
        if (f) { ctx.globalAlpha = Math.min(0.36, e.flash * 2.8); ctx.drawImage(f, -32, -32, 64, 72); }
      }
      ctx.restore();
    }
    ctx.restore();
    return true;
  }

  // =========================================================================
  // 5. GROUNDED 1-FRAME-HULL MODULAR ACID-SPITTER TANK (CRISP TTK!)
  // =========================================================================
  function spawnAcidTank(w) {
    if (!isS7()) return null;
    if ((typeof subBossActive !== "undefined" && subBossActive && subBoss && !subBoss.dead) ||
        (typeof bossActive !== "undefined" && bossActive && boss && !boss.dead)) return null;
    warmAllHQ();
    const rank = rankIdx();
    const coop = (typeof coopActive === "function" && coopActive()) ? 1.3 : 1.0;
    const turHp = Math.round([32, 38, 44, 52, 60][rank] * coop);
    const hullHp = Math.round(turHp * 0.50);
    const totalHp = turHp + hullHp;
    const x = clamp(w.x || 340, 304, 376);

    const e = {
      type: "s7_acid_tank",
      x, y: -70, vx: 0, vy: 0,
      w: 74, h: 84, _drawW: 74, _drawH: 84,
      hp: totalHp, maxhp: totalHp, _maxhp: totalHp,
      t: 0, flash: 0, dead: false, score: 2200, dropOk: true,
      pattern: "s7acidtank", shoots: false, fireCd: 999, fireRate: 999, amp: 0,
      ground: true, _tank: true, _noSep: true, _s7Elite: true, _v31KeepOffscreen: true,
      _s7AcidTank: {
        turretAngle: Math.PI / 2,
        turretHp: turHp, turretMax: turHp,
        hullHp, hullMax: hullHp,
        turretAlive: true,
        turretFlash: 0, hullFlash: 0,
        recoil: 0, phase: "roll", t: 0, cd: 0.32, shotsLeft: 0, shotGap: 0,
        rollPhase: 0,
      },
    };
    enemies.push(e);
    S7O.acidTanksSpawned++;
    if (typeof stageStats !== "undefined") stageStats.spawned++;
    return e;
  }

  function tickAcidTank(e, dt) {
    const T = e._s7AcidTank;
    if (!T || e.dead || e._dyingT != null) return;
    T.t += dt;
    T.turretFlash = Math.max(0, T.turretFlash - dt);
    T.hullFlash = Math.max(0, T.hullFlash - dt);
    T.recoil = Math.max(0, T.recoil - dt * 26);
    e.x = clamp(e.x, 300, 380);
    const top = typeof PLAY !== "undefined" ? PLAY.y : 0;
    const vh = typeof VH === "number" ? VH : 640;
    const rank = rankIdx();
    const tgt = (typeof targetShip === "function" ? targetShip(e.x, e.y) : player) || { x: 340, y: 480 };

    if (T.turretAlive) {
      const wantA = Math.atan2(tgt.y - e.y, tgt.x - e.x);
      const dA = Math.atan2(Math.sin(wantA - T.turretAngle), Math.cos(wantA - T.turretAngle));
      T.turretAngle += clamp(dA, -4.6 * dt, 4.6 * dt);
    }

    const groundDy = S7O.scrollDy || (38 * dt);
    if (T.phase === "roll") {
      e.y += groundDy + 48 * dt;
      T.rollPhase += dt * 16;
      if (e.y >= top + 96) { T.phase = "planted"; T.t = 0; T.cd = 0.14; }
    } else if (T.phase === "planted") {
      e.y += groundDy; // 100% planted on concrete — ZERO moonwalking!
      if (e.y > vh + 85) { e.dead = true; return; }
      if (!T.turretAlive) return;
      T.cd -= dt;
      if (T.cd <= 0 && e.y > top + 34 && e.y < vh - 95) {
        T.phase = "tell"; T.t = 0;
        try { Audio.SFX.bossWeaponCharge?.(); } catch (_e) {}
      }
    } else if (T.phase === "tell") {
      e.y += groundDy;
      if (!T.turretAlive) { T.phase = "planted"; return; }
      const warm = [0.48, 0.42, 0.36, 0.30, 0.26][rank];
      if (T.t >= warm) { T.phase = "fire"; T.t = 0; T.shotsLeft = 2; T.shotGap = 0; }
    } else if (T.phase === "fire") {
      e.y += groundDy;
      if (!T.turretAlive) { T.phase = "planted"; return; }
      T.shotGap -= dt;
      if (T.shotsLeft > 0 && T.shotGap <= 0) {
        const idx = 2 - T.shotsLeft;
        const ox = idx === 0 ? -44 : 44;
        const tx = clamp(tgt.x + ox, camLeftX() + 56, camRightX() - 56);
        const ty = clamp(tgt.y - 16, top + 180, vh - 58);
        const mx = e.x + Math.cos(T.turretAngle) * 38;
        const my = e.y + Math.sin(T.turretAngle) * 38;
        lobAcidMortarOrb(e, mx, my, tx, ty, 0.88 + idx * 0.14);
        if (idx === 0) fireToxicOrb(e, mx, my, T.turretAngle, 3.6 + rank * 0.22, 0.78);
        if (typeof spark === "function") {
          for (let k = 0; k < 5; k++) spark(mx + (Math.random() - 0.5) * 14, my + (Math.random() - 0.5) * 14, "#a8ff60", 1);
        }
        T.recoil = 6.5;
        T.shotGap = 0.24;
        T.shotsLeft--;
        try { Audio.SFX.combatToxic0927?.(); } catch (_e) {}
      }
      if (T.shotsLeft <= 0 && T.shotGap <= 0) {
        T.phase = "planted"; T.t = 0;
        T.cd = [1.90, 1.60, 1.38, 1.18, 1.02][rank];
      }
    }
    if (e.y > vh + 85) e.dead = true;
  }

  function drawAcidTank(e) {
    const T = e._s7AcidTank;
    if (!T || e.dead || e._dyingT != null) return false;
    const hKey = T.turretAlive ? "s7hq_atank_hull" : "s7hq_atank_wreck";
    if (!XART.rdy(hKey)) return false;
    const hIm = XART.get(hKey);
    const tellGlow = T.phase === "tell" || T.phase === "fire";
    const glowAlpha = tellGlow ? (0.60 + 0.40 * Math.sin(S7O.clock * 28)) : (0.30 + 0.28 * Math.sin(S7O.clock * 5.8));
    const vibX = T.phase === "roll" ? Math.round(Math.sin(T.rollPhase) * 0.8) : 0;
    const hx = Math.round(e.x - e.w / 2 + vibX), hy = Math.round(e.y - e.h / 2);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(hIm, hx, hy, e.w, e.h);
    blitPixelGlow(hKey, hx, hy, e.w, e.h, glowAlpha);
    if (T.hullFlash > 0 && typeof xartTint === "function") {
      const f = xartTint(hKey, "#d8ffaa", 1);
      if (f) { ctx.globalAlpha = Math.min(0.36, T.hullFlash * 2.8); ctx.drawImage(f, hx, hy, e.w, e.h); ctx.globalAlpha = 1; }
    }

    if (T.turretAlive && XART.rdy("s7hq_atank_turret")) {
      const tIm = XART.get("s7hq_atank_turret");
      const rx = -Math.cos(T.turretAngle) * T.recoil;
      const ry = -Math.sin(T.turretAngle) * T.recoil;
      ctx.save();
      ctx.translate(Math.round(e.x + rx + vibX), Math.round(e.y + ry));
      ctx.rotate(T.turretAngle - Math.PI / 2);
      ctx.drawImage(tIm, -34, -34, 68, 86);
      blitPixelGlow("s7hq_atank_turret", -34, -34, 68, 86, glowAlpha);
      if (T.turretFlash > 0 && typeof xartTint === "function") {
        const f = xartTint("s7hq_atank_turret", "#d8ffaa", 1);
        if (f) { ctx.globalAlpha = Math.min(0.36, T.turretFlash * 2.8); ctx.drawImage(f, -34, -34, 68, 86); }
      }
      ctx.restore();
    }
    ctx.restore();
    return true;
  }

  // =========================================================================
  // 6. UPGRADED HQ ACID WASP (REPLACES DATED cp22drone) + EVASION JUKES
  // =========================================================================
  if (S7O.base.s7ToxicTick) {
    s7ToxicTick = function (e, dt) {
      if (isS7() && e && e._cp22Sewer && e.type === "cp22drone" && !e.dead && e._dyingT == null) {
        const S = e._cp22Sewer;
        S.age += dt; S.t += dt;
        e.shoots = false; e._frFlight = false;
        if (!S._arcInit) {
          S._arcInit = true;
          e.w = 54; e.h = 54; e._drawW = 62; e._drawH = 62;
          // Crisp light-fighter HP!
          const crispHp = Math.max(10, Math.round((e.maxhp || 18) * 0.65));
          e.hp = e.maxhp = e._maxhp = crispHp;
          S.side = e.x < (typeof worldWidth === "function" ? worldWidth() : 680) * 0.5 ? 1 : -1;
          S.fireCd = 0.82;
          S.jukeCd = 1.6; S.jukeT = 0; S.jukeDir = 0; S.head = Math.PI / 2;
          S7O.waspsSpawned++;
        }
        S.jukeCd = Math.max(0, S.jukeCd - dt);
        S.jukeT = Math.max(0, S.jukeT - dt);
        if (S.jukeCd <= 0 && S.age > 0.7 && typeof pBullets !== "undefined" && pBullets) {
          for (const b of pBullets) {
            if (!b || b.dead || (b.vy || 0) >= 0) continue;
            if (b.y > e.y && b.y < e.y + 135 && Math.abs(b.x - e.x) < 34) {
              S.jukeDir = b.x < e.x ? 1 : -1; S.jukeT = 0.22; S.jukeCd = 2.6; break;
            }
          }
        }
        const vx = Math.cos(S.age * 2.1) * 135 * S.side + (S.jukeT > 0 ? S.jukeDir * 220 : 0);
        const vy = S.age < 1.1 ? 160 : S.age < 6.2 ? (32 + Math.sin(S.age * 1.8) * 48) : 235;
        e.x = clamp(e.x + vx * dt, camLeftX() + 44, camRightX() - 44);
        e.y += vy * dt;
        const wantHead = Math.atan2(vy, vx);
        S.head += clamp(Math.atan2(Math.sin(wantHead - S.head), Math.cos(wantHead - S.head)), -6.5 * dt, 6.5 * dt);

        S.fireCd -= dt;
        if (S.fireCd <= 0 && e.y > 44 && e.y < (typeof VH === "number" ? VH : 640) - 115) {
          const tgt = (typeof targetShip === "function" ? targetShip(e.x, e.y) : player) || { x: 340, y: 480 };
          const a = Math.atan2(tgt.y - e.y, tgt.x - e.x);
          fireToxicOrb(e, e.x, e.y + 16, a, 3.5 + rankIdx() * 0.20, 0.82);
          S.fireCd = [2.15, 1.85, 1.60, 1.38, 1.20][rankIdx()];
          try { Audio.SFX.combatToxic0927?.(); } catch (_e) {}
        }
        if (e.y > (typeof VH === "number" ? VH : 640) + 65 || S.age > 9.5) e.dead = true;
        return;
      }
      return S7O.base.s7ToxicTick.apply(this, arguments);
    };
  }

  function drawAcidWasp(e) {
    if (!e || e.dead || e._dyingT != null || !XART.rdy("s7hq_wasp")) return false;
    const S = e._cp22Sewer || {};
    const im = XART.get("s7hq_wasp");
    const sz = 62;
    const head = (S.head != null ? S.head : Math.PI / 2) - Math.PI / 2;
    const glow = 0.35 + 0.35 * Math.sin(S7O.clock * 9.5 + e.x * 0.05);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(e.x), Math.round(e.y));
    ctx.rotate(head);
    if (XART.rdy("s7hq_thr_strip")) {
      const thrIm = XART.get("s7hq_thr_strip");
      const fi = Math.floor(S7O.clock * 26) % 4;
      const stretch = S.jukeT > 0 ? 1.45 : 1.0;
      ctx.drawImage(thrIm, fi * 64, 0, 64, 128, -11, -36 * stretch, 22, 32 * stretch);
    }
    ctx.drawImage(im, -sz / 2, -sz / 2, sz, sz);
    blitPixelGlow("s7hq_wasp", -sz / 2, -sz / 2, sz, sz, glow);
    if (e.flash > 0 && typeof xartTint === "function") {
      const f = xartTint("s7hq_wasp", "#d8ffaa", 1);
      if (f) { ctx.globalAlpha = Math.min(0.36, e.flash * 2.8); ctx.drawImage(f, -sz / 2, -sz / 2, sz, sz); }
    }
    ctx.restore();
    return true;
  }

  // =========================================================================
  // 7. UNIFIED HIT HANDLER FOR MODULAR ACID TANKS
  // =========================================================================
  if (S7O.base.hitEnemy) {
    hitEnemy = function (e, dmg) {
      if (!isS7() || !e) return S7O.base.hitEnemy.apply(this, arguments);
      if (e._s7AcidTank) {
        if (e.dead || e._dyingT != null || e._noHit) return false;
        const T = e._s7AcidTank;
        const d = Math.max(1, dmg || 1);
        if (T.turretAlive) {
          T.turretHp = Math.max(0, T.turretHp - d);
          T.turretFlash = 0.16;
          if (T.turretHp <= 0) {
            T.turretAlive = false;
            if (typeof explode === "function") explode(e.x, e.y, 44, "green");
            if (typeof spawnShockRing === "function") spawnShockRing(e.x, e.y, 70, "green");
            if (typeof floatText === "function") floatText(e.x, e.y - 22, "MORTAR BLOWN!", "#9eff4d");
            try { Audio.SFX.explosion?.(); } catch (_e) {}
          }
        } else {
          T.hullHp = Math.max(0, T.hullHp - d);
          T.hullFlash = 0.16;
        }
        e.hp = T.turretHp + T.hullHp;
        if (typeof weaponHitSfx === "function") weaponHitSfx("normal");
        if (typeof stageStats !== "undefined") stageStats.dmgDealt += d;
        if (e.hp <= 0) {
          e.hp = 0;
          spawnAcidCloud(e.x, e.y, 34);
          killEnemy(e);
        }
        return true;
      }
      return S7O.base.hitEnemy.apply(this, arguments);
    };
  }

  // =========================================================================
  // 8. STRICT SPACIOUS TRAFFIC CONTROLLER + CRISP TTK TUNING + POST-MINIBOSS DIRECTOR
  //    NO HARRIER! Clean, wave-clear-paced sewer waves from Sumpjaw -> Portal Warden!
  // =========================================================================
  function tuneStage7TTK(e) {
    if (!e || e._s7TtkDone || e._boss || e.boss || e._mini) return;
    e._s7TtkDone = true;
    // Trim bullet-sponge HP (~38% crisper kill feel across all Stage 7 regular units!)
    const mult = (e.type === "ll18brood" || e.type === "s7barge") ? 0.58 : 0.62;
    if (e.hp > 10) {
      e.hp = e.maxhp = e._maxhp = Math.max(10, Math.round(e.hp * mult));
    }
    if (e._esh && e._esh.max > 0) {
      e._esh.max = e._esh.energy = Math.max(12, Math.round(e._esh.max * 0.48));
    }
  }

  if (S7O.base.spawn) {
    spawnEnemy = function (type, x, y, opt) {
      if (!isS7() || isBossOrSpecial(null, opt)) {
        return S7O.base.spawn.apply(this, arguments);
      }
      if (opt && (opt._modTurret || opt._adaptiveReinforcement)) { S7O.blockedTraffic++; return null; }

      const endScroll = typeof s7mEndScroll === "function" ? s7mEndScroll() : 3466;
      const nearPortal = typeof mapScroll === "number" && mapScroll >= endScroll - 220;
      const bossBusy = !!(
        nearPortal ||
        (typeof subBossActive !== "undefined" && subBossActive && subBoss && !subBoss.dead) ||
        (typeof bossActive !== "undefined" && bossActive && boss && !boss.dead) ||
        (typeof warnT !== "undefined" && warnT > 0 && (warnKind === "sub" || warnKind === "boss"))
      );
      if (bossBusy) { S7O.blockedTraffic++; return null; }

      const st = typeof stageTimer === "number" ? stageTimer : 0;
      const live = (typeof enemies !== "undefined" && enemies) ? enemies.filter(isLive) : [];

      // STRICT ACT-1 CLARITY GUARD (0-14.5s): max 3 combat units, ZERO heavies/giants!
      if (st < 14.5) {
        if (live.length >= 3) { S7O.blockedTraffic++; return null; }
        if (HEAVY_TYPES.has(type) || type === "s7lamprey" || type === "s7canister") {
          S7O.blockedTraffic++; return null;
        }
      }

      // Upgrade any legacy s7tank call into our grounded 1-frame-hull modular rolling tank (MAX 1 tank at a time!)
      if (type === "s7tank") {
        if (live.some(e => GROUND_TANKS.has(e.type))) { S7O.blockedTraffic++; return null; }
        return spawnMissileTank({ x: Number.isFinite(x) ? x : 340, rapid: st >= 36 });
      }

      // Spacious Global Cap (max 3 Normal/Hard, max 4 Furious — never an overcrowded pileup!)
      const globalCap = rankIdx() >= 3 ? 4 : 3;
      if (live.length >= globalCap) { S7O.blockedTraffic++; return null; }

      // Heavy/Giant cap: NEVER stack Brood Sentinel, Toxic Barge, or Relay together!
      const isHeavyCall = HEAVY_TYPES.has(type) || type === "s7lamprey" || type === "s7canister";
      if (isHeavyCall && live.some(e => HEAVY_TYPES.has(e.type))) {
        S7O.blockedTraffic++; return null;
      }

      // MG-ship cap: NEVER stack more than 1 cp22relay or more than 2 cp22relay+cp22slime on screen!
      const isMgCall = type === "s7lamprey" || type === "s7canister" || type === "s7skimmer" || type === "s7serpent" || type === "cp22relay" || type === "cp22slime";
      if (isMgCall && live.filter(e => e.type === "cp22relay" || e.type === "cp22slime").length >= 2) {
        S7O.blockedTraffic++; return null;
      }

      const spawned = S7O.base.spawn.call(this, type, x, y, opt);
      if (spawned) {
        if (ELITE_TYPES.has(spawned.type)) spawned._s7Elite = true;
        tuneStage7TTK(spawned);
      }
      return spawned;
    };
  }

  // Clean Wave-Clear Post-Sumpjaw Director (NO HARRIER! Crisp escalating sewer waves -> Portal Warden)
  function tickPostMinibossDirector(dt) {
    if (typeof subBossDone === "undefined" || !subBossDone) return;
    if ((typeof subBossActive !== "undefined" && subBossActive) || (typeof bossActive !== "undefined" && bossActive) || (typeof bossWarned !== "undefined" && bossWarned)) return;
    const endScroll = typeof s7mEndScroll === "function" ? s7mEndScroll() : 3466;
    if (typeof mapScroll === "number" && mapScroll >= endScroll - 240) return;

    S7O.postMiniCd -= dt;
    if (S7O.postMiniCd > 0) return;
    const live = (typeof enemies !== "undefined" && enemies) ? enemies.filter(isLive) : [];
    // Wave-clear discipline: wait until <= 1 unit remains before launching the next wave!
    if (live.length >= 2) { S7O.postMiniCd = 0.7; return; }

    const W = typeof worldWidth === "function" ? worldWidth() : 680;
    const seq = S7O.postMiniWaves++ % 5;
    if (seq === 0) {
      // Crisp 2-unit Acid Wasp + Missile Jet opener after Sumpjaw
      spawnEnemy("s7sampler", W * 0.28, -70, { _side: 1 });
      spawnEnemy("s7missilejet", W * 0.72, -104, {});
    } else if (seq === 1) {
      // Charcoal Rapid-Missile Stealth Rolling Tank (planted center) + 1 Crescent flanker
      spawnMissileTank({ x: 340, rapid: true });
      spawnEnemy("s8crescent", W * 0.22, -88, { _side: 1 });
    } else if (seq === 2) {
      // Armored Toxic Barge spotlight + 1 Pipe Crawler
      spawnEnemy("s7barge", W * 0.50, -124, {});
      spawnEnemy("s7pipe", W * 0.86, -86, {});
    } else if (seq === 3) {
      // Modular Acid-Spitter Rolling Tank + 1 Heavy Rotary Relay on dedicated left flank
      spawnAcidTank({ x: 372 });
      spawnEnemy("s7lamprey", W * 0.22, -96, { _side: 1 });
    } else {
      // Sleek 2-ship Toxic Skimmer + Crescent pincer
      spawnEnemy("s7skimmer", W * 0.24, -76, { _side: 1 });
      spawnEnemy("s8crescent", W * 0.76, -110, { _side: -1 });
    }
    S7O.postMiniCd = [4.6, 4.2, 3.8, 3.4, 3.1][rankIdx()];
  }

  function clearSewerArenaForBoss() {
    if (typeof enemies === "undefined" || !enemies) return;
    for (const e of enemies) {
      if (!e || e.dead || e._boss || e.boss || e._mini) continue;
      if (e.ground || e._modTurret || e._s7PipeTurret || e._s7AcidTank || e._s7MslTank || e._s711?.model === "ground") {
        if (e.y > 30 && e.y < (typeof VH === "number" ? VH : 640) - 20 && typeof explode === "function") {
          explode(e.x, e.y, 14, "green");
        }
        e.dead = true; e.hp = 0;
      } else {
        e._s7Retreat = true; e.shoots = false; e.fireCd = 99;
      }
    }
  }

  if (S7O.base.update) {
    updatePlay = function (dt) {
      if (isS7()) {
        if (typeof SEWER17 !== "undefined" && SEWER17) SEWER17.next = 9999;
        if (typeof S7H10 !== "undefined" && S7H10 && S7H10.wave) S7H10.wave.cd = 9999;
      }
      const r = S7O.base.update.apply(this, arguments);
      if (!isS7() || typeof state === "undefined" || state !== GS.PLAY) return r;
      const step = Math.min(0.1, Math.max(0, dt || 0));
      S7O.clock += step;
      S7O.fovFrameIds.clear();

      // Track true concrete-floor scroll delta every frame so rolling tanks stay 100% planted (ZERO sliding!)
      const sy = srcYNow();
      if (sy > 10 && S7O.lastSrcY != null && S7O.lastSrcY >= sy) {
        S7O.scrollDy = clamp(S7O.lastSrcY - sy, 0, 12);
      } else {
        S7O.scrollDy = 0;
      }
      if (sy > 10) S7O.lastSrcY = sy;

      for (const sp of S7O.spores) {
        sp.y += sp.vy * step;
        sp.x += Math.sin(S7O.clock * 1.8 + sp.ph) * 8 * step;
        if (sp.y > (typeof VH === "number" ? VH : 640) + 12) sp.y = -12;
      }

      if (typeof subBossActive !== "undefined" && subBossActive && subBoss && !subBoss.dead) {
        if (!S7O.clearedForMini) { S7O.clearedForMini = true; clearSewerArenaForBoss(); }
      }
      if (typeof bossActive !== "undefined" && bossActive && boss && !boss.dead) {
        if (!S7O.clearedForBoss) { S7O.clearedForBoss = true; clearSewerArenaForBoss(); }
      }

      tickStage7Props(step);
      tickPendingPipeTurrets();
      tickStage7Ordnance(step);
      tickPostMinibossDirector(step);

      const live = (typeof enemies !== "undefined" && enemies) ? enemies.filter(isLive) : [];
      if (typeof stageTimer === "number" && stageTimer < 14.5) {
        S7O.act1MaxLive = Math.max(S7O.act1MaxLive, live.length);
      }

      for (const e of live) {
        if (e._s7PipeTurret) tickPipeTurret(e, step);
        if (e._s7AcidTank) tickAcidTank(e, step);
        if (e._s7MslTank) tickMissileTank(e, step);
        // Agile jet incoming-fire sidestep juke
        if (e._s711 && ["crescent", "missilejet"].includes(e._s711.model)) {
          e._s7JukeCd = Math.max(0, (e._s7JukeCd || 0) - step);
          e._s7JukeT = Math.max(0, (e._s7JukeT || 0) - step);
          if (e._s7JukeCd <= 0 && e.y > 50 && e.y < 380 && typeof pBullets !== "undefined" && pBullets) {
            for (const b of pBullets) {
              if (!b || b.dead || (b.vy || 0) >= 0) continue;
              if (b.y > e.y && b.y < e.y + 125 && Math.abs(b.x - e.x) < 34) {
                e._s7JukeDir = b.x < e.x ? 1 : -1; e._s7JukeT = 0.20; e._s7JukeCd = 2.8; break;
              }
            }
          }
          if (e._s7JukeT > 0) e.x = clamp(e.x + e._s7JukeDir * 210 * step, camLeftX() + 48, camRightX() - 48);
        }
        if (e.type === "s7barge" && e.y > 60 && e.y < 320) {
          e._s7BargeOrbCd = (e._s7BargeOrbCd ?? 1.8) - step;
          if (e._s7BargeOrbCd <= 0) {
            e._s7BargeOrbCd = 3.2;
            const tgt = (typeof targetShip === "function" ? targetShip(e.x, e.y) : player) || { x: 340, y: 480 };
            for (const s of [-1, 1]) {
              const a = Math.atan2(tgt.y - e.y, tgt.x - (e.x + s * 40));
              fireToxicOrb(e, e.x + s * 40, e.y + 34, a, 3.2, 1.25);
            }
          }
        } else if (e.type === "s7pipe" && e.y > 55 && e.y < 360) {
          e._s7CrawlOrbCd = (e._s7CrawlOrbCd ?? 2.2) - step;
          if (e._s7CrawlOrbCd <= 0) {
            e._s7CrawlOrbCd = 3.2;
            const tgt = (typeof targetShip === "function" ? targetShip(e.x, e.y) : player) || { x: 340, y: 480 };
            fireToxicOrb(e, e.x, e.y + 24, Math.atan2(tgt.y - e.y, tgt.x - e.x), 3.2, 1.25);
          }
        }
        if (e._s7Retreat) {
          const mid = (camLeftX() + camRightX()) * 0.5;
          e.x += (e.x < mid ? -1 : 1) * 240 * step;
          e.y -= 280 * step;
          if (e.y < -95 || e.x < camLeftX() - 95 || e.x > camRightX() + 95) e.dead = true;
        }
        if (GROUND_TANKS.has(e.type) || e._s711?.model === "tank") {
          e.x = clamp(e.x, 300, 380);
        }
        if (!e._s7Elite && ELITE_TYPES.has(e.type)) e._s7Elite = true;
        if (e.maxhp >= 25 && e.hp < e.maxhp * 0.45 && Math.random() < 4.0 * step && typeof spark === "function") {
          spark(e.x + (Math.random() - 0.5) * 32, e.y + (Math.random() - 0.5) * 24, "#88ff44", 1);
        }
      }

      // Strong Air-to-Air AND Air-to-Ground-Tank Anti-Overlap Separation (ZERO MG ships overlapping each other or tanks!)
      const air = live.filter(e => !e.ground && !isBossOrSpecial(e) && !e._s7Retreat && e.y > -30 && e.y < (typeof VH === "number" ? VH : 640));
      const gnd = live.filter(e => (GROUND_TANKS.has(e.type) || e._s7PipeTurret) && e.y > 0 && e.y < (typeof VH === "number" ? VH : 640));
      const L = typeof camLeftX === "function" ? camLeftX() + 50 : 50;
      const R = typeof camRightX === "function" ? camRightX() - 50 : 630;
      for (let i = 0; i < air.length; i++) {
        for (let j = i + 1; j < air.length; j++) {
          const a = air[i], b = air[j];
          const minD = (HEAVY_TYPES.has(a.type) || HEAVY_TYPES.has(b.type)) ? 132 : 96;
          let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
          if (d < minD) {
            if (d < 0.01) { dx = (i % 2 ? 1 : -1); dy = 0.25; d = 1; }
            const push = Math.min(300 * step, (minD - d) * 0.72);
            const nx = dx / d, ny = dy / d;
            a.x = clamp(a.x - nx * push, L, R); b.x = clamp(b.x + nx * push, L, R);
            a.y -= ny * push * 0.45; b.y += ny * push * 0.45;
            S7O.sepPushes++;
          }
        }
        // Keep flying MG ships cleanly out of tank/turret silhouettes!
        for (const g of gnd) {
          let dx = air[i].x - g.x, dy = air[i].y - g.y, d = Math.hypot(dx, dy);
          if (d < 108) {
            if (d < 0.01) { dx = air[i].x < 340 ? -1 : 1; dy = -0.3; d = 1; }
            const push = Math.min(260 * step, (108 - d) * 0.65);
            air[i].x = clamp(air[i].x + (dx / d) * push, L, R);
            S7O.sepPushes++;
          }
        }
      }
      return r;
    };
  }

  // =========================================================================
  // 9. RENDER LAYERS: PROPS + SPORES + GLOOM + ORBS/MISSILES + ELITE HUD
  // =========================================================================
  if (S7O.base.drawLevelMaster) {
    drawLevelMaster = function (dt) {
      const r = S7O.base.drawLevelMaster.apply(this, arguments);
      if (isS7()) {
        drawStage7PropsLayer();
        if (S7O.spores.length) {
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          for (const sp of S7O.spores) {
            const al = 0.16 + 0.18 * Math.sin(S7O.clock * 4.2 + sp.ph);
            ctx.fillStyle = "rgba(155, 255, 95," + al.toFixed(3) + ")";
            ctx.fillRect(Math.round(sp.x), Math.round(sp.y), Math.round(sp.r), Math.round(sp.r));
          }
          ctx.restore();
        }
        const bossOn = !!(typeof subBossActive !== "undefined" && subBossActive && subBoss && !subBoss.dead) ||
                       !!(typeof bossActive !== "undefined" && bossActive && boss && !boss.dead);
        if (bossOn) {
          ctx.save();
          ctx.fillStyle = "rgba(4, 12, 6, 0.34)";
          ctx.fillRect(0, 0, typeof worldWidth === "function" ? worldWidth() : 680, typeof VH === "number" ? VH : 640);
          ctx.restore();
        }
      }
      return r;
    };
  }

  if (S7O.base.drawBullets) {
    drawBullets = function () {
      if (!isS7() || typeof eBullets === "undefined") {
        return S7O.base.drawBullets.apply(this, arguments);
      }
      drawAcidClouds();
      const all = eBullets;
      const orbs = XART.rdy("s7hq_orb_strip") ? all.filter(q => q && !q.dead && q._s7ToxicOrb) : [];
      const msls = XART.rdy("s7hq_missile_strip") ? all.filter(q => q && !q.dead && q._s7BioMissile) : [];
      let r;
      if (orbs.length || msls.length) {
        eBullets = all.filter(q => !q || (!q._s7ToxicOrb && !q._s7BioMissile));
        try { r = S7O.base.drawBullets.apply(this, arguments); } finally { eBullets = all; }
      } else {
        r = S7O.base.drawBullets.apply(this, arguments);
      }
      if (orbs.length) {
        const im = XART.get("s7hq_orb_strip");
        if (im) {
          for (const q of orbs) {
            const fi = Math.floor(((q._s7OrbAge || S7O.clock) * 16) % 4);
            const sz = q._s7Lob ? 42 : 34;
            ctx.save();
            ctx.imageSmoothingEnabled = false;
            ctx.globalCompositeOperation = "lighter";
            ctx.translate(Math.round(q.x), Math.round(q.y));
            ctx.rotate((q._s7OrbAge || 0) * 6.5);
            ctx.drawImage(im, fi * 96, 0, 96, 96, -sz / 2, -sz / 2, sz, sz);
            ctx.restore();
          }
        }
      }
      if (msls.length) {
        const im = XART.get("s7hq_missile_strip");
        if (im) {
          for (const q of msls) {
            const fi = Math.floor(((q._s7MslAge || S7O.clock) * 20) % 4);
            const ang = Math.atan2(q.vy, q.vx) - Math.PI / 2;
            ctx.save();
            ctx.imageSmoothingEnabled = false;
            ctx.translate(Math.round(q.x), Math.round(q.y));
            ctx.rotate(ang);
            ctx.drawImage(im, fi * 64, 0, 64, 128, -16, -32, 32, 64);
            ctx.restore();
          }
        }
      }
      return r;
    };
  }

  function drawS7EliteOverlay(e) {
    if (!e || e.dead || e._dyingT != null || e._boss || e.boss) return;
    if (!e._s7Elite && !ELITE_TYPES.has(e.type)) return;
    const top = typeof PLAY !== "undefined" ? PLAY.y : 0;
    const vh = typeof VH === "number" ? VH : 640;
    if (e.y < top + 12 || e.y > vh - 12) return;

    const maxhp = Math.max(1, e.maxhp || e._maxhp || e.hp || 1);
    const ratio = clamp((e.hp || 0) / maxhp, 0, 1);
    if (ratio <= 0) return;
    const isGiant = e.type === "ll18brood" || e.type === "s7barge";
    const bw = isGiant ? 88 : Math.round(clamp((e.w || 64) * 0.64, 38, 60));
    const bh = isGiant ? 7 : 5;
    const bx = Math.round(e.x - bw * 0.5);
    const by = Math.max(top + 6, Math.round(e.y - (e._drawH || e.h || 64) * 0.46 - 10));

    ctx.save();
    ctx.fillStyle = "rgba(6, 12, 8, 0.88)";
    ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
    ctx.strokeStyle = isGiant ? "rgba(165, 255, 110, 0.85)" : "rgba(130, 240, 95, 0.68)";
    ctx.lineWidth = 1;
    ctx.strokeRect(bx - 1.5, by - 1.5, bw + 3, bh + 3);
    const fw = Math.max(1, Math.round(bw * ratio));
    ctx.fillStyle = ratio < 0.30 ? "#ff4638" : "#78ff3c";
    ctx.fillRect(bx, by, fw, bh);
    ctx.fillStyle = ratio < 0.30 ? "#ffb8ae" : "#dcffbd";
    ctx.fillRect(bx, by, fw, 1);
    ctx.restore();
    S7O.eliteBarDraws++;
  }

  if (S7O.base.drawEnemy) {
    drawEnemy = function (e) {
      if (isS7() && e) {
        if (e.type === "cp22drone") { drawAcidWasp(e); return true; }
        if (e._s7PipeTurret) { drawPipeTurret(e); drawS7EliteOverlay(e); return true; }
        if (e._s7AcidTank) { drawAcidTank(e); drawS7EliteOverlay(e); return true; }
        if (e._s7MslTank) { drawMissileTank(e); drawS7EliteOverlay(e); return true; }
      }
      const r = S7O.base.drawEnemy.apply(this, arguments);
      if (isS7()) drawS7EliteOverlay(e);
      return r;
    };
  }

  // Replace giant muddy yellow/green FOV cones on Stage 7 regular units with sleek toxic-lime arcade laser sightlines!
  if (typeof combatWarningDraw === "function") {
    const _origS7Warn = combatWarningDraw;
    combatWarningDraw = function (owner, q) {
      if (isS7() && owner && q && q.progress != null && !owner._boss && !owner._mini) {
        const k = clamp(q.progress, 0, 1);
        const ang = Math.atan2((q.ey ?? q.y + 100) - q.y, (q.ex ?? q.x) - q.x);
        const len = Number.isFinite(q.len) ? q.len : 520;
        const ex = q.x + Math.cos(ang) * len, ey = q.y + Math.sin(ang) * len;
        const pulse = 0.5 + 0.5 * Math.sin(S7O.clock * 28);
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = "rgba(135, 255, 78," + (0.28 + k * 0.55 * pulse).toFixed(3) + ")";
        ctx.lineWidth = 1.5 + k * 2.0;
        ctx.beginPath();
        ctx.moveTo(q.x, q.y);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.fillStyle = "rgba(210, 255, 160," + (0.45 + k * 0.50).toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(q.x, q.y, 3.2 + k * 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return;
      }
      return _origS7Warn.apply(this, arguments);
    };
  }

  // Replace chunky orange fire shock rings in Stage 7 Toxic Sewer with crisp acid-emerald rings!
  if (typeof spawnShockRing === "function") {
    const _origS7Shock = spawnShockRing;
    spawnShockRing = function (x, y, r, flavour) {
      if (isS7()) {
        S7O.shockRings = S7O.shockRings || [];
        S7O.shockRings.push({
          x, y, t: 0, dur: 0.34,
          r0: Math.max(8, (r || 48) * 0.20),
          r1: Math.min(92, Math.max(36, (r || 48) * 0.92)),
          col: flavour === "blue" ? "#68f4ff" : "#78ff5c",
        });
        if (S7O.shockRings.length > 24) S7O.shockRings.shift();
        return;
      }
      return _origS7Shock.apply(this, arguments);
    };
  }

  // Tick & draw Stage 7 acid shock rings cleanly inside drawBullets
  if (typeof updatePlay === "function") {
    const _origS7Up = updatePlay;
    updatePlay = function (dt) {
      const res = _origS7Up.apply(this, arguments);
      if (isS7() && S7O.shockRings && S7O.shockRings.length) {
        const st = Math.min(0.05, Math.max(0, dt || 0));
        for (const sr of S7O.shockRings) sr.t += st;
        S7O.shockRings = S7O.shockRings.filter(sr => sr.t < sr.dur);
      }
      return res;
    };
  }
  if (typeof drawBullets === "function") {
    const _origS7Db = drawBullets;
    drawBullets = function () {
      const res = _origS7Db.apply(this, arguments);
      if (isS7() && S7O.shockRings && S7O.shockRings.length) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        for (const sr of S7O.shockRings) {
          const u = clamp(sr.t / sr.dur, 0, 1);
          const rad = sr.r0 + (sr.r1 - sr.r0) * u;
          ctx.globalAlpha = (1 - u) * 0.85;
          ctx.strokeStyle = sr.col;
          ctx.lineWidth = Math.max(1.5, (1 - u) * 4.2);
          ctx.beginPath(); ctx.arc(Math.round(sr.x), Math.round(sr.y), Math.round(rad), 0, TAU); ctx.stroke();
          ctx.globalAlpha = (1 - u) * 0.50;
          ctx.strokeStyle = "#ecffd8";
          ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.arc(Math.round(sr.x), Math.round(sr.y), Math.round(rad * 0.84), 0, TAU); ctx.stroke();
        }
        ctx.restore();
      }
      return res;
    };
  }

  window.__BOF_STAGE7_OVERHAUL_1220 = S7O;
})();
