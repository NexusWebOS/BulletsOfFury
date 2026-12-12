from playwright.sync_api import sync_playwright
from common import *
errs=[]
with sync_playwright() as pw:
    br,p,stop=boot(pw,errs)
    p.evaluate(shoot.SETUP,dict(state='PLAY',stage=1,pilot='axel',invuln=True))
    for f in ['fp.js','fp2.js']: p.evaluate(open(f).read())
    r=p.evaluate('''()=>{const sig=bs=>bs.map(b=>[b.kind||'?',Math.round((b.dmg||0)*100)/100,b.w|0,b.h|0,b.lv==null?'-':b.lv,b._cf114||''].join('|')).sort().join(';');
     const o={};
     for(const sp of [0,1,2,3,4])for(let lv=1;lv<=5;lv++){const P=forgePreviewNew(0,null,lv);P.space=sp;P.pilot='axel';let s=null;
       for(let i=0;i<120&&!s;i++){const n=P.fired;forgePreviewTick(P,260,300,1/60);if(P.fired>n)s=sig(P.bullets);} o['space'+sp+'|'+lv]=[s,P.err];}
     for(let ml=1;ml<=5;ml++){FP.reset('axel',0,1,1);run.missileLevel=ml;pBullets=[];try{autoFireMissiles();}catch(e){o['msl'+ml]='E'+e.message;continue}o['msl'+ml]=sig(pBullets);}
     o.shadowIcon=[iconBlit(document.createElement('canvas').getContext('2d'),'space_shadow_icon_1',10,10,30,true), iconBlit(document.createElement('canvas').getContext('2d'),'space_fusion_icon_1',10,10,30,true)];
     return o;}''')
    p.wait_for_timeout(3000)
    r['shadowIcon2']=p.evaluate("()=>[iconBlit(document.createElement('canvas').getContext('2d'),'space_shadow_icon_1',10,10,30,true), iconBlit(document.createElement('canvas').getContext('2d'),'space_fusion_icon_1',10,10,30,true)]")
    for k,v in r.items(): print(k, str(v)[:230])
    br.close(); stop()
