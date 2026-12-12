from playwright.sync_api import sync_playwright
from common import *
import hashlib
errs=[]
JS_KEYS='''()=>{const K=[];const fams=['mg','spread','missile','laser','firewall','iceorb','lasermist','chaingun','lightningorb','maverick_laser','icebreath','fireorb','thermoshock'];
for(const f of fams)for(let l=1;l<=5;l++)K.push('micon_'+f+'_'+l);
for(let l=1;l<=5;l++)K.push('micon_firewhip_0919_'+l);
for(let w=0;w<5;w++)for(let l=1;l<=5;l++)K.push(spaceWeaponIconFor(w,l));
for(const f of ['mg','spread','missile','laser','firewall','iceorb','lasermist'])for(let l=1;l<=5;l++)K.push('pw_'+f+'_'+l);
const fb=[];for(const e of Object.keys(INFUSIONS))for(const w of FORGE_WEAPONS)for(let l=1;l<=5;l++)fb.push(forgeBadgeKey(e,w,l));
return {K, fb:[...new Set(fb)], iconBlitSrc:String(iconBlit).slice(0,200)};}'''
DRAW='''(keys)=>{const c=document.createElement('canvas');c.width=64;c.height=64;const g=c.getContext('2d');const o={};
for(const k of keys){g.clearRect(0,0,64,64);let r=null;try{r=iconBlit(g,k,32,32,48,true);}catch(e){r='E'+e.message}
 let px=0,h=0;if(r&&typeof r==='number'){const d=g.getImageData(0,0,64,64).data;for(let i=3;i<d.length;i+=4){if(d[i]>20){px++;h=(h*31+d[i-3]*7+d[i-2]*3+d[i-1]+i)|0;}}}
 o[k]={r:typeof r==='number'?1:r,px,h};}
return o;}'''
with sync_playwright() as pw:
    br,p,stop=boot(pw,errs)
    p.evaluate(shoot.SETUP,dict(state='PLAY',stage=1,pilot='axel',invuln=True))
    info=p.evaluate(JS_KEYS)
    keys=info['K']+info['fb']
    for i in range(6):
        res=p.evaluate(DRAW,keys); p.wait_for_timeout(1500)
    res=p.evaluate(DRAW,keys)
    json.dump(dict(info=info,res=res),open('icons.json','w'),indent=0)
    br.close(); stop()
miss=[k for k in keys if res[k]['r']!=1 or res[k]['px']<20]
print('missing/blank:',len(miss)); print(miss[:200])
from collections import defaultdict
byh=defaultdict(list)
for k in keys:
    if res[k]['r']==1 and res[k]['px']>=20: byh[res[k]['h']].append(k)
print('DUPLICATE ART GROUPS:')
for h,v in byh.items():
    if len(v)>1: print(v)
print(errs[:5])
