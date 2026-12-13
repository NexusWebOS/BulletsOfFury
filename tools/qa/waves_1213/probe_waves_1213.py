"""Wave variety (WV13) probe, December 13, 2026.

    python tools/qa/waves_1213/probe_waves_1213.py --cases 1:hard,2:hard --secs 70 [--out D:/BOF-work/waves_1213]

Starts each stage the way the campaign does (same START as tools/qa/stages_1206/audit.py), lets the
stages_1206 dodging pilot play, and records the WV13 director: which events fired, when, the live
enemy count, page errors, and a screenshot whenever an overflight / warning lane is on screen.
Run a case twice to see that the plan and events differ between runs.
"""
from pathlib import Path
import sys, json, time, argparse
R = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(R / '_BUILD_SOURCE')); import shoot
sys.path.insert(0, str(R / 'tools' / 'qa' / 'stages_1206'))
from playwright.sync_api import sync_playwright
A = argparse.ArgumentParser(); A.add_argument('--cases', required=True); A.add_argument('--secs', type=float, default=70)
A.add_argument('--out', default=str(R / '_shots' / 'waves_1213')); A.add_argument('--off', action='store_true')
args = A.parse_args(); O = Path(args.out); O.mkdir(parents=True, exist_ok=True)
AUDIT = (R / 'tools' / 'qa' / 'stages_1206' / 'audit.py').read_text(encoding='utf-8')
START = AUDIT.split('START = r"""', 1)[1].split('"""', 1)[0]
PROBE = r"""()=>{const W=window.WV13,S=window.SC13;let live=0;for(const e of enemies)if(e&&!e.dead&&!e._prop)live++;
 return {t:+stageTimer.toFixed(2),live,over:W.over.length,warn:W.warn.length,stat:Object.assign({},W.stat),
  sc:S?{v:S.variant[run.stage],built:S.stat.built,beats:S.stat.beats,err:S.stat.err}:null,
  mini:!!subBossActive,boss:!!bossActive,gt:(typeof groundTargetingFx!=='undefined'?groundTargetingFx.length:0)};}"""
PLAN = r"""()=>stagePlan.map(w=>({t:+w.t.toFixed(2),t0:w._wv13t0!=null?+w._wv13t0.toFixed(2):null}))"""
port, stop = shoot.serve(str(R))
summary = {}
try:
    with sync_playwright() as pw:
        br = pw.chromium.launch(channel='msedge', headless=True, args=['--mute-audio', '--disable-background-timer-throttling'])
        for case in args.cases.split(','):
            st, diff = case.split(':'); stage = int(st)
            name = f'{st}-{diff}' + ('-off' if args.off else ''); SD = O / name; SD.mkdir(exist_ok=True)
            ctx = br.new_context(viewport={'width': 1100, 'height': 860}); p = ctx.new_page(); p.set_default_timeout(300000); errs = []
            p.on('pageerror', lambda e: errs.append(str(e)[:300]))
            p.on('console', lambda m: errs.append('console: ' + m.text[:300]) if m.type == 'error' else None)
            p.add_init_script("Object.defineProperty(navigator,'getGamepads',{value:()=>[]});" + ("window.WV13_OFF=1;" if args.off else ''))
            t0 = time.time()
            try:
                p.goto(f'http://127.0.0.1:{port}/index.html', wait_until='load', timeout=300000); p.wait_for_function('()=>window.__bofFrames>5', timeout=300000)
                p.mouse.click(3, 3); p.evaluate(shoot.TRAP_RAF); p.evaluate('()=>{ASSETS.ready=true;}')
                p.add_script_tag(path=str(R / 'tools' / 'qa' / 'stages_1206' / 'stage_audit.js')); p.evaluate('()=>SA.install()')
                s0 = p.evaluate(START, dict(stage=stage, diff=diff, route=('left' if stage == 6 else None)))
                for _ in range(2400):
                    if p.evaluate('n=>{stageLoadTick();return stageLoadReady(n);}', stage): break
                    p.wait_for_timeout(40)
                plan = p.evaluate(PLAN)
                p.evaluate('o=>SA.start(o)', dict(stage=st, diff=diff, bot='skilled', route=None, retina=False))
                rows = []; shots = 0; peak = 0; lastShot = -9; iters = 0
                while True:
                    p.evaluate('()=>SA.steps(30)'); iters += 1
                    r = p.evaluate(PROBE); rows.append(r); peak = max(peak, r['live'])
                    if (r['over'] or r['warn']) and r['t'] - lastShot > 2.5 and shots < 14:
                        p.screenshot(path=str(SD / f"{r['t']:06.2f}.jpg"), type='jpeg', quality=60); shots += 1; lastShot = r['t']
                    if r['t'] >= args.secs or r['boss'] or iters >= int(args.secs * 4) + 60: break
                last = rows[-1]
                res = dict(case=name, start=s0, plan=plan, end=last, peakLive=peak, shots=shots, errors=errs[:30], wall=round(time.time() - t0))
                (O / f'{name}.json').write_text(json.dumps(dict(res, rows=rows)))
                summary[name] = dict(t=last['t'], sc=last['sc'], stat=last['stat'], peakLive=peak, mini=any(x['mini'] for x in rows), errors=len(errs), shots=shots,
                                     jittered=sum(1 for w in plan if w['t0'] is not None))
                print('DONE', name, json.dumps(summary[name]), flush=True)
                for e in errs[:8]: print('   err', e, flush=True)
            except Exception as e:
                print('ERR', name, str(e)[:500], flush=True)
                for x in errs[:8]: print('   err', x, flush=True)
            ctx.close()
        br.close()
finally:
    stop()
print(json.dumps(summary, indent=1))
