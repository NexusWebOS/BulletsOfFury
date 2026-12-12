from playwright.sync_api import sync_playwright
from common import *
errs=[]
with sync_playwright() as pw:
    br,p,stop=boot(pw,errs)
    p.evaluate(shoot.SETUP,dict(state='PLAY',stage=4,pilot='freezer',invuln=True))
    for f in ['fp.js','fp2.js']: p.evaluate(open(f).read())
    p.evaluate("()=>{for(const a of PT11_ART.fire_spray)XART.rdy(a.key);XART.rdy('ice_breath_0927');}")
    for i in range(10): p.evaluate(shoot.STEP,5); p.wait_for_timeout(300)
    p.evaluate('''()=>{FP.reset('freezer',4,3,4);run.wvars[4]='icebreath';run.forge[4]={elem:'fire',lv:1};run.infusion={elem:'fire',lv:1,hits:0};forgeApply();stagePlan=[];spawnClock=1e9;window.__qaTick=()=>{player.invuln=1e9;pShoot();};}''')
    for i in range(3): p.evaluate(shoot.STEP,4); p.wait_for_timeout(200)
    print(p.evaluate("()=>({rdy:PT11_ART.fire_spray.every(a=>XART.rdy(a.key)),fl:pBullets.filter(b=>b.kind==='flame').map(b=>[b._inf,!!pt11FireGeometry(b),b.dmg]),ice:flameIsIce()})"))
    p.locator('#screen').screenshot(path='shots/C1b_freezer_icebreath_fire_live_artwarm.png')
    br.close(); stop()
