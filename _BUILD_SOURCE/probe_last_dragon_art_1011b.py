"""Every new frame rendered through the real Phaser texture manager/renderer.
Also captures full normal/fire combo reels using physical keyboard taps.
"""
import json,os,pathlib,sys
from PIL import Image
from playwright.sync_api import sync_playwright
import shoot
ROOT=pathlib.Path(shoot.GAME);OUT=ROOT/'_shots/last_dragon_feedback_1011/art_native';OUT.mkdir(parents=True,exist_ok=True)
manifest=json.loads((ROOT/'last-dragon/art/manifest.json').read_text(encoding='utf-8'))
banks={k:v['count'] for k,v in manifest.items() if k.endswith('_1011b')};errors=[];records=[];checks=[];reels={}
def check(name,value):
 checks.append({'name':name,'pass':bool(value)});print(('PASS ' if value else 'FAIL ')+name,flush=True)
port,stop=shoot.serve(str(ROOT))
with sync_playwright() as play:
 browser=play.chromium.launch(args=['--no-sandbox','--mute-audio'],**({'executable_path':os.environ['BOF_CHROME']} if os.environ.get('BOF_CHROME') else {}))
 page=browser.new_page(viewport={'width':1920,'height':1080},device_scale_factor=1)
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 page.on('response',lambda r:errors.append(r.url.split('?')[0]) if r.status>=400 else None)
 def boot():
  page.goto(f'http://127.0.0.1:{port}/last-dragon/',wait_until='networkidle');page.wait_for_function('LAST_DRAGON.ready')
  page.click('#start-button');page.evaluate('LAST_DRAGON.view.manual=true')
 boot()
 page.evaluate('''()=>{const v=LAST_DRAGON.view;v.cameras.main.setScroll(0,0);
   for(const o of v.children.list)o.setVisible(false);
   for(const id of ['hud','boss-hud','toast','charge','fire-status','title-screen','pause-screen','help-screen','end-screen'])document.getElementById(id).hidden=true;
   document.querySelector('footer').style.visibility='hidden';window.__frameReview=[];}''')
 for key,count in banks.items():
  state=page.evaluate('''a=>{const v=LAST_DRAGON.view;for(const o of __frameReview)o.destroy();__frameReview=[];
    const selected=[];for(let i=0;i<a.count;i++){
      const x=i%4*192,y=Math.floor(i/4)*108;
      const sprite=v.add.sprite(x+42,y+.3,a.key,i).setOrigin(0,0).setScale(.21).setFlipX(a.frameFacing?.[i]===-1).setDepth(100);
      const text=v.add.text(x+3,y+4,a.key+' / '+i,{fontFamily:'monospace',fontSize:'7px',color:'#c6d7e7'}).setDepth(101);
      __frameReview.push(sprite,text);selected.push({key:sprite.texture.key,frame:Number(sprite.frame.name)});
    }return selected;}''',{'key':key,'count':count,'frameFacing':manifest[key].get('frameFacing')})
  page.wait_for_timeout(100);page.screenshot(path=str(OUT/(key+'.png')))
  records.append({'bank':key,'count':count,'rendered':state,'screenshot':key+'.png'})
 check('Every new authored pose renders in Chromium',sum(r['count'] for r in records)==sum(banks.values()) and all(len(r['rendered'])==r['count'] and all(f['key']==r['bank'] and f['frame']==i for i,f in enumerate(r['rendered'])) for r in records))
 boot()
 def tick(n=1):
  s=page.evaluate('''n=>{const {sim,input,ui,view,audio}=LAST_DRAGON;for(let i=0;i<n;i++){
    const a=input.read(),p=sim.phase;ui.handle(a);sim.step(1/60,p===sim.phase?a:undefined);}
    view.render();audio.consume(sim.events.splice(0));return sim.snapshot();}''',n);page.wait_for_timeout(8);return s
 def fresh():
  page.evaluate('''()=>{const {sim,input}=LAST_DRAGON;sim.start();sim.enemies=[];sim.player.x=650;sim.camera=358;sim.toastTime=0;input.clear();}''');tick()
 def tap(k,n=1):page.keyboard.press(k);return tick(n)
 def reel(name,fire=False):
  fresh()
  if fire:tap('m',130);page.evaluate('LAST_DRAGON.sim.toastTime=0')
  tap('k');frames=[];selected=[]
  for i in range(40):
   if i in [5,14]:tap('k')
   elif i:tick(2)
   data=page.evaluate('''()=>{const {sim,view}=LAST_DRAGON,p=sim.player;return {x:(p.x-view.cameras.main.scrollX)*2.5,y:(p.y-view.cameras.main.scrollY)*2.5,pose:view.playerFrame(),attack:p.attack?.name||null};}''')
   x=max(0,min(1320,data['x']-280));y=max(0,min(640,data['y']-420))
   path=OUT/f'{name}_{i:02d}.png';page.screenshot(path=str(path),clip={'x':x,'y':y,'width':600,'height':440})
   frames.append(Image.open(path).convert('RGB'));selected.append(data)
  frames[0].save(OUT/(name+'.gif'),save_all=True,append_images=frames[1:],duration=33,loop=0)
  sheet=Image.new('RGB',(1500,220*((len(frames)+4)//5)),(4,7,11))
  for i,f in enumerate(frames):sheet.paste(f.resize((300,220)),(i%5*300,i//5*220))
  sheet.save(OUT/(name+'_sequence.png'));reels[name]=selected
  check(name+' plays the complete diagonal, rising and overhead chain',set(f['attack'] for f in selected if f['attack'])=={'slash','reverse','finisher'})
  if fire:check('Every fire combo attack uses a full authored fire body pose',all(f['pose'][0].startswith('soku_fire_') for f in selected if f['attack']))
 reel('steel_combo');reel('fire_combo',True)
 check('No page, console or asset errors through all art frames and reels',not errors)
 report={'passed':sum(c['pass'] for c in checks),'failed':sum(not c['pass'] for c in checks),'checks':checks,'errors':errors,'banks':records,'rendered_cells':sum(banks.values()),'reels':reels,'method':'Temporary sprites/text in the real Phaser scene for every new frame; separate physical-input combo recordings. No replacement canvas or approximated sprite render.'}
 (OUT/'results.json').write_text(json.dumps(report,indent=2),encoding='utf-8');print('ART SUMMARY',len(records),'BANKS',report['rendered_cells'],'CELLS',report['passed'],'PASS',report['failed'],'FAIL',flush=True)
 browser.close()
stop();sys.exit(0 if all(c['pass'] for c in checks) and not errors else 1)
