"""Stage 8 demonic Chronos palette (1210). Offline swap of the dracodia_chronos_1030 banks.
Non-rage banks: blue/cyan energy -> crimson, metal darkened and warmed toward black-iron.
Rage (red) banks + rage flame + red wave: red/orange -> violet purple.
Alpha untouched; value kept (gentle gain) so linework survives. Hit (white) banks are not rebuilt.
Reads only the 1030 sources, writes dracodia_chronos_1210/ (idempotent)."""
import colorsys, os, sys
import numpy as np
from PIL import Image
SRC='assets/game/shared/combat/dracodia_chronos_1030'; DST='assets/game/shared/combat/dracodia_chronos_1210'
def hsv(a):
    r,g,b=[a[...,i]/255. for i in range(3)]
    mx=np.max(a[...,:3],-1)/255.;mn=np.min(a[...,:3],-1)/255.;d=mx-mn
    h=np.zeros_like(mx); m=d>1e-6
    rc=np.where(m,(mx-r)/np.where(m,d,1),0);gc=np.where(m,(mx-g)/np.where(m,d,1),0);bc=np.where(m,(mx-b)/np.where(m,d,1),0)
    h=np.where(r==mx,bc-gc,np.where(g==mx,2+rc-bc,4+gc-rc));h=(h/6)%1;h=np.where(m,h,0)
    s=np.where(mx>0,d/np.where(mx>0,mx,1),0);return h,s,mx
def rgb(h,s,v):
    i=np.floor(h*6).astype(int)%6;f=h*6-np.floor(h*6);p=v*(1-s);q=v*(1-f*s);t=v*(1-(1-f)*s)
    r=np.choose(i,[v,q,p,p,t,v]);g=np.choose(i,[t,v,v,q,p,p]);b=np.choose(i,[p,p,t,v,v,q]);return np.stack([r,g,b],-1)
def demon(a):
    h,s,v=hsv(a);out_h=h.copy();out_s=s.copy();out_v=v.copy()
    blue=(h>0.42)&(h<0.75)&(s>0.18)          # energy / armour blue -> crimson
    out_h=np.where(blue,(0.985+(h-0.55)*0.25)%1,out_h);out_s=np.where(blue,np.minimum(1,s*1.1),out_s)
    grey=s<=0.18                               # metal -> dark warm iron
    out_h=np.where(grey,0.0,out_h);out_s=np.where(grey,np.minimum(1,s+0.22*v),out_s);out_v=np.where(grey,v*0.72,out_v)
    return out_h,out_s,out_v
def purple(a):
    h,s,v=hsv(a);warm=((h<0.14)|(h>0.9))&(s>0.12)
    nh=np.where(warm,(0.79+((h+0.1)%1-0.1)*0.6)%1,h)
    blue=(h>0.42)&(h<0.75)&(s>0.18);nh=np.where(blue,0.77,nh)
    grey=s<=0.12;ns=np.where(grey,np.minimum(1,s+0.18*v),s);nh=np.where(grey,0.8,nh);nv=np.where(grey,v*0.78,v)
    return nh,ns,nv
os.makedirs(DST,exist_ok=True)
for f in sorted(os.listdir(SRC)):
    if not f.endswith('.webp') or f.endswith('_hit.webp') or f=='wave_purple.webp':continue  # already purple, kept authored
    im=np.asarray(Image.open(os.path.join(SRC,f)).convert('RGBA')).astype(float)
    rage=('_red' in f) or f.startswith('rage_flame') or f.startswith('rage_idle') or f=='wave_red.webp' or f=='charge.webp' or f=='gather.webp'
    h,s,v=(purple if rage else demon)(im)
    out=np.concatenate([np.clip(rgb(h,s,v)*255+0.5,0,255),im[...,3:]],-1).astype(np.uint8)
    out[...,3]=im[...,3].astype(np.uint8)
    before=len(np.unique(im[im[...,3]>0][:,:3].astype(np.uint8).view([('',np.uint8)]*3)))
    after=len(np.unique(out[out[...,3]>0][:,:3].view([('',np.uint8)]*3)))
    assert after>=before*0.5, (f,before,after)
    Image.fromarray(out).save(os.path.join(DST,f),lossless=True)
    print(f,'purple' if rage else 'demon',before,after)

# 1211: the Stage-8 rage also draws through three later owners' banks (draconus_cinematic_rage_1113 rage
# body/aura/bolts/ball/wave, boss_animation_1109 and dracodia_ball_1109 '_red' material). Purple copies go to
# dracodia_chronos_1210/<folder>/ and the runtime points those keys there ONLY while on Stage 8.
ROOT='assets/game/shared/combat'
for folder in ['draconus_cinematic_rage_1113','boss_animation_1109','dracodia_ball_1109']:
    src=os.path.join(ROOT,folder);dst=os.path.join(DST,folder);os.makedirs(dst,exist_ok=True)
    for f in sorted(os.listdir(src)):
        if not f.endswith('.webp') or f.endswith('_hit.webp'):continue
        if folder=='draconus_cinematic_rage_1113':
            if f.endswith('_regular.webp') or f.endswith('_chrome.webp'):continue
        elif not f.endswith('_red.webp'):continue
        im=np.asarray(Image.open(os.path.join(src,f)).convert('RGBA')).astype(float)
        h,s_,v=purple(im)
        out=np.concatenate([np.clip(rgb(h,s_,v)*255+0.5,0,255),im[...,3:]],-1).astype(np.uint8);out[...,3]=im[...,3].astype(np.uint8)
        Image.fromarray(out).save(os.path.join(dst,f),lossless=True)
        print(folder,f,'purple')
