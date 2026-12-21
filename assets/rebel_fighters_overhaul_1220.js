'use strict';
/* ============================================================================
   REBEL FIGHTERS / ROUGH RIDERS BOSS OVERHAUL (rebel_fighters_overhaul_1220.js)
   Applies cleanly to BOTH Stage 6 Rough Riders (REBEL6) and Stage X (XREBEL).
   Zero side effects on Stages 1-5, 7-9, or Stage 6 regular waves/Harrier/Thunderhead.

   Phase 1 & Phase 2 Upgrades:
   1. Eliminates Voss turbo starvation so ALL 5 Rough Riders (Voss, Kaia, Rook,
      Jace, Nyx) cleanly rotate & showcase their signature specials every fight.
   2. Full Stage X (XREBEL) Rough Riders Parity: unlocks collision-free flight
      grid (rr65), physical airspace separation (rr45), 4-edge ricochet Prism
      Rollers (kr48), Rook's center-arena spin disc (rk50), Voss parallel orb
      rows (or44), Nyx Retina cloak + exact firing sockets (ny46/ny47),
      formation missile warnings (rr49), and Storm12 HD rider sprites — while
      preserving Stage X's Seabreak City coastal arrival & stagex music.
   3. Stage X Visual Polish: eliminates overlapping "STAGE X" / "ROUGH RIDERS"
      title collision, kills double stacked Cole dialogue boxes, and adds a
      sleek storm-dusk contrast wash over Seabreak City so ships/orbs pop!
   4. Coordinated Squad Crossfire Synergies: when Rook spins center-arena or
      Voss opens twin-cannon fire, a free flank ace (Kaia/Jace) supports with
      readable crossfire volleys + tactical callout.
   5. Visual Spectacle: contracting pilot-colored special charge halos +
      micro-rumble, Nyx holographic cloak afterimages + radar ping, pilot-down
      shockwave escalation, Decker's Golden Aegis Reflective Wall, non-blinding
      hit flashes, and FINAL ACE OVERDRIVE climax!
   ============================================================================ */
