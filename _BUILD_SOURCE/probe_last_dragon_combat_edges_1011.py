"""Focused counterattack, fallen-foe, evasion and flame-movement checks."""
import json,os,pathlib,sys
from playwright.sync_api import sync_playwright
import shoot
ROOT=pathlib.Path(shoot.GAME);OUT=ROOT/'_shots/last_dragon_combat_1011/edges';OUT.mkdir(parents=True,exist_ok=True)
checks=[];errors=[]
def check(name,value):
 checks.append({'name':name,'pass':bool(value)});print(('PASS ' if value else 'FAIL ')+name,flush=True)
port,stop=shoot.serve(str(ROOT))
with sync_playwright() as play:
 browser=play.chromium.launch(args=['--no-sandbox','--mute-audio'],**({'executable_path':os.environ['BOF_CHROME']} if os.environ.get('BOF_CHROME') else {}))
 page=browser.new_page(viewport={'width':1920,'height':1080},device_scale_factor=1)
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 page.on('response',lambda r:errors.append(r.url.split('?')[0]) if r.status>=400 else None)
 page.goto(f'http://127.0.0.1:{port}/last-dragon/',wait_until='networkidle');page.wait_for_function('LAST_DRAGON.ready')
 page.click('#start-button');page.evaluate('LAST_DRAGON.view.manual=true')
 def run(js):return page.evaluate(js)
 def tick(n=1):
  while n>0:
   size=min(6,n);n-=size
   s=page.evaluate('''n=>{const {sim,input,ui,view,audio}=LAST_DRAGON;
     for(let i=0;i<n;i++){const a=input.read(),p=sim.phase;ui.handle(a);sim.step(1/60,p===sim.phase?a:undefined);}
     view.render();audio.consume(sim.events.splice(0));return sim.snapshot();}''',size);page.wait_for_timeout(8)
  return s
 def tap(key,n=1):page.keyboard.press(key);return tick(n)
 def fresh(kind=None,distance=60):
  run('''()=>{const {sim,input,ui}=LAST_DRAGON;sim.start();sim.enemies=[];sim.toastTime=0;input.clear();ui.help=false;}''')
  if kind:page.evaluate('''a=>{const s=LAST_DRAGON.sim;s.reset();s.phase='play';s.player.x=450;s.camera=158;
    const e=s.enemies.find(e=>e.kind===a[0]);s.enemies=[e];e.x=e.home=s.player.x+a[1];e.y=e.base=386;
    e.grounded=true;e.layer=1;e.supportId=null;e.aware=true;e.cooldown=9;}''',[kind,distance])
  tick()
 def shot(name):page.screenshot(path=str(OUT/(name+'.png')))
 fresh('hood',45);run('LAST_DRAGON.sim.player.mode="katana";LAST_DRAGON.sim.enemies[0].cooldown=0')
 tick(22);tap('e')
 for i in range(15):
  s=tick()
  if s['metrics']['parries']:break
 check('A real timed parry creates an impact pause',s['metrics']['parries']==1 and s['hitstop']>0)
 s=tap('k');check('Immediate counterattack input is stored during parry pause',run('LAST_DRAGON.sim.pendingInput.pressed.slash') is True)
 s=tick(20);shot('parry_counter')
 check('The stored counter cuts the stunned enemy without a second tap',s['metrics']['attacks']==1 and s['enemies'][0]['hp']==20 and s['metrics']['damageTaken']==0)
 fresh('katana',62);page.keyboard.down('r');tick(28);page.keyboard.up('r');s=tick(36)
 check('Heavy guard break leaves a living prone target',s['enemies'][0]['hp']==18 and s['enemies'][0]['state']=='knockdown' and run('LAST_DRAGON.sim.enemies[0].grounded'))
 # Follow the physical knockback with real walking before performing the low cut.
 page.keyboard.down('ArrowRight');tick(12);page.keyboard.up('ArrowRight')
 page.keyboard.down('ArrowDown');s=tap('k',20);page.keyboard.up('ArrowDown');shot('fallen_low_cut')
 check('A low cut reaches a prone foe and completes its leg finisher',s['enemies'][0]['dead'] and s['enemies'][0]['finish']=='legs')
 fresh('katana',82);run('LAST_DRAGON.sim.enemies[0].cooldown=0');tick(15)
 locked=run('LAST_DRAGON.sim.enemies[0].dir');page.keyboard.down('ArrowLeft');s=tick(32);page.keyboard.up('ArrowLeft')
 check('A committed sword swing can be baited and walked out of range',s['metrics']['enemyAttacks']>=1 and s['metrics']['damageTaken']==0 and run('LAST_DRAGON.sim.enemies[0].dir')==locked)
 fresh('gunner',150);run('LAST_DRAGON.sim.enemies[0].cooldown=0');tick(20)
 page.keyboard.down('ArrowDown');s=tick(42);page.keyboard.up('ArrowDown');shot('crouch_under_bullet')
 check('Crouching after aim lock evades the gunner projectile',s['metrics']['enemyAttacks']>=1 and s['metrics']['damageTaken']==0)
 fresh();s=tap('m',130);run('LAST_DRAGON.sim.toastTime=0');shot('flame_ready_hd')
 check('Flame idle uses a single authored blade after ignition has cleared',run('LAST_DRAGON.view.playerFrame()[0]')=='soku_fire_walk_steel_1011' and not run('LAST_DRAGON.view.fireSprite.visible') and not run('LAST_DRAGON.sim.effects.some(f=>f.kind==="explosion")'))
 page.keyboard.down('ArrowRight');frames=[]
 for i in range(18):
  tick(3);frames.append(run('LAST_DRAGON.view.playerFrame()'))
 page.keyboard.up('ArrowRight');tick();shot('flame_walk')
 check('Fire walking retains all six alternating gait phases',len(set(tuple(f) for f in frames))==6 and all(f[0]=='soku_fire_walk_steel_1011' for f in frames))
 page.keyboard.down('e');tick(16);shot('flame_guard');check('Holding guard carries a single authored flame weapon in the matching guard pose',run('LAST_DRAGON.view.playerFrame()[0]')=='soku_fire_guard_1011' and not run('LAST_DRAGON.view.fireSprite.visible'))
 page.keyboard.up('e');tick();tap('Space',8);tap('k',9);shot('flame_air_strike')
 check('Fire airborne cut uses the complete original flame pose bank',run('LAST_DRAGON.view.playerFrame()[0]')=='soku_fire_air_stab_1011')
 check('No page, console or asset errors in edge scenarios',not errors)
 report={'passed':sum(c['pass'] for c in checks),'failed':sum(not c['pass'] for c in checks),'checks':checks,'errors':errors,'fixtures':'Actor repositioning and opponent isolation; all actions are physical DOM input.'}
 (OUT/'results.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
 print('EDGE SUMMARY',report['passed'],'PASS',report['failed'],'FAIL',flush=True);browser.close()
stop();sys.exit(0 if all(c['pass'] for c in checks) and not errors else 1)
