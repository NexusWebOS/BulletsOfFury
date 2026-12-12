"""Neural Archon (Stage 8 brain copy) checks: per-frame position during eye volleys (no snap, sweep crosses the pilot,
body stays in view), full-path telegraph draws, clouds draw in every attack, float offset has no post-attack jump,
morph pulse hit mask matches the art, and death -> download -> base still works.
usage: python verify_brain.py OUTDIR"""
import sys, json
from pathlib import Path
from harness import Game, J
O = Path(sys.argv[1]); O.mkdir(parents=True, exist_ok=True)
g = Game(8)
res = {}
g.ev("()=>{window.HITS=[];const ph=playerHit;playerHit=function(s){HITS.push([s,Math.round(B.x),Math.round(player.x)]);};v18Enter(B,2,6);v18Fight(B);B._r30.mode='fight';B.enter=false;BOFCinematicDirector.cancel();}")
PRE = "B._r30.v18._d124Completed=0;"
g.tick(30, pre=PRE)
res['ext'] = g.ev("()=>({ext:S8C10.brainExt(),L:camLeftX(),R:camRightX(),top:viewTopY(),vw:viewW(),half:S8C10.beamHalf()})")
ROW = """(()=>{const P=B._r30.v18.attack===window.PA?window.PA:null,e=S8C10.brainExt();const q=P&&P._d124Eye?d124Pulse(P):null;
 return {t:P?+P.t.toFixed(3):null,ph:q?q.phase:(P?P.type:'idle'),x:+B.x.toFixed(1),y:+B.y.toFixed(1),
   left:+(B.x-e.hw-camLeftX()).toFixed(1),right:+(camRightX()-B.x-e.hw).toFixed(1),eyes:nb23Eyes(B).map(v=>Math.round(v.x)),
   hits:HITS.length,clouds:S8C10.clouds,warns:S8C10.sweepWarns||0,px:Math.round(player.x)}})()"""
passes = []
for side, px in [('right', 'camRightX()-40'), ('left', 'camLeftX()+40'), ('mid-right', '(camLeftX()+camRightX())/2+50'), ('mid-left', '(camLeftX()+camRightX())/2-50')]:
    g.ev(f"()=>{{const N=B._r30.v18;N.attack=null;B._r30.attack=null;player.x={px};HITS=[];window.c0=S8C10.clouds;window.w0=S8C10.sweepWarns||0;nb23Start(B,'eyeExpansion');window.PA=B._r30.v18.attack;}}")
    rows = g.tick(240, ROW, pre=PRE + "player.invuln=0;")
    rows = [r for r in rows if r['t'] is not None]
    xs = [r['x'] for r in rows]
    jumps = [round(abs(b - a), 1) for a, b in zip(xs, xs[1:])]
    lp = g.ev('S8C10.lastPass')
    swept = (min(xs), max(xs))
    eyes_span = (min(min(r['eyes']) for r in rows if r['ph'] == 'fire') if any(r['ph'] == 'fire' for r in rows) else None,
                 max(max(r['eyes']) for r in rows if r['ph'] == 'fire') if any(r['ph'] == 'fire' for r in rows) else None)
    passes.append({'side': side, 'pass': lp, 'maxFrameJump': max(jumps), 'firstJump': jumps[0], 'swept': swept, 'fireEyeSpan': eyes_span,
                   'minLeftMargin': min(r['left'] for r in rows), 'minRightMargin': min(r['right'] for r in rows),
                   'hits': g.ev('HITS.length'), 'hitSample': g.ev('HITS.slice(0,3)'), 'cloudsDrawn': rows[-1]['clouds'] - g.ev('c0'),
                   'warnDraws': rows[-1]['warns'] - g.ev('w0'), 'phases': sorted(set(r['ph'] for r in rows))})
    if side == 'right':
        res['trace_right'] = rows[::6]
