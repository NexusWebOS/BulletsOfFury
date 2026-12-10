"""Reaction, three-flash deaths, authored travel and arcade UI in real Chromium.

Controlled fixtures position actors and apply damage through the live rules;
movement uses physical keys. The separate route retains all normal encounters.
Screenshots/GIFs come from the actual Phaser renderer, never a substitute.
"""
import json,os,pathlib,sys,hashlib
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
import shoot
ROOT=pathlib.Path(shoot.GAME);OUT=ROOT/'_shots/last_dragon_feedback_1011/focused';OUT.mkdir(parents=True,exist_ok=True)
checks=[];errors=[];records={};held=set()
def check(name,value):
    checks.append({'name':name,'pass':bool(value)});print(('PASS ' if value else 'FAIL ')+name,flush=True)
def runs(values):return sum(value and (i==0 or not values[i-1]) for i,value in enumerate(values))
manifest=json.loads((ROOT/'last-dragon/art/manifest.json').read_text())
banks={k:v for k,v in manifest.items() if k.endswith('_1011b') and v.get('frameWidth')}
check('All new banks keep even 512 cells, one proportional scale and clear padding',all(v['frameWidth']==v['frameHeight']==512 and len(set(r['scale'] for r in v['registration']))==1 and all(r['opaqueBounds'][0]>=4 and r['opaqueBounds'][1]>=4 and r['opaqueBounds'][2]<=508 and r['opaqueBounds'][3]<=508 for r in v['registration']) for v in banks.values()))
check('Every owned PNG matches its manifest and has even dimensions',all(v['width']%2==v['height']%2==0 and hashlib.sha256((ROOT/'last-dragon'/v['url']).read_bytes()).hexdigest()==v['sha256'] for v in manifest.values()))
port,stop=shoot.serve(str(ROOT))
with sync_playwright() as play:
    browser=play.chromium.launch(args=['--no-sandbox','--mute-audio'],**({'executable_path':os.environ['BOF_CHROME']} if os.environ.get('BOF_CHROME') else {}))
    page=browser.new_page(viewport={'width':1920,'height':1080})
    page.on('pageerror',lambda e:errors.append('page: '+str(e)))
    page.on('console',lambda m:errors.append('console: '+m.text) if m.type=='error' else None)
    page.on('response',lambda r:errors.append('asset: '+r.url.split('?')[0]) if r.status>=400 else None)
    def run(code,arg=None):return page.evaluate(code,arg)
    def boot():
        page.goto(f'http://127.0.0.1:{port}/last-dragon/',wait_until='networkidle');page.wait_for_function('LAST_DRAGON.ready');run('LAST_DRAGON.view.manual=true')
    def tick(n=1):
        result=None
        while n>0:
            batch=min(6,n);n-=batch
            result=run('''n=>{const {sim,input,ui,view}=LAST_DRAGON;for(let i=0;i<n;i++){const a=input.read(),p=sim.phase;ui.handle(a);sim.step(1/60,p===sim.phase?a:undefined);}view.render();return sim.snapshot();}''',batch)
            page.wait_for_timeout(8)
        return result
    def hold(keys):
        keys=set(keys)
        for k in held-keys:page.keyboard.up(k)
        for k in keys-held:page.keyboard.down(k)
        held.clear();held.update(keys)
    def tap(key,n=1):page.keyboard.press(key);return tick(n)
    def fresh(material='hand',foe=None):
        hold([]);run('''a=>{const {sim,input,ui}=LAST_DRAGON;sim.start();input.clear();ui.help=false;document.getElementById('help-screen').hidden=true;
          sim.toastTime=0;sim.camera=158;sim.player.x=450;if(a) {const e=sim.enemies.find(e=>e.kind===a);sim.enemies=[e];Object.assign(e,{x:520,home:520,y:386,vx:0,vy:0,grounded:true,layer:1,supportId:null,cooldown:999,aware:true,hp:300,maxHp:300});}else sim.enemies=[];}''',foe)
        tick()
        if material=='steel':tap('c',19)
        if material=='fire':tap('m',130)
        run('LAST_DRAGON.sim.toastTime=0');tick()
    def actor(kind='player'):
        return run('''kind=>{const {sim,view}=LAST_DRAGON,a=kind==='player'?sim.player:kind==='boss'?sim.boss:sim.enemies[0];
          const o=kind==='player'?view.playerSprite:view.objects.get(kind==='boss'?'boss':'enemy'+a.id);
          return {clock:kind==='boss'?a.clock:a.death,state:a.state||a.move,reaction:a.reactionClock,hurt:a.hurt||a.stun,grounded:a.grounded,playerHp:sim.player.hp,
            x:(a.x-view.cameras.main.scrollX)*2.5,y:(a.y-view.cameras.main.scrollY)*2.5,frame:o?[o.texture.key,Number(o.frame.name)]:null,visible:!!o?.visible,tint:!!o?.tintFill,alpha:o?.alpha};}''',kind)
    def shot(name):
        run('LAST_DRAGON.view.render()');page.wait_for_timeout(20);path=OUT/(name+'.png');page.screenshot(path=str(path));return path
    def reel(name,kind,n=18,stride=3):
        frames=[];states=[]
        for i in range(n):
            if i:tick(stride)
            state=actor(kind);states.append(state)
            x=max(0,min(1420,state['x']-250));y=max(0,min(660,state['y']-350))
            path=OUT/f'{name}_{i:02}.png';page.screenshot(path=str(path),clip={'x':x,'y':y,'width':500,'height':420});frames.append(Image.open(path).convert('RGB'))
        frames[0].save(OUT/(name+'.gif'),save_all=True,append_images=frames[1:],duration=round(stride*1000/60),loop=0)
        sheet=Image.new('RGB',(1250,210*((len(frames)+4)//5)),(3,6,11))
        for i,f in enumerate(frames):sheet.paste(f.resize((250,210)),(i%5*250,i//5*210))
        sheet.save(OUT/(name+'_sequence.png'));records[name]=states;return states
    boot();shot('title_hd')
    check('Title uses the authored logo and one active menu selection',page.locator('#title-menu button.selected').count()==1 and page.locator('.title-logo').evaluate('(e)=>e.complete&&e.naturalWidth>0'))
    tap('ArrowDown');check('Changing menu focus removes the old selection',page.locator('#title-menu button.selected').count()==1 and page.locator('#help-button').evaluate('(e)=>e.classList.contains("selected")'))
    tap('ArrowDown');tap('z');shot('options_hd')
    check('Options can be reached from title with keyboard input',run('LAST_DRAGON.ui.help&&LAST_DRAGON.ui.tab==="options"&&LAST_DRAGON.sim.phase==="title"'))
    page.locator('#sound-option').uncheck();page.locator('#gore-option').uncheck();page.locator('#crt-option').check()
    run('const n=document.getElementById("volume-option");n.value=35;n.dispatchEvent(new Event("input",{bubbles:true}))')
    check('Audio gain and finisher/CRT preferences apply immediately',run('LAST_DRAGON.audio.gain===.35&&!LAST_DRAGON.audio.enabled&&!LAST_DRAGON.sim.gore&&!document.getElementById("scanlines").hidden'))
    boot();check('Options persist after a real page reload',run('LAST_DRAGON.ui.options.volume===35&&!LAST_DRAGON.ui.options.sound&&!LAST_DRAGON.ui.options.gore&&LAST_DRAGON.ui.options.crt'))
    run('LAST_DRAGON.ui.openHelp("options")');page.locator('#sound-option').check();page.locator('#gore-option').check();page.locator('#crt-option').uncheck()
    run('const n=document.getElementById("volume-option");n.value=100;n.dispatchEvent(new Event("input",{bubbles:true}))');tap('b');tap('Enter');tick()
    fresh();shot('hud_hd')
    run('LAST_DRAGON.sim.hurtPlayer(12,520,320);LAST_DRAGON.view.render()');state=actor();path=shot('player_hit_flash')
    a=np.asarray(Image.open(path).convert('RGB'));x,y=round(state['x']),round(state['y']);crop=a[max(0,y-300):min(a.shape[0],y+8),max(0,x-170):min(a.shape[1],x+170)]
    whites=((crop[:,:,0]>236)&(crop[:,:,1]>225)&(crop[:,:,2]>190)).sum()
    check('Actual player damage produces a bright visible silhouette in Chromium',state['tint'] and state['alpha']==1 and whites>2500)
    seq=reel('player_light_reaction','player',10,3)
    check('A light hit plays recoil, brace and recovery before normal control',set(f['frame'][1] for f in seq if f['frame'][0]=='soku_react_hand_1011b')=={0,1,2,3} and not actor()['tint'])
    check('Health UI reflects actual damage and holds a delayed damage trail',run('document.getElementById("health-fill").style.width==="88%"&&LAST_DRAGON.ui.healthTrail>=88'))
    fresh();run('LAST_DRAGON.sim.hurtPlayer(25,520,320);LAST_DRAGON.view.render()');seq=reel('player_knockdown','player',27,3)
    poses={f['frame'][1] for f in seq if f['frame'][0]=='soku_react_hand_1011b'}
    check('A heavy hit launches, knocks down, rolls, kneels and recovers',set(range(4,12)).issubset(poses) and run('LAST_DRAGON.sim.player.hurt===0&&LAST_DRAGON.sim.player.grounded'))
    for material in ['hand','steel','fire']:
        fresh(material);hold(['ArrowDown','ArrowRight']);tick();seq=reel('crouch_walk_'+material,'player',22,3);hold([]);tick()
        check(material+' crouch walk cycles all eight authored phases',len(set(tuple(s['frame']) for s in seq))==8 and all('soku_low_'+material in s['frame'][0] for s in seq))
        fresh(material);tap('Space');seq=reel('jump_'+material,'player',34,2)
        phases={s['frame'][1] for s in seq if s['frame'][0]=='soku_traverse_'+material+'_1011b'}
        check(material+' jump plays launch, ascent, apex, descent and landing',set(range(0,12)).issubset(phases) and run('LAST_DRAGON.sim.player.grounded'))
        fresh(material);run('LAST_DRAGON.sim.player.x=650;LAST_DRAGON.sim.camera=358')
        hold(['ArrowUp']);tap('Space');seq=reel('plane_up_'+material,'player',38,2);hold([]);tick()
        phases={s['frame'][1] for s in seq if s['frame'][0]=='soku_traverse_'+material+'_1011b'}
        # The raised roof catches the descent before it reaches the steep-fall
        # velocity used by pose 7. All launch/apex/mild-fall/landing poses apply.
        check(material+' higher-plane jump animates ascent and lands on the raised roof',set(range(0,7)).union(range(8,12)).issubset(phases) and run('LAST_DRAGON.sim.player.grounded&&LAST_DRAGON.sim.player.y===278&&LAST_DRAGON.sim.metrics.planeJumps===1'))
        fresh(material);run('Object.assign(LAST_DRAGON.sim.player,{x:650,y:278,grounded:true,layer:2,supportId:"outer-roof",jumps:0});LAST_DRAGON.sim.camera=358')
        hold(['ArrowDown']);tap('Space');seq=reel('drop_'+material,'player',20,2);hold([]);tick()
        phases={s['frame'][1] for s in seq if s['frame'][0]=='soku_traverse_'+material+'_1011b'}
        check(material+' drop uses step-off, falling and landing poses on the lower plane',{13,14,15,6,8,9,10,11}.issubset(phases) and run('LAST_DRAGON.sim.player.grounded&&LAST_DRAGON.sim.player.y===386&&LAST_DRAGON.sim.metrics.drops===1'))
    for kind in ['hood','bandana','gunner','katana']:
        fresh('steel',kind);run('LAST_DRAGON.sim.hurtEnemy(LAST_DRAGON.sim.enemies[0],12,"shuriken");LAST_DRAGON.view.render()')
        check(kind+' damage flashes the actual enemy silhouette',actor('enemy')['tint']);seq=reel(kind+'_hit','enemy',9,3)
        check(kind+' light hits play authored recoil and recovery',len(set(tuple(s['frame']) for s in seq))>=3 and not actor('enemy')['tint'])
        fresh('steel',kind);run('LAST_DRAGON.sim.hurtEnemy(LAST_DRAGON.sim.enemies[0],30,"power");LAST_DRAGON.view.render()');seq=reel(kind+'_knockdown','enemy',32,3)
        poses={s['frame'][1] for s in seq if s['frame'][0]=='enemy_'+kind+'_smooth_1011b'}
        check(kind+' heavy hit reaches prone and successive get-up poses',{11,12,13,14,8}.issubset(poses) and run('LAST_DRAGON.sim.enemies[0].grounded&&LAST_DRAGON.sim.enemies[0].stun===0'))
        fresh('hand',kind);run('LAST_DRAGON.sim.hurtEnemy(LAST_DRAGON.sim.enemies[0],1000,"shuriken");LAST_DRAGON.view.render()');seq=reel(kind+'_death','enemy',29,3)
        tail=[s['visible'] and s['tint'] for s in seq if s['clock']>=.48]
        check(kind+' death collapses, flashes exactly three times and disappears',runs(tail)==3 and not actor('enemy')['visible'] and {10,11,12,15}.issubset({s['frame'][1] for s in seq if s['frame']}))
    fresh();run('LAST_DRAGON.sim.hurtPlayer(1000,520,320);LAST_DRAGON.view.render()');seq=reel('player_death','player',28,3)
    tail=[s['visible'] and s['tint'] for s in seq if .48<=s['clock']<1.4]
    check('Soku death collapses, flashes three times and disappears before respawn',runs(tail)==3 and not actor()['visible'] and {12,13,14,15}.issubset({s['frame'][1] for s in seq}))
    tick(15);check('The arcade disappearance then spends a life and respawns',run('LAST_DRAGON.sim.lives===2&&LAST_DRAGON.sim.phase==="play"&&LAST_DRAGON.view.playerSprite.visible'))
    for cycle in [0,1]:
        fresh();run('''cycle=>{const s=LAST_DRAGON.sim;Object.assign(s.boss,{x:4250,active:true,state:"windup",clock:0,cycle,dir:-1,cooldown:999});s.player.x=4140;s.camera=3840;s.boss.left.cooldown=s.boss.right.cooldown=999;LAST_DRAGON.view.render();}''',cycle)
        seq=reel('boss_'+('punch' if cycle==0 else 'blade'),'boss',50,3)
        contacts=[f for f in seq if f['playerHp']<100 and f['state']=='strike']
        check(('Punch' if cycle==0 else 'Blade')+' boss telegraph, contact and recovery match actual damage',all(f['playerHp']==100 for f in seq if f['state']=='windup') and bool(contacts) and contacts[0]['frame']==['mech_combat_1011b',1 if cycle==0 else 6] and {'windup','strike','recover','idle'}.issubset({f['state'] for f in seq}))
    fresh('steel');run('const s=LAST_DRAGON.sim;Object.assign(s.boss,{x:4250,active:true,state:"idle",cooldown:999});s.player.x=4140;s.camera=3840;s.boss.left.cooldown=s.boss.right.cooldown=999;s.damageBoss(20,"shuriken");LAST_DRAGON.view.render()')
    seq=reel('boss_hit','boss',10,3)
    check('Kurogane flashes and visibly recoils on ordinary damage',seq[0]['tint'] and len(set(tuple(s['frame']) for s in seq))>=4)
    run('LAST_DRAGON.sim.damageModule("left",16);LAST_DRAGON.view.render()');shot('module_hit_flash')
    check('Only the damaged shoulder module receives its hit flash',run('LAST_DRAGON.view.objects.get("moduleleft").tintFill&&!LAST_DRAGON.view.objects.get("moduleright").tintFill'))
    run('LAST_DRAGON.sim.damageBoss(1000,"power");LAST_DRAGON.view.render()');seq=reel('boss_death','boss',52,3)
    tail=[s['visible'] and s['tint'] for s in seq if s['clock']>=1.38]
    check('Kurogane collapses, flashes three times and disappears before stage clear',runs(tail)==3 and not actor('boss')['visible'] and {12,13,14,15}.issubset({s['frame'][1] for s in seq}))
    tick(45);shot('mission_clear_hd');check('Mission report shows actual final score and encounter statistics',run('LAST_DRAGON.sim.phase==="clear"&&document.getElementById("end-score").textContent===String(LAST_DRAGON.sim.score).padStart(6,"0")&&document.getElementById("result-time").textContent.includes(":")'))
    # Every corpse variant and each whole boss plate with attached pods uses the
    # live Phaser texture manager, with the exact registered pivot and mounts.
    boot();run('''()=>{const v=LAST_DRAGON.view;v.cameras.main.setScroll(0,0);for(const o of v.children.list)o.setVisible(false);window.__gallery=[];for(const id of ['title-screen','hud','boss-hud','play-footer'])document.getElementById(id).hidden=true;}''')
    for key in ['mech_motion_1011b','mech_combat_1011b','enemy_death_parts_1011b']:
        data=run('''async key=>{const {view:v}=LAST_DRAGON,{ART}=await import('./js/art.js');for(const o of __gallery)o.destroy();__gallery=[];
          const a=ART[key];for(let i=0;i<a.count;i++){const x=i%4*192+96,y=Math.floor(i/4)*108+104;
            const body=v.add.sprite(x,y,key,i).setOrigin(a.pivot[0]/512,a.pivot[1]/512).setScale(.42).setDepth(100);__gallery.push(body);
            if(a.moduleMounts&&(key==='mech_motion_1011b'||i<12))for(const [j,p]of a.moduleMounts[i].entries())__gallery.push(v.add.sprite(x+(p[0]-256)*.42,y+(p[1]-464)*.42,'mech_bank_modules',j*2).setOrigin(.5,.5).setFlipX(-1!==ART.mech_bank_modules.frameFacing[j*2]).setScale(.85*.42).setDepth(101));
            __gallery.push(v.add.text(i%4*192+3,Math.floor(i/4)*108+3,key+' / '+i,{fontFamily:'monospace',fontSize:'7px',color:'#bfd5e5'}).setDepth(102));}
          return a.count;}''',key)
        page.wait_for_timeout(40);page.screenshot(path=str(OUT/(key+'_mounted.png')));check(key+' renders every registered pose and attachment in Chromium',data==banks[key]['count'])
    boot()
    for name,width,height in [('desktop',1366,768),('landscape',844,475),('portrait',390,844)]:
        page.set_viewport_size({'width':width,'height':height});run('LAST_DRAGON.ui.showTitle()');tick();shot('title_'+name)
        check(name+' title and menu remain inside the game surface',run('''()=>{const a=document.getElementById('stage').getBoundingClientRect(),b=document.getElementById('title-menu').getBoundingClientRect();return b.bottom<=a.bottom&&b.left>=a.left&&b.right<=a.right&&document.documentElement.scrollWidth<=innerWidth;}'''))
        run('LAST_DRAGON.ui.openHelp("options")');tick();shot('options_'+name)
        check(name+' settings stay scrollable and within the screen',run('''()=>{const a=document.getElementById('stage').getBoundingClientRect(),b=document.querySelector('.help-panel').getBoundingClientRect();return b.top>=a.top&&b.bottom<=a.bottom&&b.right<=a.right;}'''))
        run('const n=document.querySelector(".help-panel");n.scrollTop=n.scrollHeight');shot('options_bottom_'+name)
        check(name+' last settings and Back remain reachable by scrolling',run('''()=>{const a=document.querySelector('.help-panel').getBoundingClientRect(),b=document.getElementById('help-back').getBoundingClientRect();return b.top>=a.top&&b.bottom<=a.bottom;}'''))
        tap('b');run('LAST_DRAGON.ui.openHelp("moves")');tick();shot('manual_'+name);tap('b')
    page.set_viewport_size({'width':1920,'height':1080});fresh('fire');shot('fire_hud_hd')
    check('Fire stance updates the actual weapon icon and countdown',run('document.getElementById("weapon-icon").getAttribute("src")==="art/ui/icon_fire.png"&&!document.getElementById("fire-status").hidden'))
    check('No page, console or missing-asset errors',not errors)
    report={'passed':sum(c['pass'] for c in checks),'failed':sum(not c['pass'] for c in checks),'checks':checks,'errors':errors,'sequences':records,'new_banks':len(banks),'new_cells':sum(b['count'] for b in banks.values()),'method':__doc__}
    (OUT/'results.json').write_text(json.dumps(report,indent=2)+'\n');print('FEEDBACK SUMMARY',report['passed'],'PASS',report['failed'],'FAIL',flush=True)
    browser.close()
stop();sys.exit(0 if all(c['pass'] for c in checks) and not errors else 1)
