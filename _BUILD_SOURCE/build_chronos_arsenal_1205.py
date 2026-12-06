"""Bake Chronos's registered unfold, rotary gun, tracers and attack effects."""
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter


ROOT = Path(__file__).resolve().parents[1]
FOLDER = ROOT / 'assets/game/shared/combat/chronos_arsenal_1205'
FOLDER.mkdir(exist_ok=True)
NEAREST = Image.Resampling.NEAREST
TURN_FRAMES = 36
UNFOLD_CELL = (336, 336)
UNFOLD_PIVOT = (168, 104)
CHROMIUM_UNIT = 1.1
CHROMIUM_LIGHT_PERIOD = 1.12
UNFOLD_SOURCE = ROOT / '_ART_SOURCES' / 'chronos_unfold_1205'
HEADINGS = tuple(range(-60, 61, 10))
ACTOR_CORE = (128, 97)
HELD_SOCKET = 78


def registry(name):
    text = (ROOT / 'assets' / name).read_text(encoding='utf-8-sig')
    return json.JSONDecoder().raw_decode(text.split('=', 1)[1].lstrip())[0]


CHRONOS = registry('chronos_modular_art_1023.js')
SHIP = registry('boss_ship_forms_art_1111.js')['chronus-transform']
ORIGINAL_CHRONOS = registry('chronos_beam_art_1025.js')
ACTING = registry('hammer_acting_art_1021.js')


def chronos_cell(bank, frame=0):
    entry = CHRONOS['banks'][bank][frame]
    x, y, w, h = entry['cell']
    with Image.open(ROOT / CHRONOS['sheets'][entry['sheet']]['path']) as sheet:
        return sheet.convert('RGBA').crop((x, y, x+w, y+h))


def original_chronos_cell(bank, frame):
    entry = ORIGINAL_CHRONOS['banks'][bank][frame]
    x, y, w, h = entry['cell']
    source = next(s['path'] for s in ORIGINAL_CHRONOS['sheets'].values()
                  if s['path'].endswith('/'+entry['sheet']+'.webp'))
    with Image.open(ROOT / source) as sheet:
        return sheet.crop((x, y, x+w, y+h)).convert('RGBA')


def rotor_turn(master, angle):
    src = np.asarray(master)
    out = src.copy()
    yy, xx = np.indices(src.shape[:2])
    # Map the painted flutes across the cylindrical shaft. The collars and receiver stay fixed.
    for start, stop in [(85, 111), (120, 145)]:
        area = (yy >= start) & (yy < stop) & (xx >= 38) & (xx <= 68) & (src[:, :, 3] > 0)
        theta = np.arcsin(np.clip((xx[area] - 53.5) / 15.5, -1, 1)) + angle
        sample_x = np.rint(47 + (theta / (math.tau / 5) % 1) * 13).astype(int)
        out[area] = src[yy[area], sample_x]
    # The authored bore plate rotates as one disk about its projected axis.
    u, v = (xx-53.5)/19.5, (yy-169.5)/14.0
    inside = (u*u + v*v <= 1) & (src[:, :, 3] > 0)
    cs, sn = math.cos(angle), math.sin(angle)
    sx = np.rint(53.5 + (u[inside]*cs + v[inside]*sn)*19.5).astype(int)
    sy = np.rint(169.5 + (-u[inside]*sn + v[inside]*cs)*14).astype(int)
    old = out[inside]
    new = src[sy, sx]
    old[:, :3] = np.where(new[:, 3:] > 0, new[:, :3], old[:, :3])
    out[inside] = old
    out[:, :, 3] = src[:, :, 3]
    return Image.fromarray(out)


# Only poses used by the native encounter receive light layers. Middle depth
# poses are held in the source atlas for previews; the fight enters at either end.
LAMP_BANKS = {
    'unfold_identity': (False, True, range(7,15)),
    'activation_toss': (False, False, None),
    'activation_chant': (False, False, None),
    'activation_call': (False, False, None),
    'activation_catch': (True, False, None),
    'activation_speech': (True, False, None),
    'chromium_identity': (True, True, (6,)),
    'chromium_identity_fold': (True, False, None),
    'chromium_hover_toss': (True, False, None),
    'chromium_hover': (True, True, (*range(15),*range(120,135))),
    'shield_pose': (True, True, None),
    'repair_down': (True, False, (6,7,8,9,10,11)),
    'spike_fold': (True, False, None),
    'spike_roll': (True, False, None),
}
LAMP_SOURCES = {}


