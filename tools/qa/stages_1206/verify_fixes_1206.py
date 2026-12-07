"""Verify the SA1206 audit fixes in real Edge (run before and after apply_fixes_1206.py).

    python tools/qa/stages_1206/verify_fixes_1206.py [chord,sumpjaw,warhive,nyx] [--out FILE]

chord   - Cole holding fire then tapping Retina must NOT cycle the MG tier; pressing both
          together still must (the deliberate chord, toward tier-8 Fusion).
sumpjaw - Furious Stage 7 Sumpjaw pair total HP (9000 after the fix, 50/50 shares).
warhive - Normal Stage 6 boss-only Warhive kill: no ReferenceError, carrier-fall logged and
          Decker's CARRIER GOING DOWN line spoken.
nyx     - Furious Rough Riders without Retina: Decker tells the player to scan once Nyx is the
          only cloaked ship left; then the Retina pilot still reveals and finishes the fight.
"""
from pathlib import Path
import sys, json
R = Path(__file__).resolve().parents[3]; T = Path(__file__).resolve().parent
sys.path.insert(0, str(R / '_BUILD_SOURCE')); import shoot
from playwright.sync_api import sync_playwright

want = (sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith('--') else 'sumpjaw,warhive,nyx:furious,nyx:hard').split(',')
out = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else None
START = (T / 'audit.py').read_text().split('START = r"""', 1)[1].split('"""', 1)[0]
STEP = "n=>{for(let i=0;i<n;i++){window.__now+=1000/60;loop(window.__now);}return state;}"
res = {}


def page(pw, stage, diff, route=None, pre=None, stage6Only=False):
    br = pw.chromium.launch(channel='msedge', headless=True, args=['--mute-audio', '--disable-background-timer-throttling'])
    p = br.new_page(viewport={'width': 1100, 'height': 860}); errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300])); p.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' else None)
    p.goto(f'http://127.0.0.1:{port}/index.html', wait_until='load', timeout=240000); p.wait_for_function('()=>window.__bofFrames>5', timeout=240000)
    p.mouse.click(3, 3); p.evaluate(shoot.TRAP_RAF); p.evaluate('()=>{ASSETS.ready=true;}')
    p.add_script_tag(path=str(T / 'stage_audit.js')); p.evaluate('()=>SA.install()')
    if pre: p.evaluate(pre)
    p.evaluate(START, dict(stage=stage, diff=diff, route=route, stage6Only=stage6Only))
    if pre: p.evaluate(pre)
    for _ in range(3000):
        if p.evaluate(f'()=>{{stageLoadTick();return stageLoadReady({stage});}}'): break
        p.wait_for_timeout(40)
    return br, p, errs


