"""Which code draws un-attributed CANVAS images during the Stage 8 Chronos copy (stack sample)."""
import sys, json
from harness import Game, J
g = Game(8)
g.ev("""()=>{v18Enter(B,2,8);B._r30.mode='fight';B.enter=false;B._noHit=false;BOFCinematicDirector.cancel();window.Q=hb20State(B);
 window.ST=new Map();const d=ctx.drawImage;ctx.drawImage=function(im){if(im&&im.tagName==='CANVAS'&&im.width>60){const s=(new Error().stack||'').split('\\n').slice(2,6).map(x=>x.trim().replace(/\\(.*\\/assets\\//,'(').replace(/\\?[^:]*:/,':')).join(' < ');const k=im.width+'x'+im.height+' '+s;ST.set(k,(ST.get(k)||0)+1);}return d.apply(this,arguments);};}""")
out = {}
for a, n in [('skystrike', 120), ('side', 100), ('spin', 120), ('throw', 120), ('arsenal', 150)]:
    g.ev(f"()=>{{ST.clear();Q.action=null;hb20Start(B,'{a}');}}"); g.step(n)
    out[a] = sorted(g.ev("[...ST.entries()]"), key=lambda r: -r[1])[:8]
for k, v in out.items():
    print('==', k)
    for s, n in v: print('  ', n, s[:400])
g.close()
