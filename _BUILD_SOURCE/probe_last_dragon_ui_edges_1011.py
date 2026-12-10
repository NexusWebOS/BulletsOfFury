"""Native UI phase restoration and death pause through physical H/B input.
Clear/game-over fixtures isolate overlay order; lethal damage uses live rules.
"""
import json,os,pathlib,sys
from playwright.sync_api import sync_playwright
import shoot
ROOT=pathlib.Path(shoot.GAME);OUT=ROOT/'_shots/last_dragon_feedback_1011/ui_edges';OUT.mkdir(parents=True,exist_ok=True)
checks=[];errors=[]
def check(name,value):
 checks.append({'name':name,'pass':bool(value)});print(('PASS ' if value else 'FAIL ')+name,flush=True)
port,stop=shoot.serve(str(ROOT))
with sync_playwright() as play:
 browser=play.chromium.launch(args=['--no-sandbox','--mute-audio'],**({'executable_path':os.environ['BOF_CHROME']} if os.environ.get('BOF_CHROME') else {}))
 page=browser.new_page(viewport={'width':1920,'height':1080})
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 page.on('response',lambda r:errors.append(r.url.split('?')[0]) if r.status>=400 else None)
 page.goto(f'http://127.0.0.1:{port}/last-dragon/',wait_until='networkidle');page.wait_for_function('LAST_DRAGON.ready');page.evaluate('LAST_DRAGON.view.manual=true')
 def run(code):return page.evaluate(code)
 def tick(n=1):
  while n>0:
   batch=min(6,n);n-=batch
   page.evaluate('''n=>{const {sim,input,ui,view}=LAST_DRAGON;for(let i=0;i<n;i++){const a=input.read(),p=sim.phase;ui.handle(a);sim.step(1/60,p===sim.phase?a:undefined);}view.render();}''',batch);page.wait_for_timeout(8)
 def tap(key):page.keyboard.press(key);tick()
 for phase in ['clear','dead']:
  page.evaluate('''phase=>{const {sim,ui}=LAST_DRAGON;sim.start();sim.enemies=[];sim.phase=phase;ui.update(sim);}''',phase)
  tap('h');page.screenshot(path=str(OUT/(phase+'_manual.png')))
  check(phase+' report does not cover the manual opened with H',run('LAST_DRAGON.ui.help&&!document.getElementById("help-screen").hidden&&document.getElementById("end-screen").hidden'))
  tap('b');check('B restores the '+phase+' report',run('!LAST_DRAGON.ui.help&&LAST_DRAGON.sim.phase==="'+phase+'"&&!document.getElementById("end-screen").hidden'))
 run('const {sim,ui}=LAST_DRAGON;sim.start();sim.enemies=[];ui.help=false;sim.hurtPlayer(1000,520,320)');tick(27)
 death=run('LAST_DRAGON.sim.player.death');tap('h');tick(120);page.screenshot(path=str(OUT/'death_manual.png'))
 check('Opening the manual freezes death without consuming a life',run('LAST_DRAGON.sim.phase==="paused"&&LAST_DRAGON.sim.lives===3&&LAST_DRAGON.sim.player.death==='+repr(death)))
 tap('b');check('B restores the pending death phase',run('LAST_DRAGON.sim.phase==="dying"&&!LAST_DRAGON.ui.help'))
 tick(95);page.screenshot(path=str(OUT/'after_death_manual.png'))
 check('Closing the manual then completes death and spends exactly one life',run('LAST_DRAGON.sim.phase==="play"&&LAST_DRAGON.sim.lives===2&&LAST_DRAGON.sim.player.hp===100&&LAST_DRAGON.view.playerSprite.visible'))
 check('No page, console or missing-asset errors',not errors)
 report={'passed':sum(c['pass'] for c in checks),'failed':sum(not c['pass'] for c in checks),'checks':checks,'errors':errors,'paused_death_clock':death,'method':__doc__}
 (OUT/'results.json').write_text(json.dumps(report,indent=2)+'\n');print('UI EDGE SUMMARY',report['passed'],'PASS',report['failed'],'FAIL',flush=True)
 browser.close()
stop();sys.exit(0 if all(c['pass'] for c in checks) and not errors else 1)
