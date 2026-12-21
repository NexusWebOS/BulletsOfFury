'use strict';
/* ============================================================================
   STAGE 6 BOSS DIRECTOR'S-CUT: WARHIVE HARRIER & NIGHTWING (GIANT BLUE WIND JET)
   File: assets/stage6_harrier_nightwing_1220.js
   Scope: STRICTLY Stage 6 Warhive Harrier (_carrier17 / _hc32 / _s6CarrierFall)
          and Nightwing Wind Jet (_whv.ace / NW28 / NF29 / NW30 / NW32).
          Zero side effects on Stages 1-5, 7-9, Razorwake, Thunderhead, or
          regular Stage 6 waves.

   Upgrades:
   1. WARHIVE HARRIER:
      - Eliminates blinding 100%-opaque solid-white silhouette flash on the
        exposed burning hull (hc32HeatFrame frame 16) and all 10 modular parts;
        keeps the red-hot burning hull + metallic armor crisp with soft 0.34
        translucent hit rim overlays (0.60 fiery red for Fire weapon).
      - Zero-Gen living pixel-glow: warm amber/red bridge, vent, laser-pod,
        and rocket-tube breathing lights + circular laser muzzle charge flares
        anchored cleanly to HC32_LASER_SOCKETS tips.
      - Missile Racks (rackL, rackR) upgraded from flat FOV lines to pulsing
        targeting RETINAS with lock-on beep SFX, fiery pod glow & launch sparks.
      - Smooth escort scale-out (0.38 -> 1.0) + bright hangar bay launch flash.
      - Commanding lateral gunship patrol (±56px) and tighter mid-fight pacing
        (C.flight extended 13s -> 24s so Harrier doesn't repeatedly vanish).
   2. NIGHTWING (GIANT BLUE WIND JET):
      - Eliminates blinding 100%-opaque solid-white silhouette blobs on every
        hit (nw28DrawBody draws full crisp blue/teal armor + twin guns + wind
        aura first, then blends the exact _hit frame at soft 0.30 alpha!).
      - Active banking & strafing during dual wing-gun salvos (NEVER freezes
        dead-still in mid-air!) + aerodynamic jet-wash rumble and swirling
        alternating Gale Cyclone gusts during Wind Charge/Fire.
      - Re-enables 3rd signature attack: Retina-Locked Supersonic Curving
        Wind-Seeker Missiles (shootable!) with electric-cyan exhaust sparks.
      - Aerodynamic twin wingtip contrails, Zero-Gen teal cockpit/intake glow
        (shifting to electric-cyan TEMPEST OVERDRIVE below 50% HP!), and crisp
        two-phase boss HP pacing across Normal / Hard / Furious.
   ============================================================================ */