def emit(name, frames, pivot, cols):
    if name in LAMP_BANKS:
        LAMP_SOURCES[name]=(frames,pivot)
    w, h = frames[0].size
    assert w % 2 == h % 2 == 0
    atlas = Image.new('RGBA', (w*cols, h*math.ceil(len(frames)/cols)))
    for i, frame in enumerate(frames):
        assert frame.size == (w, h) and frame.getbbox(), (name, i)
        atlas.paste(frame, (i % cols * w, i // cols * h))
    path = FOLDER / f'{name}.webp'
    atlas.save(path, lossless=True, exact=True)
    return dict(path=path.relative_to(ROOT).as_posix(), w=w, h=h, cols=cols, pivot=pivot, count=len(frames))


def trim_frames(frames, box):
    x,y,r,b=box
    for frame in frames:
        l0,t0,r0,b0=frame.getbbox()
        assert x<=l0 and y<=t0 and r0<=r and b0<=b,(box,frame.getbbox())
    return [frame.crop(box) for frame in frames],(UNFOLD_PIVOT[0]-x,UNFOLD_PIVOT[1]-y)


def hit_plate(source):
    white = Image.new('RGBA', source.size, 'white')
    white.putalpha(source.getchannel('A'))
    return white


def chrome_hit(source, red=False):
    """Bright impact edges over the exact combat palette and silhouette."""
    pixels = np.array(source)
    rgb = pixels[:,:,:3].astype(float)
    grey = np.array(source.convert('L')).astype(float)
    alpha = pixels[:,:,3]
    fine_edge = alpha.astype(int)-np.asarray(source.getchannel('A').filter(ImageFilter.MinFilter(3))).astype(int)
    mask = np.maximum(np.clip((grey-87)/147,0,1)*.83,np.clip(fine_edge/255,0,1)*.87)
    mask *= alpha>120
    tint = np.array((255,72,62) if red else (245,251,255))
    pixels[:,:,:3] = np.rint(rgb+(tint-rgb)*mask[:,:,None]).astype(np.uint8)
    return Image.fromarray(pixels)


def hit_spans(source):
    opaque = np.asarray(source.getchannel('A')) > 96
    return [np.flatnonzero(np.diff(np.r_[False, row, False])).tolist() for row in opaque]


def registered(source, core, size, pivot):
    x, y = pivot[0]-core[0], pivot[1]-core[1]
    l, t, r, b = source.getbbox()
    assert 0 <= x+l < x+r <= size[0] and 0 <= y+t < y+b <= size[1], (size, core, pivot, source.getbbox())
    plate = Image.new('RGBA', size)
    plate.paste(source, (x, y))
    return plate


def register_pose(source, core, depth):
    return registered(source, core, UNFOLD_CELL, (UNFOLD_PIVOT[0], UNFOLD_PIVOT[1]+depth))


def resized(source, scale):
    return source.resize(tuple(round(v*scale) for v in source.size), NEAREST)


def sheet_cells(path, cols, rows):
    with Image.open(path) as sheet:
        xs = np.rint(np.linspace(0, sheet.width, cols+1)).astype(int)
        ys = np.rint(np.linspace(0, sheet.height, rows+1)).astype(int)
        return [sheet.crop((xs[x], ys[y], xs[x+1], ys[y+1])).convert('RGBA')
                for y in range(rows) for x in range(cols)]


def clean_cel(image):
    # Eliminate the generator's faint matte fringe. Keep the actual armor pixels.
    pixels = np.asarray(image).copy()
    pixels[pixels[:, :, 3] < 105] = 0
    pixels[:, :, 3] = np.where(pixels[:, :, 3] >= 245, 255, pixels[:, :, 3])
    return Image.fromarray(pixels)


def polygon_mask(size, points):
    mask = Image.new('1', size)
    ImageDraw.Draw(mask).polygon(points, fill=1)
    return np.asarray(mask)


def original_armed_anatomy():
    body = original_chronos_cell('power_red', 0)
    guard = original_chronos_cell('cast', 0)
    head_region = [(95,26),(160,26),(160,60),(151,75),(141,83),(113,83),(102,75),(95,60)]
    area = polygon_mask(body.size, head_region)
    pixels = np.asarray(body).copy()
    pixels[area] = 0
    head = np.asarray(guard).copy()
    head[~area] = 0
    head_art = Image.fromarray(head)
    plate = Image.fromarray(pixels)
    plate.alpha_composite(head_art,(0,3))

    # Bring the existing bent wrists onto the gun's grips. The shoulders,
    # forearm roots, legs and center reactor retain the source pose.
    grip = np.zeros_like(pixels)
    rear = np.asarray(plate).copy()
    arms = np.zeros_like(rear)
    masks = [
        ([(70,111),(95,112),(100,126),(102,139),(113,148),(107,164),(88,163),(73,145)],1),
        ([(187,111),(160,112),(158,126),(153,139),(145,148),(151,164),(171,163),(185,145)],-1),
    ]
    for outline,sign in masks:
        selection = polygon_mask(body.size,outline) & (rear[:,:,3]>0)
        for y in range(111,165):
            cols = np.flatnonzero(selection[y])
            new = cols + sign*round(12*min(1,max(0,(y-116)/34)))
            arms[y,new] = rear[y,cols]
            if y>=137:
                grip[y,new] = rear[y,cols]
            rear[y,cols] = 0
    behind = Image.fromarray(rear)
    behind.alpha_composite(Image.fromarray(arms))
    return behind, Image.fromarray(grip), head_art


def armor_material(source, chromium=False):
    a = np.asarray(source).copy()
    r,g,b = np.moveaxis(a[:,:,:3].astype(float),-1,0)
    metal = (r>g+8)&(r>b+10)&(a[:,:,3]>0)
    light = (r[metal]*.83+g[metal]*.17)/255
    if chromium:
        value = 255*(light**.64)
        metals = (value*.94,value*.98,value)
    else:
        value = 215*(light**1.17)
        metals = (value*.88,value*.94,value)
    a[metal,:3]=np.rint(np.column_stack(metals)).astype(np.uint8)
    return Image.fromarray(a)


def build_armed_stance(source, chromium, sheet):
    # Preserve the live helmet, reactor, forearms and grip sockets. Replace
    # the wide legs with the planted, vertically articulated pose.
    cel,x,y=(5,224,164) if chromium else (1,256,162)
    scale=.43
    legs=register_pose(resized(clean_cel(sheet[cel]),scale),(round(x*scale),round(y*scale)),19)
    new=np.array(legs)
    old=np.array(source)
    yy,xx=np.indices(old.shape[:2])
    lower=(yy>=176)&((np.abs(xx-168)>=17)|(yy>=252))
    if not chromium:
        rgb=new[:,:,:3].astype(float)
        neutral=(rgb.max(axis=2)-rgb.min(axis=2))<35
        new[neutral,:3]=np.rint(rgb[neutral]*.72).astype(np.uint8)
    old[lower]=new[lower]
    if chromium:
        shoulders=(yy>=89)&(yy<=112)&(np.abs(xx-168)>=32)
        old[shoulders & (new[:,:,3]>0)]=new[shoulders & (new[:,:,3]>0)]
    return Image.fromarray(old)


def remap_material(source, red=False, eye=None):
    """Royal-blue armor and teal LEDs, with a distinct sapphire visor."""
    out=np.array(source)
    r,g,b=out[:,:,:3].astype(float).transpose(2,0,1)
    opaque=out[:,:,3]>0
    lamp=(b>r+27)&(b>57)&(g>r+13)&opaque
    metal=((r>g+14)&(r>b+11) if red else
           np.maximum.reduce((r,g,b))-np.minimum.reduce((r,g,b))<54)&opaque&~lamp
    steps=(0,24,67,122,170,219,255)
    colors=((0,0,0),(9,14,29),(18,34,92),(35,68,173),(54,100,222),(133,171,255),(239,248,255))
    for j,c in enumerate(zip(*colors)):
        out[:,:,j][metal]=np.interp(np.maximum.reduce((r,g,b))[metal],steps,c).astype(np.uint8)
    out[:,:,0][lamp]=np.minimum(240,r[lamp]*.86+7)
    out[:,:,1][lamp]=np.minimum(255,b[lamp]*.86+12)
    out[:,:,2][lamp]=np.minimum(255,b[lamp]*.69+g[lamp]*.22+4)
    if eye is not None:
        x,y,w,h=eye
        yy,xx=np.indices(r.shape)
        visor=lamp&(xx>=x)&(xx<x+w)&(yy>=y)&(yy<y+h)
        out[:,:,0][visor]=r[visor]
        out[:,:,1][visor]=g[visor]*.65
        out[:,:,2][visor]=np.minimum(255,b[visor]*1.12)
    return Image.fromarray(out)


def phrase_masters():
    # Register at the visor and the aperture, never at the moving chin.
    faces=[]
    for i,src in enumerate(sheet_cells(UNFOLD_SOURCE/'phrase-face.png',4,3)):
        src=clean_cel(src)
        l,t,r,b=src.getbbox()
        face=resized(src.crop((l,t,r,b)),.179)
        pixels=np.array(face)
        r,g,b=pixels[:,:,:3].astype(int).transpose(2,0,1)
        yy=np.indices(r.shape)[0]
        visor=(yy<33)&(g>r+25)&(b>r+35)&(pixels[:,:,3]>0)
        pixels[:,:,1][visor]=(g[visor]*.66).astype(np.uint8)
        pixels[:,:,2][visor]=np.minimum(255,b[visor]*1.18).astype(np.uint8)
        faces.append(Image.fromarray(pixels))
    # The bezel is fixed. Only the painted iris inside it changes.
    jewels=[]
    for cel in sheet_cells(UNFOLD_SOURCE/'phrase-reactor.png',4,2):
        raw=clean_cel(cel)
        x,y,r,b=raw.getbbox()
        jewel=resized(raw.crop((x,y,r,b)),.153)
        frame=registered(jewel,(jewel.width//2,19),UNFOLD_CELL,(168,123))
        if jewels:
            a=np.array(jewels[0])
            yy,xx=np.indices(a.shape[:2])
            iris=(xx-168)**2+(yy-123)**2<=10**2
            a[iris]=np.asarray(frame)[iris]
            frame=Image.fromarray(a)
        jewels.append(frame)
    jewels=[remap_material(frame) for frame in jewels]
    return faces,jewels


def speaking_pose(body,index,armored=False):
    frame=body.copy()
    face=FACES[index]
    if armored:
        face=remap_material(face,eye=(0,23,face.width,10))
    frame.alpha_composite(face,(168-face.width//2,60))
    return frame


def teal_lamps(source):
    pixels=np.asarray(source)
    r,g,b=pixels[:,:,:3].astype(float).transpose(2,0,1)
    return ((g>=74)&(g-r>=31)&(g>=b*.82)&(b>=56)&(pixels[:,:,3]>=150))


def shade_lamps(source, drive, teal=True):
    """Cycle the painted lamp colors on their original pixels and alpha."""
    pixels=np.array(source)
    mask=(drive>0)&(pixels[:,:,3]>0)
    level=np.clip(drive[mask],0,1)[:,None]
    rgb=pixels[:,:,:3]
    original=rgb[mask].astype(float)
    intensity=np.clip(original.max(axis=1)/255*(1+.14*level[:,0]),0,1)
    stops=(0,.30,.55,.78,1)
    teal_ramp=((0,14,18),(2,103,88),(13,205,181),(84,255,226),(224,255,250))
    blue_ramp=((0,9,25),(15,65,156),(30,153,255),(91,222,255),(223,250,255))
    target=np.column_stack([np.interp(intensity,stops,channel)
                            for channel in zip(*(teal_ramp if teal else blue_ramp))])
    rgb[mask]=np.rint(original+(target-original)*level).astype(np.uint8)
    return Image.fromarray(pixels)


def chromium_lit(source, amount):
    return shade_lamps(source,teal_lamps(source)*amount)


def animate_lamp_colors(source, mask, level, teal):
    """Shade only the original opaque lamp pixels, retaining the painted gradient."""
    image=np.array(source)
    rgb=image[:,:,:3]
    bright=np.asarray(shade_lamps(source,mask.astype(float),teal))[:,:,:3]
    low=rgb[mask].astype(float)*np.array((.44,.53,.65))
    blend=np.clip(level[mask],0,1)[:,None]
    rgb[mask]=np.rint(low+(bright[mask]-low)*blend).astype(np.uint8)
    return Image.fromarray(image)


def build_pose_lamps(assets):
    """Pack eight authored light phases in each strip, with optional energized phases."""
    size=2048
    pages=[]
    seen={}
    sheet=Image.new('RGBA',(size,size))
    left=top=row=width=height=0

    def finish_page():
        nonlocal sheet,left,top,row,width,height
        if height:
            page=f'chromium_lamps_{len(pages)}'
            frame=sheet.crop((0,0,width+(width%2),height+(height%2)))
            assets[page]=emit(page,[frame],(0,0),1)
            pages.append(page)
        sheet=Image.new('RGBA',(size,size))
        left=top=row=width=height=0

    for bank,(frames,pivot) in LAMP_SOURCES.items():
        teal,boost,selection=LAMP_BANKS[bank]
        lookup={}
        for index in (range(len(frames)) if selection is None else selection):
            if index>=len(frames):
                continue
            source=frames[index]
            rgba=np.array(source)
            r,g,b=rgba[:,:,:3].astype(int).transpose(2,0,1)
            yy,xx=np.indices(r.shape)
            # The speech grille and visor remain part of the original acting.
            # Only the painted armor/torso lamps join the power cycle.
            lamps=teal_lamps(source) if teal else (b>=109)&(b-r>=36)&(g>=50)
            mask=lamps&(rgba[:,:,3]==255)&(yy>=pivot[1]+2)
            if not mask.any():
                continue
            core=mask&((xx-pivot[0])**2+(yy-pivot[1]-19)**2<=17**2)
            rgba[~mask]=0
            colors=Image.fromarray(rgba)
            box=colors.getbbox()
            x,y,right,bottom=box
            w,h=right-x,bottom-y
            src=colors.crop(box)
            mask=mask[y:bottom,x:right]
            core=core[y:bottom,x:right]
            token=(w,h,teal,boost,src.tobytes(),core.tobytes())
            if token not in seen:
                sw,sh=8*w,h*(2 if boost else 1)
                assert sw<=size and sh<=size,(bank,w,h)
                if left+sw>size:
                    left=0;top+=row;row=0
                if top+sh>size:
                    finish_page()
                ys=np.indices((h,w))[0]
                for hot in range(2 if boost else 1):
                    for phase in range(8):
                        a=phase*math.tau/8
                        sweep=.5+.5*np.cos(a-ys/19)
                        reactor=.5+.5*math.cos(a)
                        cold=np.where(core,.20+.80*reactor,.24+.74*sweep)
                        power=np.where(core,.68+.32*reactor,.48+.52*sweep) if hot else cold
                        light=animate_lamp_colors(src,mask,power,teal)
                        sheet.paste(light,(left+phase*w,top+hot*h))
                seen[token]=(len(pages),left,top)
                width=max(width,left+sw);height=max(height,top+sh)
                left+=sw;row=max(row,sh)
            page,sx,sy=seen[token]
            lookup[index]=[page,sx,sy,w,h,x,y,int(boost)]
        if lookup:
            assets[bank]['lamps']=lookup
    finish_page()


def build_activation_acting(chromium,rotor):
    def graphite(source):
        pixels=np.array(source)
        rgb=pixels[:,:,:3].astype(float)
        metal=(rgb.max(axis=2)-rgb.min(axis=2))<39
        pixels[metal,:3]=np.rint(rgb[metal]*.67).astype(np.uint8)
        return Image.fromarray(pixels)

    # A single planted pelvis and stance for all acting, including the catch.
    donor=sheet_cells(UNFOLD_SOURCE/'activation-acting.png',4,2)[5]
    legs=np.array(register_pose(resized(clean_cel(donor),.497),(111,66),19))
    legs[:162]=0
    poses=[]
    for i,src in enumerate(sheet_cells(UNFOLD_SOURCE/'phrase-acting.png',4,3)):
        chest=((183,197),(182,197),(182,197),(183,197),
               (183,196),(181,196),(183,196),(183,195),
               (183,197),(182,197),(183,197),(183,196))[i]
        pose=register_pose(resized(clean_cel(src),.45),tuple(round(v*.45) for v in chest),19)
        plate=Image.fromarray(legs)
        plate.alpha_composite(pose)
        poses.append(speaking_pose(plate,0))
    raised=poses[6]
    # Timed exposure sheets, in ms from the start of each mastered recording.
    # Leave the pause before Activate and the trailing radio reverb closed.
    chant=[(0,1),(55,3),(110,5),(175,3),(230,2),(275,0),(315,1),(360,6),
           (405,5),(460,2),(505,0),(555,1),(600,5),(665,8),(715,6),(765,2),(820,0)]
    call=[(0,1),(45,2),(85,3),(140,6),(185,4),(220,2),(270,3),(315,1),(355,0),
          (390,5),(440,8),(490,6),(540,2),(590,4),(645,1),(690,3),(750,5),(800,2),
          (855,1),(905,7),(1240,1),(1280,10),(1330,5),(1370,1),(1420,2),(1470,6),
          (1510,8),(1550,10),(1590,3),(1635,1),(1685,11)]
    rock=[(0,2),(45,5),(95,6),(140,1),(175,0),(220,2),(260,3),(305,10),
          (355,8),(395,3),(440,1),(490,11)]
    def performance(name,source,track,armored):
        seq=[]
        for ms,index in track:
            f=speaking_pose(source,index,armored)
            seq.append(chromium_lit(f,.80) if armored else graphite(f))
        frames,pivot=trim_frames(seq,(96,32,240,280))
        bank=emit(name,frames,pivot,6)
        bank['starts']=[ms for ms,_ in track]
        return bank
    # Lock the grip into each pair of painted palms for the entire lift
    # and recovery. No free-moving gun overlay while the hands are attached.
    native=resized(rotor[0],62/rotor[0].width)
    def held(i,armored):
        frame=poses[i].copy()
        if armored:
            frame=remap_material(frame,eye=(154,81,28,12))
            frame.alpha_composite(JEWELS[-1])
        else:
            frame=graphite(frame)
        y,reach={0:(166,17),1:(149,24),10:(128,27),3:(102,39),9:(73,33)}[i]
        # The narrow shaft of the native handle continues behind the thumbs.
        hands=frame.copy()
        for direction in (-1,1):
            handle=native.crop((10,23,19,30) if direction<0 else (43,23,52,30))
            for offset in range(14,reach,7):
                frame.alpha_composite(handle,(168+direction*offset-4,y-3))
        frame.alpha_composite(native,(137,y-26))
        for direction in (-1,1):
            x=168+direction*reach
            frame.alpha_composite(hands.crop((x-7,y-8,x+7,y+8)),(x-7,y-8))
        return chromium_lit(frame,.78) if armored else frame
    toss=[held(i,False) for i in (0,1,10,3)]+[graphite(poses[i]) for i in (9,4,5,6)]
    blue_toss=[held(i,True) for i in (0,1,10,3)]
    catch=[]
    for i in (6,5,4,9):
        f=remap_material(poses[i],eye=(154,81,28,12))
        f.alpha_composite(JEWELS[-1])
        catch.append(chromium_lit(f,.82))
    catch.extend(held(i,True) for i in (9,3,10,1,0))
    catch.append(chromium_lit(chromium,.82))
    yaw=sheet_cells(UNFOLD_SOURCE/'chaingun-depth.png',4,2)
    axle=((223,207),(220,206),(219,205),(224,205),(223,207),(217,207),(216,207),(222,206))
    pivot=(80,80)
    depth=[registered(resized(clean_cel(src),.325),(round(x*.325),round(y*.325)),(160,160),pivot)
           for src,(x,y) in zip(yaw,axle)]
    depth[0]=registered(native,(31,62),(160,160),pivot)
    gun=[rotated(shape,pivot,i*11.25) for shape in depth for i in range(32)]
    assets={
        'chromium_hover_toss':emit('chromium_hover_toss',blue_toss,UNFOLD_PIVOT,4),
        'activation_toss':emit('activation_toss',toss,UNFOLD_PIVOT,4),
        'activation_chant':performance('activation_chant',raised,chant,False),
        'activation_call':performance('activation_call',raised,call,False),
        'activation_catch':emit('activation_catch',catch,UNFOLD_PIVOT,5),
        'activation_speech':performance('activation_speech',chromium,rock,True),
        'activation_gun':emit('activation_gun',gun,pivot,12),
    }
    assets['activation_gun'].update(depth=8,turn=32)
    for key,grips in [('activation_toss',(166,149,128,102)),('chromium_hover_toss',(166,149,128,102)),('activation_catch',(None,None,None,None,73,102,128,149,166,182))]:
        assets[key]['grips']=[None if y is None else y-104 for y in grips]
    return graphite(raised),remap_material(raised,eye=(154,81,28,12)),assets


def build_chromium_assembly(regular,chromium):
    # Masks follow the live plate seams. Each chrome plate gets a measured
    # socket, its own approach and a separate lock on the authored frame clock.
    boot=[(112,231),(151,233),(154,268),(109,268)]
    shin=[(119,198),(152,199),(152,232),(115,236)]
    hip=[(122,174),(151,171),(154,203),(117,203)]
    bracer=[(105,124),(129,124),(143,150),(141,165),(100,165)]
    shoulder=[(107,93),(141,94),(145,114),(136,122),(109,120)]
    crown=[(144,56),(190,56),(190,86),(183,101),(153,101),(144,86)]
    torso=[(146,134),(189,134),(198,150),(185,174),(151,174),(141,151)]
    def right(points):
        return [(336-x,y) for x,y in points]
    parts=[
        ('left boot',.64,(137,245),(-78,52),24,boot),
        ('right boot',.88,(198,246),(77,50),-24,right(boot)),
        ('left shin',1.10,(135,216),(-97,37),37,shin),
        ('right shin',1.34,(201,216),(97,36),-37,right(shin)),
        ('left hip',1.55,(141,193),(-89,20),25,hip),
        ('right hip',1.76,(195,193),(90,20),-25,right(hip)),
        ('left bracer',2.01,(125,154),(-93,-23),-37,bracer),
        ('right bracer',2.23,(214,72),(79,-17),37,[(192,40),(237,40),(237,88),(208,113),(190,91)]),
        ('left shoulder',2.47,(127,108),(-84,-49),-32,shoulder),
        ('right shoulder',2.70,(196,107),(84,-44),32,right(shoulder)),
        ('waist armor',2.93,(168,151),(0,112),0,torso),
        ('crown',3.10,(167,78),(23,-31),-25,crown),
        ('reactor',3.50,(168,123),(0,-68),0,None),
    ]
    base=np.asarray(regular)
    fitted=np.asarray(chromium)
    plates=[]
    for label,lock,socket,offset,angle,outline in parts[:-1]:
        # Carry complete contiguous metal including its colored inlays and dark seams.
        region=polygon_mask(UNFOLD_CELL,outline)&(fitted[:,:,3]>0)
        pixels=fitted.copy()
        pixels[~region]=0
        part=Image.fromarray(pixels)
        bounds=part.getbbox()
        assert bounds,label
        plates.append((lock,region,socket,offset,angle,chromium_lit(part,.58),bounds))

    duration,climax,count=4.44,3.50,108
    # Two machined halves close horizontally without crossing the visor.
    halves=[]
    for side in (-1,1):
        a=np.array(JEWELS[0])
        if side<0: a[:,168:]=0
        else: a[:,:168]=0
        halves.append((side,Image.fromarray(a)))
    yy,xx=np.indices((UNFOLD_CELL[1],UNFOLD_CELL[0]))
    ypos=yy[:,:1]
    core_area=(xx-168)**2+(yy-123)**2<13**2
    r,g,b=base[:,:,:3].astype(int).transpose(2,0,1)
    charge_mask=(b>=128)&(b-r>35)&(g>72)&(base[:,:,3]>=150)&core_area
    armor_lamps=teal_lamps(chromium)
    entry_scales=[1+(CHROMIUM_UNIT-1)*u for u in (0,.25,.55,.82)]
    cels=[]
    for i in range(count):
        t=i/count*duration
        body=base.copy()
        moving=[]
        installed=np.zeros(armor_lamps.shape,dtype=np.float32)
        for lock,region,socket,(dx,dy),angle,part,(_,top,_,bottom) in plates:
            if t>=lock:
                body[region]=fitted[region]
                age=t-lock
                # The LED kicks on at contact and stays powered. The sheen
                # traveling up the metal is a separate effect.
                power=.48+.39*math.sin(t*math.tau/CHROMIUM_LIGHT_PERIOD-(bottom-120)/44)+.27*max(0,1-age/.42)
                lamps=region&armor_lamps&~core_area
                installed[lamps]=np.maximum(installed[lamps],power)
                if age<.34:
                    center=bottom-(bottom-top+3)*age/.34
                    shine=np.maximum(0,1-np.abs(ypos-center)/6)*.81
                    rgb=body[:,:,:3]
                    rgb[region]=np.rint(rgb[region]+(np.array((194,235,255))-rgb[region])
                                        *np.broadcast_to(shine,region.shape)[region,None]).astype(np.uint8)
            elif t>=lock-.49:
                remaining=lock-t
                jitter=0
                if remaining>=.23:
                    u=(remaining-.23)/.26
                    travel=.17+.83*u*u*(3-2*u)
                elif remaining>.08:
                    travel=.17
                    jitter=math.sin(remaining*133)*3
                else:
                    travel=.17*(remaining/.08)
                xf,yf=round(dx*travel+jitter),round(dy*travel-jitter*.6)
                moving.append((rotated(part,socket,angle*travel+jitter),(xf,yf)))
        age=t-climax
        pulse=.54+.46*math.cos(t*math.tau/CHROMIUM_LIGHT_PERIOD)
        frame=Image.fromarray(body)
        if age<0:
            frame=animate_lamp_colors(frame,installed>0,installed,True)
            frame=animate_lamp_colors(frame,charge_mask,np.full(charge_mask.shape,pulse),False)
        for part,at in moving:
            frame.alpha_composite(part,at)
        if -.48<=age<0:
            distance=16+111*max(0,(-age-.23)/.25)**2 if age<-.23 else (
                16+2*math.sin(age*132) if age<-.08 else -age*200)
            for side,piece in halves:
                frame.alpha_composite(chromium_lit(piece,.53),(side*round(distance),0))
        elif age>=0:
            # Unassigned seams stay anchored. The only traveling material is the bezel.
            frame=chromium.copy()
            index=min(7,max(0,int((age-.10)*12)))
            jewel=np.array(JEWELS[index])
            band=np.maximum(0,1-np.abs(ypos-(141-119*age))/5)*.86
            mask=(jewel[:,:,3]>0)&(np.abs(np.arange(336)-168)[None,:]>10)
            rgb=jewel[:,:,:3]
            rgb[mask]=np.rint(rgb[mask]+(np.array((210,247,255))-rgb[mask])
                              *np.broadcast_to(band,mask.shape)[mask,None]).astype(np.uint8)
            frame.alpha_composite(Image.fromarray(jewel))
            painted=teal_lamps(frame)
            surge=1+.14*max(0,1-abs(age-.38)/.28)
            # Preserve the dark iris slats and only energize its painted blue facets.
            r,g,b=np.asarray(frame)[:,:,:3].astype(int).transpose(2,0,1)
            core=core_area&(g>=46)&(g-r>=22)&(b>=52)&(np.asarray(frame)[:,:,3]>=150)
            lamps=(painted&~core_area)|core
            drive=np.where(core,pulse*surge,.53+.41*np.cos(t*math.tau/CHROMIUM_LIGHT_PERIOD-yy/44))
            frame=animate_lamp_colors(frame,lamps,drive,True)
        # Open at the spellcasting pose's original size, then leave the plate
        # sockets and traveling pieces at a common size for the entire fit.
        if i<4:
            relative=entry_scales[i]/CHROMIUM_UNIT
            frame=registered(resized(frame,relative),tuple(round(p*relative) for p in UNFOLD_PIVOT),
                             UNFOLD_CELL,UNFOLD_PIVOT)
        cels.append(frame)
    assembly=emit('chromium_assembly',cels,UNFOLD_PIVOT,10)
    assembly.update(duration=duration,climax=climax,unitScale=CHROMIUM_UNIT,lightPeriod=CHROMIUM_LIGHT_PERIOD,
                    locks=[[name,t,x-UNFOLD_PIVOT[0],y-UNFOLD_PIVOT[1]]
                           for name,t,(x,y),*rest in parts])
    return assembly


def build_actor(rotor):
    rear,grip,head = original_armed_anatomy()
    width = 62
    scale = width/rotor[0].width
    pivot = (round(54*scale),round(46*scale))
    barrels = [resized(f,scale) for f in rotor]
    stances=sheet_cells(UNFOLD_SOURCE/'armed-stance.png',3,2)
    frames = []
    for chrome in (False,True):
        plate = register_pose(armor_material(rear,chrome),ACTOR_CORE,19)
        plate = build_armed_stance(plate,chrome,stances)
        grip_plate=register_pose(armor_material(grip,chrome),ACTOR_CORE,19)
        if chrome:
            plate=remap_material(plate,eye=(150,77,36,25))
            grip_plate=remap_material(grip_plate)
        plate.alpha_composite(barrels[0],(UNFOLD_PIVOT[0]-pivot[0],UNFOLD_PIVOT[1]+HELD_SOCKET-pivot[1]))
        plate.alpha_composite(grip_plate)
        frames.append(plate)
    regular,chromium = frames
    chromium=speaking_pose(chromium,0,True)
    chromium.alpha_composite(JEWELS[-1])
    plating = [Image.blend(regular,chromium,u) for u in (.22,.49,.78,1)]
    ladder = [chromium_lit(chromium,a) for a in (.48,.65,.82,.90,.98,1.06)]
    armor = emit('chromium_identity',plating+ladder,UNFOLD_PIVOT,5)
    armor['core'] = [0,19]
    armor['muzzle'] = [0,HELD_SOCKET+round(172*scale)-pivot[1]]
    armor['spans'] = hit_spans(chromium)
    cut = 48   # lower rotary section, below both wrists in every phase
    lower = [f.crop((0,cut,width,f.height)) for f in barrels]
    assert len({f.tobytes() for f in lower}) == TURN_FRAMES
    return regular,chromium,head,{
        'chromium_identity': armor,
        'chromium_identity_hit': emit('chromium_identity_hit',[hit_plate(ladder[2])],UNFOLD_PIVOT,1),
        'held_rotor': emit('held_rotor',lower,(pivot[0],pivot[1]-HELD_SOCKET-cut),9)
    }


def build_shield_acting(chromium):
    raise_sheet=sheet_cells(UNFOLD_SOURCE/'repair-raise.png',4,2)
    anchors=((213,120),(212,117),(213,120),(214,119),
             (213,114),(213,114),(213,114),(213,117))
    # Keep the live helm, waist, stance and rotary gun at their established
    # pivots. The new frames replace the free arm from its shoulder seam.
    seam=polygon_mask(UNFOLD_CELL,[(192,87),(219,78),(295,77),(299,180),(187,184),
                                  (189,168),(186,151),(188,130),(192,115)])
    raise_frames=[chromium]
    for cel,anchor in zip(raise_sheet[1:],anchors[1:]):
        pose=register_pose(resized(clean_cel(cel),.485),tuple(round(v*.485) for v in anchor),19)
        result=np.array(chromium)
        result[seam]=np.asarray(pose)[seam]
        raise_frames.append(Image.fromarray(result))
    body=emit('shield_pose',[chromium_lit(f,.82) for f in raise_frames],UNFOLD_PIVOT,4)
    body['spans']=[hit_spans(f) for f in raise_frames]

    fall_sheet=sheet_cells(UNFOLD_SOURCE/'repair-fall.png',4,3)
    chest=((181,110),(195,91),(198,125),(195,175),
           (195,178),(192,181),(192,160),(180,128),
           (186,133),(181,114),(182,109),(181,109))
    # Register against the planted floor of each authored row. The pelvis
    # and reactor move with the source pose instead of being pinned in place.
    floor=(325,314,333)
    scale=.612
    down=[raise_frames[-1]]
    sockets=[[0,19]]
    for i in range(1,11):
        source=clean_cel(fall_sheet[i])
        # Border fragments in the source are transparency matte remnants.
        rgba=np.asarray(source).copy()
        rgba[:3]=0;rgba[-3:]=0;rgba[:,:3]=0;rgba[:,-3:]=0
        source=Image.fromarray(rgba)
        anchor=(round(181*scale),round(floor[i//4]*scale))
        pose=registered(resized(source,scale),anchor,UNFOLD_CELL,(168,256))
        dx=round(chest[i][0]*scale)-anchor[0]
        dy=256+round(chest[i][1]*scale)-anchor[1]-UNFOLD_PIVOT[1]
        sockets.append([dx,dy])
        yy,xx=np.indices(UNFOLD_CELL)
        core=(xx-168-dx)**2+(yy-104-dy)**2<12**2
        pixels=np.array(pose)
        lamp=teal_lamps(pose)&core
        # Fade the damaged iris while retaining its actual dark metal slats.
        dim=(.58,.50,.42,.34,.38,.43,.50,.60,.70,.84)[i-1]
        pixels[:,:,:3][lamp]=np.rint(pixels[:,:,:3][lamp]*dim).astype(np.uint8)
        down.append(Image.fromarray(pixels))
    down.append(chromium)
    sockets.append([0,19])
    down_art=emit('repair_down',down,UNFOLD_PIVOT,4)
    down_art['spans']=[hit_spans(f) for f in down]
    down_art['sockets']=sockets

    sparks=[]
    path=ROOT/'assets/game/shared/effects/fx_0918/efx_burst_chrome.png'
    with Image.open(path) as src:
        for i in range(7):
            frame=src.crop((i*256,0,(i+1)*256,256)).convert('RGBA').resize((62,62),NEAREST)
            if frame.getbbox():
                sparks.append(chrome_palette(frame,.88-i*.085))
    return {'shield_pose':body,
            'shield_pose_hit':emit('shield_pose_hit',list(map(hit_plate,raise_frames)),UNFOLD_PIVOT,4),
            'repair_down':down_art,
            'repair_down_hit':emit('repair_down_hit',list(map(hit_plate,down)),UNFOLD_PIVOT,4),
            'repair_core_hit':emit('repair_core_hit',sparks,(31,31),7)}


def build_chronos_ball(chromium):
    source=ACTING['banks']['blue_to_ball']
    with Image.open(ROOT/ACTING['sheets'][source[7]['sheet']]['path']) as art:
        def cell(i):
            x,y,w,h=source[i]['cell']
            return art.crop((x,y,x+w,y+h)).convert('RGBA')
        native=[cell(i) for i in (7,8,9,10,12)]
    centers=[(291,170),(257,262),(209,277),(295,228),(260,231),(208,235)]
    curls=sheet_cells(UNFOLD_SOURCE/'chronos-curl.png',3,2)
    body=[chromium_lit(chromium,.82)]
    for i,(x,y) in enumerate(centers):
        scales=(.44,) if i<2 else (.39,) if i<5 else (.33,.28,.245)
        for scale in scales:
            pose=resized(clean_cel(curls[i]),scale)
            body.append(register_pose(pose,(round(x*scale),round(y*scale)),19))
    native=[register_pose(resized(remap_material(f),.71),(round(128*.71),round(112*.71)),19) for f in native]
    native_frames=body+native
    pivot=(UNFOLD_PIVOT[0],UNFOLD_PIVOT[1]+19)
    roll=[rotated(native[-1],pivot,a*15) for a in range(24)]
    out={}
    for action,frames,box in (('fold',native_frames,(64,30,272,296)),('roll',roll,(84,39,252,207))):
        frames,pivot=trim_frames(frames,box)
        art=emit('spike_'+action,frames,pivot,6)
        art['spans']=[hit_spans(f) for f in frames]
        out['spike_'+action]=art
        out['spike_'+action+'_hit']=emit('spike_'+action+'_hit',list(map(hit_plate,frames)),pivot,6)
        if action=='roll':
            out['spike_roll_glance']=emit('spike_roll_glance',[chrome_hit(f,True) for f in frames],pivot,6)
    return out


def build_unfold(barrel, ship_gun, regular, chromium, head, muzzle):
    w, h = SHIP['cell']
    folder = ROOT / 'assets/game/shared/combat/boss_ship_forms_1111'
    with Image.open(folder / 'chronus-transform_regular.webp') as sheet:
        closed = register_pose(sheet.crop((0, 0, w, h)).convert('RGBA'), SHIP['pivot'], 0)
    gun_x, gun_y = ship_gun['pivot']
    closed.alpha_composite(barrel.resize((ship_gun['w'], ship_gun['h']), NEAREST),
                           (UNFOLD_PIVOT[0]-gun_x, UNFOLD_PIVOT[1]+80-gun_y))

    whole = sheet_cells(UNFOLD_SOURCE / 'whole-poses.png', 4, 2)
    between = sheet_cells(UNFOLD_SOURCE / 'inbetween-poses.png', 3, 3)
    identity = sheet_cells(UNFOLD_SOURCE / 'original-identity-transition.png',3,2)
    # Source cel, measured reactor, common per-source scale, reactor travel, hold.
    choreography = [
        (whole[0], 223, 161, .72, 5, 95),
        (between[0], 216, 146, .72, 6, 100),
        (whole[1], 222, 162, .72, 7, 105),
        (whole[2], 224, 161, .72, 9, 120),
        (between[1], 209, 146, .72, 11, 120),
        (between[2], 200, 146, .72, 12, 125),
        (identity[0], 265,184,.51,13,115),
        (identity[1], 257,182,.51,15,125),
        (identity[2], 249,173,.51,16,135),
        (identity[3], 264,167,.51,17,145),
        (identity[4], 257,167,.51,18,150),
        (identity[5], 250,167,.51,19,160),
    ]
    bodies, holds = [closed], [120]
    for source, cx, cy, scale, depth, hold in choreography:
        cel = resized(clean_cel(source), scale)
        bodies.append(register_pose(cel,(round(cx*scale),round(cy*scale)),depth))
        holds.append(hold)
    # The last in-between uses the source crest before landing on the complete
    # armed combat plate. Remove the temporary head within the neck seam only.
    xx, yy = UNFOLD_PIVOT
    pixels = np.asarray(bodies[-1]).copy()
    mask = polygon_mask(UNFOLD_CELL,[(xx-42,yy-66),(xx+42,yy-66),(xx+42,yy-21),
                                     (xx+22,yy+2),(xx-22,yy+2),(xx-42,yy-21)])
    pixels[mask] = 0
    bridge = Image.fromarray(pixels)
    bridge.alpha_composite(register_pose(armor_material(head),ACTOR_CORE,19),(0,3))
    bodies.extend((bridge,regular))
    holds.extend((165,440))

    body = emit('unfold_identity', bodies, UNFOLD_PIVOT, 5)
    assert len({f.tobytes() for f in bodies}) == len(holds)
    body['ends'] = np.cumsum(holds).tolist()
    body['muzzle'] = muzzle
    body['core'] = [0, 19]
    actor = bodies[-1]
    body['spans'] = hit_spans(actor)
    chrome_fold = []
    for f in bodies:
        a = np.asarray(f).copy()
        rgb = a[:,:,:3].astype(float)
        gray = (rgb.max(axis=2)-rgb.min(axis=2)) < 47
        rgb[gray] *= 1.16
        a[:,:,:3] = np.minimum(255,np.rint(rgb))
        chrome_fold.append(chromium_lit(Image.fromarray(a),.60))
    chrome_fold[-1] = chromium_lit(chromium,.82)
    return {
        'unfold_identity': body,
        'chromium_identity_fold':emit('chromium_identity_fold',chrome_fold,UNFOLD_PIVOT,5),
        'identity_hit': emit('identity_hit', [hit_plate(actor)], UNFOLD_PIVOT, 1),
    }


def pixel_light(source, amount, red=False):
    # 1015 own-pixel ladder. The emission comes from painted LEDs and ring
    # pixels, with up to three pixels of hard spill. No glow plate at runtime.
    a = np.asarray(source).copy()
    col = a[:, :, :3].astype(np.float32)
    r, g, b = np.moveaxis(col, -1, 0)
    lit = ((b > 145) & (b-r > 44) & (g > 50)) & (a[:, :, 3] > 130)
    if red:
        lit |= (r > 153) & (r-g > 100) & (a[:, :, 3] > 130)
    ink = Image.fromarray((lit * 255).astype(np.uint8))
    glow = Image.new('RGBA', source.size)
    for radius, strength in ((3,.15),(2,.23),(1,.40)):
        spread = np.asarray(ink.filter(ImageFilter.MaxFilter(radius*2+1))).astype(float)/255
        spill = Image.new('RGBA', source.size, (255,42,20,0) if red else (52,192,255,0))
        spill.putalpha(Image.fromarray(np.rint(spread * 255*strength*amount).astype(np.uint8)))
        glow.alpha_composite(spill)
    col[lit] += (255-col[lit]) * amount*.36
    a[:, :, :3] = np.rint(col).astype(np.uint8)
    glow.alpha_composite(Image.fromarray(a))
    return glow


def rotated(source, pivot, angle):
    return source.rotate(angle, center=pivot, resample=NEAREST)


def chrome_palette(source, opacity=1):
    pixels=np.array(source)
    rgb=pixels[:,:,:3].astype(float)
    light=(rgb.max(axis=2)*.48+rgb.mean(axis=2)*.52)/255
    steps=(0,.24,.46,.73,1)
    ramp=((10,20,47),(31,60,132),(65,145,226),(159,225,250),(253,255,255))
    for channel,values in enumerate(zip(*ramp)):
        pixels[:,:,channel]=np.rint(np.interp(light,steps,values)).astype(np.uint8)
    pixels[:,:,3]=np.rint(pixels[:,:,3]*opacity).astype(np.uint8)
    return Image.fromarray(pixels)


def build_chromium_cinematic():
    folder=ROOT/'assets/game/shared/combat/chronos_orb_1025'
    bolts=[]
    for i in range(8):
        with Image.open(folder/f'bolt{i}.png') as art:
            bolts.append(art.convert('RGBA'))
    sky=[]
    arcs=[[],[],[]]
    for i,(reach,gain) in enumerate(zip((.31,.64,1,1,1,1,1,1),
                                        (.69,.85,1,1,.78,.55,.34,.15))):
        base=chrome_palette(bolts[i],gain)
        sky_plate=np.array(resized(base,2))
        sky_plate[round(512*reach):]=0
        sky.append(Image.fromarray(sky_plate))
        for angle,bank in zip((0,-30,30),arcs):
            arc=registered(resized(base,.80),(26,201),(256,234),(128,221))
            bank.append(rotated(arc,(128,221),angle))
    sparks=[]
    burst=ROOT/'assets/game/shared/effects/fx_0918/efx_burst_chrome.png'
    with Image.open(burst) as atlas:
        for i in range(7):
            pose=atlas.crop((i*256,0,(i+1)*256,256)).convert('RGBA')
            sparks.append(chrome_palette(pose.resize((96,96),NEAREST),1-i*.08))
    rings=[]
    ring_bank=registry('chronos_rage_presentation_art_1026.js')
    small=ring_bank['banks']['small']
    with Image.open(ROOT/ring_bank['sheets'][small['sheet']]['path']) as atlas:
        for frame in small['frames']:
            x,y,w,h=frame['cell']
            pose=atlas.crop((x,y,x+w,y+h)).convert('RGBA')
            if pose.getbbox():
                rings.append(chrome_palette(pose.resize((352,352),NEAREST)))
    veils=[]
    for amount in (16,31,46,62,78,95,112,129,146,163):
        veil=Image.new('RGBA',(288,288),(0,2,12,amount))
        veils.append(veil)
    for alpha in (46,26,10):
        veils.append(Image.new('RGBA',(288,288),(197,235,255,alpha)))
    return {
        'chromium_sky_bolt':emit('chromium_sky_bolt',sky,(64,0),8),
        'chromium_lock_bolt':emit('chromium_lock_bolt',[f for group in arcs for f in group],(128,221),8),
        'chromium_lock_sparks':emit('chromium_lock_sparks',sparks,(48,48),7),
        'chromium_reactor_ring':emit('chromium_reactor_ring',rings,(176,176),6),
        'chromium_veil':emit('chromium_veil',veils,(0,0),6),
    }


def build_flight(rotor, white):
    pivot = (172,168)
    folder = ROOT / 'assets/game/shared/combat/boss_ship_forms_1111'
    with Image.open(folder / 'chronus-transform_chrome.webp') as im:
        hull = registered(im.crop((0,0,*SHIP['cell'])).convert('RGBA'), SHIP['pivot'], (344,336), pivot)
    live = [rotated(hull,pivot,a) for a in HEADINGS]
    body = emit('chromium_fighter', [pixel_light(f,.58) for f in live], pivot, 3)
    body['angles'] = HEADINGS
    body['spans'] = [hit_spans(f) for f in live]
    gun_pivot, scale = (64,58),48/rotor[0].width
    original_pivot = (round(54*scale),round(46*scale))
    gun = [registered(resized(rotor[f],scale),original_pivot,(128,136),gun_pivot) for f in range(0,36,4)]
    gun.append(registered(resized(white,scale),original_pivot,(128,136),gun_pivot))
    gun_frames = [rotated(f,gun_pivot,a) for a in HEADINGS for f in gun]
    gun_art = emit('fighter_rotor',gun_frames,gun_pivot,10)
    gun_art['phases'] = len(gun)
    gun_art['spans'] = [hit_spans(gun_frames[i*len(gun)]) for i in range(len(HEADINGS))]
    return {'chromium_fighter':body,
            'fighter_hit':emit('fighter_hit',[hit_plate(pixel_light(f,.58)) for f in live],pivot,3),
            'fighter_rotor':gun_art}


def build_effects_and_shield():
    fx=list(map(clean_cel,sheet_cells(UNFOLD_SOURCE / 'rotary-effects.png',4,3)))
    flash_anchors=[(185,123),(182,114),(177,117),(172,107),
                   (184,114),(181,115),(177,121),(172,123)]
    flashes=[registered(resized(f,.245),(round(x*.245),round(y*.245)),(144,168),(72,60))
             for f,(x,y) in zip(fx[:8],flash_anchors)]
    tracer_centers=[(183,198),(182,196),(178,181),(175,178)]
    rounds=[registered(resized(f,.145),(round(x*.145),round(y*.145)),(44,44),(22,22))
            for f,(x,y) in zip(fx[8:],tracer_centers)]
    warnings = []
    for color in ('green','yellow','red'):
        source = chronos_cell('warn_down_'+color)
        frame = registered(source.crop(source.getbbox()).resize((38,166),NEAREST),
                           (19,0),(332,204),(166,19))
        warnings.extend(rotated(frame,(166,19),a) for a in HEADINGS)

    masters=sheet_cells(UNFOLD_SOURCE/'repair-field.png',4,2)
    yy,xx=np.indices((122,244))
    center=(122,60)
    ellipse=((xx-center[0])/120)**2+((yy-center[1])/59)**2
    aperture=((xx-center[0])/22)**2+((yy-center[1])/21)**2<1
    deploy=[]
    for i,source in enumerate(masters):
        # Match the rotor/core register across the whole authored build.
        crop=source.crop((0,109,source.width,351)).resize((244,122),NEAREST)
        pixels=np.array(crop)
        alpha=pixels[:,:,3].astype(float)
        alpha*=np.where(ellipse<.73,.38,.92)
        alpha[(ellipse>1.07)|(alpha<14)]=0
        if i>=4:
            alpha[aperture]=0
        pixels[:,:,3]=np.rint(alpha).astype(np.uint8)
        deploy.append(Image.fromarray(pixels))
    original=np.array(deploy[-1])
    shield=[]
    for phase in range(8):
        frame=original.copy()
        shimmer=.84+.16*np.cos(xx/25-phase*math.tau/8)
        frame[:,:,3]=np.rint(frame[:,:,3]*shimmer).astype(np.uint8)
        shield.append(Image.fromarray(frame))
    feedback=np.array(shield[0])
    rgb=feedback[:,:,:3]
    rgb[:]=np.rint(rgb*.32+255*.68).astype(np.uint8)
    feedback[:,:,3]=np.rint(feedback[:,:,3]*.80).astype(np.uint8)
    fractures=[]
    for i in range(8):
        frame=Image.new('RGBA',(270,144))
        for direction in (-1,1):
            piece=original.copy()
            piece[(xx-122)*direction<0]=0
            piece[np.abs(xx-122)<4+i*4]=0
            opacity=max(.10,1-i*.125)
            piece[:,:,3]=np.rint(piece[:,:,3]*opacity).astype(np.uint8)
            frame.alpha_composite(Image.fromarray(piece),(13+direction*i*2,11-i//2))
        fractures.append(frame)

    return {
        'rotary_muzzle': emit('rotary_muzzle',[rotated(f,(72,60),a) for a in HEADINGS for f in flashes],(72,60),8),
        'rotary_round': emit('rotary_round',[rotated(f,(22,22),a) for a in HEADINGS for f in rounds],(22,22),12),
        'rotary_warning': emit('rotary_warning',warnings,(166,19),7),
        'repair_shield_raise':emit('repair_shield_raise',deploy,(122,60),4),
        'repair_shield':emit('repair_shield',shield,(122,60),8),
        'repair_shield_hit':emit('repair_shield_hit',[Image.fromarray(feedback)],(122,60),1),
        'repair_shield_break':emit('repair_shield_break',fractures,(135,71),4),
    }


def build_hover():
    """Original SSJ hovering/casting plates in Chromium at nine baked depths."""
    poses=[('cast',i) for i in (0,1,2,3)]+[('thrust',i) for i in (0,2,3,5,6,8)]+[('cast',7)]+[('power_red',i) for i in (5,6,7,8)]
    scales=(1,.93,.86,.79,.72,.65,.58,.51,.44)
    frames,sockets=[],[]
    for scale in scales:
        for bank,i in poses:
            spec=ORIGINAL_CHRONOS['banks'][bank][i]
            src=original_chronos_cell(bank,i)
            px,py=spec['pivot']
            tx,ty=spec.get('tip',(128,119))
            # Native cast rows share this breastplate anchor across poses.
            plate=remap_material(src,red=True,eye=(110,51,36,27))
            plate=register_pose(resized(plate,scale),(round(px*scale),round(py*scale)),19)
            frames.append(chromium_lit(plate,.87))
            sockets.append([round((tx-px)*scale),19+round((ty-py)*scale)])
    frames,pivot=trim_frames(frames,(34,33,302,293))
    hover=emit('chromium_hover',frames,pivot,12)
    hover.update(poses=len(poses),depths=len(scales),sockets=sockets,spans=[hit_spans(f) for f in frames])
    wave=[]
    angles=range(-60,61,10)
    for angle in angles:
        for i in range(8):
            # Take the luminous head and short wake from the real Chronos wave.
            source=original_chronos_cell('wave',i).crop((22,0,170,128))
            a=np.array(source)
            weight=np.clip((128-np.arange(128))/58,0,1)
            a[:,:,3]=np.rint(a[:,:,3]*weight[:,None]).astype(np.uint8)
            waveball=resized(chrome_palette(Image.fromarray(a)),.34)
            waveball=registered(waveball,(25,16),(64,64),(32,27))
            wave.append(rotated(waveball,(32,27),angle))
    balls=emit('chromium_waveball',wave,(32,27),8)
    balls['angles']=list(angles)
    return {'chromium_hover':hover,
            'chromium_hover_hit':emit('chromium_hover_hit',[hit_plate(f) for f in frames],pivot,12),
            'chromium_waveball':balls}


def build_chromium_blast():
    path=ROOT/'assets/game/shared/combat/chronos_wave_1025/wave_smooth.png'
    frames=[]
    masks=[]
    with Image.open(path) as atlas:
        for i in range(28):
            x,y=i%8*320,i//8*640
            frame=resized(atlas.crop((x,y,x+320,y+640)).convert('RGBA'),.8)
            a=np.array(frame)
            a[a[:,:,3]<18]=0
            frames.append(Image.fromarray(a))
            damage=(a[:,:,3]>=150)&(a[:,:,2]>=152)
            # The real luminous wave determines contact. Retain the horizontal
            # extent for each four-pixel band to keep the registry compact.
            ranges=[]
            for row in damage.reshape(-1,4,256).any(axis=1):
                cols=np.flatnonzero(row)
                ranges.append([int(cols[0]),int(cols[-1])+1] if len(cols) else [])
            masks.append(ranges)
    wave=emit('chromium_blast',frames,(128,20),7)
    wave['contact']=masks
    warnings=[]
    for color in ('green','yellow','red'):
        frame=chronos_cell('warn_down_'+color)
        source=frame.crop(frame.getbbox()).resize((188,492),NEAREST)
        warning=Image.new('RGBA',(256,492))
        for y in range(492):
            rows=[mask[row] for mask in masks[2:26]
                  for row in range((y+16)//4,min(128,(y+24)//4+1))]
            active=[pair for pair in rows if pair]
            if not active:
                continue
            left=max(0,min(pair[0] for pair in active)-4)
            right=min(256,max(pair[1] for pair in active)+4)
            ink=source.crop((0,y,188,y+1))
            bounds=ink.getbbox()
            if not bounds:
                # Use the nearest visible row from the same author-drawn warning.
                ink=source.crop((0,source.height-24,188,source.height-23))
                bounds=ink.getbbox()
            if bounds:
                warning.paste(ink.crop(bounds).resize((right-left,1),NEAREST),(left,y))
        warnings.append(warning)
    return {'chromium_blast':wave,'chromium_blast_warning':emit('chromium_blast_warning',warnings,(128,0),3)}


def build_entry_arrows():
    path=ROOT/'assets/game/levels/stage_06/boss/riders_defense_1029/entry_arrows.png'
    with Image.open(path) as atlas:
        arrow=np.array(atlas.crop((40,0,80,40)).convert('RGBA'))
    frames=[]
    light=np.asarray(Image.fromarray(arrow).convert('L')).astype(float)/255
    for tint,opacity in [((255,192,60),.38),((255,202,67),.82),((255,74,50),1),((255,120,70),.65)]:
        frame=arrow.copy()
        frame[:,:,:3]=np.rint((np.array(tint)[None,None,:]*light[:,:,None])*.87+31*light[:,:,None]).clip(0,255)
        frame[:,:,3]=np.rint(arrow[:,:,3]*opacity)
        frames.append(Image.fromarray(frame))
    return emit('fighter_entry',frames,(20,20),4)


FACES,JEWELS=phrase_masters()
blue = chronos_cell('barrel')
rotor = [rotor_turn(blue, i * math.tau / TURN_FRAMES) for i in range(TURN_FRAMES)]
assert len({f.tobytes() for f in rotor}) == TURN_FRAMES
white = hit_plate(blue)
assets = {}
w = 48
scale = w / blue.width
pivot = [round(54*scale), round(46*scale)]
assets['gun48'] = emit('gun48', [f.resize((w, 2*w), NEAREST) for f in [*rotor, white]], pivot, 10)
assets['gun48']['bore'] = round(172 * scale) - pivot[1]
assets['gun48']['spans'] = hit_spans(white.resize((w, 2*w), NEAREST))
regular,chrome,head,armor = build_actor(rotor)
assets.update(armor)
raised_base,raised_chrome,acting=build_activation_acting(chrome,rotor)
assets.update(acting)
assets['chromium_assembly']=build_chromium_assembly(raised_base,raised_chrome)
assets.update(build_shield_acting(chrome))
assets.update(build_unfold(rotor[0],assets['gun48'],regular,chrome,head,armor['chromium_identity']['muzzle']))
assets.update(build_flight(rotor,white))
assets.update(build_effects_and_shield())
assets.update(build_chronos_ball(chrome))
assets['fighter_entry']=build_entry_arrows()
assets.update(build_chromium_cinematic())
assets.update(build_hover())
assets.update(build_chromium_blast())
build_pose_lamps(assets)

(ROOT / 'assets/chronos_arsenal_art_1205.js').write_text(
    "'use strict';\n/* Generated by _BUILD_SOURCE/build_chronos_arsenal_1205.py. */\n"
    'const CA1205_ART='+json.dumps(assets, separators=(',', ':'))+';\n', encoding='utf-8')
