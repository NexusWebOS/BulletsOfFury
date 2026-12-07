"""Reproduce the Furious Rough Riders 20%-HP lock: spawn the Stage 6 right-route boss, let the audit pilot fight, dump each rebel ship."""
from pathlib import Path
import sys, json
R = Path(__file__).resolve().parents[3]; T = Path(__file__).resolve().parent
sys.path.insert(0, str(R / '_BUILD_SOURCE')); import shoot
from playwright.sync_api import sync_playwright
diff = sys.argv[1] if len(sys.argv) > 1 else 'furious'
SHIPS = "()=>boss&&boss._rebels?{hp:+(boss.hp/boss.maxhp).toFixed(3),dead:!!boss.dead,state,ships:boss._rebels.ships.map(q=>({i:q.i,key:q.key,mode:q.mode,dead:q.dead,hp:Math.round(q.hp),sh:Math.round(q.shield),warp:+(q.warp||0).toFixed(2),x:Math.round(q.x),y:Math.round(q.y),att:q.attack&&(q.attack.type||q.attack.kind||q.attack.name||'obj'),stun:+(q.stun||0).toFixed(2)})),cam:[Math.round(camLeftX()),Math.round(camRightX())],flags:Object.keys(boss._rebels).filter(k=>!['ships'].includes(k)).reduce((o,k)=>{const v=boss._rebels[k];if(typeof v!=='object')o[k]=v;return o;},{})}:{boss:!!boss,kind:boss&&boss.kind}"
port, stop = shoot.serve(str(R)); errs = []
try:
    with sync_playwright() as pw:
        br = pw.chromium.launch(channel='msedge', headless=True, args=['--mute-audio']); p = br.new_page(viewport={'width': 1100, 'height': 860})
        p.on('pageerror', lambda e: errs.append(str(e)[:300])); p.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' else None)
        p.goto(f'http://127.0.0.1:{port}/index.html', wait_until='load', timeout=240000); p.wait_for_function('()=>window.__bofFrames>5', timeout=240000)
        p.mouse.click(3, 3); p.evaluate(shoot.TRAP_RAF); p.evaluate('()=>{ASSETS.ready=true;}')
        p.add_script_tag(path=str(T / 'stage_audit.js')); p.evaluate('()=>SA.install()')
        src = (T / 'audit.py').read_text(); START = src.split('START = r"""', 1)[1].split('"""', 1)[0]
        print(p.evaluate(START, dict(stage=6, diff=diff, route='right')))
        for _ in range(2400):
            if p.evaluate('()=>{stageLoadTick();return stageLoadReady(6);}'): break
            p.wait_for_timeout(40)
        p.evaluate("()=>{stagePlan=[];enemies.length=0;s6Wing.route='right';spawnBoss('rebelsquad');bossActive=true;bossDefeated=false;}")
        p.evaluate("o=>SA.start(o)", dict(stage='6r', diff=diff, bot='skilled', route='right', retina='--retina' in sys.argv))
        for i in range(160):
            s = p.evaluate('()=>SA.steps(120)'); p.wait_for_timeout(3)
            info = p.evaluate(SHIPS)
            if i % 10 == 0 or info.get('dead'): print(int(s['t']), json.dumps(info), flush=True)
            if info.get('dead') or not info.get('ships'): break
        p.screenshot(path='D:/BOF-work/stages_1206/rebels_probe.jpg', type='jpeg', quality=60)
        br.close()
finally:
    stop()
print('errors', errs[:5])
