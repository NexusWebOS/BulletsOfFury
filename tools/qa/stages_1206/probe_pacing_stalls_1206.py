"""PS1206 probe: Stage 6 pacing/holds (P1) and Stages 6 & 8 stalling enemies, OFF vs ON.

    python tools/qa/stages_1206/probe_pacing_stalls_1206.py

Uses a threaded local server and real Edge through Playwright, running natural Stage 6
(Normal & Hard, up to 210 s or miniboss/boss progress) and natural Stage 8 (Normal & Hard,
110 s through waves + transferred Sentinels) with SA telemetry. Compares PS1206_OFF=1 vs ON.
"""
from pathlib import Path
import sys, json, threading, functools
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

R = Path(__file__).resolve().parents[3]
T = Path(__file__).resolve().parent
sys.path.insert(0, str(R / '_BUILD_SOURCE'))
import shoot
from playwright.sync_api import sync_playwright

OUT = R / '_shots' / 'pacing_stalls_1206'
OUT.mkdir(parents=True, exist_ok=True)
START = (T / 'audit.py').read_text().split('START = r"""', 1)[1].split('"""', 1)[0]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve_threaded(root):
    handler = functools.partial(QuietHandler, directory=str(root))
    srv = ThreadingHTTPServer(('127.0.0.1', 0), handler)
    srv.daemon_threads = True
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return port, srv.shutdown


def summarize_enemies(enemies, targets):
    out = {}
    for typ in targets:
        rows = [e for e in enemies if e['type'] == typ]
        if not rows:
            continue
        out[typ] = dict(
            n=len(rows),
            neverFired=sum(1 for e in rows if e['shots'] == 0),
            maxOn=round(max(e['on'] for e in rows), 1),
            maxStill=round(max(e['stillMax'] for e in rows), 1),
            maxQuiet=round(max(e['quietOnMax'] for e in rows), 1),
            totalShots=sum(e['shots'] for e in rows),
        )
    return out


def run_stage(pw, port, stage, diff, off=False, secs=180, capture=False):
    br = pw.chromium.launch(channel='msedge', headless=True, args=['--mute-audio', '--disable-background-timer-throttling'])
    p = br.new_page(viewport={'width': 1100, 'height': 860})
    errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' else None)
    p.goto(f'http://127.0.0.1:{port}/index.html', wait_until='load', timeout=240000)
    p.wait_for_function('()=>window.__bofFrames>5', timeout=240000)
    p.mouse.click(3, 3)
    p.evaluate(shoot.TRAP_RAF)
    p.evaluate('()=>{ASSETS.ready=true;}')
    assert p.evaluate('()=>!!window.BOF_PACING_STALLS_1206'), 'PS1206 not loaded'
    if off:
        p.evaluate('()=>{window.PS1206_OFF=1;}')
    p.add_script_tag(path=str(T / 'stage_audit.js'))
    p.evaluate('()=>SA.install()')
    p.evaluate(START, dict(stage=stage, diff=diff, route=None))
    for _ in range(3000):
        if p.evaluate('n=>{stageLoadTick();return stageLoadReady(n);}', stage):
            break
        p.wait_for_timeout(40)
    p.evaluate('o=>SA.start(o)', dict(stage=str(stage), diff=diff, bot='skilled', route=None, retina=False))

    open_end = None
    shots = {}
    for sec in range(secs):
        s = p.evaluate('()=>SA.steps(60)')
        if stage == 6 and open_end is None:
            still_open = p.evaluate('()=>typeof s6OpeningActive==="function"&&s6OpeningActive()')
            if not still_open:
                open_end = s['t']
        if capture and sec in (30, 60, 90):
            fn = OUT / f's{stage}_{diff}_{"off" if off else "on"}_{sec:03d}s.png'
            p.screenshot(path=str(fn))
            shots[f'{sec}s'] = fn.name
        if s['done']:
            break

    res = p.evaluate('()=>SA.result()')
    ps_events = p.evaluate('()=>BOF_PACING_STALLS_1206.events')
    final_clock = p.evaluate('()=>+stageTimer.toFixed(1)')
    ca_done = p.evaluate('()=>typeof CA111!=="undefined"?[...CA111.completed]:[]') if stage == 6 else []
    br.close()

    wave_secs = [x for x in res['sec'] if x['mode'] == 'waves']
    dead_air = sum(1 for x in wave_secs if x['nE'] == 0 and x['nB'] == 0)
    frozen_secs = sum(1 for x in wave_secs if x['froze'])
    wave_fired = sum(x['fired'] for x in wave_secs)
    targets = (['cloudcarrierbay', 'xelite_glacierlance', 's6lancer', 's6thunder', 's6turbine']
               if stage == 6 else
               ['s8interceptor', 's8voidjet', 's8scout', 's8gunship'])
    ev_counts = {}
    for ev in ps_events:
        k = ev['event']
        ev_counts[k] = ev_counts.get(k, 0) + 1

    return dict(
        stage=stage, diff=diff, off=off, secsRun=res['seconds'],
        openEnd=open_end, finalClock=final_clock, caDone=ca_done,
        waveSecs=len(wave_secs),
        deadAirSecs=dead_air,
        deadAirPct=round(100 * dead_air / max(1, len(wave_secs)), 1),
        frozenSecs=frozen_secs,
        frozenPct=round(100 * frozen_secs / max(1, len(wave_secs)), 1),
        waveRps=round(wave_fired / max(1, len(wave_secs)), 2),
        hits=res['hits'],
        enemies=summarize_enemies(res['enemies'], targets),
        encs=[(e['label'], e['spawn'], e['end'], e['how']) for e in res['encs']],
        psEvents=ev_counts,
        shots=shots,
        errors=errs[:5],
        saErr=res['err'][:3],
    )


