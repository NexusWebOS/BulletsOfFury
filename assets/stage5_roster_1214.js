'use strict';
/* S5R14: Stage 5 Approved Alien Fighter Refit (Rift-Lancer & Nebula-Dart).
   - Rift-Lancer Twin-Boom Alien Jet (s5skimmer & s5interceptor):
     * 5-angle banked animated sheet + 5-row white hit-flash silhouette
     * Twin animated violet plasma thrusters locked to exhaust nozzles
     * Barrel-locked violet muzzle flashes on outboard twin cannons
     * S-curve strafe volleys + committed-FOV twin purple laser beams (s5skimmer)
       and sweeping flank-dive twin spread bursts (s5interceptor)
   - Nebula-Dart Bio-Rammer (s5rammer):
     * 5-angle banked animated sheet + 5-row white hit-flash silhouette
     * Triple animated violet overdrive thrusters locked to all 3 rear nozzles
     * Alternating committed-FOV Overdrive Scythe-Ram (+ wing plasma fan) and
       committed-FOV Prow Purple Laser Lance (multi-layered player-style beam)
   Set window.S5R14_OFF = 1 to disable. */
(function(){
  const DIR = 'assets/game/levels/stage_05/enemies/roster_1214/';
  const SKINS = {
    s5skimmer: {
      key: 's5r14_rift_lancer', file: 'rift_lancer', w: 96, h: 104,
      guns: [[-27, 29], [26, 29]],
      nose: [0, 44],
      thrusters: [[-11, -30, 30], [10, -30, 30]],
    },
    s5interceptor: {
      key: 's5r14_rift_lancer', file: 'rift_lancer', w: 96, h: 104,
      guns: [[-27, 29], [26, 29]],
      nose: [0, 44],
      thrusters: [[-11, -30, 30], [10, -30, 30]],
    },
    s5rammer: {
      key: 's5r14_nebula_dart', file: 'nebula_dart', w: 96, h: 104,
      guns: [[-29, 25], [28, 25]],
      nose: [0, 46],
      thrusters: [[-12, -31, 26], [0, -35, 34], [11, -31, 26]],
    },
  };
  const LOAD_KEYS = [];

  if (typeof XART !== 'undefined' && XART._src) {
    const seen = new Set();
    for (const sk of Object.values(SKINS)) {
      if (seen.has(sk.key)) continue;
      seen.add(sk.key);
      XART._src[sk.key] = DIR + sk.file + '.png';
      XART._src[sk.key + '_hit'] = DIR + sk.file + '_hit.png';
      LOAD_KEYS.push(sk.key, sk.key + '_hit');
    }
  }

  if (typeof stageLoadBegin === 'function') {
    const baseLoad = stageLoadBegin;
    stageLoadBegin = function(n, keys) {
      return baseLoad.call(this, n, n === 5 ? [...(keys || []), ...LOAD_KEYS] : keys);
    };
  }

  let serial = 0;

  function active() {
    return !window.S5R14_OFF && typeof run !== 'undefined' && run && run.stage === 5;
  }

  function live(e) {
    return !!e && !e.dead && e.hp > 0 && e._dyingT == null;
  }

  function rankIdx() {
    if (typeof target17Rank === 'function') return clamp(target17Rank(), 0, 4);
    if (typeof ai27Level === 'function') return clamp(ai27Level() * 2, 0, 4);
    return 1;
  }

  function worldPoint(e, lx, ly, rot) {
    const c = Math.cos(rot), s = Math.sin(rot);
    return { x: e.x + lx * c - ly * s, y: e.y + lx * s + ly * c };
  }

  function initState(e) {
    if (e._s5r14) return e._s5r14;
    const id = ++serial;
    const left = typeof camLeftX === 'function' ? camLeftX() : 0;
    const right = typeof camRightX === 'function' ? camRightX() : 480;
    const mid = (left + right) / 2;
    const side = e.x < mid ? 1 : -1;
    const home = clamp(e.x, left + 76, right - 76);
    const st = {
      id,
      phase: 'entry',
      t: 0,
      age: 0,
      beat: 0,
      round: 0,
      passes: 0,
      head: Math.PI / 2,
      wantHead: Math.PI / 2,
      home,
      side,
      passY: clamp((typeof PLAY !== 'undefined' ? PLAY.y : 0) + 112 + (id % 3) * 34, 108, 224),
      mode: (e.type === 's5rammer' && (id % 2 === 0)) ? 'lance' : 'ram',
      thrustBoost: 1.0,
      lanes: [],
      beams: [],
      muzzles: [],
      warm: 0.75,
      prevX: e.x,
      bank: 0,
    };
    e._s5r14 = st;
    return st;
  }

  function setPhase(e, phase) {
    const S = e._s5r14;
    S.phase = phase;
    S.t = 0;
    S.round = 0;
    S.beat = 0;
  }

  function addMuzzle(e, lx, ly, size) {
    const S = e._s5r14;
    if (!S) return;
    S.muzzles.push({ lx, ly, t: 0, life: 0.14, size: size || 30 });
  }

  function fireAlienShot(e, lx, ly, angle, speed, silent) {
    if (!live(e)) return null;
    const S = e._s5r14;
    const rot = S.head - Math.PI / 2;
    const p = worldPoint(e, lx, ly, rot);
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
    addMuzzle(e, lx, ly, 30);
    if (!silent && typeof Audio !== 'undefined' && Audio.SFX) {
      Audio.SFX.enemyPulseLaserAlien?.();
    }
    return b;
  }

  function tickBeams(e, dt) {
    const S = e._s5r14;
    if (!S.beams.length) return;
    const rot = S.head - Math.PI / 2;
    for (const B of S.beams) {
      B.t += dt;
      const p = worldPoint(e, B.lx, B.ly, rot);
      B.x = p.x;
      B.y = p.y;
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

  function tickSkimmer(e, dt) {
    const S = initState(e);
    const sk = SKINS.s5skimmer;
    const r = rankIdx();
    const T = typeof targetShip === 'function' ? targetShip(e.x, e.y) : { x: 240, y: 420 };
    const left = typeof camLeftX === 'function' ? camLeftX() + 64 : 64;
    const right = typeof camRightX === 'function' ? camRightX() - 64 : 416;

    if (S.phase === 'entry') {
      S.thrustBoost = 1.25;
      const dx = clamp(S.home - e.x, -220 * dt, 220 * dt);
      const dy = clamp(S.passY - e.y, -90 * dt, (175 + r * 14) * dt);
      e.x += dx; e.y += dy;
      const want = Math.atan2(Math.max(40, dy / Math.max(dt, 0.001)), dx / Math.max(dt, 0.001));
      S.head += clamp(s1aAngle(want - S.head), -4.2 * dt, 4.2 * dt);
      if (Math.abs(e.x - S.home) < 4 && Math.abs(e.y - S.passY) < 4) {
        S.head = Math.PI / 2;
        setPhase(e, 'strafe');
      }
    } else if (S.phase === 'strafe') {
      // Smooth S-curve lateral strafe with alternating twin-wing laser volleys
      S.thrustBoost = 1.1;
      const sweepSpeed = (128 + r * 16) * S.side;
      const nx = e.x + sweepSpeed * dt;
      if (nx < left || nx > right) S.side *= -1;
      e.x = clamp(nx, left, right);
      e.y += Math.sin(S.t * 4.2) * 32 * dt + 14 * dt;
      const aim = Math.atan2(T.y - e.y, T.x - e.x);
      const want = Math.PI / 2 + clamp(s1aAngle(aim - Math.PI / 2), -0.45, 0.45);
      S.head += clamp(s1aAngle(want - S.head), -3.2 * dt, 3.2 * dt);

      const maxVolleys = [3, 4, 4, 5, 6][r];
      if (S.beat <= 0 && S.round < maxVolleys && e.y < (typeof VH === 'number' ? VH : 512) - 110) {
        const alt = S.round % 2;
        const [gx, gy] = sk.guns[alt];
        fireAlienShot(e, gx, gy, S.head, 4.7 + r * 0.28, false);
        if (r >= 2) {
          const [gx2, gy2] = sk.guns[1 - alt];
          fireAlienShot(e, gx2, gy2, S.head + (alt ? -0.10 : 0.10), 4.5 + r * 0.26, true);
        }
        S.round++;
        S.beat = [0.28, 0.24, 0.21, 0.18, 0.16][r];
      }
      if (S.t > 1.45) {
        S.passes++;
        // Commit to a twin purple laser beam tell!
        const aimBeam = Math.atan2(T.y - e.y, T.x - e.x);
        S.wantHead = Math.PI / 2 + clamp(s1aAngle(aimBeam - Math.PI / 2), -0.34, 0.34);
        S.warm = [0.85, 0.76, 0.68, 0.60, 0.54][r];
        S.lanes = sk.guns.map(([lx, ly]) => ({ lx, ly, width: 16 }));
        setPhase(e, 'beam-tell');
        if (typeof Audio !== 'undefined' && Audio.SFX) Audio.SFX.bossWeaponCharge?.();
      }
    } else if (S.phase === 'beam-tell') {
      S.thrustBoost = 0.85;
      S.head += clamp(s1aAngle(S.wantHead - S.head), -4.5 * dt, 4.5 * dt);
      e.y += 10 * dt;
      if (typeof combatWarningTick === 'function') combatWarningTick(e, 's5r14-twinbeam', S.t, S.warm);
      if (S.t >= S.warm) {
        S.lanes = [];
        const dur = [0.68, 0.76, 0.84, 0.90, 0.96][r];
        const rot = S.head - Math.PI / 2;
        S.beams = sk.guns.map(([lx, ly]) => {
          const p = worldPoint(e, lx, ly, rot);
          addMuzzle(e, lx, ly, 36);
          return { lx, ly, x: p.x, y: p.y, angle: S.head, lockAngle: S.head, width: 16, t: 0, life: dur };
        });
        setPhase(e, 'beam-fire');
        if (typeof Audio !== 'undefined' && Audio.SFX) Audio.SFX.enemyHeavyLaser?.();
      }
    } else if (S.phase === 'beam-fire') {
      S.thrustBoost = 0.95;
      e.y -= 14 * dt; // Slight beam recoil!
      if (!S.beams.length) {
        setPhase(e, 'exit');
        if (typeof Audio !== 'undefined' && Audio.SFX) Audio.SFX.jetDash?.();
      }
    } else {
      // Afterburner exit
      S.thrustBoost = 1.65;
      S.head += clamp(s1aAngle(Math.PI / 2 - S.head), -3.2 * dt, 3.2 * dt);
      e.x += S.side * 65 * dt;
      e.y += 285 * dt;
    }
  }

  function tickInterceptor(e, dt) {
    const S = initState(e);
    const sk = SKINS.s5interceptor;
    const r = rankIdx();
    const T = typeof targetShip === 'function' ? targetShip(e.x, e.y) : { x: 240, y: 420 };
    const left = typeof camLeftX === 'function' ? camLeftX() + 48 : 48;
    const right = typeof camRightX === 'function' ? camRightX() - 48 : 432;

    if (S.phase === 'entry') {
      S.thrustBoost = 1.3;
      const spdY = [155, 170, 185, 200, 215][r];
      const dx = clamp((S.home + S.side * 36) - e.x, -95 * dt, 95 * dt);
      e.x = clamp(e.x + dx, left, right);
      e.y += spdY * dt;
      S.head = Math.atan2(spdY, dx / Math.max(dt, 0.001));
      if (e.y >= (typeof viewTopY === 'function' ? viewTopY() : 0) + 84) {
        const aim = Math.atan2(T.y - e.y, T.x - e.x);
        S.wantHead = Math.PI / 2 + clamp(s1aAngle(aim - Math.PI / 2), -0.44, 0.44);
        S.warm = [0.58, 0.50, 0.44, 0.38, 0.34][r];
        setPhase(e, 'tell');
      }
    } else if (S.phase === 'tell') {
      S.thrustBoost = 1.05;
      S.head += clamp(s1aAngle(S.wantHead - S.head), -4.0 * dt, 4.0 * dt);
      e.x = clamp(e.x - S.side * 68 * dt, left, right);
      e.y += [88, 98, 108, 118, 126][r] * dt;
      if (typeof combatWarningTick === 'function') combatWarningTick(e, 's5r14-int', S.t, S.warm);
      if (S.t >= S.warm) setPhase(e, 'volley');
    } else if (S.phase === 'volley') {
      S.thrustBoost = 1.15;
      e.x = clamp(e.x - S.side * 92 * dt, left, right);
      e.y += [92, 102, 112, 122, 130][r] * dt;
      const rounds = [3, 3, 4, 5, 5][r];
      if (S.beat <= 0 && S.round < rounds && e.y < (typeof VH === 'number' ? VH : 512) - 96) {
        const spread = (S.round - (rounds - 1) / 2) * 0.06;
        fireAlienShot(e, sk.guns[0][0], sk.guns[0][1], S.head + spread, 4.9 + r * 0.25, false);
        fireAlienShot(e, sk.guns[1][0], sk.guns[1][1], S.head - spread, 4.9 + r * 0.25, true);
        S.round++;
        S.beat = [0.24, 0.21, 0.19, 0.16, 0.14][r];
      }
      if (S.round >= rounds || e.y > (typeof VH === 'number' ? VH : 512) - 105) {
        setPhase(e, 'exit');
      }
    } else {
      S.thrustBoost = 1.6;
      const spdY = [235, 255, 275, 295, 315][r];
      e.x += S.side * 82 * dt;
      e.y += spdY * dt;
      S.head += clamp(s1aAngle(Math.atan2(spdY, S.side * 82) - S.head), -3.5 * dt, 3.5 * dt);
    }
  }

  function tickRammer(e, dt) {
    const S = initState(e);
    const sk = SKINS.s5rammer;
    const r = rankIdx();
    const T = typeof targetShip === 'function' ? targetShip(e.x, e.y) : { x: 240, y: 420 };

    if (S.phase === 'entry') {
      S.thrustBoost = 1.3;
      e.y += [125, 165, 195, 225, 255][r] * dt;
      S.head = Math.PI / 2;
      if (e.y >= (typeof PLAY !== 'undefined' ? PLAY.y : 0) + 102) {
        const aim = Math.atan2(T.y - e.y, T.x - e.x);
        S.wantHead = Math.PI / 2 + clamp(s1aAngle(aim - Math.PI / 2), -0.62, 0.62);
        S.head = S.wantHead;
        if (S.mode === 'lance') {
          S.warm = [0.88, 0.78, 0.68, 0.60, 0.52][r];
          S.lanes = [{ lx: sk.nose[0], ly: sk.nose[1], width: 28 }];
          setPhase(e, 'lance-tell');
          if (typeof Audio !== 'undefined' && Audio.SFX) Audio.SFX.bossWeaponCharge?.();
        } else {
          S.warm = [0.66, 0.54, 0.44, 0.36, 0.30][r];
          S.lanes = [{ lx: sk.nose[0], ly: sk.nose[1], width: 32 }];
          setPhase(e, 'ram-tell');
        }
      }
    } else if (S.phase === 'ram-tell') {
      S.thrustBoost = 1.45;
      if (typeof combatWarningTick === 'function') combatWarningTick(e, 's511-ram', S.t, S.warm);
      if (S.t >= S.warm) {
        S.lanes = [];
        setPhase(e, 'ram');
        if (typeof Audio !== 'undefined' && Audio.SFX) Audio.SFX.jetDash?.();
      }
    } else if (S.phase === 'ram') {
      S.thrustBoost = 1.95; // Triple purple overdrive!
      const sp = [420, 520, 620, 720, 820][r];
      e.x += Math.cos(S.head) * sp * dt;
      e.y += Math.sin(S.head) * sp * dt;
      // Fire a scythe-wing plasma split fan once mid-charge
      if (S.round === 0 && S.t >= 0.16) {
        fireAlienShot(e, sk.guns[0][0], sk.guns[0][1], S.head - 0.30, 4.4 + r * 0.25, false);
        fireAlienShot(e, sk.guns[1][0], sk.guns[1][1], S.head + 0.30, 4.4 + r * 0.25, true);
        S.round = 1;
      }
    } else if (S.phase === 'lance-tell') {
      S.thrustBoost = 0.9;
      e.y += 12 * dt;
      if (typeof combatWarningTick === 'function') combatWarningTick(e, 's5r14-lance', S.t, S.warm);
      if (S.t >= S.warm) {
        S.lanes = [];
        const dur = [0.76, 0.84, 0.92, 1.00, 1.08][r];
        const rot = S.head - Math.PI / 2;
        const p = worldPoint(e, sk.nose[0], sk.nose[1], rot);
        addMuzzle(e, sk.nose[0], sk.nose[1], 44);
        S.beams = [{ lx: sk.nose[0], ly: sk.nose[1], x: p.x, y: p.y, angle: S.head, lockAngle: S.head, width: 26, t: 0, life: dur }];
        setPhase(e, 'lance-fire');
        if (typeof Audio !== 'undefined' && Audio.SFX) Audio.SFX.enemyHeavyLaser?.();
      }
    } else if (S.phase === 'lance-fire') {
      S.thrustBoost = 1.1;
      e.y -= 18 * dt; // Heavy beam recoil
      if (!S.beams.length) {
        setPhase(e, 'exit');
        if (typeof Audio !== 'undefined' && Audio.SFX) Audio.SFX.jetDash?.();
      }
    } else {
      S.thrustBoost = 1.75;
      S.head += clamp(s1aAngle(Math.PI / 2 - S.head), -3.0 * dt, 3.0 * dt);
      e.y += 330 * dt;
    }
  }

  // Hook s5SpaceTick for upgraded flight patterns & weapons
  if (typeof s5SpaceTick === 'function') {
    const baseTick = s5SpaceTick;
    s5SpaceTick = function(e, dt) {
      if (active() && e && SKINS[e.type]) {
        if (!live(e)) return;
        if (e._stagger > 0) { e._stagger = Math.max(0, e._stagger - dt); return; }
        const S = initState(e);
        S.age += dt;
        S.t += dt;
        S.beat -= dt;
        e.shoots = e.armed = false;
        e.fireCd = e._fcd = 999;
        e._s5Act = null;

        for (const m of S.muzzles) m.t += dt;
        S.muzzles = S.muzzles.filter(m => m.t < m.life);

        if (e._shieldStun > 0 || e._frozen || e._mercuryLock > 0) {
          S.beams = [];
          S.lanes = [];
          return;
        }

        tickBeams(e, dt);

        if (e.type === 's5skimmer') tickSkimmer(e, dt);
        else if (e.type === 's5interceptor') tickInterceptor(e, dt);
        else if (e.type === 's5rammer') tickRammer(e, dt);

        e.spin = S.head - Math.PI / 2;
        if (e._s511) e._s511.head = S.head;

        const vh = typeof VH === 'number' ? VH : 512;
        const left = typeof camLeftX === 'function' ? camLeftX() : 0;
        const right = typeof camRightX === 'function' ? camRightX() : 480;
        if (S.age > 22 || e.y > vh + 130 || e.x < left - 200 || e.x > right + 200 || (S.phase === 'exit' && e.y < -150)) {
          e.dead = true;
          S.beams = [];
          S.lanes = [];
          S.muzzles = [];
        }
        return;
      }
      return baseTick.apply(this, arguments);
    };
  }

  // Clean up beams & muzzles on kill
  if (typeof killEnemy === 'function') {
    const baseKill = killEnemy;
    killEnemy = function(e) {
      const r = baseKill.apply(this, arguments);
      if (e && e._s5r14 && !live(e)) {
        e._s5r14.beams = [];
        e._s5r14.lanes = [];
        e._s5r14.muzzles = [];
      }
      return r;
    };
  }

  function bankRowFor(e) {
    const S = e._s5r14;
    const px = S ? S.prevX : (typeof e._s5r14PrevX === 'number' ? e._s5r14PrevX : e.x);
    const dx = e.x - px;
    if (S) S.prevX = e.x; else e._s5r14PrevX = e.x;
    const raw = Math.abs(dx) > 0.01 ? dx * 18 : (typeof e.vx === 'number' ? e.vx * 18 : 0);
    const prevBank = S ? S.bank : (typeof e._s5r14Bank === 'number' ? e._s5r14Bank : 0);
    const smooth = prevBank * 0.76 + raw * 0.24;
    if (S) S.bank = smooth; else e._s5r14Bank = smooth;
    return clamp(Math.round(smooth / 36) + 2, 0, 4);
  }

  function drawPurpleLaserBeam(B, t) {
    const u = clamp(B.t / B.life, 0, 1);
    const fade = u < 0.08 ? u / 0.08 : (u > 0.80 ? (1 - u) / 0.20 : 1);
    const pulse = 0.90 + 0.16 * Math.sin(t * 54);
    const w = B.width * pulse * fade;
    const ex = B.x + Math.cos(B.angle) * 1100;
    const ey = B.y + Math.sin(B.angle) * 1100;

    // 1. Authored violet Stage 5 pixel-art laser segments along the beam
    if (typeof v31Blit === 'function' && typeof S511_ART !== 'undefined' && S511_ART.banks?.laser) {
      const segSize = Math.max(38, B.width * 64 / 18);
      const step = segSize * 0.72;
      const lf = Math.floor(B.t * 28) % 4;
      for (let d = segSize * 0.32; d < 1100; d += step) {
        const bx = B.x + Math.cos(B.angle) * d;
        const by = B.y + Math.sin(B.angle) * d;
        if (bx < (typeof camLeftX === 'function' ? camLeftX() : 0) - 64 ||
            bx > (typeof camRightX === 'function' ? camRightX() : 480) + 64 ||
            by > (typeof VH === 'number' ? VH : 512) + 64) continue;
        v31Blit(S511_ART.banks.laser, lf, B.angle, bx, by, segSize);
      }
    }

    // 2. Player-style multi-layered additive purple plasma sheath + white-hot core
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.strokeStyle = `rgba(176, 46, 255, ${(0.62 * fade).toFixed(2)})`;
    ctx.lineWidth = w * 1.45;
    ctx.beginPath(); ctx.moveTo(B.x, B.y); ctx.lineTo(ex, ey); ctx.stroke();

    ctx.strokeStyle = `rgba(244, 128, 255, ${(0.88 * fade).toFixed(2)})`;
    ctx.lineWidth = w * 0.72;
    ctx.beginPath(); ctx.moveTo(B.x, B.y); ctx.lineTo(ex, ey); ctx.stroke();

    ctx.strokeStyle = `rgba(255, 255, 255, ${(0.98 * fade).toFixed(2)})`;
    ctx.lineWidth = Math.max(2.5, w * 0.30);
    ctx.beginPath(); ctx.moveTo(B.x, B.y); ctx.lineTo(ex, ey); ctx.stroke();

    // 3. Blazing violet muzzle orb at emitter tip
    if (typeof v31Blit === 'function' && typeof S511_ART !== 'undefined' && S511_ART.banks?.muzzle) {
      v31Blit(S511_ART.banks.muzzle, Math.floor(B.t * 28) % 4, B.angle, B.x, B.y, Math.max(32, B.width * 1.9));
    }
    ctx.restore();
  }

  if (typeof drawEnemy === 'function') {
    const baseDrawEnemy = drawEnemy;
    drawEnemy = function(e) {
      if (active() && e && !e.dead && SKINS[e.type]) {
        const sk = SKINS[e.type];
        const hit = e.flash > 0;
        const im = typeof XART !== 'undefined' ? XART.get(hit ? sk.key + '_hit' : sk.key) : null;
        if (im && im.complete && im.naturalWidth) {
          const S = e._s5r14;
          const t = (typeof efxClock === 'number' ? efxClock : 0) + (e._et || 0);
          const bankRow = e._dyingT != null ? 2 : bankRowFor(e);
          let rot = 0;
          if (e._dyingT != null) rot = e.spin || 0;
          else if (S && typeof S.head === 'number') rot = S.head - Math.PI / 2;
          else if (e._s511 && typeof e._s511.head === 'number') rot = e._s511.head - Math.PI / 2;
          else if (typeof e.spin === 'number') rot = e.spin;

          // Back shield layer
          if (e._esh && typeof drawEnemyShieldLayer === 'function') drawEnemyShieldLayer(e, false);

          // 1. Committed FOV warning lanes (drawn beneath ship & beams)
          if (S && live(e) && S.lanes.length && typeof combatWarningDraw === 'function') {
            const prog = clamp(S.t / Math.max(0.05, S.warm), 0, 1);
            for (const L of S.lanes) {
              const p = worldPoint(e, L.lx, L.ly, rot);
              const ang = S.head;
              combatWarningDraw(e, {
                x: p.x, y: p.y,
                ex: p.x + Math.cos(ang) * 1100,
                ey: p.y + Math.sin(ang) * 1100,
                len: 1100,
                progress: prog,
                width: L.width,
                fieldOnly: true,
              });
            }
          }

          // 2. Animated violet plasma thrusters locked to every rear nozzle socket
          if (e._dyingT == null && typeof v31Blit === 'function' && typeof S511_ART !== 'undefined' && S511_ART.banks?.thruster) {
            const boost = S ? S.thrustBoost : 1.0;
            const tf = Math.floor(t * 28) % 4;
            const bankScaleX = [0.78, 0.90, 1.0, 0.90, 0.78][bankRow];
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            for (const [tx, ty, baseSz] of sk.thrusters) {
              const p = worldPoint(e, tx * bankScaleX, ty, rot);
              const flick = 0.92 + 0.16 * Math.sin(t * 42 + tx);
              v31Blit(S511_ART.banks.thruster, tf, rot + Math.PI / 2, p.x, p.y, baseSz * boost * flick);
            }
            ctx.restore();
          }

          // 3. 5-angle banked ship body (or 5-row pure white hit-flash silhouette)
          ctx.save();
          ctx.translate(Math.round(e.x), Math.round(e.y));
          if (Math.abs(rot) > 0.005) ctx.rotate(rot);
          const f = e._dyingT != null ? 0 : (Math.floor(t * 16) % 4);
          const sy = im.height >= sk.h * 5 ? bankRow * sk.h : 0;
          if (hit) {
            ctx.drawImage(im, 0, sy, sk.w, sk.h, -sk.w / 2, -sk.h / 2, sk.w, sk.h);
          } else {
            ctx.drawImage(im, f * sk.w, sy, sk.w, sk.h, -sk.w / 2, -sk.h / 2, sk.w, sk.h);
          }
          ctx.restore();

          // 4. Barrel-locked violet muzzle flashes
          if (S && live(e) && S.muzzles.length && typeof v31Blit === 'function' && typeof S511_ART !== 'undefined' && S511_ART.banks?.muzzle) {
            const bankScaleX = [0.78, 0.90, 1.0, 0.90, 0.78][bankRow];
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            for (const m of S.muzzles) {
              const p = worldPoint(e, m.lx * bankScaleX, m.ly, rot);
              const mf = Math.min(3, Math.floor((m.t / m.life) * 4));
              v31Blit(S511_ART.banks.muzzle, mf, rot + Math.PI / 2, p.x, p.y, m.size);
            }
            ctx.restore();
          }

          // 5. Active Purple Laser Beams
          if (S && live(e) && S.beams.length) {
            for (const B of S.beams) drawPurpleLaserBeam(B, t);
          }

          e._drawW = sk.w;
          e._drawH = sk.h;
          e._s5r14Rendered = { key: hit ? sk.key + '_hit' : sk.key, frame: f, bankRow, hit, beams: S ? S.beams.length : 0, muzzles: S ? S.muzzles.length : 0 };

          if (e._esh && typeof drawEnemyShieldLayer === 'function') {
            drawEnemyShieldLayer(e, true);
            if (typeof bet24Bar === 'function') bet24Bar(e);
          }
          return true;
        }
      }
      return baseDrawEnemy.apply(this, arguments);
    };
  }

  window.BOF_STAGE5_ROSTER_1214 = { skins: SKINS, loadKeys: LOAD_KEYS };
})();
