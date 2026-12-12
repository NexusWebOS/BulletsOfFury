from playwright.sync_api import sync_playwright
from common import *
errs=[]
res={}
with sync_playwright() as pw:
    br,p,stop=boot(pw,errs)
    p.evaluate(shoot.SETUP,dict(state='PLAY',stage=1,pilot='axel',invuln=True))
    for f in ['fp.js','fp2.js','fp3.js']: p.evaluate(open(f).read())
    for pk in ['axel','maverick','freezer','yuri','cole']:
        for w in range(9):
            res[f'{pk}|{w}|s1']=p.evaluate('([a,b])=>FP.pick(a,b,1,7,false)',[pk,w])
    for pk in ['freezer']:
        for w in (4,5): res[f'{pk}|{w}|s4']=p.evaluate('([a,b])=>FP.pick(a,b,4,6,false)',[pk,w])
    for w in range(5): res[f'axel|space{w}']=p.evaluate('([a,b])=>FP.pick(a,b,5,7,true)',['axel',w])
    json.dump(res,open('walk3.json','w'),indent=0)
    br.close(); stop()
for k,v in res.items():
    print(k)
    for i,s in enumerate(v): print('   ',i+1,s)
