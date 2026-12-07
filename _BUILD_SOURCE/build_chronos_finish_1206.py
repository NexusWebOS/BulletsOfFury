"""Bake registered Stage 5 counter, unarmed, and Chromium repair art."""
from functools import lru_cache
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets/game/shared/combat/chronos_finish_1206'
NEAREST = Image.Resampling.NEAREST
OUT.mkdir(exist_ok=True)


def registry(file):
    text = (ROOT / 'assets' / file).read_text(encoding='utf-8-sig')
    return json.JSONDecoder().raw_decode(text.split('=', 1)[1].lstrip())[0]


@lru_cache(maxsize=20)
def image(path):
    with Image.open(ROOT / path) as source:
        return source.convert('RGBA')


BASE = registry('chronos_arsenal_art_1205.js')
ART = {}


def emit(name, frames, pivot, cols, **metadata):
    w, h = frames[0].size
    assert w % 2 == h % 2 == 0
    sheet = Image.new('RGBA', (w * cols, h * math.ceil(len(frames) / cols)))
    for i, frame in enumerate(frames):
        assert frame.size == (w, h) and frame.getbbox(), (name, i)
        sheet.paste(frame, (i % cols * w, i // cols * h))
    path = OUT / (name + '.webp')
    sheet.save(path, lossless=True, exact=True)
    ART[name] = dict(path=path.relative_to(ROOT).as_posix(), w=w, h=h, pivot=pivot,
                     count=len(frames), cols=cols, pixelSnap=True, **metadata)


def cells(spec):
    w, h, cols = (spec[key] for key in ('w', 'h', 'cols'))
    sheet = image(spec['path'])
    return [sheet.crop((i%cols*w,i//cols*h,i%cols*w+w,i//cols*h+h)) for i in range(spec['count'])]


def spans(frame, threshold=96):
    mask = np.asarray(frame.getchannel('A')) > threshold
    return [np.flatnonzero(np.diff(np.r_[False,row,False])).tolist() for row in mask]


def finish_opening_unfold():
    spec=BASE['unfold_identity']
    raw=cells(spec)
    frames=[]

    def steel_level(rgb, alpha):
        high,low=rgb.max(axis=2),rgb.min(axis=2)
        steel=(alpha>224)&(high-low<34)&(high>=24)&(high<250)
        return np.median(high[steel])

    yy,xx=np.indices((spec['h'],spec['w']))
    px,py=spec['pivot']
    reactor=(np.abs(xx-px)<=19)&(yy>=py-10)&(yy<=py+38)
    visor=(np.abs(xx-px)<25)&(yy<py+1)

    def lamp_regions(rgb, alpha, humanoid):
        r,g,b=np.moveaxis(rgb,-1,0)
        lamps=(alpha>0)&(b>=72)&(b-r>=35)
        if humanoid:
            lamps&=~visor
        return lamps&reactor,lamps&~reactor

    def lamp_color(rgb, area):
        r,g,b=rgb[area].T
        return np.median((g-r)/(b-r)),np.median(b)

    endpoints=[np.array(f) for f in (raw[0],raw[-1])]
    start,end=(steel_level(f[:,:,:3],f[:,:,3]) for f in endpoints)
    last=len(raw)-1
    lamps_at_endpoints=[]
    for i,a in enumerate(endpoints):
        rgb=a[:,:,:3].astype(float)
        lamps_at_endpoints.append([lamp_color(rgb,m) for m in lamp_regions(rgb,a[:,:,3],bool(i))])
    for i,frame in enumerate(raw):
        if i in (0,last):
            frames.append(frame)
            continue
        a=np.array(frame)
        rgb=a[:,:,:3].astype(float)
        alpha=a[:,:,3]
        high=rgb.max(axis=2)
        # Keep the graphite exposure between the entering hull and the live stance.
        steel=(alpha>0)&(high-rgb.min(axis=2)<34)
        drift=np.clip(start+(end-start)*i/last-steel_level(rgb,alpha),-10,10)
        response=np.clip((high-26)/34,0,1)*np.clip((224-high)/48,0,1)
        rgb[steel]+=(drift*response[steel])[:,None]
        for j,mask in enumerate(lamp_regions(rgb,alpha,i>=7)):
            hue,peak=lamp_color(rgb,mask)
            first_hue,first_peak=lamps_at_endpoints[0][j]
            last_hue,last_peak=lamps_at_endpoints[1][j]
            tone=i/last
            desired_hue=first_hue+(last_hue-first_hue)*tone
            desired_peak=first_peak+(last_peak-first_peak)*tone
            r,g,b=rgb[mask].T
            blue=np.minimum(255,r+(b-r)*np.clip(desired_peak/peak,.88,1.13))
            green=r+(g-r)*np.clip(desired_hue/max(.08,hue),.25,1.40)*(blue-r)/(b-r)
            rgb[mask]=np.column_stack((r,green,blue))
        a[:,:,:3]=np.clip(np.rint(rgb),0,255).astype(np.uint8)
        frames.append(Image.fromarray(a))

    # The native eight-phase lamp strips are copied with the same footprints.
    # Restrict the unfolding pulses so a dimming beat cannot reintroduce the material jump.
    pages={}
    for index,packed in spec['lamps'].items():
        i=int(index)
        if i in (0,last):
            continue
        page,x,y,w,h,dx,dy,boost=packed
        key=f'chromium_lamps_{page}'
        if key not in pages:
            pages[key]=image(BASE[key]['path']).copy()
        sheet=pages[key]
        old=np.asarray(raw[i].crop((dx,dy,dx+w,dy+h)))[:,:,:3].max(axis=2).astype(float)
        corrected=np.asarray(frames[i].crop((dx,dy,dx+w,dy+h)))[:,:,:3].astype(float)
        for row in range(1+boost):
            for phase in range(8):
                px,py=x+phase*w,y+row*h
                cell=np.array(sheet.crop((px,py,px+w,py+h)))
                lit=cell[:,:,3]>0
                level=cell[:,:,:3].max(axis=2)[lit]/np.maximum(1,old[lit])
                cell[:,:,:3][lit]=np.clip(np.rint(corrected[lit]*np.clip(level,.88,1.13)[:,None]),0,255)
                sheet.paste(Image.fromarray(cell),(px,py))
    for key,sheet in pages.items():
        emit(key,[sheet],(0,0),1)

    for before,after in zip(raw,frames):
        assert before.getchannel('A').tobytes()==after.getchannel('A').tobytes()
    emit('unfold_identity',frames,spec['pivot'],spec['cols'],
         **{k:spec[k] for k in ('ends','muzzle','core','spans','lamps')})


def recolor(frame, material, gain=1):
    pixels = np.array(frame)
    r,g,b = pixels[:,:,:3].astype(float).transpose(2,0,1)
    value=np.maximum.reduce((r,g,b))*gain
    light=(b>r+29)&(g>r+19)&(b>64)
    color=pixels[:,:,3]>0
    if material=='ball':
        # Preserve the cobalt plates, teal energy, panel seams, and neutral brightest glints.
        metal=color&~light&((np.maximum.reduce((r,g,b))-np.minimum.reduce((r,g,b)))<43)&(value>11)
        ramp=((0,0,0),(6,11,23),(16,28,69),(36,59,140),(62,99,197),(140,178,243),(226,242,255))
    else:
        metal=color&~light
        ramp=((0,0,0),(8,11,16),(16,22,33),(32,41,56),(57,72,98),(108,131,162),(204,222,240))
    for n,channel in enumerate(zip(*ramp)):
        pixels[:,:,n][metal] = np.interp(value[metal],(0,26,65,118,168,220,255),channel).astype(np.uint8)
    return Image.fromarray(pixels)


def flash(frame, red=False):
    array=np.array(frame)
    rgb=array[:,:,:3].astype(float)
    if red:
        # A red impact on the original metallic edges, with the teal spin still readable.
        edge=np.asarray(frame.convert('L').filter(ImageFilter.MaxFilter(3))).astype(float)
        drive=np.clip((edge-75)/170,0,.48)
        tint=(255,66,72)
    else:
        drive=np.clip((rgb.max(axis=2)-42)/160,.16,.76)
        tint=(245,252,255)
    array[:,:,:3]=np.rint(rgb+(np.array(tint)-rgb)*drive[:,:,None])
    return Image.fromarray(array)


def finish_ball():
    for bank in ('spike_fold','spike_roll'):
        spec=BASE[bank]
        frames=[recolor(f,'ball') for f in cells(spec)]
        lamp=spec.get('lamps')
        emit(bank,frames,spec['pivot'],6,spans=spec['spans'],lamps=lamp)
        emit(bank+'_hit',[flash(f) for f in frames],spec['pivot'],6)
        emit(bank+'_glance',[flash(f,True) for f in frames],spec['pivot'],6)
        enraged=[]
        for frame in frames:
            px=np.array(frame)
            value=px[:,:,:3].max(axis=2)
            visible=(px[:,:,3]>0)&(value>11)
            ramp=((9,3,15),(29,7,22),(86,13,36),(158,24,42),(224,48,51),(255,109,85),(255,232,216))
            for channel,stops in enumerate(zip(*ramp)):
                px[:,:,channel][visible]=np.interp(value[visible],(11,26,65,118,168,220,255),stops)
            enraged.append(Image.fromarray(px))
        emit(bank+'_enraged',enraged,spec['pivot'],6)
        emit(bank+'_enraged_glance',[flash(f,True) for f in enraged],spec['pivot'],6)
    gun=cells(BASE['gun48'])
    pivot=(50,50)
    art=[]
    for h in range(16):
        for phase in range(4):
            cel=gun[phase*9].resize((36,72),NEAREST)
            laid=Image.new('RGBA',(128,128))
            laid.paste(cel,(pivot[0]-19,pivot[1]-16))
            art.append(laid.rotate(h*22.5,NEAREST,center=pivot))
    emit('ball_counter_gun',art,pivot,8,bore=round(BASE['gun48']['bore']*.75),
         spans=[spans(f) for f in art])
    emit('ball_counter_gun_hit',[flash(f) for f in art],pivot,8)


def regular_poses():
    """Register grounded poses and the whole-body airborne reel at the same body size."""
    sources = ROOT / '_ART_SOURCES/chronos_regular_1206'
    pivot = (128,90)
    body_scale = .414
    seam = 136
    # Measured blue lens centers and the existing painted visor bars.
    laser_points = [(172,258),(195,157),(110,238),(89,221),(93,220),(128,263)]
    center_points = [(268,192),(256,166),(245,155),(268,188),(256,167),(245,166)]
    laser_visors = [(263,105),(265,105),(265,105),(265,105),(250,96),(262,106)]
    center_visors = [(268,134),(256,109),(245,94),(268,138),(256,108),(245,107)]

    def normalize(reel, points, visors, center_core=False, chest_pivots=None):
        with Image.open(sources / (reel+'.png')) as sheet:
            assert sheet.size == (1536,1024) and 'A' in sheet.getbands(),reel
            results = []
            for i,(socket,eye) in enumerate(zip(points,visors)):
                x,y=(i%3)*512,(i//3)*512
                frame=sheet.crop((x,y,x+512,y+512)).convert('RGBA')
                alpha=frame.getchannel('A').point(lambda a:255 if a>=119 else 0)
                scale=round(512*body_scale)/512
                if chest_pivots:
                    chest=chest_pivots[i]
                    offset=tuple(root-round(p*scale) for root,p in zip(pivot,chest))
                else:
                    feet=alpha.crop((0,350,512,512)).getbbox()
                    axle=socket[0] if center_core else (feet[0]+feet[2])/2
                    offset=(128-round(axle*scale),211-round((350+feet[3])*scale))
                def place(p):
                    return tuple(origin+round(pt*scale) for origin,pt in zip(offset,p))
                frame.putalpha(alpha)
                ink=Image.new('RGBA',(256,256))
                ink.paste(frame.resize((round(512*scale),)*2,NEAREST),offset)
                results.append((ink,place(socket),place(eye)))
        return results

    laser=normalize('wrist-laser',laser_points,laser_visors)
    original=normalize('center-blast',[(268,169),(257,168)],[(268,109),(256,107)])
    center=normalize('reactor-discharge',center_points,center_visors,center_core=True)
    right_hover=normalize('right-cannon-hover-dash',
        [(343,222),(419,234),(432,260),(464,266),(434,268),(430,254)],
        [(280,109),(289,110),(311,117),(340,124),(324,124),(302,116)],
        chest_pivots=[(266,165),(246,161),(269,167),(297,170),(281,175),(276,170)])
    flyby=normalize('cannon-flyby',
        [(319,251),(413,212),(352,321),(364,335),(402,323),(390,329)],
        [(369,117),(323,119),(281,125),(321,132),(325,129),(316,128)],
        chest_pivots=[(338,178),(292,175),(268,180),(291,184),(290,181),(278,180)])
    legs=original[1][0].crop((0,seam,256,256))
    frames,sockets,eyes=[],[],[]

    def mirror_pose(pose):
        frame,socket,eye=pose
        aligned=Image.new('RGBA',frame.size)
        aligned.paste(ImageOps.mirror(frame),(1,0))
        return aligned,(256-socket[0],socket[1]),(256-eye[0],eye[1])

    def add(pose,mirror=False,keep_legs=False):
        frame,socket,eye=mirror_pose(pose) if mirror else pose
        frame=frame.copy()
        if not keep_legs:
            frame.paste(legs,(0,seam))
        frames.append(frame)
        sockets.append([v-root for v,root in zip(socket,pivot)])
        eyes.append(eye)
        return len(frames)-1

    add(original[0])
    for mirror in (False,True):
        for pose in laser[1:]:
            add(pose,mirror)
    for pose in center:
        add(pose)
    assert all(f.crop((0,seam,256,256)).tobytes()==legs.tobytes() for f in frames)
    start=len(frames)
    for pose in right_hover:
        add(pose,keep_legs=True)

    # The open-bank master supplies one continuous pelvis and leg silhouette.
    # Keep the original forearm contours in front where they cross that silhouette.
    waist=105
    lower=np.array(flyby[1][0])
    lower[:waist]=0
    lower[waist:,153:]=0
    glide=Image.fromarray(lower)
    sources=[*flyby,*right_hover[3:5]]
    forearm_left=(108,151,151,147,147,147,153,153)
    forearm_bottom=(126,134,160,166,163,164,143,143)
    upper=[]
    for (frame,socket,eye),left,bottom in zip(sources,forearm_left,forearm_bottom):
        pixels=np.array(frame)
        belly=pixels[waist:waist+7,113:133].copy()
        pixels[waist:,:left]=0
        pixels[bottom:]=0
        pixels[waist:waist+7,113:133]=belly
        upper.append((Image.fromarray(pixels),socket,eye))

    def joined_flyby(torso,across):
        frame,socket,eye=mirror_pose(torso) if across else torso
        complete=glide.copy()
        complete.alpha_composite(frame)
        # Trim isolated flecks where the original silhouette meets the new waist seam.
        alpha=complete.getchannel('A')
        assert alpha.getpixel(pivot)==255
        ImageDraw.floodfill(alpha,pivot,128)
        complete.putalpha(alpha.point(lambda a:255 if a==128 else 0))
        return complete,socket,eye

    direct=[joined_flyby(p,False) for p in upper]
    across=[joined_flyby(p,True) for p in upper[2:]]
    right=[add(p,keep_legs=True) for p in direct]
    left=[add(p,mirror=True,keep_legs=True) for p in direct]
    right_counter=right[:2]+[add(p,keep_legs=True) for p in across]
    left_counter=left[:2]+[add(p,mirror=True,keep_legs=True) for p in across]
    for bank in (right+right_counter,left+left_counter):
        feet=[frames[i].crop((0,166,256,256)).tobytes() for i in bank]
        assert len(set(feet))==1
    assert len({frame.tobytes() for frame in frames})==len(frames)
    moves={'left':[0,1,2,3,4,5],'right':[0,6,7,8,9,10],'center':[11,12,13,14,15,16],
           'right_hover':list(range(start,start+len(right_hover))), 'fly_left':left,'fly_right':right,
           'fly_left_counter':left_counter,'fly_right_counter':right_counter}
    for i in [moves['left'][3],moves['right'][3],moves['center'][3],*moves['right_hover'][1:],
              *left[2:],*right[2:],*right_counter[2:],*left_counter[2:]]:
        x,y=[v+root for v,root in zip(sockets[i],pivot)]
        assert frames[i].getpixel((x,y))[3],(i,x,y)
    x_bounds=[[bbox[0]-pivot[0],bbox[2]-pivot[0]] for bbox in (f.getbbox() for f in frames)]
    emit('unarmed_actor',frames,pivot,4,spans=[spans(f) for f in frames],
         moves=moves,sockets=sockets,eyes=eyes,legSeam=seam,xBounds=x_bounds)
    emit('unarmed_actor_hit',[flash(f) for f in frames],pivot,4)
    return frames[0]


def beam_contact(frame):
    a=np.asarray(frame)
    ink=(a[:,:,3]>=140)&(a[:,:,2]>=155)
    grouped=ink.reshape(-1,4,frame.width).any(axis=1)
    return [[int(idx[0]),int(idx[-1])+1] if len(idx) else []
            for idx in map(np.flatnonzero,grouped)]


def finish_laser_cannon():
    native=json.loads((ROOT/'assets/game/shared/atlases/bof_gravity_mode_space_weapons.json').read_text(encoding='utf8'))
    rect=native['frames']['laser_2_pulse_long']
    x,y=rect['x'],rect['y']
    # Isolate the whole native pulse, including its tapered cap, from adjacent atlas ink.
    core=image(native['image']).crop((x+3,y+5,x+24,y+51)).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    stroke=core.resize((54,118),NEAREST)
    pivot=(72,72)
    shot=Image.new('RGBA',(144,144))
    shot.paste(stroke,(45,13))
    angles=[*range(-60,61,10),45,-45]
    frames=[shot.rotate(angle,NEAREST,center=pivot) for angle in angles]
    emit('cannon_blast',frames,pivot,7,hitW=30,hitH=114,angles=angles)

    muzzle=[]
    for i in range(8):
        frame=image(f'assets/game/shared/player_weapons/laser_round_muzzle_0923/round_{i}.png')
        muzzle.append(frame.resize((60,60),NEAREST))
    emit('cannon_muzzle',muzzle,(30,30),4)


def finish_twin_charge(source, centers):
    """Fit the native Fusion arcs around the locked torso and cannon sockets."""
    def place(frame, index, size, center, opacity):
        key=index%4
        cel=source[key].resize((size,size),NEAREST)
        cel.putalpha(cel.getchannel('A').point(lambda a:round(a*opacity)))
        x,y=centers[key]
        frame.alpha_composite(cel,(center[0]-round(x*size/160),center[1]-round(y*size/160)))

    field=[]
    coils=[]
    for i in range(12):
        f=Image.new('RGBA',(240,248))
        place(f,i,142+8*i,(120,115),.45+i*.034)
        field.append(f)

        coil=Image.new('RGBA',(88,104))
        place(coil,i+2,45+2*i,(45+(i%4-2)*3,48-i%3*5),.39+i*.043)
        place(coil,i,33+2*i,(44,75),.55+i*.038)
        coils.append(coil)
    emit('twin_charge_field',field,(120,93),4)
    emit('twin_charge_coil',coils,(44,75),4)


def finish_reactor():
    def blue_fusion(name):
        sheet=image(f'assets/game/shared/player_weapons/fusion_0930/{name}.png')
        w=sheet.width//4
        result=[]
        for i in range(4):
            a=np.array(sheet.crop((i*w,0,(i+1)*w,sheet.height)))
            rgb=a[:,:,:3].astype(float)/255
            energy=rgb.max(axis=2)
            white=rgb.min(axis=2)
            a[:,:,:3]=np.rint(255*np.stack((white*.92,energy*.60+white*.38,energy),axis=2))
            result.append(Image.fromarray(a))
        return result

    charge=[]
    source=blue_fusion('charge')
    ring_centers=((86,73),(80,72),(74,73),(70,72))
    for i,size in enumerate((32,40,52,66,78,96,102,96,104,100,108,104)):
        x,y=ring_centers[i%4]
        frame=Image.new('RGBA',(128,128))
        frame.paste(source[i%4].resize((size,size),NEAREST),(64-round(x*size/160),64-round(y*size/160)))
        charge.append(frame)
    emit('reactor_charge',charge,(64,64),4)
    finish_twin_charge(source,ring_centers)

    flare=[]
    impact=blue_fusion('impact')
    impact_centers=((99,62),(105,65),(81,61),(42,54))
    for i,size in enumerate((64,130,116,86,49,42,45,39)):
        x,y=impact_centers[i%4]
        frame=Image.new('RGBA',(188,156))
        frame.paste(impact[i%4].resize((size,size),NEAREST),(94-round(x*size/160),78-round(y*size/160)))
        flare.append(frame)
    emit('reactor_muzzle',flare,(94,78),4)

    beam=[]
    source=blue_fusion('beam')
    ridges=(64,58,51,44)
    for i,scale in enumerate((.58,1.05,1.47,1.75,1.75,1.75,1.75,1.16,.64)):
        frame=Image.new('RGBA',(176,448))
        f=source[i%4]
        w,h=round(f.width*scale),round(f.height*scale)
        # The original sheet's spine moves inside its cells. Register the visible core to the emitter.
        frame.paste(f.resize((w,h),NEAREST),(88-round(ridges[i%4]*scale),-round(15*scale)))
        a=np.asarray(frame)[4:round(100*scale)]
        ridge=(a[:,:,3]*(a[:,:,:3].min(axis=2)/255)**3).sum(axis=0).argmax()
        assert abs(ridge-88)<=3,(i,ridge)
        beam.append(frame)
    emit('reactor_beam',beam,(88,0),3,contact=[beam_contact(f) for f in beam])


def finish_twin_cannons(guard):
    source=ROOT/'_ART_SOURCES/chronos_regular_1206'
    legs=guard.crop((0,136,256,256))
    mounts=[[(120,207)],[(119,208)],[(120,208),(393,212)],[(116,207),(418,214)],
            [(144,206),(370,205)],[(164,203),(350,203)]]
    visors=[(278,111),(275,111),(275,111),(274,114),(256,114),(258,112)]
    chest=[(288,157),(308,158),(314,160),(291,161),(257,160),(258,160)]
    frames,sockets,eyes,cores=[],[],[],[]
    with Image.open(source/'twin-wrist-cannons.png') as sheet:
        assert sheet.size==(1536,1024) and 'A' in sheet.getbands()
        for i,points in enumerate(mounts):
            x,y=i%3*512,i//3*512
            cel=sheet.crop((x,y,x+512,y+512)).convert('RGBA')
            mask=cel.getchannel('A').point(lambda a:255 if a>=119 else 0)
            feet=mask.crop((0,340,512,512)).getbbox()
            size=232
            scale=size/512
            dx,dy=128-round((feet[0]+feet[2])*scale/2),211-round((340+feet[3])*scale)
            def point(p):
                return [dx+round(p[0]*scale),dy+round(p[1]*scale)]
            frame=Image.new('RGBA',(256,256))
            cel.putalpha(mask)
            frame.paste(cel.resize((size,size),NEAREST),(dx,dy))
            frame.paste(legs,(0,136))
            frames.append(frame)
            registered=[point(p) for p in points]
            assert all(frame.getpixel(tuple(p))[3] for p in registered),(i,registered)
            sockets.append([[x-128,y-90] for x,y in registered])
            eyes.append(point(visors[i]))
            px,py=point(chest[i])
            cores.append([px-128,py-90])

    # Keep the deployment reel, then replace its outward aim with the authored downward lock.
    down_start=len(frames)
    down_ports=[[(181,393),(444,393)],[(224,427),(402,428)],
                [(223,433),(404,433)],[(221,426),(405,426)]]
    down_eyes=[(312,141),(312,142),(312,150),(312,142)]
    down_cores=[(315,208),(316,208),(315,219),(317,209)]
    boots=guard.crop((0,171,256,256))
    with Image.open(source/'parallel-cannons.png') as sheet:
        assert 'A' in sheet.getbands() and sheet.width%2==sheet.height%2==0
        w,h=sheet.width//2,sheet.height//2
        size=222
        scale=size/w
        for i,ports in enumerate(down_ports):
            x,y=i%2*w,i//2*h
            cel=sheet.crop((x,y,x+w,y+h)).convert('RGBA')
            mask=cel.getchannel('A').point(lambda a:255 if a>=119 else 0)
            feet=mask.crop((0,h-120,w,h)).getbbox()
            left=128-round((feet[0]+feet[2])*scale/2)
            top=211-round((h-120+feet[3])*scale)
            def point(p):
                return [left+round(p[0]*scale),top+round(p[1]*scale)]
            cel.putalpha(mask)
            frame=Image.new('RGBA',(256,256))
            frame.paste(cel.resize((size,round(h*scale)),NEAREST),(left,top))
            frame.paste(boots,(0,171))
            registered=[point(p) for p in ports]
            assert all(frame.getpixel(tuple(p))[3] for p in registered),(i,registered)
            frames.append(frame)
            sockets.append([[px-128,py-90] for px,py in registered])
            eyes.append(point(down_eyes[i]))
            px,py=point(down_cores[i])
            cores.append([px-128,py-90])
    emit('twin_actor',frames,(128,90),3,spans=[spans(f) for f in frames],sockets=sockets,eyes=eyes,cores=cores,
         down={'lower':down_start,'lock':down_start+1,'recoil':down_start+2,'recover':down_start+3})
    emit('twin_actor_hit',[flash(f) for f in frames],(128,90),3)

    columns=[]
    for source_frame in cells(BASE['chromium_blast']):
        frame=source_frame.crop((92,8,164,512)).resize((56,392),NEAREST)
        a=np.array(frame)
        # The older blast spreads at the floor. Keep the original inner
        # luminous column and step out its cropped edges in the export.
        edge=np.array([0,.22,.44,.67,.83]+[1]*46+[.83,.67,.44,.22,0])
        a[:,:,3]=np.rint(a[:,:,3]*edge)
        columns.append(Image.fromarray(a))
    emit('twin_down_blaster',columns,(28,9),7,contact=[beam_contact(f) for f in columns])

    with Image.open(source/'aerial-energy-burst.png') as burst:
        assert burst.size==(1536,1024) and 'A' in burst.getbands()
        frames=[]
        for i in range(6):
            x,y=i%3*512,i//3*512
            cel=burst.crop((x,y,x+512,y+512)).convert('RGBA')
            a=np.array(cel)
            # Cull the soft halo contained in the source while keeping its drawn pixel core.
            a[:,:,3]=np.where(a[:,:,3]>=160,255,np.where(a[:,:,3]>=89,a[:,:,3],0))
            cleaned=Image.fromarray(a)
            frames.append(cleaned.resize((192,192),NEAREST))
            if i==2:
                orb_source=cleaned.crop(cleaned.getbbox())
    emit('twin_aerial_burst',frames,(96,96),3,radii=[22,37,61,75,0,0])
    orb=[]
    for i in range(18):
        size=round(14+72*(i/17)**1.37)
        h=round(size*orb_source.height/orb_source.width)
        frame=Image.new('RGBA',(112,112))
        frame.paste(orb_source.resize((size,h),NEAREST),(56-size//2,56-h//2))
        orb.append(frame)
    emit('twin_growing_orb',orb,(56,56),6)


def rage_lamp_pixels(a):
    r,g,b=np.moveaxis(a[:,:,:3].astype(np.int16),-1,0)
    return (a[:,:,3]>0)&(b>=68)&(b-r>=32)&(b>=g-12)


def rage_body_plate(frame, mix=1):
    a=np.array(frame)
    value=a[:,:,:3].max(axis=2)
    highlights=(value>=220)&(value-a[:,:,:3].min(axis=2)<=18)
    shell=(a[:,:,3]>0)&~rage_lamp_pixels(a)&~highlights
    armor=((0,0,0),(22,5,17),(63,12,30),(132,22,46),(207,44,61),(249,110,96),(255,238,226))
    for channel,stops in enumerate(zip(*armor)):
        warm=np.interp(value[shell],(0,26,65,118,168,220,255),stops)
        a[:,:,channel][shell]=np.rint(a[:,:,channel][shell]*(1-mix)+warm*mix)
    return Image.fromarray(a)


def finish_rage_unit(frames, pivot):
    levels=(0,.16,.32,.52,.74,.95)
    bounds=[frame.getbbox() for frame in frames]
    w=max(b[2]-b[0] for b in bounds)
    h=max(b[3]-b[1] for b in bounds)
    w+=w%2
    h+=h%2
    marks=[]
    light=[]
    for i,(frame,box) in enumerate(zip(frames,bounds)):
        patch=Image.new('RGBA',(w,h))
        patch.paste(frame.crop(box),(0,0))
        a=np.array(patch)
        rgb=a[:,:,:3].astype(float)
        value=rgb.max(axis=2)
        armor=(a[:,:,3]>0)&~rage_lamp_pixels(a)&(value>32)
        # At the crest the broad metal plates are visibly incandescent. Hold
        # the low-valued seams out of the flash and keep every blue lamp pixel.
        amount=np.interp(value,(32,61,105,162,255),(0,.34,.75,1,1))
        hue=np.clip(i/19,0,1)
        hot=np.stack((np.full_like(value,255),24+value*.69,10+value*.64),axis=2)
        cold=np.stack((175+value*.31,186+value*.27,207+value*.18),axis=2)
        peak=np.maximum(rgb,cold*(1-hue)+hot*hue)
        for level in levels:
            lit=np.zeros_like(a)
            lit[armor]=a[armor]
            lit[armor,:3]=np.rint((rgb+(peak-rgb)*amount[:,:,None]*level)[armor])
            light.append(Image.fromarray(lit))
        marks.append([box[0]-pivot[0],box[1]-pivot[1],len(light)-len(levels)])
    emit('rage_unit_1015',light,(0,0),min(12,2048//w),marks=marks)


def finish_rage_fire_rings():
    rear,front=[],[]
    pivot=(204,64)
    for i in range(24):
        index=round(2+i*29/23)
        source=image(f'assets/game/shared/combat/arcade_finish_1010/fire_ring_{index:02d}.png')
        # The source reel supplies flame, smoke, and erosion. Bake the expanding
        # belt projection at each age and keep the two halves in registration.
        width=116+round(288*(i/23)**.77)
        height=round(width*.31)
        ring=source.resize((width,height),NEAREST)
        x,y=pivot[0]-width//2,pivot[1]-height//2
        cut=pivot[1]-y
        for bank,part,top in ((rear,ring.crop((0,0,width,cut)),y),
                              (front,ring.crop((0,cut,width,height)),pivot[1])):
            plate=Image.new('RGBA',(408,128))
            plate.paste(part,(x,top))
            bank.append(plate)
    emit('rage_fire_ring_rear',rear,pivot,4)
    emit('rage_fire_ring_front',front,pivot,4)


def finish_rage_release_fx():
    def plasma(index):
        return image(f'assets/game/shared/combat/arcade_finish_1010/plasma_blast_{index:02d}.png')

    for name,w in (('rage_release_burst',96),('rage_release_core',184)):
        frames=[plasma(i).resize((w,w),NEAREST) for i in (0,2,3,4,5,7,9,12,15,18,21,24)]
        emit(name,frames,(w//2,w//2),6)
    emit('rage_release_spark',[plasma(i).resize((w,w),NEAREST).crop((w//2-16,w//2-16,w//2+16,w//2+16))
                               for i,w in ((2,26),(1,34),(3,30),(2,34))],(16,16),4)


def finish_rage_climax():
    fx='assets/game/shared/combat'
    arcade=f'{fx}/arcade_finish_1010'
    # Pull the outgoing side of the authored electrical ring into a crescent.
    # The leading edge carries the same gold/white heat as the armor's 1015 rim.
    sweep=[]
    heat=((20,3,12),(114,20,20),(209,50,24),(255,123,38),(255,221,131),(255,255,217))
    fades=(.52,.74,.95,.95,.95,.95,.74,.95,.74,.74,.52,.52,.32,.32,.16,.16)
    for i,level in enumerate(fades):
        source=image(f'{arcade}/electric_ring_{2+i:02d}.png').crop((126,18,238,238))
        a=np.array(source)
        source_v=a[:,:,:3].astype(float)
        value=.62*source_v.min(axis=2)+.38*source_v.max(axis=2)
        for channel,stops in enumerate(zip(*heat)):
            a[:,:,channel]=np.rint(np.interp(value,(0,50,97,155,216,255),stops))
        a[:,:,3]=np.rint(a[:,:,3]*level*np.clip(np.arange(a.shape[1])/17,0,1))
        arc=Image.fromarray(a).resize((126,232),NEAREST)
        sweep.append(arc)
    emit('rage_release_glow_sweep',sweep,(58,116),8)

    # Stretch the original forked red channels to the playfield and bake the
    # reach and decay into the cells. The source anchors remain fixed per bolt.
    strikes=[]
    lengths=(.32,.70,1,1,1,1,1,1,1,1,1)
    opacity=(.95,1,1,1,.95,.74,.74,.52,.32,.16,.16)
    for i,(length,level) in enumerate(zip(lengths,opacity)):
        source=image(f'{fx}/chronos_orb_1025/bolt{min(i,7)}.png').resize((82,560),NEAREST)
        a=np.array(source)
        a[round(length*560):,:,3]=0
        alpha=Image.fromarray(a[:,:,3])
        rim=np.asarray(alpha.filter(ImageFilter.MaxFilter(7)))
        halo=Image.new('RGBA',source.size,(228,23,29))
        halo.putalpha(Image.fromarray(np.rint(rim*.40*level).astype(np.uint8)))
        a[:,:,3]=np.rint(a[:,:,3]*level)
        halo.alpha_composite(Image.fromarray(a))
        strikes.append(halo)
    emit('rage_release_red_lightning',strikes,(41,0),5)

    # These rings travel away from the original fire belt. Compress the reel
    # into a small projected ring that can cross the arena without hiding it.
    rings=[]
    for i in range(20):
        index=round(2+i*29/19)
        source=image(f'{arcade}/fire_ring_{index:02d}.png')
        width=74+round(122*(i/19)**.83)
        height=round(width*.46)
        ring=source.resize((width,height),NEAREST)
        plate=Image.new('RGBA',(196,92))
        plate.paste(ring,(98-width//2,46-height//2))
        rings.append(plate)
    emit('rage_release_travel_ring',rings,(98,46),5)


def finish_classic_rage_wave(guard,pivot):
    classic=registry('chronos_beam_art_1025.js')
    # The artwork is the original planted hip gather and whole-body palm thrust.
    # One proportional fit puts the old soles on the current guard's baseline.
    scale=.88
    origin=(128-round(128*scale),211-round(235*scale))
    edge=round(256*scale)
    cast=[rage_body_plate(guard)]
    ports=[ART['unarmed_actor']['sockets'][0]]
    for bank,ids in (('cast',(1,2,3)),('thrust',range(1,8)),('cast',(5,7))):
        for i in ids:
            row=classic['banks'][bank][i]
            x,y,w,h=row['cell']
            source=image(classic['sheets'][row['sheet']]['path']).crop((x,y,x+w,y+h))
            # Translate the old hot-red armor into the current palette while
            # preserving the actual outlines, blue lights and palm silhouettes.
            current=rage_body_plate(source,.73)
            frame=Image.new('RGBA',guard.size)
            frame.paste(current.resize((edge,edge),NEAREST),origin)
            cast.append(frame)
            tx,ty=row['tip']
            ports.append([origin[0]+round(tx*scale)-pivot[0],origin[1]+round(ty*scale)-pivot[1]])
    far_unit=.42
    far_edge=round(256*far_unit)
    far_pivot=tuple(round(p*far_unit) for p in pivot)
    far=[f.resize((far_edge,far_edge),NEAREST) for f in cast]
    far_ports=[[round((p+base)*far_unit)-new for p,base,new in zip(port,pivot,far_pivot)] for port in ports]
    for name,frames,anchor,sockets in (('rage_wave_actor',cast,pivot,ports),
                                      ('rage_wave_actor_far',far,far_pivot,far_ports)):
        emit(name,frames,anchor,6,spans=[spans(f) for f in frames],sockets=sockets)
        emit(name+'_hit',[flash(f) for f in frames],anchor,6)

def finish_canonical_ssjr(guard):
    source=ROOT/'_ART_SOURCES/chronos_regular_1206/ssjr-canonical-poses.png'
    pivot=(128,90)
    size=218
    scale=size/512
    offset=(128-round(256*scale),211-round(448*scale))
    poses=[]
    with Image.open(source) as sheet:
        assert sheet.size==(1536,1024) and 'A' in sheet.getbands()
        for i in range(6):
            x,y=i%3*512,i//3*512
            cel=sheet.crop((x,y,x+512,y+512)).convert('RGBA')
            cel.putalpha(cel.getchannel('A').point(lambda a:255 if a>=126 else 0))
            out=Image.new('RGBA',(256,256))
            out.paste(cel.resize((size,size),NEAREST),offset)
            poses.append(out)

    charge=[]
    with Image.open(source.with_name('ssjr-charge-poses.png')) as sheet:
        assert sheet.size==(1536,1024) and 'A' in sheet.getbands()
        for i in range(8):
            x,y=i%4*384,i//4*512
            cel=sheet.crop((x,y,x+384,y+512)).convert('RGBA')
            cel.putalpha(cel.getchannel('A').point(lambda a:255 if a>=126 else 0))
            out=Image.new('RGBA',(256,256))
            # One scale and baseline for every whole-body pose in this reel.
            out.paste(cel.resize((168,224),NEAREST),(44,13))
            charge.append(out)

    emit('rage_kneel',[guard,poses[1],poses[2],charge[0],poses[2],charge[0],poses[2],charge[0]],pivot,4)
    # Hold his clenched stance through the last strain. The head and arms open
    # together on the voiced release, then lower into the live rage guard.
    stages=[(2.78,0,0),(3.16,1,0),(3.61,2,0),(4.09,3,0),(4.54,2,0),(4.88,3,0),
            (5.20,4,0),(5.55,3,0),(5.83,3,0),(6.14,3,-1),(6.40,3,1),(6.65,3,0),
            (6.99,3,-1),(7.25,4,1),(7.50,4,0),(7.75,4,0),(7.99,4,-1),(8.22,4,1),
            (8.46,4,0),(8.63,4,-1),(8.76,5,0),(9.06,6,0),(9.27,7,0),(9.50,None,0)]
    ignition=[]
    for at,i,shift in stages:
        pose=guard if i is None else charge[i]
        progress=np.clip((at-2.78)/(8.76-2.78),0,1)
        plate=rage_body_plate(pose,progress**.84)
        if progress==1:
            ignition.append(plate)
            continue
        unit=.85+.15*progress**1.35
        canvas=Image.new('RGBA',plate.size)
        edge=round(256*unit)
        canvas.paste(plate.resize((edge,edge),NEAREST),(pivot[0]-round(pivot[0]*unit)+shift,pivot[1]-round(pivot[1]*unit)))
        ignition.append(canvas)
    emit('rage_ignite',ignition,pivot,6,exposures=[at for at,_,_ in stages])
    finish_rage_unit(ignition,pivot)
    finish_rage_fire_rings()
    finish_rage_release_fx()
    finish_rage_climax()
    finish_classic_rage_wave(guard,pivot)


def finish_regular():
    guard=regular_poses()
    finish_twin_cannons(guard)
    finish_laser_cannon()
    finish_reactor()
    lasers=[]
    for f in cells(BASE['rotary_round']):
        a=np.array(f)
        brightness=a[:,:,:3].max(axis=2).astype(float)/255
        shade=np.stack((36+219*brightness**2,108+147*brightness,170+85*brightness),axis=2)
        a[:,:,:3]=np.rint(shade)
        lasers.append(Image.fromarray(a))
    emit('unarmed_laser',lasers,BASE['rotary_round']['pivot'],12)
    finish_canonical_ssjr(guard)

    # The original ship reel's first thirteen cells are the unarmed flight-to-body material.
    ship=image('assets/game/shared/combat/boss_ship_forms_1111/chronus-transform_regular.webp')
    fighter=BASE['chromium_fighter']
    graphite=[recolor(f,'regular') for f in cells(fighter)]
    emit('graphite_fighter',graphite,fighter['pivot'],fighter['cols'],spans=fighter['spans'])
    emit('graphite_fighter_hit',[flash(f) for f in graphite],fighter['pivot'],fighter['cols'])
    frames=[graphite[6]]
    reactor=[(256,255),(257,252),(258,251),(257,249),(256,240),(256,231),
             (257,235),(257,227),(256,227),(257,226),(258,226),(257,237)]
    for i,(rx,ry) in enumerate(reactor,1):
        x,y=(i%4)*512,(i//4)*512
        # The airframe folds at its reactor. One baked perspective curve joins
        # the live flight size to the shorter regular stance across the reel.
        u=(i-1)/(len(reactor)-1)
        size=round(512*(.98-.28*(u*u*(3-2*u))))
        scale=size/512
        part=ship.crop((x,y,x+512,y+512)).resize((size,size),NEAREST)
        part=recolor(part,'regular')
        canvas=Image.new('RGBA',(344,336))
        canvas.paste(part,(172-round(rx*scale),165-round(ry*scale)))
        frames.append(canvas)
    last=Image.new('RGBA',(344,336))
    # The transition blits at the ship's existing .88 scale.
    last.paste(guard.resize((248,248),NEAREST),(48,81))
    frames.append(last)
    emit('unarmed_morph',frames,(172,168),4)

    fx=registry('final_effects_art_1021.js')['banks']['pack_standard_eexplosions_04_smoke_core_blast']['frames']
    fumes=[]
    for item in fx[-8:]:
        x,y,w,h=item['cell']
        im=image(item['path']).crop((x,y,x+w,y+h)).resize((88,72),NEAREST)
        value=np.array(im.convert('L')).astype(float)/255
        a=np.array(im)
        a[:,:,:3]=np.rint((.27+.73*value[:,:,None])*np.array([79,222,255])[None,None,:])
        a[:,:,3]=np.minimum(255,np.rint(a[:,:,3]*1.1))
        if Image.fromarray(a).getbbox():
            fumes.append(Image.fromarray(a))
    emit('rage_fumes',fumes,(44,36),4)


def finish_repair():
    wall=[image(f'assets/game/levels/stage_05/boss/hammer_1010/shield_wall_{i:02}.png').resize((380,190),NEAREST)
          for i in range(16)]
    emit('lower_shield_wall',wall,(190,95),4,spans=[spans(f,63) for f in wall[:12]])
    shield_hit=[flash(f) for f in wall[:12]]
    emit('lower_shield_wall_hit',shield_hit,(190,95),4)

    hud=registry('enemy_hud_art_1007c.js')['stage_05']
    hp=hud['variants']['boss']['hp']
    base=image(hud['path']).crop((hp[0],hp[1],hp[0]+hp[2],hp[1]+hp[3])).resize((352,10),NEAREST)
    value=np.asarray(base.convert('L')).astype(float)/255
    frames=[]
    for pulse in (0,.16,.32,.52,.74,.95):
        a=np.array(base)
        floor=np.array((12,66,123))+(np.array((31,134,192))-np.array((12,66,123)))*pulse
        hot=np.array((88,172,255))+(np.array((168,240,255))-np.array((88,172,255)))*pulse
        a[:,:,:3]=np.rint(floor+(hot-floor)*value[:,:,None])
        frames.append(Image.fromarray(a))
    emit('repair_hud',frames,(0,0),1)


def finish_eyes():
    # Existing shield and Chromium heads share a narrow painted V visor.
    # Separate plates include only the original colored pixels inside that V.
    material=cells(BASE['shield_pose'])
    motion=registry('chronos_motion_art_1206.js')
    eyes={}
    for name,poses,cx,cy in (
        ('shield_pose',material,168,85),
        ('chromium_identity',cells(BASE['chromium_identity']),168,85),
        ('motion_chrome',cells(motion['motion_chrome']),168,85),
        ('motion_gun',cells(motion['motion_gun']),168,85),
        ('unarmed_actor',cells(ART['unarmed_actor']),
         tuple(p[0] for p in ART['unarmed_actor']['eyes']),tuple(p[1]-3 for p in ART['unarmed_actor']['eyes'])),
        ('twin_actor',cells(ART['twin_actor']),
         tuple(p[0] for p in ART['twin_actor']['eyes']),tuple(p[1]-3 for p in ART['twin_actor']['eyes'])),
    ):
        variants=[]
        marks=[]
        for i,pose in enumerate(poses):
            x,y=(cx[i],cy[i]) if isinstance(cx,tuple) else (cx,cy)
            area=(x-14,y-8,x+14,y+10)
            px=np.array(pose.crop(area))
            r,g,b=px[:,:,:3].astype(int).transpose(2,0,1)
            yy,xx=np.indices(r.shape)
            crest=12-np.abs(xx-13.5)*.54
            inside=(np.abs(yy-crest)<=3.0)&(b>=133)&(b-r>=80)&(px[:,:,3]>225)
            if not inside.any():
                marks.append(None)
                continue
            marks.append([area[0],area[1],len(variants)])
            for level in (.06,.23,.47,.68,.87,1,.72,.36):
                lit=px.copy()
                lit[~inside]=0
                lit[inside,:3]=np.rint(px[inside,:3]+(np.array([122.,233.,255.])-px[inside,:3])*level)
                variants.append(Image.fromarray(lit))
        key='eyes_'+name
        emit(key,variants,(0,0),8,marks=marks)
        eyes[name]=key
    return eyes


def finish_rage_cannons(eyes):
    actors=('unarmed_actor','twin_actor')
    effects=('cannon_blast','cannon_muzzle','reactor_charge','reactor_muzzle','reactor_beam',
             'twin_charge_field','twin_charge_coil','twin_down_blaster','twin_growing_orb','twin_aerial_burst')
    values=(0,26,65,118,168,220,255)
    energy=((0,0,0),(23,2,15),(83,5,27),(169,16,42),(236,40,53),(255,120,81),(255,253,230))
    for name in (*actors,*effects):
        spec=ART[name]
        frames=[]
        for frame in cells(spec):
            if name in actors:
                frames.append(rage_body_plate(frame))
                continue
            a=np.array(frame)
            visible=a[:,:,3]>0
            hi=a[:,:,:3].max(axis=2)
            # Saturated blue can already have a max channel of 255. Use its
            # other channels to keep the colored field distinct from the white core.
            value=.52*hi+.48*a[:,:,:3].min(axis=2)
            for channel,stops in enumerate(zip(*energy)):
                a[:,:,channel][visible]=np.rint(np.interp(value[visible],values,stops))
            frames.append(Image.fromarray(a))
        emit('rage_'+name,frames,spec['pivot'],spec['cols'])

    # The held wave charge shares the authored red energy ramp and round
    # silhouette of the rage orb, with the original seven growth steps.
    source=cells(ART['rage_twin_growing_orb'])[-1]
    orb=source.crop(source.getbbox())
    frames=[]
    for size in (12,16,20,24,28,32,36):
        plate=Image.new('RGBA',(48,48))
        h=round(size*orb.height/orb.width)
        plate.paste(orb.resize((size,h),NEAREST),(24-size//2,24-h//2))
        frames.append(plate)
    emit('rage_wave_orb',frames,(24,24),7)

    for name in ('rage_unarmed_actor','rage_twin_actor','rage_wave_actor','rage_wave_actor_far','rage_kneel','rage_ignite'):
        forming=name in ('rage_kneel','rage_ignite')
        masks=[]
        for pose in cells(ART[name]):
            a=np.array(pose)
            mask=rage_lamp_pixels(a)
            if forming:
                # Include white emissive centers enclosed by blue lights, never adjacent armor.
                boundary=Image.fromarray(mask.astype(np.uint8)*255)
                ImageDraw.floodfill(boundary,(0,0),128)
                white=(a[:,:,:3].min(axis=2)>150)&(np.ptp(a[:,:,:3],axis=2)<=18)
                mask|=(np.array(boundary)==0)&(a[:,:,3]>0)&white
            a[~mask]=0
            masks.append(Image.fromarray(a))
        bounds=[m.getbbox() for m in masks]
        w=max(b[2]-b[0] for b in bounds if b)
        h=max(b[3]-b[1] for b in bounds if b)
        w+=w%2
        h+=h%2
        marks=[]
        frames=[]
        patches={}
        for mask,box in zip(masks,bounds):
            if not box:
                marks.append(None)
                continue
            patch=Image.new('RGBA',(w,h))
            patch.paste(mask.crop(box),(0,0))
            key=patch.tobytes()
            if key not in patches:
                patches[key]=len(frames)
                a=np.array(patch)
                inside=a[:,:,3]>0
                levels=(0,.16,.32,.52,.74,.95)
                rgb=a[inside,:3].astype(float)
                lip=inside&~np.asarray(patch.getchannel('A').filter(ImageFilter.MinFilter(3)),dtype=bool)
                for level in levels:
                    lit=a.copy()
                    dim=rgb*np.array([.46,.53,.61]) if forming else rgb*.79
                    peak=np.maximum(rgb,.55*rgb+.45*np.array([112,218,255]))
                    lit[inside,:3]=np.rint(dim*(1-level)+peak*level)
                    lit[lip,:3]=np.rint(lit[lip,:3]*(1-level**2*.62)+np.array([156,233,255])*level**2*.62)
                    frames.append(Image.fromarray(lit))
            marks.append([box[0],box[1],patches[key]])
        key=name+'_blue_lamps'
        emit(key,frames,(0,0),min(16,2048//w),marks=marks,ladder=True)
        eyes[name]=key


def finish_classic_rage_glow(name):
    spec=ART[name]
    source=cells(spec)
    radius=3 if name.endswith('_far') else 5
    forming=name=='rage_ignite'
    bounds=[(l-radius,t-radius,r+radius,b+radius) for l,t,r,b in (f.getbbox() for f in source)]
    w=max(r-l for l,_,r,_ in bounds)
    h=max(b-t for _,t,_,b in bounds)
    w+=w%2
    h+=h%2
    colors=((255,245,186),(255,162,62),(255,98,30),(236,54,18),(175,24,9))
    strengths=((.81,.48,0,0,0),(.96,.75,.49,.22,0),(1,.92,.73,.45,.25))
    frames=[]
    marks=[]
    cache={}
    for pose,box in zip(source,bounds):
        patch=Image.new('RGBA',(w,h))
        patch.paste(pose.crop(box),(0,0))
        key=patch.tobytes()
        if key not in cache:
            cache[key]=len(frames)
            a=np.array(patch)
            solid=a[:,:,3]>112
            source_mask=Image.fromarray(solid.astype(np.uint8)*255)
            # Small isolated sparks in the old cast plates don't own armor light.
            shape=source_mask.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(5))
            shape=Image.fromarray(np.minimum(np.asarray(shape),np.asarray(source_mask)))
            shells=[]
            prior=np.asarray(shape)>0
            for distance in range(1,radius+1):
                dilated=np.asarray(shape.filter(ImageFilter.MaxFilter(distance*2+1)))>0
                shells.append(dilated&~prior&(a[:,:,3]==0))
                prior=dilated
            rgb=a[:,:,:3].astype(float)
            value=rgb.max(axis=2)
            armor=solid&~rage_lamp_pixels(a)&(value>34)
            heat=np.interp(value,(34,70,132,200,255),(0,.36,.61,.80,.9))
            target=np.stack((np.minimum(255,143+.86*value),11+.51*value,8+.36*value),axis=2)
            for step,band in enumerate(strengths):
                glow=np.zeros_like(a)
                if not forming:
                    amt=heat*(.38,.63,.89)[step]
                    glow[armor]=a[armor]
                    glow[armor,:3]=np.rint((rgb+(np.maximum(rgb,target)-rgb)*amt[:,:,None])[armor])
                for layer,shell in enumerate(shells):
                    glow[shell]=(*colors[layer],round(255*band[layer]))
                frames.append(Image.fromarray(glow))
        marks.append([box[0],box[1],cache[key]])
    key=name+'_ember_glow'
    emit(key,frames,(0,0),min(14,2048//w),marks=marks)
    spec['rageGlow']=key


finish_opening_unfold()
finish_ball()
finish_regular()
finish_repair()
eyes=finish_eyes()
finish_rage_cannons(eyes)
for name in ('rage_ignite','rage_unarmed_actor','rage_twin_actor','rage_wave_actor','rage_wave_actor_far'):
    finish_classic_rage_glow(name)
(ROOT/'assets/chronos_finish_art_1206.js').write_text(
    "'use strict';\n/* Generated by _BUILD_SOURCE/build_chronos_finish_1206.py. */\n"
    'const CA1212_ART='+json.dumps(ART,separators=(',',':'))+';\n'
    'const CA1212_EYES='+json.dumps(eyes,separators=(',',':'))+';\n',encoding='utf8')
