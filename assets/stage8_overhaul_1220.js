'use strict';
/* ============================================================================
   STAGE 8 ("FURIOUS DEATH") — DIRECTOR'S CUT OVERHAUL v2 (1220)
   100% Stage-8 isolated (zero interference with Stage 7 or Stage 9!):
   - Eliminates VD14 vs S811 dual-controller fighting on Stage 8 (0 conflict).
   - Eliminates stacked legacy VP12 placeholder drone blobs on Stage 8.
   - Replaces stray Stage-3 Ice Cruiser (pt11frostcarrier) with the massive
     VOID DREADNOUGHT CARRIER OVERFLIGHT set-piece:
       * Clean 1.8s recoup pause + WV13 rawSpawn suppression so the Dreadnought
         owns an uncluttered sky!
       * Drawn in drawEffects() (AFTER drawPlayer!) so it physically roars OVER
         the player ship with a massive dark shadow & blazing quad thrusters!
       * Pitch-black hangar bay interior that flashes bright violet ONLY as each
         of 3 scaling-out interceptors launches and curves WIDE left/right in
         banked 32-direction flank arcs!
   - Custom 16-bit 4-frame Violet/Crimson Dark-Matter Plasma Shockwave Rings
     (replaces chunky white fallback shock rings!) + 4-frame High-Contrast
     Spinning Void Plasma Orbs with 0.95s/1.15s telegraphed 2-bolt photon split.
   - Eliminates blinding 100% solid-white hit flashes on BOTH S811 alien fleet
     and Herald of Death (hd1003Blit + hs53Blit + hh52Blit).
   - Tactical 16-bit Destructible Bio-Void Props (Spore Cysts, Volatile Crystal
     Pylons, Bio-Hive Clusters + craters) with heat-strobe tells & chain blasts.
   - Descent-6DOF reactive bullet-dodging jukes, strict anti-stacking (including
     early tell), punchy heavy HP tuning (voidjet/blue), faster bomber drops,
     World-Space Elite HP Bars, and 40% atmospheric backdrop darken.
   ============================================================================ */
