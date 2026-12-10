"""An unprotected input bot plays the actual level and renderer in Chromium.
No teleport, HP edits, enemy removals, invulnerability or forced boss kills.
"""
import os,json,pathlib,sys,argparse
from playwright.sync_api import sync_playwright
import shoot
ROOT=pathlib.Path(shoot.GAME);OUT=ROOT/'_shots/last_dragon_combat_1011/route';OUT.mkdir(parents=True,exist_ok=True)
parser=argparse.ArgumentParser();parser.add_argument('--out',type=pathlib.Path);args=parser.parse_args()
if args.out:OUT=ROOT/args.out;OUT.mkdir(parents=True,exist_ok=True)
port,stop=shoot.serve(str(ROOT));errors=[];records=[]
with sync_playwright() as p:
    browser=p.chromium.launch(args=['--no-sandbox','--mute-audio'],**({'executable_path':os.environ['BOF_CHROME']} if os.environ.get('BOF_CHROME') else {}))
    page=browser.new_page(viewport={'width':1280,'height':900})
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    page.on('response',lambda r:errors.append(r.url.split('?')[0]) if r.status>=400 else None)
    page.goto(f'http://127.0.0.1:{port}/last-dragon/',wait_until='networkidle');page.wait_for_function('LAST_DRAGON.ready')
    page.click('#start-button');page.evaluate('LAST_DRAGON.view.manual=true')
    held_keys=set();milestones=set();s=page.evaluate('LAST_DRAGON.sim.snapshot()')
    def hold(keys):
        global held_keys
        keys=set(keys)
        for k in held_keys-keys:page.keyboard.up(k)
        for k in keys-held_keys:page.keyboard.down(k)
        held_keys=keys
    def tick():
        result=page.evaluate('''()=>{const {sim,input,ui,view,audio}=LAST_DRAGON;
            for(let i=0;i<6;i++){const a=input.read();ui.handle(a);sim.step(1/60,a);}
            view.render();audio.consume(sim.events.splice(0));audio.update(sim);return sim.snapshot();}''')
        page.wait_for_timeout(7)
        return result
    for iteration in range(1800):
        a=s['player'];b=s['boss'];keys=[];press=None
        if s['phase'] in ['clear','dead']:break
        if s['phase']=='dying' or b['state']=='intro':hold([]);s=tick();continue
        if b['active'] and not b['dead']:
            dx=b['x']-a['x'];want_dir=1 if dx>0 else -1
            if abs(dx)>112 and not a['attack'] and a['charge']==0:keys.append('ArrowRight' if dx>0 else 'ArrowLeft')
            if not a['attack'] and a['mode']!='katana' and a['bladeReady']:press='c'
            elif not a['attack'] and a['chi']>=55 and a['fire']<=0 and a['grounded']:press='m'
            elif a['mode']=='katana' and a['dir']==want_dir and abs(dx)<180:
                safe=(b['state']=='hurt' or b['state']=='recover' and b['clock']<.3 or b['state']=='idle' and b['cooldown']>.9)
                if a['charge']>0:
                    if a['charge']<.42:keys.append('r')
                elif not a['attack'] and safe:keys.append('r')
                elif not a['attack']:keys.append('e')
        elif not b['dead']:
            targets=[e for e in s['enemies'] if not e['dead'] and e['x']>a['x']-180 and e['x']<a['x']+520]
            target=min(targets,key=lambda e:abs(e['x']-a['x'])) if targets else None
            if not target:keys.append('ArrowRight')
            else:
                dx=target['x']-a['x'];dy=target['y']-a['y'];want_dir=1 if dx>0 else -1
                # Move onto the raised routes to fight their authored defenders.
                if dy < -60:
                    if abs(dx)>100:keys.append('ArrowRight' if dx>0 else 'ArrowLeft')
                    if abs(dx)<185 and a['grounded'] and not a['attack']:keys.append('ArrowUp');press='Space'
                    elif a['jumps']==1 and a['vy']>-150 and not a['attack']:press='Space'
                elif dy>85:
                    if a['grounded'] and not a['attack']:keys.append('ArrowDown');press='Space'
                    else:keys.append('ArrowRight' if dx>0 else 'ArrowLeft')
                elif abs(dx)>255 or a['dir']!=want_dir:
                    keys.append('ArrowRight' if dx>0 else 'ArrowLeft')
                if not a['attack'] and a['dir']==want_dir and abs(dx)<400 and abs(dy)<82 and press is None:
                    if a['ammo']>0:press='x'
                    elif a['bladeReady']:press='v'
                if a['hp']<55 and a['chi']>=55 and a['grounded'] and not a['attack']:press='m'
        hold(keys)
        if press:page.keyboard.press(press)
        s=tick()
        mark=4 if b['active'] else int(a['x']//950)
        if mark not in milestones:
            milestones.add(mark);page.wait_for_timeout(60);page.screenshot(path=str(OUT/('route_'+str(mark)+'.png')))
            records.append({'mark':mark,'time':s['time'],'x':s['player']['x'],'hp':s['player']['hp'],'lives':s['lives'],'kills':s['metrics']['kills']})
            print('ROUTE',records[-1],flush=True)
        if iteration%200==199:print('PROGRESS',round(s['time'],1),round(s['player']['x']),s['phase'],round(s['boss']['hp']),flush=True)
    hold([]);page.wait_for_timeout(80);page.screenshot(path=str(OUT/'route_final.png'))
    report={'kind':'real Chromium input bot; normal game rules, all 12 authored enemies retained',
            'mutations':['manual renderer stepping at 1/60; six-frame batches'],
            'no_invulnerability_or_teleports':True,'errors':errors,'milestones':records,'state':s,
            'clear':s['phase']=='clear'}
    (OUT/'results.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
    print('UNPROTECTED ROUTE:',s['phase'],'HP',s['player']['hp'],'LIVES',s['lives'],'KILLS',s['metrics']['kills'],'ERRORS',len(errors),flush=True)
    browser.close()
stop();sys.exit(0 if report['clear'] and not errors else 1)