def run_stall_unit(pw, port, label, stage, spawn_js, off=False):
    br = pw.chromium.launch(channel='msedge', headless=True, args=['--mute-audio', '--disable-background-timer-throttling'])
    p = br.new_page(viewport={'width': 1100, 'height': 860})
    errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:250]))
    p.goto(f'http://127.0.0.1:{port}/index.html', wait_until='load', timeout=240000)
    p.wait_for_function('()=>window.__bofFrames>5', timeout=240000)
    p.mouse.click(3, 3)
    p.evaluate(shoot.TRAP_RAF)
    p.evaluate('()=>{ASSETS.ready=true;}')
    if off:
        p.evaluate('()=>{window.PS1206_OFF=1;}')
    p.add_script_tag(path=str(T / 'stage_audit.js'))
    p.evaluate('()=>SA.install()')
    p.evaluate(START, dict(stage=stage, diff='normal', route=None))
    for _ in range(3000):
        if p.evaluate('n=>{stageLoadTick();return stageLoadReady(n);}', stage):
            break
        p.wait_for_timeout(40)
    p.evaluate('()=>{s6Opening=null;story=null;fb2Talk=null;stagePlan=[];spawnClock=9999;enemies.length=0;eBullets.length=0;}')
    p.evaluate('()=>{' + spawn_js + ';}')
    p.evaluate('o=>SA.start(o)', dict(stage=str(stage), diff='normal', bot='skilled', route=None, retina=False))
    # Disable player fire so we test pure fire-and-exit lifecycle
    p.evaluate('()=>{const ob=SA.bot; SA.bot=function(){ob(); Input.keys.j=false;};}')
    cleared_at = None
    for _ in range(40):
        s = p.evaluate('()=>SA.steps(60)')
        alive = p.evaluate('()=>enemies.filter(e=>e&&!e.dead&&e._dyingT==null).length')
        if alive == 0:
            cleared_at = s['t']
            break
    ev = p.evaluate('()=>BOF_PACING_STALLS_1206.events')
    shots = p.evaluate('()=>SA.shots')
    br.close()
    return dict(label=label, off=off, clearedAt=cleared_at, shots=shots, psEvents=ev, errors=errs)


def main():
    only = set(sys.argv[sys.argv.index('--only') + 1].split(',')) if '--only' in sys.argv else {'s6', 's8', 'stalls'}
    port, stop = serve_threaded(str(R))
    out = {}
    try:
        with sync_playwright() as pw:
            if 's6' in only:
                out['s6_normal_off'] = run_stage(pw, port, 6, 'normal', off=True, secs=180, capture=False)
                print('s6_normal_off:', json.dumps(out['s6_normal_off']), flush=True)
                out['s6_normal_on'] = run_stage(pw, port, 6, 'normal', off=False, secs=180, capture=True)
                print('s6_normal_on:', json.dumps(out['s6_normal_on']), flush=True)
                out['s6_hard_on'] = run_stage(pw, port, 6, 'hard', off=False, secs=180, capture=False)
                print('s6_hard_on:', json.dumps(out['s6_hard_on']), flush=True)
            if 's8' in only:
                out['s8_normal_off'] = run_stage(pw, port, 8, 'normal', off=True, secs=110, capture=False)
                print('s8_normal_off:', json.dumps(out['s8_normal_off']), flush=True)
                out['s8_normal_on'] = run_stage(pw, port, 8, 'normal', off=False, secs=110, capture=True)
                print('s8_normal_on:', json.dumps(out['s8_normal_on']), flush=True)
                out['s8_hard_on'] = run_stage(pw, port, 8, 'hard', off=False, secs=110, capture=False)
                print('s8_hard_on:', json.dumps(out['s8_hard_on']), flush=True)
            if 'stalls' in only:
                for label, stage, spawn_js in [
                    ('glacierlance', 6, "spawnEnemy('xelite_glacierlance', worldWidth()*0.5, -72, {})"),
                    ('s8_sentinel', 8, "spawnEnemy('pt11frostcarrier', worldWidth()*0.5, -130, {})"),
                ]:
                    for off in (True, False):
                        k = f'{label}_{"off" if off else "on"}'
                        out[k] = run_stall_unit(pw, port, label, stage, spawn_js, off=off)
                        print(f'{k}:', json.dumps(out[k]), flush=True)
    finally:
        stop()
    (OUT / 'probe.json').write_text(json.dumps(out, indent=2))


if __name__ == '__main__':
    main()