(function() {
  if (typeof window === 'undefined' || window.__BOF_REBEL_OVERHAUL_1220) return;

  const PILOT_GLOW = {
    voss: 'rgba(255, 72, 185,',
    nyx:  'rgba(185, 110, 255,',
    rook: 'rgba(255, 175, 55,',
    kaia: 'rgba(65, 240, 210,',
    jace: 'rgba(255, 120, 50,',
  };
  const PILOT_HEX = {
    voss: '#ff48bd',
    nyx:  '#b96eff',
    rook: '#ffaf37',
    kaia: '#41f0d2',
    jace: '#ff7832',
  };
  const PILOT_RING = {
    voss: 'red',
    nyx:  'purple',
    rook: 'gold',
    kaia: 'cyan',
    jace: 'orange',
  };

  const RFO = {
    clock: 0,
    wallTriggered: false,
    overdriveTriggered: false,
    nyxAmbushCount: 0,
    crossfireCount: 0,
    crossfireCd: 0,
    pilotDownCount: 0,
    spotlightHistory: [],
    specialCounts: {},
    wallHits: 0,
    nyxTrail: [],
    nyxTrailT: 0,
    base: {
      begin: typeof beginStage === 'function' ? beginStage : null,
      init: typeof rebelSquadInit === 'function' ? rebelSquadInit : null,
      tick: typeof rebelSquadTick === 'function' ? rebelSquadTick : null,
      ship: typeof fr27RebelDrawShip === 'function' ? fr27RebelDrawShip : null,
      draw: typeof rebelSquadDraw === 'function' ? rebelSquadDraw : null,
      attack: typeof rg4Attack === 'function' ? rg4Attack : null,
      round: typeof rg4Round === 'function' ? rg4Round : null,
      heavy: typeof rbal19Heavy === 'function' ? rbal19Heavy : null,
      home: typeof rr65Home === 'function' ? rr65Home : null,
      reveal: typeof rd21Reveal === 'function' ? rd21Reveal : null,
      attackKind: typeof ra4AttackKind === 'function' ? ra4AttackKind : null,
      rr33Group: typeof rr33Group === 'function' ? rr33Group : null,
      or44Own: typeof or44Own === 'function' ? or44Own : null,
      stormRider: typeof stormRider === 'function' ? stormRider : null,
      stageXArenaDraw: typeof stageXArenaDraw === 'function' ? stageXArenaDraw : null,
      drawWorld: typeof drawWorld === 'function' ? drawWorld : null,
      updatePlay: typeof updatePlay === 'function' ? updatePlay : null,
    }
  };

  function isRebelBoss(b = typeof boss !== 'undefined' ? boss : null) {
    return !!(b && !b.dead && b._rebels && Array.isArray(b._rebels.ships) && b._rebels.ships.length > 0);
  }
  function isStageXRiders(b = typeof boss !== 'undefined' ? boss : null) {
    return !!(typeof run !== 'undefined' && run.stage === 6 && run._gp4StageX &&
      b && !b.dead && b._rebels && !b._rebels.frStageX && b._rebels.ships?.length === 5);
  }
  function rankIdx() {
    if (typeof diffKey === 'undefined') return 2;
    return diffKey === 'easy' ? 0 : diffKey === 'normal' ? 1 : diffKey === 'hard' ? 2 : diffKey === 'furious' ? 3 : 4;
  }
  function isLivePilot(q) {
    return !!(q && !q.dead && q.hp > 0);
  }

  function warmStageXRiderAssets() {
    if (typeof XART === 'undefined' || typeof XART.rdy !== 'function') return;
    const keys = [
      'or44_orbs', 'rr45_entry_arrows', 'rr45_entry_star',
      'rk50_field_green', 'rk50_field_yellow', 'rk50_field_red',
      'rk50_symbol_green', 'rk50_symbol_yellow', 'rk50_symbol_red',
    ];
    if (typeof stormArt !== 'undefined' && stormArt) {
      for (const id of ['voss', 'nyx', 'rook', 'kaia', 'jace', 'flash']) {
        if (stormArt[id]?.key) keys.push(stormArt[id].key);
      }
    }
    for (const k of keys) {
      try { XART.rdy(k); } catch (_e) {}
    }
  }

  // -------------------------------------------------------------------------
  // 0. STAGE X (XREBEL) FULL ROUGH RIDERS PARITY + INTRO UI & CONTRAST FIXES
  // -------------------------------------------------------------------------
  // Enable rr33Group for Stage X ONLY once combat starts (frIntro.done === true)
  // so Stage X keeps its native Seabreak City arrival & stagex music, while
  // unlocking rr65 flight grid, rr45 airspace, kr48 ricochets, rk50 spin disc,
  // ny46/ny47 Retina cloak & sockets, and rr49 formation warnings in combat!
  if (RFO.base.rr33Group) {
    rr33Group = function(b) {
      if (RFO.base.rr33Group.apply(this, arguments)) return true;
      return !!(isStageXRiders(b) && b._rebels.frIntro?.done);
    };
  }

  // Unlock Voss's authored spinning parallel red orb rows (or44) in Stage X combat
  if (RFO.base.or44Own) {
    or44Own = function(q) {
      if (RFO.base.or44Own.apply(this, arguments)) return true;
      return !!(q?.key === 'voss' && isStageXRiders(boss) && boss._rebels.frIntro?.done && boss._rebels.ships.includes(q));
    };
  }

  // Unlock Storm12 HD Rough Rider sprites in Stage X (both intro & combat!)
  if (RFO.base.stormRider) {
    stormRider = function(q, frame, alpha = 1) {
      if (RFO.base.stormRider.apply(this, arguments)) return true;
      if (!isStageXRiders(boss) || typeof stormArt === 'undefined' || !stormArt?.[q?.key] || typeof stormBlit !== 'function') return false;
      if (typeof RR33_ART !== 'undefined' && !RR33_ART.models?.[q.key]) return false;
      const i = frame == null
        ? v31Dir(q.rfHeading ?? Math.PI / 2)
        : frame < 32 ? (frame + 24) % 32
        : frame >= 48 && frame < 72 ? 32 + (frame >= 56 ? 8 : 0) + (frame % 8) : -1;
      const pose = frame == null && i === 0 ? 32 + Math.floor(efxClock * 18) % 8 : i;
      return pose >= 0 && stormBlit(q.key, pose, q.x, q.y, 1, q.flash > 0 ? '#ffffff' : null, alpha);
    };
  }

  // Stage X Seabreak City Storm-Dusk Readability Wash:
  // Keeps coastal skyline & harbor lights crisp while giving ships, orbs,
  // Prism Rollers, lasers, and retinas razor-sharp arcade contrast!
  if (RFO.base.stageXArenaDraw) {
    stageXArenaDraw = function(dt) {
      const drawn = RFO.base.stageXArenaDraw.apply(this, arguments);
      if (drawn && typeof run !== 'undefined' && run.stage === 6 && run._gp4StageX &&
          ((typeof AP10_X !== 'undefined' && AP10_X?.intro) || isRebelBoss(boss))) {
        const W = typeof worldWidth === 'function' ? worldWidth() : (typeof VW === 'number' ? VW : 680);
        const top = typeof viewTopY === 'function' ? viewTopY() : 0;
        const h = typeof viewH === 'function' ? viewH() : (typeof VH === 'number' ? VH : 640);
        ctx.save();
        const grad = ctx.createLinearGradient(0, top, 0, top + h);
        grad.addColorStop(0, 'rgba(6, 12, 32, 0.44)');
        grad.addColorStop(0.55, 'rgba(8, 14, 34, 0.34)');
        grad.addColorStop(1, 'rgba(5, 10, 26, 0.24)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, top, W, h);
        ctx.restore();
      }
      return drawn;
    };
  }

  // Fix Stage X Intro UI Collisions:
  // 1) While CC21's "STAGE X / SEABREAK CITY" card is showing (0 < card < 3),
  //    temporarily hide AP10_X.intro during drawWorld so "ROUGH RIDERS" and
  //    Cole's box NEVER draw on top of the Stage X arrival card!
  // 2) Suppress s6Wing.line during AP10_X.intro and rebel intro dialogue so
  //    two Cole radio boxes NEVER stack on top of each other!
  if (RFO.base.drawWorld) {
    drawWorld = function(dt) {
      const cc = typeof CC21 !== 'undefined' ? CC21 : (typeof BOF_COASTAL_CITY !== 'undefined' ? BOF_COASTAL_CITY : null);
      const ap = typeof AP10_X !== 'undefined' ? AP10_X : null;
      const hideOverlap = !!(ap && ap.intro && cc && cc.card > 0 && cc.card < 3);
      if (hideOverlap) {
        const saved = ap.intro;
        ap.intro = null;
        try {
          return RFO.base.drawWorld.apply(this, arguments);
        } finally {
          ap.intro = saved;
        }
      }
      return RFO.base.drawWorld.apply(this, arguments);
    };
  }

  if (RFO.base.updatePlay) {
    updatePlay = function(dt) {
      const ap = typeof AP10_X !== 'undefined' ? AP10_X : null;
      if ((ap && ap.intro) || (isRebelBoss(boss) && !boss._rebels.frIntro?.done)) {
        if (typeof s6Wing !== 'undefined' && s6Wing && s6Wing.line) s6Wing.line = null;
      }
      return RFO.base.updatePlay.apply(this, arguments);
    };
  }

  // -------------------------------------------------------------------------
  // 1. RESTORE ACTIVE 5v5 WINGMAN SUPPRESSION FIRE IN RBAL19.cfg
  // -------------------------------------------------------------------------
  function tuneWingmanBalance() {
    if (typeof RBAL19 === 'undefined' || !RBAL19.cfg) return;
    const tuned = {
      easy:     { slots: 1, heavySlots: 1, cd: 1.32, tell: 0.44, speed: 3.1, warm: 1.12 },
      normal:   { slots: 2, heavySlots: 1, cd: 1.04, tell: 0.38, speed: 3.5, warm: 1.02 },
      hard:     { slots: 3, heavySlots: 2, cd: 0.84, tell: 0.34, speed: 3.9, warm: 0.94 },
      furious:  { slots: 3, heavySlots: 2, cd: 0.68, tell: 0.30, speed: 4.3, warm: 0.86 },
      insanity: { slots: 4, heavySlots: 2, cd: 0.60, tell: 0.28, speed: 4.5, warm: 0.82 },
    };
    for (const [k, v] of Object.entries(tuned)) {
      if (RBAL19.cfg[k]) Object.assign(RBAL19.cfg[k], v);
    }
  }
  tuneWingmanBalance();

  function resetTelemetry() {
    RFO.clock = 0;
    RFO.wallTriggered = false;
    RFO.overdriveTriggered = false;
    RFO.nyxAmbushCount = 0;
    RFO.crossfireCount = 0;
    RFO.crossfireCd = 0;
    RFO.pilotDownCount = 0;
    RFO.spotlightHistory.length = 0;
    RFO.specialCounts = {};
    RFO.wallHits = 0;
    RFO.nyxTrail.length = 0;
    RFO.nyxTrailT = 0;
  }

  if (RFO.base.begin) {
    beginStage = function() {
      resetTelemetry();
      tuneWingmanBalance();
      return RFO.base.begin.apply(this, arguments);
    };
  }

  // -------------------------------------------------------------------------
  // 2. CRISP, EXHILARATING SQUAD HP PACING (STAGE 6 & STAGE X)
  // -------------------------------------------------------------------------
  function applyCrispSquadPool(b) {
    if (!b?._rebels || b._rebels._rfoPoolTuned) return;
    b._rebels._rfoPoolTuned = true;
    const rank = rankIdx();
    const perPilotMul = [0.85, 0.82, 0.76, 0.68, 0.66][rank];
    let total = 0;
    for (const q of b._rebels.ships) {
      if (!q || q.dead) continue;
      const nhp = Math.max(180, Math.round((q.max || q.hp || 800) * perPilotMul));
      q.max = nhp;
      q.hp = Math.min(q.hp, nhp);
      q._rfoWasAlive = true;
      total += q.hp;
      if (q.rg4) {
        const initCds = { kaia: 0.45, voss: 1.6, rook: 2.2, jace: 2.8, nyx: 3.4 };
        q.rg4.cd = initCds[q.key] ?? (1.0 + q.i * 0.55);
      }
    }
    if (total > 0) {
      b.maxhp = total;
      b.hp = total;
    }
    // On Stage X combat start, ensure all 5 ships immediately begin separated cleanly
    if (isStageXRiders(b) && typeof rr45Separate === 'function') {
      try { rr45Separate(b); } catch (_e) {}
    }
  }

  if (RFO.base.init) {
    rebelSquadInit = function(b) {
      const r = RFO.base.init.apply(this, arguments);
      tuneWingmanBalance();
      resetTelemetry();
      if (typeof run !== 'undefined' && run.stage === 6 && run._gp4StageX) {
        warmStageXRiderAssets();
      }
      return r;
    };
  }

  // -------------------------------------------------------------------------
  // 3. STOP VOSS FROM STARVING THE OTHER 4 PILOTS + PRIORITY ROUND-ROBIN
  // -------------------------------------------------------------------------
  if (RFO.base.heavy) {
    rbal19Heavy = function(q) {
      if (q?.key === 'voss' && q.rg4?.act?._vs41) {
        const ph = q.rg4.act.phase;
        return ['position', 'charge', 'fire', 'turbocharge'].includes(ph);
      }
      return RFO.base.heavy.apply(this, arguments);
    };
  }

  if (RFO.base.attackKind) {
    ra4AttackKind = function(q, G) {
      if (q?.key === 'rook') {
        return ['rk38spin', 'slug', 'ram'][(q._rfoRookBook = (q._rfoRookBook ?? -1) + 1) % 3];
      }
      return RFO.base.attackKind.apply(this, arguments);
    };
  }

  if (RFO.base.round) {
    rg4Round = function(q, a, speed, kind, extra = {}) {
      const G = typeof rg4State === 'function' ? rg4State() : null;
      const owner = extra.owner || (boss?._rebels?.ships || []).find(s => s === q);
      if (G && owner && ['kaia', 'rook'].includes(owner.key) && extra._ra4Gun) {
        if (G.age < (owner._rfoGunAt || 0)) return { dead: true, x: q.x, y: q.y + 32 };
        owner._rfoGunAt = G.age + 0.52;
        if (owner.key === 'kaia' && typeof rr26Energy === 'function') {
          return rr26Energy(owner, G, a, false, q.x, q.y + 32);
        }
        if (owner.key === 'rook') {
          const z = eShootT(q.x, q.y + 30, a, Math.min(4.2, speed || 3.8), 's6tracer', { w: 7, h: 18, silent: true });
          if (z && !z.dead) Object.assign(z, { _ra4Slug: true, _rk38Round: true, _weaponProof: true, _shootable: false, _noArsenal: true, owner });
          return z;
        }
      }
      return RFO.base.round.apply(this, arguments);
    };
  }

  if (RFO.base.attack) {
    rg4Attack = function(q, R, G, forced) {
      if (!forced && isRebelBoss(boss) && G && !G.scene && !G.rd21?.fleet) {
        const live = R.ships.filter(s => isLivePilot(s) && s.rg4 && !s.rg4.act && s.stun <= 0 &&
          !(s.key === 'nyx' && typeof ny46Hidden === 'function' && ny46Hidden(s)));
        if (live.length > 0) {
          live.sort((a, b) => ((a.rg4._rfoCasts || 0) - (b.rg4._rfoCasts || 0)) ||
                              (a.key === 'kaia' ? -1 : b.key === 'kaia' ? 1 : 0) ||
                              ((a.rg4._rfoLastT || -99) - (b.rg4._rfoLastT || -99)));
          q = live[0];
          if (q.key === 'kaia' && !(q.rg4._rfoCasts > 0)) forced = 'roller';
        }
      }
      const before = q?.rg4?.act;
      const res = RFO.base.attack.call(this, q, R, G, forced);
      const A = q?.rg4?.act;
      if (A && A !== before) {
        if (q.key === 'voss' && A._vs41) {
          A.passes = rankIdx() >= 3 ? 2 : 1;
        }
        if (RFO.overdriveTriggered && A.warm) {
          A.warm = Math.max(0.78, A.warm * 0.84);
        }
        q.rg4._rfoCasts = (q.rg4._rfoCasts || 0) + 1;
        q.rg4._rfoLastT = G?.age || RFO.clock;
        const tag = q.key + ':' + A.kind;
        RFO.specialCounts[tag] = (RFO.specialCounts[tag] || 0) + 1;
        RFO.spotlightHistory.push({ t: +(G?.age || RFO.clock).toFixed(1), pilot: q.key, kind: A.kind });
        if (RFO.spotlightHistory.length > 40) RFO.spotlightHistory.shift();
      }
      return res;
    };
  }

  if (RFO.base.reveal) {
    rd21Reveal = function(q, reason) {
      const r = RFO.base.reveal.apply(this, arguments);
      if (r && q?.key === 'nyx') {
        q._rfoExposedT = 9.0;
        q._rfoUncloakFlash = 0.65;
        q._ny46Hidden = false;
        q._rd21Cloak = false;
        q.frCloak = 0;
        q._rr26Fade = 0;
        if (typeof spawnShockRing === 'function') spawnShockRing(q.x, q.y, 110, 'purple');
        if (typeof floatText === 'function') floatText(q.x, q.y - 26, 'CLOAK BURNED!', '#e5b8ff');
      }
      return r;
    };
  }

  // -------------------------------------------------------------------------
  // 4. DYNAMIC AERIAL WEAVING FOR NON-SPOTLIGHT PILOTS
  // -------------------------------------------------------------------------
  if (RFO.base.home) {
    rr65Home = function(q, age = 0) {
      const basePos = RFO.base.home.apply(this, arguments);
      if (!q || !basePos) return basePos;
      const rook = boss?._rebels?.ships?.find(s => s.key === 'rook');
      const rookSpinning = rook && !rook.dead && rook.rg4?.act?.kind === 'rk38spin' && rook.rg4.act.phase !== 'recover';
      if (rookSpinning) return basePos;
      const deadBoost = 1 + Math.min(3, RFO.pilotDownCount) * 0.12;
      const overdrive = (RFO.overdriveTriggered ? 1.38 : 1.0) * deadBoost;
      const L = (typeof camLeftX === 'function' ? camLeftX() : 0) + 54;
      const R_edge = (typeof camRightX === 'function' ? camRightX() : 680) - 54;
      const topY = typeof PLAY !== 'undefined' ? PLAY.y : 0;
      const weaveX = Math.sin(age * 1.15 * overdrive + q.i * 1.35) * 46;
      const weaveY = Math.sin(age * 2.10 * overdrive + q.i * 1.90) * 34;
      return {
        x: clamp(basePos.x + weaveX, L, R_edge),
        y: clamp(basePos.y + weaveY, topY + 68, topY + 232),
      };
    };
  }

  // -------------------------------------------------------------------------
  // 5. COORDINATED SQUAD CROSSFIRE SYNERGY ("HAMMER & ANVIL")
  //    While Rook spins center-arena or Voss fires parallel orb rows, a free
  //    flank ace (Kaia or Jace) delivers a crisp readable crossfire volley!
  // -------------------------------------------------------------------------
  function trySquadCrossfire(R, G) {
    if (rankIdx() < 2 || RFO.crossfireCd > 0 || G.scene || G.rd21?.fleet) return;
    const anchor = R.ships.find(q => isLivePilot(q) && q.rg4?.act && !q.rg4.act._rfoCrossfired &&
      ((q.key === 'rook' && q.rg4.act.kind === 'rk38spin' && q.rg4.act.phase === 'fire') ||
       (q.key === 'voss' && q.rg4.act._vs41 && q.rg4.act.phase === 'fire')));
    if (!anchor) return;
    const flank = R.ships.find(q => q !== anchor && isLivePilot(q) && !q.rg4?.act && q.stun <= 0 &&
      (q.key === 'kaia' || q.key === 'jace'));
    if (!flank) return;

    anchor.rg4.act._rfoCrossfired = true;
    RFO.crossfireCd = RFO.overdriveTriggered ? 5.0 : 6.8;
    RFO.crossfireCount++;

    const px = typeof player !== 'undefined' && player ? player.x : (camLeftX() + viewW() * 0.5);
    const py = typeof player !== 'undefined' && player ? player.y : (typeof VH === 'number' ? VH * 0.8 : 510);
    const aim = Math.atan2(py - flank.y, px - flank.x);

    if (flank.key === 'kaia' && typeof rr26Energy === 'function') {
      // 2 wide flanking cyan energy orbs framing the corridor cleanly
      for (const off of [-0.34, 0.34]) {
        const o = rr26Energy(flank, G, aim + off, false, flank.x, flank.y + 30);
        if (o && !o.dead) {
          o.vx = Math.cos(aim + off) * 230;
          o.vy = Math.sin(aim + off) * 230;
        }
      }
      if (typeof floatText === 'function') floatText(flank.x, flank.y - 26, 'PRISM FLANK!', PILOT_HEX.kaia);
      try { wm26Emit?.(flank, flank.x, flank.y + 28, aim, 'orb', '#41f0d2', { size: 32, life: 0.14 }); } catch (_e) {}
    } else if (flank.key === 'jace' && typeof rr26Energy === 'function') {
      // 3 readable solar crossfire orbs with generous weave gaps
      for (const off of [-0.32, 0, 0.32]) {
        const o = rr26Energy(flank, G, aim + off, false, flank.x, flank.y + 30);
        if (o && !o.dead) {
          o.vx = Math.cos(aim + off) * 220;
          o.vy = Math.sin(aim + off) * 220;
        }
      }
      if (typeof floatText === 'function') floatText(flank.x, flank.y - 26, 'SOLAR CROSSFIRE!', PILOT_HEX.jace);
      try { wm26Emit?.(flank, flank.x, flank.y + 28, aim, 'orb', '#ff7832', { size: 34, life: 0.14 }); } catch (_e) {}
    }
    try { Audio.SFX.enemyShoot?.(); } catch (_e) {}
  }

  // -------------------------------------------------------------------------
  // 6. MAIN SQUAD TICK: NYX AMBUSH, DECKER WALL, CROSSFIRE, PILOT-DOWN
  //    ESCALATION, OVERDRIVE, HP SYNC & LOW-HP SMOKE/SPARKS
  // -------------------------------------------------------------------------
  function triggerDeckerWall(b, G) {
    if (RFO.wallTriggered || !G || G.scene || G.rd21?.fleet) return false;
    if (typeof rr26State !== 'function') return false;
    const S = rr26State(G);
    if (S.wall) return false;
    RFO.wallTriggered = true;
    const decker = (typeof s6Wing !== 'undefined' && s6Wing?.ships)
      ? (s6Wing.ships.find(a => a.key === 'decker' && a.hp > 0) || s6Wing.ships.find(a => a.hp > 0))
      : null;
    const origin = decker ? { x: decker.x, y: decker.y - 20 } : { x: (camLeftX() + camRightX()) * 0.5, y: (typeof VH === 'number' ? VH : 640) - 96 };
    S.wall = { t: 0, cast: 0.72, build: 0.34, dur: 6.4, fade: 0.35, pulse: 0, hits: 0, caster: decker, origin };
    S.queue.push(['decker', 'HOLD FIRE! GOLDEN AEGIS REFLECTIVE WALL GOING UP!']);
    if (typeof floatText === 'function') floatText((camLeftX() + camRightX()) * 0.5, (typeof VH === 'number' ? VH : 640) * 0.45, 'GOLDEN AEGIS WALL!', '#54f0ff');
    try { Audio.SFX.shieldUp?.(); av3Sound?.('gravity_pulse', 0.9); } catch (_e) {}
    return true;
  }

  if (RFO.base.tick) {
    rebelSquadTick = function(b, dt) {
      const step = Math.min(0.05, Math.max(0, dt || 0));
      RFO.clock += step;
      if (RFO.crossfireCd > 0) RFO.crossfireCd = Math.max(0, RFO.crossfireCd - step);
      const R = b?._rebels;
      const G = R?.gang1004;
      const inCombat = !!(isRebelBoss(b) && R.frIntro?.done && G && !G.scene);

      if (inCombat) {
        applyCrispSquadPool(b);

        // NYX ACTIVE GHOSTKNIFE AMBUSH CLOCK + HOLOGRAPHIC TRAIL RECORDING
        const nyx = R.ships.find(q => q.key === 'nyx' && isLivePilot(q));
        if (nyx) {
          if (nyx._rfoUncloakFlash > 0) nyx._rfoUncloakFlash = Math.max(0, nyx._rfoUncloakFlash - step);
          if (nyx._rfoAmbushCd == null) nyx._rfoAmbushCd = 7.5;
          if (nyx._rfoExposedT > 0) {
            nyx._rfoExposedT -= step;
            nyx._ny46Hidden = false;
            nyx._rd21Cloak = false;
            nyx.frCloak = 0;
            nyx._rr26Fade = 0;
            if (nyx._rfoExposedT <= 0 && !nyx.rg4?.act) {
              if (R.ships.some(s => s !== nyx && isLivePilot(s))) {
                if (typeof ny46Cloak === 'function') ny46Cloak(nyx);
                nyx._rfoAmbushCd = RFO.overdriveTriggered ? 6.5 : [11.5, 10.5, 9.5, 8.2, 7.5][rankIdx()];
              }
            }
          } else if (nyx._ny46Hidden) {
            // Record optical-cloak holographic breadcrumb trail while stealthed
            RFO.nyxTrailT += step;
            if (RFO.nyxTrailT >= 0.065) {
              RFO.nyxTrailT = 0;
              RFO.nyxTrail.push({ x: nyx.x, y: nyx.y, life: 0.45 });
              if (RFO.nyxTrail.length > 7) RFO.nyxTrail.shift();
            }
            const othersAlive = R.ships.some(s => s !== nyx && isLivePilot(s));
            nyx._rfoAmbushCd -= step * (othersAlive ? 1.0 : 2.6);
            if (nyx._rfoAmbushCd <= 0 && !G.rd21?.fleet) {
              nyx._ny46Hidden = false;
              nyx._ny46Revealing = 0;
              nyx._rd21Cloak = false;
              nyx.frCloak = 0;
              nyx._rr26Fade = 0;
              nyx._rfoExposedT = othersAlive ? 5.8 : 999;
              nyx._rfoUncloakFlash = 0.65;
              nyx.rg4.cd = 0.05;
              RFO.nyxAmbushCount++;
              if (typeof spawnShockRing === 'function') spawnShockRing(nyx.x, nyx.y, 95, 'purple');
              if (typeof floatText === 'function') floatText(nyx.x, nyx.y - 24, othersAlive ? 'NYX AMBUSH!' : 'NYX UNCLOAKED!', '#d8a6ff');
              try { av3Sound?.('teleport_in', 0.8); } catch (_e) {}
              if (!nyx.rg4.act) {
                try { rg4Attack(nyx, R, G, 'cloak'); } catch (_e) {}
              }
            }
          }
        }
        // Decay Nyx trail ghosts
        for (let i = RFO.nyxTrail.length - 1; i >= 0; i--) {
          RFO.nyxTrail[i].life -= step;
          if (RFO.nyxTrail[i].life <= 0) RFO.nyxTrail.splice(i, 1);
        }

        // COORDINATED SQUAD CROSSFIRE SYNERGY
        trySquadCrossfire(R, G);

        // DECKER'S GOLDEN AEGIS REFLECTIVE WALL TRIGGER (Mid-Fight Phase 2!)
        const deadCount = R.ships.filter(q => q.dead).length;
        const aliveCount = R.ships.length - deadCount;
        if (!RFO.wallTriggered && !R.frStageX && G.age > 16 && (deadCount >= 2 || (G.gang && G.age > 24)) && aliveCount >= 2) {
          triggerDeckerWall(b, G);
        }

        // FINAL ACE OVERDRIVE (When <= 2 Rough Riders remain!)
        if (!RFO.overdriveTriggered && aliveCount > 0 && aliveCount <= 2 && R.ships.length >= 3) {
          RFO.overdriveTriggered = true;
          const lead = R.ships.find(isLivePilot);
          if (lead) {
            if (typeof rf28Callout === 'function') rf28Callout(R, 'FINAL ACE OVERDRIVE!', lead.x, lead.y + 62, PILOT_HEX[lead.key] || '#ff55aa', 2.4, 8);
            if (typeof spawnShockRing === 'function') spawnShockRing(lead.x, lead.y, 130, 'red');
          }
          if (typeof s6WingSay === 'function') s6WingSay('VOSS', 'YOU TOOK DOWN MY SQUAD... FULL OVERDRIVE! NO HOLDING BACK!');
          try { Audio.SFX.bossPhase?.(); } catch (_e) {}
        }

        // Faster special tempo during Final Ace Overdrive + Smoke/Sparks on wounded pilots
        for (const q of R.ships) {
          if (!isLivePilot(q)) continue;
          if (RFO.overdriveTriggered && q.rg4 && !q.rg4.act && q.rg4.cd > 0) {
            q.rg4.cd = Math.max(0, q.rg4.cd - step * 0.45);
          }
          if (q.hp < q.max * 0.45 && !(q._ny46Hidden)) {
            q._rfoSmokeCd = (q._rfoSmokeCd || 0) - step;
            if (q._rfoSmokeCd <= 0 && typeof spark === 'function') {
              q._rfoSmokeCd = q.hp < q.max * 0.22 ? 0.10 : 0.22;
              spark(q.x + (Math.random() - 0.5) * 28, q.y + (Math.random() - 0.5) * 18, q.hp < q.max * 0.22 ? '#ff6622' : '#aaaaaa', 1);
            }
          }
        }

        if (G.rd21 && !G.rd21.fleet && G.rd21._rfoLastCycle !== G.rd21.cycle) {
          G.rd21._rfoLastCycle = G.rd21.cycle;
          G.rd21.next = Math.max(G.rd21.next || 0, G.age + 15.5);
        }

        if (G.rr26?.wall?.hits) RFO.wallHits = Math.max(RFO.wallHits, G.rr26.wall.hits);
      }

      const r = RFO.base.tick.apply(this, arguments);

      // PILOT-DOWN SHOCKWAVE ESCALATION + HP SYNC
      if (inCombat && b._rebels.ships.length) {
        for (const q of b._rebels.ships) {
          if (q._rfoWasAlive && (q.dead || q.hp <= 0)) {
            q._rfoWasAlive = false;
            RFO.pilotDownCount++;
            if (typeof spawnShockRing === 'function') {
              spawnShockRing(q.x, q.y, 125, PILOT_RING[q.key] || 'orange');
            }
            if (typeof floatText === 'function') {
              floatText(q.x, q.y - 18, (q.key || 'ACE').toUpperCase() + ' DOWN!', PILOT_HEX[q.key] || '#ffffff');
            }
            for (const ally of b._rebels.ships) {
              if (isLivePilot(ally) && ally.rg4 && !ally.rg4.act && ally.rg4.cd > 0.4) {
                ally.rg4.cd = Math.max(0.35, ally.rg4.cd - 0.65);
              }
            }
          }
        }
        const sumHp = b._rebels.ships.reduce((s, q) => s + (q.dead ? 0 : Math.max(0, q.hp)), 0);
        if (sumHp <= 0 && !b.dead) { b.hp = 0; }
      }
      return r;
    };
  }

  // -------------------------------------------------------------------------
  // 7. VISUAL SPECTACLE: NON-BLINDING HIT FLASHES, PILOT GLOW, CONTRACTING
  //    CHARGE HALO + MICRO-RUMBLE, NYX HOLOGRAPHIC AFTERIMAGES & RADAR PING!
  // -------------------------------------------------------------------------
  function drawContractingChargeHalo(q, A, glowCol, hexCol) {
    if (!A || !['charge', 'turbocharge'].includes(A.phase)) return;
    if (q.key === 'rook' && A.kind === 'rk38spin') return; // Rook uses full authored rk50 disc
    const warm = Math.max(0.15, A.warm || 0.9);
    const prog = clamp((A.t || 0) / warm, 0, 1);
    const rad = lerp(66, 22, prog);
    const rot = RFO.clock * 4.2 + q.i;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = glowCol + (0.35 + prog * 0.55).toFixed(3) + ')';
    ctx.lineWidth = 2 + prog * 1.5;
    ctx.beginPath();
    ctx.arc(q.x, q.y, rad, 0, Math.PI * 2);
    ctx.stroke();
    // 4 rotating tactical lock-on ticks around the contracting ring
    ctx.strokeStyle = hexCol;
    ctx.globalAlpha = 0.45 + prog * 0.5;
    ctx.lineWidth = 2.2;
    for (let k = 0; k < 4; k++) {
      const a = rot + k * (Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(q.x + Math.cos(a) * (rad - 6), q.y + Math.sin(a) * (rad - 6));
      ctx.lineTo(q.x + Math.cos(a) * (rad + 7), q.y + Math.sin(a) * (rad + 7));
      ctx.stroke();
    }
    ctx.restore();
  }

  if (RFO.base.ship) {
    fr27RebelDrawShip = function(q) {
      if (!q || q.dead || !isRebelBoss(boss)) return RFO.base.ship.apply(this, arguments);
      const R = boss._rebels;
      const inCombat = !!R.frIntro?.done;

      // Visible Optical-Cloak Holographic Afterimages + Violet Radar Ping for Stealthed Nyx!
      if (inCombat && q.key === 'nyx' && q._ny46Hidden) {
        const cycle = (RFO.clock * 0.42) % 1;
        const pulse = 0.5 + 0.5 * Math.sin(RFO.clock * 7.5);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        // Fading holographic chevron afterimages along Nyx's stealth flight path
        for (const pt of RFO.nyxTrail) {
          const a = clamp(pt.life / 0.45, 0, 1) * 0.34;
          ctx.strokeStyle = 'rgba(195, 125, 255,' + a.toFixed(3) + ')';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(pt.x, pt.y + 16);
          ctx.lineTo(pt.x - 13, pt.y - 10);
          ctx.lineTo(pt.x, pt.y - 4);
          ctx.lineTo(pt.x + 13, pt.y - 10);
          ctx.closePath();
          ctx.stroke();
        }
        // Expanding violet radar ping ring every ~2.4s so players spot & Retina-lock her!
        if (cycle < 0.45) {
          const u = cycle / 0.45;
          ctx.strokeStyle = 'rgba(205, 135, 255,' + ((1 - u) * 0.62).toFixed(3) + ')';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(Math.round(q.x), Math.round(q.y), 14 + u * 46, 0, Math.PI * 2);
          ctx.stroke();
        }
        // Subtle ghostly optical-cloak shimmer core
        const g = ctx.createRadialGradient(q.x, q.y, 2, q.x, q.y, 28);
        g.addColorStop(0, 'rgba(220, 165, 255,' + (0.34 * pulse).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(130, 60, 255, 0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(q.x, q.y, 28, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        return false;
      }

      const savedFlash = q.flash || 0;
      const A = q.rg4?.act;
      const isCharging = !!(A && ['charge', 'turbocharge'].includes(A.phase));
      const activeSpecial = !!(A && ['charge', 'turbocharge', 'fire'].includes(A.phase));
      const glowCol = PILOT_GLOW[q.key] || 'rgba(120, 225, 255,';
      const hexCol = PILOT_HEX[q.key] || '#78e1ff';

      // Pilot-colored living emissive aura behind ship + contracting charge halo
      if (inCombat) {
        const speed = activeSpecial ? 24 : RFO.overdriveTriggered ? 16 : 7.5;
        const p = 0.55 + 0.45 * Math.sin(RFO.clock * speed + q.i * 1.4);
        const rad = activeSpecial ? 48 : RFO.overdriveTriggered ? 42 : 29;
        const alpha = activeSpecial ? 0.56 : RFO.overdriveTriggered ? 0.44 : 0.25;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(q.x, q.y, 4, q.x, q.y, rad);
        g.addColorStop(0, glowCol + (alpha * p).toFixed(3) + ')');
        g.addColorStop(0.55, glowCol + (alpha * 0.42 * p).toFixed(3) + ')');
        g.addColorStop(1, glowCol + '0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(q.x, q.y, rad, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        if (isCharging) drawContractingChargeHalo(q, A, glowCol, hexCol);

        // Nyx uncloak ambush hex-burst flash ring
        if (q.key === 'nyx' && q._rfoUncloakFlash > 0) {
          const u = 1 - q._rfoUncloakFlash / 0.65;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = 'rgba(215, 145, 255,' + ((1 - u) * 0.85).toFixed(3) + ')';
          ctx.lineWidth = 3 * (1 - u * 0.5);
          ctx.beginPath();
          ctx.arc(q.x, q.y, 20 + u * 64, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Subtle micro-rumble during final 35% of special charge wind-up
      let rumbleX = 0, rumbleY = 0;
      if (inCombat && isCharging && A.warm > 0 && (A.t / A.warm) > 0.65) {
        rumbleX = (Math.random() - 0.5) * 3.0;
        rumbleY = (Math.random() - 0.5) * 3.0;
      }

      if (savedFlash > 0 && inCombat) {
        q.flash = 0;
        q.x += rumbleX; q.y += rumbleY;
        let out;
        try { out = RFO.base.ship.apply(this, arguments); } finally {
          q.x -= rumbleX; q.y -= rumbleY;
          q.flash = savedFlash;
        }
        const isFire = typeof hitFlashColor === 'function' && String(hitFlashColor(q)).toLowerCase().includes('ff4');
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const rg = ctx.createRadialGradient(q.x, q.y, 4, q.x, q.y, 44);
        const fa = Math.min(isFire ? 0.62 : 0.36, savedFlash * 3.0);
        rg.addColorStop(0, isFire ? 'rgba(255,95,45,' + fa.toFixed(3) + ')' : 'rgba(230,248,255,' + fa.toFixed(3) + ')');
        rg.addColorStop(0.7, isFire ? 'rgba(255,55,20,' + (fa * 0.45).toFixed(3) + ')' : 'rgba(140,220,255,' + (fa * 0.4).toFixed(3) + ')');
        rg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = rg;
        ctx.beginPath(); ctx.arc(q.x, q.y, 44, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        return out;
      }

      if (rumbleX || rumbleY) {
        q.x += rumbleX; q.y += rumbleY;
        try { return RFO.base.ship.apply(this, arguments); } finally { q.x -= rumbleX; q.y -= rumbleY; }
      }
      return RFO.base.ship.apply(this, arguments);
    };
  }

  window.__BOF_REBEL_OVERHAUL_1220 = RFO;
})();
