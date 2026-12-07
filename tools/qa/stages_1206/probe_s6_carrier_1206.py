"""BC1206 probe: the reworked Stage 6 strategic carrier fight, fought to the end.

    python tools/qa/stages_1206/probe_s6_carrier_1206.py [--diffs normal,hard,furious] [--kinds nuclear,laser] [--frames]

Per case: one fresh Edge page, Stage 6 natural start (Cole, level-3 weapons), waves cleared, one
carrier assault queued through CA111's own queue. The skilled audit pilot (stage_audit.js) dodges
and fires the whole time; every playerHit is counted as a life and refused. Reports time on
station, time to kill, lives and causes, part breaks, stage changes, attacks released, contacts,
errors. --frames saves screenshots to D:/BOF-work/stages_1206/carrier/.
"""
from pathlib import Path
import sys, json
R = Path(__file__).resolve().parents[3]; T = Path(__file__).resolve().parent
sys.path.insert(0, str(R / '_BUILD_SOURCE')); import shoot
from playwright.sync_api import sync_playwright
arg = lambda k, d: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
diffs = arg('--diffs', 'normal,hard,furious').split(','); kinds = arg('--kinds', 'nuclear,laser').split(',')
OUT = Path('D:/BOF-work/stages_1206/carrier') / arg('--bot','skilled'); OUT.mkdir(parents=True, exist_ok=True)
START = (T / 'audit.py').read_text().split('START = r"""', 1)[1].split('"""', 1)[0]
STATE = """()=>{const c=CA111.actors.find(e=>e._ca111.role==='carrier');const B=c?._ca111.bc;
 return {c:!!c,phase:c?._ca111.phase,hp:c?+(c.hp/c.maxhp).toFixed(3):null,pool:B?+(bcPool(c)/B.pool0).toFixed(3):null,
  down:c?bcDown(c):null,act:B?.act?.kind||null,rel:!!B?.act?.release,active:!!CA111.active,wrecks:BOF_S6_CARRIER_1206.wrecks.length,
  x:c?Math.round(c.x):null,y:c?Math.round(c.y):null,px:Math.round(player.x),py:Math.round(player.y)}}"""
res = {}
port, stop = shoot.serve(str(R))
try:
    with sync_playwright() as pw:
        for diff in diffs:
            for kind in kinds:
                br = pw.chromium.launch(channel='msedge', headless=True, args=['--mute-audio', '--disable-background-timer-throttling'])
                p = br.new_page(viewport={'width': 1100, 'height': 860}); errs = []
                p.on('pageerror', lambda e: errs.append(str(e)[:300])); p.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' else None)
                p.goto(f'http://127.0.0.1:{port}/index.html', wait_until='load', timeout=240000); p.wait_for_function('()=>window.__bofFrames>5', timeout=240000)
                p.mouse.click(3, 3); p.evaluate(shoot.TRAP_RAF); p.evaluate('()=>{ASSETS.ready=true;}')
                assert p.evaluate('()=>!!window.BOF_S6_CARRIER_1206'), 'BC1206 not loaded'
                p.add_script_tag(path=str(T / 'stage_audit.js')); p.evaluate('()=>SA.install()')
                p.evaluate(START, dict(stage=6, diff=diff, route=None))
                for _ in range(3000):
                    if p.evaluate('()=>{stageLoadTick();return stageLoadReady(6);}'): break
                    p.wait_for_timeout(40)
                p.evaluate("()=>{for(const B of Object.values(CA111_ART.banks))XART.rdy(B.key);}")
                p.wait_for_timeout(1500)
                p.evaluate("o=>{s6Opening=null;story=null;fb2Talk=null;stagePlan=[];spawnClock=9999;enemies.length=0;eBullets.length=0;"
                           "CA111.queue=[];CA111.queued.clear();CA111.active=null;ca111Queue(o.kind,o.kind+'-probe');}", dict(kind=kind))
                p.evaluate("o=>SA.start(o)", dict(stage='6', diff=diff, bot=arg('--bot','skilled'), route=None, retina=False))
                t = 0; seen = False; st0 = None; tdef = None; shots = 0; last_shot = -9; track = []
                for i in range(1200):
                    s = p.evaluate('()=>SA.steps(15)'); t = s['t']
                    st = p.evaluate(STATE)
                    if st['c']: seen = True
                    if st['c'] and st['phase'] != 'entry' and st0 is None: st0 = t
                    if seen and not st['c'] and tdef is None: tdef = t
                    if i % 8 == 0: track.append(dict(t=t, **{k: st[k] for k in ('phase', 'pool', 'down', 'act', 'x', 'y', 'px', 'py')}, hits=s['hits']))
                    if '--frames' in sys.argv and (st['c'] or st['wrecks']) and t - last_shot > 2.5 and shots < 40:
                        p.screenshot(path=str(OUT / f'{diff}_{kind}_{shots:02d}_{t:05.1f}_{st["act"] or st["phase"] or "wreck"}{"_rel" if st["rel"] else ""}.jpg'), type='jpeg', quality=72)
                        shots += 1; last_shot = t
                    if seen and not st['active'] and not st['wrecks']: break
                    if st0 is not None and t - st0 > 240: break
                ev = p.evaluate("()=>BOF_S6_CARRIER_1206.events")
                hl = p.evaluate("()=>SA.hitLog")
                r = dict(onStation=None if st0 is None else round((tdef or t) - st0, 1), killed=tdef is not None, hits=s['hits'],
                         causes=sorted(((c, n) for c, n in __import__('collections').Counter(h['c'] for h in hl).items()), key=lambda x: -x[1])[:6],
                         releases=dict(__import__('collections').Counter(e['kind'] for e in ev if e['event'] == 'release')),
                         parts=[(e['t'], e.get('part')) for e in ev if e['event'] == 'part-break'],
                         stages=[(e['t'], e.get('stage')) for e in ev if e['event'] == 'stage'],
                         core=[e['t'] for e in ev if e['event'] == 'core-exposed'], spawn=[e for e in ev if e['event'] == 'spawn'][:1],
                         contacts=sum(1 for e in ev if e['event'] == 'contact'), beamHits=sum(1 for e in ev if e['event'] == 'beam-hit'),
                         bcErrors=[e for e in ev if e['event'] == 'error'][:3], errors=errs[:4], saErr=p.evaluate('()=>SA.err||[]')[:3])
                r['perMin'] = round(r['hits'] / max(1e-6, r['onStation']) * 60, 2) if r['onStation'] else None
                res[f'{diff}-{kind}'] = dict(r, track=track); print(f'{diff}-{kind}', json.dumps(r), flush=True)
                br.close()
finally:
    stop()
(OUT / 'probe.json').write_text(json.dumps(res, indent=1))
