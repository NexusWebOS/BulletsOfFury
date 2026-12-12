from playwright.sync_api import sync_playwright
from common import *
errs=[]
FP=open('fp.js').read()
out={}
with sync_playwright() as pw:
    br,p,stop=boot(pw,errs)
    print(p.evaluate(shoot.SETUP,dict(state='PLAY',stage=1,pilot='axel',invuln=True)).get('ok'))
    p.evaluate(FP)
    for pk in ['axel','decker','maverick','freezer','juggernaut','yuri','lizzie','falva','cole']:
        for w in range(9):
            for lv in range(1,7):
                out[f'{pk}|{w}|{lv}']=p.evaluate('([a,b,c])=>FP.run(a,b,c,1)',[pk,w,lv])
    json.dump(out,open('walk.json','w'),indent=0)
    br.close(); stop()
print(len(out), errs[:10])
