"""Stage 8 demonic Chronos palette (1210). Offline swap of the dracodia_chronos_1030 banks.
Non-rage banks: blue/cyan energy -> crimson, metal darkened and warmed toward black-iron.
Rage (red) banks + rage flame + red wave: red/orange -> violet purple.
Alpha untouched; value kept (gentle gain) so linework survives. Hit (white) banks are not rebuilt.
Reads only the 1030 sources, writes dracodia_chronos_1210/ (idempotent)."""
import colorsys, os, re, sys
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
force='--force' in sys.argv  # rewrite existing outputs (default: build only missing files)
os.makedirs(DST,exist_ok=True)
for f in ([] if [a for a in sys.argv[1:] if a!='--force'] or not force and os.path.isdir(DST) else sorted(os.listdir(SRC))):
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

# 1211 (second pass): every body/hammer/effect owner the Stage 8 Chronos copy draws gets a demon copy in ALL materials.
# Measured in Edge (tools/qa/s8_1211/discover_chronos.py): skystrike/idle draw draconus_cinematic_rage_1113 center_regular,
# armor/arsenal/spin/throw its center_chrome, side/rage three_way_hammer_1111, spin heavy_hammer_1111, throw whole_hammer_1110,
# arsenal boss_ship_forms_1111 + draconus_modular_1111, rage rage_palm_1110 drac_* and fx_red_*, and the Stage 5 rage rings/bar.
# Only the Stage-8 families are copied (corrupt-* hammers, draconus-* ship forms); the Stage-5 blue-* families are never drawn
# on Stage 8. Material rule by file name: *_red*, rage-only effects -> violet (the rage); everything else (regular, chrome,
# armour-transition arm0..7, plain bodies) -> the crimson/iron demon look. Hit / red_hit / gunhit white banks stay authored.
# The runtime (assets/stage8_chaos_1210.js S8C_FAMILIES) uses the SAME folder -> file-name rules; keep them in sync.
ROOT='assets/game/shared/combat'
def demon2(a):
    """1030's armour was blue-violet; these owners are magenta plate on silver. Cool hues -> plum-crimson, with the brightest
    pixels (energy lines/rims) kept lit as crimson; silver -> dark warm iron. Same value structure, so linework survives."""
    h,s,v=hsv(a);oh,os_,ov=h.copy(),s.copy(),v.copy()
    grey=s<=0.18;cool=(~grey)&(h>0.42)&(h<0.97);g=np.clip((v-0.62)/0.33,0,1)**1.5
    oh=np.where(cool,0.955+0.03*g,oh)%1;os_=np.where(cool,np.clip(s*(0.70+0.3*g),0,1),os_);ov=np.where(cool,v*(0.50+0.50*g),ov)
    oh=np.where(grey,0.03,oh);os_=np.where(grey,np.minimum(1,s+0.30*v),os_);ov=np.where(grey,v*0.68,ov)
    return oh,os_,ov
def violet(a):
    """Stage-5 presentation art: purple() with the warm band widened to catch the Stage-5 gold/yellow ring and bar highlights"""
    h,s,v=hsv(a);warm=((h<0.17)|(h>0.9))&(s>0.12)
    nh=np.where(warm,(0.79+((h+0.1)%1-0.1)*0.45)%1,h);blue=(h>0.42)&(h<0.75)&(s>0.18);nh=np.where(blue,0.77,nh)
    grey=s<=0.12;ns=np.where(grey,np.minimum(1,s+0.18*v),s);nh=np.where(grey,0.8,nh);nv=np.where(grey,v*0.78,v)
    return nh,ns,nv
HIT=re.compile(r'_(hit|gunhit)\.webp$')
FAMILIES={ # folder: file-name rule (mirrors S8C_FAMILIES in assets/stage8_chaos_1210.js). Only owner folders whose files are
 # actually registered in XART._src for the Stage 8 families are listed (front_hammer_1111, boss_hammer_frontal_1109c and
 # boss_strike_1109b are superseded at runtime; boss_animation_1109 keeps the 1210 rule: its red material only).
 'draconus_cinematic_rage_1113':r'.',
 'boss_animation_1109':r'_red\.webp$','dracodia_ball_1109':r'^corrupt-',
 'three_way_hammer_1111':r'^corrupt-','heavy_hammer_1111':r'^corrupt-','whole_hammer_1110':r'^corrupt-','boss_restore_1112':r'^corrupt-',
 'boss_ship_forms_1111':r'^(draconus-|icon-)','draconus_modular_1111':r'.','rage_palm_1110':r'^(drac_|fx_red_)'}
def rage_file(folder,f):
    if folder=='draconus_cinematic_rage_1113':return not re.search(r'_(regular|chrome)\.webp$',f)
    return '_red' in f or folder=='rage_palm_1110'
def convert(src,dst,fn):
    im=np.asarray(Image.open(src).convert('RGBA')).astype(float);h,s_,v=fn(im)
    out=np.concatenate([np.clip(rgb(h,s_,v)*255+0.5,0,255),im[...,3:]],-1).astype(np.uint8);out[...,3]=im[...,3].astype(np.uint8)
    o=Image.fromarray(out);assert o.size==Image.open(src).size
    o.save(dst,lossless=True,method=4) if dst.endswith('.webp') else o.save(dst,optimize=True)
only=[a for a in sys.argv[1:] if a!='--force']  # optional folder filter
for folder,rule in FAMILIES.items():
    if only and folder not in only:continue
    src=os.path.join(ROOT,folder);dst=os.path.join(DST,folder)
    if not os.path.isdir(src):print('skip (absent)',folder);continue
    os.makedirs(dst,exist_ok=True)
    for f in sorted(os.listdir(src)):
        if not f.endswith('.webp') or HIT.search(f) or not re.search(rule,f):continue
        if os.path.exists(os.path.join(dst,f)) and not force:continue  # deterministic; skip rewrites (no binary churn)
        r=rage_file(folder,f);convert(os.path.join(src,f),os.path.join(dst,f),purple if r else demon2)
        print(folder,f,'purple' if r else 'demon')
# Stage 5 rage presentation pulled onto Stage 8: hot rings and the rage HP bar (frame + fill) go violet (violet():
# purple() with the warm band widened so the gold ring/bar highlights also turn)
S5='assets/game/levels/stage_05/boss/chronos_rage_presentation_1026';os.makedirs(os.path.join(DST,'stage5'),exist_ok=True)
for f in ['small_rings.png','large_rings.png','rage_health_bar.png']:
    convert(os.path.join(S5,f),os.path.join(DST,'stage5',f),violet);print('stage5',f,'violet')
