"""Bake Chronos's modular dash, depth spin, and ship ordnance sheets."""
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageChops


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / '_ART_SOURCES/chronos_unfold_1205'
OUT = ROOT / 'assets/game/shared/combat/chronos_arsenal_1205'
NEAREST = Image.Resampling.NEAREST
ANGLES = range(0, 360, 15)
GUN_AIMS = tuple(range(29,62,4))


def emit(name, frames, pivot, cols):
    w, h = frames[0].size
    assert w % 2 == h % 2 == 0
    sheet = Image.new('RGBA', (cols*w, math.ceil(len(frames)/cols)*h))
    for i, frame in enumerate(frames):
        assert frame.size == (w,h) and frame.getbbox(), (name, i)
        sheet.paste(frame, (i%cols*w, i//cols*h))
    path = OUT / f'{name}.webp'
    sheet.save(path, lossless=True, exact=True)
    return dict(path=path.relative_to(ROOT).as_posix(), w=w, h=h, count=len(frames), cols=cols,
                pivot=pivot, pixelSnap=True)


def clean(frame, threshold):
    a = np.array(frame)
    a[a[:,:,3] < threshold] = 0
    return Image.fromarray(a)


def stamp(frame, size, anchor, position):
    out = Image.new('RGBA', size)
    out.alpha_composite(frame, (position[0]-anchor[0], position[1]-anchor[1]))
    return out


def scaled(frame, k):
    return frame.resize(tuple(max(1,round(v*k)) for v in frame.size), NEAREST)


def alpha_spans(frame):
    alpha = np.array(frame.getchannel('A')) > 96
    return [np.flatnonzero(np.diff(np.r_[False, row, False])).tolist() for row in alpha]


def rows(path, cols, n):
    image = Image.open(path).convert('RGBA')
    w,h = image.width//cols, image.height//n
    return [image.crop((x*w,y*h,(x+1)*w,(y+1)*h)) for y in range(n) for x in range(cols)]


art = {}


def hp_flash(cel):
    white = Image.new('RGBA',cel.size,'white')
    white.putalpha(cel.getchannel('A'))
    return white


def turned_point(point, degrees):
    x,y=point
    a=math.radians(degrees)
    return (round(x*math.cos(a)+y*math.sin(a)),round(-x*math.sin(a)+y*math.cos(a)))


def compact(name, frames, pivot, cols, masks=False):
    bounds=[frame.getbbox() for frame in frames]
    left=min(box[0] for box in bounds)
    top=min(box[1] for box in bounds)
    right=max(box[2] for box in bounds)
    bottom=max(box[3] for box in bounds)
    box=(left,top,right+(right-left)%2,bottom+(bottom-top)%2)
    cropped=[frame.crop(box) for frame in frames]
    bank=emit(name,cropped,(pivot[0]-left,pivot[1]-top),cols)
    if masks:
        bank['spans']=[alpha_spans(frame) for frame in cropped]
    return bank


def mirror(frame, pivot):
    return stamp(frame.transpose(Image.Transpose.FLIP_LEFT_RIGHT),frame.size,(pivot[0]-1,pivot[1]),pivot)


def split_gauntlets(cel, cuts, tile=(0,0)):
    """Isolate the approved hands and leave the original cuff pixels underneath."""
    x,y=tile
    alpha=cel.getchannel('A')
    moving=[]
    removed=Image.new('L',cel.size)
    for points,(wx,wy),radius in cuts:
        wrist=(wx-x,wy-y)
        mask=Image.new('L',cel.size)
        ImageDraw.Draw(mask).polygon([(a-x,b-y) for a,b in points],fill=255)
        glove=cel.copy()
        glove.putalpha(ImageChops.darker(alpha,mask))
        # Overlap just the cuff at the hinge. Fingers are removed from the body.
        a,b=wrist
        ImageDraw.Draw(mask).ellipse((a-radius,b-radius,a+radius,b+radius),fill=0)
        removed=ImageChops.lighter(removed,mask)
        moving.append((glove,wrist))
    body=cel.copy()
    body.putalpha(ImageChops.subtract(alpha,removed))
    return body,moving


def articulated_glove(glove,mount,wrist,delta):
    """Bake a rigid moving hand with a short, pinned cuff at the armor seam."""
    if not delta:
        return glove
    gx,gy=mount
    wx,wy=wrist
    a=math.radians(delta)
    c,s=math.cos(a),math.sin(a)
    dx,dy=wx-gx,wy-gy
    moved_x,moved_y=c*dx+s*dy-dx,-s*dx+c*dy-dy
    correction_x,correction_y=c*moved_x-s*moved_y,s*moved_x+c*moved_y
    left,top,right,bottom=glove.getbbox()
    pad=18
    left,top=max(0,left-pad),max(0,top-pad)
    right,bottom=min(glove.width,right+pad),min(glove.height,bottom+pad)
    y,x=np.indices((bottom-top,right-left))
    x,y=x+left-gx,y+top-gy
    base_x,base_y=gx+c*x-s*y,gy+s*x+c*y
    sx,sy=base_x,base_y
    # Invert the cuff's small displacement. All the knuckle pixels outside
    # this radius follow the gun without warping or sliding at the grip.
    for _ in range(4):
        u=np.clip(1-np.hypot(sx-wx,sy-wy)/8,0,1)
        weight=u*u*(3-2*u)
        sx,sy=base_x+correction_x*weight,base_y+correction_y*weight
    sx,sy=np.rint(sx).astype(int),np.rint(sy).astype(int)
    valid=(sx>=0)&(sx<glove.width)&(sy>=0)&(sy<glove.height)
    patch=np.zeros((*sx.shape,4),dtype=np.uint8)
    patch[valid]=np.asarray(glove)[sy[valid],sx[valid]]
    frame=Image.new('RGBA',glove.size)
    frame.paste(Image.fromarray(patch),(left,top))
    return frame


def dash_gauntlets(group,prepared,pivot):
    support,grip,combined=[],[],[]
    offsets=[]
    for hands,mount,rest,angles in prepared:
        offsets.append(len(support))
        for angle in angles:
            back,front=[articulated_glove(cel,mount,wrist,angle-rest) for cel,wrist in hands]
            joined=back.copy()
            joined.alpha_composite(front)
            support.append(back)
            grip.append(front)
            combined.append(hp_flash(joined))
    def both_sides(right):
        return [mirror(frame,pivot) for frame in right]+right
    art[group+'_support']=compact(group+'_support',both_sides(support),pivot,12)
    art[group+'_grip']=compact(group+'_grip',both_sides(grip),pivot,12)
    art[group+'_hands_hit']=compact(group+'_hands_hit',both_sides(combined),pivot,12,masks=True)
    art[group+'_body']['handOffsets']=offsets+[n+len(support) for n in offsets]


def bend_shin(body, degrees):
    if not degrees:
        return body
    pixels=np.array(body)
    # Keep the armored knee anchored. The bend blends in along the greave;
    # all armor above it and the curled far leg keep their master pixels.
    left,top,knee_x,knee_y=610,794,760,814
    y,x=np.indices((body.height-top,body.width-left))
    x+=left
    y+=top
    u=np.clip((y-top)/105,0,1)
    a=math.radians(degrees)*u*u*(3-2*u)
    dx,dy=x-knee_x,y-knee_y
    sx=np.rint(knee_x+np.cos(a)*dx-np.sin(a)*dy).astype(int)
    sy=np.rint(knee_y+np.sin(a)*dx+np.cos(a)*dy).astype(int)
    valid=(sx>=left)&(sx<body.width)&(sy>=top)&(sy<body.height)
    bend=np.zeros_like(pixels[top:,left:])
    bend[valid]=pixels[sy[valid],sx[valid]]
    pixels[top:,left:]=bend
    return Image.fromarray(pixels)


def dash_body():
    body=clean(Image.open(SOURCE/'rigid-dash-body-1206.png').convert('RGBA'),96)
    body,gauntlets=split_gauntlets(body,(
        (((270,488),(281,471),(311,463),(338,472),(357,493),(365,517),(361,556),(345,582),
          (313,594),(289,580),(273,555)),(307,477),26),
        (((358,502),(378,481),(420,469),(457,485),(475,509),(480,553),(466,584),(443,608),
          (405,611),(376,591),(360,565)),(464,544),29),
    ))
    size,pivot,k=(372,282),(186,99),.166
    chest=(565,273)
    anchor=tuple(round(n*k) for n in chest)
    mount=tuple(round(n*k)-a for n,a in zip((398,545),anchor))
    # Gather the near leg, lean into thrust, then open the stance. The follow-
    # through cells move the shin only, keeping the firing grip completely still.
    entry=((-13,6),(-12,9),(-10,12),(-7,13),(-4,12),(-1,9),(2,6),(2,3),(0,0))
    poses=entry+((0,-2),(0,-4),(0,-6))

    frames=[stamp(scaled(bend_shin(body,bend),k),size,anchor,pivot)
            .rotate(lean,resample=NEAREST,center=pivot) for lean,bend in poses]
    frames=[mirror(frame,pivot) for frame in frames]+frames
    for frame in frames:
        l,t,r,b=frame.getbbox()
        assert 0<l<r<size[0] and 0<t<b<size[1], frame.getbbox()
    right=[turned_point(mount,lean) for lean,_ in poses]
    art['strike_hover_body']=emit('strike_hover_body',frames,pivot,6)
    art['strike_hover_body'].update(poses=len(poses),held=len(entry)-1,mounts=[(-x,y) for x,y in right]+right,
                                    spans=[alpha_spans(frame) for frame in frames])
    art['strike_hover_body_hit']=emit('strike_hover_body_hit',[hp_flash(frame) for frame in frames],pivot,6)
    def local(point,lean):
        offset=tuple(round(n*k)-a for n,a in zip(point,anchor))
        x,y=turned_point(offset,lean)
        return (pivot[0]+x,pivot[1]+y)

    hands=[(stamp(scaled(cel,k),size,anchor,pivot),wrist) for cel,wrist in gauntlets]
    prepared=[]
    for (lean,_),(hx,hy) in zip(poses,right):
        aligned=[(cel.rotate(lean,resample=NEAREST,center=pivot),local(wrist,lean)) for cel,wrist in hands]
        prepared.append((aligned,(pivot[0]+hx,pivot[1]+hy),45+lean,GUN_AIMS))
    dash_gauntlets('strike_hover',prepared,pivot)


def dash_launch_body():
    image=Image.open(SOURCE/'dash-key-poses-1206.png').convert('RGBA')
    width,height=image.width//2,image.height//2
    size,pivot,k=(372,282),(186,99),.365
    # Coordinates on the source sheet: reactor, receiver mount, the two cuffs
    # and glove contours, and the reactor offset from the live body root.
    keys=(
        ((322,236),(322,350),(0,24),8,(
            (((267,329),(280,317),(302,318),(317,329),(325,347),(316,367),(293,375),(274,359)),(275,329),14),
            (((327,322),(351,318),(368,332),(374,348),(365,364),(348,373),(330,369),(322,353)),(366,332),14))),
        ((922,266),(827,337),(-5,29),33,(
            (((777,320),(784,305),(798,303),(813,308),(820,321),(818,346),(806,356),(788,348),(779,334)),(795,309),14),
            (((815,313),(839,312),(858,322),(870,339),(860,356),(845,367),(825,366),(815,353)),(858,338),15))),
        ((302,835),(211,881),(-7,17),39,(
            (((144,870),(150,855),(165,843),(182,849),(196,861),(198,887),(184,901),(164,902),(150,889)),(164,850),14),
            (((198,857),(218,853),(237,864),(248,882),(234,901),(216,907),(197,902),(188,885)),(237,882),15))),
        ((918,824),(821,871),(-3,15),45,(
            (((762,865),(770,849),(782,840),(800,845),(814,858),(812,879),(798,893),(779,890),(765,878)),(781,846),14),
            (((808,847),(830,845),(850,857),(859,874),(846,894),(825,902),(807,890),(799,873)),(849,874),15))),
    )
    bodies,mounts,prepared=[],[],[]
    for i,(core,mount,shift,rest,cuts) in enumerate(keys):
        x,y=(i%2)*width,(i//2)*height
        cel=clean(image.crop((x,y,x+width,y+height)),96)
        body,gauntlets=split_gauntlets(cel,cuts,(x,y))
        core_x,core_y=core
        anchor=(round((core_x-x)*k),round((core_y-y)*k))
        at=(pivot[0]+shift[0],pivot[1]+shift[1])
        def local(point):
            return tuple(round(n*k)-a+b for n,a,b in zip(point,anchor,at))

        bodies.append(stamp(scaled(body,k),size,anchor,at))
        hx,hy=local((mount[0]-x,mount[1]-y))
        mounts.append((hx-pivot[0],hy-pivot[1]))
        hands=[(stamp(scaled(glove,k),size,anchor,at),local(wrist)) for glove,wrist in gauntlets]
        prepared.append((hands,(hx,hy),rest,(8,) if i==0 else GUN_AIMS))

    frames=[mirror(frame,pivot) for frame in bodies]+bodies
    for frame in frames:
        l,t,r,b=frame.getbbox()
        assert 0<l<r<size[0] and 0<t<b<size[1],frame.getbbox()
    art['strike_launch_body']=compact('strike_launch_body',frames,pivot,4,masks=True)
    art['strike_launch_body'].update(poses=len(keys),mounts=[(-x,y) for x,y in mounts]+mounts)
    art['strike_launch_body_hit']=compact('strike_launch_body_hit',[hp_flash(frame) for frame in frames],pivot,4)
    dash_gauntlets('strike_launch',prepared,pivot)


def dash_gun(source):
    # Use the complete canonical receiver and barrel in every rotor phase.
    # Each angle is baked by turning the whole gun around one physical grip.
    size,pivot=(158,158),(79,79)
    donor=source['gun48']
    phases=[stamp(clean(frame,96),size,donor['pivot'],pivot) for frame in atlas_cells(donor,0,36)[::6]]
    common=phases[0].getchannel('A')
    for cel in phases[1:]:
        cel.putalpha(common)

    angles=[sign*degrees for sign in (-1,1) for degrees in GUN_AIMS]
    frames=[cel.rotate(a,resample=NEAREST,center=pivot) for a in angles for cel in phases]
    bases=frames[::len(phases)]
    bore=donor['bore']
    art['strike_hover_gun']=emit('strike_hover_gun',frames,pivot,12)
    art['strike_hover_gun'].update(phases=len(phases),angles=angles,aimSteps=len(GUN_AIMS),
        muzzles=[turned_point((0,bore),a) for a in angles],spans=[alpha_spans(frame) for frame in bases])
    art['strike_hover_gun_hit']=emit('strike_hover_gun_hit',[hp_flash(frame) for frame in bases],pivot,9)
    # Shallow approach angles keep the same rigid weapon on the loaded hands
    # as it lifts away from the standing pose, before the live aim bank takes over.
    angles=(-8,8)
    frames=[cel.rotate(a,resample=NEAREST,center=pivot) for a in angles for cel in phases]
    bases=frames[::len(phases)]
    art['strike_launch_gun']=compact('strike_launch_gun',frames,pivot,6)
    art['strike_launch_gun'].update(phases=len(phases),angles=angles,muzzles=[turned_point((0,bore),a) for a in angles])
    art['strike_launch_gun_hit']=compact('strike_launch_gun_hit',[hp_flash(frame) for frame in bases],pivot,2,masks=True)

cells = [clean(x,24) for x in rows(SOURCE/'strike-ordnance-1206.png',4,3)]
objects = [a.crop(a.getbbox()) for a in cells]
missile = scaled(objects[0],.142)
jets = [scaled(p,.094) for p in objects[2:4]]
center = (49,49)
motors = []
for flame in jets:
    plate = stamp(flame,(98,98),(flame.width//2,flame.height-2),(49,49-missile.height//2+2))
    plate.alpha_composite(missile,(49-missile.width//2,49-missile.height//2))
    motors.append(plate)
art['strike_missile'] = emit('strike_missile',
                            [a.rotate(angle,resample=NEAREST,center=center) for angle in ANGLES for a in motors],center,8)
art['strike_missile']['angles'] = len(ANGLES)

orb = scaled(objects[1],.148)
body = stamp(orb,(40,40),(orb.width//2,orb.height//2),(20,20))
orb_frames = []
for u in (.67,.87,1.10,.92):
    a=np.array(body)
    rgb=a[:,:,:3].astype(float)
    r,g,b=np.moveaxis(rgb,-1,0)
    mask=(g-r>27)&(b-r>16)&(a[:,:,3]>80)
    a[:,:,:3][mask]=np.rint((rgb[mask]*u).clip(0,255)).astype(np.uint8)
    orb_frames.append(Image.fromarray(a))
art['strike_bomb'] = emit('strike_bomb',orb_frames,(20,20),4)


def effects(name, group, size, scale, anchors=None):
    pivot=(size//2,size//2)
    frames=[]
    for i, source in enumerate(group):
        cel=scaled(source,scale)
        anchor=tuple(round(p*scale) for p in anchors[i]) if anchors else (cel.width//2,cel.height//2)
        frames.append(stamp(cel,(size,size),anchor,pivot))
    art[name]=emit(name,frames,pivot,4)


effects('strike_ignition',objects[4:8],58,.235,[(20,20),(42,39),(98,68),(65,31)])
effects('strike_plasma_burst',objects[8:12],120,.35)
effects('strike_intercept',objects[8:12],62,.17)


def read_art(file):
    text=(ROOT/'assets'/file).read_text()
    return json.JSONDecoder().raw_decode(text.split('=',1)[1].lstrip())[0]


def atlas_cells(bank,start,count):
    with Image.open(ROOT/bank['path']) as sheet:
        w,h,cols=bank['w'],bank['h'],bank['cols']
        return [sheet.crop((i%cols*w,i//cols*h,(i%cols+1)*w,(i//cols+1)*h)).convert('RGBA')
                for i in range(start,start+count)]


def aim_effects():
    source=read_art('chronos_arsenal_art_1205.js')
    aims=art['strike_hover_gun']['angles']
    for out,base,start,n,size,pivot in (
        ('strike_aim_muzzle','rotary_muzzle',48,8,(228,228),(114,114)),
        ('strike_aim_tracer','rotary_round',24,4,(64,64),(32,32)),
        ('strike_aim_warning','rotary_warning',6,1,(370,224),(185,22)),
    ):
        bank=source[base]
        frames=[]
        for index in ([6,19,32] if n==1 else [start]):
            cels=[stamp(c,size,bank['pivot'],pivot) for c in atlas_cells(bank,index,n)]
            frames.extend(f.rotate(a,resample=NEAREST,center=pivot) for a in aims for f in cels)
        art[out]=compact(out,frames,pivot,12)


def depth_spin():
    source=read_art('chronos_rotary_art_1206.js')['rotary_actor']
    cels=[atlas_cells(source,i*source['lights']+1,1)[0] for i in range(16)]
    scales=(1,.89,.77,.66,.55)
    pivot=tuple(source['pivot'])
    size=(source['w'],source['h'])
    body, sockets = [], []
    for k in scales:
        anchor=tuple(round(n*k) for n in pivot)
        for cel,port in zip(cels,source['muzzles']):
            frame=stamp(scaled(cel,k),size,anchor,pivot)
            if k<1:
                rgba=np.array(frame)
                rgba[:,:,:3]=np.rint(rgba[:,:,:3]*(.72+k*.28)).astype(np.uint8)
                frame=Image.fromarray(rgba)
            body.append(frame)
            sockets.append(None if port is None else [round(v*k) for v in port])
    art['strike_spin_depth']=emit('strike_spin_depth',body,pivot,8)
    art['strike_spin_depth'].update(muzzles=sockets,depths=len(scales),spans=[alpha_spans(frame) for frame in body])
    art['strike_spin_depth_hit']=emit('strike_spin_depth_hit',[hp_flash(frame) for frame in body],pivot,8)


dash_body()
dash_launch_body()
dash_gun(read_art('chronos_arsenal_art_1205.js'))
aim_effects()
depth_spin()

(ROOT/'assets/chronos_strike_art_1206.js').write_text(
    "'use strict';\n/* Generated by _BUILD_SOURCE/build_chronos_strike_1206.py. */\n"
    'const CA1208_STRIKE_ART='+json.dumps(art,separators=(',',':'))+';\n',encoding='utf-8')
