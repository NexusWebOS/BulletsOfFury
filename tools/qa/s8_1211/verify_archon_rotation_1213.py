"""Verify Archon 16-frame rotation pass (8 purple + 8 fiery orange glow), warning lanes, tipping profile lasers, and live collision."""
from pathlib import Path
from harness import Game

out_dir = Path("_shots/archon_live_1212")
out_dir.mkdir(parents=True, exist_ok=True)

game = Game(8, "furious")
try:
    game.ev("""()=>{v18Enter(B,2,6);v18Fight(B);B._r30.mode='fight';B.enter=false;
      BOFCinematicDirector.cancel();window.N=B._r30.v18;
      window.beginRot=()=>{N.attack=B._r30.attack=null;nb23Start(B,'rotationPass');window.A=N.attack;};
      player.invuln=0;run.armor=run.shield=0;DBGT.god=true;
      kdReset();beginRot();}""")

    frames_seen = set()
    glow_min, glow_max = 1.0, 0.0
    warn_seen = False
    right_shot = False
    left_shot = False
    tipped = False
    shot_imgs = {}

    for step in range(950):
        rows = game.tick(1, pre="player.x=camLeftX()+viewW()/2;player.y=viewTopY()+viewH()*.50;")
        assert not rows, rows
        st = game.ev("""()=>({active:N.attack===A,t:A.t,frame:A.frame,glow:A.glow||0,
          warn:!!A.warning,warnK:A.warning?A.warning.k:0,
          rays:A.rays.map(r=>({dx:r.dx,dy:r.dy,x:r.at.x,y:r.at.y})),
          profile:A.profile,bx:B.x,by:B.y,noHit:!!B._noHit})""")
        if not st["active"]:
            break
        if st["frame"] is not None:
            frames_seen.add(st["frame"])
        glow_min = min(glow_min, st["glow"])
        glow_max = max(glow_max, st["glow"])
        if st["warn"]:
            warn_seen = True
            if "warn" not in shot_imgs and st["warnK"] > 0.55 and not st["noHit"]:
                game.p.screenshot(path=str(out_dir / "rot_warn.png"))
                shot_imgs["warn"] = st["t"]
        if st["rays"]:
            r0 = st["rays"][0]
            assert st["glow"] == 1, f"Expected full orange glow during laser, got {st['glow']}"
            if abs(r0["dy"]) > 0.015:
                tipped = True
            if st["profile"] == 2 and r0["dx"] > 0.9:
                right_shot = True
                if "right" not in shot_imgs:
                    game.p.screenshot(path=str(out_dir / "rot_beam_right.png"))
                    shot_imgs["right"] = st["t"]
            if st["profile"] == 6 and r0["dx"] < -0.9:
                left_shot = True
                if "left" not in shot_imgs:
                    game.p.screenshot(path=str(out_dir / "rot_beam_left.png"))
                    shot_imgs["left"] = st["t"]
        if "spin_orange" not in shot_imgs and st["t"] > 2.0 and not st["noHit"] and st["glow"] > 0.85 and st["frame"] in (1, 3, 4, 5, 7):
            game.p.screenshot(path=str(out_dir / "rot_spin_orange.png"))
            shot_imgs["spin_orange"] = st["t"]

    drawn_glow = game.ev("()=>[...KD.keys()].filter(k=>k.startsWith('archon_yaw_glow_')).length")
    drawn_base = game.ev("()=>[...KD.keys()].filter(k=>/^archon_yaw_\\d+$/.test(k)).length")
    clean_end = game.ev("()=>N.attack!==A&&!B._noHit")

    print("Frames seen:", sorted(frames_seen), "glow range:", round(glow_min, 3), "..", round(glow_max, 3), flush=True)
    print("Drawn base/glow cells:", drawn_base, drawn_glow, "shots:", shot_imgs, flush=True)
    assert len(frames_seen) == 8, f"Missing yaw frames: {frames_seen}"
    assert glow_min < 0.35 and glow_max == 1.0, f"Glow did not pulse properly: {glow_min}..{glow_max}"
    assert drawn_base >= 7 and drawn_glow >= 7, f"Expected base and glow yaw cells drawn, got {drawn_base}/{drawn_glow}"
    assert warn_seen and right_shot and left_shot and tipped, (warn_seen, right_shot, left_shot, tipped)
    assert clean_end, "Attack did not recover cleanly"

    # Verify live profile laser collision actually kills a non-god player positioned on the beam
    game.ev("""()=>{DBGT.god=false;player.dead=player.out=false;player.invuln=0;run.armor=run.shield=0;beginRot();}""")
    hit_by_beam = False
    for _ in range(520):
        rows = game.tick(1, pre="""if(A.rays.length){const r=A.rays[0];player.x=clamp(r.at.x+r.dx*180,camLeftX()+24,camRightX()-24);player.y=clamp(r.at.y+r.dy*180,viewTopY()+24,viewTopY()+viewH()-24);}
          else{player.x=camLeftX()+viewW()/2;player.y=viewTopY()+viewH()*.50;}""")
        assert not rows, rows
        if game.ev("()=>player.dead"):
            hit_by_beam = True
            break
    assert hit_by_beam, "Profile laser did not hit player on the beam ray"
    errs = [e for e in game.errors if "status of 402" not in e]
    assert not errs, errs
    print("PASS Archon 16-frame rotation, purple->orange glow fade, left/right tipping beams, and live collision", flush=True)
finally:
    game.close()
