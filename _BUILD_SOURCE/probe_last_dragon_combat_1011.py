"""Combat/plane/gait acceptance through real Chromium and physical DOM input.

Isolated fixtures move actors and isolate opponents; the separate route probe
retains normal game rules and every encounter. Screenshots use Phaser's canvas.
"""
import argparse,json,os,pathlib,sys
from PIL import Image
from playwright.sync_api import sync_playwright
import shoot

ROOT=pathlib.Path(shoot.GAME)
parser=argparse.ArgumentParser()
parser.add_argument('--out',type=pathlib.Path,default=pathlib.Path('_shots/last_dragon_combat_1011/native'))
args=parser.parse_args();OUT=ROOT/args.out;OUT.mkdir(parents=True,exist_ok=True)
checks=[];errors=[];sequences={};held=set()
def check(name,value):
    checks.append({'name':name,'pass':bool(value)})
    print(('PASS ' if value else 'FAIL ')+name,flush=True)

port,stop=shoot.serve(str(ROOT))
with sync_playwright() as play:
    browser=play.chromium.launch(args=['--no-sandbox','--mute-audio'],**({'executable_path':os.environ['BOF_CHROME']} if os.environ.get('BOF_CHROME') else {}))
    page=browser.new_page(viewport={'width':1920,'height':1080},device_scale_factor=1)
    page.on('pageerror',lambda e:errors.append('page: '+str(e)))
    page.on('console',lambda m:errors.append('console: '+m.text) if m.type=='error' else None)
    page.on('response',lambda r:errors.append('asset: '+r.url.split('?')[0]) if r.status>=400 else None)
    page.goto(f'http://127.0.0.1:{port}/last-dragon/',wait_until='networkidle',timeout=60000)
    page.wait_for_function('window.LAST_DRAGON?.ready===true',timeout=30000)
    page.screenshot(path=str(OUT/'title_hd.png'))
    page.click('#start-button');page.wait_for_timeout(100)
    start=page.evaluate('({time:performance.now(),frames:LAST_DRAGON.view.frames})')
    page.wait_for_timeout(1200)
    fps=page.evaluate('(LAST_DRAGON.view.frames-'+str(start['frames'])+')/(performance.now()-'+str(start['time'])+')*1000')
    page.evaluate('LAST_DRAGON.view.manual=true')
    def run(js,arg=None):return page.evaluate(js,arg)
    def tick(n=1):
        result=None
        while n>0:
            batch=min(6,n);n-=batch
            result=run('''n=>{const {sim,input,ui,view,audio}=LAST_DRAGON;
              for(let i=0;i<n;i++){const a=input.read(),phase=sim.phase;ui.handle(a);sim.step(1/60,phase===sim.phase?a:undefined);}
              view.render();audio.consume(sim.events.splice(0));audio.update(sim);return sim.snapshot();}''',batch)
            page.wait_for_timeout(8)
        return result
    def hold(keys):
        keys=set(keys)
        for k in held-keys:page.keyboard.up(k)
        for k in keys-held:page.keyboard.down(k)
        held.clear();held.update(keys)
    def fresh(js=''):
        hold([])
        run('''()=>{const {sim,input,ui}=LAST_DRAGON;sim.start();sim.enemies=[];input.clear();
          ui.help=false;document.getElementById('help-screen').hidden=true;sim.toastTime=0;}''')
        if js:run(js)
        tick()
    def tap(key,n=1):page.keyboard.press(key);return tick(n)
    def shot(name):
        run('LAST_DRAGON.view.render()');page.wait_for_timeout(25)
        page.screenshot(path=str(OUT/(name+'.png')))
    def fixture(kind='hood',distance=62):
        fresh()
        run('''a=>{const s=LAST_DRAGON.sim;s.reset();s.phase='play';s.toastTime=0;s.player.x=450;
          s.camera=158;const e=s.enemies.find(e=>e.kind===a[0]);s.enemies=[e];e.x=e.home=450+a[1];
          e.y=e.base=386;e.grounded=true;e.layer=1;e.supportId=null;e.cooldown=9;e.aware=true;}''',[kind,distance])
        tick()
    def actor_sequence(name,n,stride=3,enemy=False):
        frames=[];selected=[]
        for i in range(n):
            if i:tick(stride)
            data=run('''enemy=>{const {sim,view}=LAST_DRAGON,p=enemy?sim.enemies[0]:sim.player;
              const o=enemy?view.objects.get('enemy'+p.id):view.playerSprite;
              return {x:(p.x-view.cameras.main.scrollX)*2.5,y:(p.y-view.cameras.main.scrollY)*2.5,
                frame:[o.texture.key,Number(o.frame.name)],state:p.state||p.move,feet:p.y};}''',enemy)
            x=max(0,min(1420,data['x']-250));y=max(0,min(680,data['y']-350))
            path=OUT/f'{name}_{i:02d}.png'
            page.screenshot(path=str(path),clip={'x':x,'y':y,'width':500,'height':400})
            frames.append(Image.open(path).convert('RGB'));selected.append(data)
        frames[0].save(OUT/(name+'.gif'),save_all=True,append_images=frames[1:],duration=round(stride*1000/60),loop=0)
        sheet=Image.new('RGB',(400*4,320*((n+3)//4)),(3,6,11))
        for i,f in enumerate(frames):sheet.paste(f.resize((400,320)),(i%4*400,i//4*320))
        sheet.save(OUT/(name+'_sequence.png'));sequences[name]=selected
        return selected

    # Deliberate walking must alternate contact feet and pass a bent swing knee.
    fresh();hold(['ArrowRight']);tick()
    frames=actor_sequence('walk',18,3);hold([]);tick()
    check('Walking displays six distinct authored contact/passing phases',len(set(tuple(f['frame']) for f in frames))==6)
    check('Walking alternates the near and far contact banks',set(f['frame'][0] for f in frames)=={'soku_walk_near_1011','soku_walk_far_1011'})
    check('Walking keeps the shared 512 canvas pivot and proportional scale',run('LAST_DRAGON.view.playerSprite.originY')==.875 and run('LAST_DRAGON.view.playerSprite.scaleX')==.5)
    fresh();tap('c',19);hold(['ArrowRight']);tick()
    frames=actor_sequence('steel_walk',18,3);hold([]);tick()
    check('Drawn katana walking retains all six leg phases',len(set(tuple(f['frame']) for f in frames))==6 and all(f['frame'][0]=='soku_walk_steel_1011' for f in frames))
    hold(['ArrowLeft']);tick(10);shot('walk_left')
    check('Walking correctly mirrors left with no change of scale',run('LAST_DRAGON.view.playerSprite.flipX') and run('LAST_DRAGON.view.playerSprite.scaleX')==.5)
    hold([])
    fresh();tap('f');frames=actor_sequence('slide',12,2)
    check('Slide renders lowering, glide and get-up poses',len(set(tuple(f['frame']) for f in frames if f['frame'][0]=='soku_traverse_hd'))>=7)

    # Higher lanes are one-way floors, with committed drop-through semantics.
    fresh('''()=>{const s=LAST_DRAGON.sim;s.player.x=650;s.camera=360;}''')
    hold(['ArrowUp']);s=tap('Space');hold([])
    check('Up plus Jump chooses the stronger platform impulse',s['player']['vy']<-640 and s['metrics']['planeJumps']==1)
    tick(26);shot('plane_up');s=tick(38)
    check('Descending feet land on the outer roof as layer two',s['player']['grounded'] and s['player']['y']==278 and s['player']['supportId']=='outer-roof' and s['player']['layer']==2)
    shot('plane_landed');hold(['ArrowDown']);s=tap('Space');hold([])
    check('Down plus Jump commits a downward roof departure',s['metrics']['drops']==1 and s['player']['vy']>0 and not s['player']['grounded'] and s['player']['ignorePlatform']=='outer-roof')
    tick(6);shot('plane_drop');s=tick(35)
    check('Drop-through reaches the ground without snapping back to its roof',s['player']['grounded'] and s['player']['y']==386 and s['player']['layer']==1 and s['player']['ignorePlatform'] is None)
    fresh('''()=>{const s=LAST_DRAGON.sim;s.player.x=1180;s.camera=890;}''')
    hold(['ArrowUp']);tap('Space');hold([]);s=tick(70)
    check('Up plus Jump also reaches the 150-pixel watchtower plane',s['player']['grounded'] and s['player']['y']==236)
    hold(['ArrowRight']);s=tick(65);hold([])
    check('Walking off a raised floor begins a real gravity fall',not s['player']['grounded'] and s['player']['y']>236 and s['player']['vy']>0)
    s=tick(35);check('Walking off a ledge lands on the lower ground',s['player']['grounded'] and s['player']['y']==386)
    fresh();hold(['ArrowDown']);s=tap('Space');hold([])
    check('Down plus Jump on ground remains a jump',s['metrics']['drops']==0 and s['player']['vy']<0)

    # Contact follows displayed strike frames; startup and other planes are safe.
    fixture();s=tap('k',5)
    check('Sword startup cannot damage an opponent before extension',s['enemies'][0]['hp']==48 and s['metrics']['magic']==0)
    s=tick(4);shot('melee_contact')
    check('Extended cut inflicts one hit and interrupts enemy action',s['enemies'][0]['hp']==20 and s['enemies'][0]['state']=='hurt' and s['hitstop']>0)
    check('Collision contact and visible sword use the same attack frame',run('LAST_DRAGON.view.playerFrame()')==['soku_combo_1011',3])
    first=run('LAST_DRAGON.sim.enemies[0].x');s=tick(9)
    check('An enemy physically recoils after a sword hit',s['enemies'][0]['x']>first+4)
    s=tick(12);check('One cut cannot repeatedly damage the same target',s['enemies'][0]['hp']==20)
    fixture();tap('k',9);s=tap('k');check('A combo edge received during hit pause is retained',run('LAST_DRAGON.sim.pendingInput.pressed.slash') is True)
    s=tick(20);check('Stored hit-pause input resumes as the rising cut',s['player']['attack'] and s['player']['attack']['name']=='reverse')
    fresh();tap('k',8);tap('k',12);tap('k',20)
    check('Independent slash completes the three-cut combo without spending magic',run('LAST_DRAGON.sim.metrics.swordCombos')==1 and run('LAST_DRAGON.sim.metrics.magic')==0)
    shot('sword_finisher');fresh();tap('z',5);tap('z',11);tap('z',19)
    check('Hand attacks chain jab, cross and finishing kick',run('LAST_DRAGON.sim.metrics.handCombos')==1 and run('LAST_DRAGON.sim.player.attack.name')=='kick')
    fresh('''()=>{const s=LAST_DRAGON.sim;s.reset();s.phase='play';s.player.x=640;
      s.player.mode='katana';const e=s.enemies.find(e=>e.kind==='hood');s.enemies=[e];e.x=e.home=700;
      e.y=e.base=278;e.cooldown=9;e.hopCooldown=9;e.aware=true;}''');tap('q',24)
    check('A horizontal ground-level stab cannot hit the roof lane',run('LAST_DRAGON.sim.enemies[0].hp')==48)
    fixture('gunner');hold(['r']);tick(28);hold([]);s=tick(22);shot('enemy_knockdown')
    check('An unblocked charged power slash delivers its lethal heavy hit',s['metrics']['knockdowns']==1 and s['enemies'][0]['dead'])
    # Katana guard has enough HP to show the complete living knockdown/get-up.
    fixture('katana');tap('k',10);shot('enemy_guard')
    check('A frontal light cut is blocked with an authored guard pose',run('LAST_DRAGON.sim.enemies[0].hp')==77 and run('Number(LAST_DRAGON.view.objects.get("enemy"+LAST_DRAGON.sim.enemies[0].id).frame.name)')==15)
    tick(24);run('LAST_DRAGON.sim.enemies[0].cooldown=9');hold(['r']);tick(28);hold([]);s=tick(20)
    check('Power breaks katana guard and launches a surviving defender',s['metrics']['guardBreaks']==1 and not s['enemies'][0]['dead'] and s['enemies'][0]['state']=='knockdown')
    frames=actor_sequence('enemy_reaction',26,3,True)
    check('A heavy reaction displays airborne fall, prone and get-up',{12,13,14}.issubset(set(f['frame'][1] for f in frames)))
    s=tick(30);check('A living defender recovers and resumes fighting',s['enemies'][0]['state'] in ['idle','walk','windup','attack','recover'] and s['enemies'][0]['hp']>0)
    fixture('hood');run('''()=>{const e=LAST_DRAGON.sim.enemies[0];e.state='windup';e.clock=.2;}''');tap('z',8)
    check('Punching during anticipation interrupts the enemy strike',run('LAST_DRAGON.sim.enemies[0].state')=='hurt' and run('LAST_DRAGON.sim.metrics.enemyAttacks')==0)

    # Every enemy uses a complete anticipation/contact/follow-through/recovery.
    for kind in ['hood','bandana','gunner','katana']:
        fixture(kind,48 if kind=='hood' else 62);run('LAST_DRAGON.sim.enemies[0].cooldown=0')
        frames=actor_sequence('enemy_'+kind,22,3,True)
        seen=set(f['frame'][1] for f in frames)
        check(kind+' visibly anticipates, strikes and follows through',5 in seen and 6 in seen and 7 in seen and 8 in seen and 9 in seen)
        check(kind+' attack reaches the player or creates its committed projectile',run('LAST_DRAGON.sim.metrics.enemyAttacks')>=1 and (run('LAST_DRAGON.sim.metrics.damageTaken')>0 or run('LAST_DRAGON.sim.projectiles.some(q=>q.owner==="enemy")')))
    fixture('katana',62);run('LAST_DRAGON.sim.player.mode="katana";LAST_DRAGON.sim.enemies[0].cooldown=0');tick(26);hold(['e']);s=tick(11);hold([])
    check('A timed guard parries and interrupts the katana opponent',s['metrics']['parries']>=1 and s['enemies'][0]['state']=='hurt')
    fixture('hood',60);run('''()=>{const s=LAST_DRAGON.sim;s.player.x=650;s.player.y=278;s.player.layer=2;
      s.player.supportId='outer-roof';const e=s.enemies[0];e.x=e.home=690;e.y=e.base=386;}''');s=tick(2)
    check('A melee opponent can jump up to pursue the higher lane',s['metrics']['enemyHops']==1 and s['enemies'][0]['state']=='jump' and s['enemies'][0]['vy']<0)
    s=tick(70);check('The pursuing enemy lands on the same roof lane',s['enemies'][0]['y']==278 and s['enemies'][0]['layer']==2)
    hold(['ArrowDown']);tap('Space');hold([]);s=tick(180)
    check('A melee opponent can drop to pursue the lower lane',s['metrics']['enemyHops']>=2 and s['enemies'][0]['y']==386 and s['enemies'][0]['layer']==1)

    # A generated flaming katana is attached to its actual hilt and used in cuts.
    fresh();s=tap('m',100);shot('fire_idle')
    check('M independently raises and imbues the katana',s['metrics']['magic']==1 and s['player']['fire']>10 and s['player']['chi']<55)
    check('Idle imbue renders the actual flame katana in its authored hand',run('LAST_DRAGON.view.playerFrame()[0]')=='soku_fire_walk_steel_1011' and not run('LAST_DRAGON.view.fireSprite.visible'))
    hold(['ArrowLeft']);tick(5);hold([]);shot('fire_mirrored')
    check('The actual flame katana mirrors with its grip',run('LAST_DRAGON.view.playerSprite.flipX') and run('LAST_DRAGON.view.playerFrame()[0]')=='soku_fire_walk_steel_1011')
    tap('k',10);shot('fire_cut')
    check('Fire slash uses its own complete flame-blade pose bank',run('LAST_DRAGON.view.playerFrame()[0]')=='soku_fire_combo_1011' and not run('LAST_DRAGON.view.fireSprite.visible'))
    tick(25);hold(['ArrowDown']);tap('k',12);hold([]);shot('fire_low')
    check('An imbued low slash uses the authored flame finisher bank',run('LAST_DRAGON.view.playerFrame()[0]')=='soku_fire_finish_1011')
    tick(25);tap('q',10);shot('fire_stab')
    check('An imbued stab uses the flame katana stab bank',run('LAST_DRAGON.view.playerFrame()[0]')=='soku_fire_air_stab_1011')
    tick(25);tap('Space',8);tap('k',10);shot('fire_jump_strike')
    check('An imbued jump strike carries the actual flame blade',run('LAST_DRAGON.view.playerFrame()[0]')=='soku_fire_air_stab_1011' and run('LAST_DRAGON.sim.player.attack.name')=='air')
    tick(65);tap('v',15);shot('fire_thrown')
    check('The thrown imbued katana uses the generated flame weapon sprite',run('''()=>{const {sim,view}=LAST_DRAGON,q=sim.projectiles.find(q=>q.kind==='blade');return !!q&&q.fire&&view.objects.get('shot'+q.id).texture.key==='flame_katana_1011';}'''))
    s=tick(100);check('The flame katana returns to its owner without duplicating',s['player']['bladeReady'] and s['metrics']['bladeReturns']==1)
    tick(840);tap('k',10)
    check('Expired imbue restores the ordinary mechanical katana poses',run('LAST_DRAGON.sim.player.fire')==0 and run('LAST_DRAGON.view.playerFrame()[0]')=='soku_combo_1011')

    # Native frame/viewport checks and the actual art loader are part of acceptance.
    geometry=run('''()=>{const c=LAST_DRAGON.game.canvas,r=document.getElementById('stage').getBoundingClientRect();return {canvas:[c.width,c.height],stage:[r.x,r.y,r.width,r.height]};}''')
    check('Desktop stage fills the complete 1920 by 1080 viewport',geometry['canvas']==[1920,1080] and all(abs(a-b)<1 for a,b in zip(geometry['stage'],[0,0,1920,1080])))
    tap('h');shot('manual_hd')
    check('Help explains plane jumps, drops and independent sword slash',all(t in page.locator('#help-screen').inner_text() for t in ['Up + Space','Down + Space','K — draws automatically']))
    tap('b');page.click('#footer-full');page.wait_for_timeout(80)
    check('Native fullscreen opens the game shell',run('document.fullscreenElement?.id')=='game-shell')
    run('document.exitFullscreen()');page.wait_for_timeout(80)
    for width,height in [(1366,768),(844,390)]:
        page.set_viewport_size({'width':width,'height':height});shot(f'viewport_{width}')
        check(str(width)+' viewport has no scroll or clipped playfield',run('''()=>{const r=document.getElementById('stage').getBoundingClientRect();return document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight&&r.x>=-1&&r.y>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&Math.abs(r.width/r.height-16/9)<.001;}'''))
    page.set_viewport_size({'width':1920,'height':1080});fresh();tap('Escape');tap('b')
    check('B resumes the game after pause and viewport changes',run('LAST_DRAGON.sim.phase')=='play')
    check('All generated frame banks load into the actual Phaser texture manager',run('''()=>{const t=LAST_DRAGON.view.textures;return ['soku_walk_near_1011','soku_walk_far_1011','soku_walk_steel_1011','soku_combo_1011','soku_finish_1011','soku_air_stab_1011','soku_fire_combo_1011','soku_fire_finish_1011','soku_fire_air_stab_1011','enemy_hood_1011','enemy_bandana_1011','enemy_gunner_1011','enemy_katana_1011','flame_katana_1011'].every(k=>t.exists(k)&&t.get(k).getFrameNames().length>=4);}'''))
    check('No page, console or asset errors through combat/planes/imbue',not errors)
    result={'passed':sum(c['pass'] for c in checks),'failed':sum(not c['pass'] for c in checks),'checks':checks,'errors':errors,'geometry':geometry,'sequences':sequences,'wallclock_fps':fps,'fixtures':'Actor repositioning and single-enemy isolation only; normal input/collision/rendering. Full route is a separate probe.'}
    (OUT/'results.json').write_text(json.dumps(result,indent=2),encoding='utf-8')
    print('COMBAT SUMMARY',result['passed'],'PASS',result['failed'],'FAIL',len(errors),'ERRORS',flush=True)
    browser.close()
stop();sys.exit(0 if all(c['pass'] for c in checks) and not errors else 1)
