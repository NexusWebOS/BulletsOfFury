"""Discovery/verification: every XART key drawn per Stage 8 Chronos-copy attack phase, with its resolved path.
usage: python discover_chronos.py OUTDIR [stage]   (stage 8 default; stage 5 checks the original Chronos)"""
import sys, json
from pathlib import Path
from harness import Game, J
O = Path(sys.argv[1]); O.mkdir(parents=True, exist_ok=True)
stage = int(sys.argv[2]) if len(sys.argv) > 2 else 8
g = Game(stage)
res = {}
if stage == 8:
    g.ev("()=>{v18Enter(B,2,8);B._r30.mode='fight';B.enter=false;B._noHit=false;BOFCinematicDirector.cancel();window.Q=hb20State(B);kdReset();}")
    g.step(30); res['idle'] = g.ev('kdGet()')
    for a, n in [('skystrike', 260), ('armor', 260), ('arsenal', 300), ('throw', 300), ('spin', 300), ('side', 200), ('wave', 330)]:
        g.ev(f"()=>{{kdReset();Q.action=null;hb20Start(B,'{a}');}}"); g.step(n // 2); g.snap(O / f'c_{a}.png'); g.step(n - n // 2)
        res[a] = g.ev('kdGet()')
    g.ev("()=>{kdReset();B.hp=Math.floor(B.maxhp*.25);j3Save(B);Q.action=null;hb20Start(B,'rage');}")
    for i in range(5):
        g.step(90); g.snap(O / f'c_rage_{i}.png')
    res['rage_transform'] = g.ev('kdGet()')
    g.ev('kdReset()')
    for i in range(8):
        g.step(150); g.snap(O / f'c_ragefight_{i}.png')
    res['rage_fight'] = g.ev('kdGet()')
    res['meta'] = g.ev("()=>({theme:typeof eh7Theme==='function'?eh7Theme(B):null,name:B.name,S8C:S8C10})")
else:
    # Stage 5: the original Chronos fight, untouched by S8C10
    g.ev("()=>{kdReset();}")
    for i in range(6):
        g.step(300); g.snap(O / f'stage5_{i}.png')
    res['stage5'] = g.ev('kdGet()')
    res['meta'] = g.ev("()=>({kind:B.kind,name:B.name,applied:S8C10.applied})")
(O / f'keys_stage{stage}.json').write_text(json.dumps(res, indent=0))
J(['errors', g.errors[:10]])
g.close()