port, stop = shoot.serve(str(R))
try:
    with sync_playwright() as pw:
        if 'chord' in want:
            br, p, errs = page(pw, 7, 'normal')
            r = p.evaluate("""s=>{const K=Input.keys,step=eval(s);stagePlan=[];enemies.length=0;
              const prep=()=>{run.weapon=0;run.wlevels[0]=8;run._cfUnlocked=8;run._cfTier=6;run.wlevel=6;for(const k in K)K[k]=false;step(10);};
              const tier=()=>run._cfTier;prep();
              K.j=true;step(60);K.c=true;step(12);const heldThenTap=tier();K.c=false;step(6);K.j=false;step(10);
              prep();K.j=true;K.c=true;step(12);const together=tier();K.j=K.c=false;step(10);
              prep();K.c=true;step(60);K.j=true;step(12);const scanThenFire=tier();K.j=K.c=false;step(10);
              return {heldThenTap,together,scanThenFire};}""", STEP)
            r['pass'] = r['heldThenTap'] == 6 and r['together'] == 7 and r['scanThenFire'] == 6
            r['errors'] = errs[:3]; res['chord'] = r; print('chord', json.dumps(r), flush=True); br.close()
        if 'sumpjaw' in want:
            br, p, errs = page(pw, 7, 'furious')
            r = p.evaluate("""s=>{const step=eval(s);stagePlan=[];enemies.length=0;spawnSubBoss('dualscoopdredger');step(30);
              const G=subBoss?._sj98;return G?{actors:G.actors.map(a=>a.maxhp),total:G.actors.reduce((t,a)=>t+a.maxhp,0),sj120:!!subBoss._sj120}:{none:subBoss&&subBoss.kind};}""", STEP)
            r['pass'] = r.get('total') == 9000 and len(set(r.get('actors', []))) == 1
            r['errors'] = errs[:3]; res['sumpjaw'] = r; print('sumpjaw', json.dumps(r), flush=True); br.close()
        if 'warhive' in want:
            # the full stage (not boss-only): the carrier-fall path belongs to the roster17 Warhive
            br, p, errs = page(pw, 6, 'normal')
            p.evaluate("o=>SA.start(o)", dict(stage='6', diff='normal', bot='skilled', route=None, retina=False))
            line = None
            for i in range(600):
                s = p.evaluate('()=>SA.steps(120)')
                l = p.evaluate("()=>s6Wing?.line?.full||null")
                if l and 'CARRIER' in l: line = l
                if s.get('done') or s['t'] > 1100: break
            ev = p.evaluate("()=>S6R18.events.map(e=>e.event)")
            ref = [e for e in errs if 's6r18Warm' in e]
            r = dict(t=s['t'], done=s.get('done'), carrierFall='carrier-fall' in ev, deckerLine=line, warmErrors=len(ref), errors=errs[:3])
            r['pass'] = r['carrierFall'] and bool(line) and not ref and r['done'] == 'stageclear'
            res['warhive'] = r; print('warhive', json.dumps(r), flush=True); br.close()
        for nyx in [w for w in want if w.split(':')[0] == 'nyx']:
            nd = (nyx.split(':') + ['furious'])[1]
            # REBEL6-style Stage 6 encounter (stage6Only), not Stage X: Nyx's cloak owner (NY46) only
            # runs in Stage 6 proper (rr33Group refuses run._gp4StageX).
            br, p, errs = page(pw, 6, nd, 'right', stage6Only=True)
            p.evaluate("()=>{if(boss?._rebels)throw new Error('encounter started before stage6Only');}")
            p.evaluate("o=>SA.start(o)", dict(stage='6r', diff=nd, bot='skilled', route='right', retina=False))
            hint = alone = None; t = 0
            for i in range(700):
                s = p.evaluate('()=>SA.steps(120)'); t = s['t']
                if i % 30 == 0: print('  nyx', round(t), p.evaluate("()=>boss?._rebels?{hp:+(boss.hp/boss.maxhp).toFixed(3),grp:rr33Group(boss),ships:boss._rebels.ships.map(q=>q.key+':'+(q.dead?'X':Math.round(q.hp))+(q._ny46Hidden?'(h)':''))}:(boss&&boss.kind)"), flush=True)
                q = p.evaluate("""()=>{const S=boss?._rebels?.ships||[],n=S.find(q=>q.key==='nyx');
                  return {alone:!!n&&!n.dead&&!S.some(q=>q!==n&&!q.dead),hidden:!!n?._ny46Hidden,hp:boss?+(boss.hp/boss.maxhp).toFixed(3):null,
                  hint:(BOF_NYX_RETINA_1029.events||[]).some(e=>e.event==='hint'),line:s6Wing?.line?.full||''}}""")
                if q['alone'] and q['hidden'] and alone is None: alone = t
                if (q['hint'] or 'CLOAKED' in q['line']) and hint is None: hint = t
                if hint is not None or (alone is not None and t - alone > 60) or t > 1300 or s.get('done'): break
            # the player now scans: switch the pilot to Retina use and fight on
            p.evaluate("()=>{SA.o.retina=true;}")
            dead = None
            for i in range(200):
                s = p.evaluate('()=>SA.steps(120)')
                if p.evaluate("()=>!boss||boss.dead||!bossActive"): dead = s['t']; break
                if s['t'] - t > 400: break
            r = dict(nyxAlone=alone, hintAt=hint, hintDelay=None if hint is None or alone is None else round(hint - alone, 1), killedAt=dead, errors=errs[:3])
            r['pass'] = hint is not None and dead is not None
            res[nyx] = r; print(nyx, json.dumps(r), flush=True); br.close()
finally:
    stop()
print('PASS' if res and all(v['pass'] for v in res.values()) else 'FAIL', {k: v['pass'] for k, v in res.items()})
if out: Path(out).write_text(json.dumps(res, indent=1))
