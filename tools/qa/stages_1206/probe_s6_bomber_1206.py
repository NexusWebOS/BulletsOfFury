"""SB1206 probe: Stage 6 strategic carriers with and without the bomber attack book.

    python tools/qa/stages_1206/probe_s6_bomber_1206.py [--inject] [--diffs hard,furious] [--kinds nuclear,laser]

--inject adds assets/s6_bomber_1206.js after load (use until index.html loads it).
Per case: one fresh Edge page (carrier HP x4 so the pilot sees a full minute on station), Stage 6 natural start, waves cleared, the carrier assault queued,
the audit pilot (dodges, holds fire, every playerHit counted and refused) fights it with the layer
OFF then ON. Reports carrier time on station, lives, causes, SB1206 releases, errors; ON runs save
frames to D:/BOF-work/stages_1206/bomber/.
"""
from pathlib import Path
import sys, json
R = Path(__file__).resolve().parents[3]; T = Path(__file__).resolve().parent
sys.path.insert(0, str(R / '_BUILD_SOURCE')); import shoot
from playwright.sync_api import sync_playwright
arg = lambda k, d: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
diffs = arg('--diffs', 'hard,furious').split(','); kinds = arg('--kinds', 'nuclear,laser').split(',')
OUT = Path('D:/BOF-work/stages_1206/bomber'); OUT.mkdir(parents=True, exist_ok=True)
START = (T / 'audit.py').read_text().split('START = r"""', 1)[1].split('"""', 1)[0]
res = {}
port, stop = shoot.serve(str(R))
try:
    with sync_playwright() as pw:
        for diff in diffs:
            for kind in kinds:
                for mode in ('off', 'on'):
                    br = pw.chromium.launch(channel='msedge', headless=True, args=['--mute-audio', '--disable-background-timer-throttling'])
                    p = br.new_page(viewport={'width': 1100, 'height': 860}); errs = []
                    p.on('pageerror', lambda e: errs.append(str(e)[:300])); p.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' else None)
                    p.goto(f'http://127.0.0.1:{port}/index.html', wait_until='load', timeout=240000); p.wait_for_function('()=>window.__bofFrames>5', timeout=240000)
                    p.mouse.click(3, 3); p.evaluate(shoot.TRAP_RAF); p.evaluate('()=>{ASSETS.ready=true;}')
                    if '--inject' in sys.argv and not p.evaluate("()=>!!window.BOF_S6_BOMBER_1206"):
                        p.add_script_tag(path=str(R / 'assets' / 's6_bomber_1206.js'))
                    p.add_script_tag(path=str(T / 'stage_audit.js')); p.evaluate('()=>SA.install()')
                    p.evaluate(START, dict(stage=6, diff=diff, route=None))
                    for _ in range(3000):
                        if p.evaluate('()=>{stageLoadTick();return stageLoadReady(6);}'): break
                        p.wait_for_timeout(40)
                    p.evaluate("o=>{window.SB1206_OFF=o.off;s6Opening=null;story=null;fb2Talk=null;stagePlan=[];spawnClock=9999;enemies.length=0;eBullets.length=0;"
                               "CA111.queue=[];CA111.queued.clear();CA111.active=null;ca111Queue(o.kind,o.kind+'-probe');}", dict(off=mode == 'off', kind=kind))
                    p.evaluate("o=>SA.start(o)", dict(stage='6', diff=diff, bot='skilled', route=None, retina=False))
                    t0 = None; t = 0; shots = 0; seen = False
                    h0 = None; idle0 = None
                    for i in range(400):
                        s = p.evaluate('()=>SA.steps(30)'); t = s['t']
                        st = p.evaluate("()=>{const c=CA111.actors.find(e=>e._ca111.role==='carrier');if(c&&!c._probeHp){c._probeHp=1;c.maxhp*=4;c.hp*=4;}return {c:!!c,phase:c?._ca111.phase,hp:c?Math.round(c.hp/c.maxhp*100):null,act:c?._ca111.sb?.act?.kind||null,rel:!!c?._ca111.sb?.act?.release,active:!!CA111.active}}")
                        if st['c'] and t0 is None: t0 = t
                        if st['c']: seen = True
                        if st['c'] and st['phase'] in ('idle','open','close','charge','release') and idle0 is None: idle0 = t; h0 = s['hits']
                        if idle0 is not None and t - idle0 > 60: break
                        if mode == 'on' and st['c'] and st['phase'] in ('idle', 'open', 'close') and shots < 14 and (st['act'] or i % 6 == 0):
                            p.screenshot(path=str(OUT / f'{diff}_{kind}_{shots:02d}_{st["act"] or "idle"}{"_rel" if st["rel"] else ""}.jpg'), type='jpeg', quality=70); shots += 1
                        if seen and not st['active']: break
                    r = p.evaluate("""()=>{const R=SA.result();return {hits:R.hits,causes:Object.entries((R.hitLog||[]).reduce((o,h)=>(o[h.c]=(o[h.c]||0)+1,o),{})).sort((a,b)=>b[1]-a[1]).slice(0,5),
                        sb:window.BOF_S6_BOMBER_1206?BOF_S6_BOMBER_1206.events.reduce((o,e)=>(o[e.event+':'+(e.kind||e.msg||'')]=(o[e.event+':'+(e.kind||e.msg||'')]||0)+1,o),{}):null}}""")
                    r.update(onStation=None if idle0 is None else round(t - idle0, 1), carrierSeen=seen, livesOnStation=None if h0 is None else r['hits'] - h0, errors=errs[:3])
                    r['perMin'] = round(r['livesOnStation'] / max(1e-6, r['onStation']) * 60, 2) if r['onStation'] else None
                    res[f'{diff}-{kind}-{mode}'] = r; print(f'{diff}-{kind}-{mode}', json.dumps(r), flush=True)
                    br.close()
finally:
    stop()
(OUT / 'probe.json').write_text(json.dumps(res, indent=1))
