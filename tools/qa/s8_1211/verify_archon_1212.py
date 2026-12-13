"""Run from repo root. Exercise live collision, lock acquisition and depth return."""
from harness import Game

game = Game(8, 'furious')
try:
    game.ev("""()=>{v18Enter(B,2,6);v18Fight(B);B._r30.mode='fight';B.enter=false;
      BOFCinematicDirector.cancel();window.N=B._r30.v18;
      window.beginArchon=kind=>{N.attack=B._r30.attack=null;nb23Start(B,kind);window.A=N.attack;};
      beginArchon('depthLock');}""")
    def advance(n, pre=''):
        while n:
            rows = game.tick(min(20,n), pre=pre)
            assert not rows, rows
            n -= min(20,n)

    advance(130)
    assert game.ev("B.y<viewTopY()-100&&B._noHit&&!retinaBossTargets(B).length")
    advance(42)
    assert game.ev("A.scale<.5&&B.y>viewTopY()&&B._noHit")
    advance(74, "Input.keys.d=player.x<worldWidth()-50;")
    print('Moving pass', game.ev('[A.fired,A.locked,A.mark.x,player.x]'),flush=True)
    assert game.ev("A.fired&&!A.locked")
    game.ev("()=>{Input.keys.d=false;player.x=worldWidth()/2;}")
    advance(300)
    assert game.ev("!B._noHit&&A.scale===1&&B.y>100&&N.attack!==A")
    game.ev("()=>{beginArchon('halfMoon')}")
    game.ev("kdReset()")
    advance(45)
    assert game.ev("KD.get('warn_escape_arrow_0916')>=2")
    advance(80)
    assert game.ev("A.rays.length===2&&A.rays[0].dx<-.95&&A.rays[1].dx>.95")
    advance(56)
    assert game.ev("A.rays.length===2&&A.rays.every(r=>Math.abs(r.dx)<.01)")
    advance(15)
    assert game.ev("!A.rays.length")
    game.ev("()=>{beginArchon('opticBlitz');D124.events.length=0}")
    advance(55)
    assert game.ev("A.rays.length===2&&A.rays.every(r=>Math.abs(r.dx)<.01)")
    advance(77)
    assert game.ev("A.rays.length===2&&A.rays.every(r=>r.dx>.5)")
    advance(77)
    assert game.ev("A.rays.length===2&&A.rays.every(r=>r.dx<-.5)")
    game.ev("()=>{window.pairs=new Set();kdReset();}")
    advance(315, """if(A.index>=3&&A.preview)throw Error('FOV followed the spin');
    if(A.preview?.spin&&A.preview.angle!==Math.PI/2)throw Error('Angled spin warning');
    if(A.index>=3&&A.rays.length){
      const [l,r]=A.rays;
      if(A.rays.length!==2||l.at.x===r.at.x||l.dx!==r.dx||l.dy!==r.dy)
        throw Error('Missing or divergent twin beams');
      pairs.add(A.index);
    }""")
    assert game.ev("""()=>{const shots=D124.events.filter(e=>e.event==='archon-optic'&&e.phase===3);
      return pairs.size===36&&shots.length===36&&shots.every((e,i)=>e.index===i&&Math.abs(e.angle-Math.PI/2-(i%18)*Math.PI/9)<1e-6);}""")
    assert game.ev("KD.get('cf50_scenery_dim')>0")
    assert game.ev("KD.get('archon_spin')>0")
    game.ev("kdReset()")
    advance(50)
    assert game.ev("!A.rays.length&&N.attack!==A")
    print('PASS arrows, scenery fade, vertical and diagonal pairs, 36 parallel pairs and recovery')
    game.ev("""()=>{beginArchon('depthLock');player.invuln=0;player.dead=player.out=false;
      run.armor=run.shield=0;DBGT.god=false;}""")
    advance(236)
    assert game.ev("A.locked&&!A.fired")
    advance(12)
    assert game.ev("A.fired&&player.dead")
    assert not [e for e in game.errors if 'status of 402' not in e], game.errors
    print('PASS moving escape, depth protection, return, crescent, stationary lock and damage')
finally:
    game.close()

game = Game(8, 'furious')
try:
    game.ev("""()=>{v18Enter(B,2,6);v18Fight(B);B._r30.mode='fight';B.enter=false;
      BOFCinematicDirector.cancel();window.N=B._r30.v18;
      window.omega=()=>{N.attack=B._r30.attack=null;nb23Start(B,'omega');window.A=N.attack;};
      player.invuln=0;run.armor=run.shield=0;DBGT.god=false;omega();}""")
    advance(95, "Input.keys.a=player.x>worldWidth()/2-145;")
    left = game.ev("A.lane")
    advance(51, "Input.keys.a=false;Input.keys.d=true;")
    lock = game.ev("A.lane")
    assert lock-left>90 and game.ev("A.committed&&Math.abs(player.x-A.lane)<30")
    advance(20)
    assert game.ev("A.size===96&&!A.fired&&ARCHON.orange?.width===96&&!ARCHON.beams")
    assert game.ev("B.x===A.lane&&player.x-A.lane>65") and game.ev("A.lane")==lock
    advance(6)
    pulse = game.ev("A.releasePulse")
    advance(34, "Input.keys.d=false;")
    assert game.ev("!player.dead&&A.rays.length===2&&A.light>.25&&!A.caught.size&&ARCHON.beams.filter(Boolean).length>6")
    assert pulse is not None and game.ev("A.releasePulse")==pulse and game.ev("B.x")==lock
    print('PASS pursuit, fixed release lane, locked palette',left,lock,pulse,flush=True)
    advance(66)
    assert game.ev("A.light===0&&!player.dead&&!A.rays.length")
    game.ev("()=>{player.x=worldWidth()/2;omega()}")
    advance(174)
    assert game.ev("A.caught.size===1&&!player.dead&&A.light>.35")
    advance(12)
    assert game.ev("player.dead&&A.fatal&&A.light>.9")
    advance(80)
    assert game.ev("A.light>.5")
    advance(78)
    assert game.ev("!A.light&&N.attack!==A")
    assert not [e for e in game.errors if 'status of 402' not in e], game.errors
    print('PASS Omega charge, live dodge, whiteout before death, distinct fades and cleanup')
finally:
    game.close()
