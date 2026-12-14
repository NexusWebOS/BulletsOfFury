'use strict';
/* VD14: Stage 8 & Stage 9 Descent-Style Alien Void Drone AI & Arsenal.
   Gives Stage 8 (Void Space) & Stage 9 (Velocity Void) enemies predatory 6-DOF
   hover-strafing, reactive bullet-dodging jukes, twin/quad alien lasers,
   converging photon cannons, telegraphed sweeping void beams, and volatile
   splitting plasma orbs — scaled across Easy / Normal / Hard / Furious / Insanity.
   Set window.VD14_OFF = 1 to disable. */
(function(){
  const DIFF_CFG = {
    easy:     { rate: 0.62, spd: 0.78, warnAdd: 0.38, juke: 0.18, beamW: 12, split: 0,  burst: 1, lead: 0.12 },
    normal:   { rate: 0.85, spd: 0.94, warnAdd: 0.16, juke: 0.38, beamW: 16, split: 4,  burst: 2, lead: 0.28 },
    hard:     { rate: 1.05, spd: 1.06, warnAdd: 0.04, juke: 0.58, beamW: 20, split: 6,  burst: 2, lead: 0.45 },
    furious:  { rate: 1.28, spd: 1.16, warnAdd: 0.00, juke: 0.78, beamW: 24, split: 8,  burst: 3, lead: 0.62 },
    insanity: { rate: 1.45, spd: 1.24, warnAdd: -0.06,juke: 0.92, beamW: 28, split: 10, burst: 3, lead: 0.78 },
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
    s9gunship:     'beam',
    s9prism:       'beam',
    vmanta:        'beam',
    s9beacon:      'plasma',
    s9singularity: 'plasma',
    pmine:         'plasma',
    s9ring:        'spinner',
    s9gateturret:  'spinner',
    tsplit:        'spinner',
  };

  const VD14 = {
    beams: [],
    orbs: [],
    flashes: [],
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
    const baseCd = role === 'beam' ? 2.6 : role === 'plasma' ? 2.2 : role === 'spinner' ? 1.9 : 1.35;
    e._vd14 = {
      role,
      age: 0,
      cd: (baseCd * (0.55 + Math.random() * 0.45)) / d.rate,
      jukeCd: 0.7 + Math.random() * 0.6,
      jukeVx: 0,
      jukeT: 0,
      strafeDir: Math.random() < 0.5 ? -1 : 1,
      strafeT: 1.2 + Math.random() * 1.1,
      burstLeft: 0,
      burstT: 0,
      burstAim: Math.PI / 2,
      spinA: Math.random() * TAU,
      beam: null,
      hoverY: viewTopY() + 105 + Math.random() * 145,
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
    if (eBullets.length >= 210) return null;
    const d = VD14.diffCfg();
    const q = eShootT(x, y, ang, (spd * d.spd) / 60, kind, Object.assign({ owner: e, noMuzzle: true, silent: true }, opts || {}));
    if (q) q._vd14 = 1;
    return q;
  }

  function addMuzzle(x, y, color) {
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

  function fireLaserBurst(e, V, d) {
    const a = V.burstAim;
    const off = Math.min(20, Math.max(10, (e.w || 36) * 0.28));
    const nx = -Math.sin(a) * off, ny = Math.cos(a) * off;
    const kind = V.stage === 8 ? 's9needle' : 's9needle';
    const tint = V.stage === 8 ? '#ff3b7f' : '#38f2ff';
    spawnShot(e, e.x + nx, e.y + ny, a, 325, kind, { tint, szMul: 1.05 });
    spawnShot(e, e.x - nx, e.y - ny, a, 325, kind, { tint, szMul: 1.05 });
    if (d.burst >= 3 && V.burstLeft === 1) {
      spawnShot(e, e.x, e.y, a - 0.14, 295, kind, { tint });
      spawnShot(e, e.x, e.y, a + 0.14, 295, kind, { tint });
    }
    addMuzzle(e.x, e.y + 12, tint);
    if (typeof enemyShotSfx === 'function') enemyShotSfx('laser');
    VD14.stat.lasers++;
  }

  function firePhotonCannon(e, V, d) {
    const a = aimLead(e, 270, d.lead);
    const kind = V.stage === 8 ? 's9warp' : 's9pair';
    const spread = 0.16;
    spawnShot(e, e.x - 12, e.y + 8, a - spread, 265, kind, { curve: 0.008 });
    spawnShot(e, e.x + 12, e.y + 8, a + spread, 265, kind, { curve: -0.008 });
    if (d.rate >= 1.05) {
      spawnShot(e, e.x, e.y + 10, a, 305, 's9needle', { tint: V.stage === 8 ? '#ff88ff' : '#55ffff' });
    }
    addMuzzle(e.x, e.y + 10, V.stage === 8 ? '#c44dff' : '#40e8ff');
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
    const arms = d.rate >= 1.25 ? 6 : 4;
    V.spinA += 0.48;
    for (let i = 0; i < arms; i++) {
      const a = V.spinA + (i * TAU) / arms;
      spawnShot(e, e.x, e.y, a, 215, 's9needle', { tint: V.stage === 8 ? '#ff44aa' : '#38f2ff' });
    }
    if (d.rate >= 0.85) {
      const aim = aimLead(e, 275, d.lead);
      spawnShot(e, e.x, e.y + 8, aim, 275, V.stage === 8 ? 's9warp' : 's9pair');
    }
    addMuzzle(e.x, e.y, V.stage === 8 ? '#ff44aa' : '#38f2ff');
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

  function tickBeams(dt) {
    for (const B of VD14.beams) {
      if (B.dead) continue;
      if (!B.owner || B.owner.dead || B.owner._dyingT != null) { B.dead = true; continue; }
      B.t += dt;
      B.x = B.owner.x;
      B.y = B.owner.y + 12;
      if (B.t < B.warn) {
        if (typeof combatWarningTick === 'function') combatWarningTick(B.owner, 'vd14-beam', B.t, B.warn);
      } else if (B.t < B.warn + B.fire) {
        if (!B.fired) {
          B.fired = true;
          if (typeof combatAudio0927 === 'function') combatAudio0927(B.owner, 'bossfireTidalfusion', 0.16);
          shake = Math.max(shake, 2.5);
        }
        B.angle += B.sweep * dt;
        const ex = B.x + Math.cos(B.angle) * 900, ey = B.y + Math.sin(B.angle) * 900;
        for (const seat of seatList()) withSeat(seat, () => {
          if (segmentHitPlayer(B.x, B.y, ex, ey, B.width * 0.45)) playerHit('Alien Void Beam');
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

  function tickDrones(dt) {
    if (!isActiveStage()) {
      if (VD14.beams.length || VD14.orbs.length) { VD14.beams = []; VD14.orbs = []; }
      return;
    }
    const d = VD14.diffCfg();
    const left = camLeftX() + 36, right = camRightX() - 36, top = viewTopY() + 32;

    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!eligible(e)) continue;
      const V = initDrone(e);
      V.age += dt;
      V.jukeCd = Math.max(0, V.jukeCd - dt);

      // Only apply Descent tactical hover-strafing & firing once on-screen
      const onScreen = e.x >= left - 20 && e.x <= right + 20 && e.y >= top && e.y <= VH * 0.72;
      if (!onScreen) continue;

      // 1. Reactive Descent bullet-dodging sidestep
      tryDescentJuke(e, V, d);
      if (V.jukeT > 0) {
        V.jukeT -= dt;
        e.x = clamp(e.x + V.jukeVx * dt, left, right);
      } else if (!V.beam) {
        // Predatory lateral hover-strafe
        V.strafeT -= dt;
        if (V.strafeT <= 0) {
          V.strafeDir = -V.strafeDir;
          V.strafeT = 0.95 + Math.random() * 1.1;
        }
        const strafeSpd = (V.role === 'laser' ? 78 : V.role === 'photon' ? 68 : 44) * Math.min(1.25, d.spd);
        e.x = clamp(e.x + V.strafeDir * strafeSpd * dt, left, right);
        if (e.x <= left + 4) V.strafeDir = 1;
        else if (e.x >= right - 4) V.strafeDir = -1;
      }

      // 2. Continue active multi-round laser burst
      if (V.burstLeft > 0) {
        V.burstT -= dt;
        if (V.burstT <= 0) {
          V.burstLeft--;
          V.burstT = 0.14;
          fireLaserBurst(e, V, d);
        }
        continue;
      }

      // 3. Weapon cycle (skip while firing a beam)
      if (V.beam) continue;
      V.cd -= dt;
      if (V.cd <= 0) {
        if (V.role === 'laser') {
          V.burstAim = aimLead(e, 325, d.lead);
          V.burstLeft = d.burst;
          V.burstT = 0;
          V.cd = (1.55 + Math.random() * 0.55) / d.rate;
        } else if (V.role === 'photon') {
          firePhotonCannon(e, V, d);
          V.cd = (1.65 + Math.random() * 0.55) / d.rate;
        } else if (V.role === 'beam') {
          startVoidBeam(e, V, d);
          V.cd = (3.25 + Math.random() * 0.75) / d.rate;
        } else if (V.role === 'plasma') {
          firePlasmaOrb(e, V, d);
          V.cd = (2.35 + Math.random() * 0.65) / d.rate;
        } else {
          fireSpinnerCross(e, V, d);
          V.cd = (1.95 + Math.random() * 0.55) / d.rate;
        }
      }
    }

    tickBeams(dt);
    tickOrbs(dt);
    for (const f of VD14.flashes) f.t += dt;
    VD14.flashes = VD14.flashes.filter(f => f.t < f.life);
  }

  function drawDescentFX() {
    if (!isActiveStage()) return;
    if (!VD14.beams.length && !VD14.orbs.length && !VD14.flashes.length) return;

    ctx.save();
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
    return baseBegin.apply(this, arguments);
  };

  window.VD14 = VD14;
})();
