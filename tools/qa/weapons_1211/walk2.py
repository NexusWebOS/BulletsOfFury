from playwright.sync_api import sync_playwright
from common import *
errs=[]
out={}
with sync_playwright() as pw:
    br,p,stop=boot(pw,errs)
    p.evaluate(shoot.SETUP,dict(state='PLAY',stage=1,pilot='axel',invuln=True))
    p.evaluate(open('fp.js').read()); p.evaluate(open('fp2.js').read())
    rows=[]
    for pk in ['axel','decker','maverick','freezer','juggernaut','yuri','lizzie','falva','cole']:
        for w in [0,1,3,4,5,6,7,8]:
            if w==8 and pk!='yuri': continue
            for lv in range(1,6):
                L=p.evaluate('([a,b,c])=>FP.live(a,b,c,1)',[pk,w,lv]); P=p.evaluate('([a,b,c])=>FP.prev(a,b,c,null,null,1)',[pk,w,lv])
                rows.append(dict(pk=pk,w=w,lv=lv,live=L,prev=P,match=L['s']==P['s']))
    # freezer variants at stage 4
    for (w,wv,elem) in [(5,'fireice',None),(5,'fireice','ice'),(5,'fireice','fire'),(5,'fireorb',None),(4,'icebreath',None),(4,'icebreath','fire'),(4,'icebreath','ice')]:
        for lv in (1,3,5):
            L=p.evaluate('([a,b,c,d,e])=>FP.live(a,b,c,4,d,e)',['freezer',w,lv,wv,{'elem':elem,'lv':1} if elem else None])
            P=p.evaluate('([a,b,c,d])=>FP.prev(a,b,c,d,null,4)',['freezer',w,lv,elem])
            P2=p.evaluate('([a,b,c,d,v])=>FP.prev(a,b,c,d,v,4)',['freezer',w,lv,elem,wv])
            rows.append(dict(pk='freezer-s4',w=w,lv=lv,wv=wv,elem=elem,live=L,prev=P,prevVariant=P2,match=L['s']==P['s'],matchV=L['s']==P2['s']))
    # maverick laserbeam variant
    for lv in (1,3,5):
        L=p.evaluate('([c])=>FP.live("maverick",3,c,1,"laserbeam")',[lv]);P=p.evaluate('([c])=>FP.prev("maverick",3,c,null,"laserbeam",1)',[lv])
        rows.append(dict(pk='maverick-beam',w=3,lv=lv,live=L,prev=P,match=L['s']==P['s']))
    json.dump(rows,open('walk2.json','w'),indent=0)
    br.close(); stop()
bad=[r for r in rows if not r['match']]
print(len(rows),'mismatches',len(bad))
for r in bad: print(r['pk'],r['w'],r['lv'],r.get('wv'),r.get('elem'),'\n  LIVE',r['live']['s'][:200],r['live']['held'],'\n  PREV',(r['prev']['s'] or '')[:200],r['prev']['err'], ('\n  PREV+variant match=%s'%r.get('matchV')) if 'matchV' in r else '')
