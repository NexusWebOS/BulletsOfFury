"use strict";
/* Stage 4 ("CROUCHING MISSILES, HIDDEN DEATH") Complete Director Overhaul
   Features:
   1. Highway & Airbase Traffic Discipline (max 3 coordinated tanks across highway + side entries, zero stacking, zero off-road cliff drift)
   2. NEW Modular Lightning Tank & Tesla Tank (2-stage modular turrets + animated electric lightning bolts)
   3. Side-Entry Tank Waves rolling in from LEFT and RIGHT edges across desert cross-roads & base aprons
   4. Destructible Modular Base Huts, Military Tents & Chain-Reaction Explosive Fuel Barrel Clusters (scroll-locked to stage-4.png landmarks)
   5. NEW Large Modular Desert Warship Harrier Carrier (replaces thin-air respawning Orbit Wing jets during Iron Warden; openable hangar bay, animated VTOL thrusters, destructible wing gun pods, killable carrier that stops all reinforcements!)
   6. Clean arena handoff for Iron Warden, Tesla Pad launch, and Storm Sovereign + Zero-Gen glow & World-Space Elite HP Bars. */
(function(){
  if (typeof window === 'undefined' || window.__BOF_STAGE4_OVERHAUL_1220) return;

  const HQ_DIR = 'assets/game/levels/stage_04/hq_overhaul/';
  const HQ_ASSETS = {
    s4hq_harrier_closed:  'harrier_closed.png',
    s4hq_harrier_open:    'harrier_open.png',
    s4hq_harrier_door_l:  'harrier_door_l.png',
    s4hq_harrier_door_r:  'harrier_door_r.png',
    s4hq_harrier_thr:     'harrier_thruster_strip.png',
    s4hq_harrier_pod_l:   'harrier_pod_l.png',
    s4hq_harrier_pod_r:   'harrier_pod_r.png',
    s4hq_ltank_hull:      'lightning_tank_hull.png',
    s4hq_ltank_turret:    'lightning_tank_turret.png',
    s4hq_ltank_wreck:     'lightning_tank_wreck.png',
    s4hq_ttank_hull:      'tesla_tank_hull.png',
    s4hq_ttank_turret:    'tesla_tank_turret.png',
    s4hq_ttank_wreck:     'tesla_tank_wreck.png',
    s4hq_lbolt_strip:     'lightning_bolt_strip.png',
    s4hq_hut_cmd:         'hut_cmd_intact.png',
    s4hq_hut_cmd_w:       'hut_cmd_wreck.png',
    s4hq_hut_out:         'hut_outpost_intact.png',
    s4hq_tent_cmd:        'tent_cmd_intact.png',
    s4hq_tent_cmd_w:      'tent_cmd_wreck.png',
    s4hq_tent_sup:        'tent_supply_intact.png',
    s4hq_barrel_red:      'barrel_cluster_red.png',
    s4hq_barrel_drum:     'barrel_hazard_drum.png',
    s4hq_barrel_crate:    'barrel_crates_red.png',
    s4hq_barrel_crater:   'barrel_crater.png',
    s4hq_storm_shield_0:  'storm_shield_0.png',
    s4hq_storm_shield_1:  'storm_shield_1.png',
    s4hq_storm_ab_0:      'storm_afterburner_0.png',
    s4hq_storm_ab_1:      'storm_afterburner_1.png',
    s4hq_storm_bolt_0:    'storm_bolt_0.png',
    s4hq_storm_bolt_1:    'storm_bolt_1.png',
    s4hq_storm_bolt_2:    'storm_bolt_2.png',
    s4hq_lfighter_a:      'lightning_fighter_a.png',
    s4hq_lfighter_b:      'lightning_fighter_b.png',
    s4hq_chain_elite_a:   'chain_elite_a.png',
    s4hq_chain_elite_b:   'chain_elite_b.png',
    s4hq_sharrier_closed: 'storm_harrier_closed.png',
    s4hq_sharrier_open:   'storm_harrier_open.png',
    s4hq_sharrier_door_l: 'storm_harrier_door_l.png',
    s4hq_sharrier_door_r: 'storm_harrier_door_r.png',
    s4hq_sharrier_pod_l:  'storm_harrier_pod_l.png',
    s4hq_sharrier_pod_r:  'storm_harrier_pod_r.png',
    s4hq_sharrier_thr:    'storm_harrier_thruster_strip.png',
    s4hq_sharrier_thr_up: 'storm_harrier_thruster_up.png',
  };
  const HQ_KEYS = Object.keys(HQ_ASSETS);
  if (typeof XART !== 'undefined' && XART._src) {
    for (const [k, f] of Object.entries(HQ_ASSETS)) XART._src[k] = HQ_DIR + f;
  }

  const GROUND_HEAVY = new Set([
    'sandtank','roadtank','camored_mgtank','panzer_tank','s4_desert_mgtank','s4_desert_panzer',
    's4_lightning_tank','s4_tesla_tank',
    's4tanker','s4tractor','s4missile','s4sam','s4minitank','s4airfield'
  ]);
  const AIR_LARGE = new Set(['s4heavyjet','s4bomber','s4command','s4_chain_elite_a','s4_chain_elite_b']);
  const AIR_ALL   = new Set([
    's4interceptor','s4rocket','s4bomber','s4heavyjet','s4command','s4barrel',
    's4_lightning_fighter_a','s4_lightning_fighter_b','s4_chain_elite_a','s4_chain_elite_b'
  ]);
  const ELITE_TYPES = new Set([
    's4command','s4heavyjet','s4bomber','s4sam','s4missile',
    'sandtank','camored_mgtank','panzer_tank','s4_desert_mgtank','s4_desert_panzer',
    's4_lightning_tank','s4_tesla_tank','s4_chain_elite_a','s4_chain_elite_b'
  ]);

  // Audited pixel-by-pixel against stage4_map_grid.png (680 x 5992):
  // Every hut, tent, and fuel barrel sits strictly on flat desert compound aprons — ZERO overlap with the
  // 8 painted missile silo pads, center highway (282..398), cross-highway (y=4815), canyon bridge (4960..5420),
  // concrete runways (52..108 / 572..628), hangar roofs, or control tower!
  const PROP_LAYOUT = [
    // Opening fenced silo compound corners (flat dirt outside the 4 concrete silo pads!)
    { kind: 'barrel_red',   x:  82, mapY: 5690 },
    { kind: 'tent_sup',     x: 222, mapY: 5695 },
    { kind: 'barrel_drum',  x: 598, mapY: 5690 },
    { kind: 'tent_sup',     x: 458, mapY: 5695 },
    // Flat compound aprons north of cross-highway overpass (y ~ 4555..4685)
    { kind: 'hut_cmd',      x: 158, mapY: 4635 },
    { kind: 'barrel_red',   x: 212, mapY: 4652 },
    { kind: 'tent_cmd',     x: 102, mapY: 4570 },
    { kind: 'barrel_crate', x: 148, mapY: 4558 },
    { kind: 'hut_cmd',      x: 522, mapY: 4645 },
    { kind: 'barrel_red',   x: 468, mapY: 4660 },
    { kind: 'tent_sup',     x: 582, mapY: 4572 },
    { kind: 'barrel_drum',  x: 538, mapY: 4560 },
    // Mid-stage bombed-out base yards (y ~ 4215..4380)
    { kind: 'hut_cmd',      x: 150, mapY: 4280 },
    { kind: 'tent_sup',     x: 204, mapY: 4355 },
    { kind: 'barrel_red',   x: 184, mapY: 4315 },
    { kind: 'hut_cmd',      x: 532, mapY: 4320 },
    { kind: 'tent_cmd',     x: 482, mapY: 4235 },
    { kind: 'barrel_crate', x: 506, mapY: 4278 },
    // Airbase concrete yards (cleanly clear of runways x=76/604, hangars, & silo pads!)
    { kind: 'tent_cmd',     x: 214, mapY: 3560 },
    { kind: 'barrel_red',   x: 248, mapY: 3574 },
    { kind: 'hut_out',      x: 472, mapY: 3570 },
    { kind: 'barrel_drum',  x: 438, mapY: 3585 },
    { kind: 'barrel_crate', x: 242, mapY: 3320 },
    { kind: 'barrel_red',   x: 444, mapY: 3360 },
    // Hangar yard aprons before 6-Coil Tesla Pad (cleanly flanking the center control tower!)
    { kind: 'tent_sup',     x: 186, mapY: 2918 },
    { kind: 'barrel_red',   x: 230, mapY: 2928 },
    { kind: 'tent_sup',     x: 494, mapY: 2918 },
    { kind: 'barrel_red',   x: 450, mapY: 2928 },
  ];

  // Stage 4 Lightning Air Force schedule: cleanly spaced so every Lightning Fighter & Chain-Lightning Elite is readable!
  const LIGHTNING_AIR_WAVES = [
    { at:  8.5, done: false, kind: 'fighter_squad', count: 3, side: -1 },
    { at: 15.8, done: false, kind: 'chain_elite',   variant: 'a', x: 215 },
    { at: 21.8, done: false, kind: 'fighter_squad', count: 3, side:  1 },
    { at: 30.8, done: false, kind: 'chain_elite',   variant: 'b', x: 465 },
    { at: 36.2, done: false, kind: 'fighter_squad', count: 3, side: -1 },
    { at: 41.5, done: false, kind: 'chain_elite',   variant: 'a', x: 240 },
  ];

  // STRICTLY VERTICAL PAVED-ROAD Lightning & Tesla Tank schedule (centered cleanly INSIDE the bridge parapets & highway curbs!):
  const ELECTRIC_TANK_WAVES = [
    { at:  3.8, done: false, kind: 's4_lightning_tank', entry: 'top',          x: 322 },
    { at: 11.4, done: false, kind: 's4_tesla_tank',     entry: 'top',          x: 358 },
    { at: 22.8, done: false, kind: 's4_lightning_tank', entry: 'top',          x: 322 },
    { at: 28.4, done: false, kind: 's4_tesla_tank',     entry: 'runway_left',  x:  76 },
    { at: 32.8, done: false, kind: 's4_tesla_tank',     entry: 'top',          x: 358 },
    { at: 36.8, done: false, kind: 's4_tesla_tank',     entry: 'runway_right', x: 604 },
    { at: 42.5, done: false, kind: 's4_lightning_tank', entry: 'top',          x: 322 },
  ];

  const S4O = {
    clock: 0,
    clearedForMini: false,
    clearedForBoss: false,
    sepPushes: 0,
    blockedTraffic: 0,
    replacedDrones: 0,
    eliteBarDraws: 0,
    propsSpawned: 0,
    propsDestroyed: 0,
    barrelChains: 0,
    electricTanksSpawned: 0,
    sideTanksSpawned: 0,
    harrier: null,
    harrierDestroyed: false,
    harrierDeploys: 0,
    harrierSpawns: 0,
    stormHarrier: null,
    stormHarrierDestroyed: false,
    stormHarrierDeploys: 0,
    stormHarrierSpawns: 0,
    stormHarrierCd: 0,
    lightningFightersSpawned: 0,
    chainElitesSpawned: 0,
    chainTethers: [],
    props: [],
    propInitDone: false,
    base: {
      load: typeof stageLoadBegin === 'function' ? stageLoadBegin : null,
      begin: typeof beginStage === 'function' ? beginStage : null,
      spawn: typeof spawnEnemy === 'function' ? spawnEnemy : null,
      update: typeof updatePlay === 'function' ? updatePlay : null,
      drawEnemy: typeof drawEnemy === 'function' ? drawEnemy : null,
      hitEnemy: typeof hitEnemy === 'function' ? hitEnemy : null,
      drawBullets: typeof drawBullets === 'function' ? drawBullets : null,
      drawPlayer: typeof drawPlayer === 'function' ? drawPlayer : null,
      wingTick: typeof wing17Tick === 'function' ? wing17Tick : null,
      drawLevelMaster: typeof drawLevelMaster === 'function' ? drawLevelMaster : null,
    }
  };

  function isS4() {
    return typeof run !== 'undefined' && run && run.stage === 4;
  }
  function isLive(e) {
    return !!e && !e.dead && e.hp > 0 && e._dyingT == null;
  }
  function isBossOrWing(e, opt) {
    if (!e && !opt) return false;
    if (e && (e._boss || e.boss || e._mini || e._wing17 || e._amini || e._s4Harrier || e._s4StormHarrier || e._s4Prop || e.type === 'highway_missile17')) return true;
    if (opt && (opt.pattern === 'sa14-escort' || opt._mini || opt._boss || opt._s4Harrier || opt._s4StormHarrier)) return true;
    return false;
  }
  function isGroundHeavy(type, e) {
    return GROUND_HEAVY.has(type) || !!(e && (e._armor17 || e._crt14 || e._s4ElecTank));
  }
  function warmAllHQ() {
    if (typeof XART === 'undefined' || !XART.rdy) return;
    for (const k of HQ_KEYS) XART.rdy(k);
  }
  function rankIdx() {
    return typeof target17Rank === 'function' ? clamp(target17Rank(), 0, 4) : 2;
  }
  function terrainSourceY() {
    if (typeof LS112 !== 'undefined' && LS112.clock && LS112.clock.terrain && LS112.clock.terrain.stage === 4) {
      return LS112.clock.terrain.source;
    }
    return null;
  }

  if (S4O.base.load) {
    stageLoadBegin = function(n, keys) {
      return S4O.base.load.call(this, n, n === 4 ? [...(keys || []), ...HQ_KEYS] : keys);
    };
  }

  if (S4O.base.begin) {
    beginStage = function(n) {
      if (n === 4) {
        S4O.clock = 0;
        S4O.clearedForMini = false;
        S4O.clearedForBoss = false;
        S4O.sepPushes = 0;
        S4O.blockedTraffic = 0;
        S4O.replacedDrones = 0;
        S4O.propsSpawned = 0;
        S4O.propsDestroyed = 0;
        S4O.barrelChains = 0;
        S4O.electricTanksSpawned = 0;
        S4O.sideTanksSpawned = 0;
        S4O.harrier = null;
        S4O.harrierDestroyed = false;
        S4O.harrierDeploys = 0;
        S4O.harrierSpawns = 0;
        S4O._harrierSavedHp = null;
        S4O._harrierPodL = null;
        S4O._harrierPodR = null;
        S4O.stormHarrier = null;
        S4O.stormHarrierDestroyed = false;
        S4O.stormHarrierDeploys = 0;
        S4O.stormHarrierSpawns = 0;
        S4O.stormHarrierCd = 1.2;
        S4O._stormHarrierSavedHp = null;
        S4O._stormHarrierPodL = null;
        S4O._stormHarrierPodR = null;
        S4O.lightningFightersSpawned = 0;
        S4O.chainElitesSpawned = 0;
        S4O.chainTethers = [];
        S4O.props = [];
        S4O.propInitDone = false;
        for (const w of ELECTRIC_TANK_WAVES) w.done = false;
        for (const w of LIGHTNING_AIR_WAVES) w.done = false;
        warmAllHQ();
      }
      return S4O.base.begin.apply(this, arguments);
    };
  }

  // =========================================================================
  // A. DESTRUCTIBLE MODULAR BASE HUTS, MILITARY TENTS & CHAIN-REACTION BARRELS
  // =========================================================================
  const PROP_SPECS = {
    hut_cmd:      { intact: 's4hq_hut_cmd',      wreck: 's4hq_hut_cmd_w',     w: 76, h: 66, hp: 16, score: 450, barrel: false },
    hut_out:      { intact: 's4hq_hut_out',      wreck: 's4hq_hut_cmd_w',     w: 62, h: 66, hp: 12, score: 350, barrel: false },
    tent_cmd:     { intact: 's4hq_tent_cmd',     wreck: 's4hq_tent_cmd_w',    w: 68, h: 68, hp: 10, score: 300, barrel: false },
    tent_sup:     { intact: 's4hq_tent_sup',     wreck: 's4hq_tent_cmd_w',    w: 68, h: 52, hp:  9, score: 280, barrel: false },
    barrel_red:   { intact: 's4hq_barrel_red',   wreck: 's4hq_barrel_crater', w: 38, h: 42, hp:  4, score: 250, barrel: true  },
    barrel_drum:  { intact: 's4hq_barrel_drum',  wreck: 's4hq_barrel_crater', w: 34, h: 36, hp:  3, score: 200, barrel: true  },
    barrel_crate: { intact: 's4hq_barrel_crate', wreck: 's4hq_barrel_crater', w: 42, h: 36, hp:  5, score: 260, barrel: true  },
  };

  function ensureStage4Props() {
    if (S4O.propInitDone || !isS4()) return;
    const src = terrainSourceY();
    if (src == null) return;
    warmAllHQ();
    S4O.propInitDone = true;
    for (const def of PROP_LAYOUT) {
      const sp = PROP_SPECS[def.kind];
      if (!sp) continue;
      const top = typeof viewTopY === 'function' ? viewTopY() : 0;
      const sy = def.mapY - src + top;
      const e = {
        type: 's4_prop_' + def.kind,
        x: def.x, y: sy, vx: 0, vy: 0,
        w: sp.w, h: sp.h, _drawW: sp.w, _drawH: sp.h,
        hp: sp.hp, maxhp: sp.hp, _maxhp: sp.hp,
        t: 0, flash: 0, dead: false, score: sp.score, dropOk: !sp.barrel,
        pattern: 's4prop', shoots: false, fireCd: 999, fireRate: 999, amp: 0,
        ground: true, prop: true, _prop: true, _noSep: true, _s4Prop: {
          kind: def.kind, mapX: def.x, mapY: def.mapY, destroyed: false, wreckTimer: 0, smokeCd: 0
        }
      };
      S4O.props.push(e);
      enemies.push(e);
      S4O.propsSpawned++;
    }
  }

  function destroyStage4Prop(e, fromChain) {
    const P = e && e._s4Prop;
    if (!P || P.destroyed) return;
    const sp = PROP_SPECS[P.kind];
    P.destroyed = true;
    e.hp = 0;
    e.dead = true; // removes from live targetable enemies list; wreck stays in S4O.props for ground crater rendering!
    S4O.propsDestroyed++;
    if (typeof score !== 'undefined') score += sp.score;
    if (typeof explode === 'function') explode(e.x, e.y, sp.barrel ? 48 : 34, sp.barrel ? 'red' : 'orange');
    if (typeof spark === 'function') {
      for (let i = 0; i < (sp.barrel ? 14 : 9); i++) {
        spark(e.x + (Math.random() - 0.5) * sp.w, e.y + (Math.random() - 0.5) * sp.h, sp.barrel ? '#ffaa22' : '#ff6622', 1);
      }
    }
    if (sp.barrel) {
      shake = Math.max(shake || 0, 5.5);
      if (typeof spawnShockRing === 'function') spawnShockRing(e.x, e.y, 110, 'orange');
      try { Audio.SFX.explosionBig?.(); } catch (_e) {}
      if (typeof floatText === 'function') floatText(e.x, e.y - 16, fromChain ? 'CHAIN BLAST!' : 'BOOM! +' + sp.score, '#ffcf55');
      // Chain-reaction blast! Blows up neighboring barrels/huts/tents AND splashes nearby enemy tanks!
      const blastR = 112;
      for (const other of S4O.props) {
        if (!other || !other._s4Prop || other._s4Prop.destroyed || other === e) continue;
        if (Math.hypot(other.x - e.x, other.y - e.y) <= blastR) {
          S4O.barrelChains++;
          destroyStage4Prop(other, true);
        }
      }
      for (const en of enemies) {
        if (!isLive(en) || en._s4Prop || en._boss || en.boss) continue;
        if (Math.hypot(en.x - e.x, en.y - e.y) <= blastR + 28) {
          if (typeof hitEnemy === 'function') hitEnemy(en, 42);
        }
      }
    } else {
      shake = Math.max(shake || 0, 3.2);
      try { Audio.SFX.explosion?.(); } catch (_e) {}
      if (typeof floatText === 'function') floatText(e.x, e.y - 14, '+' + sp.score, '#ffe28a');
      // Fun bonus missile drop from supply tents / command huts (~30% chance)
      if ((P.kind === 'tent_sup' || P.kind === 'hut_cmd') && Math.random() < 0.35 && typeof spawnPowerup === 'function') {
        try { spawnPowerup(e.x, e.y, 'missile'); } catch (_e) {}
      }
    }
  }

  function tickStage4Props(dt) {
    ensureStage4Props();
    const src = terrainSourceY();
    if (src == null) return;
    const top = typeof viewTopY === 'function' ? viewTopY() : 0;
    const vh = typeof VH === 'number' ? VH : 640;
    for (const e of S4O.props) {
      const P = e._s4Prop;
      const sy = P.mapY - src + top;
      e.x = P.mapX;
      e.y = sy;
      e.flash = Math.max(0, (e.flash || 0) - dt);
      if (P.destroyed) {
        P.wreckTimer += dt;
        P.smokeCd -= dt;
        if (P.smokeCd <= 0 && sy > top && sy < vh && P.wreckTimer < 6 && typeof spark === 'function') {
          P.smokeCd = 0.28;
          spark(e.x + (Math.random() - 0.5) * 18, e.y + (Math.random() - 0.5) * 14, '#ff7722', 1);
        }
      } else {
        // Only hittable when actually scrolled onto the viewport
        e._noHit = (sy < top - 12 || sy > vh + 20);
        if (e.hp <= 0 || e.dead) destroyStage4Prop(e, false);
      }
    }
  }

  function drawStage4PropsLayer() {
    if (!isS4() || !S4O.props.length) return;
    const top = typeof viewTopY === 'function' ? viewTopY() : 0;
    const vh = typeof VH === 'number' ? VH : 640;
    for (const e of S4O.props) {
      const P = e._s4Prop, sp = PROP_SPECS[P.kind];
      if (!sp || e.y < top - 90 || e.y > vh + 90) continue;
      const key = P.destroyed ? sp.wreck : sp.intact;
      if (!XART.rdy(key)) continue;
      const im = XART.get(key);
      if (!im) continue;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(im, Math.round(e.x - sp.w / 2), Math.round(e.y - sp.h / 2), sp.w, sp.h);
      if (!P.destroyed && e.flash > 0 && typeof xartTint === 'function') {
        const t = xartTint(key, '#ffe4b5', 1);
        if (t) {
          ctx.globalAlpha = Math.min(0.42, e.flash * 3.4);
          ctx.drawImage(t, Math.round(e.x - sp.w / 2), Math.round(e.y - sp.h / 2), sp.w, sp.h);
        }
      }
      // Subtle pulsing volatile cap glow on red barrels so players spot chain-blast fun immediately!
      if (!P.destroyed && sp.barrel) {
        const pulse = 0.45 + 0.55 * Math.sin(S4O.clock * 7.5 + e.x * 0.1);
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(e.x, e.y, 1, e.x, e.y, 18);
        g.addColorStop(0, 'rgba(255, 190, 60,' + (0.32 * pulse).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(255, 80, 20, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(e.x, e.y, 18, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // =========================================================================
  // B. MODULAR LIGHTNING TANK & TESLA TANK (WITH SIDE-ENTRY LEFT/RIGHT WAVES!)
  // =========================================================================
  function spawnElectricTank(w) {
    if (!isS4()) return null;
    if ((typeof subBossActive !== 'undefined' && subBossActive && subBoss && !subBoss.dead) ||
        (typeof bossActive !== 'undefined' && bossActive && boss && !boss.dead) ||
        (typeof PR118 !== 'undefined' && PR118 && PR118.padGuy)) return null;
    warmAllHQ();
    const isTesla = w.kind === 's4_tesla_tank';
    const W = typeof worldWidth === 'function' ? worldWidth() : 680;
    const rank = rankIdx();
    const coop = (typeof coopActive === 'function' && coopActive()) ? 1.45 : 1.0;
    const turHp = Math.round((isTesla ? [58, 74, 92, 112, 130][rank] : [48, 62, 76, 94, 110][rank]) * coop);
    const hullHp = Math.round(turHp * 0.55);
    const totalHp = turHp + hullHp;

    const runwayEntry = w.entry === 'runway_left' || w.entry === 'runway_right';
    const srcNow = terrainSourceY();
    const topY = typeof viewTopY === 'function' ? viewTopY() : 0;

    // Never spawn ground tanks while passing the narrow canyon gorge walls (mapY 4940..5420)!
    if (!runwayEntry && srcNow != null && srcNow > 4920 && srcNow < 5430) return null;
    // Runway tanks only roll straight down the paved airbase concrete runways (mapY 3120..3960)!
    if (runwayEntry && srcNow != null && (srcNow < 3080 || srcNow > 3940)) return null;

    const startX = w.x || 310;
    const startY = -68;
    const hullAng = Math.PI / 2;

    // Spacing guard: never overlap or crowd another tank on the 2-lane highway!
    const liveGnd = enemies.filter(o => isLive(o) && isGroundHeavy(o.type, o));
    if (!runwayEntry && liveGnd.some(o => !(o._s4ElecTank && o._s4ElecTank.sideEntry) && Math.abs(o.y - startY) < 175)) {
      return null;
    }

    const e = {
      type: w.kind,
      x: startX, y: startY, vx: 0, vy: 0,
      w: 64, h: isTesla ? 70 : 68,
      _drawW: 64, _drawH: isTesla ? 70 : 68,
      hp: totalHp, maxhp: totalHp, _maxhp: totalHp,
      t: 0, flash: 0, dead: false, score: isTesla ? 2600 : 2200, dropOk: true,
      pattern: 's4electank', shoots: false, fireCd: 999, fireRate: 999, amp: 0,
      ground: true, _noSep: true, _s4Elite: true,
      _s4ElecTank: {
        isTesla, sideEntry: runwayEntry, laneX: startX,
        entry: w.entry,
        mapY: srcNow != null ? (srcNow + startY - topY) : null,
        hullAngle: hullAng,
        turretAngle: Math.PI / 2,
        turretHp: turHp, turretMax: turHp,
        hullHp, hullMax: hullHp,
        turretAlive: true,
        turretFlash: 0, hullFlash: 0,
        phase: 'enter', t: 0, cd: 0.25, shotsLeft: 0, shotGap: 0,
        aimAngle: Math.PI / 2,
      }
    };
    enemies.push(e);
    S4O.electricTanksSpawned++;
    if (runwayEntry) S4O.sideTanksSpawned++;
    if (typeof stageStats !== 'undefined') stageStats.spawned++;
    if (typeof stageScoreOffer === 'function') stageScoreOffer(e.score);
    return e;
  }

  // Convoy brake check: returns true if ANY live ground vehicle sits ahead on the narrow 2-lane highway within minGap!
  // Prevents tank-on-tank stacking cleanly without backward push glitches.
  function s4LaneAheadBlocked(e, minGap = 142) {
    if (!e || typeof enemies === 'undefined') return false;
    for (const o of enemies) {
      if (!o || o === e || o.dead || o._dyingT != null || o._s4Prop) continue;
      if (!isGroundHeavy(o.type, o)) continue;
      if (Math.abs(o.x - e.x) < 84 && o.y > e.y && (o.y - e.y) < minGap) return true;
    }
    return false;
  }
  window.s4LaneAheadBlocked = s4LaneAheadBlocked;

  function fireElectricTankBolt(e, angle, spd, lateralOff = 0, shootAngle = angle) {
    const T = e._s4ElecTank;
    const reach = T.isTesla ? 52 : 42;
    const pivY = e.y - (T.isTesla ? 3 : 4);
    const fx = Math.cos(angle), fy = Math.sin(angle);
    const rx = -fy, ry = fx;
    const mx = e.x + fx * reach + rx * lateralOff;
    const my = pivY + fy * reach + ry * lateralOff;
    const q = eShootT(mx, my, shootAngle, spd, 'mg', { w: 12, h: 32, silent: true });
    if (q && !q.dead) {
      q._s4ElecBolt = true;
      q._weaponProof = true;
      q._shootable = false;
      q._noArsenal = true;
    }
    if (typeof spark === 'function') {
      for (let i = 0; i < 4; i++) spark(mx + (Math.random() - 0.5) * 8, my + (Math.random() - 0.5) * 8, '#7cf8ff', 1);
    }
    return q;
  }

  function tickElectricTank(e, dt) {
    const T = e._s4ElecTank;
    if (!T || e.dead || e._dyingT != null) return;
    T.t += dt;
    T.turretFlash = Math.max(0, T.turretFlash - dt);
    T.hullFlash = Math.max(0, T.hullFlash - dt);
    const rank = rankIdx();
    const tgt = (typeof targetShip === 'function' ? targetShip(e.x, e.y) : player) || { x: 340, y: 480 };
    const topY = typeof PLAY !== 'undefined' ? PLAY.y : 0;
    const vh = typeof VH === 'number' ? VH : 640;

    // Keep tank strictly straight in its vertical paved lane — ZERO sideways sliding or bobbing!
    e.x = T.laneX;
    e.vx = 0;

    // Ground-locked road propulsion: advances relative to the scrolling road plate so treads NEVER slide backwards
    // and bracing to fire locks solidly onto the paved asphalt!
    const srcNow = terrainSourceY();
    const viewTop = typeof viewTopY === 'function' ? viewTopY() : 0;
    function stepRoad(driveSpd) {
      if (srcNow != null) {
        if (T.mapY == null) T.mapY = srcNow + e.y - viewTop;
        T.mapY += driveSpd * dt;
        e.y = T.mapY - srcNow + viewTop;
      } else {
        const scrollStep = typeof emplaceStep === 'function' ? emplaceStep(e, dt) : 1.8;
        e.y += scrollStep + driveSpd * dt;
      }
    }

    // Snappy turret tracking even during entry so Lightning & Tesla tanks react immediately!
    if (T.turretAlive) {
      const wantA = Math.atan2(tgt.y - e.y, tgt.x - e.x);
      const dA = Math.atan2(Math.sin(wantA - T.turretAngle), Math.cos(wantA - T.turretAngle));
      const trackRate = T.phase === 'tell' ? 4.4 : 5.4;
      T.turretAngle += clamp(dA, -trackRate * dt, trackRate * dt);
    }

    if (T.phase === 'enter') {
      stepRoad(s4LaneAheadBlocked(e, 126) ? 0 : 42);
      if (e.y >= topY + 115) { T.phase = 'combat'; T.t = 0; T.cd = 0.22; }
    } else if (T.phase === 'combat') {
      stepRoad((T.turretAlive && !s4LaneAheadBlocked(e, 126)) ? 22 : 0);
      if (e.y > vh + 85) { e.dead = true; return; }
      if (!T.turretAlive) return;

      T.cd -= dt;
      if (T.cd <= 0 && e.y > topY + 35 && e.y < vh - 55) {
        T.phase = 'tell';
        T.t = 0;
        T.aimAngle = T.turretAngle;
        try { Audio.SFX.bossWeaponCharge?.(); } catch (_e) {}
      }
    } else if (T.phase === 'tell') {
      // Braced solidly on the paved highway while charging!
      stepRoad(0);
      if (!T.turretAlive) { T.phase = 'combat'; return; }
      const warm = T.isTesla ? [0.68, 0.58, 0.50, 0.44, 0.40][rank] : [0.58, 0.50, 0.44, 0.38, 0.34][rank];
      if (T.t < warm * 0.72) T.aimAngle = T.turretAngle;
      if (typeof combatWarningTick === 'function') combatWarningTick(e, 'elec-tank', T.t, warm);
      if (T.t >= warm) {
        T.phase = 'fire';
        T.t = 0;
        T.shotsLeft = T.isTesla ? 2 : 5;
        T.shotGap = 0;
      }
    } else if (T.phase === 'fire') {
      // Braced solidly on the paved highway while firing!
      stepRoad(0);
      if (!T.turretAlive) { T.phase = 'combat'; return; }
      T.shotGap -= dt;
      if (T.shotsLeft > 0 && T.shotGap <= 0) {
        const spd = 5.0 + rank * 0.32;
        if (T.isTesla) {
          // TESLA CHAIN-LIGHTNING TANK: Fires linked chain-lightning bolts straight out of its MAIN GUN BARREL (not corner coils)!
          const leftQ  = fireElectricTankBolt(e, T.turretAngle, spd, 0, T.aimAngle - 0.14);
          const rightQ = fireElectricTankBolt(e, T.turretAngle, spd, 0, T.aimAngle + 0.14);
          if (leftQ && rightQ && !leftQ.dead && !rightQ.dead) {
            S4O.chainTethers.push({ a: leftQ, b: rightQ, life: 1.9 });
          }
          try { Audio.SFX.geyserLightning?.(); } catch (_e) {}
          T.shotGap = 0.36;
        } else {
          // TWIN LIGHTNING MACHINE-GUN TANK: Fires crisp twin lightning bullets directly out of its LEFT & RIGHT gun barrels!
          fireElectricTankBolt(e, T.turretAngle, spd + 0.5, -8, T.aimAngle);
          fireElectricTankBolt(e, T.turretAngle, spd + 0.5,  8, T.aimAngle);
          try { Audio.SFX.enemyLightningChaingun?.(); } catch (_e) {}
          T.shotGap = 0.14;
        }
        T.shotsLeft--;
      }
      if (T.shotsLeft <= 0 && T.shotGap <= 0) {
        T.phase = 'combat';
        T.t = 0;
        T.cd = T.isTesla ? [1.65, 1.40, 1.20, 1.00, 0.88][rank] : [1.45, 1.22, 1.02, 0.86, 0.75][rank];
      }
    }
  }

  function drawElectricTank(e) {
    const T = e._s4ElecTank;
    if (!T || e.dead || e._dyingT != null) return false;
    const hullKey = T.turretAlive
      ? (T.isTesla ? 's4hq_ttank_hull' : 's4hq_ltank_hull')
      : (T.isTesla ? 's4hq_ttank_wreck' : 's4hq_ltank_wreck');
    const turKey  = T.isTesla ? 's4hq_ttank_turret' : 's4hq_ltank_turret';
    if (!XART.rdy(hullKey)) return false;
    const hIm = XART.get(hullKey);
    const w = e.w, h = e.h;

    ctx.save();
    ctx.globalAlpha = 1;
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(e.x), Math.round(e.y));
    ctx.rotate(T.hullAngle - Math.PI / 2);
    ctx.drawImage(hIm, -w / 2, -h / 2, w, h);
    if (T.hullFlash > 0 && typeof xartTint === 'function') {
      const f = xartTint(hullKey, '#d8f8ff', 1);
      if (f) { ctx.globalAlpha = Math.min(0.42, T.hullFlash * 3.4); ctx.drawImage(f, -w / 2, -h / 2, w, h); }
    }
    ctx.restore();

    if (T.turretAlive && XART.rdy(turKey)) {
      const tIm = XART.get(turKey);
      const tw = 48, th = T.isTesla ? 73 : 63;
      const pivOffY = T.isTesla ? -3 : -4;
      const pivFrac = T.isTesla ? 0.22 : 0.28;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(Math.round(e.x), Math.round(e.y + pivOffY));
      ctx.rotate(T.turretAngle - Math.PI / 2);
      ctx.drawImage(tIm, -tw / 2, -th * pivFrac, tw, th);
      if (T.turretFlash > 0 && typeof xartTint === 'function') {
        const f = xartTint(turKey, '#d8f8ff', 1);
        if (f) { ctx.globalAlpha = Math.min(0.42, T.turretFlash * 3.4); ctx.drawImage(f, -tw / 2, -th * pivFrac, tw, th); }
      }
      ctx.restore();

      // Crisp muzzle charge glow RIGHT AT THE GUN BARREL TIP(S) — NEVER firing random bolts out of corner coils!
      if (T.phase === 'tell' || T.phase === 'fire') {
        const pulse = 0.55 + 0.45 * Math.sin(S4O.clock * 28);
        const reach = T.isTesla ? 52 : 42;
        const pivY = e.y + pivOffY;
        const fx = Math.cos(T.turretAngle), fy = Math.sin(T.turretAngle);
        const rx = -fy, ry = fx;
        const muzzles = T.isTesla ? [[e.x + fx * reach, pivY + fy * reach]] : [
          [e.x + fx * reach - rx * 8, pivY + fy * reach - ry * 8],
          [e.x + fx * reach + rx * 8, pivY + fy * reach + ry * 8],
        ];
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const [mx, my] of muzzles) {
          const rad = T.isTesla ? 18 : 13;
          const g = ctx.createRadialGradient(mx, my, 1, mx, my, rad);
          g.addColorStop(0, 'rgba(225,255,255,' + (0.85 * pulse).toFixed(3) + ')');
          g.addColorStop(0.5, 'rgba(60,220,255,' + (0.45 * pulse).toFixed(3) + ')');
          g.addColorStop(1, 'rgba(30,140,255,0)');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(mx, my, rad, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        if (T.phase === 'tell' && typeof combatWarningDraw === 'function') {
          const [mx, my] = muzzles[0];
          combatWarningDraw(e, {
            x: mx, y: my,
            ex: mx + Math.cos(T.aimAngle) * 700, ey: my + Math.sin(T.aimAngle) * 700,
            progress: clamp(T.t / 0.46, 0, 1), width: T.isTesla ? 24 : 16
          });
        }
      }
    }
    return true;
  }

  // Shared 4-Nozzle Rear-Facing (TOP / NORTH) Animated Thruster Flame Renderer for BOTH Giant Harriers!
  // Nose faces SOUTH (+y), so all 4 exhaust flames shoot cleanly UPWARD (-y) from the rear tail nozzles!
  function drawHarrierCircularThrusters(sc, w, h, isStorm, thrKey) {
    const useKey = isStorm ? 's4hq_sharrier_thr_up' : thrKey;
    const thrIm = (typeof XART !== 'undefined' && XART.rdy(useKey)) ? XART.get(useKey) : null;
    if (!thrIm) return;
    const fi = Math.floor(S4O.clock * 22) % 4;
    const pulse = 0.90 + 0.12 * Math.sin(S4O.clock * 34);
    const frameW = Math.floor(thrIm.width / 4), frameH = thrIm.height;

    const nozzles = isStorm
      ? [
          { nx: -0.346, ny: -0.388, fw: 0.084 * w, fh: 0.184 * h },
          { nx: -0.125, ny: -0.455, fw: 0.102 * w, fh: 0.222 * h },
          { nx:  0.122, ny: -0.458, fw: 0.102 * w, fh: 0.222 * h },
          { nx:  0.343, ny: -0.389, fw: 0.084 * w, fh: 0.184 * h },
        ]
      : [
          { nx: -0.351, ny: -0.394, fw: 0.084 * w, fh: 0.168 * h },
          { nx: -0.133, ny: -0.458, fw: 0.102 * w, fh: 0.206 * h },
          { nx:  0.133, ny: -0.456, fw: 0.102 * w, fh: 0.206 * h },
          { nx:  0.350, ny: -0.393, fw: 0.084 * w, fh: 0.168 * h },
        ];

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    for (const nz of nozzles) {
      const cx = nz.nx * w;
      const cy = nz.ny * h;
      const fw = nz.fw;
      const fh = nz.fh * pulse;
      const baseOverlap = (isStorm ? 0.028 : 0.032) * h;
      // Draw crisp pure pixel-art upward flame emerging straight from the circular rear nozzle mouth!
      ctx.drawImage(thrIm, fi * frameW, 0, frameW, frameH, cx - fw / 2, cy - fh + baseOverlap, fw, fh);
    }
    ctx.restore();
  }

  // =========================================================================
  // C. MASSIVE MODULAR DESERT WARSHIP HARRIER (IRON WARDEN REINFORCEMENT CARRIER)
  //    360x424 dreadnought carrier (1.48x overflight = 533x627!), circular
  //    thruster covers, unstoppable 6-jet wave loop until destroyed like a boss!
  // =========================================================================
  function buildWardenHarrierQueue(bossRef) {
    const W = typeof wing17State === 'function' ? wing17State(bossRef) : null;
    const empty = W ? W.slots.filter(s => !s.e) : [];
    const q = [];
    for (let i = 0; i < 6; i++) {
      q.push(empty[i] || { _extraWave: true, i, side: (i % 2 ? 1 : -1) });
    }
    return q;
  }

  function spawnWarshipHarrier(bossRef, slotsToFill) {
    if (S4O.harrierDestroyed || (S4O.harrier && !S4O.harrier.dead)) return S4O.harrier;
    warmAllHQ();
    const rank = rankIdx();
    const coop = (typeof coopActive === 'function' && coopActive()) ? 1.4 : 1.0;
    const totalHp = Math.round([560, 720, 900, 1080, 1280][rank] * coop);
    const podHp = Math.round(totalHp * 0.22);
    const side = (S4O.harrierSpawns++ % 2 === 0) ? -1 : 1;
    const W = typeof worldWidth === 'function' ? worldWidth() : 680;
    const vh = typeof VH === 'number' ? VH : 640;

    const prevHp = S4O._harrierSavedHp;
    const hpNow = (prevHp != null && prevHp > 0) ? prevHp : totalHp;

    const e = {
      type: 's4_warship_harrier',
      x: W * 0.5, y: vh + 280, vx: 0, vy: 0,
      w: 320, h: 275, _drawW: 320, _drawH: 275,
      hp: hpNow, maxhp: totalHp, _maxhp: totalHp,
      t: 0, flash: 0, dead: false, score: 8000, dropOk: true, _noHit: true, _v31KeepOffscreen: true,
      pattern: 's4harrier', shoots: false, fireCd: 999, fireRate: 999, amp: 0,
      ground: false, _noSep: true, _mini: true, _s4Harrier: {
        owner: bossRef,
        phase: 'overflight_up', // overflight_up -> descend_deploy -> open_deploy (6 jets!) -> cover -> sweep_south -> turnaround -> overflight_up (loops until destroyed!)
        t: 0,
        stationX: side < 0 ? Math.max(camLeftX() + 184, W * 0.27) : Math.min(camRightX() - 184, W * 0.73),
        stationY: (typeof PLAY !== 'undefined' ? PLAY.y : 0) + 210,
        doorOpen: false,
        doorT: 0,
        bayFlash: 0,
        queue: buildWardenHarrierQueue(bossRef),
        deployCd: 0.48,
        podCd: 0.85,
        dyingT: 0,
        blastCd: 0,
        scale: 1.56,
        rot: Math.PI,
        smokeCd: 0,
        waveNum: 1,
        pods: [
          { id: 'podL', dx: -126, dy: 22, hp: S4O._harrierPodL ?? podHp, maxhp: podHp, flash: 0, dead: (S4O._harrierPodL === 0) },
          { id: 'podR', dx:  126, dy: 22, hp: S4O._harrierPodR ?? podHp, maxhp: podHp, flash: 0, dead: (S4O._harrierPodR === 0) },
        ]
      }
    };
    S4O.harrier = e;
    enemies.push(e);
    if (typeof floatText === 'function') floatText(W * 0.5, vh * 0.42, 'WARSHIP HARRIER OVERHEAD!', '#ffcf55');
    shake = Math.max(shake || 0, 7);
    try { Audio.SFX.tlvJetThrust?.(); Audio.SFX.chargeDash?.(); } catch (_e) {}
    return e;
  }

  function launchWingJetFromHarrier(harrier, slot) {
    const H = harrier._s4Harrier, b = H.owner;
    if (!b || b.dead || !slot) return;
    // Spawn dead-center inside the pitch-black open central bay (+0.073 * h) so the jet visibly scales 0.18 -> 1.0 out of the bay opening!
    const launchPt = { x: harrier.x, y: harrier.y + harrier.h * 0.073 };
    if (!slot._extraWave && !slot.e && typeof wing17Spawn === 'function') {
      const jet = wing17Spawn(b, slot);
      if (jet && jet._wing17) {
        jet.x = launchPt.x; jet.y = launchPt.y;
        jet._wing17.from = launchPt; jet._wing17.t = 0; jet._wing17.fromHarrier = true;
        slot.e = jet; slot.warn = 0;
      }
    } else {
      // Launch crisp curving escort interceptor directly from the Warship Harrier bay so EVERY wave unleashes 6 full jets!
      spawnLightningFighter(launchPt.x, launchPt.y, slot.side || 1, { fromHarrier: true, variant: (slot.i % 2 ? 'b' : 'a') });
    }
    H.bayFlash = 0.44;
    S4O.harrierDeploys++;
    if (typeof spark === 'function') {
      for (let i = 0; i < 10; i++) spark(launchPt.x + (Math.random() - 0.5) * 34, launchPt.y + 6, '#ffbe44', 1);
    }
    try { Audio.SFX.tlvJetThrust?.(); } catch (_e) {}
  }

  function tickWarshipHarrier(e, dt) {
    const H = e._s4Harrier;
    if (!H || e.dead) return;
    H.t += dt;
    H.doorT = clamp((H.doorT || 0) + (H.doorOpen ? 1 : -1) * dt * 2.4, 0, 1);
    e.flash = Math.max(0, (e.flash || 0) - dt);
    H.bayFlash = Math.max(0, H.bayFlash - dt);
    for (const p of H.pods) p.flash = Math.max(0, p.flash - dt);

    // If Iron Warden dies while Harrier is active, peel Harrier off cleanly
    if (!H.owner || H.owner.dead || !subBossActive) {
      if (H.phase !== 'dying') H.phase = 'peel_out';
    }

    const hpRatio = e.hp / Math.max(1, e.maxhp);
    H.smokeCd -= dt;
    if (hpRatio < 0.75 && H.smokeCd <= 0 && typeof spark === 'function') {
      H.smokeCd = hpRatio < 0.35 ? 0.08 : 0.20;
      spark(e.x + (Math.random() - 0.5) * 110, e.y + (Math.random() - 0.5) * 95, hpRatio < 0.35 ? '#ff5511' : '#999999', 1);
    }

    // FULL MULTI-STAGE BOSS DEATH (2.6s cascading explosions + slow crash plummet + massive final blast!)
    if (H.phase === 'dying') {
      H.dyingT += dt;
      H.scale = Math.max(0.42, 1 - H.dyingT * 0.22);
      e.y += 42 * dt;
      e.x += Math.sin(H.dyingT * 42) * 3.8;
      H.blastCd -= dt;
      if (H.blastCd <= 0) {
        H.blastCd = 0.14;
        if (typeof explode === 'function') {
          explode(e.x + (Math.random() - 0.5) * 160 * H.scale, e.y + (Math.random() - 0.5) * 160 * H.scale, 36 + Math.random() * 24, Math.random() < 0.5 ? 'orange' : 'red');
        }
        shake = Math.max(shake || 0, 5.5);
        try { Audio.SFX.explosion?.(); } catch (_e) {}
      }
      if (H.dyingT >= 2.55) {
        if (typeof explode === 'function') {
          explode(e.x, e.y, 125, 'red');
          explode(e.x - 52, e.y - 24, 72, 'orange');
          explode(e.x + 52, e.y + 24, 72, 'orange');
        }
        if (typeof spawnShockRing === 'function') {
          spawnShockRing(e.x, e.y, 240, 'orange');
          spawnShockRing(e.x, e.y, 150, 'red');
        }
        shake = Math.max(shake || 0, 14);
        try { Audio.SFX.explosionBig?.(); } catch (_e) {}
        if (typeof spawnPowerup === 'function') { try { spawnPowerup(e.x, e.y, 'missile'); } catch (_e) {} }
        e.dead = true;
        S4O.harrier = null;
      }
      return;
    }

    const W = typeof worldWidth === 'function' ? worldWidth() : 680;
    const vh = typeof VH === 'number' ? VH : 640;
    const oppX = H.stationX < 340 ? Math.min(camRightX() - 122, 534) : Math.max(camLeftX() + 122, 146);

    if (H.phase === 'overflight_up') {
      // Massive carrier roars SOUTH -> NORTH RIGHT OVER player & Iron Warden casting a huge dark shadow!
      e._noHit = true;
      H.rot = Math.PI;
      const dur = 2.25, u = clamp(H.t / dur, 0, 1);
      e.x = W * 0.5 + Math.sin(u * Math.PI) * 20;
      e.y = lerp(vh + 320, -340, u);
      H.scale = lerp(1.62, 1.32, u);
      shake = Math.max(shake || 0, 4.5 * (1 - Math.abs(u - 0.5) * 1.25));
      if (u >= 1) {
        H.phase = 'descend_deploy';
        H.t = 0; H.rot = 0; H.scale = 1.0;
        e.x = H.stationX; e.y = -240;
        H.queue = buildWardenHarrierQueue(H.owner);
      }
    } else if (H.phase === 'descend_deploy') {
      e._noHit = e.y < 30;
      H.rot = 0; H.scale = 1.0;
      e.y += clamp((H.stationY - e.y) * 3.0, 150, 320) * dt;
      e.x = H.stationX + Math.sin(H.t * 2.4) * 8;
      if (H.owner && !H.owner.dead) {
        H.owner.x += clamp(oppX - H.owner.x, -260 * dt, 260 * dt);
        if (H.stationX < 340) H.owner.x = Math.max(H.owner.x, 470);
        else H.owner.x = Math.min(H.owner.x, 210);
      }
      if (e.y >= H.stationY - 6) {
        e.y = H.stationY; e._noHit = false;
        H.phase = 'open_deploy'; H.t = 0; H.doorOpen = true; H.deployCd = 0.40;
        try { Audio.SFX.bossPhase?.(); } catch (_e) {}
      }
    } else if (H.phase === 'open_deploy') {
      e._noHit = false;
      e.x = H.stationX + Math.sin(H.t * 1.6) * 8;
      e.y = H.stationY + Math.cos(H.t * 2.0) * 4;
      if (H.owner && !H.owner.dead) {
        H.owner.x += clamp(oppX - H.owner.x, -260 * dt, 260 * dt);
        if (H.stationX < 340) H.owner.x = Math.max(H.owner.x, 470);
        else H.owner.x = Math.min(H.owner.x, 210);
      }
      H.deployCd -= dt;
      if (H.queue.length > 0 && H.deployCd <= 0) {
        const nextSlot = H.queue.shift();
        launchWingJetFromHarrier(e, nextSlot);
        H.deployCd = 0.50; // Crisp staggered launch so all 6 jets visibly scale out of the open bay!
      }
      if (H.queue.length === 0 && H.t > 1.1) {
        H.doorOpen = false;
        H.phase = 'cover'; H.t = 0;
      }
    } else if (H.phase === 'cover') {
      e._noHit = false;
      e.x = H.stationX + Math.sin(H.t * 1.5) * 14;
      e.y = H.stationY + Math.cos(H.t * 2.0) * 5;
      if (H.owner && !H.owner.dead) {
        H.owner.x += clamp(oppX - H.owner.x, -240 * dt, 240 * dt);
        if (H.stationX < 340) H.owner.x = Math.max(H.owner.x, 470);
        else H.owner.x = Math.min(H.owner.x, 210);
      }
      H.podCd -= dt;
      if (H.podCd <= 0) {
        H.podCd = 0.95;
        const tgt = (typeof targetShip === 'function' ? targetShip(e.x, e.y) : player) || { x: 340, y: 480 };
        for (const pod of H.pods) {
          if (pod.dead) continue;
          const px = e.x + pod.dx, py = e.y + pod.dy + 42;
          const a = Math.PI / 2 + clamp(Math.atan2(tgt.y - py, tgt.x - px) - Math.PI / 2, -0.42, 0.42);
          const q = eShootT(px, py, a, 4.4, 'mg', { w: 7, h: 16, silent: true });
          if (q && !q.dead) { q._weaponProof = true; q._shootable = false; }
        }
        try { Audio.SFX.enemyMachineGunHeavy?.(); } catch (_e) {}
      }
      if (H.t >= 3.2) {
        // Drives OVER us heading SOUTH!
        H.phase = 'sweep_south'; H.t = 0; H.startY = e.y;
        try { Audio.SFX.tlvJetThrust?.(); } catch (_e) {}
      }
    } else if (H.phase === 'sweep_south') {
      // Sweeps SOUTH right OVER our player ship casting a giant shadow, then turns around for the next wave!
      H.rot = 0;
      const dur = 1.65, u = clamp(H.t / dur, 0, 1);
      e.y = lerp(H.startY || H.stationY, vh + 320, u * u);
      H.scale = lerp(1.0, 1.40, u);
      e._noHit = u > 0.45;
      shake = Math.max(shake || 0, 3.0 * (1 - u));
      if (u >= 1) {
        H.phase = 'turnaround'; H.t = 0; e._noHit = true;
      }
    } else if (H.phase === 'turnaround') {
      // Never stops coming in waves until the player takes it down!
      e._noHit = true;
      if (H.t >= 1.8) {
        H.waveNum++;
        const nextSide = (H.waveNum % 2 === 1) ? -1 : 1;
        H.stationX = nextSide < 0 ? Math.max(camLeftX() + 172, W * 0.27) : Math.min(camRightX() - 172, W * 0.73);
        H.phase = 'overflight_up'; H.t = 0; H.scale = 1.48; H.rot = Math.PI;
        e.x = W * 0.5; e.y = vh + 300;
        if (typeof floatText === 'function') floatText(W * 0.5, vh * 0.42, 'WARSHIP HARRIER — WAVE ' + H.waveNum + '!', '#ffcf55');
        try { Audio.SFX.tlvJetThrust?.(); Audio.SFX.chargeDash?.(); } catch (_e) {}
      }
    } else if (H.phase === 'peel_out') {
      e.y -= 280 * dt;
      if (e.y < -320) { e.dead = true; S4O.harrier = null; }
    }
  }

  function drawWarshipHarrier(e) {
    const H = e._s4Harrier;
    if (!H || e.dead || H.phase === 'turnaround') return false;
    const key = 's4hq_harrier_open';
    if (!XART.rdy(key)) return false;
    const im = XART.get(key);
    const sc = H.scale || 1;
    const w = e.w * sc, h = e.h * sc;
    const overflying = H.phase === 'overflight_up' || H.phase === 'sweep_south';

    // Massive dark carrier shadow cast over BOTH player ship & Iron Warden during overflight passes!
    if (overflying) {
      ctx.save();
      ctx.globalAlpha = 0.46;
      ctx.fillStyle = '#03050a';
      ctx.beginPath();
      ctx.ellipse(Math.round(e.x + 28), Math.round(e.y + 48), w * 0.46, h * 0.43, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.globalAlpha = 1;
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(e.x), Math.round(e.y));
    if (H.rot) ctx.rotate(H.rot);

    // Main GPT Desert Warship Harrier hull (pitch-black recessed open bay in center, 4 rear nozzles at TOP/NORTH!)
    ctx.drawImage(im, -w / 2, -h / 2, w, h);

    // Smoothly animated sliding left & right armored hangar doors (0 = flush closed, 1 = retracted wide open!)
    const doorOpenAmt = clamp(H.doorT ?? (H.doorOpen ? 1 : 0), 0, 1);
    if (doorOpenAmt < 0.99 && XART.rdy('s4hq_harrier_door_l') && XART.rdy('s4hq_harrier_door_r')) {
      const bayW = w * 0.258, bayH = h * 0.330;
      const bayX = -bayW / 2, bayY = h * 0.073 - bayH / 2;
      const halfW = bayW / 2;
      const slide = doorOpenAmt * halfW;
      ctx.save();
      ctx.beginPath();
      ctx.rect(bayX, bayY, bayW, bayH);
      ctx.clip();
      ctx.drawImage(XART.get('s4hq_harrier_door_l'), bayX - slide, bayY, halfW, bayH);
      ctx.drawImage(XART.get('s4hq_harrier_door_r'), bayX + halfW + slide, bayY, halfW, bayH);
      ctx.restore();
    }

    // Soft radial additive hangar launch glow right inside the pitch-black bay opening as each jet exits!
    if (doorOpenAmt > 0.25 && H.bayFlash > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const a = Math.min(0.85, H.bayFlash * 1.9);
      const by = h * 0.073;
      const bg = ctx.createRadialGradient(0, by, 2, 0, by, 38 * sc);
      bg.addColorStop(0, 'rgba(255, 240, 175,' + a.toFixed(3) + ')');
      bg.addColorStop(0.55, 'rgba(255, 175, 55,' + (a * 0.52).toFixed(3) + ')');
      bg.addColorStop(1, 'rgba(255, 110, 20, 0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.ellipse(0, by, 28 * sc, 36 * sc, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 4 roaring rear-facing animated thruster flames anchored DEAD-CENTER inside the 4 TOP (NORTH) jet nozzles!
    drawHarrierCircularThrusters(sc, w, h, false, 's4hq_harrier_thr');

    // Modular left/right twin-barrel wing gun pods bolted flush onto the swept outer wings (hide when blown off!)
    for (const pod of H.pods) {
      const pk = pod.id === 'podL' ? 's4hq_harrier_pod_l' : 's4hq_harrier_pod_r';
      if (pod.dead || !XART.rdy(pk)) continue;
      const pIm = XART.get(pk);
      const pw = 48 * sc, ph = 80 * sc;
      ctx.drawImage(pIm, pod.dx * sc - pw / 2, pod.dy * sc - ph / 2, pw, ph);
      if (pod.flash > 0 && typeof xartTint === 'function') {
        const pf = xartTint(pk, '#ffe4b5', 1);
        if (pf) { ctx.globalAlpha = Math.min(0.42, pod.flash * 3.4); ctx.drawImage(pf, pod.dx * sc - pw / 2, pod.dy * sc - ph / 2, pw, ph); ctx.globalAlpha = 1; }
      }
    }

    if (e.flash > 0 && typeof xartTint === 'function') {
      const hf = xartTint(key, '#ffe4b5', 1);
      if (hf) { ctx.globalAlpha = Math.min(0.22, e.flash * 2.2); ctx.drawImage(hf, -w / 2, -h / 2, w, h); ctx.globalAlpha = 1; }
    }
    ctx.restore();

    // World-Space Elite Health Bar cleanly below the top boss HUD bar (NEVER overlaps Iron Warden's boss bar!)
    if (!overflying && H.phase !== 'dying' && e.y > 40) {
      const ratio = clamp(e.hp / Math.max(1, e.maxhp), 0, 1);
      const bw = 138, bh = 7;
      const bx = Math.round(e.x - bw / 2), by = Math.max((typeof PLAY !== 'undefined' ? PLAY.y : 0) + 64, Math.round(e.y - h * 0.48 - 10));
      ctx.save();
      ctx.fillStyle = 'rgba(8, 10, 16, 0.90)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx.strokeStyle = 'rgba(255, 210, 110, 0.85)';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx - 1.5, by - 1.5, bw + 3, bh + 3);
      ctx.fillStyle = ratio < 0.30 ? '#ff4638' : '#ffb830';
      ctx.fillRect(bx, by, Math.max(1, Math.round(bw * ratio)), bh);
      ctx.fillStyle = ratio < 0.30 ? '#ffb5ae' : '#fff0a8';
      ctx.fillRect(bx, by, Math.max(1, Math.round(bw * ratio)), 2);
      ctx.restore();
    }
    return true;
  }

  // Hook wing17Tick so ALL Orbit Wing jets are physically delivered in waves of 6 by the Giant Warship Harrier!
  if (S4O.base.wingTick) {
    wing17Tick = function(b, dt) {
      if (!isS4() || !b || b._ship !== 'olivewarden') return S4O.base.wingTick.apply(this, arguments);
      const W = wing17State(b);
      if (!W) return false;
      W.t += dt;
      W.c = wing17CentreStep(b);
      for (const s of W.slots) {
        if (s.e && (s.e.dead || s.e._dyingT != null || !enemies.includes(s.e))) {
          s.e = null;
          s.wait = S4O.harrierDestroyed ? 9999 : 4.0;
          s.warn = 0;
          s.gen = (s.gen || 0) + 1;
        }
        if (s.e || S4O.harrierDestroyed) { s.warn = 0; continue; }
        s.wait -= dt;
      }
      if (!S4O.harrierDestroyed && (!S4O.harrier || S4O.harrier.dead)) {
        spawnWarshipHarrier(b, W.slots);
      }
      return true;
    };
  }

  // =========================================================================
  // C2. LIGHTNING FIGHTER JETS, LARGE CHAIN-LIGHTNING ELITE JETS &
  //     MODULAR LIGHTNING STORM HARRIER (STORM SOVEREIGN BOSS SUPPORT!)
  // =========================================================================
  function spawnLightningFighter(x, y, side, opts = {}) {
    if (!isS4()) return null;
    warmAllHQ();
    const rank = rankIdx();
    const variant = opts.variant || ((S4O.lightningFightersSpawned % 2 === 0) ? 'a' : 'b');
    const hp = Math.round([12, 16, 20, 24, 28][rank] * ((typeof coopActive === 'function' && coopActive()) ? 1.30 : 1));
    const e = {
      type: variant === 'a' ? 's4_lightning_fighter_a' : 's4_lightning_fighter_b',
      x, y, vx: 0, vy: 165,
      w: 66, h: 66, _drawW: 66, _drawH: 66,
      hp, maxhp: hp, _maxhp: hp,
      t: 0, flash: 0, dead: false, score: 950, dropOk: true, _noHit: !!opts.fromHarrier,
      pattern: 's4lfighter', shoots: false, fireCd: 999, fireRate: 999, amp: 0,
      ground: false, _v31KeepOffscreen: true,
      _s4LFighter: {
        variant,
        side: side || 1,
        t: 0,
        phase: opts.fromHarrier ? 'launch' : 'dive',
        scale: opts.fromHarrier ? 0.18 : 1.0,
        ang: Math.PI / 2,
        cd: opts.fromHarrier ? 1.25 : 0.72,
        passes: 0,
      }
    };
    enemies.push(e);
    S4O.lightningFightersSpawned++;
    if (typeof stageStats !== 'undefined') stageStats.spawned++;
    if (typeof stageScoreOffer === 'function') stageScoreOffer(e.score);
    return e;
  }

  function tickLightningFighter(e, dt) {
    const F = e._s4LFighter;
    if (!F || e.dead || e._dyingT != null) return;
    F.t += dt;
    e.flash = Math.max(0, (e.flash || 0) - dt);
    const rank = rankIdx();
    const topY = typeof PLAY !== 'undefined' ? PLAY.y : 0;
    const vh = typeof VH !== 'undefined' ? VH : 640;
    const W = typeof worldWidth === 'function' ? worldWidth() : 680;
    const tgt = (typeof targetShip === 'function' ? targetShip(e.x, e.y) : player) || { x: 340, y: 480 };

    if (F.phase === 'launch') {
      // Emerge straight out of the Harrier's open hangar bay mouth, scaling 0.18 -> 1.0 and curving left/right!
      const u = clamp(F.t / 1.05, 0, 1);
      const ease = 1 - Math.pow(1 - u, 2.2);
      F.scale = lerp(0.18, 1.0, ease);
      e._noHit = u < 0.55;
      e.vx = F.side * lerp(38, 185, u);
      e.vy = lerp(95, 165, u);
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      if (u >= 1) { F.phase = 'dive'; F.scale = 1.0; e._noHit = false; F.t = 0; }
    } else {
      // Crisp, readable arcade flight speed so the player clearly registers the Lightning Fighter & can dogfight it!
      F.scale = 1.0;
      const sway = Math.sin(F.t * 1.9 + F.side) * 84;
      const homeX = clamp(tgt.x + F.side * 96, 68, W - 68);
      const steerX = clamp((homeX - e.x) * 0.95 + sway, -135, 135);
      e.vx = lerp(e.vx || 0, steerX, Math.min(1, dt * 3.5));
      e.vy = 108 + rank * 8;
      e.x += e.vx * dt;
      e.y += e.vy * dt;
    }
    F.ang = Math.atan2(e.vy, e.vx);

    F.cd -= dt;
    if (F.phase !== 'launch' && F.cd <= 0 && e.y > topY + 45 && e.y < vh - 140) {
      F.cd = [1.85, 1.60, 1.40, 1.22, 1.08][rank];
      const aim = Math.atan2(tgt.y - e.y, tgt.x - e.x);
      const spd = 4.4 + rank * 0.28;
      for (const side of [-14, 14]) {
        const q = eShootT(e.x + side, e.y + 18, aim + side * 0.004, spd, 'mg', { w: 12, h: 30, silent: true });
        if (q && !q.dead) { q._s4ElecBolt = true; q._weaponProof = true; q._shootable = false; q._noArsenal = true; }
      }
      try { Audio.SFX.enemyLightningChaingun?.(); } catch (_e) {}
    }
    if (e.y > vh + 95 || e.x < -120 || e.x > W + 120) e.dead = true;
  }

  function drawLightningFighter(e) {
    const F = e._s4LFighter;
    if (!F || e.dead || e._dyingT != null) return false;
    const key = F.variant === 'a' ? 's4hq_lfighter_a' : 's4hq_lfighter_b';
    if (!XART.rdy(key)) return false;
    const im = XART.get(key), sc = F.scale || 1;
    const w = e.w * sc, h = e.h * sc;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(e.x), Math.round(e.y));
    ctx.rotate(F.ang - Math.PI / 2);
    // Crisp upward blue plasma jet exhaust behind twin tail nozzles
    if (XART.rdy('s4hq_sharrier_thr_up')) {
      const fi = Math.floor(S4O.clock * 24) % 4;
      const thIm = XART.get('s4hq_sharrier_thr_up');
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(thIm, fi * 64, 0, 64, 128, -14 * sc, -h * 0.72, 14 * sc, 24 * sc);
      ctx.drawImage(thIm, fi * 64, 0, 64, 128,   0 * sc, -h * 0.72, 14 * sc, 24 * sc);
      ctx.restore();
    }
    ctx.drawImage(im, -w / 2, -h / 2, w, h);
    if (e.flash > 0 && typeof xartTint === 'function') {
      const tf = xartTint(key, '#d8f8ff', 1);
      if (tf) { ctx.globalAlpha = Math.min(0.24, e.flash * 2.4); ctx.drawImage(tf, -w / 2, -h / 2, w, h); }
    }
    ctx.restore();
    return true;
  }

  function spawnChainLightningElite(x, y, opts = {}) {
    if (!isS4()) return null;
    if (!opts.fromHarrier && enemies.some(o => isLive(o) && o._s4ChainElite)) return null;
    warmAllHQ();
    const rank = rankIdx();
    const coop = (typeof coopActive === 'function' && coopActive()) ? 1.35 : 1.0;
    const variant = opts.variant || ((S4O.chainElitesSpawned % 2 === 0) ? 'a' : 'b');
    const hp = Math.round([58, 74, 92, 112, 130][rank] * coop);
    const W = typeof worldWidth === 'function' ? worldWidth() : 680;
    // Large commanding elite scale (116x116 — tuned crisp silhouette, always flies cleanly above ground tanks!)
    const e = {
      type: variant === 'a' ? 's4_chain_elite_a' : 's4_chain_elite_b',
      x: clamp(x, 96, W - 96), y: y ?? -90, vx: 0, vy: 128,
      w: 116, h: 116, _drawW: 116, _drawH: 116,
      hp, maxhp: hp, _maxhp: hp,
      t: 0, flash: 0, dead: false, score: 3400, dropOk: true, _noHit: !!opts.fromHarrier,
      pattern: 's4chainelite', shoots: false, fireCd: 999, fireRate: 999, amp: 0,
      ground: false, _s4Elite: true, _v31KeepOffscreen: true,
      _s4ChainElite: {
        variant,
        t: 0,
        phase: opts.fromHarrier ? 'launch' : 'enter',
        scale: opts.fromHarrier ? 0.18 : 1.0,
        side: opts.side || ((x < W * 0.5) ? 1 : -1),
        ang: Math.PI / 2,
        cd: opts.fromHarrier ? 1.35 : 0.85,
        chargeT: 0,
        passCount: 0,
      }
    };
    enemies.push(e);
    S4O.chainElitesSpawned++;
    if (typeof stageStats !== 'undefined') stageStats.spawned++;
    if (typeof stageScoreOffer === 'function') stageScoreOffer(e.score);
    return e;
  }

  function tickChainLightningElite(e, dt) {
    const C = e._s4ChainElite;
    if (!C || e.dead || e._dyingT != null) return;
    C.t += dt;
    e.flash = Math.max(0, (e.flash || 0) - dt);
    const rank = rankIdx();
    const topY = typeof PLAY !== 'undefined' ? PLAY.y : 0;
    const vh = typeof VH !== 'undefined' ? VH : 640;
    const W = typeof worldWidth === 'function' ? worldWidth() : 680;
    const tgt = (typeof targetShip === 'function' ? targetShip(e.x, e.y) : player) || { x: 340, y: 480 };

    if (C.phase === 'launch') {
      // Dramatic 0.18 -> 1.0 scale-out straight from the Storm Harrier's open hangar bay mouth!
      const u = clamp(C.t / 1.10, 0, 1);
      const ease = 1 - Math.pow(1 - u, 2.2);
      C.scale = lerp(0.18, 1.0, ease);
      e._noHit = u < 0.55;
      e.vx = C.side * lerp(34, 155, u);
      e.vy = lerp(85, 130, u);
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      if (u >= 1) { C.phase = 'sweep'; C.scale = 1.0; e._noHit = false; C.t = 0; }
    } else if (C.phase === 'enter') {
      C.scale = 1.0;
      e.vx = Math.sin(C.t * 1.5) * 34;
      e.vy = 94;
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      if (e.y >= topY + 128) { C.phase = 'sweep'; C.t = 0; C.cd = 0.65; }
    } else if (C.phase === 'sweep') {
      // Majestic readable heavy-gunship sweep — never blurs past too fast to read!
      const wantX = clamp(W * 0.5 + Math.sin(C.t * 0.85 + C.side) * 175, 96, W - 96);
      const wantY = topY + 136 + Math.cos(C.t * 1.1) * 28;
      e.vx = lerp(e.vx || 0, clamp((wantX - e.x) * 1.5, -88, 88), Math.min(1, dt * 3.2));
      e.vy = lerp(e.vy || 0, clamp((wantY - e.y) * 1.5, -62, 62), Math.min(1, dt * 3.2));
      e.x += e.vx * dt;
      e.y += e.vy * dt;

      C.cd -= dt;
      if (C.cd <= 0) {
        C.phase = 'charge';
        C.chargeT = 0;
        try { Audio.SFX.bossWeaponCharge?.(); } catch (_e) {}
      }
      if (C.t >= 8.5 && C.passCount >= 2) { C.phase = 'dive_exit'; C.t = 0; }
    } else if (C.phase === 'charge') {
      // Smooth readable forward bank while charging wingtip arcs (neither frozen nor blurring past!)
      C.chargeT += dt;
      const bankDir = e.x < W * 0.5 ? 1 : -1;
      e.vx = lerp(e.vx || (bankDir * 52), bankDir * 56, Math.min(1, dt * 2.5));
      e.vy = 26 + Math.sin(C.chargeT * 8) * 8;
      e.x = clamp(e.x + e.vx * dt, 92, W - 92);
      e.y += e.vy * dt;
      const warm = [0.82, 0.74, 0.66, 0.58, 0.52][rank];
      if (C.chargeT >= warm) {
        // Tuned readable CHAIN-LIGHTNING PAIRED ARC VOLLEY (2 tethered high-voltage bolts with a fair dodge lane!)
        const aim = Math.atan2(tgt.y - e.y, tgt.x - e.x);
        const spd = 4.2 + rank * 0.26;
        const leftQ  = eShootT(e.x - 34, e.y + 34, aim - 0.16, spd, 'mg', { w: 13, h: 32, silent: true });
        const rightQ = eShootT(e.x + 34, e.y + 34, aim + 0.16, spd, 'mg', { w: 13, h: 32, silent: true });
        for (const q of [leftQ, rightQ]) {
          if (q && !q.dead) { q._s4ElecBolt = true; q._weaponProof = true; q._shootable = false; q._noArsenal = true; }
        }
        if (leftQ && rightQ && !leftQ.dead && !rightQ.dead) {
          S4O.chainTethers.push({ a: leftQ, b: rightQ, life: 1.9 });
        }
        // 1 shootable homing electric missile only every 2nd volley on Hard/Furious!
        if (rank >= 2 && C.passCount % 2 === 1) {
          const hm = eShootT(e.x, e.y + 28, aim, 3.0 + rank * 0.20, 'emissile', { w: 12, h: 24, silent: true });
          if (hm && !hm.dead) { hm._shootable = true; hm._weaponProof = false; hm.hp = 2; hm.homing = true; hm.turn = 0.018; }
        }
        if (typeof spawnShockRing === 'function') spawnShockRing(e.x, e.y + 18, 76, 'blue');
        try { Audio.SFX.geyserLightning?.(); } catch (_e) {}
        C.passCount++;
        C.phase = C.passCount >= 3 ? 'dive_exit' : 'sweep';
        C.cd = [2.35, 2.05, 1.80, 1.58, 1.38][rank];
      }
    } else if (C.phase === 'dive_exit') {
      // Smooth readable curving exit peel-off off the bottom!
      e.vx = lerp(e.vx || 0, C.side * 95, Math.min(1, dt * 2.5));
      e.vy = Math.min(195, (e.vy || 95) + 145 * dt);
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      if (e.y > vh + 130 || e.x < -150 || e.x > W + 150) e.dead = true;
    }

    // Smooth nose-forward orientation (tilt gently into lateral bank, always facing south in combat!)
    const targetAng = C.phase === 'dive_exit' ? Math.atan2(e.vy, e.vx) : (Math.PI / 2 + clamp(-e.vx * 0.0018, -0.32, 0.32));
    const dA = Math.atan2(Math.sin(targetAng - C.ang), Math.cos(targetAng - C.ang));
    C.ang += clamp(dA, -4.5 * dt, 4.5 * dt);
  }

  function drawChainLightningElite(e) {
    const C = e._s4ChainElite;
    if (!C || e.dead || e._dyingT != null) return false;
    const key = C.variant === 'a' ? 's4hq_chain_elite_a' : 's4hq_chain_elite_b';
    if (!XART.rdy(key)) return false;
    const im = XART.get(key), sc = C.scale || 1;
    const w = e.w * sc, h = e.h * sc;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(e.x), Math.round(e.y));
    ctx.rotate(C.ang - Math.PI / 2);
    // Twin blazing upward blue plasma exhausts
    if (XART.rdy('s4hq_sharrier_thr_up')) {
      const fi = Math.floor(S4O.clock * 24) % 4;
      const thIm = XART.get('s4hq_sharrier_thr_up');
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(thIm, fi * 64, 0, 64, 128, -28 * sc, -h * 0.68, 20 * sc, 36 * sc);
      ctx.drawImage(thIm, fi * 64, 0, 64, 128,   8 * sc, -h * 0.68, 20 * sc, 36 * sc);
      ctx.restore();
    }
    ctx.drawImage(im, -w / 2, -h / 2, w, h);
    // Subtle crisp cyan reactor core accent (preserves full pixel-art silhouette — no blinding blue smear!)
    const pulse = 0.55 + 0.45 * Math.sin(S4O.clock * (C.phase === 'charge' ? 24 : 9));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const gr = (C.phase === 'charge' ? 22 : 14) * sc;
    const rg = ctx.createRadialGradient(0, -6 * sc, 1, 0, -6 * sc, gr);
    rg.addColorStop(0, 'rgba(200,250,255,' + (0.42 * pulse).toFixed(3) + ')');
    rg.addColorStop(0.55, 'rgba(55,215,255,' + (0.20 * pulse).toFixed(3) + ')');
    rg.addColorStop(1, 'rgba(20,120,255,0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(0, -6 * sc, gr, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (e.flash > 0 && typeof xartTint === 'function') {
      const tf = xartTint(key, '#d8f8ff', 1);
      if (tf) { ctx.globalAlpha = Math.min(0.24, e.flash * 2.4); ctx.drawImage(tf, -w / 2, -h / 2, w, h); }
    }
    ctx.restore();

    // Live crackling chain-lightning arc jumping between its two wing Tesla prongs when charging!
    if (C.phase === 'charge' && typeof sa14BlueArc === 'function') {
      sa14BlueArc(e.x - 36 * sc, e.y + 32 * sc, 0, 72 * sc, S4O.clock * 2.8, 0.92);
      sa14BlueArc(e.x - 36 * sc, e.y + 32 * sc, Math.PI / 2, 42 * sc, S4O.clock * 3.4, 0.72);
      sa14BlueArc(e.x + 36 * sc, e.y + 32 * sc, Math.PI / 2, 42 * sc, S4O.clock * 3.4 + 0.5, 0.72);
    }
    return true;
  }

  // =========================================================================
  // C3. MASSIVE MODULAR LIGHTNING STORM HARRIER (STORM SOVEREIGN SUPPORT CARRIER!)
  //     360x424 cobalt-blue dreadnought (1.48x overflight = 533x627!), circular
  //     thruster covers, unstoppable 6-unit wave loop & boss-style EMP death!
  // =========================================================================
  function spawnStormHarrier(bossRef) {
    if (S4O.stormHarrierDestroyed || (S4O.stormHarrier && !S4O.stormHarrier.dead)) return S4O.stormHarrier;
    warmAllHQ();
    const rank = rankIdx();
    const coop = (typeof coopActive === 'function' && coopActive()) ? 1.4 : 1.0;
    const totalHp = Math.round([640, 820, 1020, 1220, 1450][rank] * coop);
    const podHp = Math.round(totalHp * 0.22);
    const side = (S4O.stormHarrierSpawns++ % 2 === 0) ? -1 : 1;
    const W = typeof worldWidth === 'function' ? worldWidth() : 680;
    const vh = typeof VH === 'number' ? VH : 640;
    const prevHp = S4O._stormHarrierSavedHp;
    const hpNow = (prevHp != null && prevHp > 0) ? prevHp : totalHp;

    const e = {
      type: 's4_storm_harrier',
      x: W * 0.5, y: vh + 280, vx: 0, vy: 0,
      w: 320, h: 260, _drawW: 320, _drawH: 260,
      hp: hpNow, maxhp: totalHp, _maxhp: totalHp,
      t: 0, flash: 0, dead: false, score: 10000, dropOk: true, _noHit: true, _v31KeepOffscreen: true,
      pattern: 's4stormharrier', shoots: false, fireCd: 999, fireRate: 999, amp: 0,
      ground: false, _noSep: true, _mini: true,
      _s4StormHarrier: {
        owner: bossRef,
        phase: 'overflight_up',
        t: 0,
        stationX: side < 0 ? Math.max(camLeftX() + 184, W * 0.27) : Math.min(camRightX() - 184, W * 0.73),
        stationY: (typeof PLAY !== 'undefined' ? PLAY.y : 0) + 210,
        doorOpen: false,
        doorT: 0,
        bayFlash: 0,
        queue: ['fighter_l', 'fighter_r', 'chain_elite_a', 'fighter_l', 'fighter_r', 'chain_elite_b'],
        deployCd: 0.48,
        podCd: 0.85,
        dyingT: 0,
        blastCd: 0,
        scale: 1.56,
        rot: Math.PI,
        smokeCd: 0,
        waveNum: 1,
        pods: [
          { id: 'podL', dx: -116, dy: 22, hp: S4O._stormHarrierPodL ?? podHp, maxhp: podHp, flash: 0, dead: (S4O._stormHarrierPodL === 0) },
          { id: 'podR', dx:  116, dy: 22, hp: S4O._stormHarrierPodR ?? podHp, maxhp: podHp, flash: 0, dead: (S4O._stormHarrierPodR === 0) },
        ]
      }
    };
    S4O.stormHarrier = e;
    enemies.push(e);
    if (typeof floatText === 'function') floatText(W * 0.5, vh * 0.40, 'LIGHTNING HARRIER INBOUND!', '#7cf8ff');
    if (typeof spawnShockRing === 'function') spawnShockRing(W * 0.5, vh * 0.5, 220, 'blue');
    shake = Math.max(shake || 0, 8);
    try { Audio.SFX.geyserLightning?.(); Audio.SFX.tlvJetThrust?.(); } catch (_e) {}
    return e;
  }

  function tickStormHarrier(e, dt) {
    const H = e._s4StormHarrier;
    if (!H || e.dead) return;
    H.t += dt;
    H.doorT = clamp((H.doorT || 0) + (H.doorOpen ? 1 : -1) * dt * 2.4, 0, 1);
    e.flash = Math.max(0, (e.flash || 0) - dt);
    H.bayFlash = Math.max(0, H.bayFlash - dt);
    for (const p of H.pods) p.flash = Math.max(0, p.flash - dt);

    if (!H.owner || H.owner.dead || !bossActive) {
      if (H.phase !== 'dying') H.phase = 'peel_out';
    }

    const hpRatio = e.hp / Math.max(1, e.maxhp);
    H.smokeCd -= dt;
    if (hpRatio < 0.75 && H.smokeCd <= 0 && typeof spark === 'function') {
      H.smokeCd = hpRatio < 0.35 ? 0.08 : 0.20;
      spark(e.x + (Math.random() - 0.5) * 110, e.y + (Math.random() - 0.5) * 95, hpRatio < 0.35 ? '#66e8ff' : '#99ccff', 1);
    }

    // FULL MULTI-STAGE BOSS EMP DEATH (2.6s cascading electric blasts + crash plummet + massive EMP shockwave!)
    if (H.phase === 'dying') {
      H.dyingT += dt;
      H.scale = Math.max(0.42, 1 - H.dyingT * 0.22);
      e.y += 42 * dt;
      e.x += Math.sin(H.dyingT * 42) * 3.8;
      H.blastCd -= dt;
      if (H.blastCd <= 0) {
        H.blastCd = 0.14;
        if (typeof explode === 'function') {
          explode(e.x + (Math.random() - 0.5) * 165 * H.scale, e.y + (Math.random() - 0.5) * 165 * H.scale, 38 + Math.random() * 26, 'blue');
        }
        shake = Math.max(shake || 0, 6);
        try { Audio.SFX.explosion?.(); Audio.SFX.geyserLightning?.(); } catch (_e) {}
      }
      if (H.dyingT >= 2.55) {
        if (typeof explode === 'function') {
          explode(e.x, e.y, 130, 'blue');
          explode(e.x - 55, e.y - 24, 76, 'blue');
          explode(e.x + 55, e.y + 24, 76, 'blue');
        }
        if (typeof spawnShockRing === 'function') {
          spawnShockRing(e.x, e.y, 260, 'blue');
          spawnShockRing(e.x, e.y, 165, 'blue');
        }
        shake = Math.max(shake || 0, 15);
        try { Audio.SFX.explosionBig?.(); Audio.SFX.geyserLightning?.(); } catch (_e) {}
        if (typeof spawnPowerup === 'function') { try { spawnPowerup(e.x, e.y, 'missile'); } catch (_e) {} }
        e.dead = true;
        S4O.stormHarrier = null;
      }
      return;
    }

    const W = typeof worldWidth === 'function' ? worldWidth() : 680;
    const vh = typeof VH === 'number' ? VH : 640;
    const oppX = H.stationX < 340 ? Math.min(camRightX() - 122, 534) : Math.max(camLeftX() + 122, 146);

    if (H.phase === 'overflight_up') {
      e._noHit = true;
      H.rot = Math.PI;
      const dur = 2.20, u = clamp(H.t / dur, 0, 1);
      e.x = W * 0.5 + Math.sin(u * Math.PI) * 20;
      e.y = lerp(vh + 320, -340, u);
      H.scale = lerp(1.62, 1.32, u);
      shake = Math.max(shake || 0, 4.5 * (1 - Math.abs(u - 0.5) * 1.25));
      if (u >= 1) {
        H.phase = 'descend_deploy';
        H.t = 0; H.rot = 0; H.scale = 1.0;
        e.x = H.stationX; e.y = -240;
        H.queue = ['fighter_l', 'fighter_r', 'chain_elite_a', 'fighter_l', 'fighter_r', 'chain_elite_b'];
      }
    } else if (H.phase === 'descend_deploy') {
      e._noHit = e.y < 30;
      H.rot = 0; H.scale = 1.0;
      e.y += clamp((H.stationY - e.y) * 3.0, 150, 320) * dt;
      e.x = H.stationX + Math.sin(H.t * 2.4) * 8;
      if (H.owner && !H.owner.dead && !H.owner.enter) {
        H.owner.x += clamp(oppX - H.owner.x, -260 * dt, 260 * dt);
        if (H.stationX < 340) H.owner.x = Math.max(H.owner.x, 470);
        else H.owner.x = Math.min(H.owner.x, 210);
      }
      if (e.y >= H.stationY - 6) {
        e.y = H.stationY; e._noHit = false;
        H.phase = 'open_deploy'; H.t = 0; H.doorOpen = true; H.deployCd = 0.40;
        if (H.owner && H.owner._s4war && typeof stage4CoreTurretSpawnMissing === 'function') {
          try { stage4CoreTurretSpawnMissing(H.owner, 0.5); } catch (_e) {}
        }
        try { Audio.SFX.bossPhase?.(); } catch (_e) {}
      }
    } else if (H.phase === 'open_deploy') {
      e._noHit = false;
      e.x = H.stationX + Math.sin(H.t * 1.6) * 8;
      e.y = H.stationY + Math.cos(H.t * 2.0) * 4;
      if (H.owner && !H.owner.dead && !H.owner.enter) {
        H.owner.x += clamp(oppX - H.owner.x, -260 * dt, 260 * dt);
        if (H.stationX < 340) H.owner.x = Math.max(H.owner.x, 470);
        else H.owner.x = Math.min(H.owner.x, 210);
      }
      H.deployCd -= dt;
      if (H.queue.length > 0 && H.deployCd <= 0) {
        const next = H.queue.shift();
        H.bayFlash = 0.46;
        S4O.stormHarrierDeploys++;
        const bx = e.x, by = e.y + e.h * 0.075;
        if (next === 'fighter_l') spawnLightningFighter(bx, by, -1, { fromHarrier: true, variant: 'a' });
        else if (next === 'fighter_r') spawnLightningFighter(bx, by, 1, { fromHarrier: true, variant: 'b' });
        else if (next === 'chain_elite_a') spawnChainLightningElite(bx, by, { fromHarrier: true, side: -1, variant: 'a' });
        else if (next === 'chain_elite_b') spawnChainLightningElite(bx, by, { fromHarrier: true, side: 1, variant: 'b' });
        if (typeof spark === 'function') {
          for (let i = 0; i < 10; i++) spark(bx + (Math.random() - 0.5) * 34, by + 10, '#7cf8ff', 1);
        }
        try { Audio.SFX.geyserLightning?.(); Audio.SFX.tlvJetThrust?.(); } catch (_e) {}
        H.deployCd = 0.52;
      }
      if (H.queue.length === 0 && H.t > 1.1) {
        H.doorOpen = false;
        H.phase = 'cover'; H.t = 0;
      }
    } else if (H.phase === 'cover') {
      e._noHit = false;
      e.x = H.stationX + Math.sin(H.t * 1.5) * 14;
      e.y = H.stationY + Math.cos(H.t * 2.0) * 5;
      if (H.owner && !H.owner.dead && !H.owner.enter) {
        H.owner.x += clamp(oppX - H.owner.x, -240 * dt, 240 * dt);
        if (H.stationX < 340) H.owner.x = Math.max(H.owner.x, 470);
        else H.owner.x = Math.min(H.owner.x, 210);
      }
      H.podCd -= dt;
      if (H.podCd <= 0) {
        H.podCd = 0.90;
        const tgt = (typeof targetShip === 'function' ? targetShip(e.x, e.y) : player) || { x: 340, y: 480 };
        for (const pod of H.pods) {
          if (pod.dead) continue;
          const px = e.x + pod.dx, py = e.y + pod.dy + 44;
          const a = Math.PI / 2 + clamp(Math.atan2(tgt.y - py, tgt.x - px) - Math.PI / 2, -0.45, 0.45);
          const q = eShootT(px, py, a, 5.1, 'mg', { w: 12, h: 32, silent: true });
          if (q && !q.dead) { q._s4ElecBolt = true; q._weaponProof = true; q._shootable = false; q._noArsenal = true; }
        }
        try { Audio.SFX.enemyLightningChaingun?.(); } catch (_e) {}
      }
      if (H.t >= 3.4) {
        H.phase = 'sweep_south'; H.t = 0; H.startY = e.y;
        try { Audio.SFX.tlvJetThrust?.(); Audio.SFX.geyserLightning?.(); } catch (_e) {}
      }
    } else if (H.phase === 'sweep_south') {
      H.rot = 0;
      const dur = 1.65, u = clamp(H.t / dur, 0, 1);
      e.y = lerp(H.startY || H.stationY, vh + 320, u * u);
      H.scale = lerp(1.0, 1.40, u);
      e._noHit = u > 0.45;
      shake = Math.max(shake || 0, 3.2 * (1 - u));
      if (u >= 1) { H.phase = 'turnaround'; H.t = 0; e._noHit = true; }
    } else if (H.phase === 'turnaround') {
      e._noHit = true;
      if (H.t >= 2.0) {
        H.waveNum++;
        const nextSide = (H.waveNum % 2 === 1) ? -1 : 1;
        H.stationX = nextSide < 0 ? Math.max(camLeftX() + 172, W * 0.27) : Math.min(camRightX() - 172, W * 0.73);
        H.phase = 'overflight_up'; H.t = 0; H.scale = 1.48; H.rot = Math.PI;
        e.x = W * 0.5; e.y = vh + 300;
        if (typeof floatText === 'function') floatText(W * 0.5, vh * 0.40, 'LIGHTNING HARRIER — WAVE ' + H.waveNum + '!', '#7cf8ff');
        try { Audio.SFX.geyserLightning?.(); Audio.SFX.tlvJetThrust?.(); } catch (_e) {}
      }
    } else if (H.phase === 'peel_out') {
      e.y -= 280 * dt;
      if (e.y < -320) { e.dead = true; S4O.stormHarrier = null; }
    }
  }

  function drawStormHarrier(e) {
    const H = e._s4StormHarrier;
    if (!H || e.dead || H.phase === 'turnaround') return false;
    const key = 's4hq_sharrier_open';
    if (!XART.rdy(key)) return false;
    const im = XART.get(key), sc = H.scale || 1;
    const w = e.w * sc, h = e.h * sc;
    const overflying = H.phase === 'overflight_up' || H.phase === 'sweep_south';

    if (overflying) {
      ctx.save();
      ctx.globalAlpha = 0.48;
      ctx.fillStyle = '#020612';
      ctx.beginPath();
      ctx.ellipse(Math.round(e.x + 28), Math.round(e.y + 48), w * 0.46, h * 0.43, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.globalAlpha = 1;
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(e.x), Math.round(e.y));
    if (H.rot) ctx.rotate(H.rot);

    // Main GPT Cobalt-Blue Lightning Storm Harrier hull (pitch-black recessed open bay, 4 rear North nozzles!)
    ctx.drawImage(im, -w / 2, -h / 2, w, h);

    // Smoothly animated sliding left & right cobalt armored hangar doors (0 = flush closed, 1 = retracted wide open!)
    const doorOpenAmt = clamp(H.doorT ?? (H.doorOpen ? 1 : 0), 0, 1);
    if (doorOpenAmt < 0.99 && XART.rdy('s4hq_sharrier_door_l') && XART.rdy('s4hq_sharrier_door_r')) {
      const bayW = w * 0.278, bayH = h * 0.318;
      const bayX = -bayW / 2, bayY = h * 0.075 - bayH / 2;
      const halfW = bayW / 2;
      const slide = doorOpenAmt * halfW;
      ctx.save();
      ctx.beginPath();
      ctx.rect(bayX, bayY, bayW, bayH);
      ctx.clip();
      ctx.drawImage(XART.get('s4hq_sharrier_door_l'), bayX - slide, bayY, halfW, bayH);
      ctx.drawImage(XART.get('s4hq_sharrier_door_r'), bayX + halfW + slide, bayY, halfW, bayH);
      ctx.restore();
    }

    // Soft radial additive electric-cyan launch glow inside the pitch-black bay as each unit scales out!
    if (doorOpenAmt > 0.25 && H.bayFlash > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const a = Math.min(0.88, H.bayFlash * 1.9);
      const by = h * 0.075;
      const bg = ctx.createRadialGradient(0, by, 2, 0, by, 38 * sc);
      bg.addColorStop(0, 'rgba(220, 255, 255,' + a.toFixed(3) + ')');
      bg.addColorStop(0.55, 'rgba(70, 225, 255,' + (a * 0.55).toFixed(3) + ')');
      bg.addColorStop(1, 'rgba(20, 120, 255, 0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.ellipse(0, by, 28 * sc, 36 * sc, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 4 roaring upward electric-blue plasma flames anchored DEAD-CENTER inside the 4 rear North engine nozzles!
    drawHarrierCircularThrusters(sc, w, h, true, 's4hq_sharrier_thr_up');

    // Destructible modular Tesla-Coil Wing Turret Pods bolted flush onto the swept outer wings!
    for (const pod of H.pods) {
      const pk = pod.id === 'podL' ? 's4hq_sharrier_pod_l' : 's4hq_sharrier_pod_r';
      if (pod.dead || !XART.rdy(pk)) continue;
      const pIm = XART.get(pk), pw = 76 * sc, ph = 84 * sc;
      ctx.drawImage(pIm, pod.dx * sc - pw / 2, pod.dy * sc - ph / 2, pw, ph);
      if (pod.flash > 0 && typeof xartTint === 'function') {
        const pf = xartTint(pk, '#d8f8ff', 1);
        if (pf) { ctx.globalAlpha = Math.min(0.42, pod.flash * 3.4); ctx.drawImage(pf, pod.dx * sc - pw / 2, pod.dy * sc - ph / 2, pw, ph); ctx.globalAlpha = 1; }
      }
    }

    if (e.flash > 0 && typeof xartTint === 'function') {
      const hf = xartTint(key, '#d8f8ff', 1);
      if (hf) { ctx.globalAlpha = Math.min(0.24, e.flash * 2.2); ctx.drawImage(hf, -w / 2, -h / 2, w, h); ctx.globalAlpha = 1; }
    }
    ctx.restore();

    // Live crackling blue Tesla tether arcs from Storm Harrier to Storm Sovereign's tough helper units!
    if ((H.phase === 'open_deploy' || H.phase === 'cover') && H.owner && H.owner._s4war && typeof sa14BlueArc === 'function') {
      for (const helper of (H.owner._s4war.coreTurrets || [])) {
        if (!helper || helper.dead) continue;
        const hd = Math.hypot(helper.x - e.x, helper.y - e.y);
        if (hd > 30 && hd < 540) {
          sa14BlueArc(e.x, e.y + 12, Math.atan2(helper.y - (e.y + 12), helper.x - e.x), hd, S4O.clock * 2.5, 0.65);
        }
      }
    }

    // World-Space Electric-Cyan Elite HP Bar cleanly below the top Storm Sovereign boss bar!
    if (!overflying && H.phase !== 'dying' && e.y > 40) {
      const ratio = clamp(e.hp / Math.max(1, e.maxhp), 0, 1);
      const bw = 138, bh = 7;
      const bx = Math.round(e.x - bw / 2), by = Math.max((typeof PLAY !== 'undefined' ? PLAY.y : 0) + 64, Math.round(e.y - h * 0.48 - 10));
      ctx.save();
      ctx.fillStyle = 'rgba(6, 12, 22, 0.90)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx.strokeStyle = 'rgba(110, 240, 255, 0.85)';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx - 1.5, by - 1.5, bw + 3, bh + 3);
      ctx.fillStyle = ratio < 0.30 ? '#ff4638' : '#3eeeff';
      ctx.fillRect(bx, by, Math.max(1, Math.round(bw * ratio)), bh);
      ctx.fillStyle = ratio < 0.30 ? '#ffb5ae' : '#dcffff';
      ctx.fillRect(bx, by, Math.max(1, Math.round(bw * ratio)), 2);
      ctx.restore();
    }
    return true;
  }

  // =========================================================================
  // D. UNIFIED HIT HANDLER FOR PROPS, ELECTRIC TANKS & BOTH MODULAR HARRIERS
  // =========================================================================
  if (S4O.base.hitEnemy) {
    hitEnemy = function(e, dmg) {
      if (!isS4() || !e) return S4O.base.hitEnemy.apply(this, arguments);
      if (e.type === 's4tanker' && !e.dead && e._dyingT == null) {
        if (e._s4TankerIgnite) return true;
        const d = Math.max(1, dmg || 1);
        e.hp -= d;
        e.flash = 0.14;
        if (typeof weaponHitSfx === 'function') weaponHitSfx('normal');
        if (typeof stageStats !== 'undefined') stageStats.dmgDealt += d;
        if (e.hp <= Math.max(1, (e.maxhp || 20) * 0.22)) {
          // 2-Stage Tanker Ignition! Catches blazing fire, rumbles & burns furiously, then DETONATES massively!
          e.hp = 1;
          e._noHit = true;
          e._s4TankerIgnite = { t: 0, dur: 1.25, blastCd: 0, smokeCd: 0 };
          if (typeof floatText === 'function') floatText(e.x, e.y - 26, 'TANKER IGNITING!', '#ff9b26');
          if (typeof explode === 'function') explode(e.x, e.y - 12, 34, 'orange');
          try { (Audio.SFX.flameThrowerStart || Audio.SFX.alertDanger || Audio.SFX.explosion)?.(); } catch (_e) {}
          shake = Math.max(shake || 0, 4.5);
        }
        return true;
      }
      if (e._s4Prop) {
        if (e._s4Prop.destroyed || e._noHit) return false;
        e.hp -= Math.max(1, dmg || 1);
        e.flash = 0.14;
        if (typeof weaponHitSfx === 'function') weaponHitSfx('normal');
        if (e.hp <= 0) destroyStage4Prop(e, false);
        return true;
      }
      if (e._s4ElecTank) {
        if (e.dead || e._dyingT != null || e._noHit) return false;
        const T = e._s4ElecTank;
        const d = Math.max(1, dmg || 1);
        if (T.turretAlive) {
          T.turretHp = Math.max(0, T.turretHp - d);
          T.turretFlash = 0.16;
          if (T.turretHp <= 0) {
            T.turretAlive = false;
            if (typeof explode === 'function') explode(e.x, e.y, 44, 'blue');
            if (typeof spawnShockRing === 'function') spawnShockRing(e.x, e.y, 68, 'blue');
            if (typeof floatText === 'function') floatText(e.x, e.y - 22, 'TURRET BLOWN!', '#7cf8ff');
            try { Audio.SFX.explosion?.(); } catch (_e) {}
          }
        } else {
          T.hullHp = Math.max(0, T.hullHp - d);
          T.hullFlash = 0.16;
        }
        e.hp = T.turretHp + T.hullHp;
        if (typeof weaponHitSfx === 'function') weaponHitSfx('normal');
        if (typeof stageStats !== 'undefined') stageStats.dmgDealt += d;
        if (e.hp <= 0) { e.hp = 0; killEnemy(e); }
        return true;
      }
      if (e._s4Harrier) {
        const H = e._s4Harrier;
        if (e.dead || H.phase === 'dying') return false;
        const d = Math.max(1, dmg || 1);
        const q = typeof _dmgBullet !== 'undefined' ? _dmgBullet : null;
        let hitPod = null;
        if (q && Number.isFinite(q.x)) {
          for (const pod of H.pods) {
            if (!pod.dead && Math.abs(q.x - (e.x + pod.dx)) < 30 && Math.abs(q.y - (e.y + pod.dy)) < 36) {
              hitPod = pod; break;
            }
          }
        }
        if (hitPod) {
          hitPod.hp = Math.max(0, hitPod.hp - d);
          hitPod.flash = 0.18;
          if (hitPod.hp <= 0) {
            hitPod.dead = true;
            if (typeof explode === 'function') explode(e.x + hitPod.dx, e.y + hitPod.dy, 48, 'orange');
            if (typeof floatText === 'function') floatText(e.x + hitPod.dx, e.y + hitPod.dy - 12, 'POD DESTROYED!', '#ffcf55');
          }
        }
        e.hp = Math.max(0, e.hp - d);
        e.flash = 0.07;
        if (typeof weaponHitSfx === 'function') weaponHitSfx('normal');
        if (typeof stageStats !== 'undefined') stageStats.dmgDealt += d;
        if (e.hp <= 0) {
          H.phase = 'dying';
          H.dyingT = 0;
          H.doorOpen = false;
          S4O.harrierDestroyed = true;
          S4O._harrierSavedHp = 0;
          if (typeof score !== 'undefined') score += e.score;
          if (typeof floatText === 'function') floatText(e.x, e.y - 24, 'HARRIER DOWN! NO REINFORCEMENTS!', '#7cf8ff');
          shake = Math.max(shake || 0, 9);
          try { Audio.SFX.explosionBig?.(); } catch (_e) {}
        }
        return true;
      }
      if (e._s4StormHarrier) {
        const H = e._s4StormHarrier;
        if (e.dead || H.phase === 'dying') return false;
        const d = Math.max(1, dmg || 1);
        const q = typeof _dmgBullet !== 'undefined' ? _dmgBullet : null;
        let hitPod = null;
        if (q && Number.isFinite(q.x)) {
          for (const pod of H.pods) {
            if (!pod.dead && Math.abs(q.x - (e.x + pod.dx)) < 32 && Math.abs(q.y - (e.y + pod.dy)) < 38) {
              hitPod = pod; break;
            }
          }
        }
        if (hitPod) {
          hitPod.hp = Math.max(0, hitPod.hp - d);
          hitPod.flash = 0.18;
          if (hitPod.hp <= 0) {
            hitPod.dead = true;
            if (typeof explode === 'function') explode(e.x + hitPod.dx, e.y + hitPod.dy, 48, 'blue');
            if (typeof floatText === 'function') floatText(e.x + hitPod.dx, e.y + hitPod.dy - 12, 'TESLA POD BLOWN!', '#7cf8ff');
          }
        }
        e.hp = Math.max(0, e.hp - d);
        e.flash = 0.07;
        if (typeof weaponHitSfx === 'function') weaponHitSfx('normal');
        if (typeof stageStats !== 'undefined') stageStats.dmgDealt += d;
        if (e.hp <= 0) {
          H.phase = 'dying';
          H.dyingT = 0;
          H.doorOpen = false;
          S4O.stormHarrierDestroyed = true;
          S4O._stormHarrierSavedHp = 0;
          if (typeof score !== 'undefined') score += e.score;
          if (typeof floatText === 'function') floatText(e.x, e.y - 24, 'LIGHTNING HARRIER DOWN!', '#7cf8ff');
          shake = Math.max(shake || 0, 10);
          try { Audio.SFX.explosionBig?.(); Audio.SFX.geyserLightning?.(); } catch (_e) {}
        }
        return true;
      }
      return S4O.base.hitEnemy.apply(this, arguments);
    };
  }

  // =========================================================================
  // E. TRAFFIC CONTROLLER, ANTI-STACKING & CLEAN ARENA HANDOFF
  // =========================================================================
  if (S4O.base.spawn) {
    spawnEnemy = function(type, x, y, opt) {
      if (!isS4() || isBossOrWing(null, opt) || type === 'highway_missile17') {
        return S4O.base.spawn.apply(this, arguments);
      }
      const teslaPad = !!(typeof PR118 !== 'undefined' && PR118 && PR118.padGuy);
      const nearBoss = typeof stageTimer !== 'undefined' && typeof curStage !== 'undefined' && curStage && stageTimer >= (curStage.length || 52) - 8.5;
      const bossBusy = !!(
        teslaPad || nearBoss ||
        (typeof subBossActive !== 'undefined' && subBossActive && subBoss && !subBoss.dead) ||
        (typeof bossActive !== 'undefined' && bossActive && boss && !boss.dead) ||
        (typeof warnT !== 'undefined' && warnT > 0 && (warnKind === 'sub' || warnKind === 'boss'))
      );
      if (bossBusy) {
        S4O.blockedTraffic++;
        return null;
      }

      const live = (typeof enemies !== 'undefined' && enemies) ? enemies.filter(isLive) : [];

      if (type === 'drone') {
        const liveAir = live.filter(e => !e.ground && !isBossOrWing(e));
        if (liveAir.length >= 4) { S4O.blockedTraffic++; return null; }
        type = (S4O.replacedDrones++ % 2 === 0) ? 's4interceptor' : 's4rocket';
        opt = Object.assign({}, opt || {}, { _side: (x < (typeof worldWidth === 'function' ? worldWidth() : 680) * 0.5) ? 1 : -1 });
      }

      // Retire legacy giant yellow highway drums (Stage 4 uses our HQ base-yard chain-reaction barrel clusters!)
      if (type === 's4barrel') { S4O.blockedTraffic++; return null; }

      // Clamp highway-spawned ground vehicles strictly inside the paved 2-lane highway & bridge parapets (x = 322 / 358)!
      if (isGroundHeavy(type)) {
        if (Number.isFinite(x)) x = (x < 340) ? 322 : 358;
      }
      if (isGroundHeavy(type)) {
        const liveGround = live.filter(e => isGroundHeavy(e.type, e));
        const maxGnd = (type === 's4tanker') ? 4 : 3;
        if (liveGround.length >= maxGnd) { S4O.blockedTraffic++; return null; }
        const sy = Number.isFinite(y) ? y : -68;
        const minGap = (type === 's4tanker') ? 145 : 185;
        if (liveGround.some(e => !(e._s4ElecTank && e._s4ElecTank.sideEntry) && Math.abs(e.y - sy) < minGap)) {
          S4O.blockedTraffic++; return null;
        }
      }

      if (AIR_LARGE.has(type)) {
        const liveLarge = live.filter(e => AIR_LARGE.has(e.type));
        if (liveLarge.length >= 2) { S4O.blockedTraffic++; return null; }
      }

      if (AIR_ALL.has(type)) {
        const liveAir = live.filter(e => !e.ground && !isBossOrWing(e));
        if (liveAir.length >= 6) { S4O.blockedTraffic++; return null; }
        if (Number.isFinite(x) && Number.isFinite(y)) {
          for (const o of liveAir) {
            if (Math.hypot(o.x - x, o.y - y) < 68) {
              const L = typeof camLeftX === 'function' ? camLeftX() + 64 : 64;
              const R = typeof camRightX === 'function' ? camRightX() - 64 : 616;
              x = clamp(x + (x < (L + R) * 0.5 ? 92 : -92), L, R);
            }
          }
        }
      }

      const spawned = S4O.base.spawn.call(this, type, x, y, opt);
      if (spawned && ELITE_TYPES.has(spawned.type)) spawned._s4Elite = true;
      return spawned;
    };
  }

  function clearArenaForBoss() {
    if (typeof enemies === 'undefined' || !enemies) return;
    for (const e of enemies) {
      if (!e || e.dead || isBossOrWing(e)) continue;
      if (e.ground || isGroundHeavy(e.type, e)) {
        if (e.y > (typeof PLAY !== 'undefined' ? PLAY.y : 0) + 40 && e.y < (typeof VH !== 'undefined' ? VH : 640) - 20) {
          if (typeof explode === 'function') explode(e.x, e.y, 14, 'orange');
        }
        e.dead = true; e.hp = 0;
      } else {
        e._s4Retreat = true; e.shoots = false; e.fireCd = 99;
      }
    }
  }

  if (S4O.base.update) {
    updatePlay = function(dt) {
      const r = S4O.base.update.apply(this, arguments);
      if (!isS4() || typeof state === 'undefined' || state !== GS.PLAY) return r;
      const step = Math.min(0.1, Math.max(0, dt || 0));
      S4O.clock += step;

      // Clean arena handoff for Iron Warden, Tesla Pad launch, and Storm Sovereign
      if (typeof subBossActive !== 'undefined' && subBossActive && subBoss && !subBoss.dead) {
        if (!S4O.clearedForMini) { S4O.clearedForMini = true; clearArenaForBoss(); }
        // Keep Iron Warden cleanly clear below the top boss HP bar!
        const minWardenY = (typeof PLAY !== 'undefined' ? PLAY.y : 0) + 174;
        if (!subBoss.enter && subBoss.y < minWardenY) {
          subBoss.y = lerp(subBoss.y, minWardenY, Math.min(1, step * 6));
          subBoss._drawY = subBoss.y;
        }
      }
      const teslaPadLive = !!(typeof PR118 !== 'undefined' && PR118 && PR118.padGuy);
      const bossLive = !!(typeof bossActive !== 'undefined' && bossActive && boss && !boss.dead);
      if (teslaPadLive || bossLive) {
        if (!S4O.clearedForBoss) { S4O.clearedForBoss = true; clearArenaForBoss(); }
      }

      // Tick destructible huts/tents/barrels
      tickStage4Props(step);

      // Schedule Side-Entry & Highway Lightning / Tesla Tanks + Lightning Fighter Squads & Large Chain-Lightning Elites!
      if (!subBossActive && !bossActive && !teslaPadLive && typeof stageTimer === 'number') {
        for (const w of ELECTRIC_TANK_WAVES) {
          if (!w.done && stageTimer >= w.at) {
            if (spawnElectricTank(w)) w.done = true;
          }
        }
        for (const w of LIGHTNING_AIR_WAVES) {
          if (!w.done && stageTimer >= w.at) {
            w.done = true;
            if (w.kind === 'fighter_squad') {
              const W = typeof worldWidth === 'function' ? worldWidth() : 680;
              for (let i = 0; i < w.count; i++) {
                const fx = clamp(120 + i * ((W - 240) / Math.max(1, w.count - 1)), 96, W - 96);
                spawnLightningFighter(fx, -70 - i * 115, w.side, { variant: i % 2 ? 'b' : 'a' });
              }
            } else if (w.kind === 'chain_elite') {
              spawnChainLightningElite(w.x, -95, { variant: w.variant });
            }
          }
        }
      }

      // Trigger Storm Sovereign's Modular Lightning Storm Harrier carrier reinforcement!
      if (bossLive && boss._ship === 'stormsovereign' && !boss.enter && !S4O.stormHarrierDestroyed) {
        if (!S4O.stormHarrier || S4O.stormHarrier.dead) {
          S4O.stormHarrierCd = (S4O.stormHarrierCd ?? 2.8) - step;
          if (S4O.stormHarrierCd <= 0) {
            spawnStormHarrier(boss);
          }
        }
      }

      // Decay live chain-lightning tethers between paired bolts
      if (S4O.chainTethers.length) {
        for (const tr of S4O.chainTethers) tr.life -= step;
        S4O.chainTethers = S4O.chainTethers.filter(tr => tr.life > 0 && tr.a && tr.b && !tr.a.dead && !tr.b.dead);
      }

      const live = (typeof enemies !== 'undefined' && enemies) ? enemies.filter(isLive) : [];

      for (const e of live) {
        if (e._s4ElecTank) tickElectricTank(e, step);
        if (e._s4Harrier) tickWarshipHarrier(e, step);
        if (e._s4LFighter) tickLightningFighter(e, step);
        if (e._s4ChainElite) tickChainLightningElite(e, step);
        if (e._s4StormHarrier) tickStormHarrier(e, step);
        // Fuel Tanker 2-Stage Ignition -> Massive Detonation!
        if (e._s4TankerIgnite) {
          const IG = e._s4TankerIgnite;
          IG.t += step;
          IG.blastCd -= step;
          IG.smokeCd -= step;
          e.flash = (Math.floor(IG.t * 22) % 2) ? 0.16 : 0;
          if (IG.blastCd <= 0) {
            IG.blastCd = 0.18;
            if (typeof explode === 'function') explode(e.x + (Math.random() - 0.5) * 24, e.y + (Math.random() - 0.5) * 44, 24, 'orange');
          }
          if (IG.smokeCd <= 0 && typeof spark === 'function') {
            IG.smokeCd = 0.06;
            for (let k = 0; k < 3; k++) spark(e.x + (Math.random() - 0.5) * 26, e.y + (Math.random() - 0.5) * 46, k ? '#ffaa22' : '#ff4411', 1);
          }
          shake = Math.max(shake || 0, 2.2 + IG.t * 2.5);
          if (IG.t >= IG.dur) {
            S4O.tankerExplosions = (S4O.tankerExplosions || 0) + 1;
            if (typeof explode === 'function') {
              explode(e.x, e.y, 122, 'red');
              explode(e.x, e.y - 30, 74, 'orange');
              explode(e.x, e.y + 30, 74, 'orange');
            }
            if (typeof spawnShockRing === 'function') {
              spawnShockRing(e.x, e.y, 220, 'orange');
              spawnShockRing(e.x, e.y, 145, 'red');
            }
            shake = Math.max(shake || 0, 13);
            try { Audio.SFX.explosionBig?.(); } catch (_e) {}
            if (typeof floatText === 'function') floatText(e.x, e.y - 20, 'FUEL BLAST! +1500', '#ffcf55');
            if (typeof score !== 'undefined') score += 1500;
            // Splash fire blast damage to nearby enemy vehicles & barrels!
            for (const o of enemies) {
              if (!o || o === e || o.dead || o._dyingT != null || o._boss || o.boss) continue;
              if (Math.hypot(o.x - e.x, o.y - e.y) <= 135) {
                if (typeof hitEnemy === 'function') hitEnemy(o, 60);
              }
            }
            e._s4TankerIgnite = null;
            e.hp = 0;
            e.dead = true;
          }
        }
        if (e._s4Retreat) {
          const mid = (camLeftX() + camRightX()) * 0.5;
          e.x += (e.x < mid ? -1 : 1) * 240 * step;
          e.y -= 280 * step;
          if (e.y < (typeof PLAY !== 'undefined' ? PLAY.y : 0) - 90 || e.x < camLeftX() - 90 || e.x > camRightX() + 90) e.dead = true;
        }
        if (!e._s4Elite && (ELITE_TYPES.has(e.type) || e._armor17 || e._crt14 || e._s4ElecTank || e._s4ChainElite)) e._s4Elite = true;
      }

      // Anti-Stacking Air Separation
      const air = live.filter(e => !e.ground && !isBossOrWing(e) && !e._s4Retreat &&
                                   e.y > (typeof PLAY !== 'undefined' ? PLAY.y : 0) - 40 && e.y < (typeof VH !== 'undefined' ? VH : 640));
      const L = typeof camLeftX === 'function' ? camLeftX() + 42 : 42;
      const R = typeof camRightX === 'function' ? camRightX() - 42 : 638;
      for (let i = 0; i < air.length; i++) {
        for (let j = i + 1; j < air.length; j++) {
          const a = air[i], b = air[j];
          const minD = (AIR_LARGE.has(a.type) || AIR_LARGE.has(b.type)) ? 86 : 68;
          let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
          if (d < minD) {
            if (d < 0.01) { dx = (i % 2 ? 1 : -1); dy = 0.25; d = 1; }
            const push = Math.min(220 * step, (minD - d) * 0.55);
            const nx = dx / d, ny = dy / d;
            a.x = clamp(a.x - nx * push, L, R); b.x = clamp(b.x + nx * push, L, R);
            a.y -= ny * push * 0.45; b.y += ny * push * 0.45;
            S4O.sepPushes++;
          }
        }
      }

      // Strict vertical lane discipline for center-highway vehicles — strictly INSIDE bridge parapets & highway curbs (322 / 358)!
      const gnd = live.filter(e => isGroundHeavy(e.type, e) && !(e._s4ElecTank && e._s4ElecTank.sideEntry));
      for (const g of gnd) {
        if (g._s4LaneX == null) g._s4LaneX = (g.x < 340) ? 322 : 358;
        g.x = g._s4LaneX;
        g.vx = 0;
      }
      return r;
    };
  }

  // Draw ground props & craters cleanly right after terrain layer so tanks/jets fly over rubble!
  if (S4O.base.drawLevelMaster) {
    drawLevelMaster = function(dt) {
      const r = S4O.base.drawLevelMaster.apply(this, arguments);
      if (isS4()) drawStage4PropsLayer();
      return r;
    };
  }

  // Post-Boss / Pre-Bullets Air Layer:
  // 1. Draws BOTH Harriers cleanly UNOBSTRUCTED when deployed (AFTER Iron Warden & Storm Sovereign!),
  // 2. Draws ALL launching bay jets RIGHT ON TOP of the open hangar bay scaling 0.18 -> 1.0,
  // 3. Draws ALL Lightning Fighters & Chain-Lightning Elites CLEANLY ABOVE ground tanks!
  // 4. Then renders bullets & animated lightning bolts cleanly on top!
  function drawStage4AirAndHarriersPass() {
    if (!isS4() || typeof enemies === 'undefined') return;
    // 1. Deployed Warship Harrier & Storm Harrier (non-overflight phases sit cleanly AFTER boss/subBoss!)
    if (S4O.harrier && !S4O.harrier.dead && S4O.harrier._s4Harrier &&
        S4O.harrier._s4Harrier.phase !== 'overflight_up' && S4O.harrier._s4Harrier.phase !== 'sweep_south') {
      drawWarshipHarrier(S4O.harrier);
    }
    if (S4O.stormHarrier && !S4O.stormHarrier.dead && S4O.stormHarrier._s4StormHarrier &&
        S4O.stormHarrier._s4StormHarrier.phase !== 'overflight_up' && S4O.stormHarrier._s4StormHarrier.phase !== 'sweep_south') {
      drawStormHarrier(S4O.stormHarrier);
    }
    // 2. Launching bay jets + Lightning Air Force (always cleanly ABOVE ground tanks & ON TOP OF open Harrier bay!)
    for (const e of enemies) {
      if (!e || e.dead || e._dyingT != null) continue;
      if (e._wing17 && e._wing17.fromHarrier && e._wing17.t < (typeof WING17_ENTRY === 'number' ? WING17_ENTRY : 1.25)) {
        if (typeof wing17DrawJet === 'function') wing17DrawJet(e);
      } else if (e._s4LFighter) {
        drawLightningFighter(e);
      } else if (e._s4ChainElite) {
        drawChainLightningElite(e);
        drawS4EliteOverlay(e);
      }
    }
  }

  // Animated Lightning Bolt Projectile Renderer + Dramatic Warship Harrier Overflight Layer!
  if (S4O.base.drawBullets) {
    drawBullets = function() {
      if (!isS4() || typeof eBullets === 'undefined') {
        return S4O.base.drawBullets.apply(this, arguments);
      }
      drawStage4AirAndHarriersPass();
      const all = eBullets, bolts = XART.rdy('s4hq_lbolt_strip') ? all.filter(q => q && !q.dead && q._s4ElecBolt) : [];
      let r;
      if (bolts.length) {
        eBullets = all.filter(q => !q || !q._s4ElecBolt);
        try { r = S4O.base.drawBullets.apply(this, arguments); } finally { eBullets = all; }
      } else {
        r = S4O.base.drawBullets.apply(this, arguments);
      }
      if (bolts.length) {
        const im = XART.get('s4hq_lbolt_strip');
        if (im) {
          const fi = Math.floor(S4O.clock * 24) % 4;
          for (const q of bolts) {
            const ang = Math.atan2(q.vy, q.vx) - Math.PI / 2;
            ctx.save();
            ctx.imageSmoothingEnabled = false;
            ctx.globalCompositeOperation = 'lighter';
            ctx.translate(Math.round(q.x), Math.round(q.y));
            ctx.rotate(ang);
            ctx.drawImage(im, fi * 64, 0, 64, 128, -16, -32, 32, 64);
            ctx.restore();
          }
        }
      }
      // Draw crackling Chain-Lightning tethers between paired elite bolts!
      if (S4O.chainTethers.length && typeof sa14BlueArc === 'function') {
        for (const tr of S4O.chainTethers) {
          if (!tr.a || !tr.b || tr.a.dead || tr.b.dead) continue;
          const d = Math.hypot(tr.b.x - tr.a.x, tr.b.y - tr.a.y);
          if (d > 14 && d < 320) {
            sa14BlueArc(tr.a.x, tr.a.y, Math.atan2(tr.b.y - tr.a.y, tr.b.x - tr.a.x), d, S4O.clock * 3.0, 0.88);
          }
        }
      }
      // Ambient dramatic storm lightning bolts flashing across the twilight sky during Storm Sovereign!
      if (typeof bossActive !== 'undefined' && bossActive && boss && !boss.dead && boss._ship === 'stormsovereign' && typeof sa14BlueArc === 'function') {
        const slot = Math.floor(S4O.clock * 2.4);
        const sub = (S4O.clock * 2.4) % 1;
        if (sub < 0.24) {
          const W = typeof worldWidth === 'function' ? worldWidth() : 680;
          const sx = 60 + ((slot * 173) % (W - 120));
          const sy = (typeof PLAY !== 'undefined' ? PLAY.y : 0) - 10;
          const len = 180 + ((slot * 67) % 210);
          sa14BlueArc(sx, sy, Math.PI / 2 + (((slot % 5) - 2) * 0.14), len, S4O.clock * 4.2, (1 - sub / 0.24) * 0.65);
        }
      }
      return r;
    };
  }

  // Draw Warship Harrier ON TOP OF player ship & Iron Warden during its dramatic overflight pass,
  // AND draw Iron Warden's rocket-launcher targeting RETINA clearly on top of player & laser beam!
  if (S4O.base.drawPlayer) {
    drawPlayer = function() {
      const r = S4O.base.drawPlayer.apply(this, arguments);
      if (!isS4()) return r;
      if (typeof subBossActive !== 'undefined' && subBossActive && subBoss && !subBoss.dead && subBoss._er26?.mode === 'sa14-rockets') {
        const T = subBoss._er26._sa14;
        if (T && T.retina) {
          const R = subBoss._er26, k = clamp(R.t / Math.max(0.05, R.warm), 0, 1);
          const locked = !!T.retina.locked;
          const orbit = locked ? 0 : (1 - k) * 22;
          const x = T.retina.x + Math.cos(R.t * Math.PI * 3) * orbit;
          const y = T.retina.y + Math.sin(R.t * Math.PI * 3) * orbit;
          const pulse = 0.72 + 0.28 * Math.sin(S4O.clock * 28);
          ctx.save();
          if (typeof ph8Icon === 'function') ph8Icon(ctx, (locked ? 'retmb_' : 'retm_') + (Math.floor(R.t * 16) % 4), x, y, locked ? 78 : 66);
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = locked ? 'rgba(255, 70, 35,' + (0.92 * pulse).toFixed(3) + ')' : 'rgba(255, 195, 50,' + (0.82 * pulse).toFixed(3) + ')';
          ctx.lineWidth = locked ? 3 : 2;
          const rad = locked ? 36 : 44 - k * 10;
          ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.stroke();
          // Crisp targeting crosshair ticks
          for (let i = 0; i < 4; i++) {
            const a = i * Math.PI * 0.5 + (locked ? 0 : R.t * 2.4);
            ctx.beginPath();
            ctx.moveTo(x + Math.cos(a) * (rad - 8), y + Math.sin(a) * (rad - 8));
            ctx.lineTo(x + Math.cos(a) * (rad + 10), y + Math.sin(a) * (rad + 10));
            ctx.stroke();
          }
          ctx.restore();
        }
      }
      if (S4O.harrier && !S4O.harrier.dead && (S4O.harrier._s4Harrier?.phase === 'overflight_up' || S4O.harrier._s4Harrier?.phase === 'sweep_south')) {
        drawWarshipHarrier(S4O.harrier);
      }
      if (S4O.stormHarrier && !S4O.stormHarrier.dead && (S4O.stormHarrier._s4StormHarrier?.phase === 'overflight_up' || S4O.stormHarrier._s4StormHarrier?.phase === 'sweep_south')) {
        drawStormHarrier(S4O.stormHarrier);
      }
      return r;
    };
  }

  // Zero-Gen Pixel Glow + World-Space Elite Health Bars + Custom Drawers
  function drawS4EliteOverlay(e) {
    if (!e || e.dead || e._dyingT != null || e._noHit || (e.hp || 0) <= 0 || isBossOrWing(e)) return;
    if (!e._s4Elite && !ELITE_TYPES.has(e.type) && !e._armor17 && !e._crt14 && !e._s4ElecTank) return;
    const topY = typeof PLAY !== 'undefined' ? PLAY.y : 0;
    if (e.y < topY + 42 || e.y > (typeof VH !== 'undefined' ? VH : 640) - 28) return;

    const pulse = 0.55 + 0.45 * Math.sin(S4O.clock * 8.5 + (e.x * 0.04));
    const isElectric = !!(e._s4ElecTank || e._s4ChainElite || e.type === 's4command' || e.type === 's4sam');
    const glowCol = isElectric ? 'rgba(90, 235, 255,' : 'rgba(255, 195, 65,';
    const barCol  = isElectric ? '#4ceeff' : '#ffb830';
    const barHi   = isElectric ? '#c8fbff' : '#fff0a8';

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const gr = Math.max(10, Math.min(24, (e.w || 56) * 0.24));
    const g = ctx.createRadialGradient(e.x, e.y, 1, e.x, e.y, gr);
    g.addColorStop(0, glowCol + (0.30 * pulse).toFixed(3) + ')');
    g.addColorStop(0.55, glowCol + (0.12 * pulse).toFixed(3) + ')');
    g.addColorStop(1, glowCol + '0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(e.x, e.y, gr, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    const maxhp = Math.max(1, e.maxhp || e._maxhp || e.hp || 1);
    const ratio = clamp((e.hp || 0) / maxhp, 0, 1);
    if (ratio <= 0) return;
    const bw = Math.round(clamp((e.w || 64) * 0.72, 38, 66));
    const bh = 5;
    const bx = Math.round(e.x - bw * 0.5);
    const by = Math.round(e.y - (e._drawH || e.h || 64) * 0.54 - 10);
    if (by < topY + 2) return;

    ctx.save();
    ctx.fillStyle = 'rgba(8, 10, 16, 0.86)';
    ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
    ctx.strokeStyle = isElectric ? 'rgba(120, 240, 255, 0.65)' : 'rgba(255, 224, 150, 0.55)';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx - 1.5, by - 1.5, bw + 3, bh + 3);
    const fw = Math.max(1, Math.round(bw * ratio));
    ctx.fillStyle = ratio < 0.30 ? '#ff4638' : barCol;
    ctx.fillRect(bx, by, fw, bh);
    ctx.fillStyle = ratio < 0.30 ? '#ffb5ae' : barHi;
    ctx.fillRect(bx, by, fw, 1);
    ctx.restore();
    S4O.eliteBarDraws++;
  }

  if (S4O.base.drawEnemy) {
    drawEnemy = function(e) {
      if (isS4() && e) {
        if (e._s4Prop) return true; // drawn cleanly on terrain pass so tanks/jets move above craters!
        if (e._s4ElecTank) {
          drawElectricTank(e);
          drawS4EliteOverlay(e);
          return true;
        }
        if (e._s4LFighter) return true; // drawn cleanly above ground tanks & Harrier bay in post-boss air pass!
        if (e._s4ChainElite) return true; // drawn cleanly above ground tanks & Harrier bay in post-boss air pass!
        if (e._s4Harrier) return true; // drawn unobstructed in post-boss pass (or above player during overflight)!
        if (e._s4StormHarrier) return true; // drawn unobstructed in post-boss pass (or above player during overflight)!
      }
      const r = S4O.base.drawEnemy.apply(this, arguments);
      if (isS4() && e && e._s4TankerIgnite && !e.dead) {
        const IG = e._s4TankerIgnite, u = clamp(IG.t / IG.dur, 0, 1);
        const pulse = 0.65 + 0.35 * Math.sin(S4O.clock * 40);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const rad = (28 + u * 26) * pulse;
        const fg = ctx.createRadialGradient(e.x, e.y, 4, e.x, e.y, rad);
        fg.addColorStop(0, 'rgba(255,250,200,' + (0.85 * pulse).toFixed(3) + ')');
        fg.addColorStop(0.45, 'rgba(255,130,25,' + (0.72 * pulse).toFixed(3) + ')');
        fg.addColorStop(1, 'rgba(255,40,10,0)');
        ctx.fillStyle = fg;
        ctx.beginPath(); ctx.arc(e.x, e.y, rad, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      if (isS4()) drawS4EliteOverlay(e);
      return r;
    };
  }

  window.__BOF_STAGE4_OVERHAUL_1220 = S4O;
})();
