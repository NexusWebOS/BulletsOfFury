'use strict';
/* ============================================================================
   STAGE 6 UNIFIED WAVE & ENEMY AI DIRECTOR (stage6_overhaul_1220.js)
   Bullets of Fury — Coherent Aerial Choreography, Distinct Enemy Roles & Polish
   Scope: STRICTLY run.stage === 6 && !run._gp4StageX (zero side effects on
          Stages 1-5, 7-9, or Mike's authored bosses/minibosses).

   1. UNIFIED STAGE 6 WAVE SCORE (replaces overlapping multi-spawner soup):
      - Preserves all 5 authored CA111 beats (11.5s warbombs, 18s top Cloud
        Carriers, 40s bottom Cloud Carriers, 49s Nuclear Carrier, 62s Laser
        Carrier) and Mike's Razorwake / Siege Fortress / Thunderhead / Harrier.
      - Delivers ONE clear, readable, escalating arcade formation per beat
        with clean pacing gates and difficulty-scaled air caps (4 / 5 / 6).
      - Suppresses S6R10 mid-boss/mid-carrier random interference.
   2. DISTINCT ENEMY CLASS ROLES (every aircraft makes tactical sense):
      - l6v_s0 (Navy Interceptor): fast curving dogfighter, twin amber MG bursts.
      - l6v_s2 (Teal Rocket-Striker): diagonal echelon launching shootable
        curving storm micro-rockets (distinct from MG interceptors!).
      - l6v_r0 / l6v_b0 (Blackice Hunter): crimson-glow night-ops ace with
        reactive evasion juke and crisp 3-round high-velocity bursts.
      - s6_chromium_ace (Chromium Mirror-Ace): dedicated wave slots, single-
        break hex shield, evasion jukes, and wall-ricocheting Mirror-Orbs.
      - s6_sky_gunship (Modular Sky Gunship Corvette): dedicated heavy escort
        slots with 2 destructible twin-barrel wing turrets, narrow sightline
        tells, Storm Flak Orbs, and retina-locked curving missiles.
      - Zero hovering stasis: s6lancer/s6thunder/s6turbine glide smoothly and
        peel off cleanly; s6cyclone banks smoothly instead of spinning in place.
   3. VISUAL POLISH:
      - Non-blinding pulsed hit flashes across all Stage 6 airframes, Sky
        Gunship, and Cloud Carriers (zero solid-white blobs or pale washout).
      - Zero-Gen living emissive glow + optical cloak thruster eyes + crisp
        World-Space Segmented HP Bars on all Elites, Aces & Cloud Carriers.
   ============================================================================ */
