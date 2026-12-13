"""Capture live in-game screenshots of every CURRENT boss and miniboss across Stages 1-9."""
from pathlib import Path
import sys, json, time

R = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(R / "tools" / "qa" / "s8_1211"))
from harness import Game

OUT = R / "_shots" / "boss_roster"
OUT.mkdir(parents=True, exist_ok=True)

STAGE_NAMES = {
    1: "Rumble in the Jungle",
    2: "It's Hot in Here",
    3: "Ice Still Can't See",
    4: "Crouching Missiles, Hidden Death",
    5: "All For One, None For All",
    6: "Heavy Turbulence",
    7: "Not Another Sewer Level",
    8: "Furious Death",
    9: "The Velocity Void",
}

game = Game(1, "hard")
roster = []

def wait_stage_load(stage_num):
    for _ in range(300):
        if game.ev("n=>{stageLoadTick();return stageLoadReady(n);}", stage_num):
            break
        game.p.wait_for_timeout(20)

def capture_playfield(out_path):
    # Clip to the central gameplay viewport (between left and right HUD panels on 1280x800)
    game.p.screenshot(path=str(out_path), clip={"x": 256, "y": 42, "width": 768, "height": 716})

try:
    fights = game.ev("()=>debugFightList()")
    # Capture every Stage 1-9 miniboss & boss (Stage 8 main boss forms are captured individually below)
    for idx, f in enumerate(fights):
        st, role, kind, name = f["stage"], f["role"], f["kind"], f["name"]
        if st == 8 and role == "boss":
            continue
        cid = f"s{st}_{role}_{kind}"
        print(f"[{idx+1}/{len(fights)}] Stage {st} {role}: {name} ({kind})...", flush=True)
        game.ev("""e=>{
          DBGT.god = true;
          debugStartFight(e);
        }""", f)
        wait_stage_load(st)
        # Step through warning & boss spawn until the target entity is live on screen
        for _ in range(180):
            game.tick(2, pre="DBGT.god=true;if(typeof BOFCinematicDirector!=='undefined')BOFCinematicDirector.cancel();story=null;if(typeof fb2Talk!=='undefined')fb2Talk=null;player.x=camLeftX()+viewW()/2;player.y=viewTopY()+viewH()-46;")
            ready = game.ev("""r=>{
              const t = r==='mini' ? subBoss : boss;
              const act = r==='mini' ? subBossActive : bossActive;
              if(!act || !t || t.dead) return false;
              return !t.enter && t.y > viewTopY() + 30;
            }""", role)
            if ready:
                break
        # Let animations settle for ~0.5s
        game.tick(30, pre="DBGT.god=true;player.x=camLeftX()+viewW()/2;player.y=viewTopY()+viewH()-46;")
        live = game.ev("""r=>{
          const t = r==='mini' ? subBoss : boss;
          return t ? {name: t.name || '', hp: Math.round(t.maxhp || t.hp || 0), kind: t.kind || ''} : {name:'', hp:0, kind:''};
        }""", role)
        img_name = f"{cid}.png"
        capture_playfield(OUT / img_name)
        roster.append({
            "id": cid,
            "stage": st,
            "stageName": STAGE_NAMES[st],
            "role": role,
            "kind": kind,
            "name": live["name"] or name,
            "hp": live["hp"],
            "img": f"_shots/boss_roster/{img_name}",
        })

    # Now capture all 7 live Stage 8 Finale encounters & forms
    s8_forms = [
        ("s8_boss_e0_host", 0, 0, "boss", "The Infused Orbital Host (Phase 1)"),
        ("s8_boss_e1_ghost", 1, 0, "form", "The Ghost in the Code (Phase 2)"),
        ("s8_boss_e2_colossus", 2, 0, "boss", "Dracodia — Master of Destruction"),
        ("s8_boss_e2_hammer", 2, 8, "form", "Demon Chronos (Corrupted Hammer)"),
        ("s8_boss_e2_heli", 2, 1, "form", "Dracodia Helicopter Form"),
        ("s8_boss_e2_archon", 2, 6, "form", "Neural Archon (Brain Form)"),
        ("s8_boss_e2_phoenix", 2, 2, "form", "Dracodia Phoenix Form"),
    ]
    game.ev("""()=>{
      DBGT.god = true;
      debugStartFight(debugFightFor(8, 'boss'));
    }""")
    wait_stage_load(8)
    for _ in range(120):
        game.tick(2, pre="DBGT.god=true;if(typeof BOFCinematicDirector!=='undefined')BOFCinematicDirector.cancel();story=null;")
        if game.ev("()=>bossActive && boss && boss._r30 && boss._r30.v18"):
            break

    for cid, enc, form, role, fallback_name in s8_forms:
        print(f"[S8] {cid}: enc={enc} form={form}...", flush=True)
        game.ev("""([enc, form])=>{
          DBGT.god = true;
          BOFCinematicDirector.cancel(); story = null;
          v18Enter(boss, enc, form);
          if(typeof v18Fight==='function') v18Fight(boss);
          boss._r30.mode = 'fight'; boss.enter = false; boss._noHit = false;
          boss.x = camLeftX() + viewW()/2;
          boss.y = viewTopY() + viewH()*0.38;
          if(boss._r30.v18) boss._r30.v18.home = {x:boss.x, y:boss.y};
        }""", [enc, form])
        game.tick(24, pre="DBGT.god=true;player.x=camLeftX()+viewW()/2;player.y=viewTopY()+viewH()-46;")
        live = game.ev("()=>({name: boss?.name || '', hp: Math.round(boss?.maxhp || boss?.hp || 0)})")
        img_name = f"{cid}.png"
        capture_playfield(OUT / img_name)
        roster.append({
            "id": cid,
            "stage": 8,
            "stageName": STAGE_NAMES[8],
            "role": role,
            "kind": f"v18_{enc}_{form}",
            "name": live["name"] or fallback_name,
            "hp": live["hp"],
            "img": f"_shots/boss_roster/{img_name}",
        })

    (OUT / "roster.json").write_text(json.dumps(roster, indent=2), encoding="utf-8")
    print(f"Captured {len(roster)} live bosses -> {OUT / 'roster.json'}", flush=True)
finally:
    game.close()
