"""Verify corpse continuity from actual native pixels, in both directions.

The gunner's amber visor must stay on the same side of his physical pivot
across the prone-to-final-corpse transition. Actor/background difference
isolates his rendered pixels; no replacement drawing or atlas assumption.
"""
import json,os,pathlib,sys
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
import shoot
ROOT=pathlib.Path(shoot.GAME);OUT=ROOT/'_shots/last_dragon_feedback_1011/death_direction';OUT.mkdir(parents=True,exist_ok=True)
checks=[];errors=[];records=[]
def check(name,value):
 checks.append({'name':name,'pass':bool(value)});print(('PASS ' if value else 'FAIL ')+name,flush=True)
port,stop=shoot.serve(str(ROOT))
with sync_playwright() as play:
 browser=play.chromium.launch(args=['--no-sandbox','--mute-audio'],**({'executable_path':os.environ['BOF_CHROME']} if os.environ.get('BOF_CHROME') else {}))
 page=browser.new_page(viewport={'width':1920,'height':1080})
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 page.on('response',lambda r:errors.append(r.url.split('?')[0]) if r.status>=400 else None)
 page.goto(f'http://127.0.0.1:{port}/last-dragon/',wait_until='networkidle');page.wait_for_function('LAST_DRAGON.ready')
 page.evaluate('LAST_DRAGON.view.manual=true')
 for direction in [-1,1]:
  page.evaluate('''dir=>{const s=LAST_DRAGON.sim;s.start();s.player.x=450;s.camera=158;s.toastTime=0;
   const e=s.enemies.find(e=>e.kind==='gunner');s.enemies=[e];Object.assign(e,{x:520,y:386,dir,vx:0,vy:0,grounded:true,layer:1,supportId:null});
   s.hurtEnemy(e,1000,'shuriken');s.shake=0;LAST_DRAGON.view.cameras.main.resetFX();}''',direction)
  sides=[];poses=[]
  for name,target in [('prone',.32),('corpse',.45)]:
   state=page.evaluate('''target=>{const {sim:s,view:v}=LAST_DRAGON,e=s.enemies[0];for(let i=0;i<60&&e.death<target;i++)s.step(1/60);v.render();const o=v.objects.get('enemy'+e.id);
    return {x:(e.x-v.cameras.main.scrollX)*2.5,y:(e.y-v.cameras.main.scrollY)*2.5,death:e.death,frame:Number(o.frame.name),flip:o.flipX};}''',target)
   clip={'x':max(0,min(1420,state['x']-250)),'y':min(900,state['y']-130),'width':500,'height':180}
   page.wait_for_timeout(30);path=OUT/f'{direction}_{name}.png';page.screenshot(path=str(path),clip=clip)
   page.evaluate("const v=LAST_DRAGON.view;v.objects.get('enemy'+LAST_DRAGON.sim.enemies[0].id).setVisible(false)")
   page.wait_for_timeout(30);base=OUT/f'{direction}_{name}_background.png';page.screenshot(path=str(base),clip=clip)
   a=np.asarray(Image.open(path).convert('RGB')).astype(float);b=np.asarray(Image.open(base).convert('RGB')).astype(float)
   mask=(abs(a-b).sum(axis=2)>30)&(a[:,:,0]>170)&(a[:,:,1]>65)&(a[:,:,0]>a[:,:,1]*1.25)&(a[:,:,2]<70)
   yy,xx=np.where(mask);side=float(xx.mean()+clip['x']-state['x']) if len(xx) else 0
   sides.append(side);poses.append(state['frame']);records.append({'direction':direction,'pose':name,**state,'visor_pixels':len(xx),'visor_offset':side,'screenshot':str(path.relative_to(ROOT))})
  check(('Left' if direction<0 else 'Right')+' facing gunner keeps his head on the same side across collapse',poses==[12,15] and all(abs(x)>8 for x in sides) and sides[0]*sides[1]>0)
 check('No page, console or asset errors during corpse continuity capture',not errors)
 report={'passed':sum(c['pass'] for c in checks),'failed':sum(not c['pass'] for c in checks),'checks':checks,'errors':errors,'frames':records,'method':__doc__}
 (OUT/'results.json').write_text(json.dumps(report,indent=2)+'\n');print('DEATH DIRECTION SUMMARY',report['passed'],'PASS',report['failed'],'FAIL',flush=True)
 browser.close()
stop();sys.exit(0 if all(c['pass'] for c in checks) and not errors else 1)
