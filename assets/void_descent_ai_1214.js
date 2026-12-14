'use strict';
/* VD14: Stage 8 & Stage 9 Descent-Style Alien Void Drone AI & Arsenal.
   Gives Stage 8 (Void Space) & Stage 9 (Velocity Void) enemies predatory 6-DOF
   hover-strafing, reactive bullet-dodging jukes, twin/quad alien lasers,
   converging photon cannons, telegraphed sweeping void beams, and volatile
   splitting plasma orbs — scaled across Easy / Normal / Hard / Furious / Insanity.
   Set window.VD14_OFF = 1 to disable. */
(function(){
  const DIFF_CFG = {
    easy:     { rate: 0.55, spd: 0.72, warnAdd: 0.42, juke: 0.16, beamW: 12, split: 0, burst: 1, lead: 0.10, maxB: 45,  volleyGap: 0.42 },
    normal:   { rate: 0.72, spd: 0.84, warnAdd: 0.24, juke: 0.32, beamW: 15, split: 4, burst: 1, lead: 0.22, maxB: 62,  volleyGap: 0.30 },
    hard:     { rate: 0.88, spd: 0.94, warnAdd: 0.12, juke: 0.48, beamW: 18, split: 4, burst: 2, lead: 0.35, maxB: 78,  volleyGap: 0.22 },
    furious:  { rate: 1.04, spd: 1.02, warnAdd: 0.04, juke: 0.64, beamW: 20, split: 6, burst: 2, lead: 0.48, maxB: 95,  volleyGap: 0.17 },
    insanity: { rate: 1.18, spd: 1.08, warnAdd: 0.00, juke: 0.78, beamW: 22, split: 6, burst: 2, lead: 0.60, maxB: 115, volleyGap: 0.13 },
  };

  const ARCHETYPES = {
    // Stage 8 — Furious Death (Void Space)
    s8interceptor: 'laser',
    s8needlejet:   'laser',
    s8spread:      'laser',
    s8hellwing:    'laser',
    s8scout:       'photon',
    s8hunter:      'photon',
    s8parasite:    'photon',
    s8crescent:    'photon',
    s8symbiote:    'photon',
    s8laserharrier:'beam',
    s8voidjet:     'beam',
    s8manta:       'beam',
    s8furnacemaw:  'plasma',
    s8deathorb:    'plasma',
    s8skull:       'plasma',
    s8bomber:      'plasma',
    s8tentacle:    'spinner',
    s8gunship:     'spinner',
    s8carrier:     'spinner',
    // Stage 9 — The Velocity Void
    s9interceptor: 'laser',
    s9comet:       'laser',
    wskim:         'laser',
    echof:         'photon',
    gleech:        'photon',
    s9gunship:     'heavygun',
    s9prism:       'beam',
    vmanta:        'kamikaze',
    s9beacon:      'spinner',
    s9singularity: 'jellybeam',
    pmine:         'spinner',
    s9ring:        'spinner',
    s9gateturret:  'spinner',
    tsplit:        'spinner',
  };

  const S9_HYDRO_DIR = 'assets/game/levels/stage_09/enemies/hydro_1214/';
  const S9_HYDRO_SKINS = {
    s9interceptor: { key: 's9h_delta',      file: 'delta_jet',      w: 88,  h: 100, barrels: [[-20, 26], [20, 26]], proj: 'dart',    banked: true },
    wskim:         { key: 's9h_delta',      file: 'delta_jet',      w: 88,  h: 100, barrels: [[-20, 26], [20, 26]], proj: 'dart',    banked: true },
    s9gunship:     { key: 's9h_twinhull',   file: 'twinhull_jet',   w: 104, h: 112, barrels: [[-21, 50], [21, 50]], proj: 'torpedo', banked: true },
    s9prism:       { key: 's9h_nozzle',     file: 'nozzle_drone',   w: 92,  h: 100, barrels: [[-14, 46], [14, 46]], proj: 'bolt',    banked: true },
    vmanta:        { key: 's9h_manta',      file: 'manta_drone',    w: 116, h: 102, barrels: [[-16, 40], [16, 40]], proj: 'bolt',    banked: true },
    echof:         { key: 's9h_nautilus',   file: 'nautilus_drone', w: 96,  h: 108, barrels: [[-14, 44], [0, 48], [14, 44]], proj: 'dart', banked: true },
    gleech:        { key: 's9h_nautilus',   file: 'nautilus_drone', w: 96,  h: 108, barrels: [[-14, 44], [0, 48], [14, 44]], proj: 'dart', banked: true },
    s9ring:        { key: 's9h_orb',        file: 'orb_drone',      w: 88,  h: 88,  barrels: [[0, 24]],             proj: 'ring',    spin: true },
    s9singularity: { key: 's9h_jelly_core', file: 'jelly_core',     w: 132, h: 168, barrels: [[-14, 78], [14, 78]], proj: 'bolt',    modularJelly: true },
    s9beacon:      { key: 's9h_orb',        file: 'orb_drone',      w: 88,  h: 88,  barrels: [[0, 24]],             proj: 'ring',    spin: true },
    pmine:         { key: 's9h_orb',        file: 'orb_drone',      w: 88,  h: 88,  barrels: [[0, 24]],             proj: 'ring',    spin: true },
    s9gateturret:  { key: 's9h_sentinel',   file: 'sentinel_drone', w: 96,  h: 96,  barrels: [[-16, 42], [16, 42]], proj: 'dart',    banked: true },
    tsplit:        { key: 's9h_sentinel',   file: 'sentinel_drone', w: 96,  h: 96,  barrels: [[-16, 42], [16, 42]], proj: 'dart',    banked: true },
  };
  const S9_HYDRO_PROJS = {
    dart:    { key: 's9h_proj_dart',    file: 'proj_dart.png',    w: 22, h: 44, spin: false },
    ring:    { key: 's9h_proj_ring',    file: 'proj_ring.png',    w: 36, h: 36, spin: true },
    torpedo: { key: 's9h_proj_torpedo', file: 'proj_torpedo.png', w: 26, h: 48, spin: false },
    bolt:    { key: 's9h_proj_bolt',    file: 'proj_bolt.png',    w: 24, h: 50, spin: false },
  };
  const S9_HYDRO_LOAD_KEYS = [];
  if (typeof XART !== 'undefined' && XART._src) {
    const seen = new Set();
    for (const sk of Object.values(S9_HYDRO_SKINS)) {
      if (seen.has(sk.key)) continue;
      seen.add(sk.key);
      XART._src[sk.key] = S9_HYDRO_DIR + sk.file + '.png';
      XART._src[sk.key + '_hit'] = S9_HYDRO_DIR + sk.file + '_hit.png';
      S9_HYDRO_LOAD_KEYS.push(sk.key, sk.key + '_hit');
    }
    for (const pr of Object.values(S9_HYDRO_PROJS)) {
      XART._src[pr.key] = S9_HYDRO_DIR + pr.file;
      S9_HYDRO_LOAD_KEYS.push(pr.key);
    }
    for (const side of ['L', 'R']) {
      for (let i = 0; i < 3; i++) {
        const k = 's9h_jt_' + side + i;
        XART._src[k] = S9_HYDRO_DIR + 'jelly_tent_' + side + i + '.png';
        XART._src[k + '_hit'] = S9_HYDRO_DIR + 'jelly_tent_' + side + i + '_hit.png';
        S9_HYDRO_LOAD_KEYS.push(k, k + '_hit');
      }
    }
  }

  const VD14 = {
    beams: [],
    orbs: [],
    flashes: [],
    muzzles: [],
    volleyCd: 0,
    stat: { jukes: 0, lasers: 0, photons: 0, beams: 0, plasmas: 0, splits: 0 },
    diffCfg() {
      const k = (typeof diffKey === 'string' && DIFF_CFG[diffKey]) ? diffKey : 'normal';
      return DIFF_CFG[k];
    },
  };

  function isActiveStage() {
    return !window.VD14_OFF && typeof run !== 'undefined' && run && (run.stage === 8 || run.stage === 9) && typeof state !== 'undefined' && state === 'play';
  }

  function eligible(e) {
    if (!e || e.dead || e._dyingT != null || e._prop) return false;
    if (e._ts58 || e._ts58Sentinel || e._cb112 || (e._s911 && e._s911.model === 'current')) return false;
    if (typeof boss !== 'undefined' && e === boss) return false;
    if (typeof subBoss !== 'undefined' && e === subBoss) return false;
    return !!ARCHETYPES[e.type];
  }

  function initDrone(e) {
    if (e._vd14) return e._vd14;
    const role = ARCHETYPES[e.type] || 'laser';
    const d = VD14.diffCfg();
    const baseCd = role === 'jellybeam' ? 3.8 : role === 'beam' ? 3.6 : role === 'plasma' ? 3.0 : role === 'spinner' ? 2.6 : 2.1;
    e._vd14 = {
      role,
      age: 0,
      vx: 0,
      cd: (baseCd * (0.65 + Math.random() * 0.55)) / d.rate,
      jukeCd: 0.7 + Math.random() * 0.6,
      jukeVx: 0,
      jukeT: 0,
      strafeDir: Math.random() < 0.5 ? -1 : 1,
      strafeT: 1.2 + Math.random() * 1.1,
      zigState: 'dart',
      zigT: 0.75 + Math.random() * 0.5,
      zigTarget: null,
      orbitPhase: Math.random() * TAU,
      anchorX: clamp(e.x, camLeftX() + 70, camRightX() - 70),
      burstLeft: 0,
      burstT: 0,
      burstAim: Math.PI / 2,
      warnT: 0,
      warnDur: 0,
      warnAim: Math.PI / 2,
      warnKind: null,
      hgSide: 0,
      spinA: Math.random() * TAU,
      hullAngle: 0,
      jellySpinDir: Math.random() < 0.5 ? 1 : -1,
      kamiState: 'stalk',
      kamiT: 0.65 + Math.random() * 0.4,
      kamiVx: 0,
      kamiVy: 0,
      beam: null,
      beams: [],
      hoverY: viewTopY() + (role === 'jellybeam' ? 145 : role === 'plasma' ? 95 : role === 'beam' ? 115 : role === 'spinner' ? 125 : 140) + Math.random() * 45,
      stage: run.stage,
    };
    return e._vd14;
  }

  function aimLead(e, speedPx, leadFactor) {
    if (!player || player.dead) return Math.PI / 2;
    const dist = Math.hypot(player.x - e.x, player.y - e.y);
    const tHit = clamp(dist / Math.max(120, speedPx), 0, 1.1) * leadFactor;
    const pvx = (player.vx || 0) * 60;
    const pvy = (player.vy || 0) * 60;
    const tx = clamp(player.x + pvx * tHit, camLeftX() + 24, camRightX() - 24);
    const ty = clamp(player.y + pvy * tHit, viewTopY() + 60, VH - 24);
    return Math.atan2(ty - e.y, tx - e.x);
  }

  function spawnShot(e, x, y, ang, spd, kind, opts) {
    const d = VD14.diffCfg();
    if (eBullets.length >= (d.maxB || 80)) return null;
    const q = eShootT(x, y, ang, (spd * d.spd) / 60, kind, Object.assign({ owner: e, noMuzzle: true, silent: true }, opts || {}));
    if (q) q._vd14 = 1;
    return q;
  }

  function addMuzzle(x, y, color, owner) {
    if (owner && run.stage === 9 && S9_HYDRO_SKINS[owner.type]) {
      const sk = S9_HYDRO_SKINS[owner.type];
      for (const [bx, by] of sk.barrels) {
        VD14.muzzles.push({ owner, bx, by, t: 0, life: 0.18 });
      }
      if (VD14.muzzles.length > 48) VD14.muzzles.splice(0, VD14.muzzles.length - 48);
      return;
    }
    VD14.flashes.push({ x, y, color, t: 0, life: 0.16 });
    if (VD14.flashes.length > 48) VD14.flashes.shift();
  }

  // Reactive 6-DOF Descent sidestep: detects incoming player bullets in our lane and jukes perpendicular!
  function tryDescentJuke(e, V, d) {
    if (V.jukeCd > 0 || V.beam) return;
    if (e.y < viewTopY() + 35 || e.y > VH * 0.62) return;
    let threat = null;
    for (let i = 0; i < pBullets.length; i++) {
      const p = pBullets[i];
      if (!p || p.dead) continue;
      if (p.y > e.y && p.y - e.y < 165 && Math.abs(p.x - e.x) < Math.max(26, (e.w || 40) * 0.6)) {
        threat = p;
        break;
      }
    }
    if (!threat) return;
    V.jukeCd = Math.max(0.85, 1.85 / d.rate);
    if (Math.random() > d.juke) return;
    const left = camLeftX() + 48, right = camRightX() - 48;
    let dir = threat.x >= e.x ? -1 : 1;
    if (e.x + dir * 85 < left || e.x + dir * 85 > right) dir = -dir;
    V.jukeVx = dir * (250 + Math.random() * 85);
    V.jukeT = 0.28;
    VD14.stat.jukes++;
    addMuzzle(e.x - dir * 16, e.y, V.stage === 8 ? '#ff44cc' : '#38f2ff');
  }

  function fireHeavyWaterGun(e, V, d) {
    // Twin-Hull Hydro-Jet: punchy alternating Heavy Machine Gun firing Heavy Water Slugs from its twin heavy barrels!
    const sk = S9_HYDRO_SKINS[e.type];
    const side = (V.hgSide = (V.hgSide || 0) ^ 1);
    const b = sk && sk.barrels[side] ? sk.barrels[side] : [side ? 21 : -21, 50];
    const sx = e.x + b[0], sy = e.y + b[1];
    const a = V.burstAim + (Math.random() - 0.5) * 0.04;
    const q = spawnShot(e, sx, sy, a, 355, 's9pair', { w: 18, h: 28, szMul: 1.35 });
    if (q) q._vd14Proj = (V.burstLeft % 2 === 0) ? 'torpedo' : 'bolt';
    // Single-barrel muzzle flash on the firing barrel + subtle kick
    VD14.muzzles.push({ owner: e, bx: b[0], by: b[1], t: 0, life: 0.16 });
    e.y = Math.max(viewTopY() + 36, e.y - 2.5);
    if (typeof enemyShotSfx === 'function') enemyShotSfx('heavy');
    VD14.stat.lasers++;
  }

  function fireLaserBurst(e, V, d) {
    const a = V.burstAim;
    const sk = V.stage === 9 ? S9_HYDRO_SKINS[e.type] : null;
    const off = Math.min(20, Math.max(10, (e.w || 36) * 0.28));
    const nx = -Math.sin(a) * off, ny = Math.cos(a) * off;
    const tint = V.stage === 8 ? '#ff3b7f' : '#38f2ff';
    const p1 = sk ? { x: e.x + sk.barrels[0][0], y: e.y + sk.barrels[0][1] } : { x: e.x + nx, y: e.y + ny };
    const p2 = sk && sk.barrels[1] ? { x: e.x + sk.barrels[1][0], y: e.y + sk.barrels[1][1] } : { x: e.x - nx, y: e.y - ny };
    const q1 = spawnShot(e, p1.x, p1.y, a, 315, 's9needle', { tint, szMul: 1.05 });
    const q2 = spawnShot(e, p2.x, p2.y, a, 315, 's9needle', { tint, szMul: 1.05 });
    if (sk) {
      if (q1) q1._vd14Proj = sk.proj;
      if (q2) q2._vd14Proj = sk.proj;
    }
    addMuzzle(e.x, e.y + 12, tint, e);
    if (typeof enemyShotSfx === 'function') enemyShotSfx('laser');
    VD14.stat.lasers++;
  }

  function firePhotonCannon(e, V, d) {
    const a = aimLead(e, 270, d.lead);
    const sk = V.stage === 9 ? S9_HYDRO_SKINS[e.type] : null;
    const kind = V.stage === 8 ? 's9warp' : 's9pair';
    const spread = 0.16;
    const q1 = spawnShot(e, e.x - 14, e.y + 14, a - spread, 265, kind, { curve: 0.008 });
    const q2 = spawnShot(e, e.x + 14, e.y + 14, a + spread, 265, kind, { curve: -0.008 });
    if (sk) { if (q1) q1._vd14Proj = sk.proj; if (q2) q2._vd14Proj = sk.proj; }
    if (d.rate >= 1.05) {
      const q3 = spawnShot(e, e.x, e.y + 16, a, 305, 's9needle', { tint: V.stage === 8 ? '#ff88ff' : '#55ffff' });
      if (sk && q3) q3._vd14Proj = 'bolt';
    }
    addMuzzle(e.x, e.y + 10, V.stage === 8 ? '#c44dff' : '#40e8ff', e);
    if (typeof enemyShotSfx === 'function') enemyShotSfx('plasma');
    VD14.stat.photons++;
  }

  function startVoidBeam(e, V, d) {
    if (VD14.beams.length >= 3) {
      // Cap simultaneous beams to 3 for readability; fall back to photon volley
      firePhotonCannon(e, V, d);
      return;
    }
    const a = aimLead(e, 600, d.lead * 0.45);
    const warn = Math.max(0.58, 0.88 + d.warnAdd);
    const sweepDir = (player && player.x >= e.x) ? 1 : -1;
    const B = {
      owner: e,
      x: e.x,
      y: e.y + 12,
      angle: a,
      sweep: sweepDir * (0.20 + (d.rate - 0.6) * 0.16),
      t: 0,
      warn,
      fire: 0.62,
      width: d.beamW,
      stage: V.stage,
      dead: false,
    };
    V.beam = B;
    VD14.beams.push(B);
    if (typeof combatAudio0927 === 'function') combatAudio0927(e, 'bossWeaponCharge', 0.25);
    VD14.stat.beams++;
  }

  function firePlasmaOrb(e, V, d) {
    if (VD14.orbs.length >= 8) {
      firePhotonCannon(e, V, d);
      return;
    }
    const a = aimLead(e, 155, d.lead * 0.5);
    const spd = 148 * d.spd;
    const O = {
      owner: e,
      x: e.x,
      y: e.y + 12,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      t: 0,
      fuse: Math.max(1.15, 1.85 - (d.rate - 0.6) * 0.45),
      r: 14,
      stage: V.stage,
      split: d.split,
      dead: false,
    };
    VD14.orbs.push(O);
    addMuzzle(e.x, e.y + 12, V.stage === 8 ? '#ff55dd' : '#33eeff');
    if (typeof combatAudio0927 === 'function') combatAudio0927(e, 'combatOrb0927', 0.18);
    VD14.stat.plasmas++;
  }

  function fireSpinnerCross(e, V, d) {
    const arms = 4;
    const sk = V.stage === 9 ? S9_HYDRO_SKINS[e.type] : null;
    V.spinA += 0.55;
    for (let i = 0; i < arms; i++) {
      const a = V.spinA + (i * TAU) / arms;
      const q = spawnShot(e, e.x, e.y, a, 195, 's9needle', { tint: V.stage === 8 ? '#ff44aa' : '#38f2ff' });
      if (sk && q) q._vd14Proj = i % 2 === 0 ? sk.proj : 'dart';
    }
    addMuzzle(e.x, e.y, V.stage === 8 ? '#ff44aa' : '#38f2ff', e);
    if (typeof enemyShotSfx === 'function') enemyShotSfx('laser');
    VD14.stat.lasers++;
  }

  function segmentHitPlayer(x1, y1, x2, y2, halfW) {
    if (!player || player.dead || player.out || player.invuln > 0) return false;
    const dx = x2 - x1, dy = y2 - y1, len2 = dx * dx + dy * dy;
    const u = len2 > 0 ? clamp(((player.x - x1) * dx + (player.y - y1) * dy) / len2, 0, 1) : 0;
    const px = x1 + u * dx, py = y1 + u * dy;
    return Math.hypot(player.x - px, player.y - py) <= halfW + 5;
  }

  function startJellyTwinWaterBeams(e, V, d) {
    // Modular Water-Blue Jelly-Brain: fires TWIN Water Laser Beams directly from both water cannons while spinning 360° across the screen!
    const warn = Math.max(0.55, 0.80 + d.warnAdd);
    const fireDur = 1.65;
    V.jellySpinDir = -V.jellySpinDir;
    const sweepRate = V.jellySpinDir * (1.75 + (d.rate - 0.6) * 0.65);
    V.beams = [];
    for (const bx of [-14, 14]) {
      const B = {
        owner: e,
        localX: bx,
        localY: 78,
        x: e.x + bx,
        y: e.y + 78,
        angle: Math.PI / 2 + (V.hullAngle || 0),
        sweep: sweepRate,
        t: 0,
        warn,
        fire: fireDur,
        width: Math.max(16, d.beamW * 0.92),
        stage: 9,
        waterBeam: true,
        dead: false,
      };
      V.beams.push(B);
      VD14.beams.push(B);
    }
    V.beam = V.beams[0];
    if (typeof combatAudio0927 === 'function') combatAudio0927(e, 'bossWeaponCharge', 0.22);
    VD14.stat.beams += 2;
  }

  function tickBeams(dt) {
    for (const B of VD14.beams) {
      if (B.dead) continue;
      if (!B.owner || B.owner.dead || B.owner._dyingT != null) { B.dead = true; continue; }
      B.t += dt;
      if (B.waterBeam && B.owner._vd14) {
        const V = B.owner._vd14;
        if (B.t >= B.warn && B.t < B.warn + B.fire) {
          if (B === V.beams[0]) V.hullAngle = (V.hullAngle || 0) + B.sweep * dt;
        }
        const ha = V.hullAngle || 0, c = Math.cos(ha), s = Math.sin(ha);
        B.x = B.owner.x + B.localX * c - B.localY * s;
        B.y = B.owner.y + B.localX * s + B.localY * c;
        B.angle = Math.PI / 2 + ha;
      } else {
        B.x = B.owner.x;
        B.y = B.owner.y + 12;
      }
      if (B.t < B.warn) {
        if (typeof combatWarningTick === 'function') combatWarningTick(B.owner, 'vd14-beam', B.t, B.warn);
      } else if (B.t < B.warn + B.fire) {
        if (!B.fired) {
          B.fired = true;
          if (typeof combatAudio0927 === 'function') combatAudio0927(B.owner, 'bossfireTidalfusion', 0.16);
          if (B.waterBeam) addMuzzle(B.x, B.y, '#38d8ff', B.owner);
          shake = Math.max(shake, 2.5);
        }
        if (!B.waterBeam) B.angle += B.sweep * dt;
        const ex = B.x + Math.cos(B.angle) * 900, ey = B.y + Math.sin(B.angle) * 900;
        for (const seat of seatList()) withSeat(seat, () => {
          if (segmentHitPlayer(B.x, B.y, ex, ey, B.width * 0.45)) playerHit(B.waterBeam ? 'Water Laser Beam' : 'Alien Void Beam');
        });
      } else {
        B.dead = true;
        if (B.owner._vd14 && B.owner._vd14.beam === B) B.owner._vd14.beam = null;
      }
    }
    VD14.beams = VD14.beams.filter(B => !B.dead);
  }

  function tickOrbs(dt) {
    const left = camLeftX() - 40, right = camRightX() + 40;
    for (const O of VD14.orbs) {
      if (O.dead) continue;
      O.t += dt;
      // Gentle homing pull during first 0.7s like Descent's volatile plasma orbs
      if (O.t < 0.75 && player && !player.dead) {
        const want = Math.atan2(player.y - O.y, player.x - O.x);
        const cur = Math.atan2(O.vy, O.vx);
        let diff = want - cur;
        while (diff > Math.PI) diff -= TAU;
        while (diff < -Math.PI) diff += TAU;
        const spd = Math.hypot(O.vx, O.vy);
        const na = cur + clamp(diff, -1.35 * dt, 1.35 * dt);
        O.vx = Math.cos(na) * spd;
        O.vy = Math.sin(na) * spd;
      }
      O.x += O.vx * dt;
      O.y += O.vy * dt;
      for (const seat of seatList()) withSeat(seat, () => {
        if (!player.dead && !player.out && player.invuln <= 0 && Math.hypot(player.x - O.x, player.y - O.y) < O.r + 5) {
          O.dead = true;
          playerHit('Alien Plasma Orb');
        }
      });
      if (O.dead) continue;
      if (O.t >= O.fuse) {
        O.dead = true;
        if (O.split > 0 && O.y > viewTopY() + 20 && O.y < VH - 20) {
          const tint = O.stage === 8 ? '#ff44cc' : '#38f2ff';
          for (let i = 0; i < O.split; i++) {
            const a = (i * TAU) / O.split + O.t;
            spawnShot(O.owner, O.x, O.y, a, 210, 's9needle', { tint });
          }
          addMuzzle(O.x, O.y, tint);
          if (typeof explode === 'function') explode(O.x, O.y, 26, O.stage === 8 ? 'purple' : 'cyan');
          VD14.stat.splits++;
        }
      } else if (O.x < left || O.x > right || O.y < viewTopY() - 60 || O.y > VH + 60) {
        O.dead = true;
      }
    }
    VD14.orbs = VD14.orbs.filter(O => !O.dead);
  }

  function applyDroneFlight(e, V, d, dt, left, right, top) {
    const cx = (left + right) / 2, span = (right - left) * 0.44;
    const spdMul = Math.min(1.25, d.spd);
    if (V.role === 'kamikaze') {
      // Stage 9 Bioluminescent Manta Kamikaze Hunter: stalks, locks onto player, rotates nose, and dives straight at you!
      V.kamiT -= dt;
      if (V.kamiState === 'stalk') {
        e.x = clamp(e.x + clamp(((player ? player.x : cx) - e.x), -110 * dt, 110 * dt), left, right);
        e.y = clamp(e.y + clamp((top + 75) - e.y, -90 * dt, 90 * dt), top, VH * 0.42);
        if (player && !player.dead) {
          const wantA = Math.atan2(player.y - e.y, player.x - e.x) - Math.PI / 2;
          V.hullAngle = lerp(V.hullAngle || 0, wantA, Math.min(1, dt * 8));
        }
        if (V.kamiT <= 0) {
          V.kamiState = 'lock';
          V.kamiT = Math.max(0.32, 0.52 + d.warnAdd * 0.5);
          if (typeof combatAudio0927 === 'function') combatAudio0927(e, 'bossWeaponCharge', 0.25);
        }
      } else if (V.kamiState === 'lock') {
        if (player && !player.dead) {
          const a = Math.atan2(player.y - e.y, player.x - e.x);
          V.hullAngle = a - Math.PI / 2;
          const diveSpd = (430 + (d.rate - 0.6) * 140);
          V.kamiVx = Math.cos(a) * diveSpd;
          V.kamiVy = Math.sin(a) * diveSpd;
        }
        if (V.kamiT <= 0) {
          V.kamiState = 'dive';
          if (typeof combatAudio0927 === 'function') combatAudio0927(e, 'jetDash', 0.2);
        }
      } else {
        e.x += V.kamiVx * dt;
        e.y += V.kamiVy * dt;
        if (e.y > VH + 45 || e.x < left - 90 || e.x > right + 90) {
          if (e.y > VH - 20) {
            for (let k = 0; k < 6; k++) {
              const q = spawnShot(e, clamp(e.x, left, right), VH - 26, -Math.PI * 0.85 + k * (Math.PI * 0.7 / 5), 215, 's9needle', { tint: '#38f2ff' });
              if (q) q._vd14Proj = 'dart';
            }
          }
          e.dead = true;
        }
      }
      return;
    }
    if (V.role === 'jellybeam') {
      // Modular Water-Blue Jelly-Brain: hovers smoothly across the screen while rotating & sweeping twin water laser beams!
      V.orbitPhase += dt * (0.95 * spdMul);
      const tx = cx + Math.sin(V.orbitPhase) * (span * 0.88);
      const ty = V.hoverY + Math.cos(V.orbitPhase * 1.6) * 26;
      e.x = clamp(e.x + clamp(tx - e.x, -115 * dt, 115 * dt), left + 26, right - 26);
      e.y = clamp(e.y + clamp(ty - e.y, -55 * dt, 55 * dt), top + 20, VH * 0.48);
      if (!V.beam) {
        V.hullAngle = (V.hullAngle || 0) + V.jellySpinDir * 0.55 * dt;
      }
      return;
    }
    if (V.role === 'laser') {
      // Z-Zigzag + Pause-Lock (Descent Class-1 Driller): darts diagonally to a perch, halts dead to fire, then snaps away!
      V.zigT -= dt;
      if (V.zigT <= 0 || !V.zigTarget) {
        if (V.zigState === 'dart') {
          V.zigState = 'lock';
          V.zigT = 0.42;
        } else {
          V.zigState = 'dart';
          V.zigT = 0.85 + Math.random() * 0.45;
          const opp = e.x < cx ? lerp(cx + 25, right - 10, Math.random()) : lerp(left + 10, cx - 25, Math.random());
          V.zigTarget = { x: clamp(opp, left, right), y: clamp(top + 70 + Math.random() * 130, top + 40, VH * 0.54) };
        }
      }
      if (V.zigState === 'dart' && V.zigTarget) {
        const dx = V.zigTarget.x - e.x, dy = V.zigTarget.y - e.y, dist = Math.max(1, Math.hypot(dx, dy));
        const sp = Math.min(210 * spdMul, dist * 4.5);
        e.x = clamp(e.x + (dx / dist) * sp * dt, left, right);
        e.y = clamp(e.y + (dy / dist) * sp * 0.65 * dt, top, VH * 0.58);
      }
    } else if (V.role === 'photon') {
      // Elliptical Orbit-Swoop (Descent Stalker): glides in wide figure-8 / oval arcs!
      V.orbitPhase += dt * (1.45 * spdMul);
      const tx = cx + Math.sin(V.orbitPhase) * span;
      const ty = V.hoverY + Math.sin(V.orbitPhase * 2) * 44;
      e.x = clamp(e.x + clamp(tx - e.x, -155 * dt, 155 * dt), left, right);
      e.y = clamp(e.y + clamp(ty - e.y, -95 * dt, 95 * dt), top, VH * 0.60);
    } else if (V.role === 'beam') {
      // Stepped Anchor-Slide (Descent Fusion Drone): glides cleanly to an open lane, holds steady, then shifts!
      V.strafeT -= dt;
      if (V.strafeT <= 0) {
        V.strafeT = 2.1 + Math.random() * 1.0;
        V.anchorX = clamp(left + Math.random() * (right - left), left + 16, right - 16);
      }
      e.x = clamp(e.x + clamp(V.anchorX - e.x, -110 * dt, 110 * dt), left, right);
      e.y = clamp(e.y + clamp(V.hoverY - e.y, -65 * dt, 65 * dt), top, VH * 0.48);
    } else if (V.role === 'plasma') {
      // Predatory Mirror-Hover (Descent Hulk): mirrors opposite side of player at high altitude!
      const pRef = (player && !player.dead) ? player.x : cx;
      const mirrorX = clamp(cx - (pRef - cx) * 0.72, left + 18, right - 18);
      e.x = clamp(e.x + clamp(mirrorX - e.x, -85 * dt, 85 * dt), left, right);
      e.y = clamp(e.y + clamp(V.hoverY - e.y, -55 * dt, 55 * dt), top, VH * 0.44);
    } else {
      // Pendulum Arc Sweep (Vortex Spinner): wide semicircular sweep across upper sky!
      V.orbitPhase += dt * (1.1 * spdMul);
      const tx = cx + Math.sin(V.orbitPhase) * (span * 0.92);
      const ty = V.hoverY + Math.cos(V.orbitPhase) * 32;
      e.x = clamp(e.x + clamp(tx - e.x, -125 * dt, 125 * dt), left, right);
      e.y = clamp(e.y + clamp(ty - e.y, -70 * dt, 70 * dt), top, VH * 0.52);
    }
  }

  function applyAntiStacking(activeDrones, dt, left, right, top) {
    // Pairwise boids separation so Stage 8 & 9 enemies NEVER layer or stack on top of each other!
    for (let i = 0; i < activeDrones.length; i++) {
      const a = activeDrones[i];
      for (let j = i + 1; j < activeDrones.length; j++) {
        const b = activeDrones[j];
        const dx = a.x - b.x, dy = a.y - b.y;
        const dist = Math.hypot(dx, dy);
        const minDist = Math.max(76, ((a.w || 48) + (b.w || 48)) * 0.58 + 28);
        if (dist < minDist) {
          const nx = dist > 0.5 ? dx / dist : (i % 2 ? 1 : -1);
          const ny = dist > 0.5 ? dy / dist : (i % 2 ? -0.4 : 0.4);
          const push = (minDist - dist) * Math.min(1, dt * 6.5) * 0.55;
          a.x = clamp(a.x + nx * push, left, right);
          b.x = clamp(b.x - nx * push, left, right);
          a.y = clamp(a.y + ny * push * 0.65, top, VH * 0.64);
          b.y = clamp(b.y - ny * push * 0.65, top, VH * 0.64);
        }
      }
    }
  }

  function tickDrones(dt) {
    if (!isActiveStage()) {
      if (VD14.beams.length || VD14.orbs.length) { VD14.beams = []; VD14.orbs = []; }
      return;
    }
    VD14.volleyCd = Math.max(0, (VD14.volleyCd || 0) - dt);
    const d = VD14.diffCfg();
    const left = camLeftX() + 42, right = camRightX() - 42, top = viewTopY() + 44;
    const onScreenDrones = [];

    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!eligible(e)) continue;
      const V = initDrone(e);
      V.age += dt;
      V.jukeCd = Math.max(0, V.jukeCd - dt);

      // Silence legacy Stage 9 dark crackly orb spam on our custom hydro fleet so ONLY clean water weapons fire!
      if (run.stage === 9 && S9_HYDRO_SKINS[e.type]) {
        e.shoots = false;
        e.fireCd = 999;
        e._s9Cd = 999;
        if (e._s911) { e._s911.fired = []; e._s911.cd = 999; }
      }

      const onScreen = e.x >= left - 24 && e.x <= right + 24 && e.y >= top - 16 && e.y <= VH * 0.72;
      if (!onScreen && V.role !== 'kamikaze') continue;
      if (onScreen && V.role !== 'kamikaze') onScreenDrones.push(e);

      // 1. Reactive Descent bullet-dodging sidestep OR curved banking flight pattern
      const prevX = e.x;
      if (V.role !== 'kamikaze' && V.role !== 'jellybeam') tryDescentJuke(e, V, d);
      if (V.jukeT > 0) {
        V.jukeT -= dt;
        e.x = clamp(e.x + V.jukeVx * dt, left, right);
      } else if (!V.beam || V.role === 'jellybeam') {
        applyDroneFlight(e, V, d, dt, left, right, top);
      }
      // Track smoothed lateral velocity for 5-frame banking + smooth turn-into-bank tilt!
      const instVx = (e.x - prevX) / Math.max(0.008, dt);
      V.vx = lerp(V.vx || 0, instVx, Math.min(1, dt * 8));
      if (V.role !== 'kamikaze' && V.role !== 'jellybeam') {
        V.hullAngle = lerp(V.hullAngle || 0, clamp(-V.vx / 480, -0.24, 0.24), Math.min(1, dt * 8));
      }
      if (V.role === 'kamikaze') continue;

      // 2. Continue active telegraph FOV warning before releasing shots!
      if (V.warnDur > 0) {
        V.warnT += dt;
        if (typeof combatWarningTick === 'function') combatWarningTick(e, 'vd14-fov-' + V.warnKind, V.warnT, V.warnDur);
        if (V.warnT >= V.warnDur) {
          const wk = V.warnKind;
          V.warnDur = 0; V.warnT = 0; V.warnKind = null;
          if (wk === 'heavygun') {
            V.burstAim = V.warnAim;
            V.burstLeft = d.rate >= 1.0 ? 5 : 4;
            V.burstT = 0;
          } else if (wk === 'laser') {
            V.burstAim = V.warnAim;
            V.burstLeft = 1;
            V.burstT = 0;
          } else if (wk === 'photon') {
            firePhotonCannon(e, V, d);
          }
        }
        continue;
      }

      // 3. Continue active multi-round burst (heavy water machine gun or twin lasers)
      if (V.burstLeft > 0) {
        V.burstT -= dt;
        if (V.burstT <= 0) {
          V.burstLeft--;
          if (V.role === 'heavygun') {
            V.burstT = 0.13;
            fireHeavyWaterGun(e, V, d);
          } else {
            V.burstT = 0.18;
            fireLaserBurst(e, V, d);
          }
        }
        continue;
      }

      // 4. Weapon cycle gated by global volley slot + crisp FOV telegraph before firing!
      if (V.beam) continue;
      V.cd -= dt;
      if (V.cd <= 0 && VD14.volleyCd <= 0) {
        VD14.volleyCd = d.volleyGap || 0.22;
        if (V.role === 'jellybeam') {
          startJellyTwinWaterBeams(e, V, d);
          V.cd = (4.6 + Math.random() * 0.8) / d.rate;
        } else if (V.role === 'heavygun') {
          V.warnKind = 'heavygun';
          V.warnT = 0;
          V.warnDur = Math.max(0.55, 0.68 + d.warnAdd * 0.6);
          V.warnAim = aimLead(e, 355, d.lead * 0.55);
          V.cd = (2.85 + Math.random() * 0.65) / d.rate;
        } else if (V.role === 'laser') {
          V.warnKind = 'laser';
          V.warnT = 0;
          V.warnDur = Math.max(0.45, 0.56 + d.warnAdd * 0.5);
          V.warnAim = aimLead(e, 315, d.lead * 0.55);
          V.cd = (2.45 + Math.random() * 0.65) / d.rate;
        } else if (V.role === 'photon') {
          V.warnKind = 'photon';
          V.warnT = 0;
          V.warnDur = Math.max(0.48, 0.58 + d.warnAdd * 0.5);
          V.warnAim = aimLead(e, 270, d.lead * 0.5);
          V.cd = (2.65 + Math.random() * 0.65) / d.rate;
        } else if (V.role === 'beam') {
          startVoidBeam(e, V, d);
          V.cd = (4.35 + Math.random() * 0.85) / d.rate;
        } else if (V.role === 'plasma') {
          firePlasmaOrb(e, V, d);
          V.cd = (3.35 + Math.random() * 0.75) / d.rate;
        } else {
          fireSpinnerCross(e, V, d);
          V.cd = (2.85 + Math.random() * 0.65) / d.rate;
        }
      }
    }

    if (onScreenDrones.length > 1) applyAntiStacking(onScreenDrones, dt, left, right, top);
    if (run.stage === 9) {
      for (let i = 0; i < eBullets.length; i++) {
        const q = eBullets[i];
        if (!q || q.dead || q._vd14 || q._ts58Owner || q._cb112Roller || q._cb112Wave) continue;
        const own = q._s911Owner || q.owner;
        if (own && S9_HYDRO_SKINS[own.type]) q.dead = true;
      }
    }
    tickBeams(dt);
    tickOrbs(dt);
    for (const f of VD14.flashes) f.t += dt;
    VD14.flashes = VD14.flashes.filter(f => f.t < f.life);
    for (const m of VD14.muzzles) m.t += dt;
    VD14.muzzles = VD14.muzzles.filter(m => m.t < m.life && m.owner && !m.owner.dead);
  }

  function drawDescentFX() {
    if (!isActiveStage()) return;
    if (!VD14.beams.length && !VD14.orbs.length && !VD14.flashes.length) return;

    ctx.save();
    // Apply world camera offset if drawWorld has already restored it
    if (typeof camX === 'number' && camX) ctx.translate(-camX, 0);
    // 1. Telegraphed & Firing Void Beams
    for (const B of VD14.beams) {
      const ex = B.x + Math.cos(B.angle) * 900, ey = B.y + Math.sin(B.angle) * 900;
      if (B.t < B.warn) {
        const prog = clamp(B.t / B.warn, 0, 1);
        if (typeof combatWarningDraw === 'function') {
          combatWarningDraw(B.owner, { x: B.x, y: B.y, ex, ey, width: Math.max(14, B.width), progress: prog, fieldOnly: true });
        }
        // Bright lock-on emitter core at drone nose
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = B.stage === 8 ? `rgba(255,60,180,${(0.4 + prog * 0.6).toFixed(2)})` : `rgba(60,240,255,${(0.4 + prog * 0.6).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(B.x, B.y, 4 + prog * 9, 0, TAU);
        ctx.fill();
      } else {
        const u = clamp((B.t - B.warn) / B.fire, 0, 1);
        const fade = u > 0.75 ? (1 - u) / 0.25 : 1;
        const pulse = 0.88 + 0.18 * Math.sin(B.t * 48);
        const w = B.width * pulse * fade;
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'round';
        // Outer aura
        ctx.strokeStyle = B.stage === 8 ? `rgba(220,30,190,${(0.55 * fade).toFixed(2)})` : `rgba(30,190,255,${(0.55 * fade).toFixed(2)})`;
        ctx.lineWidth = w * 1.6;
        ctx.beginPath(); ctx.moveTo(B.x, B.y); ctx.lineTo(ex, ey); ctx.stroke();
        // Mid plasma sheath
        ctx.strokeStyle = B.stage === 8 ? `rgba(255,110,220,${(0.85 * fade).toFixed(2)})` : `rgba(110,245,255,${(0.85 * fade).toFixed(2)})`;
        ctx.lineWidth = w * 0.85;
        ctx.beginPath(); ctx.moveTo(B.x, B.y); ctx.lineTo(ex, ey); ctx.stroke();
        // White-hot piercing core
        ctx.strokeStyle = `rgba(255,255,255,${(0.95 * fade).toFixed(2)})`;
        ctx.lineWidth = Math.max(2, w * 0.35);
        ctx.beginPath(); ctx.moveTo(B.x, B.y); ctx.lineTo(ex, ey); ctx.stroke();
        // Muzzle flare
        ctx.fillStyle = `rgba(255,255,255,${(0.9 * fade).toFixed(2)})`;
        ctx.beginPath(); ctx.arc(B.x, B.y, w * 0.65, 0, TAU); ctx.fill();
      }
    }

    // 2. Volatile Splitting Plasma Orbs (rendered with real 16-bit pixel-art orb sprites + pulsing core, no flat HTML circles!)
    for (const O of VD14.orbs) {
      const urg = clamp(O.t / O.fuse, 0, 1);
      const drawn = (O.stage === 9 && typeof er28Blit === 'function' && er28Blit('ts58_roller', Math.floor(O.t * 24) % 16, O.x, O.y));
      if (!drawn) {
        const im = typeof XART !== 'undefined' ? (XART.get('proj_s9warp') || XART.get('proj_plasma') || XART.get('proj_orb')) : null;
        if (im && im.complete && im.naturalWidth) {
          const sz = Math.round(O.r * (2.2 + Math.sin(O.t * 20) * 0.25));
          ctx.drawImage(im, Math.round(O.x - sz / 2), Math.round(O.y - sz / 2), sz, sz);
        } else {
          // Crisp pixelated 16-bit diamond fallback (no smooth HTML arcs)
          const s = Math.round(O.r * (0.9 + urg * 0.35));
          ctx.save(); ctx.translate(Math.round(O.x), Math.round(O.y)); ctx.rotate(O.t * 4);
          ctx.fillStyle = O.stage === 8 ? '#c832ff' : '#1ec8ff';
          ctx.fillRect(-s, -s, s * 2, s * 2);
          ctx.fillStyle = urg > 0.72 ? '#ffffaa' : '#ffffff';
          ctx.fillRect(-Math.round(s * 0.5), -Math.round(s * 0.5), s, s);
          ctx.restore();
        }
      }
    }

    // 3. Alien Muzzle / Thruster Flashes
    for (const f of VD14.flashes) {
      const a = 1 - f.t / f.life;
      ctx.globalAlpha = a * 0.85;
      ctx.fillStyle = f.color;
      ctx.beginPath(); ctx.arc(f.x, f.y, 12 * a + 4, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(f.x, f.y, 5 * a + 2, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  // Hook into updatePlay, drawWorld, and beginStage cleanly
  const baseUpdate = updatePlay;
  updatePlay = function(dt) {
    const r = baseUpdate.apply(this, arguments);
    try { tickDrones(typeof dt === 'number' && isFinite(dt) ? Math.min(dt, 0.05) : 1 / 60); } catch (_e) {}
    return r;
  };

  const baseDraw = drawWorld;
  drawWorld = function() {
    const r = baseDraw.apply(this, arguments);
    try { drawDescentFX(); } catch (_e) {}
    return r;
  };

  const baseBegin = beginStage;
  beginStage = function() {
    VD14.beams = [];
    VD14.orbs = [];
    VD14.flashes = [];
    VD14.muzzles = [];
    return baseBegin.apply(this, arguments);
  };

  // Preload Stage 9 new hydro sprites & projectiles
  if (typeof stageLoadBegin === 'function') {
    const baseLoad = stageLoadBegin;
    stageLoadBegin = function(n, keys) {
      return baseLoad.call(this, n, n === 9 ? [...(keys || []), ...S9_HYDRO_LOAD_KEYS] : keys);
    };
  }

  // Render our palette-swapped animated Stage 9 hydro ships/drones + Modular Whipping-Tentacle Water-Blue Jelly-Brain!
  const JELLY_TENT_SOCKETS = [
    { side: 'L', idx: 0, sx: -22, sy: -58, phase: 0.0,  amp: 0.26 },
    { side: 'L', idx: 1, sx: -42, sy: -46, phase: 1.1,  amp: 0.30 },
    { side: 'L', idx: 2, sx: -52, sy: -26, phase: 2.2,  amp: 0.34 },
    { side: 'R', idx: 0, sx:  22, sy: -58, phase: 0.4,  amp: -0.26 },
    { side: 'R', idx: 1, sx:  42, sy: -46, phase: 1.5,  amp: -0.30 },
    { side: 'R', idx: 2, sx:  52, sy: -26, phase: 2.6,  amp: -0.34 },
  ];
  if (typeof drawEnemy === 'function') {
    const baseDrawEnemy = drawEnemy;
    drawEnemy = function(e) {
      if (run && run.stage === 9 && e && !e.dead && e._dyingT == null && !e._ts58 && !e._cb112 && S9_HYDRO_SKINS[e.type]) {
        const sk = S9_HYDRO_SKINS[e.type];
        const hit = e.flash > 0;
        const im = typeof XART !== 'undefined' ? XART.get(hit ? sk.key + '_hit' : sk.key) : null;
        if (im && im.complete && im.naturalWidth) {
          const t = (efxClock || 0) + (e._et || 0);
          const ha = e._vd14?.hullAngle || 0;
          const V = e._vd14;
          // Draw pixel-locked warning FOV cones in the exact same world transform as the ship!
          if (V && V.warnDur > 0 && typeof combatWarningDraw === 'function') {
            const prog = clamp(V.warnT / V.warnDur, 0, 1), a = V.warnAim, len = 760;
            if (V.warnKind === 'heavygun' && sk.barrels.length >= 2) {
              for (const [bx, by] of sk.barrels) {
                combatWarningDraw(e, { x: e.x + bx, y: e.y + by, ex: e.x + bx + Math.cos(a) * len, ey: e.y + by + Math.sin(a) * len, width: 22, progress: prog, fieldOnly: true });
              }
            } else {
              const w = V.warnKind === 'photon' ? 42 : 28;
              combatWarningDraw(e, { x: e.x, y: e.y + 22, ex: e.x + Math.cos(a) * len, ey: e.y + 22 + Math.sin(a) * len, width: w, progress: prog, fieldOnly: true });
            }
          }
          ctx.save();
          ctx.translate(Math.round(e.x), Math.round(e.y));
          if (sk.modularJelly) {
            if (Math.abs(ha) > 0.005) ctx.rotate(ha);
            const firing = !!(e._vd14?.beam) || VD14.muzzles.some(m => m.owner === e);
            const whipMul = firing ? 1.65 : 1.0;
            const recoilY = firing ? -4 : 0;
            for (const ts of JELLY_TENT_SOCKETS) {
              const tk = 's9h_jt_' + ts.side + ts.idx + (hit ? '_hit' : '');
              const tim = XART.get(tk);
              if (!tim || !tim.complete || !tim.naturalWidth) continue;
              const whip = (Math.sin(t * 4.5 * whipMul + ts.phase) * ts.amp + Math.sin(t * 9.3 + ts.phase * 1.7) * (ts.amp * 0.32)) * whipMul;
              ctx.save();
              ctx.translate(ts.sx, ts.sy + recoilY * 0.5);
              ctx.rotate(whip);
              const dx = ts.side === 'L' ? -tim.width + 8 : -8;
              const dy = -tim.height + 8;
              ctx.drawImage(tim, dx, dy);
              ctx.restore();
            }
            ctx.translate(0, recoilY);
          } else if (sk.spin) {
            ctx.rotate(t * 2.8);
          } else if (Math.abs(ha) > 0.005) {
            ctx.rotate(ha);
          }
          const bankRow = sk.banked ? clamp(Math.round((e._vd14?.vx || 0) / 55) + 2, 0, 4) : 0;
          if (hit) {
            if (sk.banked && im.height >= sk.h * 5) {
              ctx.drawImage(im, 0, bankRow * sk.h, sk.w, sk.h, -sk.w / 2, -sk.h / 2, sk.w, sk.h);
            } else {
              ctx.drawImage(im, -sk.w / 2, -sk.h / 2, sk.w, sk.h);
            }
          } else {
            const f = Math.floor(t * 14) % 4;
            const sy = (sk.banked && im.height >= sk.h * 5) ? bankRow * sk.h : 0;
            ctx.drawImage(im, f * sk.w, sy, sk.w, sk.h, -sk.w / 2, -sk.h / 2, sk.w, sk.h);
          }
          // Draw barrel-locked 16-bit cyan muzzle flashes in exact ship local space!
          if (typeof er28Blit === 'function') {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            for (const m of VD14.muzzles) {
              if (m.owner !== e) continue;
              const mf = Math.min(3, Math.floor((m.t / m.life) * 4));
              er28Blit('ts58_jet_muzzle', mf, m.bx, m.by);
            }
            ctx.restore();
          }
          ctx.restore();
          return true;
        }
      }
      return baseDrawEnemy.apply(this, arguments);
    };
  }

  // Render our 4 crisp new 16-bit Stage 9 hydro projectiles + replace any legacy Stage 9 dark crackly balls with bright water orbs!
  if (typeof drawCombatFinalProjectile === 'function') {
    const baseDrawProj = drawCombatFinalProjectile;
    drawCombatFinalProjectile = function(q) {
      if (q && q._vd14Proj && S9_HYDRO_PROJS[q._vd14Proj]) {
        const pr = S9_HYDRO_PROJS[q._vd14Proj];
        const im = typeof XART !== 'undefined' ? XART.get(pr.key) : null;
        if (im && im.complete && im.naturalWidth) {
          ctx.save();
          ctx.translate(Math.round(q.x), Math.round(q.y));
          if (pr.spin) ctx.rotate((efxClock || 0) * 14);
          else ctx.rotate(Math.atan2(q.vy || 1, q.vx || 0) - Math.PI / 2);
          ctx.drawImage(im, -pr.w / 2, -pr.h / 2, pr.w, pr.h);
          ctx.restore();
          return true;
        }
      }
      if (run && run.stage === 9 && q && !q._ts58Owner && !q._cb112Roller && !q._cb112Wave && (q.kind === 'photon' || q.kind === 'riftshot' || q.kind === 's9orb' || q.kind === 's9pair' || q.kind === 's9warp' || q._bf22Form === 'orb') && typeof er28Blit === 'function') {
        er28Blit('ts58_roller', Math.floor((efxClock || 0) * 26) % 16, q.x, q.y);
        return true;
      }
      return baseDrawProj.apply(this, arguments);
    };
  }

  window.VD14 = VD14;
})();