(function() {
  if (typeof window === 'undefined' || window.__BOF_HARRIER_NIGHTWING_1220) return;

  const S6HN = {
    clock: 0,
    retinas: [],
    contrails: [],
    windStreaks: [],
    bayFlash: 0,
    stats: {
      harrierRetinaLocks: 0,
      harrierBayFlashes: 0,
      escortBlackSpawns: 0,
      escortTealSpawns: 0,
      escortJukes: 0,
      escortMissiles: 0,
      escortDives: 0,
      aceSoftFlashes: 0,
      aceStrafeTicks: 0,
      aceWindSweeps: 0,
      aceRetinaMissiles: 0,
      aceOverdriveTriggered: false,
    },
    base: {
      load: typeof stageLoadBegin === 'function' ? stageLoadBegin : null,
      begin: typeof beginStage === 'function' ? beginStage : null,
      warhiveInit: typeof warhiveInit === 'function' ? warhiveInit : null,
      warhiveTick: typeof warhiveTick === 'function' ? warhiveTick : null,
      roster17Draw: typeof roster17Draw === 'function' ? roster17Draw : null,
      roster17Weapon: typeof roster17Weapon === 'function' ? roster17Weapon : null,
      whvLaunchJet: typeof whvLaunchJet === 'function' ? whvLaunchJet : null,
      hivewingTick: typeof hivewingTick === 'function' ? hivewingTick : null,
      hc32HeatFrame: typeof hc32HeatFrame === 'function' ? hc32HeatFrame : null,
      whvAceSpawn: typeof whvAceSpawn === 'function' ? whvAceSpawn : null,
      whvAceTick: typeof whvAceTick === 'function' ? whvAceTick : null,
      nw28DrawBody: typeof nw28DrawBody === 'function' ? nw28DrawBody : null,
      whvDrawAce: typeof whvDrawAce === 'function' ? whvDrawAce : null,
      nw30Shoot: typeof nw30Shoot === 'function' ? nw30Shoot : null,
      drawEnemy: typeof drawEnemy === 'function' ? drawEnemy : null,
      drawBullets: typeof drawBullets === 'function' ? drawBullets : null,
      combatWarningDraw: typeof combatWarningDraw === 'function' ? combatWarningDraw : null,
    }
  };

  function isS6() {
    return typeof run !== 'undefined' && run && run.stage === 6 && !run._gp4StageX;
  }
  function isHarrier(b) {
    return isS6() && !!b && !!(b._carrier17 || b._s6CarrierFall);
  }
  function isNightwing(b) {
    return isS6() && !!b && !b._gp4Host && !!b._whv?.ace;
  }
  function rankIdx() {
    if (typeof diffKey === 'undefined') return 2;
    return diffKey === 'easy' ? 0 : diffKey === 'normal' ? 1 : diffKey === 'hard' ? 2 : diffKey === 'furious' ? 3 : 4;
  }
  function isFireHit(b) {
    const col = typeof hitFlashColor === 'function' ? hitFlashColor(b) : '#ffffff';
    return !!(col && /ff[345]/i.test(col));
  }

  const ESCORT_TB_KEY = 's6hn_escort_tb';
  const ESCORT_TB_GLOW_KEY = 's6hn_escort_tb_glow';
  if (typeof XART !== 'undefined' && XART._src) {
    XART._src[ESCORT_TB_KEY] = 'assets/game/levels/stage_06/hq_overhaul/harrier_escort_teal_black.webp';
    XART._src[ESCORT_TB_GLOW_KEY] = 'assets/game/levels/stage_06/hq_overhaul/harrier_escort_teal_black_glow.webp';
  }

  const ESCORT_ART_KEYS = [
    ESCORT_TB_KEY, ESCORT_TB_GLOW_KEY,
    's611_fighter_teal', 's611_fighter_teal_glow',
    's611_thruster', 's611_muzzle'
  ];

  if (S6HN.base.load) {
    stageLoadBegin = function(n, keys) {
      if (n === 6) {
        try { if (typeof bossBarWarm === 'function') bossBarWarm(6); } catch (_e) {}
        try {
          if (typeof XART !== 'undefined' && XART.rdy) {
            const pk = typeof _pilotKey === 'function' ? _pilotKey() : (run?.pilot || 'axel');
            XART.rdy('ship_' + pk);
            XART.rdy('ship_' + pk + '_pv2');
            if (typeof stormArt !== 'undefined' && stormArt['storm-deck']) XART.rdy(stormArt['storm-deck'].key);
          }
        } catch (_e) {}
      }
      return S6HN.base.load.call(this, n, n === 6 ? [...(keys || []), ...ESCORT_ART_KEYS] : keys);
    };
  }

  if (S6HN.base.begin) {
    beginStage = function(n) {
      if (n === 6) {
        S6HN.clock = 0;
        S6HN.retinas.length = 0;
        S6HN.contrails.length = 0;
        S6HN.windStreaks.length = 0;
        S6HN.bayFlash = 0;
        S6HN.stats.harrierRetinaLocks = 0;
        S6HN.stats.harrierBayFlashes = 0;
        S6HN.stats.escortBlackSpawns = 0;
        S6HN.stats.escortTealSpawns = 0;
        S6HN.stats.escortJukes = 0;
        S6HN.stats.escortMissiles = 0;
        S6HN.stats.escortDives = 0;
        S6HN.stats.aceSoftFlashes = 0;
        S6HN.stats.aceStrafeTicks = 0;
        S6HN.stats.aceWindSweeps = 0;
        S6HN.stats.aceRetinaMissiles = 0;
        S6HN.stats.aceOverdriveTriggered = false;
      }
      return S6HN.base.begin.apply(this, arguments);
    };
  }

  // =========================================================================
  // 1. WARHIVE HARRIER — SOFT EXPOSED HULL FLASH, RETINA MISSILES, LIVING GLOW,
  //    COMMANDING GUNSHIP STRAFE & SMOOTH ESCORT BAY SCALE-OUT
  // =========================================================================

  // Never turn the entire 600px burning exposed Harrier hull into solid-white frame 16!
  // Always display the crisp red-hot burning hull (frames 12..15); we draw a soft translucent
  // hit-rim overlay inside roster17Draw instead.
  if (S6HN.base.hc32HeatFrame) {
    hc32HeatFrame = function(b) {
      if (!isHarrier(b)) return S6HN.base.hc32HeatFrame.apply(this, arguments);
      const S = b._hc32;
      if (!S?.exposed) return null;
      return Math.floor(S.t * 6) % 2 === 0 ? 12 + Math.floor(S.t * 16) % 4 : -1;
    };
  }

  if (S6HN.base.warhiveInit) {
    warhiveInit = function(b) {
      const r = S6HN.base.warhiveInit.apply(this, arguments);
      if (isHarrier(b) && b._carrier17) {
        // Spawn Warhive Harrier ABOVE the top edge so it flies DOWN SOUTH into combat!
        const topY = typeof viewTopY === 'function' ? viewTopY() : 0;
        b.y = topY - 260;
        b._carrier17.scale = 1.08;
        b._carrier17.flight = 24;
        if (typeof roster17Sync === 'function') roster17Sync(b);
      }
      return r;
    };
  }

  // =========================================================================
  // 1B. TEAL-EXTERIOR / BLACK-INTERIOR HARRIER ELITE ESCORT SQUADRON
  //     Uses custom 32-direction harrier_escort_teal_black.webp (vivid storm
  //     teal outer wings/trim + deep matte stealth black inner fuselage!).
  //     Even slots: Stealth Missile Ace (targeting retinas + curving missiles)
  //     Odd slots:  Twin-Cannon Sweeper Ace (S-dives + twin cannon salvos)
  //     True bay-launch curved breakout scaling 0.28->1.0, stays clear of
  //     Harrier's turrets, faces exact velocity vector, evasion jukes & glow!
  // =========================================================================
  function escortModelDef() {
    if (typeof S611_ART === 'undefined' || !S611_ART.models) return null;
    return S611_ART.models.fighter_teal || null;
  }
  function escortSocket(e, pt, head, span) {
    const a = head - Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
    const k = span / 144;
    const lx = (pt[0] - 64) * k, ly = (pt[1] - 64) * k;
    return { x: e.x + lx * c - ly * s, y: e.y + lx * s + ly * c, angle: head };
  }

  if (S6HN.base.whvLaunchJet) {
    whvLaunchJet = function(b) {
      const W = b?._whv;
      const before = W?.jets ? W.jets.length : 0;
      const r = S6HN.base.whvLaunchJet.apply(this, arguments);
      if (isHarrier(b) && W?.jets && W.jets.length > before) {
        const jet = W.jets[W.jets.length - 1];
        if (jet) {
          const slot = jet._hwSlot | 0;
          const isBlack = (slot % 2 === 0);
          const side = isBlack ? -1 : 1;
          const rank = rankIdx();
          const coop = (typeof coopActive === 'function' && coopActive()) ? 1.35 : 1.0;
          const hp = Math.round([36, 46, 58, 72, 84][rank] * coop);
          const door = typeof whvPartPos === 'function' ? whvPartPos(b, 'door') : { x: b.x, y: b.y + 40 };
          jet.x = door.x + side * 8;
          jet.y = door.y + 4;
          jet.hp = jet.maxhp = jet._maxhp = hp;
          jet.w = 56; jet.h = 58;
          jet._noHit = true;
          jet._er28Weave = null;
          jet._s6hnEscort = {
            kind: isBlack ? 'black' : 'teal',
            slot,
            side,
            owner: b,
            phase: 'bay_launch', // bay_launch -> flank_loop -> swoop_dive
            t: 0,
            age: 0,
            scale: 0.28,
            head: Math.PI / 2,
            startX: jet.x,
            startY: jet.y,
            fireCd: 1.0 + (slot % 3) * 0.35,
            diveCd: 3.4 + (slot % 3) * 1.1,
            jukeCd: 1.4,
            jukeT: 0,
            jukeDir: side,
            burstLeft: 0,
            burstGap: 0,
            tellT: 0,
            telling: false,
            muzT: 0,
            diveFrom: null,
            diveCtrl: null,
            diveTo: null,
            diveFired: false,
          };
          if (isBlack) S6HN.stats.escortBlackSpawns++;
          else S6HN.stats.escortTealSpawns++;
          S6HN.bayFlash = 0.42;
          S6HN.stats.harrierBayFlashes++;
          if (typeof XART !== 'undefined' && XART.rdy) {
            for (const k of ESCORT_ART_KEYS) XART.rdy(k);
          }
        }
      }
      return r;
    };
  }

  function tickHarrierEscort(e, dt) {
    const E = e._s6hnEscort;
    if (!E || e.dead || e._dyingT != null) return;
    const step = Math.min(0.05, Math.max(0, dt || 0));
    E.t += step;
    E.age += step;
    E.muzT = Math.max(0, E.muzT - step);
    E.jukeCd = Math.max(0, E.jukeCd - step);
    e._er28Weave = null; // keep ER28's flat yellow warning permanently suppressed!
    e._hwLaunch = e._hwPeel = e._hwD = e._fb2Tac = null;

    const L = (typeof camLeftX === 'function' ? camLeftX() : 0) + 46;
    const R = (typeof camRightX === 'function' ? camRightX() : 680) - 46;
    const mid = (L + R) * 0.5;
    const topY = typeof viewTopY === 'function' ? viewTopY() : 0;
    const vh = typeof VH === 'number' ? VH : 640;
    const rank = rankIdx();
    const tgt = (typeof targetShip === 'function' ? targetShip(e.x, e.y) : player) || { x: mid, y: vh - 80 };
    const b = E.owner;

    // If Harrier has transitioned to Nightwing or died, peel escorts smoothly off-screen
    if (!b || b.dead || !b._carrier17) {
      e.x += E.side * 280 * step;
      e.y -= 240 * step;
      E.head = Math.atan2(-240, E.side * 280);
      if (e.y < topY - 90 || e.x < L - 110 || e.x > R + 110) e.dead = true;
      return;
    }

    const oldX = e.x, oldY = e.y;
    const harrierFloor = Math.max(topY + 230, (b.y || 140) + 128);

    if (E.phase === 'bay_launch') {
      // Dramatic curved breakout SOUTH & OUTWARD from open hangar bay, scaling 0.28 -> 1.0!
      const dur = 0.72, u = clamp(E.t / dur, 0, 1);
      const s = u * u * (3 - 2 * u);
      const endX = clamp(mid + E.side * ((R - L) * 0.36), L + 16, R - 16);
      const endY = Math.min(vh - 210, harrierFloor + 44 + (E.slot % 2) * 26);
      const ctrlX = E.startX + E.side * 42;
      const ctrlY = E.startY + 135;
      const inv = 1 - s;
      e.x = inv * inv * E.startX + 2 * inv * s * ctrlX + s * s * endX;
      e.y = inv * inv * E.startY + 2 * inv * s * ctrlY + s * s * endY;
      E.scale = lerp(0.28, 1.0, s);
      e._noHit = u < 0.45;
      if (Math.random() < 0.45) {
        S6HN.contrails.push({ x: e.x, y: e.y - 8, t: 0, life: 0.22, hot: false });
      }
      if (u >= 1) {
        E.scale = 1.0;
        e._noHit = false;
        E.phase = 'flank_loop';
        E.t = 0;
      }
    } else if (E.phase === 'flank_loop') {
      e._noHit = false;
      E.scale = 1.0;
      // Wide high-speed Arcade-101 banking loops BELOW/OUTSIDE the Harrier so Harrier's turrets stay 100% clear!
      const spd = (E.kind === 'black' ? 1.55 : 1.85) + rank * 0.14;
      const laneW = (R - L) * (E.kind === 'black' ? 0.43 : 0.40);
      const wantX = mid + Math.sin(E.age * spd + E.slot * 1.65) * laneW * E.side;
      const bandY = clamp(harrierFloor + 48 + (E.slot % 3) * 24, topY + 255, vh - 195);
      const wantY = bandY + Math.sin(E.age * spd * 1.85 + E.slot) * 48;

      let vx = clamp((wantX - e.x) * 3.4, -275, 275);
      let vy = clamp((wantY - e.y) * 3.0, -175, 175);

      // Incoming-fire Ace Evasion Juke with cyan afterburner streak!
      if (E.jukeT > 0) {
        E.jukeT -= step;
        vx = E.jukeDir * (390 + rank * 25);
        vy = -30;
        if (Math.random() < 0.55) S6HN.contrails.push({ x: e.x, y: e.y, t: 0, life: 0.22, hot: true });
      } else if (E.jukeCd <= 0 && typeof pBullets !== 'undefined' && pBullets.length) {
        const threat = pBullets.find(q => q && !q.dead && q.vy < 0 && Math.abs(q.x - e.x) < 30 && q.y > e.y && q.y - e.y < 160);
        if (threat) {
          E.jukeDir = e.x < mid ? 1 : -1;
          E.jukeT = 0.22;
          E.jukeCd = [2.9, 2.5, 2.1, 1.75, 1.5][rank];
          S6HN.stats.escortJukes++;
          try { Audio.SFX.jetDash?.(); } catch (_e) {}
        }
      }

      // Soft separation from sibling escorts + keep clear of Harrier's central hull/turrets!
      if (b._whv?.jets) {
        for (const o of b._whv.jets) {
          if (!o || o === e || o.dead || o._dyingT != null || o._s6hnEscort?.phase === 'bay_launch') continue;
          const dx = e.x - o.x, dy = e.y - o.y, d = Math.hypot(dx, dy);
          if (d > 0.1 && d < 88) {
            vx += (dx / d) * 190;
            vy += (dy / d) * 130;
          }
        }
      }
      if (e.y < harrierFloor + 10 && Math.abs(e.x - b.x) < 175) {
        vy = Math.max(vy, 140);
      }

      e.x = clamp(e.x + vx * step, L, R);
      e.y = clamp(e.y + vy * step, topY + 235, vh - 145);

      // Weapons: Black Stealth Ace -> Retina Curving Missiles; Teal Gunner Ace -> Twin Wing-Cannon Bursts!
      if (E.burstLeft > 0) {
        E.burstGap -= step;
        if (E.burstGap <= 0) {
          E.burstGap = 0.11;
          E.burstLeft--;
          const m = escortModelDef('teal');
          const aim = Math.atan2(tgt.y - e.y, tgt.x - e.x);
          const guns = m?.guns ? [m.guns[0], m.guns[m.guns.length - 1]] : [[30, 108], [98, 108]];
          for (const gp of guns) {
            const p = escortSocket(e, gp, E.head, 78);
            const q = eShootT(p.x, p.y, aim, 4.3 + rank * 0.22, 's6tracer', { owner: e, w: 7, h: 15, silent: true });
            if (q && !q.dead) { q._shootable = false; q._weaponProof = true; q._noArsenal = true; }
          }
          E.muzT = 0.10;
          try { Audio.SFX.enemyMachineGunLight?.(); } catch (_e) {}
        }
      } else if (E.telling) {
        E.tellT += step;
        if (E.tellT >= 0.42) {
          E.telling = false; E.tellT = 0;
          if (E.kind === 'black') {
            S6HN.retinas.push({ kind: 'escort', owner: e, x: tgt.x, y: tgt.y, t: 0, dur: 0.68 });
            try { Audio.SFX.alertLockon?.(); } catch (_e) {}
          } else {
            E.burstLeft = 3 + (rank >= 3 ? 1 : 0);
            E.burstGap = 0;
          }
          E.fireCd = (E.kind === 'black' ? 2.6 : 1.9) - rank * 0.14;
        }
      } else {
        E.fireCd -= step;
        if (E.fireCd <= 0 && e.y > topY + 210 && e.y < vh - 160) {
          E.telling = true; E.tellT = 0;
        }
      }

      // Periodically trigger a fast curving Arcade Swoop Dive across lower mid-arena!
      E.diveCd -= step;
      if (E.diveCd <= 0 && !E.telling && E.burstLeft <= 0) {
        E.phase = 'swoop_dive';
        E.t = 0;
        E.diveFired = false;
        const exitSide = e.x < mid ? 1 : -1;
        E.diveFrom = { x: e.x, y: e.y };
        E.diveCtrl = { x: clamp(tgt.x + exitSide * 55, L + 20, R - 20), y: Math.min(vh - 95, tgt.y - 35) };
        E.diveTo   = { x: exitSide > 0 ? R - 18 : L + 18, y: harrierFloor + 55 };
        S6HN.stats.escortDives++;
        try { Audio.SFX.jetDash?.(); } catch (_e) {}
      }
    } else if (E.phase === 'swoop_dive') {
      // Sweeping quadratic S-curve dive past the player, firing mid-curve then banking cleanly back up!
      const dur = 1.45, u = clamp(E.t / dur, 0, 1);
      const inv = 1 - u;
      e.x = inv * inv * E.diveFrom.x + 2 * inv * u * E.diveCtrl.x + u * u * E.diveTo.x;
      e.y = inv * inv * E.diveFrom.y + 2 * inv * u * E.diveCtrl.y + u * u * E.diveTo.y;
      if (Math.random() < 0.6) S6HN.contrails.push({ x: e.x, y: e.y, t: 0, life: 0.24, hot: true });
      if (!E.diveFired && u >= 0.38) {
        E.diveFired = true;
        const aim = Math.atan2(tgt.y - e.y, tgt.x - e.x);
        if (E.kind === 'black') {
          const q = eShootT(e.x, e.y + 12, aim, 3.3, 'emissile', { owner: e, w: 11, h: 19, silent: false });
          if (q && !q.dead) { q._shootable = true; q._weaponProof = false; q.homing = true; q.hp = 1; }
          S6HN.stats.escortMissiles++;
        } else {
          for (const off of [-0.14, 0, 0.14]) {
            const q = eShootT(e.x, e.y + 14, aim + off, 4.4, 's6tracer', { owner: e, w: 7, h: 15, silent: off !== 0 });
            if (q && !q.dead) { q._shootable = false; q._weaponProof = true; q._noArsenal = true; }
          }
          E.muzT = 0.12;
          try { Audio.SFX.enemyMachineGunLight?.(); } catch (_e) {}
        }
      }
      if (u >= 1) {
        E.phase = 'flank_loop';
        E.t = 0;
        E.side = e.x < mid ? -1 : 1;
        E.diveCd = 4.2 + (E.slot % 3) * 1.1;
      }
    }

    // Always face exact flight heading smoothly (zero sideways sliding, zero weird 3D flips!)
    const dx = e.x - oldX, dy = e.y - oldY;
    if (Math.hypot(dx, dy) > 0.45) {
      const wantA = (E.phase === 'flank_loop' && Math.abs(dy) < 2.2)
        ? (Math.PI / 2 - clamp((dx / Math.max(0.001, step)) / 360, -0.68, 0.68))
        : Math.atan2(dy, dx);
      const diff = Math.atan2(Math.sin(wantA - E.head), Math.cos(wantA - E.head));
      E.head += clamp(diff, -8.5 * step, 8.5 * step);
    }
    e.vx = dx / Math.max(0.001, step);
    e.vy = dy / Math.max(0.001, step);
  }

  function drawHarrierEscort(e) {
    const E = e._s6hnEscort;
    if (!E || e.dead || e._dyingT != null) return false;
    const m = escortModelDef();
    const hullKey = (typeof XART !== 'undefined' && XART.rdy(ESCORT_TB_KEY)) ? ESCORT_TB_KEY : (m?.bank?.key);
    const glowKey = (typeof XART !== 'undefined' && XART.rdy(ESCORT_TB_GLOW_KEY)) ? ESCORT_TB_GLOW_KEY : (m?.glow?.key);
    if (!m || !hullKey || !XART.rdy(hullKey)) return false;
    const B = m.bank;
    const sc = E.scale || 1;
    const span = 78 * sc;
    const size = span * B.cell / B.span;
    const dir = typeof s1aDir === 'function' ? s1aDir(E.head, B.dirs) : (((Math.round((E.head - Math.PI / 2) / TAU * B.dirs) % B.dirs) + B.dirs) % B.dirs);
    const sx = dir * B.cell;
    const im = XART.get(hullKey);

    // 1) Soft shadow
    if (typeof xartTint === 'function') {
      const sh = xartTint(hullKey, '#000000', 1);
      if (sh) {
        ctx.save();
        ctx.globalAlpha = 0.22;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(sh, sx, 0, B.cell, B.cell, Math.round(e.x + 6 - size / 2), Math.round(e.y + 14 - size / 2), size, size);
        ctx.restore();
      }
    }

    // 2) Twin speed-reactive animated thruster flames anchored to measured m.tails!
    if (typeof S611_ART !== 'undefined' && S611_ART.banks?.thruster && XART.rdy(S611_ART.banks.thruster.key)) {
      const T = S611_ART.banks.thruster;
      const td = typeof s1aDir === 'function' ? s1aDir(E.head, T.dirs) : dir;
      const tf = Math.floor(S6HN.clock * 26) % T.frames;
      const boost = (E.phase === 'swoop_dive' || E.jukeT > 0 || E.phase === 'bay_launch') ? 1.38 : 1.0;
      const tsz = 30 * sc * boost;
      const tIm = XART.get(T.key);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      for (const tail of m.tails) {
        const p = escortSocket(e, tail, E.head, span);
        ctx.drawImage(tIm, td * T.cell, tf * T.cell, T.cell, T.cell, Math.round(p.x - tsz / 2), Math.round(p.y - tsz / 2), tsz, tsz);
      }
      ctx.restore();
    }

    // 3) Crisp Teal-Exterior / Black-Interior 32-direction fighter hull!
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(im, sx, 0, B.cell, B.cell, Math.round(e.x - size / 2), Math.round(e.y - size / 2), size, size);

    // 4) Living 1015 Pixel-Extracted Emissive Glow (idle breathing + rapid strobe during tell!)
    if (glowKey && XART.rdy(glowKey)) {
      const gIm = XART.get(glowKey);
      const pulse = E.telling ? (0.68 + 0.32 * Math.sin(S6HN.clock * 36)) : (0.48 + 0.44 * Math.sin(S6HN.clock * 7.5 + E.slot));
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = clamp(pulse, 0.28, 1.0);
      ctx.drawImage(gIm, sx, 0, B.cell, B.cell, Math.round(e.x - size / 2), Math.round(e.y - size / 2), size, size);
      ctx.restore();
    }

    // 5) Soft non-blinding translucent hit rim flash (ZERO solid white blobs!)
    if (e.flash > 0 && typeof xartTint === 'function') {
      const tf = isFireHit(e) ? '#ff5522' : '#d8fcff';
      const hf = xartTint(hullKey, tf, 1);
      if (hf) {
        ctx.globalAlpha = Math.min(isFireHit(e) ? 0.58 : 0.36, e.flash * 3.4);
        ctx.drawImage(hf, sx, 0, B.cell, B.cell, Math.round(e.x - size / 2), Math.round(e.y - size / 2), size, size);
      }
    }
    ctx.restore();

    // 6) Anchored twin gun muzzle flashes on m.guns!
    if (E.muzT > 0 && typeof S611_ART !== 'undefined' && S611_ART.banks?.muzzle && XART.rdy(S611_ART.banks.muzzle.key)) {
      const M = S611_ART.banks.muzzle;
      const md = typeof s1aDir === 'function' ? s1aDir(E.head, M.dirs) : dir;
      const mf = Math.min(M.frames - 1, Math.floor((1 - E.muzT / 0.12) * M.frames));
      const mIm = XART.get(M.key);
      const msz = 20 * sc;
      const guns = m.guns.length > 2 ? [m.guns[0], m.guns[m.guns.length - 1]] : m.guns;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      for (const gp of guns) {
        const p = escortSocket(e, gp, E.head, span);
        ctx.drawImage(mIm, md * M.cell, mf * M.cell, M.cell, M.cell, Math.round(p.x - msz / 2), Math.round(p.y - msz / 2), msz, msz);
      }
      ctx.restore();
    }

    // 7) Sleek World-Space Segmented Cyan/Teal Elite HP Bar once clear of Harrier bay
    if (E.phase !== 'bay_launch' && e.maxhp > 0) {
      const ratio = clamp(e.hp / Math.max(1, e.maxhp), 0, 1);
      const bw = 46, bh = 4;
      const bx = Math.round(e.x - bw / 2);
      const by = Math.round(e.y - span * 0.52 - 9);
      const low = ratio < 0.30;
      const col = low ? '#ff4638' : (E.kind === 'black' ? '#4ceeff' : '#3ef2c8');
      ctx.save();
      ctx.fillStyle = 'rgba(6, 10, 18, 0.86)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx.strokeStyle = low ? 'rgba(255,110,95,0.75)' : 'rgba(130,240,255,0.60)';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx - 1.5, by - 1.5, bw + 3, bh + 3);
      const fw = Math.max(1, Math.round(bw * ratio));
      ctx.fillStyle = col;
      ctx.fillRect(bx, by, fw, bh);
      ctx.fillStyle = '#e0ffff';
      ctx.fillRect(bx, by, fw, 1);
      ctx.restore();
    }
    return true;
  }

  if (S6HN.base.hivewingTick) {
    hivewingTick = function(e, dt, X) {
      if (isS6() && e && e._whvEscort && e._s6hnEscort) {
        return tickHarrierEscort(e, dt);
      }
      return S6HN.base.hivewingTick.apply(this, arguments);
    };
  }

  if (S6HN.base.drawEnemy) {
    drawEnemy = function(e) {
      if (isS6() && e && e._whvEscort && e._s6hnEscort) {
        if (drawHarrierEscort(e)) return true;
      }
      return S6HN.base.drawEnemy.apply(this, arguments);
    };
  }

  // Suppress muddy stacked flat-yellow FOV wedges on Harrier modular weapons & Nightwing
  // because we render crisp pulsing RETINAS, laser lock sightlines, and gale wind corridors!
  if (S6HN.base.combatWarningDraw) {
    combatWarningDraw = function(owner, opt) {
      if (isS6() && owner) {
        if (owner.kind === 'missile' && (owner.id === 'rackL' || owner.id === 'rackR')) return;
        if (owner.kind === 'laser' && (owner.id === 'laser0' || owner.id === 'laser3')) return;
        if (owner.kind === 'gun' && typeof owner.hullGun === 'number') return;
        if (isNightwing(owner)) return;
      }
      return S6HN.base.combatWarningDraw.apply(this, arguments);
    };
  }

  // Hook Harrier missile rack tell -> register pulsing targeting RETINA on Axel!
  if (S6HN.base.roster17Weapon) {
    roster17Weapon = function(b, p, dt) {
      const wasPhase = p?.phase;
      const r = S6HN.base.roster17Weapon.apply(this, arguments);
      if (isHarrier(b) && p && p.kind === 'missile' && !p.dead) {
        if (wasPhase !== 'tell' && p.phase === 'tell') {
          const tgt = (typeof targetShip === 'function' ? targetShip(b.x, b.y) : player) || { x: 340, y: 500 };
          S6HN.retinas.push({
            kind: 'harrier',
            owner: b,
            part: p,
            x: tgt.x,
            y: tgt.y,
            t: 0,
            dur: 1.15,
          });
          S6HN.stats.harrierRetinaLocks++;
          try { Audio.SFX.alertLockon?.(); } catch (_e) {}
        }
      }
      return r;
    };
  }

  // Commanding Harrier lateral strafe patrol + tick escort scale-out & retinas
  if (S6HN.base.warhiveTick) {
    warhiveTick = function(b, dt) {
      const r = S6HN.base.warhiveTick.apply(this, arguments);
      if (!isS6() || !b) return r;
      const step = Math.min(0.05, Math.max(0, dt || 0));
      S6HN.clock += step;
      S6HN.bayFlash = Math.max(0, S6HN.bayFlash - step);

      if (b._carrier17 && !b.dead) {
        const C = b._carrier17;
        const cx = (typeof camLeftX === 'function' ? camLeftX() : 0) + (typeof viewW === 'function' ? viewW() : 680) / 2;
        const topY = typeof viewTopY === 'function' ? viewTopY() : 0;
        const homeY = typeof roster17Home === 'function' ? roster17Home(b) : 148;
        // Extend post-flyover combat duration from 13s -> 24s for brisk momentum
        if (C.phase === 'flyover' && C.flight === 13) C.flight = 24;
        // SOUTHBOUND ENTRY: Warhive Harrier flies DOWN SOUTH from top edge into combat station!
        if (C.phase === 'arrive' || C.phase === 'flyover') {
          const u = clamp(C.t / 2.6, 0, 1);
          const k = 1 - Math.pow(1 - u, 3);
          b.y = lerp(topY - 260, homeY, k);
          b.x = cx + Math.sin(C.t * 4.2) * (1 - u) * 10;
          C.scale = lerp(1.08, 1.0, k);
          if (typeof roster17Sync === 'function') roster17Sync(b);
        }
        // Weighty gunship patrol strafing during fight (tracks Axel subtly instead of ±8px static sway!)
        if (C.phase === 'fight' && !C.depth) {
          const sway = Math.sin(C.age * 0.62) * 52 + Math.sin(C.age * 1.15) * 14;
          b.x = cx + sway;
          if (typeof roster17Sync === 'function') roster17Sync(b);
        }
        // Smoothly scale-out handled by tickHarrierEscort (_s6hnEscort)
      }
      return r;
    };
  }

  // Soft non-blinding part/hull flashes + Zero-Gen living pixel glow + circular laser muzzle charge flares on Warhive Harrier!
  if (S6HN.base.roster17Draw) {
    roster17Draw = function(b, C) {
      if (!isHarrier(b)) return S6HN.base.roster17Draw.apply(this, arguments);
      const car = C || b._carrier17;
      if (!car || car.crashed) return S6HN.base.roster17Draw.apply(this, arguments);

      // Temporarily tame part flashes during base draw so NO Harrier piece (including hullGun0..3!)
      // ever turns into a blinding 100%-opaque solid-white blob, then composite crisp translucent
      // hit flashes + living pixel glow cleanly on top!
      const savedFlashes = car.parts.map(p => p.flash || 0);
      for (const p of car.parts) p.flash = 0;
      let out;
      try {
        out = S6HN.base.roster17Draw.apply(this, arguments);
      } finally {
        car.parts.forEach((p, i) => { p.flash = savedFlashes[i]; });
      }

      const W = b._whv;
      const unit = typeof roster17HullScale === 'function' ? roster17HullScale(b) : 1;
      const k = (car.scale || 1) * unit;
      const cx = W.cx, cy = W.cy + (W.dy || 0);
      const hullW = (typeof WHV_PLATE !== 'undefined' ? WHV_PLATE.w : 512) * (typeof WHV_S !== 'undefined' ? WHV_S : 1);
      const hullH = (typeof WHV_PLATE !== 'undefined' ? WHV_PLATE.h : 288) * (typeof WHV_S !== 'undefined' ? WHV_S : 1);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(k, k);
      ctx.translate(-cx, -cy);

      // 1) Soft translucent rim hit flash on the exposed burning hull (ZERO white-blob washing!)
      if (b._hc32?.exposed && b._hc32.flash > 0 && typeof xartTint === 'function') {
        const key = W.doorOpen ? 'whv_open_w' : 'whv_closed_w';
        if (XART.rdy(key)) {
          const tf = isFireHit(b) ? '#ff5522' : '#fff0cc';
          const im = xartTint(key, tf, 1);
          if (im) {
            ctx.save();
            ctx.globalAlpha = Math.min(isFireHit(b) ? 0.44 : 0.30, b._hc32.flash * 3.0);
            ctx.drawImage(im, cx - hullW / 2, cy - hullH / 2, hullW, hullH);
            ctx.restore();
          }
        }
      }

      // 2) Hangar bay launch flash inside the open bay when deploying elite escorts!
      if (W.doorOpen && S6HN.bayFlash > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const by = cy + (typeof WHV_DOOR !== 'undefined' ? WHV_DOOR.y * WHV_S : 40);
        const bg = ctx.createRadialGradient(cx, by, 4, cx, by, 68);
        bg.addColorStop(0, 'rgba(255,230,140,' + (S6HN.bayFlash * 2.0).toFixed(3) + ')');
        bg.addColorStop(0.55, 'rgba(90,210,255,' + (S6HN.bayFlash * 1.1).toFixed(3) + ')');
        bg.addColorStop(1, 'rgba(40,140,255,0)');
        ctx.fillStyle = bg;
        ctx.beginPath(); ctx.arc(cx, by, 68, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // 3) Soft translucent hit flashes + Zero-Gen Living Emissive Glow across bridge, nacelles, lasers & rocket pods!
      const pulse = 0.55 + 0.45 * Math.sin(S6HN.clock * 7.5);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      // Bridge & upper dorsal vent living lights
      for (const [lx, ly, r, col] of [
        [0, -76, 18, 'rgba(255,105,55,'],
        [-34, -44, 12, 'rgba(95,225,255,'],
        [ 34, -44, 12, 'rgba(95,225,255,'],
        [-169.5, -10, 26, 'rgba(85,205,255,'],
        [ 169.5, -10, 26, 'rgba(85,205,255,'],
      ]) {
        const px = cx + lx * WHV_S, py = cy + ly * WHV_S;
        const g = ctx.createRadialGradient(px, py, 1, px, py, r);
        g.addColorStop(0, col + (0.34 * pulse).toFixed(3) + ')');
        g.addColorStop(1, col + '0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
      }

      for (let i = 0; i < car.parts.length; i++) {
        const p = car.parts[i], fl = savedFlashes[i];
        if (p.dead) continue;
        const qx = cx + p.dx * WHV_S, qy = cy + p.dy * WHV_S;

        // Soft non-blinding flash on ALL modular parts (hull guns, fans, lasers & missile racks!)
        if (fl > 0) {
          if (p.kind === 'gun' && typeof HH21_ART !== 'undefined' && HH21_ART.frames?.[p.hullGun] && typeof xartTint === 'function') {
            const a = HH21_ART.frames[p.hullGun];
            const hm = xartTint(a.key, isFireHit(b) ? '#ff5522' : '#d8f6ff', 1);
            if (hm) {
              ctx.save();
              ctx.imageSmoothingEnabled = false;
              ctx.globalAlpha = Math.min(isFireHit(b) ? 0.54 : 0.36, fl * 3.4);
              ctx.drawImage(hm, qx - a.pivot[0] * WHV_S, qy - a.pivot[1] * WHV_S, a.w * WHV_S, a.h * WHV_S);
              ctx.restore();
            }
          } else {
            const g = ctx.createRadialGradient(qx, qy, 2, qx, qy, 34);
            g.addColorStop(0, isFireHit(b) ? 'rgba(255,95,45,0.58)' : 'rgba(235,248,255,0.44)');
            g.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(qx, qy, 34, 0, Math.PI * 2); ctx.fill();
          }
        }

        // Rocket pod fiery tube glow (ramps intensely during retina lock-on 'tell'!)
        if (p.kind === 'missile') {
          const hot = p.phase === 'tell' || p.phase === 'fire';
          const mp = hot ? (0.65 + 0.35 * Math.sin(S6HN.clock * 34)) : (0.40 + 0.30 * Math.sin(S6HN.clock * 8 + i));
          const rad = hot ? 34 : 20;
          const mg = ctx.createRadialGradient(qx, qy, 2, qx, qy, rad);
          mg.addColorStop(0, 'rgba(255,180,65,' + ((hot ? 0.85 : 0.40) * mp).toFixed(3) + ')');
          mg.addColorStop(0.55, 'rgba(255,65,20,' + ((hot ? 0.50 : 0.20) * mp).toFixed(3) + ')');
          mg.addColorStop(1, 'rgba(255,30,0,0)');
          ctx.fillStyle = mg;
          ctx.beginPath(); ctx.arc(qx, qy, rad, 0, Math.PI * 2); ctx.fill();
        }

        // Laser battery capacitor breathing glow
        if (p.kind === 'laser') {
          const hot = p.phase === 'tell' || p.phase === 'fire';
          const lp = hot ? (0.65 + 0.35 * Math.sin(S6HN.clock * 32)) : pulse;
          const rad = hot ? 30 : 18;
          const lg = ctx.createRadialGradient(qx, qy, 1, qx, qy, rad);
          lg.addColorStop(0, 'rgba(255,95,70,' + ((hot ? 0.78 : 0.34) * lp).toFixed(3) + ')');
          lg.addColorStop(1, 'rgba(255,30,20,0)');
          ctx.fillStyle = lg;
          ctx.beginPath(); ctx.arc(qx, qy, rad, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();
      ctx.restore();

      // 4) World-space crisp laser sightlines + circular red-orange laser muzzle charge flares
      //    & sleek hull-gun barrel aim glints (replaces giant muddy yellow FOV cones!)
      if (typeof roster17Ready === 'function' && roster17Ready(b) && typeof roster17Muzzle === 'function') {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const p of car.parts) {
          if (p.dead) continue;
          const m = roster17Muzzle(b, p);
          if (p.kind === 'laser' && (p.phase === 'tell' || p.phase === 'fire')) {
            const u = p.phase === 'fire' ? 1 : clamp(p.t / 1.12, 0, 1);
            if (p.phase === 'tell') {
              const ang = p.angle ?? Math.PI / 2;
              const ex = m.x + Math.cos(ang) * 900, ey = m.y + Math.sin(ang) * 900;
              const pulseL = 0.55 + 0.45 * Math.sin(S6HN.clock * (18 + 26 * u));
              ctx.strokeStyle = 'rgba(255,80,55,' + ((0.22 + 0.34 * u) * pulseL).toFixed(3) + ')';
              ctx.lineWidth = 6 - 3 * u;
              ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(ex, ey); ctx.stroke();
              ctx.strokeStyle = 'rgba(255,235,190,' + ((0.45 + 0.50 * u) * pulseL).toFixed(3) + ')';
              ctx.lineWidth = 1.6;
              ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(ex, ey); ctx.stroke();
            }
            const rad = 10 + 18 * u;
            const cg = ctx.createRadialGradient(m.x, m.y, 1, m.x, m.y, rad);
            cg.addColorStop(0, 'rgba(255,245,210,' + (0.65 + 0.35 * u).toFixed(3) + ')');
            cg.addColorStop(0.5, 'rgba(255,75,45,' + (0.55 * u).toFixed(3) + ')');
            cg.addColorStop(1, 'rgba(255,20,10,0)');
            ctx.fillStyle = cg;
            ctx.beginPath(); ctx.arc(m.x, m.y, rad, 0, Math.PI * 2); ctx.fill();
          } else if (p.kind === 'gun' && p.phase === 'tell') {
            const warm = typeof roster17GunConfig === 'function' ? roster17GunConfig().warm : 1.0;
            const u = clamp(p.t / Math.max(0.2, warm), 0, 1);
            const ang = p.angle ?? Math.PI / 2;
            const pulseG = 0.55 + 0.45 * Math.sin(S6HN.clock * 28);
            ctx.save();
            ctx.setLineDash([8, 10]);
            ctx.strokeStyle = 'rgba(110,235,255,' + ((0.24 + 0.30 * u) * pulseG).toFixed(3) + ')';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(m.x, m.y);
            ctx.lineTo(m.x + Math.cos(ang) * 460, m.y + Math.sin(ang) * 460);
            ctx.stroke();
            ctx.restore();
            const gg = ctx.createRadialGradient(m.x, m.y, 1, m.x, m.y, 8 + 7 * u);
            gg.addColorStop(0, 'rgba(255,240,180,' + (0.70 * pulseG).toFixed(3) + ')');
            gg.addColorStop(0.55, 'rgba(90,225,255,' + (0.45 * u).toFixed(3) + ')');
            gg.addColorStop(1, 'rgba(40,160,255,0)');
            ctx.fillStyle = gg;
            ctx.beginPath(); ctx.arc(m.x, m.y, 8 + 7 * u, 0, Math.PI * 2); ctx.fill();
          }
        }
        ctx.restore();
      }
      return out;
    };
  }

  // =========================================================================
  // 2. NIGHTWING (GIANT BLUE WIND JET) — SOFT NON-BLINDING FLASHES, ACTIVE
  //    STRAFING DURING GUNS, SWEEPING WIND CYCLONES, RETINA WIND-SEEKER
  //    MISSILES, WINGTIP CONTRAILS, TEMPEST OVERDRIVE & CRISP HP PACING
  // =========================================================================

  // Rebalance Nightwing's HP to a crisp, exhilarating ~35-42s Phase-2 duel!
  if (S6HN.base.whvAceSpawn) {
    whvAceSpawn = function(b) {
      const r = S6HN.base.whvAceSpawn.apply(this, arguments);
      if (isNightwing(b)) {
        const rank = rankIdx();
        const coop = (typeof coopActive === 'function' && coopActive()) ? 1.4 : 1.0;
        const targetHp = Math.round([1150, 1450, 1850, 2250, 2550][rank] * coop);
        b.maxhp = b.hp = targetHp;
        if (b._whv) b._whv.aceMax = targetHp;
        b._s6hn = {
          misCd: 4.8,
          strafeDir: 1,
          overdrive: false,
          windWave: 0,
        };
      }
      return r;
    };
  }

  // Upgrade Nightwing's Wind Gust volleys into an alternating Sweeping Gale Cyclone pattern!
  if (S6HN.base.nw30Shoot) {
    nw30Shoot = function(b, C) {
      if (isNightwing(b) && C && C.kind === 'wind') {
        const S = typeof nw30State === 'function' ? nw30State(b) : null;
        const A = b._whv.ace;
        if (S && A) {
          const rank = rankIdx();
          const sweepPhase = Math.sin(C.n * 1.15) * 0.22; // sweeps left -> center -> right -> left!
          const spread = rank >= 2 ? [-0.34, -0.11, 0.11, 0.34] : [-0.26, 0, 0.26];
          for (let i = 0; i < 2; i++) {
            const baseA = Math.atan2(C.ty - (A.y + 6), C.tx - (A.x + (i ? 58 : -58)));
            S.angles[i] = clamp(baseA + sweepPhase * (i ? 1 : -1), Math.PI / 2 - 0.65, Math.PI / 2 + 0.65);
            S.recoil[i] = 0.12;
            const g = typeof nw30Gun === 'function' ? nw30Gun(b, i) : { mx: A.x + (i ? 58 : -58), my: A.y + 24, angle: S.angles[i] };
            for (const off of spread) {
              const p = eShootT(g.mx, g.my, g.angle + off, 3.85 + rank * 0.28, 's6tracer', { owner: b, silent: i > 0 || off !== spread[0], w: 18, h: 18 });
              if (p && !p.dead) { p.owner = b; p._nw30Owner = b; p._nw30Wind = true; p._shootable = false; p._weaponProof = false; }
            }
            if (typeof wm26Emit === 'function') {
              wm26Emit(b, g.mx, g.my, g.angle, 'nw30wind', null, { size: 34, life: 0.18 });
            }
          }
          // Spawn visual high-speed wind-streak gust lines across the arena!
          const L = typeof camLeftX === 'function' ? camLeftX() : 0;
          const R = typeof camRightX === 'function' ? camRightX() : 680;
          for (let k = 0; k < 4; k++) {
            S6HN.windStreaks.push({ x: L + Math.random() * (R - L), y: (typeof viewTopY === 'function' ? viewTopY() : 0) - 20, vy: 560 + Math.random() * 240, len: 55 + Math.random() * 45, t: 0, life: 0.55 });
          }
          if (typeof combatAudio0927 === 'function') combatAudio0927(b, 'overlordWind', 0.22);
          S6HN.stats.aceWindSweeps++;
          C.n++;
          return;
        }
      }
      return S6HN.base.nw30Shoot.apply(this, arguments);
    };
  }

  // Keep Nightwing moving & actively strafing during dual wing-gun salvos, add jet-wash rumble
  // during Wind Charge, trigger Tempest Overdrive at <=50% HP, and launch Retina Wind-Seeker Missiles!
  if (S6HN.base.whvAceTick) {
    whvAceTick = function(b, dt) {
      if (!isNightwing(b) || b.dead) return S6HN.base.whvAceTick.apply(this, arguments);
      const step = Math.min(0.05, Math.max(0, dt || 0));
      const A = b._whv.ace;
      const H = b._s6hn || (b._s6hn = { misCd: 4.8, strafeDir: 1, overdrive: false, windWave: 0 });
      const S = typeof nw30State === 'function' ? nw30State(b) : null;
      const C = S?.action;
      const L = (typeof camLeftX === 'function' ? camLeftX() : 0) + 74;
      const R = (typeof camRightX === 'function' ? camRightX() : 680) - 74;
      const rank = rankIdx();

      // Update active strafing anchor C.x BEFORE NW30 locks A.x = C.x so Nightwing NEVER freezes dead-still during gun salvos!
      if (C && C.kind === 'gun' && (C.phase === 'warn' || C.phase === 'fire')) {
        const strafeSpd = [105, 130, 165, 200, 225][rank] * (H.overdrive ? 1.22 : 1.0);
        const wantX = clamp(player.x + Math.sin(S6HN.clock * 2.1) * 95, L, R);
        C.x = clamp(C.x + clamp(wantX - C.x, -strafeSpd * step, strafeSpd * step), L, R);
        C.tx = player.x;
        C.ty = player.y;
        S6HN.stats.aceStrafeTicks++;
      } else if (C && C.kind === 'wind' && C.phase === 'charge') {
        // Aerodynamic jet-wash rumble while supercharging the hurricane!
        const intensity = clamp(C.t / 2.1, 0, 1);
        C.x = clamp(C.x + Math.sin(S6HN.clock * 58) * (1.8 + 2.4 * intensity), L, R);
        if (Math.random() < 0.35 + 0.45 * intensity) {
          S6HN.windStreaks.push({ x: A.x + (Math.random() - 0.5) * 260, y: A.y - 120, vy: 420 + 260 * intensity, len: 38 + 30 * intensity, t: 0, life: 0.38 });
        }
      }

      const out = S6HN.base.whvAceTick.apply(this, arguments);

      // Phase 2 Tempest Overdrive callout at 50% HP!
      if (!H.overdrive && b.hp > 0 && b.hp <= b.maxhp * 0.50 && A.st === 'fight') {
        H.overdrive = true;
        S6HN.stats.aceOverdriveTriggered = true;
        if (typeof spawnShockRing === 'function') spawnShockRing(A.x, A.y, 155, 'blue');
        if (typeof floatText === 'function') floatText(A.x, A.y - 44, 'TEMPEST OVERDRIVE!', '#7cf8ff');
        try { Audio.SFX.overlordWind?.(); Audio.SFX.bossPhase?.(); } catch (_e) {}
      }

      // Re-enable 3rd Signature Attack: Retina-Locked Curving Wind-Seeker Missiles (shootable!)
      const canFireMis = typeof nw30Ready === 'function' ? nw30Ready(b) : (A.st === 'fight' && !A.dash && !A.roll && !A.somer);
      if (canFireMis && !C) {
        H.misCd -= step;
        if (H.misCd <= 0) {
          H.misCd = (H.overdrive ? 5.6 : 7.4) - rank * 0.4;
          const tgt = (typeof targetShip === 'function' ? targetShip(A.x, A.y) : player) || { x: 340, y: 500 };
          S6HN.retinas.push({
            kind: 'nightwing',
            owner: b,
            x: tgt.x,
            y: tgt.y,
            t: 0,
            dur: 0.82,
            count: H.overdrive ? 4 : (rank >= 2 ? 3 : 2),
          });
          try { Audio.SFX.alertLockon?.(); } catch (_e) {}
        }
      }

      // Emit twin cyan-white aerodynamic wingtip contrails during high-speed flight, banking, rolls, dashes!
      const fast = Math.abs(A.vx || 0) > 85 || !!A.roll || !!A.somer || (A.dash && ['go', 'flyover', 'drift'].includes(A.dash.st)) || (A.desp && A.desp.st === 'cross') || H.overdrive;
      if (fast && !(A.dash?._nf29 && ['offscreen', 'flyover_warn'].includes(A.dash.st))) {
        const span = 62 * (A._nf29Pose?.scale || 1);
        for (const side of [-1, 1]) {
          S6HN.contrails.push({ x: A.x + side * span, y: A.y - 6, t: 0, life: 0.28, hot: H.overdrive });
        }
        if (S6HN.contrails.length > 64) S6HN.contrails.splice(0, S6HN.contrails.length - 64);
      }

      return out;
    };
  }

  // Eliminate blinding 100%-opaque solid-white silhouette blobs on Nightwing!
  // Draw Nightwing's full detailed blue/teal armor + twin guns + wind aura FIRST,
  // then blend the exact hit-flash silhouette at crisp translucent 0.30 alpha (or 0.56 fiery red for Fire)!
  if (S6HN.base.nw28DrawBody) {
    nw28DrawBody = function(b) {
      if (!isNightwing(b)) return S6HN.base.nw28DrawBody.apply(this, arguments);
      const A = b._whv.ace;
      const savedFlash = b.flash || 0;

      // 1) Draw crisp full-detail Nightwing body with flash zeroed so it NEVER turns into a solid white blob!
      b.flash = 0;
      let out;
      try { out = S6HN.base.nw28DrawBody.apply(this, arguments); } finally { b.flash = savedFlash; }

      // 2) Zero-Gen Living Teal-Cyan Cockpit & Intake Glow (+ Tempest Overdrive electric shimmer!)
      if (!b.dead && !(A.dash?._nf29 && ['offscreen', 'flyover_warn'].includes(A.dash.st))) {
        const od = !!b._s6hn?.overdrive;
        const pulse = 0.55 + 0.45 * Math.sin(S6HN.clock * (od ? 18 : 9));
        const sc = A._nf29Pose?.scale || 1;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const rad = (od ? 46 : 28) * sc;
        const g = ctx.createRadialGradient(A.x, A.y + 4, 2, A.x, A.y + 4, rad);
        g.addColorStop(0, od ? 'rgba(185,255,255,' + (0.58 * pulse).toFixed(3) + ')' : 'rgba(110,240,255,' + (0.34 * pulse).toFixed(3) + ')');
        g.addColorStop(0.55, 'rgba(40,185,255,' + ((od ? 0.28 : 0.14) * pulse).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(20,120,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(A.x, A.y + 4, rad, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // 3) Soft translucent hit-flash overlay (0.30 alpha kinetic / 0.52 fiery red tint for Fire!)
      if (savedFlash > 0 && !b.dead && !(A.dash?._nf29 && ['offscreen', 'flyover_warn'].includes(A.dash.st))) {
        S6HN.stats.aceSoftFlashes++;
        const fire = isFireHit(b);
        ctx.save();
        ctx.globalAlpha = Math.min(fire ? 0.48 : 0.30, savedFlash * 3.2);
        if (fire) {
          ctx.globalCompositeOperation = 'lighter';
          const fg = ctx.createRadialGradient(A.x, A.y, 8, A.x, A.y, 92);
          fg.addColorStop(0, 'rgba(255,95,40,0.92)');
          fg.addColorStop(0.65, 'rgba(255,45,15,0.45)');
          fg.addColorStop(1, 'rgba(255,20,0,0)');
          ctx.fillStyle = fg;
          ctx.beginPath(); ctx.arc(A.x, A.y, 92, 0, Math.PI * 2); ctx.fill();
        } else {
          // Composite the exact matched hit frame at soft 0.30 alpha — 100% crisp armor visible underneath!
          if (typeof nw30Modular === 'function' && nw30Modular(b) && typeof nw30Blit === 'function') {
            const idx = A.inverted ? 16 : (b.hp < b.maxhp * 0.5 ? 8 : 0) + Math.floor(efxClock * 14) % 8;
            nw30Blit('clean_hit', idx, A.x, A.y);
            if (typeof nw30Gun === 'function') {
              for (let i = 0; i < 2; i++) {
                const g = nw30Gun(b, i);
                nw30Blit('gun_' + (i ? 'right' : 'left') + '_hit', g.frame, g.x, g.y);
              }
            }
          } else if (typeof nw30Pose === 'function' && typeof nw30Blit === 'function') {
            const p = nw30Pose(b);
            nw30Blit(p.bank + '_hit', p.frame, A.x, A.y);
          }
        }
        ctx.restore();
      }
      return out;
    };
  }

  // Crisp cyan twin-gun lock sightlines & hurricane wind-corridor charge visuals on Nightwing
  // (replaces the 6 stacked flat-yellow FOV wedges from NW30!)
  if (S6HN.base.whvDrawAce) {
    whvDrawAce = function(b) {
      const out = S6HN.base.whvDrawAce.apply(this, arguments);
      if (!isNightwing(b) || b.dead || typeof nw30State !== 'function' || typeof nw30Gun !== 'function') return out;
      const S = nw30State(b), C = S?.action;
      if (!C || (C.phase !== 'warn' && C.phase !== 'charge')) return out;
      const u = clamp(C.t / (C.kind === 'wind' ? 2.1 : (C.warn || 0.95)), 0, 1);
      const pulse = 0.55 + 0.45 * Math.sin(S6HN.clock * (22 + 24 * u));
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 2; i++) {
        const g = nw30Gun(b, i);
        if (C.kind === 'wind') {
          for (const off of [-0.26, 0, 0.26]) {
            const a = g.angle + off;
            ctx.strokeStyle = 'rgba(95,245,255,' + ((0.18 + 0.36 * u) * pulse).toFixed(3) + ')';
            ctx.lineWidth = off === 0 ? 3.0 : 1.6;
            ctx.beginPath();
            ctx.moveTo(g.mx, g.my);
            ctx.lineTo(g.mx + Math.cos(a) * (360 + 260 * u), g.my + Math.sin(a) * (360 + 260 * u));
            ctx.stroke();
          }
          const wg = ctx.createRadialGradient(g.mx, g.my, 2, g.mx, g.my, 12 + 16 * u);
          wg.addColorStop(0, 'rgba(220,255,255,' + (0.80 * pulse).toFixed(3) + ')');
          wg.addColorStop(0.55, 'rgba(60,225,255,' + (0.48 * u).toFixed(3) + ')');
          wg.addColorStop(1, 'rgba(20,140,255,0)');
          ctx.fillStyle = wg;
          ctx.beginPath(); ctx.arc(g.mx, g.my, 12 + 16 * u, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.save();
          ctx.setLineDash([10, 8]);
          ctx.strokeStyle = 'rgba(110,245,255,' + ((0.30 + 0.42 * u) * pulse).toFixed(3) + ')';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(g.mx, g.my);
          ctx.lineTo(g.mx + Math.cos(g.angle) * 620, g.my + Math.sin(g.angle) * 620);
          ctx.stroke();
          ctx.restore();
          const mg = ctx.createRadialGradient(g.mx, g.my, 1, g.mx, g.my, 9 + 8 * u);
          mg.addColorStop(0, 'rgba(235,255,255,' + (0.85 * pulse).toFixed(3) + ')');
          mg.addColorStop(1, 'rgba(60,225,255,0)');
          ctx.fillStyle = mg;
          ctx.beginPath(); ctx.arc(g.mx, g.my, 9 + 8 * u, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();
      return out;
    };
  }

  // =========================================================================
  // 3. SHARED VFX LAYER: CONTRAILS, WIND GUST STREAKS & PULSING RETINA RINGS
  // =========================================================================
  if (S6HN.base.drawBullets) {
    drawBullets = function() {
      const r = S6HN.base.drawBullets.apply(this, arguments);
      if (!isS6()) return r;
      const step = 1 / 60;

      // Update & draw aerodynamic wingtip contrails
      if (S6HN.contrails.length) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = S6HN.contrails.length - 1; i >= 0; i--) {
          const c = S6HN.contrails[i];
          c.t += step;
          c.y += 140 * step;
          if (c.t >= c.life) { S6HN.contrails.splice(i, 1); continue; }
          const a = clamp(1 - c.t / c.life, 0, 1) * (c.hot ? 0.55 : 0.36);
          ctx.strokeStyle = c.hot ? '#b8fcff' : '#7ae2ff';
          ctx.globalAlpha = a;
          ctx.lineWidth = c.hot ? 3 : 2;
          ctx.beginPath();
          ctx.moveTo(c.x, c.y);
          ctx.lineTo(c.x, c.y - 22);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Update & draw hurricane wind-gust streaks during Nightwing Wind Charge/Fire
      if (S6HN.windStreaks.length) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = S6HN.windStreaks.length - 1; i >= 0; i--) {
          const w = S6HN.windStreaks[i];
          w.t += step;
          w.y += w.vy * step;
          if (w.t >= w.life) { S6HN.windStreaks.splice(i, 1); continue; }
          const a = Math.sin((w.t / w.life) * Math.PI) * 0.45;
          ctx.strokeStyle = '#9cf8ff';
          ctx.globalAlpha = a;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(w.x, w.y);
          ctx.lineTo(w.x, w.y - w.len);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Update & draw crisp Pulsing Targeting RETINAS for Harrier Missile Racks & Nightwing Wind-Seekers!
      for (let i = S6HN.retinas.length - 1; i >= 0; i--) {
        const ret = S6HN.retinas[i];
        ret.t += step;
        if (ret.owner && !ret.owner.dead && typeof player !== 'undefined' && player && !player.dead && ret.t < ret.dur * 0.72) {
          ret.x += clamp((player.x - ret.x) * 5.0, -260, 260) * step;
          ret.y += clamp((player.y - ret.y) * 5.0, -260, 260) * step;
        }
        const u = clamp(ret.t / ret.dur, 0, 1);
        const rad = lerp(46, 17, u);
        const blink = u > 0.65 && Math.floor(ret.t * 24) % 2 === 0;
        const isNW = ret.kind === 'nightwing';
        const isEsc = ret.kind === 'escort';
        ctx.save();
        ctx.strokeStyle = blink ? '#ffffff' : (u > 0.62 ? '#ff4a38' : ((isNW || isEsc) ? '#66f4ff' : '#ffae38'));
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(Math.round(ret.x), Math.round(ret.y), rad, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(ret.x - rad - 6, ret.y); ctx.lineTo(ret.x - rad + 6, ret.y);
        ctx.moveTo(ret.x + rad - 6, ret.y); ctx.lineTo(ret.x + rad + 6, ret.y);
        ctx.moveTo(ret.x, ret.y - rad - 6); ctx.lineTo(ret.x, ret.y - rad + 6);
        ctx.moveTo(ret.x, ret.y + rad - 6); ctx.lineTo(ret.x, ret.y + rad + 6);
        ctx.stroke();
        ctx.restore();

        if (ret.t >= ret.dur) {
          // Launch Nightwing's curving shootable supersonic Wind-Seeker Missiles!
          if (isNW && ret.owner && !ret.owner.dead && ret.owner._whv?.ace && ret.owner._whv.ace.st === 'fight') {
            const A = ret.owner._whv.ace;
            const n = ret.count || 2;
            for (let k = 0; k < n; k++) {
              const side = (k % 2 === 0) ? -1 : 1;
              const mx = A.x + side * (32 + Math.floor(k / 2) * 14);
              const my = A.y + 18;
              const ang = Math.atan2(ret.y - my, ret.x - mx) + side * (0.28 + Math.floor(k / 2) * 0.14);
              const q = eShootT(mx, my, ang, 3.25, 'emissile', { owner: ret.owner, w: 11, h: 20, silent: k > 0 });
              if (q && !q.dead) { q._shootable = true; q._weaponProof = false; q.homing = true; q.hp = 1; }
              if (typeof spark === 'function') spark(mx, my, '#7cf8ff', 1);
            }
            S6HN.stats.aceRetinaMissiles += n;
            try { Audio.SFX.missile?.(); } catch (_e) {}
          } else if (isEsc && ret.owner && !ret.owner.dead && ret.owner._dyingT == null) {
            // Launch Black Stealth Escort's curving shootable twin homing storm missiles!
            const o = ret.owner;
            for (const side of [-1, 1]) {
              const mx = o.x + side * 14, my = o.y + 16;
              const ang = Math.atan2(ret.y - my, ret.x - mx) + side * 0.28;
              const q = eShootT(mx, my, ang, 3.15, 'emissile', { owner: o, w: 11, h: 19, silent: side > 0 });
              if (q && !q.dead) { q._shootable = true; q._weaponProof = false; q.homing = true; q.hp = 1; }
              if (typeof spark === 'function') spark(mx, my, '#7cf8ff', 1);
            }
            S6HN.stats.escortMissiles += 2;
            try { Audio.SFX.missile?.(); } catch (_e) {}
          }
          S6HN.retinas.splice(i, 1);
        }
      }
      return r;
    };
  }

  window.__BOF_HARRIER_NIGHTWING_1220 = S6HN;
})();