res['passes'] = passes
J(passes)
# screenshots of an eye pass (pilot on the right)
g.ev("()=>{const N=B._r30.v18;N.attack=null;B._r30.attack=null;player.x=camRightX()-70;player.invuln=1e9;nb23Start(B,'eyeExpansion');}")
g.tick(20, pre=PRE); g.snap(O / 'b_eye_tell.png'); g.tick(40, pre=PRE); g.snap(O / 'b_eye_fire1.png'); g.tick(30, pre=PRE); g.snap(O / 'b_eye_gap.png'); g.tick(30, pre=PRE); g.snap(O / 'b_eye_fire2.png')
# float after an attack: per-frame motion right after it ends
g.tick(120, pre=PRE)
g.ev("()=>{const N=B._r30.v18;N.attack=null;B._r30.attack=null;nb23Start(B,'eyeExpansion');}")
rows = g.tick(320, "(()=>({a:!!B._r30.v18.attack,x:+B.x.toFixed(1),y:+B.y.toFixed(1)}))()", pre=PRE)
after = [r for r in rows if not r['a']]
idx = next(i for i, r in enumerate(rows) if not r['a'])
seg = rows[max(0, idx - 3): idx + 12]
res['postAttack'] = {'segment': seg, 'maxJump': max(round(max(abs(b['x'] - a['x']), abs(b['y'] - a['y'])), 1) for a, b in zip(seg, seg[1:]))}
# storm + aegis: clouds keep drawing
for t, n in [('codeGeysers', 80), ('cloudAegis', 90)]:
    c0 = g.ev("()=>{const N=B._r30.v18;N.attack=null;B._r30.attack=null;nb23Start(B,'%s');return S8C10.clouds;}" % t)
    g.tick(n, pre=PRE); g.snap(O / f'b_{t}.png')
    res['clouds_' + t] = g.ev('S8C10.clouds') - c0
# morph pulse: scale + hit test at the scaled edge
g.ev("()=>{const N=B._r30.v18;N.attack=null;B._r30.attack=null;B._r30.cd=99;B.x=(camLeftX()+camRightX())/2;N._s8ox=undefined;N.brainAge=Math.floor(N.brainAge/9)*9+8.0;}")
g.tick(1, pre=PRE + "B._r30.cd=99;"); g.snap(O / 'b_morph.png')
res['morph'] = g.ev("""()=>{const s=S8C10.morph(B),a=nb23Actor(B),q=a.bounds;const xs=[];for(let x=Math.round(B.x);x<camRightX();x++)if(r30At(B,x,B.y))xs.push(x);
 const edge=xs.length?Math.max(...xs):null;return {scale:+s.toFixed(3),unscaledEdge:Math.round(B.x-a.pivot[0]+q[2]),hitEdgeAtCentreRow:edge,expectedScaledEdge:Math.round(B.x+(q[2]-a.pivot[0])*s)}}""")
# float drift check over idle seconds (no integration drift)
ys = g.tick(600, "Math.round(B.y)", pre=PRE + "B._r30.cd=99;")
res['idleY'] = [min(ys), max(ys)]
# death -> download -> base
g.ev("()=>{const N=B._r30.v18;N.attack=null;B._r30.attack=null;B._r30.cd=1;window.__lk=null;modularHit(B.hp+999);}")
seq = g.tick(900, "(()=>{const k=B._r30.mode+'|'+B._r30.v18.form;if(k!==window.__lk){window.__lk=k;return [k,Math.round(B.x),Math.round(B.y),B.hp,B.name];}return null;})()")
res['death'] = seq
g.snap(O / 'b_after_death.png')
res['errors'] = [e for e in g.errors if '402' not in e][:10]
(O / 'brain.json').write_text(json.dumps(res, indent=1))
J(res['ext']); J(res['passes']); J(res['postAttack']['maxJump']); J({k: res[k] for k in ['clouds_codeGeysers', 'clouds_cloudAegis', 'morph', 'idleY', 'death', 'errors']})
g.close()
