"""Why the Stage 6 clock sits frozen with an empty screen: natural play with the audit pilot, logging every
clock-hold flag (from _BUILD_SOURCE/diag_s6_hold_1103.py) whenever the clock is frozen and no enemy is on screen."""
from pathlib import Path
import sys, json
R = Path(__file__).resolve().parents[3]; T = Path(__file__).resolve().parent
sys.path.insert(0, str(R / '_BUILD_SOURCE')); import shoot
from playwright.sync_api import sync_playwright
diff = sys.argv[1] if len(sys.argv) > 1 else 'normal'; secs = int(sys.argv[2]) if len(sys.argv) > 2 else 240
SNAP = (R / '_BUILD_SOURCE/diag_s6_hold_1103.py').read_text().split('SNAP = r"""', 1)[1].split('"""', 1)[0]
START = (T / 'audit.py').read_text().split('START = r"""', 1)[1].split('"""', 1)[0]
port, stop = shoot.serve(str(R))
try:
    with sync_playwright() as pw:
        br = pw.chromium.launch(channel='msedge', headless=True, args=['--mute-audio']); p = br.new_page(viewport={'width': 1100, 'height': 860})
        p.goto(f'http://127.0.0.1:{port}/index.html', wait_until='load', timeout=240000); p.wait_for_function('()=>window.__bofFrames>5', timeout=240000)
        p.mouse.click(3, 3); p.evaluate(shoot.TRAP_RAF); p.evaluate('()=>{ASSETS.ready=true;}')
        p.add_script_tag(path=str(T / 'stage_audit.js')); p.evaluate('()=>SA.install()')
        p.evaluate(START, dict(stage=6, diff=diff, route='left'))
        for _ in range(2400):
            if p.evaluate('()=>{stageLoadTick();return stageLoadReady(6);}'): break
            p.wait_for_timeout(40)
        p.evaluate("o=>SA.start(o)", dict(stage='6', diff=diff, bot='skilled', route='left'))
        last = None; prev = None
        for i in range(secs // 2):
            s = p.evaluate('()=>SA.steps(120)'); p.wait_for_timeout(3)
            snap = p.evaluate(SNAP); onscreen = p.evaluate('()=>enemies.filter(e=>SA.live(e)&&SA.onScreen(e)).length')
            frozen = last is not None and abs(snap['st'] - last) < .05; last = snap['st']
            key = json.dumps({k: v for k, v in snap.items() if k not in ('st', 'nE', 'nB', 'caActors', 'cc')})
            if frozen and onscreen == 0 and key != prev: print(int(s['t']), 'FROZEN-EMPTY', json.dumps(snap)[:900], flush=True); prev = key
            elif i % 15 == 0: print(int(s['t']), 'clock', snap['st'], 'on', onscreen, flush=True)
        br.close()
finally:
    stop()
