"""Stage 6-9 natural play audit (QA only), December 6, 2026.

    python tools/qa/stages_1206/audit.py --cases 6:hard,7:furious [--bot skilled] [--out D:/BOF-work/stages_1206/run]

Each case is one fresh Edge page playing a whole stage the way the campaign starts it (startRun +
beginStage, Cole, level-3 weapons, shield 0): regular waves, miniboss and boss, on the game's own loop
with a synthetic 60 Hz clock. The pilot (stage_audit.js) dodges and holds fire and is protected; every
playerHit is counted as a would-be life. Normal is not playable past Stage 5 in the campaign
(normal_finale_1031); Normal 6-9 cases bypass that gate for review only, as the 1102 boss films did.
Case stage '6r' is Stage 6 on the right (Rebel) route.
"""
from pathlib import Path
import sys, json, time, argparse
R = Path(__file__).resolve().parents[3]; T = Path(__file__).resolve().parent
sys.path.insert(0, str(R / '_BUILD_SOURCE')); import shoot
from playwright.sync_api import sync_playwright
A = argparse.ArgumentParser(); A.add_argument('--cases', required=True); A.add_argument('--bot', default='skilled')
A.add_argument('--out', default='D:/BOF-work/stages_1206/run'); A.add_argument('--cap', type=float, default=1500); A.add_argument('--shots', type=float, default=20); A.add_argument('--retina', action='store_true')
args = A.parse_args(); O = Path(args.out); O.mkdir(parents=True, exist_ok=True)
START = r"""(c) => { window.__now = performance.now(); try { localStorage.clear(); } catch (e) {}
  const pi = PILOTS.findIndex(p => p.key === 'cole'); if (pi >= 0) pilotIndex = pi;
  diffKey = c.diff; DIFF = difficultyForRun('campaign', c.diff); run.mode = 'campaign'; coopOn = false;
  campaign.unlockedMax = Math.max(campaign.unlockedMax || 1, c.stage);
  startRun(c.stage); run.mode = 'campaign'; diffKey = c.diff; DIFF = difficultyForRun('campaign', c.diff); curStage = STAGES[c.stage - 1];
  run.wlevel = 3; run.wlevels = WEAPONS.map(() => 3); run.shield = 0;
  const gate = typeof nf100Ends === 'function' ? nf100Ends : null; let err = null;
  try { if (gate) nf100Ends = () => false; beginStage(c.stage); } catch (e) { err = String(e).slice(0, 300); } finally { if (gate) nf100Ends = gate; }
  try { BOFCinematicDirector.cancel(); } catch (e) {} try { storySkip(); } catch (e) {}
  setState(GS.PLAY); player.reset(); run.wlevel = 3; run.wlevels = WEAPONS.map(() => 3);
  if (c.route) { try { if (typeof GP4 !== 'undefined') { GP4.route = c.route; GP4.routeReady = true; GP4.stage6Only = !!c.stage6Only; } s6WingInit(); s6Wing.route = c.route; } catch (e) { err = (err || '') + ' route:' + String(e).slice(0, 100); } }
  for (const k of Object.keys(Input.keys)) Input.keys[k] = false;
  return {state, stage: run.stage, diff: diffKey, mode: run.mode, err, plan: (typeof stagePlan !== 'undefined' && stagePlan) ? stagePlan.length : null}; }"""
port, stop = shoot.serve(str(R))
try:
    with sync_playwright() as pw:
        br = pw.chromium.launch(channel='msedge', headless=True, args=['--mute-audio', '--disable-background-timer-throttling'])
        for case in args.cases.split(','):
            st, diff = case.split(':'); stage = int(st.rstrip('r')); route = 'right' if st.endswith('r') else ('left' if stage == 6 else None)
            name = f'{st}-{diff}-{args.bot}' + ('-retina' if args.retina else ''); out = O / f'{name}.json'
            if out.exists(): print('skip', name); continue
            SD = O / name; SD.mkdir(exist_ok=True)
            ctx = br.new_context(viewport={'width': 1100, 'height': 860}); p = ctx.new_page(); p.set_default_timeout(300000); errs = []
            p.on('pageerror', lambda e: errs.append(str(e)[:240]))
            p.on('console', lambda m: errs.append('console: ' + m.text[:240]) if m.type == 'error' else None)
            p.add_init_script("Object.defineProperty(navigator,'getGamepads',{value:()=>[]});")
            t0 = time.time()
            try:
                p.goto(f'http://127.0.0.1:{port}/index.html', wait_until='load', timeout=240000); p.wait_for_function('()=>window.__bofFrames>5', timeout=240000)
                p.mouse.click(3, 3); p.evaluate(shoot.TRAP_RAF); p.evaluate('()=>{ASSETS.ready=true;}')
                p.add_script_tag(path=str(T / 'stage_audit.js')); p.evaluate('()=>SA.install()')
                s0 = p.evaluate(START, dict(stage=stage, diff=diff, route=route)); print('START', name, json.dumps(s0), flush=True)
                for _ in range(2400):
                    if p.evaluate('n=>{stageLoadTick();return stageLoadReady(n);}', stage): break
                    p.wait_for_timeout(40)
                p.evaluate('o=>SA.start(o)', dict(stage=st, diff=diff, bot=args.bot, route=route, retina=args.retina))
                nextShot = 0; lastPrint = -60; bossDeadAt = None
                while True:
                    s = p.evaluate('()=>SA.steps(120)'); p.wait_for_timeout(4)
                    if s['t'] >= nextShot:
                        p.screenshot(path=str(SD / f"{int(s['t']):04d}.jpg"), type='jpeg', quality=55); nextShot += args.shots
                    if s['t'] - lastPrint >= 60: print('  ', name, json.dumps(s), flush=True); lastPrint = s['t']
                    if s['done'] or s['t'] > args.cap: break
                    encs = p.evaluate('()=>SA.encs.map(E=>({role:E.role,end:E.end,how:E.how}))')
                    if not s['boss'] and not s['mini'] and any(e['role'] == 'boss' and e['how'] == 'killed' for e in encs):
                        last = max(e['end'] for e in encs if e['end'] is not None)
                        if s['t'] - last > 20: break
                res = p.evaluate('()=>SA.result()'); res.update(case=name, start=s0, end=s, pageErrors=errs[:30], wall=round(time.time() - t0))
                out.write_text(json.dumps(res))
                print('DONE', name, 'game', res['t'], 's hits', res['hits'], 'done', res['done'], 'encs', [(e['role'], e['label'], e['spawn'], e['end'], e['how']) for e in res['encs']], 'wall', res['wall'], 'errs', len(errs), flush=True)
            except Exception as e:
                print('ERR', name, str(e)[:400], flush=True)
                try: (O / f'{name}.err.json').write_text(json.dumps(dict(err=str(e)[:2000], pageErrors=errs[:30], partial=p.evaluate('()=>SA.on?SA.result():null'))))
                except Exception: pass
            ctx.close()
        br.close()
finally:
    stop()
