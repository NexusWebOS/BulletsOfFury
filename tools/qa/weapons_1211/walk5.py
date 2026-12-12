"""1211 focused checks: Freezer Ice Breath x every element, Maverick lances L1-5 (live vs Forge preview),
and that the real Forge/armory/loadout callers build their previews at the HELD level and variant."""
from playwright.sync_api import sync_playwright
from common import *
import os
errs=[];rows=[]
with sync_playwright() as pw:
    br,p,stop=boot(pw,errs)
    p.evaluate(shoot.SETUP,dict(state='PLAY',stage=1,pilot='axel',invuln=True))
    for f in ['fp.js','fp2.js']: p.evaluate(open(f).read())
    for elem in ([e for e in os.environ.get("W5_ELEMS","").split(",") if e] or [None,"fire","ice","lightning","wind","toxic","kinetic","chrome","water","dark"]):
        for lv in (1,3,5):
            L=p.evaluate('([e,l])=>FP.live("freezer",4,l,4,"icebreath",e?{elem:e,lv:1}:null)',[elem,lv])
            P=p.evaluate('([e,l])=>FP.prev("freezer",4,l,e,null,4)',[elem,lv])
            rows.append(('icebreath',elem,lv,L['s']==P['s'],L['s'][:90],(P['s'] or '')[:90]))
    for lv in range(1,6):
        L=p.evaluate('([l])=>FP.live("maverick",3,l,1,null,null)',[lv]); P=p.evaluate('([l])=>FP.prev("maverick",3,l,null,null,1)',[lv])
        rows.append(('mavlance',None,lv,L['s']==P['s'],L['s'][:90],(P['s'] or '')[:90]))
    # the callers: held level 3 / held ice breath must reach the preview objects they build
    callers=p.evaluate('''()=>{const o={};
      FP.reset('freezer',4,3,4);run.wvars[4]='icebreath';run.wlevels[4]=3;run.forgeElems={fire:1,toxic:1};
      o.heldLv=forgePreviewHeldLevel(4);o.heldVar=forgePreviewHeldVariant(4,'fire');
      const P=forgePreviewNew(4,'fire',forgePreviewHeldLevel(4));o.newObj={lv:P.lv,elemLv:P.elemLv,variant:P.variant};
      try{const F={esel:0,t:0,msgT:0};forgeRecipeDraw(F,4,['fire','toxic'],1/60,VW,VH,null);o.recipe={lv:F.preview.lv,elemLv:F.preview.elemLv,variant:F.preview.variant};}catch(e){o.recipe='E '+e.message}
      run.missileLevel=4;o.mslBay=forgeSlotKey(2);
      FP.reset('maverick',3,4,1);o.mavIcon=weaponIconKey(3,4);o.mavBay=forgeSlotKey(3);o.mavPick=weaponIconKey(3,4,{fixed:weaponPickupVariant(3)});
      const c=polishCollection().filter(x=>x.space!=null).map(x=>[x.space,x.name,x.key]);o.armorySpace=c;
      return o;}''')
    br.close(); stop()
bad=[r for r in rows if not r[3]]
for r in rows: print(r[0],r[1],r[2],'MATCH' if r[3] else 'MISMATCH', '' if r[3] else ('\n  L '+r[4]+'\n  P '+r[5]))
print('mismatches',len(bad),'of',len(rows))
print(json.dumps(callers,indent=0))
print([e for e in errs if '402' not in e][:8])