(function () {
  if (typeof window === 'undefined' || window.__BOF_STAGE8_OVERHAUL_1220) return;

  const HQ_DIR = 'assets/game/levels/stage_08/hq_overhaul/';
  const HQ_ART = {
    s8hq_spore_intact:   HQ_DIR + 'spore_cyst_intact.png',
    s8hq_spore_wreck:    HQ_DIR + 'spore_cyst_wreck.png',
    s8hq_pylon_intact:   HQ_DIR + 'crystal_pylon_intact.png',
    s8hq_pylon_wreck:    HQ_DIR + 'crystal_pylon_wreck.png',
    s8hq_hive_intact:    HQ_DIR + 'bio_hive_intact.png',
    s8hq_hive_wreck:     HQ_DIR + 'bio_hive_wreck.png',
    s8hq_void_orb:       HQ_DIR + 'void_orb_strip.png',
    s8hq_void_shock:     HQ_DIR + 'void_shock_strip.png',
  };
  const HQ_KEYS = Object.keys(HQ_ART);
  if (typeof XART !== 'undefined' && XART._src) {
    for (const [k, p] of Object.entries(HQ_ART)) XART._src[k] = p;
  }

  const HEAVY_MODELS = new Set(['voidjet', 'blue', 'carrier', 'warp', 'tentacle']);
  const ELITE_MODELS = new Set(['voidjet', 'blue', 'carrier', 'warp', 'tentacle', 'deathorb', 'furnacemaw', 'bomber', 'harrier', 'hellwing', 'hunter']);
  const AGILE_MODELS = new Set(['interceptor', 'imp', 'crescent', 'skull', 'symbiote', 'hellwing', 'harrier', 'parasite']);

  const PROP_SPECS = {
    spore: { intact: 's8hq_spore_intact', wreck: 's8hq_spore_wreck', w: 70, h: 70, hp: 32, score: 650,  chain: true,  blastR: 132, shockSz: 168, glowCol: 'rgba(215, 70, 255,', label: 'SPORE RUPTURE!' },
    pylon: { intact: 's8hq_pylon_intact', wreck: 's8hq_pylon_wreck', w: 74, h: 74, hp: 28, score: 850,  chain: true,  blastR: 148, shockSz: 188, glowCol: 'rgba(255, 65, 220,', label: 'VOID CHAIN BLAST!' },
    hive:  { intact: 's8hq_hive_intact',  wreck: 's8hq_hive_wreck',  w: 72, h: 72, hp: 40, score: 750,  chain: false, blastR: 96,  shockSz: 132, glowCol: 'rgba(255, 70, 110,', label: 'HIVE CRUSHED!' },
  };

  // Curated biomechanical clusters scrolling smoothly along Stage 8's crimson void corridor
  const PROP_CLUSTERS = [
    { at:  2.2, items: [{ kind: 'pylon', x: 148, dy: 0 }, { kind: 'spore', x: 208, dy: -46 }, { kind: 'hive',  x: 536, dy: -22 }] },
    { at:  7.8, items: [{ kind: 'spore', x: 518, dy: 0 }, { kind: 'pylon', x: 468, dy: -44 }, { kind: 'pylon', x: 168, dy: -18 }] },
    { at: 26.8, items: [{ kind: 'pylon', x: 340, dy: 0 }, { kind: 'spore', x: 282, dy: -38 }, { kind: 'spore', x: 398, dy: -38 }] },
    { at: 36.2, items: [{ kind: 'pylon', x: 175, dy: 0 }, { kind: 'spore', x: 232, dy: -40 }, { kind: 'pylon', x: 505, dy: -18 }] },
    { at: 43.0, items: [{ kind: 'hive',  x: 162, dy: 0 }, { kind: 'pylon', x: 492, dy: -24 }, { kind: 'spore', x: 546, dy: -60 }] },
    { at: 49.5, items: [{ kind: 'pylon', x: 340, dy: 0 }, { kind: 'hive',  x: 278, dy: -36 }, { kind: 'pylon', x: 402, dy: -36 }] },
  ];

  const S8O = {
    clock: 0,
    bgDarken: 0,
    dreadnought: null,
    dreadRecoupT: 0,
    dreadnoughtSpawns: 0,
    dreadnoughtDeploys: 0,
    dreadnoughtDestroyed: false,
    preHeraldDreadDone: false,
    clearedForMini: false,
    clearedForBoss: false,
    props: [],
    shocks: [],
    propClustersFired: new Set(),
    propsSpawned: 0,
    propsDestroyed: 0,
    voidChains: 0,
    jukes: 0,
    orbSplits: 0,
    sepPushes: 0,
    blockedDrones: 0,
    blockedTraffic: 0,
    frostReplaced: 0,
    eliteBarDraws: 0,
    overflightTopDraws: 0,
    base: {
      load: typeof stageLoadBegin === 'function' ? stageLoadBegin : null,
      begin: typeof beginStage === 'function' ? beginStage : null,
      spawn: typeof spawnEnemy === 'function' ? spawnEnemy : null,
      update: typeof updatePlay === 'function' ? updatePlay : null,
      drawEnemy: typeof drawEnemy === 'function' ? drawEnemy : null,
      hitEnemy: typeof hitEnemy === 'function' ? hitEnemy : null,
      drawEffects: typeof drawEffects === 'function' ? drawEffects : null,
      drawBG: typeof drawBG === 'function' ? drawBG : null,
      hdBlit: typeof hd1003Blit === 'function' ? hd1003Blit : null,
      hsBlit: typeof hs53Blit === 'function' ? hs53Blit : null,
      hhBlit: typeof hh52Blit === 'function' ? hh52Blit : null,
      projEarly: typeof ovSonicProjectileDraw === 'function' ? ovSonicProjectileDraw : null,
      projFinal: typeof drawCombatFinalProjectile === 'function' ? drawCombatFinalProjectile : null,
    }
  };

  function isS8() {
    return typeof run !== 'undefined' && run && run.stage === 8;
  }
  function isLive(e) {
    return !!e && !e.dead && e.hp > 0 && e._dyingT == null;
  }
  function rankIdx() {
    return typeof target17Rank === 'function' ? clamp(target17Rank(), 0, 4) : 2;
  }
  function warmHQ() {
    if (typeof XART === 'undefined' || !XART.rdy) return;
    for (const k of HQ_KEYS) XART.rdy(k);
  }
  function themeColors(theme) {
    if (theme === 'fire') return { bar: '#ff6a2b', hi: '#ffd0a6', border: 'rgba(255,160,95,0.72)', glow: 'rgba(255,95,35,', spark: '#ff6e2a' };
    if (theme === 'blue') return { bar: '#4ceeff', hi: '#d0fbff', border: 'rgba(110,240,255,0.72)', glow: 'rgba(65,220,255,', spark: '#55eeff' };
    return { bar: '#c86bff', hi: '#f0c8ff', border: 'rgba(215,140,255,0.75)', glow: 'rgba(195,85,255,', spark: '#d678ff' };
  }

  // Crisp 16-bit 4-frame violet/crimson plasma shockwave ring (NEVER draws ugly white fallback circles!)
  function spawnVoidShock(x, y, size, dur = 0.42) {
    S8O.shocks.push({ x, y, size: size || 156, t: 0, dur, rot: Math.random() * 6.28 });
    if (S8O.shocks.length > 24) S8O.shocks.shift();
  }

  function drawVoidShocks() {
    if (!S8O.shocks.length || !XART.rdy('s8hq_void_shock')) return;
    const im = XART.get('s8hq_void_shock');
    if (!im) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalCompositeOperation = 'lighter';
    for (const s of S8O.shocks) {
      const u = clamp(s.t / s.dur, 0, 0.999);
      const fi = Math.min(3, Math.floor(u * 4));
      const sz = s.size * (0.72 + u * 0.42);
      const alpha = u > 0.72 ? clamp((1 - u) / 0.28, 0, 1) : 0.94;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(Math.round(s.x), Math.round(s.y));
      ctx.rotate(s.rot + u * 0.6);
      ctx.drawImage(im, fi * 128, 0, 128, 128, -sz / 2, -sz / 2, sz, sz);
      ctx.restore();
    }
    ctx.restore();
  }

  // Keep VD14 strictly off on Stage 8 (never touching Stage 9!)
  function syncVD14Gate() {
    if (isS8()) {
      window.VD14_OFF = true;
      if (typeof VD14 !== 'undefined' && VD14) {
        if (VD14.beams && VD14.beams.length) VD14.beams.length = 0;
        if (VD14.orbs && VD14.orbs.length) VD14.orbs.length = 0;
      }
    } else if (window.VD14_OFF === true) {
      window.VD14_OFF = false;
    }
  }

  // Intercept ALL fallback spawnShockRing calls on Stage 8 so ugly white circular blobs NEVER appear!
  if (typeof spawnShockRing === 'function') {
    const _origS8Shock = spawnShockRing;
    spawnShockRing = function (x, y, r, flavour) {
      if (isS8()) {
        spawnVoidShock(x, y, Math.min(168, Math.max(68, (r || 60) * 1.65)), 0.36);
        return;
      }
      return _origS8Shock.apply(this, arguments);
    };
  }

  // Replace muddy overlapping red/green FOV wedges on Stage 8 with sleek glowing alien targeting sightlines!
  if (typeof combatWarningDraw === 'function') {
    const _origS8Warn = combatWarningDraw;
    combatWarningDraw = function (owner, q) {
      if (isS8() && owner && q && q.progress != null && !owner._boss && !owner._mini) {
        const k = clamp(q.progress, 0, 1);
        const ang = Math.atan2((q.ey ?? q.y + 100) - q.y, (q.ex ?? q.x) - q.x);
        const len = Number.isFinite(q.len) ? q.len : 560;
        const ex = q.x + Math.cos(ang) * len, ey = q.y + Math.sin(ang) * len;
        const pulse = 0.45 + 0.55 * Math.sin(S8O.clock * 28);
        const isGreen = /green|0f|4e|5e|7f|3e/i.test(String(q.fovColor || ''));
        const rgb = isGreen ? '120,255,195' : '240,105,255';
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(' + rgb + ',' + (0.28 + k * 0.55 * pulse).toFixed(3) + ')';
        ctx.lineWidth = 1.4 + k * 2.2;
        ctx.beginPath();
        ctx.moveTo(q.x, q.y);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,245,255,' + (0.22 + k * 0.50).toFixed(3) + ')';
        ctx.lineWidth = 0.9;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.moveTo(q.x, q.y);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(' + rgb + ',' + (0.45 + k * 0.5).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(q.x, q.y, 3.5 + k * 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return;
      }
      return _origS8Warn.apply(this, arguments);
    };
  }

  // Suppress wave_variety_1213 (WV13) rawSpawn intrusions cleanly during Dreadnought / Herald / Dracodia!
  function suppressWV13() {
    if (typeof WV13 !== 'undefined' && WV13) {
      if (Array.isArray(WV13.over) && WV13.over.length) WV13.over.length = 0;
      if (Array.isArray(WV13.warn) && WV13.warn.length) WV13.warn.length = 0;
      WV13.next = Math.max(WV13.next || 0, (WV13.t || 0) + 4.5);
    }
  }

  if (S8O.base.load) {
    stageLoadBegin = function (n, keys) {
      if (n === 8) window.VD14_OFF = true;
      else if (window.VD14_OFF === true) window.VD14_OFF = false;
      return S8O.base.load.call(this, n, n === 8 ? [...(keys || []), ...HQ_KEYS] : keys);
    };
  }

  if (S8O.base.begin) {
    beginStage = function (n) {
      if (n === 8) {
        window.VD14_OFF = true;
        window.WV13_OFF_8 = 1;
        S8O.clock = 0;
        S8O.bgDarken = 0;
        S8O.dreadnought = null;
        S8O.dreadRecoupT = 0;
        S8O.dreadnoughtSpawns = 0;
        S8O.dreadnoughtDeploys = 0;
        S8O.dreadnoughtDestroyed = false;
        S8O.preHeraldDreadDone = false;
        S8O.clearedForMini = false;
        S8O.clearedForBoss = false;
        S8O.props = [];
        S8O.shocks = [];
        S8O.propClustersFired.clear();
        S8O.propsSpawned = 0;
        S8O.propsDestroyed = 0;
        S8O.voidChains = 0;
        S8O.jukes = 0;
        S8O.orbSplits = 0;
        S8O.sepPushes = 0;
        S8O.blockedDrones = 0;
        S8O.blockedTraffic = 0;
        S8O.frostReplaced = 0;
        S8O.eliteBarDraws = 0;
        S8O.overflightTopDraws = 0;
        warmHQ();
      } else if (window.VD14_OFF === true) {
        window.VD14_OFF = false;
      }
      return S8O.base.begin.apply(this, arguments);
    };
  }

  // =========================================================================
  // A. DESTRUCTIBLE STAGE 8 BIO-VOID PROPS & CHAIN-REACTION PLASMA BLASTS
  // =========================================================================
  function spawnPropCluster(cluster) {
    warmHQ();
    const topY = typeof viewTopY === 'function' ? viewTopY() : 0;
    const L = typeof camLeftX === 'function' ? camLeftX() + 52 : 52;
    const R = typeof camRightX === 'function' ? camRightX() - 52 : 628;
    for (const item of cluster.items) {
      const sp = PROP_SPECS[item.kind];
      if (!sp) continue;
      const sx = clamp(item.x, L, R);
      const sy = topY - 46 + (item.dy || 0);
      const e = {
        type: 's8_void_prop',
        x: sx, y: sy, vx: 0, vy: 0,
        w: sp.w * 0.86, h: sp.h * 0.86,
        _drawW: sp.w, _drawH: sp.h,
        hp: sp.hp, maxhp: sp.hp, _maxhp: sp.hp,
        t: 0, flash: 0, dead: false, score: sp.score, dropOk: !sp.chain,
        pattern: 's8prop', shoots: false, fireCd: 999, fireRate: 999, amp: 0,
        ground: true, _prop: true, _noSep: true, _noHit: true,
        _s8Prop: { kind: item.kind, destroyed: false, pulseOff: Math.random() * 6.28 }
      };
      S8O.props.push(e);
      enemies.push(e);
      S8O.propsSpawned++;
    }
  }

  function destroyStage8Prop(e, chained) {
    const P = e && e._s8Prop;
    if (!P || P.destroyed) return;
    const sp = PROP_SPECS[P.kind];
    P.destroyed = true;
    e._noHit = true;
    e.hp = 0;
    e.dead = true;
    S8O.propsDestroyed++;
    if (typeof score !== 'undefined') score += sp.score + (chained ? 450 : 0);
    // Crisp, readable 16-bit violet plasma blast + custom hollow shockwave ring (zero screen-blocking white donuts!)
    if (typeof explode === 'function') explode(e.x, e.y, sp.chain ? 42 : 32, 'purple');
    spawnVoidShock(e.x, e.y, sp.shockSz, 0.44);
    if (typeof spark === 'function') {
      for (let i = 0; i < (sp.chain ? 12 : 8); i++) {
        spark(e.x + (Math.random() - 0.5) * 26, e.y + (Math.random() - 0.5) * 26, sp.chain ? '#e878ff' : '#ff4d7a', 1);
      }
    }
    try { (sp.chain ? Audio.SFX.explosionBig : Audio.SFX.explosion)?.(); } catch (_e) {}
    if (sp.chain) {
      S8O.voidChains++;
      shake = Math.max(shake || 0, chained ? 5.5 : 4.0);
      if (typeof floatText === 'function') {
        floatText(e.x, e.y - 18, chained ? 'VOID CHAIN!' : sp.label, '#f08cff');
      }
      // Splash nearby alien fighters + chain-detonate adjacent props!
      for (const other of enemies) {
        if (!other || other === e || other.dead || other._noHit || other._s8Prop) continue;
        if (Math.hypot(other.x - e.x, other.y - e.y) <= sp.blastR) {
          if (typeof hitEnemy === 'function') hitEnemy(other, 48);
        }
      }
      for (const p2 of S8O.props) {
        if (!p2 || p2 === e || p2._s8Prop.destroyed) continue;
        if (Math.hypot(p2.x - e.x, p2.y - e.y) <= sp.blastR + 28) {
          destroyStage8Prop(p2, true);
        }
      }
    } else if (typeof floatText === 'function') {
      floatText(e.x, e.y - 14, sp.label, '#ff7aa2');
    }
  }

  function tickStage8Props(dt) {
    const dreadBusy = !!(S8O.dreadRecoupT > 0 || (S8O.dreadnought && !S8O.dreadnought.dead));
    const bossBusy = !!(
      dreadBusy ||
      (typeof subBossActive !== 'undefined' && subBossActive && subBoss && !subBoss.dead) ||
      (typeof bossActive !== 'undefined' && bossActive && boss && !boss.dead)
    );
    if (!bossBusy && typeof stageTimer === 'number') {
      for (let i = 0; i < PROP_CLUSTERS.length; i++) {
        const c = PROP_CLUSTERS[i];
        if (!S8O.propClustersFired.has(i) && stageTimer >= c.at) {
          S8O.propClustersFired.add(i);
          spawnPropCluster(c);
        }
      }
    }
    const scrollSpd = bossBusy ? 95 : 58;
    const topY = typeof viewTopY === 'function' ? viewTopY() : 0;
    const vh = typeof VH === 'number' ? VH : 640;
    for (const e of S8O.props) {
      e.y += scrollSpd * dt;
      e.flash = Math.max(0, (e.flash || 0) - dt);
      if (!e._s8Prop.destroyed) {
        // Don't let stray top-edge bullets offscreen-pop props before players see them!
        e._noHit = (e.y < topY + 26 || e.y > vh - 16);
        if (e.hp <= 0 || e.dead) destroyStage8Prop(e, false);
      }
    }
    S8O.props = S8O.props.filter(e => e.y < vh + 96);
  }

  function drawStage8PropsLayer() {
    if (!isS8() || !S8O.props.length) return;
    const topY = typeof viewTopY === 'function' ? viewTopY() : 0;
    const vh = typeof VH === 'number' ? VH : 640;
    for (const e of S8O.props) {
      const P = e._s8Prop, sp = PROP_SPECS[P.kind];
      if (!sp || e.y < topY - 90 || e.y > vh + 90) continue;
      const key = P.destroyed ? sp.wreck : sp.intact;
      if (!XART.rdy(key)) continue;
      const im = XART.get(key);
      if (!im) continue;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(im, Math.round(e.x - sp.w / 2), Math.round(e.y - sp.h / 2), sp.w, sp.h);
      if (!P.destroyed && e.flash > 0 && typeof xartTint === 'function') {
        const t = xartTint(key, '#ffd8ff', 1);
        if (t) {
          ctx.globalAlpha = Math.min(0.40, e.flash * 3.4);
          ctx.drawImage(t, Math.round(e.x - sp.w / 2), Math.round(e.y - sp.h / 2), sp.w, sp.h);
        }
      }
      if (!P.destroyed) {
        // Heat-strobe faster & hotter when damaged below 55% HP so players spot imminent VOID CHAIN blasts!
        const crit = e.hp < e.maxhp * 0.55;
        const pulse = 0.45 + 0.55 * Math.sin(S8O.clock * (crit ? 22 : 7.5) + P.pulseOff);
        ctx.globalCompositeOperation = 'lighter';
        const r = (sp.chain ? 28 : 22) + (crit ? 6 * pulse : 0);
        const g = ctx.createRadialGradient(e.x, e.y, 1, e.x, e.y, r);
        g.addColorStop(0, crit ? `rgba(255,210,255,${(0.55 * pulse).toFixed(3)})` : (sp.glowCol + (0.36 * pulse).toFixed(3) + ')'));
        g.addColorStop(1, sp.glowCol + '0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(e.x, e.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // =========================================================================
  // B. VOID DREADNOUGHT CARRIER OVERFLIGHT SET-PIECE (UNCLUTTERED SKY!)
  // =========================================================================
  function spawnVoidDreadnought() {
    if (!isS8() || (S8O.dreadnought && !S8O.dreadnought.dead)) return S8O.dreadnought;
    if (typeof S811_ART === 'undefined' || !S811_ART.models || !S811_ART.models.carrier) return null;
    clearArenaForBoss();
    suppressWV13();
    const rank = rankIdx();
    const coop = (typeof coopActive === 'function' && coopActive()) ? 1.4 : 1.0;
    const totalHp = Math.round([220, 290, 360, 420, 520][rank] * coop);
    const W = typeof worldWidth === 'function' ? worldWidth() : 680;
    const vh = typeof VH === 'number' ? VH : 640;
    const topY = typeof PLAY !== 'undefined' ? PLAY.y : 0;
    const stationX = clamp(W * 0.5, camLeftX() + 150, camRightX() - 150);

    const e = {
      type: 's8_void_dreadnought',
      name: 'VOID DREADNOUGHT CARRIER',
      x: W * 0.5, y: vh + 240, vx: 0, vy: 0,
      w: 256, h: 274, _drawW: 266, _drawH: 266,
      hp: totalHp, maxhp: totalHp, _maxhp: totalHp,
      t: 0, flash: 0, dead: false, score: 6500, dropOk: true,
      _noHit: true, _v31KeepOffscreen: true,
      pattern: 's8dreadnought', shoots: false, fireCd: 999, fireRate: 999, amp: 0,
      ground: false, _noSep: true, _s8Dreadnought: {
        phase: 'overflight_up', // overflight_up (PHYSICALLY OVER PLAYER!) -> descend_deploy -> bay_deploy -> combat_strafe -> exit -> dying
        t: 0,
        age: 0,
        stationX,
        stationY: topY + 178,
        scale: 1.48,
        head: -Math.PI / 2,
        hatchOpen: false,
        hatchT: 0,
        bayFlash: 0,
        launched: 0,
        maxLaunch: 3,
        deployCd: 0.48,
        fireCd: 0.85,
        salvo: 0,
        smokeCd: 0,
        dyingT: 0,
      }
    };
    S8O.dreadnought = e;
    S8O.dreadnoughtSpawns++;
    enemies.push(e);
    if (typeof floatText === 'function') floatText(W * 0.5, vh * 0.40, 'VOID DREADNOUGHT OVERHEAD!', '#e68aff');
    shake = Math.max(shake || 0, 6);
    try { Audio.SFX.tlvJetThrust?.(); Audio.SFX.chargeDash?.(); } catch (_e) {}
    return e;
  }

  function launchEscortFromDreadnought(dread) {
    const D = dread._s8Dreadnought;
    if (!D || !S8O.base.spawn) return;
    const side = D.launched % 2 === 0 ? -1 : 1;
    const lx = dread.x, ly = dread.y + 34;
    const child = spawnEnemy('s8interceptor', lx, ly, { _fromDreadnought: true });
    if (child && child._s811) {
      child._fromDreadnought = true;
      Object.assign(child._s811, {
        phase: 'recover',
        depth: 0.30,
        home: clamp(lx + side * 195, camLeftX() + 68, camRightX() - 68),
      });
      // Dramatic curving flank arc-out (scales 0.30 -> 1.0 while curving WIDE left/right with nose banking along velocity!)
      child._s8DreadEscort = {
        side,
        t: 0,
        dur: 0.95,
        ox: lx,
        oy: ly,
        fx: clamp(lx + side * 195, camLeftX() + 68, camRightX() - 68),
        fy: clamp(ly + 60, (typeof PLAY !== 'undefined' ? PLAY.y : 0) + 125, (typeof VH === 'number' ? VH : 640) * 0.42),
      };
    }
    D.launched++;
    D.bayFlash = 0.38;
    S8O.dreadnoughtDeploys++;
    if (typeof spark === 'function') {
      for (let i = 0; i < 10; i++) spark(lx + (Math.random() - 0.5) * 32, ly + 6, '#e68aff', 1);
    }
    try { Audio.SFX.tlvJetThrust?.(); } catch (_e) {}
  }

  function tickVoidDreadnought(e, dt) {
    const D = e._s8Dreadnought;
    if (!D || e.dead) return;
    D.t += dt;
    D.age += dt;
    e.flash = Math.max(0, (e.flash || 0) - dt);
    D.bayFlash = Math.max(0, D.bayFlash - dt);

    if ((typeof subBossActive !== 'undefined' && subBossActive) ||
        (typeof bossActive !== 'undefined' && bossActive)) {
      if (D.phase !== 'dying') D.phase = 'exit';
    }

    const hpRatio = e.hp / Math.max(1, e.maxhp);
    D.smokeCd -= dt;
    if (hpRatio < 0.72 && D.smokeCd <= 0 && typeof spark === 'function') {
      D.smokeCd = hpRatio < 0.35 ? 0.08 : 0.20;
      spark(e.x + (Math.random() - 0.5) * 110, e.y + (Math.random() - 0.5) * 90, hpRatio < 0.35 ? '#ff3c7a' : '#c070ff', 1);
    }

    if (D.phase === 'dying') {
      D.dyingT += dt;
      D.scale = Math.max(0.48, 1 - D.dyingT * 0.38);
      e.y += 32 * dt;
      e.x += Math.sin(D.dyingT * 38) * 3.0;
      if (Math.random() < 0.38 && typeof explode === 'function') {
        explode(e.x + (Math.random() - 0.5) * 120 * D.scale, e.y + (Math.random() - 0.5) * 120 * D.scale, 34, 'purple');
      }
      if (D.dyingT >= 1.35) {
        if (typeof explode === 'function') explode(e.x, e.y, 88, 'purple');
        spawnVoidShock(e.x, e.y, 260, 0.58);
        try { Audio.SFX.explosionBig?.(); } catch (_e) {}
        if (typeof spawnPowerup === 'function') { try { spawnPowerup(e.x, e.y, 'weapon'); } catch (_e) {} }
        e.dead = true;
        S8O.dreadnought = null;
      }
      return;
    }

    const W = typeof worldWidth === 'function' ? worldWidth() : 680;
    const vh = typeof VH === 'number' ? VH : 640;

    if (D.phase === 'overflight_up') {
      e._noHit = true;
      D.head = -Math.PI / 2;
      const dur = 1.75, u = clamp(D.t / dur, 0, 1);
      e.x = W * 0.5 + Math.sin(u * Math.PI) * 18;
      e.y = lerp(vh + 240, -250, u);
      D.scale = lerp(1.48, 1.18, u);
      shake = Math.max(shake || 0, 3.4 * (1 - Math.abs(u - 0.5) * 1.4));
      if (u >= 1) {
        D.phase = 'descend_deploy';
        D.t = 0;
        D.head = Math.PI / 2;
        D.scale = 1.0;
        e.x = D.stationX;
        e.y = -210;
      }
    } else if (D.phase === 'descend_deploy') {
      e._noHit = e.y < 36;
      D.head = Math.PI / 2;
      D.scale = 1.0;
      e.y += clamp((D.stationY - e.y) * 2.8, 130, 290) * dt;
      e.x = D.stationX + Math.sin(D.t * 2.4) * 10;
      shake = Math.max(shake || 0, 1.4);
      if (e.y >= D.stationY - 6) {
        e.y = D.stationY;
        e._noHit = false;
        D.phase = 'bay_deploy';
        D.t = 0;
        D.hatchOpen = true;
        D.hatchT = 0;
        D.deployCd = 0.50;
        try { Audio.SFX.bossPhase?.(); } catch (_e) {}
      }
    } else if (D.phase === 'bay_deploy') {
      e._noHit = false;
      D.hatchT += dt;
      e.x = D.stationX + Math.sin(D.age * 1.4) * 18;
      e.y = D.stationY + Math.cos(D.age * 1.8) * 5;
      D.deployCd -= dt;
      if (D.launched < D.maxLaunch && D.deployCd <= 0) {
        launchEscortFromDreadnought(e);
        D.deployCd = 0.62;
      }
      if (D.launched >= D.maxLaunch && D.t > 2.3) {
        D.hatchOpen = false;
        D.phase = 'combat_strafe';
        D.t = 0;
        D.fireCd = 0.45;
      }
    } else if (D.phase === 'combat_strafe') {
      e._noHit = false;
      const L = camLeftX() + 145, R = camRightX() - 145;
      e.x = clamp(D.stationX + Math.sin(D.t * 1.35) * Math.min(125, (R - L) * 0.45), L, R);
      e.y = D.stationY + Math.cos(D.t * 2.1) * 12;
      D.fireCd -= dt;
      if (D.fireCd <= 0) {
        const rank = rankIdx();
        D.fireCd = [1.45, 1.25, 1.05, 0.90, 0.78][rank];
        const tgt = (typeof targetShip === 'function' ? targetShip(e.x, e.y) : player) || { x: 340, y: 480 };
        if (D.salvo % 2 === 0) {
          // Fan of high-contrast 4-frame spinning Void Plasma Orbs (with Hard/Furious 2-bolt photon split!)
          const a0 = Math.atan2(tgt.y - (e.y + 42), tgt.x - e.x);
          for (const off of [-0.30, -0.10, 0.10, 0.30]) {
            const q = eShootT(e.x, e.y + 42, a0 + off, 2.75, 's8pair', { owner: e, noMuzzle: true, silent: true, w: 24, h: 24 });
            if (q && !q.dead) { q._s811Kind = 'dark-orb'; q._s811Theme = 'void'; q._s811Owner = e; q._noArsenal = true; q._shootable = true; q._weaponProof = false; q.hp = 3; q._s8OrbAge = 0; }
          }
          try { Audio.SFX.combatEnergy0927?.(); } catch (_e) {}
        } else {
          // Quad turret void-laser salvo!
          for (const [ox, oy] of [[-62, 16], [62, 16], [-62, 58], [62, 58]]) {
            const px = e.x + ox, py = e.y + oy;
            const a = Math.PI / 2 + clamp(Math.atan2(tgt.y - py, tgt.x - px) - Math.PI / 2, -0.42, 0.42);
            const q = eShootT(px, py, a, 4.7, 's8needle', { owner: e, noMuzzle: true, silent: true, w: 9, h: 24 });
            if (q && !q.dead) { q._s811Kind = 'laser'; q._s811Theme = 'void'; q._s811Owner = e; q._noArsenal = true; q._weaponProof = true; q._shootable = false; }
          }
          try { Audio.SFX.enemyHeavyLaser?.(); } catch (_e) {}
        }
        D.salvo++;
      }
      if (D.t >= 8.5) { D.phase = 'exit'; D.t = 0; }
    } else if (D.phase === 'exit') {
      e.y -= 240 * dt;
      if (e.y < -270) {
        e.dead = true;
        S8O.dreadnought = null;
      }
    }
  }

  function drawVoidDreadnought(e) {
    const D = e._s8Dreadnought;
    if (!D || e.dead || typeof S811_ART === 'undefined' || !S811_ART.models?.carrier || typeof v31Blit !== 'function') return false;
    const M = S811_ART.models.carrier;
    const sc = D.scale || 1;
    const k = (M.span / 256) * sc;
    const head = D.head;
    const r = head - Math.PI / 2;
    const pt = (p) => {
      const lx = (p[0] - 128) * k, ly = (p[1] - 128) * k;
      return { x: e.x + lx * Math.cos(r) - ly * Math.sin(r), y: e.y + lx * Math.sin(r) + ly * Math.cos(r) };
    };

    // Massive dark dreadnought shadow eclipsing the player & terrain during overflight pass!
    if (D.phase === 'overflight_up') {
      ctx.save();
      ctx.globalAlpha = 0.42;
      ctx.fillStyle = '#030108';
      ctx.beginPath();
      ctx.ellipse(Math.round(e.x + 26), Math.round(e.y + 46), 128 * sc, 144 * sc, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      S8O.overflightTopDraws++;
    }

    // 4 blazing quad thrusters (speed-stretched 1.55x during overflight!)
    const thrB = S811_ART.banks.void_thruster;
    if (thrB && D.phase !== 'dying') {
      const thrMul = D.phase === 'overflight_up' ? 1.55 : 1.15;
      const fi = Math.floor(D.age * 28) % thrB.frames;
      for (const tail of M.tails) {
        const tp = pt(tail);
        v31Blit(thrB, fi, head, tp.x, tp.y, 44 * sc * thrMul);
      }
    }

    // Main 32-dir carrier hull + pixel-glow layer
    v31Blit(M.bank, 0, head, e.x, e.y, M.bank.cell * k, null, 1);
    if (M.glow && D.phase !== 'dying') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const pulse = 0.40 + 0.55 * Math.sin(D.age * 7.5) ** 2;
      v31Blit(M.glow, 0, head, e.x, e.y, M.glow.cell * k, null, pulse);
      ctx.restore();
    }

    // 4 modular turret mounts
    for (const m of M.modules) {
      const mp = pt(m.mount);
      v31Blit(m.bank, 0, head, mp.x, mp.y, m.bank.cell * k, null, 1);
      if (m.glow && D.phase !== 'dying') {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        v31Blit(m.glow, 0, head, mp.x, mp.y, m.glow.cell * k, null, 0.55);
        ctx.restore();
      }
    }

    // Animated 8-frame ventral hatch door: pitch-black bay interior, glowing violet ONLY on fighter launch!
    if (M.hatch) {
      const hp = pt(M.hatch.point);
      const hf = D.hatchOpen ? Math.min(3, Math.floor(D.hatchT * 5)) : (D.launched > 0 ? 7 : 0);
      if (D.hatchOpen && hf >= 2) {
        ctx.save();
        ctx.fillStyle = '#040108';
        ctx.fillRect(Math.round(hp.x - 24 * sc), Math.round(hp.y - 44 * sc), Math.round(48 * sc), Math.round(88 * sc));
        ctx.restore();
      }
      v31Blit(M.hatch.bank, hf, head, hp.x, hp.y, M.hatch.bank.cell * k * M.hatch.scale, null, 1);
      if (D.hatchOpen && D.bayFlash > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(hp.x, hp.y, 2, hp.x, hp.y, 56 * sc);
        g.addColorStop(0, 'rgba(255, 225, 255,' + (D.bayFlash * 2.2).toFixed(3) + ')');
        g.addColorStop(0.5, 'rgba(205, 80, 255,' + (D.bayFlash * 1.4).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(150, 30, 255, 0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(hp.x, hp.y, 56 * sc, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    // Soft translucent hit flash (never blinding white!)
    if (e.flash > 0) {
      const tint = typeof hitFlashColor === 'function' ? hitFlashColor(e) : '#f0d8ff';
      v31Blit(M.bank, 0, head, e.x, e.y, M.bank.cell * k, tint, Math.min(0.24, e.flash * 2.2));
    }

    // World-Space Elite Health Bar anchored cleanly ABOVE Dreadnought once targetable!
    if (D.phase !== 'overflight_up' && D.phase !== 'dying' && e.y > 42) {
      const ratio = clamp(e.hp / Math.max(1, e.maxhp), 0, 1);
      const bw = 144, bh = 8;
      const bx = Math.round(e.x - bw / 2), by = Math.max(14, Math.round(e.y - 134));
      ctx.save();
      ctx.fillStyle = 'rgba(8, 6, 16, 0.90)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx.strokeStyle = 'rgba(225, 145, 255, 0.85)';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx - 1.5, by - 1.5, bw + 3, bh + 3);
      ctx.fillStyle = ratio < 0.30 ? '#ff3a66' : '#c86bff';
      ctx.fillRect(bx, by, Math.max(1, Math.round(bw * ratio)), bh);
      ctx.fillStyle = ratio < 0.30 ? '#ffb5c8' : '#f5d8ff';
      ctx.fillRect(bx, by, Math.max(1, Math.round(bw * ratio)), 2);
      ctx.restore();
      S8O.eliteBarDraws++;
    }
    return true;
  }

  // =========================================================================
  // C. SOFT HIT-FLASH OVERLAY FOR S811 FLEET & HERALD OF DEATH + ELITE BARS
  // =========================================================================
  function drawS811Enhanced(e) {
    const A = e._s811;
    if (!A || typeof S811 === 'undefined' || typeof S811_ART === 'undefined' || typeof v31Blit !== 'function') return false;
    const M = S811_ART.models[A.model];
    const D = S811.defs[A.model];
    if (!M || !D) return false;
    const dying = e._dyingT != null;
    const isHeavy = !!D.heavy;
    const isJuking = !!(A._s8JukeT && A._s8JukeT > 0);
    const isFast = isJuking || !!e._s8DreadEscort || A.phase === 'strike' || A.phase === 'alien-exit' || A.attack === 'turbo';
    const tc = themeColors(D.theme);

    // 1. Speed-reactive 4-frame animated thrusters (stretch 1.48x on jukes/dashes/curving launches!)
    if (!dying && M.tails && M.tails.length) {
      const thrB = S811_ART.banks[D.theme + '_thruster'];
      if (thrB) {
        const stretch = isFast ? 1.48 : 1.05;
        const fi = Math.floor(A.age * (isFast ? 32 : 24)) % thrB.frames;
        for (const t of M.tails) {
          const p = s811Point(e, t);
          v31Blit(thrB, fi, p.angle, p.x, p.y, 38 * (A.depth || 1) * stretch);
        }
      }
    }

    // 2. Full-color crisp modular hull, turrets, articulated arms & hatch doors + soft translucent hit flash!
    const list = typeof s811Visual === 'function' ? s811Visual(e) : [];
    const flash = e.flash || 0;
    const tint = flash > 0 ? (typeof hitFlashColor === 'function' ? hitFlashColor(e) : '#ffffff') : null;
    const isFireTint = !!(tint && /#ff[3-9][0-9a-f]/i.test(tint));
    const flashAlpha = isFireTint ? Math.min(0.56, flash * 4.6) : (isHeavy ? Math.min(0.24, flash * 2.4) : Math.min(0.36, flash * 3.4));

    for (const q of list) {
      const sz = q.B.cell * q.scale;
      v31Blit(q.B, q.f, q.angle, q.p.x, q.p.y, sz, null, 1);
      if (q.glow && !dying) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const gain = A.phase === 'tell'
          ? 0.35 + 0.65 * clamp(A.t / Math.max(0.1, A.warm || 0.8), 0, 1) * (0.6 + 0.4 * Math.sin(A.age * 28))
          : 0.30 + 0.50 * (Math.sin(A.age * 6.5) ** 2) + 0.12 * Math.sin(A.age * 17);
        const stepG = typeof pxgStep === 'function' ? pxgStep(clamp(gain, 0.12, 1)) : clamp(gain, 0.12, 1);
        v31Blit(q.glow, q.f, q.angle, q.p.x, q.p.y, sz, null, stepG);
        ctx.restore();
      }
      if (tint && flashAlpha > 0.02) {
        v31Blit(q.B, q.f, q.angle, q.p.x, q.p.y, sz, tint, flashAlpha);
      }
      if (q.shield && e._esh && e._esh.phase !== 'broken' && !dying) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const sa = (e._esh.phase === 'deploy' ? clamp(e._esh.animT / 0.34, 0, 1) : 1) *
                   (e._esh.hitT > 0 ? 0.92 : (typeof pxgStep === 'function' ? pxgStep(0.35 + 0.65 * Math.sin(A.age * 7) ** 2) : 0.65));
        v31Blit(q.shield, q.f, q.angle, q.p.x, q.p.y, sz, null, sa);
        ctx.restore();
      }
    }

    e._s811Rendered = { model: A.model, dir: typeof v31Dir === 'function' ? v31Dir(A.head) : 0, parts: list.length, frame: A.phase === 'spin' ? Math.floor(A.t / 1.35 * 8) % 8 : 0, phase: A.phase };

    // 3. Warning FOV lanes + active beams
    if (!dying && A.phase === 'tell' && A.attack !== 'missiles' && typeof combatWarningDraw === 'function') {
      for (const L of A.lanes || []) {
        combatWarningDraw(e, { x: L.x, y: L.y, ex: L.x + Math.cos(L.angle) * L.len, ey: L.y + Math.sin(L.angle) * L.len, width: L.width, progress: clamp(A.t / Math.max(0.1, A.warm), 0, 1), fieldOnly: true });
      }
    }
    if (!dying && typeof s811DrawBeam === 'function') {
      for (const b of A.beams || []) s811DrawBeam(b);
    }

    // 4. World-Space Segmented Elite HP Bar cleanly above every Heavy / Elite Stage 8 ship!
    if (!dying && ELITE_MODELS.has(A.model)) {
      const topY = typeof PLAY !== 'undefined' ? PLAY.y : 0;
      const vh = typeof VH === 'number' ? VH : 640;
      if (e.y > topY + 14 && e.y < vh - 16) {
        const maxhp = Math.max(1, e.maxhp || e._maxhp || e.hp || 1);
        const ratio = clamp((e.hp || 0) / maxhp, 0, 1);
        const bw = isHeavy ? 88 : 54;
        const bh = isHeavy ? 6 : 5;
        const bx = Math.round(e.x - bw * 0.5);
        const by = Math.max(topY + 4, Math.round(e.y - M.span * 0.44 - 8));
        ctx.save();
        ctx.fillStyle = 'rgba(8, 6, 16, 0.88)';
        ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
        ctx.strokeStyle = tc.border;
        ctx.lineWidth = 1;
        ctx.strokeRect(bx - 1.5, by - 1.5, bw + 3, bh + 3);
        const fw = Math.max(1, Math.round(bw * ratio));
        ctx.fillStyle = ratio < 0.30 ? '#ff3a66' : tc.bar;
        ctx.fillRect(bx, by, fw, bh);
        ctx.fillStyle = ratio < 0.30 ? '#ffb5c8' : tc.hi;
        ctx.fillRect(bx, by, fw, 1);
        ctx.restore();
        S8O.eliteBarDraws++;
      }
    }
    return true;
  }

  // Cap Herald of Death's blinding solid-white flash cleanly across base, spellcaster head, and chaos banks!
  if (S8O.base.hdBlit) {
    hd1003Blit = function (p, P, flash, alpha) {
      if (isS8() && typeof flash === 'number' && flash > 0) {
        flash = Math.min(flash, 0.036);
      }
      return S8O.base.hdBlit.call(this, p, P, flash, alpha);
    };
  }
  if (S8O.base.hsBlit) {
    hs53Blit = function (bank, frame, x, y, flash) {
      if (isS8() && flash) {
        const r = S8O.base.hsBlit.call(this, bank, frame, x, y, false);
        ctx.save();
        ctx.globalAlpha *= 0.30;
        S8O.base.hsBlit.call(this, bank, frame, x, y, true);
        ctx.restore();
        return r;
      }
      return S8O.base.hsBlit.apply(this, arguments);
    };
  }
  if (S8O.base.hhBlit) {
    hh52Blit = function (bank, frame, x, y, flash) {
      if (isS8() && flash) {
        const r = S8O.base.hhBlit.call(this, bank, frame, x, y, false);
        ctx.save();
        ctx.globalAlpha *= 0.30;
        S8O.base.hhBlit.call(this, bank, frame, x, y, true);
        ctx.restore();
        return r;
      }
      return S8O.base.hhBlit.apply(this, arguments);
    };
  }

  // =========================================================================
  // D. ARCADE-101 + DESCENT 6-DOF AI, CURVING ESCORTS & VOID PLASMA ORBS
  // =========================================================================
  function tickStage8AceAI(dt) {
    const live = (typeof enemies !== 'undefined' && enemies) ? enemies.filter(isLive) : [];
    const L = (typeof camLeftX === 'function' ? camLeftX() : 0) + 48;
    const R = (typeof camRightX === 'function' ? camRightX() : 680) - 48;
    const topY = (typeof PLAY !== 'undefined' ? PLAY.y : 0) + 48;
    const vh = typeof VH === 'number' ? VH : 640;
    const rank = rankIdx();
    const jukeChance = [0.22, 0.36, 0.50, 0.65, 0.76][rank];
    const dreadBusy = !!(S8O.dreadRecoupT > 0 || (S8O.dreadnought && !S8O.dreadnought.dead));

    const sepPool = [];

    for (const e of live) {
      const A = e._s811;
      if (!A || typeof S811 === 'undefined' || !S811.defs[A.model]) continue;
      const D = S811.defs[A.model];
      const tc = themeColors(D.theme);

      // Keep Dreadnought sky 100% uncluttered: withdraw any stray non-escort enemy spawned by rawSpawn!
      if (dreadBusy && !e._fromDreadnought && A.age < 90) {
        if (typeof s811Cancel === 'function') s811Cancel(e);
        A.age = 99;
        continue;
      }

      // Trim overly spongy Furious HP on giant voidjet/blue hulls for snappy arcade tempo!
      if (!A._s8HpTuned && (A.model === 'voidjet' || A.model === 'blue')) {
        A._s8HpTuned = true;
        const capHp = Math.round((A.model === 'voidjet' ? 460 : 480) * ((typeof coopActive === 'function' && coopActive()) ? 1.4 : 1.0));
        if (e.maxhp > capHp) {
          e.hp = Math.min(e.hp, capHp);
          e.maxhp = e._maxhp = capHp;
        }
      }

      // Dreadnought hatch-launched curving flank escort arc!
      if (e._s8DreadEscort) {
        const E = e._s8DreadEscort;
        E.t += dt;
        const u = clamp(E.t / E.dur, 0, 1);
        const px = e.x, py = e.y;
        A.depth = lerp(0.30, 1.0, Math.min(1, u * 1.4));
        const M = S811_ART.models[A.model];
        if (M) { e.w = M.span * 0.90 * A.depth; e.h = M.span * 0.94 * A.depth; }
        // Sweeping outward parabolic flank curve
        const ease = 1 - Math.pow(1 - u, 2.2);
        e.x = clamp(lerp(E.ox, E.fx, ease), L, R);
        e.y = clamp(lerp(E.oy, E.fy, u) + Math.sin(u * Math.PI) * 78, topY - 10, vh * 0.56);
        const vx = (e.x - px) / Math.max(0.008, dt);
        const vy = (e.y - py) / Math.max(0.008, dt);
        if (Math.hypot(vx, vy) > 8) A.head = Math.atan2(vy, vx);
        if (u >= 1) {
          A.depth = 1;
          A.head = Math.PI / 2;
          delete e._s8DreadEscort;
        }
        continue;
      }

      // Low-HP distress embers below 45% HP
      if (e.hp < (e.maxhp || 1) * 0.45 && e.y > topY && e.y < vh - 20) {
        A._s8SmokeCd = (A._s8SmokeCd || 0) - dt;
        if (A._s8SmokeCd <= 0 && typeof spark === 'function') {
          A._s8SmokeCd = D.heavy ? 0.16 : 0.28;
          spark(e.x + (Math.random() - 0.5) * 36, e.y + (Math.random() - 0.5) * 28, tc.spark, 1);
        }
      }

      // Reactive Descent-style bullet-dodging juke on agile fighters
      if (AGILE_MODELS.has(A.model) && (A.phase === 'entry' || A.phase === 'recover' || A.phase === 'fire')) {
        A._s8JukeCd = Math.max(0, (A._s8JukeCd == null ? 0.35 : A._s8JukeCd) - dt);
        if (A._s8JukeT > 0) {
          A._s8JukeT -= dt;
          e.x = clamp(e.x + A._s8JukeVx * dt, L, R);
          const bankWant = Math.PI / 2 - Math.sign(A._s8JukeVx) * 0.38;
          A.head += clamp(Math.atan2(Math.sin(bankWant - A.head), Math.cos(bankWant - A.head)), -4.5 * dt, 4.5 * dt);
        } else if (A._s8JukeCd <= 0 && e.y > topY + 32 && e.y < vh * 0.60 && typeof pBullets !== 'undefined') {
          let threat = null;
          for (let i = 0; i < pBullets.length; i++) {
            const p = pBullets[i];
            if (p && !p.dead && p.y > e.y && p.y - e.y < 210 && Math.abs(p.x - e.x) < 42) { threat = p; break; }
          }
          if (threat) {
            A._s8JukeCd = [1.65, 1.35, 1.05, 0.85, 0.72][rank];
            if (Math.random() < jukeChance) {
              let dir = threat.x >= e.x ? -1 : 1;
              if (e.x + dir * 92 < L || e.x + dir * 92 > R) dir = -dir;
              A._s8JukeVx = dir * (255 + Math.random() * 65);
              A._s8JukeT = 0.26;
              S8O.jukes++;
              if (typeof spark === 'function') {
                for (let k = 0; k < 4; k++) spark(e.x - dir * 18, e.y, tc.spark, 1);
              }
            }
          }
        }
      }

      // Smooth dynamic lateral weaving during 'recover'
      if (A.phase === 'recover' && !D.speed && e.y > topY && e.y < vh * 0.52) {
        const weave = Math.sin(A.age * 1.9 + A.id * 1.7) * 52 * dt;
        e.x = clamp(e.x + weave, L + 18, R - 18);
      }

      // Include entry, recover, fire, AND early tell (before lock-in) in soft separation so twin spawns NEVER overlap!
      const earlyTell = A.phase === 'tell' && !A.committed && A.t < (A.warm || 0.8) * 0.35;
      if ((A.phase !== 'beam' && A.phase !== 'strike' && (A.phase !== 'tell' || earlyTell)) && e.y > topY - 36 && e.y < vh * 0.72) {
        sepPool.push(e);
      }
    }

    // Pairwise anti-stacking separation
    for (let i = 0; i < sepPool.length; i++) {
      const a = sepPool[i];
      for (let j = i + 1; j < sepPool.length; j++) {
        const b = sepPool[j];
        const dx = b.x - a.x, dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const heavyPair = HEAVY_MODELS.has(a._s811.model) || HEAVY_MODELS.has(b._s811.model);
        const minD = heavyPair ? 142 : 108;
        if (dist < minD) {
          const nx = dist > 0.5 ? dx / dist : (i % 2 ? 1 : -1);
          const ny = dist > 0.5 ? dy / dist : (i % 2 ? 0.35 : -0.35);
          const push = Math.min(250 * dt, (minD - dist) * 0.62);
          a.x = clamp(a.x - nx * push, L, R);
          b.x = clamp(b.x + nx * push, L, R);
          a.y = clamp(a.y - ny * push * 0.45, topY - 24, vh * 0.64);
          b.y = clamp(b.y + ny * push * 0.45, topY - 24, vh * 0.64);
          S8O.sepPushes++;
        }
      }
    }

    // Speed up s8bomber dark-matter bomb drop flight (1.35s -> 1.00s) for crisp arcade urgency!
    if (typeof S811 !== 'undefined' && S811.bombs && S811.bombs.size) {
      for (const b of S811.bombs) {
        const q = b && b._s811Bomb;
        if (q && !q._s8Fast && q.flight > 1.05) {
          const ratio = q.flight / 1.00;
          q.flight = 1.00;
          b.vx *= ratio;
          b.vy *= ratio;
          q._s8Fast = true;
        }
      }
    }

    // Stage 8 Void/Plasma Elemental Orb signature: crisp 0.95s/1.15s telegraphed 2-bolt precision photon split!
    if (rank >= 2 && typeof eBullets !== 'undefined' && eBullets.length) {
      const splitTime = rank >= 3 ? 0.95 : 1.15;
      for (let i = 0; i < eBullets.length; i++) {
        const q = eBullets[i];
        if (!q || q.dead || q._s811Kind !== 'dark-orb' || q._s8SplitDone) continue;
        q._s8OrbAge = (q._s8OrbAge || 0) + dt;
        q._s8SplitFrac = clamp(q._s8OrbAge / splitTime, 0, 1);
        if (q._s8OrbAge >= splitTime && q.y > topY + 20 && q.y < vh - 70) {
          q._s8SplitDone = true;
          q.dead = true;
          const tgt = (typeof targetShip === 'function' ? targetShip(q.x, q.y) : player) || { x: 340, y: 480 };
          const baseA = Math.atan2(tgt.y - q.y, tgt.x - q.x);
          for (const off of [-0.14, 0.14]) {
            const bolt = eShootT(q.x, q.y, baseA + off, 4.5, 's8needle', { owner: q._s811Owner, noMuzzle: true, silent: true, w: 8, h: 22 });
            if (bolt && !bolt.dead) {
              bolt._s811Kind = 'laser'; bolt._s811Theme = 'void'; bolt._s811Owner = q._s811Owner;
              bolt._noArsenal = true; bolt._weaponProof = true; bolt._shootable = false;
            }
          }
          spawnVoidShock(q.x, q.y, 76, 0.28);
          if (typeof spark === 'function') {
            for (let k = 0; k < 6; k++) spark(q.x, q.y, '#f299ff', 1);
          }
          S8O.orbSplits++;
        }
      }
    }
  }

  // HQ 4-frame spinning Void Plasma Orb renderer (blazing white-pink core + crimson-violet spikes!)
  function drawVoidPlasmaOrb(q) {
    if (!isS8() || !q || q.dead || q._s811Kind !== 'dark-orb') return false;
    if (!XART.rdy('s8hq_void_orb')) return false;
    const im = XART.get('s8hq_void_orb');
    if (!im) return false;
    const age = q._s8OrbAge || S8O.clock;
    const fi = Math.floor(S8O.clock * 20 + (q.x * 0.05)) % 4;
    const warn = (q._s8SplitFrac || 0) > 0.72;
    const sz = warn ? (46 + 8 * Math.sin(S8O.clock * 48)) : 44;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(q.x), Math.round(q.y));
    ctx.rotate(age * 3.8);
    ctx.drawImage(im, fi * 64, 0, 64, 64, -sz / 2, -sz / 2, sz, sz);
    if (warn) {
      // Bright magenta-white split telegraph glint right before 2-bolt photon split!
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.65;
      ctx.drawImage(im, fi * 64, 0, 64, 64, -sz * 0.56, -sz * 0.56, sz * 1.12, sz * 1.12);
    }
    ctx.restore();
    return true;
  }

  function enhanceFireOrbDraw(q) {
    if (!isS8() || !q || q.dead || q._s811Kind !== 'fire-orb') return;
    const flick = 0.55 + 0.45 * Math.sin(S8O.clock * 28 + q.x * 0.08);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const r = 20 + 4 * flick;
    const g = ctx.createRadialGradient(q.x, q.y, 2, q.x, q.y, r);
    g.addColorStop(0, `rgba(255,220,130,${(0.45 * flick).toFixed(3)})`);
    g.addColorStop(0.55, `rgba(255,95,25,${(0.28 * flick).toFixed(3)})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  if (S8O.base.projEarly) {
    ovSonicProjectileDraw = function (b) {
      if (drawVoidPlasmaOrb(b)) return true;
      const r = S8O.base.projEarly.apply(this, arguments);
      enhanceFireOrbDraw(b);
      return r;
    };
  }
  if (S8O.base.projFinal) {
    drawCombatFinalProjectile = function (b) {
      if (drawVoidPlasmaOrb(b)) return true;
      const r = S8O.base.projFinal.apply(this, arguments);
      enhanceFireOrbDraw(b);
      return r;
    };
  }

  // =========================================================================
  // E. TRAFFIC CONTROLLER, DREADNOUGHT REPLACEMENT & CLEAN ARENA HANDOFF
  // =========================================================================
  if (S8O.base.spawn) {
    spawnEnemy = function (type, x, y, opt) {
      if (!isS8()) return S8O.base.spawn.apply(this, arguments);

      if (type === 'drone' && opt && opt.pattern === 'vp12') {
        S8O.blockedDrones++;
        return null;
      }

      if (type === 'pt11frostcarrier') {
        S8O.frostReplaced++;
        return spawnVoidDreadnought();
      }

      const dreadBusy = !!(S8O.dreadRecoupT > 0 || (S8O.dreadnought && !S8O.dreadnought.dead));
      const bossBusy = !!(
        dreadBusy ||
        (typeof subBossActive !== 'undefined' && subBossActive && subBoss && !subBoss.dead) ||
        (typeof bossActive !== 'undefined' && bossActive && boss && !boss.dead) ||
        (typeof warnT !== 'undefined' && warnT > 0 && (warnKind === 'sub' || warnKind === 'boss'))
      );
      if (bossBusy && !(opt && opt._fromDreadnought)) {
        S8O.blockedTraffic++;
        return null;
      }

      const liveS8 = (typeof enemies !== 'undefined' && enemies)
        ? enemies.filter(e => isLive(e) && !e._s8Prop && !e._boss && !e._mini)
        : [];
      const model = (typeof S811 !== 'undefined' && S811.aliases) ? S811.aliases[type] : null;
      if (model && HEAVY_MODELS.has(model)) {
        const hasHeavy = liveS8.some(e => e._s8Dreadnought || (e._s811 && HEAVY_MODELS.has(e._s811.model)));
        if (hasHeavy) {
          type = (S8O.blockedTraffic++ % 2 === 0) ? 's8hellwing' : 's8crescent';
        }
      }
      if (!(opt && opt._fromDreadnought) && liveS8.length >= 6) {
        S8O.blockedTraffic++;
        return null;
      }

      if (Number.isFinite(x) && liveS8.length) {
        const L = (typeof camLeftX === 'function' ? camLeftX() : 0) + 64;
        const R = (typeof camRightX === 'function' ? camRightX() : 680) - 64;
        for (const o of liveS8) {
          if (Math.abs(o.x - x) < 92 && Math.abs((o.y || 0) - (y || -100)) < 150) {
            x = clamp(x + (x < (L + R) * 0.5 ? 124 : -124), L, R);
          }
        }
      }

      return S8O.base.spawn.call(this, type, x, y, opt);
    };
  }

  function clearArenaForBoss() {
    if (typeof enemies === 'undefined' || !enemies) return;
    for (const e of enemies) {
      if (!e || e.dead || e._boss || e._mini || e._s8Prop) continue;
      if (e._s8Dreadnought && e._s8Dreadnought.phase !== 'dying') {
        e._s8Dreadnought.phase = 'exit';
        continue;
      }
      if (e._s811) {
        if (typeof s811Cancel === 'function') s811Cancel(e);
        e._s811.age = 99;
      } else {
        e.dead = true;
      }
    }
  }

  // =========================================================================
  // F. HIT HANDLER, UPDATE LOOP, ATMOSPHERIC DARKEN & OVER-PLAYER LAYER
  // =========================================================================
  if (S8O.base.hitEnemy) {
    hitEnemy = function (e, dmg) {
      if (!isS8() || !e) return S8O.base.hitEnemy.apply(this, arguments);
      if (e._s8Prop) {
        if (e._s8Prop.destroyed || e._noHit) return false;
        e.hp -= Math.max(1, dmg || 1);
        e.flash = 0.14;
        if (typeof weaponHitSfx === 'function') weaponHitSfx('normal');
        if (e.hp <= 0) destroyStage8Prop(e, false);
        return true;
      }
      if (e._s8Dreadnought) {
        const D = e._s8Dreadnought;
        if (e.dead || e._noHit || D.phase === 'dying') return false;
        const d = Math.max(1, dmg || 1);
        e.hp = Math.max(0, e.hp - d);
        e.flash = 0.08;
        if (typeof weaponHitSfx === 'function') weaponHitSfx('normal');
        if (typeof stageStats !== 'undefined') stageStats.dmgDealt += d;
        if (e.hp <= 0) {
          D.phase = 'dying';
          D.dyingT = 0;
          D.hatchOpen = false;
          S8O.dreadnoughtDestroyed = true;
          if (typeof score !== 'undefined') score += e.score;
          if (typeof floatText === 'function') floatText(e.x, e.y - 24, 'VOID DREADNOUGHT DESTROYED!', '#f09cff');
          shake = Math.max(shake || 0, 9);
          try { Audio.SFX.explosionBig?.(); } catch (_e) {}
        }
        return true;
      }
      return S8O.base.hitEnemy.apply(this, arguments);
    };
  }

  if (S8O.base.update) {
    updatePlay = function (dt) {
      syncVD14Gate();
      const r = S8O.base.update.apply(this, arguments);
      if (!isS8() || typeof state === 'undefined' || state !== GS.PLAY) return r;
      const step = Math.min(0.05, Math.max(0, dt || 0));
      S8O.clock += step;

      for (const s of S8O.shocks) s.t += step;
      S8O.shocks = S8O.shocks.filter(s => s.t < s.dur);

      const miniLive = !!(typeof subBossActive !== 'undefined' && subBossActive && subBoss && !subBoss.dead);
      const bossLive = !!(typeof bossActive !== 'undefined' && bossActive && boss && !boss.dead);
      if (miniLive && !S8O.clearedForMini) { S8O.clearedForMini = true; clearArenaForBoss(); suppressWV13(); }
      if (bossLive && !S8O.clearedForBoss) { S8O.clearedForBoss = true; clearArenaForBoss(); suppressWV13(); }

      // Clean 1.8s recoup pause at stageTimer >= 13.8s -> Void Dreadnought Carrier Overflight roars OVER player!
      if (!S8O.preHeraldDreadDone && !miniLive && !bossLive && typeof stageTimer === 'number' && stageTimer >= 13.8 && stageTimer < 24.5) {
        if (S8O.dreadRecoupT === 0) {
          S8O.dreadRecoupT = 1.8;
          clearArenaForBoss();
          suppressWV13();
        } else {
          S8O.dreadRecoupT -= step;
          suppressWV13();
          if (S8O.dreadRecoupT <= 0) {
            S8O.dreadRecoupT = 0;
            S8O.preHeraldDreadDone = true;
            spawnVoidDreadnought();
          }
        }
      }

      const dreadActive = !!(S8O.dreadnought && !S8O.dreadnought.dead && S8O.dreadnought._s8Dreadnought?.phase !== 'dying');
      if (dreadActive || miniLive || bossLive) suppressWV13();

      const wantDark = (miniLive || dreadActive || S8O.dreadRecoupT > 0) ? 0.40 : 0;
      S8O.bgDarken += clamp(wantDark - S8O.bgDarken, -0.55 * step, 0.55 * step);

      tickStage8Props(step);
      if (S8O.dreadnought && !S8O.dreadnought.dead) tickVoidDreadnought(S8O.dreadnought, step);
      tickStage8AceAI(step);

      return r;
    };
  }

  if (S8O.base.drawBG) {
    drawBG = function () {
      const r = S8O.base.drawBG.apply(this, arguments);
      if (isS8() && typeof state !== 'undefined' && state === GS.PLAY) {
        if (S8O.bgDarken > 0.01) {
          ctx.save();
          ctx.fillStyle = 'rgba(6, 2, 14,' + S8O.bgDarken.toFixed(3) + ')';
          const L = typeof camLeftX === 'function' ? camLeftX() - 20 : -20;
          const W = typeof viewW === 'function' ? viewW() + 40 : 720;
          const T = typeof viewTopY === 'function' ? viewTopY() - 20 : -20;
          const H = typeof VH === 'number' ? VH + 40 : 680;
          ctx.fillRect(L, T, W, H);
          ctx.restore();
        }
        drawStage8PropsLayer();
      }
      return r;
    };
  }

  // Draw custom 16-bit violet shockwave rings + Void Dreadnought Overflight PHYSICALLY OVER THE PLAYER SHIP!
  if (S8O.base.drawEffects) {
    drawEffects = function () {
      const r = S8O.base.drawEffects.apply(this, arguments);
      if (isS8()) {
        drawVoidShocks();
        if (S8O.dreadnought && !S8O.dreadnought.dead && S8O.dreadnought._s8Dreadnought?.phase === 'overflight_up') {
          drawVoidDreadnought(S8O.dreadnought);
        }
      }
      return r;
    };
  }

  if (S8O.base.drawEnemy) {
    drawEnemy = function (e) {
      if (isS8() && e && !e.dead) {
        if (e._s8Prop) return true;
        if (e._s8Dreadnought) {
          if (e._s8Dreadnought.phase === 'overflight_up') return true; // drawn OVER player in drawEffects!
          return drawVoidDreadnought(e);
        }
        if (e._s811) {
          return drawS811Enhanced(e);
        }
      }
      return S8O.base.drawEnemy.apply(this, arguments);
    };
  }

  window.__BOF_STAGE8_OVERHAUL_1220 = S8O;
})();
