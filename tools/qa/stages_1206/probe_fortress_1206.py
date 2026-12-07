"""FW1206 probe: Siege Fortress (Stage 6 miniboss, Normal & Hard) OFF vs ON verification.

    python tools/qa/stages_1206/probe_fortress_1206.py

Verifies in real Edge:
  - Normal & Hard full fights (MG lv3 + Flamethrower lv3 held low) with FW1206 ON vs OFF.
  - Modules-left counter, +40 px drop when all 6 batteries fall, +80 px drop when reactor opens.
  - Reactor projectiles originate at the lowered core (aligned with sc13Core(b)).
  - Furious Stage 6 still spawns Razorwake unaffected by FW1206.
  - Saves phase screenshots to _shots/fortress_1206/ for visual inspection.
"""
from pathlib import Path
import sys, json, threading, functools
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

R = Path(__file__).resolve().parents[3]
T = Path(__file__).resolve().parent
sys.path.insert(0, str(R / '_BUILD_SOURCE'))
import shoot
from playwright.sync_api import sync_playwright


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve_threaded(root):
    handler = functools.partial(QuietHandler, directory=str(root))
    srv = ThreadingHTTPServer(('127.0.0.1', 0), handler)
    srv.daemon_threads = True
    port = srv.server_address[1]
    th = threading.Thread(target=srv.serve_forever, daemon=True)
    th.start()
    return port, srv.shutdown

OUT = R / '_shots' / 'fortress_1206'
OUT.mkdir(parents=True, exist_ok=True)
START = (T / 'audit.py').read_text().split('START = r"""', 1)[1].split('"""', 1)[0]

AIM_BOT = """()=>{
 const origBot = SA.bot;
 SA.bot = function(){
  origBot();
  if(state!==GS.PLAY) return;
  const b = subBoss;
  if(!b || b.dead || !b._cargo13 || !b._cargo13.ready) return;
  const K = Input.keys, P = player;
  // Aim horizontally at the nearest live battery first, then turbine (or open core)
  let tx = b.x;
  if(sc13Open(b)){
   tx = sc13Core(b).x;
  } else if(typeof s6f28Parts === 'function'){
   const guns = b._cargo13.guns.filter(p=>!p.dead);
   const live = guns.length ? guns : s6f28Parts(b).filter(p=>!p.dead);
   if(live.length){
    live.sort((a,c)=>Math.abs(s6f28Point(b,a).x - P.x) - Math.abs(s6f28Point(b,c).x - P.x));
    tx = s6f28Point(b, live[0]).x;
   }
  }
  const dx = tx - P.x;
  if(Math.abs(dx) > 10){ K.a = dx < 0; K.d = dx > 0; }
  if(window.__fwFlameMode){
   const desiredY = window.__fwHomeY || (VH - 90);
   if(Math.abs(P.y - desiredY) > 10){ K.w = P.y > desiredY; K.s = P.y < desiredY; }
   else { K.w = false; K.s = false; }
  }
 };
}"""

STATE = """()=>{
 const b = subBoss;
 if(!b || !b._cargo13) return {alive:false, done:!!subBossDone, kind:b?b.kind:null};
 const C = b._cargo13, S = b._fw1206 || null, c = sc13Core(b);
 const left = typeof s6f28Parts==='function' ? s6f28Parts(b).filter(p=>!p.dead).length : null;
 const gunsLeft = C.guns.filter(g=>!g.dead).length;
 const fansLeft = (C.fans||[]).filter(f=>!f.dead).length;
 return {
  alive: !b.dead, dead: !!b.dead, done: !!subBossDone, mode: C.mode, ready: !!C.ready,
  hp: Math.round(b.hp), maxhp: Math.round(b.maxhp), core: Math.round(C.core),
  left, gunsLeft, fansLeft, open: !!sc13Open(b),
  cy: +C.y.toFixed(1), coreY: +c.y.toFixed(1),
  drop: S ? +S.drop.toFixed(1) : 0, flash: S ? +S.flash.toFixed(2) : 0,
  reactorPhase: b.er23Reactor ? b.er23Reactor.phase : null,
  px: Math.round(player.x), py: Math.round(player.y)
 };
}"""


