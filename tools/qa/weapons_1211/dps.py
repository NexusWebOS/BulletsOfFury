"""Pinned-dummy DPS probe (1211). Holds fire for N simulated seconds against one huge-HP
enemy parked above the ship; reports damage per second per pilot/weapon/level.
usage: python dps.py [pilot ...]  (default maverick)"""
import sys, json, os
sys.path.insert(0, r"C:\Users\Mike\AppData\Local\Temp\claude\s\916897149117\scratchpad\weapons")
from playwright.sync_api import sync_playwright
from common import *
PROBE = r"""
([pk,w,lv,secs,variant])=>{
  try{ht27Stop();}catch(e){}
  coopOn=false;run.mode='arcade';run.pilot=pk;run.stage=1;run.spaceMode=false;
  pilotIndex=PILOTS.findIndex(p=>p.key===pk);PILOTMOD={...PILOTS[pilotIndex]};
  run.weapon=w;run.wlevel=lv;run.wlevels=WEAPONS.map(()=>lv);run.wvars=WEAPONS.map(()=>null);
  if(variant)run.wvars[w]=variant;
  run.missileLevel=0;run.forge={};run.forgeForms={};run.infusion=null;
  if(w===8){yuriLightningOrbUnlocked=true;}
  try{forgeApply();}catch(e){}
  special=null;boss=subBoss=null;bossActive=subBossActive=false;enemies=[];eBullets=[];pBullets=[];powerups=[];particles=[];
  stagePlan=[];spawnClock=9999;waveIdx=999;
  player.reset();player.dead=player.out=false;player.invuln=1e9;player.x=worldWidth()/2;player.y=VH-110;player.fireCd=0;
  const e=spawnEnemy('ash',player.x,player.y-170,{});const E=enemies[enemies.length-1]||e;
  const HP=1e7;E.hp=E.maxhp=HP;E._qaDummy=1;
  const ox=E.x,oy=E.y;
  const oh=Input.hold;Input.hold=function(s,a){return a==='fire'?true:oh.apply(this,arguments);};
  let n=Math.round(secs*60),err=null;window.__bofStepNow=window.__bofStepNow||performance.now();
  const lvSeen=new Set();
  for(let i=0;i<n;i++){
    E.x=ox;E.y=oy;E.vx=0;E.vy=0;E.dead=false;if(!enemies.includes(E))enemies.push(E);
    player.x=worldWidth()/2;player.y=VH-110;player.invuln=1e9;eBullets=[];
    try{window.__bofStepNow+=1000/60;loop(window.__bofStepNow);}catch(x){err=String(x.message||x);break;}
    lvSeen.add(run.wlevel);
  }
  Input.hold=oh;
  const dmg=HP-E.hp;
  enemies=enemies.filter(q=>q!==E);
  return {dps:Math.round(dmg/secs*10)/10, wl:[...lvSeen], held:heldVariant(w), err};
}
"""
if __name__=='__main__':
    pilots=sys.argv[1:] or ['maverick']
    errs=[];out={}
    with sync_playwright() as pw:
        br,p,stop=boot(pw,errs)
        p.evaluate(shoot.SETUP,dict(state='PLAY',stage=1,pilot=pilots[0],invuln=True))
        for pk in pilots:
            WS=[(0,None),(1,None),(3,None),(3,'laserbeam'),(4,None),(5,None),(6,None),(7,None)]
            if os.environ.get('DPS_W'): WS=[x for x in WS if str(x[0])+str(x[1] or '') in os.environ['DPS_W'].split(',')]
            for (w,v) in WS:
                row=[]
                for lv in range(1,6):
                    r=p.evaluate(PROBE,[pk,w,lv,8,v]); row.append(r['dps']); out[f'{pk}|{w}|{v}|{lv}']=r
                    if r['err']: print('ERR',pk,w,lv,r['err'])
                print(f"{pk:9} w{w} {str(v or ''):10} dps L1-5: {row}  wl:{r['wl']} held:{r['held']}")
        br.close(); stop()
    json.dump(out,open(os.path.join(os.path.dirname(__file__),'dps_%s.json'%'_'.join(pilots)),'w'),indent=0)
    print(errs[:5])