(function() {
  if (typeof window === 'undefined' || window.__BOF_STAGE6_OVERHAUL_1220) return;

  const HQ_BASE = 'assets/game/levels/stage_06/hq_overhaul/';
  const HQ_ASSETS = {
    s6hq_chrome_hull:    HQ_BASE + 'chromium_ace_hull.png',
    s6hq_chrome_shield:  HQ_BASE + 'chromium_ace_shield.png',
    s6hq_chrome_orb:     HQ_BASE + 'chromium_orb_strip.png',
    s6hq_chrome_thr:     HQ_BASE + 'chromium_thruster_strip.png',
    s6hq_gunship_hull:   HQ_BASE + 'sky_gunship_hull.png',
    s6hq_gunship_wreck:  HQ_BASE + 'sky_gunship_wreck.png',
    s6hq_gunship_tur_l:  HQ_BASE + 'sky_gunship_turret_l.png',
    s6hq_gunship_tur_r:  HQ_BASE + 'sky_gunship_turret_r.png',
    s6hq_flak_orb:       HQ_BASE + 'sky_flak_orb_strip.png',
  };
  const HQ_KEYS = Object.keys(HQ_ASSETS);
  if (typeof XART !== 'undefined' && XART._src) {
    for (const [k, p] of Object.entries(HQ_ASSETS)) XART._src[k] = p;
  }

  const ELITE_TYPES = new Set([
    'xelite_glacierlance', 'xelite_tempest', 'xelite_solarwarden', 'xelite_hivewing',
    'l6v_b0', 's6cyclone', 's6_chromium_ace', 's6_sky_gunship'
  ]);
  const HEAVY_AIR = new Set(['l6v_b0', 's6_sky_gunship', 's6cyclone']);

  const S6O = {
    clock: 0,
    clearedForMini: false,
    clearedForBoss: false,
    sepPushes: 0,
    jukes: 0,
    tealRocketsFired: 0,
    chromiumSpawns: 0,
    chromiumShieldBreaks: 0,
    mirrorOrbRicochets: 0,
    gunshipSpawns: 0,
    gunshipTurretsDestroyed: 0,
    eliteBarDraws: 0,
    wavesFired: [],
    retinas: [],
    streaks: [],
    bounceRings: [],
    smokes: [],
    base: {
      load: typeof stageLoadBegin === 'function' ? stageLoadBegin : null,
      begin: typeof beginStage === 'function' ? beginStage : null,
      plan: typeof buildStagePlan === 'function' ? buildStagePlan : null,
      update: typeof updatePlay === 'function' ? updatePlay : null,
      drawEnemy: typeof drawEnemy === 'function' ? drawEnemy : null,
      hitEnemy: typeof hitEnemy === 'function' ? hitEnemy : null,
      drawBullets: typeof drawBullets === 'function' ? drawBullets : null,
      r46DrawBody: typeof r46DrawBody === 'function' ? r46DrawBody : null,
      stormGale: typeof stormGale === 'function' ? stormGale : null,
      stormCloud: typeof stormCloud === 'function' ? stormCloud : null,
      bg6Draw: typeof bg6Draw === 'function' ? bg6Draw : null,
      eShootT: typeof eShootT === 'function' ? eShootT : null,
    }
  };

  function isS6() {
    return typeof run !== 'undefined' && run && run.stage === 6 && !run._gp4StageX;
  }
  function rankIdx() {
    if (typeof diffKey === 'undefined') return 1;
    return diffKey === 'easy' ? 0 : diffKey === 'normal' ? 1 : diffKey === 'hard' ? 2 : diffKey === 'furious' ? 3 : 4;
  }
  function isLive(e) {
    return !!e && !e.dead && e.hp > 0 && e._dyingT == null;
  }
  function isProtectedActor(e) {
    return !!(e && (
      e._boss || e.boss || e._mini || e._amini || e._rebels ||
      e._ca111 || e._sc12 || e._sc12DeathOwner || e._fb112 || e._carrier17 || e._cargo13
    ));
  }
  function carrierBusy() {
    const ca = typeof CA111 !== 'undefined' && CA111 && !!CA111.active && !!(CA111.active.actor || CA111.active.group);
    const cc = typeof CC111 !== 'undefined' && CC111 && CC111.carriers && CC111.carriers.some(c => !c.done);
    return ca || cc;
  }
  function warbombLive() {
    return !!(typeof CA111 !== 'undefined' && CA111 && CA111.actors && CA111.actors.some(a => a && !a.dead && a._ca111?.kind === 'warbomb'));
  }
  function bossOrSceneBusy() {
    const opening = typeof s6OpeningActive === 'function' && s6OpeningActive();
    const sub = typeof subBossActive !== 'undefined' && subBossActive && subBoss && !subBoss.dead;
    const bos = typeof bossActive !== 'undefined' && bossActive && boss && !boss.dead;
    const warn = typeof warnT !== 'undefined' && warnT > 0 && (warnKind === 'sub' || warnKind === 'boss');
    const rival = typeof Rival24 !== 'undefined' && Rival24 && Rival24.duel;
    return !!(opening || sub || bos || warn || rival || (typeof bossWarned !== 'undefined' && bossWarned));
  }
  function liveRegularAir() {
    if (typeof enemies === 'undefined' || !enemies) return [];
    return enemies.filter(e => isLive(e) && !e.ground && !isProtectedActor(e) && !e._s6Retreat);
  }
  function warmAllHQ() {
    if (typeof XART === 'undefined' || !XART.rdy) return;
    for (const k of HQ_KEYS) XART.rdy(k);
  }
  function fireTintFor(e) {
    const col = typeof hitFlashColor === 'function' ? hitFlashColor(e) : '#ffffff';
    const isFire = col && (col.toLowerCase() === '#ff4422' || col.toLowerCase() === '#ff5522' || col.toLowerCase().includes('ff3') || col.toLowerCase().includes('ff4'));
    return { col: col || '#dff6ff', alpha: isFire ? 0.62 : 0.34 };
  }

  if (S6O.base.load) {
    stageLoadBegin = function(n, keys) {
      return S6O.base.load.call(this, n, n === 6 ? [...(keys || []), ...HQ_KEYS] : keys);
    };
  }

  if (S6O.base.begin) {
    beginStage = function(n) {
      if (n === 6) {
        S6O.clock = 0;
        S6O.clearedForMini = false;
        S6O.clearedForBoss = false;
        S6O.sepPushes = 0;
        S6O.jukes = 0;
        S6O.tealRocketsFired = 0;
        S6O.chromiumSpawns = 0;
        S6O.chromiumShieldBreaks = 0;
        S6O.mirrorOrbRicochets = 0;
        S6O.gunshipSpawns = 0;
        S6O.gunshipTurretsDestroyed = 0;
        S6O.eliteBarDraws = 0;
        S6O.wavesFired.length = 0;
        S6O.retinas.length = 0;
        S6O.streaks.length = 0;
        S6O.bounceRings.length = 0;
        S6O.smokes.length = 0;
        warmAllHQ();
      }
      return S6O.base.begin.apply(this, arguments);
    };
  }

  // =========================================================================
  // 1. UNIFIED COHERENT STAGE 6 WAVE SCORE (ONE CLEAR FORMATION PER BEAT!)
  // =========================================================================
  function spawnFormationJet(type, lane, depth, profile) {
    const L = typeof camLeftX === 'function' ? camLeftX() : 0;
    const R = typeof camRightX === 'function' ? camRightX() : 680;
    const topY = typeof viewTopY === 'function' ? viewTopY() : 0;
    const x = L + (R - L) * lane;
    const e = spawnEnemy(type, x, topY - 64 - (depth || 0), { _stage6Approach: profile || 'peel', _side: lane < 0.5 ? 1 : -1 });
    if (e && typeof S611 !== 'undefined' && S611.jetModels && S611.jetModels[type] && typeof stormSortie === 'function') {
      stormSortie(e, profile === 'late');
    }
    return e;
  }

  if (S6O.base.plan) {
    buildStagePlan = function(n) {
      const raw = S6O.base.plan.apply(this, arguments);
      if (n !== 6 || (typeof run !== 'undefined' && run && run._gp4StageX)) return raw;

      // Preserve ALL authored CA111 set-piece beats (11.5s warbombs, 18s & 40s Cloud Carriers, 49s & 62s Strategic Carriers)
      // and any post-60s route/boss beats — replace ONLY the overlapping filler soup with our clean, logical 4-act score!
      const out = (raw || []).filter(w => w._ca111 || w.t >= 60);
      const rank = rankIdx();
      const hard = rank >= 2, furious = rank >= 3;
      const airCap = [4, 4, 5, 6, 7][rank];

      function wave(t, name, fn, allowDuringCarrier) {
        let sent = false;
        out.push({
          t, s6DirectorWave: name,
          fn() {
            if (sent || bossOrSceneBusy()) return;
            if (!allowDuringCarrier && (carrierBusy() || warbombLive())) return;
            if (typeof stageTimer === 'number' && stageTimer - t > 3.2) { sent = true; return; }
            if (liveRegularAir().length >= airCap) return;
            sent = true;
            S6O.wavesFired.push({ t: Number((stageTimer || 0).toFixed(1)), name });
            fn();
          }
        });
      }

      // ---- ACT I: Opening Sky Skirmish (0.6s .. 11.4s) ----
      // Wave 1: Navy Interceptor Vanguard Split (teaches fast MG dogfighters)
      wave(0.6, 'navy-vanguard-split', () => {
        spawnFormationJet('l6v_s0', 0.22, 0, 'peel');
        spawnFormationJet('l6v_s0', 0.78, 36, 'peel');
        if (furious) spawnFormationJet('l6v_s0', 0.50, 96, 'late');
      });

      // Wave 2: Teal Rocket-Bomber Diagonal Echelon (distinct curving shootable rockets!)
      wave(3.6, 'teal-rocket-echelon', () => {
        spawnFormationJet('l6v_s2', 0.76, 0, 'peel');
        spawnFormationJet('l6v_s2', 0.52, 68, 'peel');
        if (hard) spawnFormationJet('l6v_s2', 0.28, 136, 'peel');
      });

      // Wave 3: DEDICATED CHROMIUM MIRROR-ACE DUEL (uncluttered airspace!)
      wave(6.6, 'chromium-ace-duel', () => {
        spawnChromiumAce(1);
        spawnFormationJet('l6v_s0', 0.22, 72, 'peel');
        if (furious) spawnFormationJet('l6v_s0', 0.78, 118, 'peel');
      });
      // (11.5s: Authored CA111 Warbomb Overflight owns the sky cleanly!)

      // ---- ACT II: Heavy Escort, Top Cloud Carriers & Night-Ops Ambush (13.4s .. 32.0s) ----
      // Wave 4: DEDICATED MODULAR SKY GUNSHIP CORVETTE ESCORT (centerpiece heavy cruiser!)
      wave(13.4, 'sky-gunship-escort', () => {
        spawnSkyGunship(-1);
        spawnFormationJet('l6v_s2', 0.80, 56, 'peel');
      });
      // (18.0s: Authored Top Cloud Carrier Pair owns the sky cleanly!)

      // Wave 5: Glacier Lance Ace Squadron (clean post-carrier duel)
      wave(21.6, 'glacier-ace-squad', () => {
        spawnFormationJet('xelite_glacierlance', 0.50, 0, 'peel');
        spawnFormationJet('l6v_s0', 0.20, 82, 'peel');
        if (hard) spawnFormationJet('l6v_s0', 0.80, 116, 'peel');
      });

      // Wave 6: Blackice Night-Ops Hunter Pincer + Stealth Pass
      wave(25.2, 'blackice-pincer', () => {
        spawnFormationJet('l6v_r0', 0.24, 0, 'late');
        spawnFormationJet('l6v_r0', 0.76, 52, 'late');
        if (furious) spawnFormationJet('l6v_b0', 0.50, 128, 'peel');
        if (typeof fb2FlightPlan === 'function' && (!fb2Flights || !fb2Flights.length)) {
          const q = fb2FlightPlan('east');
          if (q) q._cp22Mode = 'rain';
        }
      });

      // Wave 7: Twin Chromium Interceptor Crescendo (peels cleanly before Razorwake @ 33.7s!)
      wave(28.8, 'chromium-twin-crescendo', () => {
        spawnChromiumAce(-1);
        if (hard) spawnChromiumAce(1);
        else spawnFormationJet('l6v_s2', 0.74, 70, 'peel');
      });
      // (33.7s: Authored Solo Miniboss RAZORWAKE / SIEGE FORTRESS owns the arena 100% cleanly!)

      // ---- ACT IV: Post-Miniboss Heavy Counterattack -> Bottom Carriers -> Strategic Carriers ----
      // Wave 8: Heavy Gunship + Tempest Ace Counterattack
      wave(35.2, 'post-mini-gunship-tempest', () => {
        spawnSkyGunship(1);
        spawnFormationJet('xelite_tempest', 0.24, 72, 'peel');
      });
      // (40.0s: Authored Bottom Cloud Carrier Pair owns the sky cleanly!)

      // Wave 9: Solar Warden + Chromium Ace Elite Wing
      wave(42.8, 'solar-chromium-wing', () => {
        spawnFormationJet('xelite_solarwarden', 0.72, 0, 'peel');
        spawnChromiumAce(-1);
      });

      // Wave 10: High-Speed Blackice Overflight Bank into Nuclear Carrier
      wave(46.0, 'blackice-bank-rush', () => {
        if (typeof S6R10 !== 'undefined' && S6R10 && typeof S6R10.bank === 'function') {
          S6R10.bank(true, 'l6v_r0', furious ? 3 : 2);
        } else {
          spawnFormationJet('l6v_r0', 0.25, 0, 'peel');
          spawnFormationJet('l6v_r0', 0.75, 56, 'peel');
        }
      });
      // (49.0s: Authored Nuclear Strategic Carrier BC1206!)

      // Wave 11: Crisp Breather Skirmish between Nuclear & Laser Strategic Carriers
      wave(55.0, 'carrier-gap-skirmish', () => {
        spawnFormationJet('l6v_s0', 0.25, 0, 'peel');
        spawnFormationJet('l6v_s2', 0.75, 48, 'peel');
        if (furious) spawnChromiumAce(1);
      });
      // (62.0s: Authored Laser Strategic Carrier BC1206 -> Route Choice -> Final Boss!)

      return out.sort((a, b) => a.t - b.t);
    };
  }

  // =========================================================================
  // 2. TRUE ENEMY ROLE DIFFERENTIATION (TEAL ROCKET-STRIKERS & BLACKICE ACES)
  // =========================================================================
  if (S6O.base.eShootT) {
    eShootT = function(x, y, a, speed, kind, opt) {
      const owner = (opt && opt.owner) || (typeof ai27Context !== 'undefined' ? ai27Context : null);
      if (isS6() && owner && !isProtectedActor(owner)) {
        // Teal Tactical Strikers (l6v_s2) fire shootable curving storm micro-rockets instead of plain MG slugs!
        if (owner.type === 'l6v_s2' && !owner._s6TealRocketLock && kind !== 'emissile') {
          owner._s6TealShotN = (owner._s6TealShotN || 0) + 1;
          if (owner._s6TealShotN % 2 === 1) {
            owner._s6TealRocketLock = true;
            try {
              const tgt = (typeof targetShip === 'function' ? targetShip(x, y) : player) || { x: 340, y: 500 };
              const aim = Math.atan2(tgt.y - y, tgt.x - x);
              const q = S6O.base.eShootT.call(this, x, y, aim, 2.75 + rankIdx() * 0.18, 'emissile', {
                ...(opt || {}), w: 10, h: 18, owner
              });
              if (q && !q.dead) {
                q._shootable = true;
                q._weaponProof = false;
                q.homing = true;
                q.hp = 1;
                q._s6TealRocket = true;
                S6O.tealRocketsFired++;
              }
              return q;
            } finally {
              owner._s6TealRocketLock = false;
            }
          }
        }
      }
      return S6O.base.eShootT.apply(this, arguments);
    };
  }

  // =========================================================================
  // 3. NON-BLINDING HIT FLASHES + LIVING PIXEL GLOW FOR EXISTING STAGE 6 UNITS
  // =========================================================================
  if (S6O.base.r46DrawBody) {
    r46DrawBody = function(e) {
      if (!isS6() || !e || isProtectedActor(e)) {
        return S6O.base.r46DrawBody.apply(this, arguments);
      }
      const m = typeof s611M === 'function' ? s611M(e) : null;
      if (!m || m.preservedWind) return S6O.base.r46DrawBody.apply(this, arguments);
      const savedFlash = e.flash || 0;
      if (savedFlash > 0) e.flash = 0;
      let out;
      try { out = S6O.base.r46DrawBody.apply(this, arguments); } finally { if (savedFlash > 0) e.flash = savedFlash; }

      const B = m.bank, a = typeof r46Angle === 'function' ? r46Angle(e) : Math.PI / 2;
      const span = typeof r46Span === 'function' ? r46Span(e) : 64;
      const size = span * B.cell / B.span;

      // Distinct class-colored Zero-Gen living emissive glow (Navy=Cyan, Teal=Mint, Blackice=Crimson-Amber)
      if (e._dyingT == null) {
        const isBlack = m === (typeof S611_ART !== 'undefined' && S611_ART.models?.fighter_black);
        const isTeal  = m === (typeof S611_ART !== 'undefined' && S611_ART.models?.fighter_teal);
        const firing = (e._r46 && S6O.clock - (e._r46.fireAt || -9) < 0.25);
        const pulse = (firing ? 0.85 : 0.45) + 0.35 * Math.sin(S6O.clock * (firing ? 24 : 7.5) + e.x * 0.04);
        const col = isBlack ? 'rgba(255,115,65,' : isTeal ? 'rgba(85,255,220,' : 'rgba(95,215,255,';
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const rad = span * 0.26;
        const g = ctx.createRadialGradient(e.x, e.y, 1, e.x, e.y, rad);
        g.addColorStop(0, col + (0.34 * pulse).toFixed(3) + ')');
        g.addColorStop(0.6, col + (0.12 * pulse).toFixed(3) + ')');
        g.addColorStop(1, col + '0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(e.x, e.y, rad, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      if (savedFlash > 0 && typeof r46Blit === 'function') {
        const tf = fireTintFor(e);
        r46Blit(B, 0, a, e.x, e.y, size, tf.col, Math.min(tf.alpha * 0.85, savedFlash * 2.8));
      }
      return out;
    };
  }

  if (S6O.base.stormGale) {
    stormGale = function(e, a) {
      if (!isS6() || !e || isProtectedActor(e)) {
        return S6O.base.stormGale.apply(this, arguments);
      }
      const savedFlash = e.flash || 0;
      e.flash = 0;
      let out;
      try { out = S6O.base.stormGale.call(this, e, a); } finally { e.flash = savedFlash; }

      const isAce = /^xelite_/.test(e.type || '');
      if (e._dyingT == null) {
        const pulse = 0.55 + 0.45 * Math.sin(S6O.clock * (isAce ? 10 : 7) + e.x * 0.03);
        const col = e.type === 'xelite_solarwarden' ? 'rgba(255,210,75,' :
                    e.type === 'xelite_tempest' ? 'rgba(190,120,255,' : 'rgba(95,235,255,';
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const rad = isAce ? 26 : 16;
        const g = ctx.createRadialGradient(e.x, e.y, 1, e.x, e.y, rad);
        g.addColorStop(0, col + (0.42 * pulse).toFixed(3) + ')');
        g.addColorStop(0.55, col + (0.16 * pulse).toFixed(3) + ')');
        g.addColorStop(1, col + '0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(e.x, e.y, rad, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      if (savedFlash > 0 && typeof stormBlit === 'function') {
        const role = e.type === 's6turbine' ? 'turbine' : (e.type || '').replace(/^xelite_/, '');
        const name = ['turbine', 'tempest', 'glacierlance', 'hivewing', 'solarwarden'].includes(role) ? role : 'gale';
        const d = typeof v31Dir === 'function' ? v31Dir(a) : 0;
        const k = (typeof r46Span === 'function' ? r46Span(e) : 72) / 144;
        const tf = fireTintFor(e);
        stormBlit(name, d, e.x, e.y, k, tf.col, Math.min(tf.alpha, savedFlash * 3.0));
      }
      return out;
    };
  }

  // Pulsed non-washout flashes + living bay glow + clean composite HP bar on Cloud Carriers
  if (S6O.base.stormCloud) {
    stormCloud = function(C, body) {
      if (!isS6() || !C) return S6O.base.stormCloud.apply(this, arguments);
      const coreFl = C.core ? (C.core.flash || 0) : 0;
      const partFl = (C.parts || []).map(p => p.flash || 0);
      if (C.core) C.core.flash = 0;
      for (const p of (C.parts || [])) p.flash = 0;
      let out;
      try { out = S6O.base.stormCloud.apply(this, arguments); }
      finally {
        if (C.core) C.core.flash = coreFl;
        (C.parts || []).forEach((p, i) => { p.flash = partFl[i]; });
      }
      const k = C.h / 680, n = C.entry === 'top' ? 0 : 1;
      if (coreFl > 0 && typeof stormBlit === 'function' && (Math.floor(S6O.clock * 10) % 2 === 0)) {
        const tf = fireTintFor(C.core);
        stormBlit('cloud' + n, 0, C.x, C.y, k, tf.col === '#ffffff' ? '#bceeff' : tf.col, Math.min(0.16, coreFl * 1.6));
      }
      for (let i = 0; i < (C.parts || []).length; i++) {
        const e = C.parts[i];
        if (!e) continue;
        if (partFl[i] > 0 && typeof stormBlit === 'function' && typeof stormDoorFrames !== 'undefined') {
          const f = e.dead ? 7 : stormDoorFrames[e._sc12Frame];
          const tf = fireTintFor(e);
          stormBlit('shutter', 32 * f + v31Dir(e._sc12Angle), e.x, e.y, k, tf.col, Math.min(0.24, partFl[i] * 2.2));
        }
        if (!e.dead && (e._sc12Phase === 'warning' || e._sc12Phase === 'fire')) {
          const pulse = 0.55 + 0.45 * Math.sin(S6O.clock * 28 + i);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const g = ctx.createRadialGradient(e.x, e.y, 2, e.x, e.y, 26 * k);
          g.addColorStop(0, e._sc12Phase === 'fire' ? 'rgba(210,255,255,0.85)' : 'rgba(110,235,255,' + (0.65 * pulse).toFixed(3) + ')');
          g.addColorStop(1, 'rgba(40,150,255,0)');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(e.x, e.y, 26 * k, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }
      if (C.phase !== 'dying' && C.maxhp > 0 && C.y > -C.h * 0.35 && C.y < (typeof VH === 'number' ? VH : 640) + 60) {
        const ratio = clamp(C.hp / Math.max(1, C.maxhp), 0, 1);
        const bw = 112, bh = 6;
        const bx = Math.round(C.x - bw / 2);
        const by = C.hullOpen
          ? Math.min((typeof VH === 'number' ? VH : 640) - 24, Math.round(C.y + C.h * 0.44))
          : Math.max((typeof PLAY !== 'undefined' ? PLAY.y : 0) + 12, Math.round(C.y - C.h * 0.44));
        drawSegmentedBar(bx, by, bw, bh, ratio, C.hullOpen ? '#ff6a3a' : '#4ceeff', C.hullOpen ? '#ffd1b8' : '#d2fbff', 5);
      }
      return out;
    };
  }

  // =========================================================================
  // 4. SIGNATURE ELITE #1: CHROMIUM MIRROR-ACE (s6_chromium_ace)
  // =========================================================================
  function spawnChromiumAce(side) {
    if (!isS6() || bossOrSceneBusy() || carrierBusy()) return null;
    warmAllHQ();
    const L = typeof camLeftX === 'function' ? camLeftX() : 0;
    const R = typeof camRightX === 'function' ? camRightX() : 680;
    const topY = typeof viewTopY === 'function' ? viewTopY() : 0;
    const rank = rankIdx();
    const coop = (typeof coopActive === 'function' && coopActive()) ? 1.4 : 1.0;
    // Balanced arcade TTK across Normal / Hard / Furious (punchy, fair, never spongy!)
    const hullHp = Math.round([44, 58, 76, 94, 112][rank] * coop);
    const shieldHp = Math.round([26, 36, 46, 56, 68][rank] * coop);
    const s = side < 0 ? -1 : 1;
    const startX = s < 0 ? L + 78 : R - 78;

    const e = {
      type: 's6_chromium_ace',
      x: startX, y: topY - 76, vx: 0, vy: 0,
      w: 76, h: 78, _drawW: 84, _drawH: 84,
      hp: hullHp, maxhp: hullHp, _maxhp: hullHp,
      t: 0, flash: 0, dead: false, score: 3400, dropOk: true,
      pattern: 's6storm', shoots: false, fireCd: 999, fireRate: 999, amp: 0,
      ground: false, _noSep: false, _s6Elite: true, _v31KeepOffscreen: true,
      _s6Chrome: {
        side: s, phase: 'swoop', t: 0, age: 0, vx: 0, vy: 165, head: Math.PI / 2,
        shield: shieldHp, shieldMax: shieldHp, shieldFlash: 0,
        fireCd: 0.78, tellT: 0, telling: false,
        jukeCd: 1.4, jukeT: 0, jukeDir: 0,
        volleys: 0, maxVolleys: [2, 3, 3, 4, 4][rank],
        anchorX: s < 0 ? L + (R - L) * 0.28 : L + (R - L) * 0.72,
        anchorY: topY + 148 + (S6O.chromiumSpawns % 2) * 30,
      }
    };
    enemies.push(e);
    S6O.chromiumSpawns++;
    if (typeof stageStats !== 'undefined') stageStats.spawned++;
    if (typeof stageScoreOffer === 'function') stageScoreOffer(e.score);
    try { Audio.SFX.tlvJetThrust?.(); } catch (_e) {}
    return e;
  }

  function fireChromiumMirrorOrbs(e) {
    const rank = rankIdx();
    const tgt = (typeof targetShip === 'function' ? targetShip(e.x, e.y) : player) || { x: 340, y: 500 };
    const aim = Math.atan2(tgt.y - e.y, tgt.x - e.x);
    const spd = [2.85, 3.2, 3.55, 3.9, 4.2][rank];
    const offsets = rank >= 3 ? [-0.54, 0, 0.54] : [-0.48, 0.48];
    for (const off of offsets) {
      const a = aim + off;
      const q = S6O.base.eShootT.call(null, e.x + Math.cos(a) * 24, e.y + Math.sin(a) * 24, a, spd, 'mg', { w: 16, h: 16, silent: true });
      if (q && !q.dead) {
        q._s6MirrorOrb = true;
        q._s6Bounces = 0;
        q._s6MaxBounces = 1;
        q._shootable = true;
        q._weaponProof = false;
        q.hp = rank >= 3 ? 2 : 1;
        q._noArsenal = true;
      }
    }
    if (typeof spark === 'function') {
      for (let i = 0; i < 6; i++) spark(e.x + (Math.random() - 0.5) * 18, e.y + 18, '#b8f6ff', 1);
    }
    try { Audio.SFX.combatEnergy0927?.(); } catch (_e) {}
  }

  function tickChromiumAce(e, dt) {
    const C = e._s6Chrome;
    if (!C || e.dead || e._dyingT != null) return;
    C.t += dt; C.age += dt;
    C.shieldFlash = Math.max(0, C.shieldFlash - dt);
    C.jukeCd = Math.max(0, C.jukeCd - dt);
    const L = (typeof camLeftX === 'function' ? camLeftX() : 0) + 52;
    const R = (typeof camRightX === 'function' ? camRightX() : 680) - 52;
    const topY = typeof viewTopY === 'function' ? viewTopY() : 0;
    const vh = typeof VH === 'number' ? VH : 640;
    const rank = rankIdx();

    if ((bossOrSceneBusy() || carrierBusy() || warbombLive()) && C.phase !== 'exit') {
      C.phase = 'exit'; C.t = 0; C.telling = false;
    }

    let vx = C.vx || 0, vy = C.vy || 0;
    if (C.phase === 'swoop') {
      const dx = C.anchorX - e.x, dy = C.anchorY - e.y;
      vx = dx * 2.8 + Math.sin(C.age * 5.0) * 75;
      vy = Math.max(95, dy * 2.8);
      if (e.y >= C.anchorY - 12 || C.t > 1.25) { C.phase = 'orbit'; C.t = 0; }
    } else if (C.phase === 'orbit') {
      const sweepSpd = 1.55 + rank * 0.16;
      const targetX = (L + R) * 0.5 + Math.sin(C.age * sweepSpd + (C.side > 0 ? 0 : Math.PI)) * ((R - L) * 0.42);
      const targetY = C.anchorY + Math.sin(C.age * sweepSpd * 2.0) * 40;
      vx = clamp((targetX - e.x) * 3.6, -300, 300);
      vy = clamp((targetY - e.y) * 3.0, -150, 170);

      if (C.jukeT > 0) {
        C.jukeT -= dt;
        vx = C.jukeDir * (380 + rank * 28);
        vy = -40;
        if (Math.random() < 0.55) S6O.streaks.push({ x: e.x, y: e.y, vx: -vx * 0.15, vy: 120, t: 0, life: 0.22, col: '#9ef4ff' });
      } else if (C.jukeCd <= 0 && typeof pBullets !== 'undefined' && pBullets.length) {
        const threat = pBullets.find(b => b && !b.dead && b.vy < 0 && Math.abs(b.x - e.x) < 32 && b.y > e.y && b.y - e.y < 175);
        if (threat) {
          C.jukeDir = e.x < (L + R) * 0.5 ? 1 : -1;
          C.jukeT = 0.24;
          C.jukeCd = [2.8, 2.4, 2.0, 1.65, 1.4][rank];
          S6O.jukes++;
          try { Audio.SFX.jetDash?.(); } catch (_e) {}
        }
      }

      if (C.telling) {
        C.tellT += dt;
        const warm = [0.72, 0.62, 0.54, 0.46, 0.42][rank];
        if (C.tellT >= warm) {
          C.telling = false; C.tellT = 0;
          fireChromiumMirrorOrbs(e);
          C.volleys++;
          C.fireCd = [1.95, 1.65, 1.40, 1.18, 1.05][rank];
          if (C.volleys >= C.maxVolleys) { C.phase = 'exit'; C.t = 0; }
        }
      } else {
        C.fireCd -= dt;
        if (C.fireCd <= 0 && e.y > topY + 40 && e.y < vh - 160) {
          C.telling = true; C.tellT = 0;
          try { Audio.SFX.bossWeaponCharge?.(); } catch (_e) {}
        }
      }
    } else if (C.phase === 'exit') {
      vx = (e.x < (L + R) * 0.5 ? -1 : 1) * 290;
      vy = -260;
      if (e.y < topY - 120 || e.x < L - 130 || e.x > R + 130) { e.dead = true; return; }
    }

    C.vx = vx; C.vy = vy;
    e.vx = 0; e.vy = 0;
    e.x = C.phase === 'exit' ? e.x + vx * dt : clamp(e.x + vx * dt, L, R);
    e.y += vy * dt;

    const spd = Math.hypot(vx, vy);
    const wantHead = C.phase === 'exit' ? Math.atan2(vy, vx) : (Math.PI / 2 - clamp(vx / 340, -0.55, 0.55));
    const diff = Math.atan2(Math.sin(wantHead - C.head), Math.cos(wantHead - C.head));
    C.head += clamp(diff, -6.0 * dt, 6.0 * dt);
    e._thrBoost = C.jukeT > 0 || C.phase === 'exit' ? 1.55 : (1.0 + Math.min(0.35, spd / 600));
  }

  function drawChromiumAce(e) {
    const C = e._s6Chrome;
    if (!C || e.dead || e._dyingT != null) return false;
    if (!XART.rdy('s6hq_chrome_hull')) return false;
    const im = XART.get('s6hq_chrome_hull');
    const w = e._drawW || 84, h = e._drawH || 84;
    const rot = C.head - Math.PI / 2;

    ctx.save();
    ctx.translate(Math.round(e.x + 8), Math.round(e.y + 18));
    ctx.rotate(rot);
    ctx.globalAlpha = 0.24;
    if (typeof xartTint === 'function') {
      const sh = xartTint('s6hq_chrome_hull', '#000000', 1);
      if (sh) ctx.drawImage(sh, -w / 2, -h / 2, w, h);
    }
    ctx.restore();

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(e.x), Math.round(e.y));
    ctx.rotate(rot);

    if (XART.rdy('s6hq_chrome_thr')) {
      const tIm = XART.get('s6hq_chrome_thr');
      const fi = Math.floor(S6O.clock * 26) % 4;
      const boost = e._thrBoost || 1.0;
      const tw = 22, th = 42 * boost;
      for (const side of [-1, 1]) {
        ctx.drawImage(tIm, fi * 64, 0, 64, 128, side * w * 0.111 - tw / 2, -h * 0.43 - th + 8, tw, th);
      }
    }

    if (C.shield > 0 && XART.rdy('s6hq_chrome_shield')) {
      const sIm = XART.get('s6hq_chrome_shield');
      const sw = w * 1.16, sh = h * 1.16;
      ctx.drawImage(sIm, -sw / 2, -sh / 2, sw, sh);
      if (C.shieldFlash > 0 && typeof xartTint === 'function') {
        const sf = xartTint('s6hq_chrome_shield', '#d8fcff', 1);
        if (sf) { ctx.globalAlpha = Math.min(0.24, C.shieldFlash * 2.2); ctx.drawImage(sf, -sw / 2, -sh / 2, sw, sh); ctx.globalAlpha = 1; }
      }
    } else {
      ctx.drawImage(im, -w / 2, -h / 2, w, h);
    }

    const pulse = C.telling ? (0.65 + 0.35 * Math.sin(S6O.clock * 36)) : (0.45 + 0.35 * Math.sin(S6O.clock * 8 + e.x * 0.04));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const gr = C.telling ? 30 : 18;
    const g = ctx.createRadialGradient(0, 8, 1, 0, 8, gr);
    g.addColorStop(0, C.telling ? 'rgba(235,255,255,' + (0.92 * pulse).toFixed(3) + ')' : 'rgba(130,240,255,' + (0.45 * pulse).toFixed(3) + ')');
    g.addColorStop(0.6, 'rgba(70,195,255,' + (0.20 * pulse).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(40,140,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 8, gr, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    if (e.flash > 0 && typeof xartTint === 'function') {
      const tf = fireTintFor(e);
      const hf = xartTint('s6hq_chrome_hull', tf.col, 1);
      if (hf) { ctx.globalAlpha = Math.min(tf.alpha, e.flash * 3.0); ctx.drawImage(hf, -w / 2, -h / 2, w, h); ctx.globalAlpha = 1; }
    }
    ctx.restore();

    const topY = typeof PLAY !== 'undefined' ? PLAY.y : 0;
    if (e.y > topY + 12) {
      const bw = 62, bh = 5;
      const bx = Math.round(e.x - bw / 2), by = Math.round(e.y - h * 0.56 - 10);
      drawSegmentedBar(bx, by, bw, bh, clamp(e.hp / Math.max(1, e.maxhp), 0, 1), '#54eeff', '#d8fcff', 4);
      if (C.shield > 0) {
        drawSegmentedBar(bx, by - 6, bw, 3, clamp(C.shield / Math.max(1, C.shieldMax), 0, 1), '#e2fbff', '#ffffff', 0);
      }
    }
    return true;
  }

  // =========================================================================
  // 5. SIGNATURE ELITE #2: MODULAR SKY GUNSHIP CORVETTE (s6_sky_gunship)
  // =========================================================================
  function spawnSkyGunship(side) {
    if (!isS6() || bossOrSceneBusy() || carrierBusy()) return null;
    warmAllHQ();
    const L = typeof camLeftX === 'function' ? camLeftX() : 0;
    const R = typeof camRightX === 'function' ? camRightX() : 680;
    const topY = typeof viewTopY === 'function' ? viewTopY() : 0;
    const rank = rankIdx();
    const coop = (typeof coopActive === 'function' && coopActive()) ? 1.45 : 1.0;
    // Balanced arcade heavy-corvette HP across Normal / Hard / Furious
    const hullHp = Math.round([125, 160, 205, 250, 295][rank] * coop);
    const turHp = Math.round(hullHp * 0.25);
    const totalHp = hullHp + turHp * 2;
    const s = side < 0 ? -1 : 1;
    const stationX = s < 0 ? L + (R - L) * 0.32 : L + (R - L) * 0.68;

    const e = {
      type: 's6_sky_gunship',
      x: stationX, y: topY - 115, vx: 0, vy: 0,
      w: 146, h: 148, _drawW: 158, _drawH: 158,
      hp: totalHp, maxhp: totalHp, _maxhp: totalHp,
      t: 0, flash: 0, dead: false, score: 5200, dropOk: true,
      pattern: 's6storm', shoots: false, fireCd: 999, fireRate: 999, amp: 0,
      ground: false, _noSep: true, _s6Elite: true, _v31KeepOffscreen: true,
      _s6Gunship: {
        side: s, phase: 'enter', t: 0, age: 0,
        stationX, stationY: topY + 178,
        hullHp, hullMax: hullHp, hullFlash: 0, flashCd: 0,
        mgCd: 0.82, mgTell: 0, flakCd: 1.75, misCd: 3.0, smokeCd: 0,
        turrets: [
          { id: 'turL', side: -1, dx: -0.263 * 158, dy: -0.045 * 158, hp: turHp, maxhp: turHp, dead: false, flash: 0, angle: Math.PI / 2, recoil: 0, muz: 0 },
          { id: 'turR', side:  1, dx:  0.263 * 158, dy: -0.045 * 158, hp: turHp, maxhp: turHp, dead: false, flash: 0, angle: Math.PI / 2, recoil: 0, muz: 0 },
        ]
      }
    };
    enemies.push(e);
    S6O.gunshipSpawns++;
    if (typeof stageStats !== 'undefined') stageStats.spawned++;
    if (typeof stageScoreOffer === 'function') stageScoreOffer(e.score);
    try { Audio.SFX.tlvJetThrust?.(); } catch (_e) {}
    return e;
  }

  function tickSkyGunship(e, dt) {
    const G = e._s6Gunship;
    if (!G || e.dead || e._dyingT != null) return;
    G.t += dt; G.age += dt;
    G.hullFlash = Math.max(0, G.hullFlash - dt);
    G.flashCd = Math.max(0, (G.flashCd || 0) - dt);
    const L = (typeof camLeftX === 'function' ? camLeftX() : 0) + 92;
    const R = (typeof camRightX === 'function' ? camRightX() : 680) - 92;
    const topY = typeof viewTopY === 'function' ? viewTopY() : 0;
    const rank = rankIdx();
    const tgt = (typeof targetShip === 'function' ? targetShip(e.x, e.y) : player) || { x: 340, y: 500 };

    if ((bossOrSceneBusy() || carrierBusy() || warbombLive()) && G.phase !== 'exit') {
      G.phase = 'exit'; G.t = 0; G.mgTell = 0;
    }

    for (const tur of G.turrets) {
      tur.flash = Math.max(0, tur.flash - dt);
      tur.recoil = Math.max(0, tur.recoil - dt);
      tur.muz = Math.max(0, tur.muz - dt);
      if (tur.dead) continue;
      const tx = e.x + tur.dx, ty = e.y + tur.dy;
      const rawA = Math.atan2(tgt.y - ty, tgt.x - tx);
      const minA = tur.side < 0 ? Math.PI / 2 - 0.14 : Math.PI / 2 - 0.62;
      const maxA = tur.side < 0 ? Math.PI / 2 + 0.62 : Math.PI / 2 + 0.14;
      const clampedA = clamp(rawA, minA, maxA);
      const dA = Math.atan2(Math.sin(clampedA - tur.angle), Math.cos(clampedA - tur.angle));
      tur.angle += clamp(dA, -3.5 * dt, 3.5 * dt);
    }

    G.smokeCd -= dt;
    if (G.smokeCd <= 0) {
      G.smokeCd = 0.13;
      for (const tur of G.turrets) {
        if (tur.dead) S6O.smokes.push({ x: e.x + tur.dx + (Math.random() - 0.5) * 12, y: e.y + tur.dy - 4, vx: (Math.random() - 0.5) * 18, vy: -42 - Math.random() * 24, r: 9 + Math.random() * 6, t: 0, life: 0.65, hot: Math.random() < 0.35 });
      }
      if (G.hullHp < G.hullMax * 0.50) {
        S6O.smokes.push({ x: e.x + (Math.random() - 0.5) * 44, y: e.y + (Math.random() - 0.5) * 24, vx: (Math.random() - 0.5) * 20, vy: -48, r: 10, t: 0, life: 0.60, hot: true });
      }
    }

    e.vx = 0; e.vy = 0;
    if (G.phase === 'enter') {
      e.y += Math.max(95, (G.stationY - e.y) * 2.6) * dt;
      e.x = G.stationX + Math.sin(G.age * 2.0) * 16;
      if (e.y >= G.stationY - 6 || G.t > 1.7) { G.phase = 'patrol'; G.t = 0; }
    } else if (G.phase === 'patrol') {
      const wantX = (L + R) * 0.5 + Math.sin(G.age * 0.78 + (G.side > 0 ? 0 : Math.PI)) * ((R - L) * 0.38);
      const wantY = G.stationY + Math.sin(G.age * 1.45) * 22;
      e.x += clamp((wantX - e.x) * 2.2, -160, 160) * dt;
      e.y += clamp((wantY - e.y) * 2.4, -85, 85) * dt;

      if (G.mgTell > 0) {
        G.mgTell -= dt;
        if (G.mgTell <= 0) {
          G.mgCd = [1.45, 1.25, 1.05, 0.88, 0.78][rank];
          let fired = false;
          for (const tur of G.turrets) {
            if (tur.dead) continue;
            const bx = e.x + tur.dx, by = e.y + tur.dy;
            const ca = Math.cos(tur.angle), sa = Math.sin(tur.angle);
            const px = -sa * 6, py = ca * 6;
            for (const bSide of [-1, 1]) {
              const mx = bx + ca * 28 + px * bSide, my = by + sa * 28 + py * bSide;
              const q = S6O.base.eShootT.call(null, mx, my, tur.angle, 4.0 + rank * 0.25, 's6tracer', { w: 7, h: 16, silent: true });
              if (q && !q.dead) { q._weaponProof = true; q._shootable = false; q._noArsenal = true; }
            }
            tur.recoil = 0.13; tur.muz = 0.12; fired = true;
          }
          if (fired) try { Audio.SFX.enemyMachineGunHeavy?.(); } catch (_e) {}
        }
      } else {
        G.mgCd -= dt;
        if (G.mgCd <= 0 && G.turrets.some(t => !t.dead)) {
          G.mgTell = 0.36;
          try { Audio.SFX.bossWeaponCharge?.(); } catch (_e) {}
        }
      }

      G.flakCd -= dt;
      if (G.flakCd <= 0) {
        G.flakCd = [2.7, 2.35, 2.0, 1.72, 1.5][rank];
        const aim = Math.atan2(tgt.y - (e.y + 42), tgt.x - e.x);
        const fan = rank >= 3 ? [-0.28, 0, 0.28] : [-0.22, 0.22];
        for (const off of fan) {
          const a = clamp(aim + off, Math.PI * 0.22, Math.PI * 0.78);
          const q = S6O.base.eShootT.call(null, e.x, e.y + 42, a, 2.65 + rank * 0.20, 'mg', { w: 18, h: 18, silent: true });
          if (q && !q.dead) { q._s6FlakOrb = true; q._shootable = false; q._weaponProof = true; q._noArsenal = true; }
        }
        try { Audio.SFX.combatEnergy0927?.(); } catch (_e) {}
      }

      G.misCd -= dt;
      if (G.misCd <= 0) {
        G.misCd = [3.8, 3.3, 2.9, 2.5, 2.2][rank];
        S6O.retinas.push({ x: tgt.x, y: tgt.y, t: 0, dur: 0.74, owner: e, fired: false });
        try { Audio.SFX.alertLockon?.(); } catch (_e) {}
      }

      if (G.t >= 8.5) { G.phase = 'exit'; G.t = 0; }
    } else if (G.phase === 'exit') {
      e.y -= 210 * dt;
      e.x += G.side * 65 * dt;
      if (e.y < topY - 180) { e.dead = true; return; }
    }
  }

  function drawSkyGunship(e) {
    const G = e._s6Gunship;
    if (!G || e.dead || e._dyingT != null) return false;
    const broken = G.hullHp < G.hullMax * 0.48 || G.turrets.every(t => t.dead);
    const hullKey = broken && XART.rdy('s6hq_gunship_wreck') ? 's6hq_gunship_wreck' : 's6hq_gunship_hull';
    if (!XART.rdy(hullKey)) return false;
    const hIm = XART.get(hullKey);
    const w = e._drawW || 158, h = e._drawH || 158;

    ctx.save();
    ctx.translate(Math.round(e.x + 12), Math.round(e.y + 24));
    ctx.globalAlpha = 0.26;
    if (typeof xartTint === 'function') {
      const sh = xartTint(hullKey, '#000000', 1);
      if (sh) ctx.drawImage(sh, -w / 2, -h / 2, w, h);
    }
    ctx.restore();

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(e.x), Math.round(e.y));

    if (XART.rdy('s6hq_chrome_thr')) {
      const tIm = XART.get('s6hq_chrome_thr');
      const fi = Math.floor(S6O.clock * 24) % 4;
      const tw = 28, th = 54;
      for (const side of [-1, 1]) {
        ctx.drawImage(tIm, fi * 64, 0, 64, 128, side * w * 0.145 - tw / 2, -h * 0.43 - th + 10, tw, th);
      }
    }

    ctx.drawImage(hIm, -w / 2, -h / 2, w, h);

    const pulse = 0.55 + 0.45 * Math.sin(S6O.clock * 8.5 + e.x * 0.03);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, 26, 2, 0, 26, 24);
    g.addColorStop(0, 'rgba(130,245,255,' + (0.48 * pulse).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(30,150,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 26, 24, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    if (G.hullFlash > 0 && typeof xartTint === 'function') {
      const tf = fireTintFor(e);
      const isFire = tf.alpha > 0.5;
      const hf = xartTint(hullKey, isFire ? tf.col : '#bfefff', 1);
      if (hf) { ctx.globalAlpha = Math.min(isFire ? 0.44 : 0.18, G.hullFlash * 2.0); ctx.drawImage(hf, -w / 2, -h / 2, w, h); ctx.globalAlpha = 1; }
    }

    for (const tur of G.turrets) {
      if (tur.dead) continue;
      const tk = tur.side < 0 ? 's6hq_gunship_tur_l' : 's6hq_gunship_tur_r';
      if (!XART.rdy(tk)) continue;
      const tIm = XART.get(tk);
      const tw = 40, th = 54;
      const kick = tur.recoil > 0 ? -4 : 0;
      ctx.save();
      ctx.translate(Math.round(tur.dx), Math.round(tur.dy));
      ctx.rotate(tur.angle - Math.PI / 2);
      if (G.mgTell > 0) {
        const u = clamp(1 - G.mgTell / 0.36, 0, 1);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(255,155,55,' + (0.28 + 0.52 * u).toFixed(3) + ')';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-6, th * 0.55); ctx.lineTo(-6, 420);
        ctx.moveTo(6, th * 0.55); ctx.lineTo(6, 420);
        ctx.stroke();
        ctx.restore();
      }
      ctx.drawImage(tIm, -tw / 2, -th * 0.376 + kick, tw, th);
      if (tur.flash > 0 && typeof xartTint === 'function') {
        const tf = fireTintFor(e);
        const ft = xartTint(tk, tf.col, 1);
        if (ft) { ctx.globalAlpha = Math.min(0.28, tur.flash * 2.6); ctx.drawImage(ft, -tw / 2, -th * 0.376 + kick, tw, th); ctx.globalAlpha = 1; }
      }
      if (tur.muz > 0) {
        ctx.globalCompositeOperation = 'lighter';
        for (const bSide of [-1, 1]) {
          const mg = ctx.createRadialGradient(bSide * 6, th * 0.62, 1, bSide * 6, th * 0.62, 12);
          mg.addColorStop(0, 'rgba(255,250,200,0.95)');
          mg.addColorStop(0.5, 'rgba(255,165,45,0.65)');
          mg.addColorStop(1, 'rgba(255,90,10,0)');
          ctx.fillStyle = mg;
          ctx.beginPath(); ctx.arc(bSide * 6, th * 0.62, 12, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();
    }
    ctx.restore();

    const topY = typeof PLAY !== 'undefined' ? PLAY.y : 0;
    if (e.y > topY + 24) {
      const bw = 96, bh = 6;
      const bx = Math.round(e.x - bw / 2), by = Math.max(topY + 12, Math.round(e.y - h * 0.64 - 14));
      drawSegmentedBar(bx, by, bw, bh, clamp(e.hp / Math.max(1, e.maxhp), 0, 1), '#ffb830', '#fff0a8', 5);
    }
    return true;
  }

  // =========================================================================
  // 6. WORLD-SPACE SEGMENTED HEALTH BARS + UNIFIED HIT ROUTING
  // =========================================================================
  function drawSegmentedBar(bx, by, bw, bh, ratio, fillCol, hiCol, segs) {
    if (ratio <= 0) return;
    const low = ratio < 0.30;
    const col = low ? '#ff4638' : fillCol;
    const hi  = low ? '#ffb5ae' : hiCol;
    ctx.save();
    ctx.fillStyle = 'rgba(6, 9, 16, 0.88)';
    ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
    ctx.strokeStyle = low ? 'rgba(255, 110, 95, 0.78)' : 'rgba(150, 235, 255, 0.65)';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx - 1.5, by - 1.5, bw + 3, bh + 3);
    const fw = Math.max(1, Math.round(bw * ratio));
    ctx.fillStyle = col;
    ctx.fillRect(bx, by, fw, bh);
    ctx.fillStyle = hi;
    ctx.fillRect(bx, by, fw, Math.max(1, Math.floor(bh * 0.35)));
    if (segs > 1) {
      ctx.fillStyle = 'rgba(6, 9, 16, 0.55)';
      for (let i = 1; i < segs; i++) ctx.fillRect(bx + Math.round(bw * i / segs), by, 1, bh);
    }
    ctx.restore();
    S6O.eliteBarDraws++;
  }

  function drawS6EliteBar(e) {
    if (!e || e.dead || e._dyingT != null || isProtectedActor(e)) return;
    if (e._s6Chrome || e._s6Gunship) return;
    if (!ELITE_TYPES.has(e.type) && !e._s6Elite) return;
    const topY = typeof PLAY !== 'undefined' ? PLAY.y : 0;
    const vh = typeof VH === 'number' ? VH : 640;
    if (e.y < topY + 12 || e.y > vh - 12) return;
    const maxhp = Math.max(1, e.maxhp || e._maxhp || e.hp || 1);
    const ratio = clamp((e.hp || 0) / maxhp, 0, 1);
    if (ratio <= 0) return;
    const bw = Math.round(clamp((e.w || 64) * 0.78, 42, 72));
    const bh = 5;
    const bx = Math.round(e.x - bw / 2);
    const by = Math.round(e.y - (e._drawH || e.h || 64) * 0.54 - 10);
    if (by < topY + 4) return;
    const isAce = /^xelite_/.test(e.type || '');
    drawSegmentedBar(bx, by, bw, bh, ratio, isAce ? '#5ceeff' : '#ffb830', isAce ? '#d6fbff' : '#fff0a8', isAce ? 4 : 3);
  }

  if (S6O.base.hitEnemy) {
    hitEnemy = function(e, dmg) {
      if (!isS6() || !e) return S6O.base.hitEnemy.apply(this, arguments);
      if (e._s6Chrome) {
        if (e.dead || e._dyingT != null || e._noHit) return false;
        const C = e._s6Chrome, d = Math.max(1, dmg || 1);
        if (C.shield > 0) {
          C.shield = Math.max(0, C.shield - d);
          C.shieldFlash = 0.14;
          if (typeof spark === 'function') spark(e.x + (Math.random() - 0.5) * 28, e.y + 10, '#c8fcff', 1);
          try { Audio.SFX.shieldHitCombat?.(); } catch (_e) {}
          if (C.shield <= 0) {
            S6O.chromiumShieldBreaks++;
            if (typeof spawnShockRing === 'function') spawnShockRing(e.x, e.y, 78, 'blue');
            if (typeof explode === 'function') explode(e.x, e.y, 32, 'blue');
            if (typeof floatText === 'function') floatText(e.x, e.y - 24, 'CHROMIUM SHIELD BROKEN!', '#8df8ff');
            try { Audio.SFX.bossShieldTeleport?.(); Audio.SFX.explosion?.(); } catch (_e) {}
          }
          if (typeof stageStats !== 'undefined') stageStats.dmgDealt += d;
          return true;
        }
        e.hp = Math.max(0, e.hp - d);
        e.flash = 0.10;
        if (typeof weaponHitSfx === 'function') weaponHitSfx('normal');
        if (typeof stageStats !== 'undefined') stageStats.dmgDealt += d;
        if (e.hp <= 0) {
          if (typeof spawnShockRing === 'function') spawnShockRing(e.x, e.y, 92, 'blue');
          killEnemy(e);
        }
        return true;
      }
      if (e._s6Gunship) {
        if (e.dead || e._dyingT != null || e._noHit) return false;
        const G = e._s6Gunship, d = Math.max(1, dmg || 1);
        const q = typeof _dmgBullet !== 'undefined' ? _dmgBullet : null;
        const hx = (q && Number.isFinite(q.x)) ? q.x : (typeof _lastHitX === 'number' && Number.isFinite(_lastHitX) ? _lastHitX : (typeof player !== 'undefined' && player ? player.x : e.x));
        let hitTur = null, bestDist = 48;
        for (const tur of G.turrets) {
          if (tur.dead) continue;
          const distX = Math.abs(hx - (e.x + tur.dx));
          if (distX < bestDist) { bestDist = distX; hitTur = tur; }
        }
        if (hitTur) {
          hitTur.hp = Math.max(0, hitTur.hp - d);
          hitTur.flash = 0.14;
          if (hitTur.hp <= 0) {
            hitTur.dead = true;
            S6O.gunshipTurretsDestroyed++;
            if (typeof explode === 'function') explode(e.x + hitTur.dx, e.y + hitTur.dy, 48, 'orange');
            if (typeof spawnShockRing === 'function') spawnShockRing(e.x + hitTur.dx, e.y + hitTur.dy, 64, 'blue');
            if (typeof floatText === 'function') floatText(e.x + hitTur.dx, e.y + hitTur.dy - 14, 'TURRET DOWN!', '#ffcf55');
            try { Audio.SFX.explosion?.(); } catch (_e) {}
          }
        } else {
          G.hullHp = Math.max(0, G.hullHp - d);
          if (G.flashCd <= 0) { G.hullFlash = 0.085; G.flashCd = 0.16; }
        }
        e.hp = G.hullHp + G.turrets.reduce((s, t) => s + (t.dead ? 0 : t.hp), 0);
        if (typeof weaponHitSfx === 'function') weaponHitSfx('normal');
        if (typeof stageStats !== 'undefined') stageStats.dmgDealt += d;
        if (e.hp <= 0) {
          e.hp = 0;
          if (typeof spawnShockRing === 'function') spawnShockRing(e.x, e.y, 130, 'orange');
          killEnemy(e);
        }
        return true;
      }
      return S6O.base.hitEnemy.apply(this, arguments);
    };
  }

  // =========================================================================
  // 7. MAIN STAGE 6 DIRECTOR TICK
  // =========================================================================
  function peelRegularAir() {
    if (typeof enemies === 'undefined' || !enemies) return;
    for (const e of enemies) {
      if (!e || e.dead || isProtectedActor(e)) continue;
      if (e._s6Chrome) { e._s6Chrome.phase = 'exit'; e._s6Chrome.telling = false; }
      else if (e._s6Gunship) { e._s6Gunship.phase = 'exit'; e._s6Gunship.mgTell = 0; }
      else if (!e.ground) { e._s6Retreat = true; e.shoots = false; e.fireCd = 99; }
    }
  }

  if (S6O.base.update) {
    updatePlay = function(dt) {
      // Suppress S6R10 random mid-miniboss / mid-boss background spawns so authored bosses stay 100% pure!
      if (isS6() && typeof S6R10 !== 'undefined' && S6R10) {
        if (bossOrSceneBusy() || carrierBusy()) {
          S6R10.beat = 99;
          S6R10.nextSq = 99;
          S6R10.nextStrike = 99;
        }
      }

      const r = S6O.base.update.apply(this, arguments);
      if (!isS6() || typeof state === 'undefined' || state !== GS.PLAY) return r;
      const step = Math.min(0.1, Math.max(0, dt || 0));
      S6O.clock += step;

      const L = typeof camLeftX === 'function' ? camLeftX() : 0;
      const R = typeof camRightX === 'function' ? camRightX() : 680;
      const topY = typeof PLAY !== 'undefined' ? PLAY.y : 0;
      const vh = typeof VH === 'number' ? VH : 640;

      if (typeof subBossActive !== 'undefined' && subBossActive && subBoss && !subBoss.dead) {
        if (!S6O.clearedForMini) { S6O.clearedForMini = true; peelRegularAir(); }
      }
      if (typeof bossActive !== 'undefined' && bossActive && boss && !boss.dead) {
        if (!S6O.clearedForBoss) { S6O.clearedForBoss = true; peelRegularAir(); }
      }

      // Tick Gunship Lock-On Retinas -> Launch Shootable Curving Storm Missiles
      for (let i = S6O.retinas.length - 1; i >= 0; i--) {
        const ret = S6O.retinas[i];
        ret.t += step;
        if (ret.owner && !ret.owner.dead && typeof player !== 'undefined' && player && !player.dead && ret.t < ret.dur * 0.72) {
          ret.x += clamp((player.x - ret.x) * 4.5, -240, 240) * step;
          ret.y += clamp((player.y - ret.y) * 4.5, -240, 240) * step;
        }
        if (ret.t >= ret.dur) {
          if (!ret.fired && ret.owner && !ret.owner.dead && ret.owner._s6Gunship?.phase === 'patrol') {
            ret.fired = true;
            const o = ret.owner;
            for (const side of [-1, 1]) {
              const mx = o.x + side * 32, my = o.y + 38;
              const a = Math.atan2(ret.y - my, ret.x - mx) + side * 0.24;
              const q = S6O.base.eShootT.call(null, mx, my, a, 2.95, 'emissile', { w: 11, h: 20, silent: true });
              if (q && !q.dead) { q._shootable = true; q._weaponProof = false; q.homing = true; q.hp = 1; }
            }
            try { Audio.SFX.missile?.(); } catch (_e) {}
          }
          S6O.retinas.splice(i, 1);
        }
      }

      for (let i = S6O.streaks.length - 1; i >= 0; i--) {
        const st = S6O.streaks[i];
        st.t += step; st.x += st.vx * step; st.y += st.vy * step;
        if (st.t >= st.life) S6O.streaks.splice(i, 1);
      }
      for (let i = S6O.bounceRings.length - 1; i >= 0; i--) {
        const br = S6O.bounceRings[i];
        br.t += step;
        if (br.t >= br.life) S6O.bounceRings.splice(i, 1);
      }
      for (let i = S6O.smokes.length - 1; i >= 0; i--) {
        const sm = S6O.smokes[i];
        sm.t += step; sm.x += sm.vx * step; sm.y += sm.vy * step;
        if (sm.t >= sm.life) S6O.smokes.splice(i, 1);
      }

      // Chromium Mirror-Orb single screen-edge ricochet + Teal Tactical Striker curving storm micro-rockets!
      if (typeof eBullets !== 'undefined' && eBullets.length) {
        for (const q of eBullets) {
          if (!q || q.dead) continue;
          if (!q._s6TealChecked && q._s611Owner && q._s611Owner.type === 'l6v_s2') {
            q._s6TealChecked = true;
            const ow = q._s611Owner;
            ow._s6TealShotN = (ow._s6TealShotN || 0) + 1;
            if (ow._s6TealShotN % 2 === 1) {
              const tgt = (typeof targetShip === 'function' ? targetShip(q.x, q.y) : player) || { x: 340, y: 500 };
              const aim = Math.atan2(tgt.y - q.y, tgt.x - q.x);
              const spd = 2.75 + rankIdx() * 0.18;
              q.kind = 'emissile';
              q.vx = Math.cos(aim) * spd;
              q.vy = Math.sin(aim) * spd;
              q.ang = aim;
              q.w = 10; q.h = 18;
              q.hp = 1;
              q.homing = true;
              q._shootable = true;
              q._weaponProof = false;
              delete q._s611Ammo;
              S6O.tealRocketsFired++;
            }
          }
          if (!q._s6MirrorOrb) continue;
          if (q._s6Bounces < (q._s6MaxBounces || 1)) {
            if ((q.x <= L + 16 && q.vx < 0) || (q.x >= R - 16 && q.vx > 0)) {
              q.vx = -q.vx;
              q.x = clamp(q.x, L + 18, R - 18);
              q.vy = Math.max(Math.abs(q.vy), 2.1);
              q._s6Bounces++;
              S6O.mirrorOrbRicochets++;
              S6O.bounceRings.push({ x: q.x, y: q.y, t: 0, life: 0.36 });
              if (typeof spark === 'function') for (let k = 0; k < 8; k++) spark(q.x, q.y, '#d4fcff', 1);
              try { Audio.SFX.shieldHitCombat?.(); } catch (_e) {}
            }
          }
        }
      }

      const live = (typeof enemies !== 'undefined' && enemies) ? enemies.filter(isLive) : [];
      for (const e of live) {
        if (e._s6Chrome) tickChromiumAce(e, step);
        else if (e._s6Gunship) tickSkyGunship(e, step);
        else if (e._s6Retreat) {
          const mid = (L + R) * 0.5;
          e.x += (e.x < mid ? -1 : 1) * 260 * step;
          e.y -= 290 * step;
          if (e.y < topY - 100 || e.x < L - 100 || e.x > R + 100) e.dead = true;
        }
        // Prevent legacy storm drones (s6lancer/s6thunder/s6turbine) from parking dead-still forever!
        if ((e.type === 's6lancer' || e.type === 's6thunder' || e.type === 's6turbine') && !isProtectedActor(e)) {
          e._s6GlideT = (e._s6GlideT || 0) + step;
          e.x = clamp(e.x + Math.sin(e._s6GlideT * 2.1) * 75 * step, L + 44, R - 44);
          if (e._s6GlideT > 6.5) { e._s6Retreat = true; }
        }
        // Reactive Ace Evasion Juke on Elemental Aces (xelite_*) & Blackice Hunters (l6v_r0/l6v_b0)!
        if ((/^xelite_/.test(e.type || '') || e.type === 'l6v_r0' || e.type === 'l6v_b0') && !isProtectedActor(e)) {
          e._s6AceJukeCd = Math.max(0, (e._s6AceJukeCd || 0) - step);
          if (e._s6AceJukeT > 0) {
            e._s6AceJukeT -= step;
            e.x = clamp(e.x + e._s6AceJukeDir * 310 * step, L + 42, R - 42);
            if (Math.random() < 0.45) S6O.streaks.push({ x: e.x, y: e.y, vx: 0, vy: 110, t: 0, life: 0.2, col: e.type === 'l6v_r0' ? '#ff9966' : '#9eeaff' });
          } else if (e._s6AceJukeCd <= 0 && e.y > topY + 30 && e.y < vh - 160 && typeof pBullets !== 'undefined') {
            const incoming = pBullets.find(b => b && !b.dead && b.vy < 0 && Math.abs(b.x - e.x) < 30 && b.y > e.y && b.y - e.y < 165);
            if (incoming) {
              e._s6AceJukeDir = e.x < (L + R) * 0.5 ? 1 : -1;
              e._s6AceJukeT = 0.22;
              e._s6AceJukeCd = e.type === 'l6v_r0' ? 3.2 : 2.4;
              S6O.jukes++;
            }
          }
        }
      }

      // Air Separation (zero overlapping aircraft blobs!)
      const air = live.filter(e => !e.ground && !isProtectedActor(e) && !e._s6Retreat && e.y > topY - 30 && e.y < vh + 20);
      for (let i = 0; i < air.length; i++) {
        for (let j = i + 1; j < air.length; j++) {
          const a = air[i], b = air[j];
          const minD = (a._s6Gunship || b._s6Gunship) ? 124 : (HEAVY_AIR.has(a.type) || HEAVY_AIR.has(b.type)) ? 108 : 86;
          let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
          if (d < minD) {
            if (d < 0.01) { dx = (i % 2 ? 1 : -1); dy = 0.3; d = 1; }
            const push = Math.min(260 * step, (minD - d) * 0.62);
            const nx = dx / d, ny = dy / d;
            if (!a._s6Gunship) { a.x = clamp(a.x - nx * push, L + 38, R - 38); a.y -= ny * push * 0.45; }
            if (!b._s6Gunship) { b.x = clamp(b.x + nx * push, L + 38, R - 38); b.y += ny * push * 0.45; }
            S6O.sepPushes++;
          }
        }
      }

      // Cloud Carrier Deck Airspace Discipline
      if (typeof CC111 !== 'undefined' && CC111 && CC111.carriers && CC111.carriers.length) {
        for (const C of CC111.carriers) {
          if (!C || C.done || C.phase === 'dying') continue;
          for (const a of air) {
            if (Math.abs(a.x - C.x) < 115 && Math.abs(a.y - C.y) < C.h * 0.46) {
              const pushDir = a.x < C.x ? -1 : 1;
              a.x = clamp(a.x + pushDir * 220 * step, L + 34, R - 34);
            }
          }
        }
      }
      return r;
    };
  }

  // =========================================================================
  // 8. PROJECTILE, SMOKE, BOUNCE RING & RETINA RENDERING
  // =========================================================================
  if (S6O.base.drawBullets) {
    drawBullets = function() {
      if (!isS6() || typeof eBullets === 'undefined') {
        return S6O.base.drawBullets.apply(this, arguments);
      }
      const all = eBullets;
      const mirrorOrbs = XART.rdy('s6hq_chrome_orb') ? all.filter(q => q && !q.dead && q._s6MirrorOrb) : [];
      const flakOrbs = XART.rdy('s6hq_flak_orb') ? all.filter(q => q && !q.dead && q._s6FlakOrb) : [];
      let r;
      if (mirrorOrbs.length || flakOrbs.length) {
        eBullets = all.filter(q => !q || (!q._s6MirrorOrb && !q._s6FlakOrb));
        try { r = S6O.base.drawBullets.apply(this, arguments); } finally { eBullets = all; }
      } else {
        r = S6O.base.drawBullets.apply(this, arguments);
      }

      if (S6O.streaks.length) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const st of S6O.streaks) {
          const a = clamp(1 - st.t / st.life, 0, 1) * 0.55;
          ctx.strokeStyle = st.col; ctx.globalAlpha = a; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(st.x, st.y); ctx.lineTo(st.x, st.y - 26); ctx.stroke();
        }
        ctx.restore();
      }
      if (S6O.smokes.length) {
        ctx.save();
        for (const sm of S6O.smokes) {
          const u = clamp(sm.t / sm.life, 0, 1);
          ctx.globalAlpha = (1 - u) * 0.58;
          ctx.fillStyle = sm.hot && u < 0.35 ? '#ff7b2a' : '#2c313d';
          ctx.beginPath(); ctx.arc(Math.round(sm.x), Math.round(sm.y), sm.r * (0.7 + u * 0.9), 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
      if (S6O.bounceRings.length) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const br of S6O.bounceRings) {
          const u = clamp(br.t / br.life, 0, 1);
          ctx.strokeStyle = 'rgba(180,250,255,' + ((1 - u) * 0.92).toFixed(3) + ')';
          ctx.lineWidth = 2.5 * (1 - u * 0.5);
          ctx.beginPath(); ctx.arc(Math.round(br.x), Math.round(br.y), 10 + u * 34, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.restore();
      }
      if (mirrorOrbs.length) {
        const im = XART.get('s6hq_chrome_orb');
        const fi = Math.floor(S6O.clock * 16) % 4;
        for (const q of mirrorOrbs) {
          const sz = q._s6Bounces > 0 ? 32 : 28;
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.translate(Math.round(q.x), Math.round(q.y));
          ctx.globalCompositeOperation = 'lighter';
          const g = ctx.createRadialGradient(0, 0, 2, 0, 0, sz * 0.72);
          g.addColorStop(0, q._s6Bounces > 0 ? 'rgba(255,245,190,0.65)' : 'rgba(180,248,255,0.58)');
          g.addColorStop(1, 'rgba(70,180,255,0)');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(0, 0, sz * 0.72, 0, Math.PI * 2); ctx.fill();
          ctx.globalCompositeOperation = 'source-over';
          ctx.rotate(S6O.clock * 5.5);
          ctx.drawImage(im, fi * 64, 0, 64, 64, -sz / 2, -sz / 2, sz, sz);
          ctx.restore();
        }
      }
      if (flakOrbs.length) {
        const im = XART.get('s6hq_flak_orb');
        const fi = Math.floor(S6O.clock * 22) % 4;
        for (const q of flakOrbs) {
          const sz = 34;
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.translate(Math.round(q.x), Math.round(q.y));
          ctx.globalCompositeOperation = 'lighter';
          const fg = ctx.createRadialGradient(0, 0, 3, 0, 0, sz * 0.85);
          fg.addColorStop(0, 'rgba(255,235,140,0.72)');
          fg.addColorStop(0.5, 'rgba(85,225,255,0.45)');
          fg.addColorStop(1, 'rgba(30,130,255,0)');
          ctx.fillStyle = fg;
          ctx.beginPath(); ctx.arc(0, 0, sz * 0.85, 0, Math.PI * 2); ctx.fill();
          ctx.globalCompositeOperation = 'source-over';
          ctx.rotate(-S6O.clock * 5.2);
          ctx.drawImage(im, fi * 64, 0, 64, 64, -sz / 2, -sz / 2, sz, sz);
          ctx.restore();
        }
      }
      for (const ret of S6O.retinas) {
        const u = clamp(ret.t / ret.dur, 0, 1);
        const rad = lerp(42, 16, u);
        const blink = u > 0.65 && Math.floor(ret.t * 22) % 2 === 0;
        ctx.save();
        ctx.strokeStyle = blink ? '#ffffff' : (u > 0.6 ? '#ff4a3a' : '#64f4ff');
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(Math.round(ret.x), Math.round(ret.y), rad, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(ret.x - rad - 5, ret.y); ctx.lineTo(ret.x - rad + 5, ret.y);
        ctx.moveTo(ret.x + rad - 5, ret.y); ctx.lineTo(ret.x + rad + 5, ret.y);
        ctx.moveTo(ret.x, ret.y - rad - 5); ctx.lineTo(ret.x, ret.y - rad + 5);
        ctx.moveTo(ret.x, ret.y + rad - 5); ctx.lineTo(ret.x, ret.y + rad + 5);
        ctx.stroke();
        ctx.restore();
      }
      return r;
    };
  }

  if (S6O.base.bg6Draw) {
    bg6Draw = function() {
      const r = S6O.base.bg6Draw.apply(this, arguments);
      if (isS6() && (carrierBusy() || (typeof bossActive !== 'undefined' && bossActive))) {
        ctx.save();
        ctx.fillStyle = 'rgba(4, 8, 22, 0.22)';
        ctx.fillRect(0, 0, typeof VW === 'number' ? VW : 960, typeof VH === 'number' ? VH : 640);
        ctx.restore();
      }
      return r;
    };
  }

  if (S6O.base.drawEnemy) {
    drawEnemy = function(e) {
      if (isS6() && e) {
        if (e._s6Chrome) return drawChromiumAce(e);
        if (e._s6Gunship) return drawSkyGunship(e);
      }
      const r = S6O.base.drawEnemy.apply(this, arguments);
      if (isS6() && e && !e.dead && e._dyingT == null) {
        if ((e._fb2Stealth || e.type === 's1jetbomber_b') && !e._s6Chrome && !e._s6Gunship && e.y > 0 && e.y < (typeof VH === 'number' ? VH : 640)) {
          const pulse = 0.55 + 0.45 * Math.sin(S6O.clock * 14 + e.x * 0.05);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          for (const sx of [-10, 10]) {
            const eg = ctx.createRadialGradient(e.x + sx, e.y - 12, 1, e.x + sx, e.y - 12, 10);
            eg.addColorStop(0, 'rgba(130,245,255,' + (0.72 * pulse).toFixed(3) + ')');
            eg.addColorStop(1, 'rgba(40,150,255,0)');
            ctx.fillStyle = eg;
            ctx.beginPath(); ctx.arc(e.x + sx, e.y - 12, 10, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        }
        drawS6EliteBar(e);
      }
      return r;
    };
  }

  // Replace giant muddy yellow FOV wedges on Stage 6 regular fighters with sleek storm-cyan laser sightlines!
  if (typeof combatWarningDraw === 'function') {
    const _origS6Warn = combatWarningDraw;
    combatWarningDraw = function (owner, q) {
      if (isS6() && owner && q && q.progress != null && !owner._boss && !owner._mini) {
        const k = clamp(q.progress, 0, 1);
        const ang = Math.atan2((q.ey ?? q.y + 100) - q.y, (q.ex ?? q.x) - q.x);
        const len = Number.isFinite(q.len) ? q.len : 560;
        const ex = q.x + Math.cos(ang) * len, ey = q.y + Math.sin(ang) * len;
        const pulse = 0.5 + 0.5 * Math.sin(S6O.clock * 28);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(110, 238, 255,' + (0.28 + k * 0.55 * pulse).toFixed(3) + ')';
        ctx.lineWidth = 1.4 + k * 2.1;
        ctx.beginPath();
        ctx.moveTo(q.x, q.y);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.fillStyle = 'rgba(220, 252, 255,' + (0.45 + k * 0.50).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(q.x, q.y, 3.2 + k * 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return;
      }
      return _origS6Warn.apply(this, arguments);
    };
  }

  window.__BOF_STAGE6_OVERHAUL_1220 = S6O;
})();