def run_case(pw, port, diff, off=False, weapon=0, home_y=None, capture=False):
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
    assert p.evaluate('()=>!!window.BOF_FORTRESS_WINDOW_1206'), 'FW1206 not loaded'
    if off:
        p.evaluate('()=>{window.FW1206_OFF=1;}')
    p.add_script_tag(path=str(T / 'stage_audit.js'))
    p.evaluate('()=>SA.install()')
    p.evaluate(START, dict(stage=6, diff=diff, route=None))
    for _ in range(3000):
        if p.evaluate('()=>{stageLoadTick();return stageLoadReady(6);}'):
            break
        p.wait_for_timeout(40)
    p.evaluate("()=>{for(const k of Object.keys(S6F28_ART))XART.rdy('s6f28_'+k); XART.rdy('boss_shoot_prompt');}")
    p.wait_for_timeout(800)

    # Clear waves and spawn Siege Fortress cleanly
    p.evaluate("""o=>{
     s6Opening=null;story=null;fb2Talk=null;stagePlan=[];spawnClock=9999;enemies.length=0;eBullets.length=0;
     CA111.queue=[];CA111.queued.clear();CA111.active=null;
     run.weapon = o.weapon; run.wlevel = 3;
     if(run.wlevels) run.wlevels[o.weapon] = 3;
     window.__fwFlameMode = (o.weapon === 4);
     window.__fwHomeY = o.homeY || null;
     BOF_FORTRESS_WINDOW_1206.events.length = 0;
     S6F28.events.length = 0;
     spawnSubBoss('siegefortress17');
    }""", dict(weapon=weapon, homeY=home_y))
    p.evaluate("o=>SA.start(o)", dict(stage='6', diff=diff, bot='skilled', route=None, retina=False))
    p.evaluate(AIM_BOT)

    shots = {}
    max_y_init = None
    y_after_guns = None
    y_after_open = None
    core_proj_diffs = []
    seen_proj = 0
    t_kill = None
    t_open = None
    t_guns = None

    for i in range(2400):  # up to 600s if needed (15 frames = 0.25s per iter)
        s = p.evaluate('()=>SA.steps(15)')
        t = s['t']
        st = p.evaluate(STATE)

        if st['alive'] and st['mode'] != 'arrive':
            if st['gunsLeft'] == 6 and max_y_init is None:
                max_y_init = st['cy']
                if capture and '01_8left' not in shots:
                    fn = OUT / f'{diff}_{"off" if off else "on"}_01_8left.png'
                    p.screenshot(path=str(fn))
                    shots['01_8left'] = fn.name

            if st['gunsLeft'] == 0 and not st['open']:
                if t_guns is None:
                    t_guns = t
                if t - t_guns >= 1.5 and y_after_guns is None:
                    y_after_guns = st['cy']
                    if capture and '02_batteries_down' not in shots:
                        fn = OUT / f'{diff}_{"off" if off else "on"}_02_batteries_down.png'
                        p.screenshot(path=str(fn))
                        shots['02_batteries_down'] = fn.name

            if st['open']:
                if t_open is None:
                    t_open = t
                if capture and '03_reactor_flash' not in shots and (off or st['flash'] > 0.5):
                    # Wait until flash is visibly on (even blink) or capture right away for off
                    if off or (int(st['flash'] * 6) % 2 == 0):
                        fn = OUT / f'{diff}_{"off" if off else "on"}_03_reactor_flash.png'
                        p.screenshot(path=str(fn))
                        shots['03_reactor_flash'] = fn.name
                if t - t_open >= 2.5 and y_after_open is None:
                    y_after_open = st['cy']
                # Measure reactor projectile origin vs sc13Core(b)
                new_projs = p.evaluate("""n=>{
                 const b=subBoss; if(!b||!b._cargo13) return [];
                 const c=sc13Core(b);
                 return S6F28.events.slice(n).filter(e=>e.event==='core-projectile').map(e=>({
                  py:+e.y.toFixed(1), cy:+c.y.toFixed(1), dy:+(e.y-c.y).toFixed(1)
                 }));
                }""", seen_proj)
                seen_proj = p.evaluate('()=>S6F28.events.length')
                for pr in new_projs:
                    core_proj_diffs.append(pr)
                if capture and '04_reactor_settled' not in shots and t - t_open >= 2.2 and st['reactorPhase'] == 'tell':
                    fn = OUT / f'{diff}_{"off" if off else "on"}_04_reactor_settled.png'
                    p.screenshot(path=str(fn))
                    shots['04_reactor_settled'] = fn.name
                if capture and '05_reactor_firing' not in shots and len(core_proj_diffs) > 0:
                    fn = OUT / f'{diff}_{"off" if off else "on"}_05_reactor_firing.png'
                    p.screenshot(path=str(fn))
                    shots['05_reactor_firing'] = fn.name

        if st['done'] or (not st['alive'] and i > 10):
            t_kill = t
            break
        if t >= 90:
            break

    ev = p.evaluate('()=>BOF_FORTRESS_WINDOW_1206.events')
    sa_err = p.evaluate('()=>SA.err||[]')
    final_st = p.evaluate(STATE)
    hits = p.evaluate('()=>SA.hits')
    br.close()
    return dict(
        diff=diff, off=off, weapon=weapon, homeY=home_y,
        killed=t_kill is not None, tKill=t_kill, tGuns=t_guns, tOpen=t_open,
        yInit=max_y_init, yAfterGuns=y_after_guns, yAfterOpen=y_after_open,
        projCount=len(core_proj_diffs),
        maxProjDy=max((abs(x['dy']) for x in core_proj_diffs), default=None),
        sampleProj=core_proj_diffs[:3],
        fwEvents=ev, hits=hits, final=final_st, shots=shots,
        errors=errs[:5], saErr=sa_err[:3]
    )


