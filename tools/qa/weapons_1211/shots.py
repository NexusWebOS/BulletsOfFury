from playwright.sync_api import sync_playwright
from common import *
errs=[]
OUT='.'
def step(p,n):
    for _ in range(3):
        r=p.evaluate(shoot.STEP,n)
        p.wait_for_timeout(300)
    return r
with sync_playwright() as pw:
    br,p,stop=boot(pw,errs)
    p.evaluate(shoot.SETUP,dict(state='PLAY',stage=1,pilot='axel',invuln=True))
    for f in ['fp.js','fp2.js']: p.evaluate(open(f).read())
    # A: pickups advertise vs grant (missiles at missileLevel 3)
    def pick_scene(pk,extra):
        p.evaluate('''([pk,extra])=>{FP.reset(pk,0,2,1);run.missileLevel=3;eval(extra);stagePlan=[];aiQueue=[];spawnClock=1e9;enemies=[];
          powerups=[];for(let w=0;w<8;w++)powerups.push({x:40+w*55,y:VH*.45,vy:0,t:0,kind:'weapon',wtype:w,wvar:weaponPickupVariant(w),w:18,h:18,bob:0});
          window.__qaTick=()=>{for(const q of powerups){q.vy=0;q.y=VH*.45;}};}''',[pk,extra])
        step(p,20)
    pick_scene('axel','')
    p.locator('#screen').screenshot(path='shots/A_pickups_axel_msl3.png')
    pick_scene('maverick','run.wlevels[3]=2')
    p.locator('#screen').screenshot(path='shots/B_pickups_maverick_lance_L3.png')
    p.evaluate('()=>{window.__qaTick=null;powerups=[];}')
    # C: Freezer ice breath + fire: live vs forge preview
    p.evaluate('''()=>{FP.reset('freezer',4,3,4);run.wvars[4]='icebreath';run.forge[4]={elem:'fire',lv:1};run.infusion={elem:'fire',lv:1,hits:0};forgeApply();stagePlan=[];spawnClock=1e9;
      window.PV=forgePreviewNew(4,'fire',3);PV.pilot='freezer';window.__qaTick=()=>{player.invuln=1e9;Input.keys&&0;pShoot();};}''')
    step(p,10)
    p.locator('#screen').screenshot(path='shots/C1_freezer_icebreath_fire_live.png')
    p.evaluate('''()=>{window.__qaTick=null;run.stage=4;run.pilot='freezer';for(let i=0;i<40;i++)forgePreviewTick(PV,260,300,1/60);window.__lg=[];const o1=pf27IceBreathDraw;pf27IceBreathDraw=function(f){const r=o1.apply(this,arguments);__lg.push(['pf27',flameIsIce(),r]);return r;};const fd=flameDraw;flameDraw=function(b){__lg.push(['fd',b._inf,flameIsIce(),run.wvars[4],ea11Element(b),b.kind]);return fd.apply(this,arguments);};ctx.setTransform(SS,0,0,SS,0,0);ctx.fillStyle='#080d18';ctx.fillRect(0,0,VW,VH);forgePreviewDraw(PV,20,20,VW-40,VH-40);pf27IceBreathDraw=o1;flameDraw=fd;}''')
    print('C2 PV',p.evaluate('()=>({lg:__lg.slice(0,6),bl:PV.bullets.map(b=>[b.kind,b._inf]),v:PV.variant,lv:PV.lv,elemLv:PV.elemLv,rdy:XART.rdy("ice_breath_0927")})'))
    p.locator('#screen').screenshot(path='shots/C2_freezer_icebreath_fire_forgepreview.png')
    # D: Fury Armory and E: Forge
    p.evaluate('()=>{window.__qaTick=null;armory=null;setState(GS.ARMORY);}'); step(p,30)
    p.locator('#screen').screenshot(path='shots/D_armory.png')
    r=p.evaluate('()=>{const c=polishCollection();return c.filter(x=>x.space!=null).map(x=>[x.space,x.name,x.key])}'); print('armory space rows',r)
    p.evaluate('()=>{FP.reset("axel",0,5,2);run.wlevels[0]=5;run.wlevel=5;run.forgeCombos=1;try{forgeStart(()=>setState(GS.TITLE));}catch(e){console.log(e)}}'); step(p,40)
    p.locator('#screen').screenshot(path='shots/E_forge.png')
    print(p.evaluate('()=>({st:state, forge:!!forge, F:forge&&{row:forge.row,sel:forge.sel,prev:forge.preview&&{lv:forge.preview.lv,w:forge.preview.w}}})'))
    br.close(); stop()
print([e for e in errs if 'supabase' not in e][:10])
