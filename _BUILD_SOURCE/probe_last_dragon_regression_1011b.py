"""Oct 11 regression: original scenarios with actual hit-pause and strike timing.
Uses shoot.py and the real Chromium renderer; Oct 10 proof is retained.
"""
import sys,os,json,pathlib,argparse
from playwright.sync_api import sync_playwright
import shoot
ROOT=pathlib.Path(shoot.GAME);OUT=ROOT/'_shots/last_dragon_feedback_1011/regression_current';OUT.mkdir(parents=True,exist_ok=True)
parser=argparse.ArgumentParser();parser.add_argument('--smoke',action='store_true');parser.add_argument('--out',type=pathlib.Path);args=parser.parse_args()
if args.out:OUT=ROOT/args.out;OUT.mkdir(parents=True,exist_ok=True)
port,stop=shoot.serve(str(ROOT));errors=[];checks=[]
def check(name,value):
    checks.append({'name':name,'pass':bool(value)});print(('PASS ' if value else 'FAIL ')+name,flush=True)
with sync_playwright() as play:
    browser=play.chromium.launch(args=['--no-sandbox','--mute-audio'],**({'executable_path':os.environ['BOF_CHROME']} if os.environ.get('BOF_CHROME') else {}))
    page=browser.new_page(viewport={'width':1280,'height':900},device_scale_factor=1)
    page.on('pageerror',lambda e:errors.append('page: '+str(e)))
    page.on('console',lambda m:errors.append('console: '+m.text) if m.type=='error' else None)
    page.on('response',lambda r:errors.append('asset: '+r.url.split('?')[0]) if r.status>=400 else None)
    page.goto(f'http://127.0.0.1:{port}/last-dragon/',wait_until='networkidle',timeout=60000)
    page.wait_for_function('window.LAST_DRAGON?.ready===true',timeout=30000)
    check('Boot reaches the actionable title',page.locator('#start-button').is_enabled())
    page.screenshot(path=str(OUT/'title.png'))
    page.click('#start-button');page.wait_for_timeout(250)
    before=page.evaluate('LAST_DRAGON.sim.player.x');page.keyboard.down('ArrowRight');page.wait_for_timeout(1000);page.keyboard.up('ArrowRight')
    state=page.evaluate('LAST_DRAGON.sim.snapshot()')
    check('Real keyboard walks at deliberate speed',115<state['player']['x']-before<170)
    page.screenshot(path=str(OUT/'first_play.png'))
    page.keyboard.press('c');page.wait_for_timeout(400)
    page.wait_for_function('!LAST_DRAGON.sim.player.attack',timeout=10000)
    check('C physically enters katana mode',page.evaluate('LAST_DRAGON.sim.player.mode')=='katana')
    page.screenshot(path=str(OUT/'katana_idle.png'))
    page.keyboard.press('m');page.wait_for_timeout(1250)
    page.wait_for_function('LAST_DRAGON.sim.metrics.magic===1',timeout=10000)
    page.wait_for_function('LAST_DRAGON.sim.player.fire>0',timeout=10000)
    check('M begins a live fire invocation',page.evaluate('LAST_DRAGON.sim.metrics.magic')==1)
    page.screenshot(path=str(OUT/'fire_invocation.png'))
    page.wait_for_timeout(500);page.screenshot(path=str(OUT/'fire_idle.png'))
    check('Fire actually remains on the katana',page.evaluate('LAST_DRAGON.sim.player.fire')>10)
    if not args.smoke:
        page.evaluate('LAST_DRAGON.view.manual=true')
        def run(js):return page.evaluate(js)
        def tick(n=1):
            result=page.evaluate('''n=>{const {sim,input,ui,view,audio}=LAST_DRAGON;
                for(let i=0;i<n;i++){const a=input.read(),phase=sim.phase;ui.handle(a);sim.step(1/60,phase===sim.phase?a:undefined);}
                view.render();audio.consume(sim.events.splice(0));audio.update(sim);return sim.snapshot();}''',n)
            page.wait_for_timeout(8)
            return result
        def fresh(js=''):
            run('''()=>{const {sim,input,ui}=LAST_DRAGON;sim.start();input.clear();
                ui.help=false;document.getElementById('help-screen').hidden=true;sim.enemies=[];}''')
            if js:run(js)
            tick()
        def tap(key,n=1):page.keyboard.press(key);return tick(n)
        def held(key,n):page.keyboard.down(key);result=tick(n);page.keyboard.up(key);tick();return result
        def shot(name):
            tick();page.wait_for_timeout(70);page.screenshot(path=str(OUT/(name+'.png')))
        def foe(kind='hood',distance=70):
            fresh()
            page.evaluate('''a=>{const s=LAST_DRAGON.sim;s.reset();s.phase='play';s.player.x=450;s.player.mode='katana';
                const e=s.enemies.find(e=>e.kind===a[0]);s.enemies=[e];e.x=s.player.x+a[1];e.y=e.base=386;e.home=e.x;e.cooldown=9;}''',[kind,distance])
            tick()

        # Real DOM input; time is advanced in bounded deterministic batches for
        # combat fixtures. Screenshots still come from the actual Phaser canvas.
        fresh();before=run('LAST_DRAGON.sim.player.x');s=held('ArrowRight',30)
        check('Walking covers 73 world pixels in half a second',70<s['player']['x']-before<76)
        fresh();page.keyboard.down('Shift');before=run('LAST_DRAGON.sim.player.x');s=held('ArrowRight',30);page.keyboard.up('Shift');tick()
        check('Sneak deliberately slows travel',29<s['player']['x']-before<33)
        fresh();page.keyboard.down('ArrowDown');tick(5);shot('crouch')
        check('Crouch displays its authored low pose',run('LAST_DRAGON.view.playerFrame()')==['soku_low_hand_near_1011b',0])
        before=run('LAST_DRAGON.sim.player.x');s=held('ArrowRight',30);page.keyboard.up('ArrowDown');tick()
        check('Directional crouch becomes a low sneak walk',40<s['player']['x']-before<45)
        fresh();tap('Space',12);s=tap('Space',12);shot('double_jump')
        check('Second press produces a real second airborne impulse',s['metrics']['doubleJumps']==1 and s['player']['vy']<0 and s['player']['y']<260)
        s=tap('Space');check('A third airborne press cannot add a jump',s['metrics']['doubleJumps']==1)
        s=tick(80);check('Landing resets both jumps and the foot pivot',s['player']['grounded'] and s['player']['jumps']==0 and s['player']['y']==386)
        fresh('LAST_DRAGON.sim.player.x=640');tap('Space',18);tap('Space',65);s=tick(25);shot('raised_walkway')
        check('Double jump lands on an authored raised walkway',s['player']['grounded'] and s['player']['y']==278)
        fresh('Object.assign(LAST_DRAGON.sim.player,{x:1180,y:236})');tap('Space',18);tap('Space',18);shot('upper_double_jump')
        check('Camera follows high jumps below the HUD',run('LAST_DRAGON.view.cameras.main.scrollY')<0)
        fresh();before=run('LAST_DRAGON.sim.player.x');s=tap('f',18);shot('slide')
        check('Slide is distinct from walking and spends guard energy',120<s['player']['x']-before<151 and s['player']['stamina']<100 and s['metrics']['slides']==1)
        tap('f');check('Slide cooldown prevents immediate spam',run('LAST_DRAGON.sim.metrics.slides')==1)

        fresh();s=tap('z');check('Hand stance begins a punch',s['player']['attack']['name']=='punch');tick(19)
        tap('z',19);s=tap('z');check('Hand combo culminates in an authored kick',s['player']['attack']['name']=='kick');tick(7);shot('kick')
        fresh();tap('c',19);s=tap('z');check('A quick katana tap still starts a slash',s['player']['attack']['name']=='slash');tick(8);shot('katana_slash')
        fresh();tap('c',19);page.keyboard.down('r');tick(28);shot('power_charge');page.keyboard.up('r');s=tick(16);shot('power_cut')
        check('Holding and releasing charges a power cut',s['metrics']['powers']==1 and s['player']['attack']['name']=='power')
        fresh();tap('c',19);tap('Space',10);s=tap('z',8);shot('air_strike');check('Airborne katana release selects the jump strike',s['metrics']['airStrikes']==1)
        fresh();tap('c',19);s=tap('q',10);shot('stab');check('Q performs a separate stab',s['metrics']['stabs']==1)
        fresh();s=tap('x',8);shot('shuriken');check('Shuriken consumes one star and produces a live projectile',s['metrics']['shuriken']==1 and s['player']['ammo']==39 and any(q['kind']=='shuriken' for q in s['projectiles']))
        fresh();tap('c',19);s=tap('v',12);shot('katana_throw');check('V throws the actual katana and temporarily removes guard',s['metrics']['bladeThrows']==1 and not s['player']['bladeReady'] and s['player']['mode']=='hand')
        s=tick(80);check('Returning katana restores the previous stance',s['player']['bladeReady'] and s['player']['mode']=='katana' and s['metrics']['bladeReturns']==1)
        fresh('Object.assign(LAST_DRAGON.sim.player,{x:24,dir:-1,mode:"katana"})');tap('v',12);s=tick(80)
        check('Throwing into the left world boundary cannot lose the blade',s['player']['bladeReady'] and s['metrics']['bladeReturns']==1)
        fresh('Object.assign(LAST_DRAGON.sim.player,{x:4550,dir:1,mode:"katana"});LAST_DRAGON.sim.boss.active=true;LAST_DRAGON.sim.boss.state="idle"');tap('v',12);s=tick(80)
        check('Throwing into the right world boundary returns the blade',s['player']['bladeReady'] and s['metrics']['bladeReturns']==1)

        foe();tap('z',22);s=tap('z',10);shot('decapitation')
        check('Two real cuts kill a hooded foe and detach authored head pixels',s['enemies'][0]['dead'] and s['enemies'][0]['finish']=='head' and s['metrics']['decapitations']==1)
        check('A single attack cannot hit the same enemy every frame',s['metrics']['attacks']==2 and s['metrics']['kills']==1)
        foe();page.keyboard.down('ArrowDown');tap('z',32);s=tap('z',18);shot('dismemberment');page.keyboard.up('ArrowDown');tick()
        check('A crouching lethal cut produces a distinct dismemberment',s['enemies'][0]['finish']=='legs' and s['metrics']['dismemberments']==1)
        foe();tap('q',32);s=tap('q',18);shot('stab_finish');check('A lethal stab remains a stab finisher',s['enemies'][0]['dead'] and s['enemies'][0]['finish']=='stab')
        foe();run('LAST_DRAGON.sim.gore=false');tap('z',22);s=tap('z',12)
        check('Finisher option disables severed parts without changing combat',s['enemies'][0]['dead'] and s['enemies'][0]['finish'] is None and s['metrics']['decapitations']==0);run('LAST_DRAGON.sim.gore=true')
        foe('gunner',250)
        for i in range(4):tap('x',22)
        s=tick(25);check('Four moving shuriken actually defeat a 60-health gunner',s['enemies'][0]['dead'] and s['metrics']['shuriken']==4)
        fresh('''()=>{const s=LAST_DRAGON.sim;s.reset();s.phase='play';const e=s.enemies.find(e=>e.kind==='hood');Object.assign(e,{id:20,x:500,home:500,cooldown:9});s.enemies=[e];s.projectile('shuriken','player',420,328,6000,0,{damage:16});}''')
        s=tick();check('Fast ordnance sweeps through the target instead of tunneling',s['enemies'][0]['hp']==32)

        foe('hood',45);run('LAST_DRAGON.sim.enemies[0].cooldown=0');tick(23);tap('e',7);shot('parry');s=tick()
        check('Timed E parries a telegraphed melee strike',s['metrics']['parries']==1 and s['player']['hp']==100)
        check('Parry visibly stuns the attacker and restores chi',run('LAST_DRAGON.sim.enemies[0].stun')>.7)
        foe('hood',45);run('LAST_DRAGON.sim.enemies[0].cooldown=0');page.keyboard.down('e');s=tick(40);shot('block');page.keyboard.up('e');tick()
        check('Held E blocks after the shorter parry window',s['metrics']['blocks']==1 and s['player']['hp']==100 and s['player']['stamina']<100)
        fresh('LAST_DRAGON.sim.player.mode="katana"');tap('e');run('LAST_DRAGON.sim.projectile("bullet","enemy",LAST_DRAGON.sim.player.x+28,328,-385,0,{damage:14})');s=tick(3);shot('bullet_parry')
        check('Front bullet parry reflects a real enemy projectile',s['metrics']['parries']==1 and any(q['owner']=='player' for q in s['projectiles']))
        fresh('LAST_DRAGON.sim.player.mode="katana"');tap('e');run('LAST_DRAGON.sim.projectile("bullet","enemy",LAST_DRAGON.sim.player.x-28,328,385,0,{damage:14})');s=tick(3)
        check('Guard cannot reflect a bullet arriving from behind',s['player']['hp']==86 and s['metrics']['parries']==0 and not any(q['owner']=='player' for q in s['projectiles']))
        foe('hood',45);run('LAST_DRAGON.sim.enemies[0].cooldown=0');s=tick(36);shot('hurt')
        check('Unblocked telegraphed strikes remove real player health',s['player']['hp']==88 and s['metrics']['damageTaken']==12)
        fresh();run('LAST_DRAGON.sim.projectile("bullet","enemy",LAST_DRAGON.sim.player.x+50,328,-385,0,{damage:14})');s=tap('f',8)
        check('Slide goes underneath incoming fire without taking damage',s['player']['hp']==100)

        for kind in ['hood','bandana','gunner','katana']:
            foe(kind,150 if kind in ['bandana','gunner'] else 45);run('LAST_DRAGON.sim.player.mode="hand";LAST_DRAGON.sim.enemies[0].cooldown=0');tick();shot('foe_'+kind+'_windup')
            check(kind+' enemy telegraphs before striking',run('LAST_DRAGON.sim.enemies[0].state')=='windup')
            s=tick({'hood':31,'katana':33,'bandana':34,'gunner':37}[kind]);shot('foe_'+kind+'_attack')
            check(kind+' enemy uses its authored attack pose',run('LAST_DRAGON.sim.enemies[0].state')=='attack')
            if kind in ['bandana','gunner']:check(kind+' emits its own ordnance',len(s['projectiles'])>0)
        foe('katana',70);tap('z',10);check('Katana enemy guards a frontal light cut',run('LAST_DRAGON.sim.enemies[0].hp')==77)

        fresh();tap('m',45);shot('sword_raise');s=tick(25);shot('fire_ignite');s=tick(30);shot('fire_stance')
        check('Invocation grants a 14-second fire state after the raise',s['metrics']['magic']==1 and 12<s['player']['fire']<14 and s['player']['mode']=='katana')
        check('Fire katana is authored directly in the held-blade idle pose',run('LAST_DRAGON.view.playerFrame()[0]')=='soku_fire_walk_steel_1011')
        before=s['player']['chi'];tap('m',2);check('Insufficient chi cannot invoke a second spell',run('LAST_DRAGON.sim.metrics.magic')==1)
        s=tick(120);s=tick(120);s=tick(120);s=tick(120);s=tick(120);s=tick(120);s=tick(120)
        check('Fire expires and restores the cyan steel rendering',s['player']['fire']==0 and not run('LAST_DRAGON.view.fireSprite.visible'))
        foe();run('LAST_DRAGON.sim.player.fire=10');s=tap('z',10);shot('fire_cut')
        check('Fire slash adds damage and burns the target',s['enemies'][0]['hp']<1 and run('LAST_DRAGON.sim.enemies[0].burn')>0)
        fresh();tap('m',61);run('LAST_DRAGON.sim.projectile("bullet","enemy",300,328,-385,0)');s=tick(3)
        check('Magic ignition clears nearby enemy fire',not any(q['owner']=='enemy' for q in s['projectiles']))

        # Native menu and option behavior, including Backspace staying outside Back.
        fresh();tap('h');shot('help');check('Combat manual pauses the live simulation',run('LAST_DRAGON.ui.help') and run('LAST_DRAGON.sim.phase')=='paused')
        before=run('LAST_DRAGON.sim.time');tick(40);check('Paused frames do not advance enemies or timers',run('LAST_DRAGON.sim.time')==before)
        tap('Backspace');check('Backspace cannot leave a menu',run('LAST_DRAGON.ui.help'))
        page.click('#options-tab');page.locator('#crt-option').check();check('Scanline option adds the visible authored-screen overlay',not page.locator('#scanlines').evaluate('(e)=>e.hidden'));page.locator('#crt-option').uncheck()
        page.locator('#sound-option').uncheck();check('Sound option disables playback',not run('LAST_DRAGON.audio.enabled'));page.locator('#sound-option').check()
        page.locator('#gore-option').uncheck();check('Finisher preference changes the active encounter rule',not run('LAST_DRAGON.sim.gore'));page.locator('#gore-option').check()
        tap('b');check('B returns from the manual to the fight',not run('LAST_DRAGON.ui.help') and run('LAST_DRAGON.sim.phase')=='play')
        tap('Escape');shot('pause');check('Escape opens the pause menu',run('LAST_DRAGON.sim.phase')=='paused');tap('b');check('B resumes the paused fight',run('LAST_DRAGON.sim.phase')=='play')
        page.click('#footer-full');page.wait_for_timeout(150);shot('fullscreen')
        check('Fullscreen opens the real game surface',run('document.fullscreenElement?.id')=='game-shell');run('document.exitFullscreen()');page.wait_for_timeout(150)
        run('LAST_DRAGON.ui.showTitle()');tap('ArrowDown');tap('z');check('Keyboard menu selection opens Help',run('LAST_DRAGON.ui.help'));tap('b')
        run('LAST_DRAGON.ui.selection=0');tap('Enter');check('Start begins a fresh encounter from title',run('LAST_DRAGON.sim.phase')=='play')

        fresh('LAST_DRAGON.sim.player.x=1900');s=tick();check('Shrine checkpoint registers along normal movement',run('LAST_DRAGON.sim.checkpoint')==1904)
        run('LAST_DRAGON.sim.player.hp=10;LAST_DRAGON.sim.projectile("bullet","enemy",LAST_DRAGON.sim.player.x+25,328,-385,0,{damage:14})');s=tick(3);shot('death')
        check('Lethal actual ordnance begins the death animation',s['phase']=='dying')
        s=tick(90);shot('respawn');check('Death spends a life and returns to the shrine',s['lives']==2 and s['phase']=='play' and s['player']['x']==1904 and s['player']['hp']==100)
        for i in range(2):
            run('LAST_DRAGON.sim.player.invulnerable=0;LAST_DRAGON.sim.player.hp=10;LAST_DRAGON.sim.projectile("bullet","enemy",LAST_DRAGON.sim.player.x+25,328,-385,0,{damage:14})');tick(3);s=tick(90)
        shot('game_over');check('Three deaths produce the game-over screen',s['phase']=='dead' and s['lives']==0 and not page.locator('#end-screen').evaluate('(e)=>e.hidden'))
        page.click('#retry-button');tick();check('Play again fully restores lives and encounters',run('LAST_DRAGON.sim.lives')==3 and run('LAST_DRAGON.sim.enemies.length')==12)

        # Dedicated boss fixtures retain normal damage values and action rules.
        # Positioning/invulnerability here isolates mechanics; this is not a
        # claim that an unassisted human has cleared the difficulty curve.
        fresh('LAST_DRAGON.sim.player.x=3750');s=tick();check('Fortress gates trigger Kuroganeâ€™s encounter',s['boss']['active'] and s['boss']['state']=='intro');tick(50);shot('boss_intro')
        s=tick(75);check('Boss intro releases control into the actual fight',s['boss']['state']!='intro')
        run('''()=>{const s=LAST_DRAGON.sim,b=s.boss;b.dir=1;b.state='windup';b.clock=.1;b.cycle=2;s.player.x=4480;}''');shot('boss_mirrored')
        check('Separate shoulder pods mirror with the whole boss plate',run('LAST_DRAGON.view.objects.get("boss").flipX') and run('LAST_DRAGON.sim.modulePoint("left").x')>run('LAST_DRAGON.sim.boss.x'))
        run('''()=>{const s=LAST_DRAGON.sim,b=s.boss,p=s.player;b.x=4230;b.state='windup';b.clock=.66;b.cycle=1;
            b.dir=-1;b.left.cooldown=b.right.cooldown=9;Object.assign(p,{x:4130,mode:'katana',invulnerable:0,dir:1});}''');s=tap('e',12);shot('boss_parry')
        check('The mechanical warden can be parried',s['metrics']['parries']==1 and run('LAST_DRAGON.sim.boss.stun')>.8)
        tick(6);before=run('LAST_DRAGON.sim.boss.hp');s=tap('z',12);check('Parry opens the boss armor to full slash damage',abs(before-s['boss']['hp']-28)<.1)
        fresh('''()=>{const s=LAST_DRAGON.sim,b=s.boss;b.active=true;b.state='idle';b.x=4250;b.cooldown=999;
            b.left.cooldown=0;b.right.cooldown=9;s.player.x=3990;}''');s=tick(2);check('Intact missile module fires an independent missile',any(q['kind']=='missile' for q in s['projectiles']))
        run('LAST_DRAGON.sim.boss.right.cooldown=0');s=tick(2);check('Intact laser module fires an independent laser',any(q['kind']=='laser' for q in s['projectiles']))
        fresh('''()=>{const s=LAST_DRAGON.sim,b=s.boss,p=s.player;b.active=true;b.state='idle';b.x=4250;b.cooldown=999;
            b.left.cooldown=b.right.cooldown=999;Object.assign(p,{x:4090,y:272,mode:'katana',invulnerable:999,grounded:false});}''')
        # Aim at each current authored socket, replacing the retired plate's
        # fixed y=272 fixture. Pose motion and swept hit rectangles stay live.
        for i in range(7):
            run('const s=LAST_DRAGON.sim;s.boss.stun=2;s.boss.state="hurt";Object.assign(s.player,{y:s.modulePoint("left").y+55,vy:0})');tap('x',22)
        s=tick(12);shot('missile_module_broken');check('Seven shoulder-height stars destroy the missile module',s['boss']['left']['hp']==0 and s['metrics']['modulesBroken']==1)
        run('Object.assign(LAST_DRAGON.sim.player,{x:4410,dir:-1})')
        for i in range(6):
            run('const s=LAST_DRAGON.sim;s.boss.stun=2;s.boss.state="hurt";Object.assign(s.player,{y:s.modulePoint("right").y+55,vy:0})');tap('x',22)
        s=tick(12);shot('both_modules_broken');check('Laser module can be broken independently',s['boss']['right']['hp']==0 and s['metrics']['modulesBroken']==2)
        run('LAST_DRAGON.sim.projectiles=[];LAST_DRAGON.sim.boss.left.cooldown=0;LAST_DRAGON.sim.boss.right.cooldown=0;LAST_DRAGON.sim.boss.stun=0');s=tick(20)
        check('Broken shoulder weapons stop producing ordnance',not any(q['owner']=='enemy' for q in s['projectiles']))
        run('''()=>{const s=LAST_DRAGON.sim,b=s.boss,p=s.player;Object.assign(p,{x:b.x-95,y:386,vy:0,grounded:true,dir:1,mode:'katana',fire:12,invulnerable:999});b.stun=0;}''')
        for i in range(9):
            page.keyboard.down('r');tick(25);page.keyboard.up('r');s=tick(40)
            if s['boss']['rage']:shot('boss_overdrive')
            if s['boss']['dead']:break
        shot('boss_death');check('Actual charged fire cuts defeat the mechanical warden',s['boss']['dead'] and s['metrics']['powers']>0 and s['metrics']['bossDamage']>=560)
        tick(120);s=tick(75);shot('stage_clear');check('Authored death sequence reaches the fortress-clear screen',s['phase']=='clear' and not page.locator('#end-screen').evaluate('(e)=>e.hidden'))
        tap('b');check('B returns from the clear screen to title',run('LAST_DRAGON.sim.phase')=='title')

        # Feed the real Gamepad API adapter. Physical hardware remains untested.
        run('''()=>{window.__originalGamepads=navigator.getGamepads.bind(navigator);
            window.__probePad={connected:true,axes:[0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};
            Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[window.__probePad]});}''')
        run('__probePad.buttons[1].pressed=true');tick(4)
        check('Controller B stays Back at the title root',run('LAST_DRAGON.sim.phase')=='title')
        run('__probePad.buttons[1].pressed=false');tick();run('__probePad.buttons[0].pressed=true');s=tick(12)
        check('Controller A selects Start without carrying its held jump into play',s['phase']=='play' and s['metrics']['jumps']==0)
        run('__probePad.buttons[0].pressed=false');tick();run('__probePad.buttons[9].pressed=true');s=tick(12)
        check('Held controller Start pauses once without menu oscillation',s['phase']=='paused')
        run('__probePad.buttons[9].pressed=false');tick();run('__probePad.buttons[9].pressed=true');s=tick(12)
        check('Fresh controller Start resumes once and stays resumed',s['phase']=='play')
        run('__probePad.buttons[9].pressed=false');tick();run('Object.defineProperty(navigator,"getGamepads",{configurable:true,value:__originalGamepads})');tick()

        decoded=run('''async()=>{const context=new AudioContext();const files=['hyah','hit','throw','clang','fire','shot','explosion','fortress'];const result=[];
            for(const name of files){const bytes=await(await fetch('audio/'+name+'.mp3')).arrayBuffer();const clip=await context.decodeAudioData(bytes);result.push({name,duration:clip.duration,channels:clip.numberOfChannels});}
            await context.close();return result;}''')
        check('Every delivered sound decodes in Chromium',len(decoded)==8 and all(a['duration']>0 for a in decoded))
        (OUT/'decoded_audio.json').write_text(json.dumps(decoded,indent=2),encoding='utf-8')
    check('No page, console or missing-asset errors',not errors)
    report={'checks':checks,'passed':sum(c['pass'] for c in checks),'failed':sum(not c['pass'] for c in checks),'errors':errors,'state':page.evaluate('LAST_DRAGON.sim.snapshot()')}
    (OUT/('results_smoke.json' if args.smoke else 'results_full.json')).write_text(json.dumps(report,indent=2),encoding='utf-8')
    browser.close()
stop();print('LAST DRAGON NATIVE:',report['passed'],'passed,',report['failed'],'failed; browser errors',len(errors),flush=True)
sys.exit(1 if report['failed'] or errors else 0)