def run_furious_guard(pw, port):
    br = pw.chromium.launch(channel='msedge', headless=True, args=['--mute-audio', '--disable-background-timer-throttling'])
    p = br.new_page(viewport={'width': 1100, 'height': 860})
    errs = []
    p.on('pageerror', lambda e: errs.append(str(e)[:300]))
    p.goto(f'http://127.0.0.1:{port}/index.html', wait_until='load', timeout=240000)
    p.wait_for_function('()=>window.__bofFrames>5', timeout=240000)
    p.mouse.click(3, 3)
    p.evaluate(shoot.TRAP_RAF)
    p.evaluate('()=>{ASSETS.ready=true;}')
    p.add_script_tag(path=str(T / 'stage_audit.js'))
    p.evaluate('()=>SA.install()')
    p.evaluate(START, dict(stage=6, diff='furious', route=None))
    for _ in range(3000):
        if p.evaluate('()=>{stageLoadTick();return stageLoadReady(6);}'):
            break
        p.wait_for_timeout(40)
    p.evaluate("()=>{s6Opening=null;story=null;fb2Talk=null;stagePlan=[];spawnClock=9999;enemies.length=0;eBullets.length=0;BOF_FORTRESS_WINDOW_1206.events.length=0;spawnSubBoss('siegefortress17');}")
    p.evaluate("()=>SA.start({stage:'6',diff:'furious',bot:'skilled',route:null,retina:false})")
    p.evaluate('()=>SA.steps(120)')
    info = p.evaluate("""()=>({
     kind: subBoss?.kind || null, name: subBoss?.name || null,
     fwOwned: typeof fwOwn==='function' ? fwOwn(subBoss) : null,
     fwEvents: BOF_FORTRESS_WINDOW_1206.events.length
    })""")
    br.close()
    return dict(info, errors=errs[:4])


def main():
    port, stop = serve_threaded(str(R))
    results = {}
    try:
        with sync_playwright() as pw:
            # 1. Normal MG ON (with screenshots) and OFF
            results['normal_mg_on'] = run_case(pw, port, 'normal', off=False, weapon=0, capture=True)
            print('normal_mg_on:', json.dumps(results['normal_mg_on']), flush=True)
            results['normal_mg_off'] = run_case(pw, port, 'normal', off=True, weapon=0, capture=True)
            print('normal_mg_off:', json.dumps(results['normal_mg_off']), flush=True)

            # 2. Hard MG ON (with screenshots)
            results['hard_mg_on'] = run_case(pw, port, 'hard', off=False, weapon=0, capture=True)
            print('hard_mg_on:', json.dumps(results['hard_mg_on']), flush=True)

            # 3. Normal Flamethrower lv3 held at y=300 OFF vs ON
            results['normal_flame_off'] = run_case(pw, port, 'normal', off=True, weapon=4, home_y=300, capture=False)
            print('normal_flame_off:', json.dumps(results['normal_flame_off']), flush=True)
            results['normal_flame_on'] = run_case(pw, port, 'normal', off=False, weapon=4, home_y=300, capture=False)
            print('normal_flame_on:', json.dumps(results['normal_flame_on']), flush=True)

            # 4. Furious guard (Razorwake unaffected)
            results['furious_guard'] = run_furious_guard(pw, port)
            print('furious_guard:', json.dumps(results['furious_guard']), flush=True)
    finally:
        stop()
    (OUT / 'probe.json').write_text(json.dumps(results, indent=2))


if __name__ == '__main__':
    main()
