"""Export the modular Tidal hull and its five gameplay concepts from lossless masters."""
import argparse
import json
import textwrap
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFont, ImageOps
from scipy.ndimage import label

ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / 'docs/concepts/campaign-upgrade-1202/water'
LEVEL = ROOT / 'assets/game/levels/stage_09'
OUT = LEVEL / 'boss/tidal_jet_1202'
OLD = LEVEL / 'boss/tidal_sovereign_1029'
SPEC = json.loads((OLD / 'manifest.json').read_text())
MODELS = [
    ('01-twin-keel','Twin Keel','Cut the crossfire','Two independent pressure nacelles fire a fan of water capsules. Break one nacelle to open its side. The central keel powers the flood and ram.'),
    ('02-breakwater','Breakwater','Read the floodgates','Three shutters load from left to right. Slip through the dry channel and break its neighboring shutter before the next crest arrives.'),
    ('03-needlefish','Needlefish','Split the four lances','Four hydro-lances fire down separate rails. Cross after a lance commits, then break the inner pair to free the middle lane.'),
    ('04-vortex-crown','Vortex Crown','Thread the bubble drift','Twin turbine rings throw buoyant water spheres across the arena. Use the opening between the bubbles to take out a charged ring.'),
    ('05-undertow','Undertow','Cut off the returning rain','The flank pumps send water overhead. Dodge the marked returns, then follow a spent pump to its exposed casing.'),
]
NEAREST = Image.Resampling.NEAREST
HULL_SIZE = (320, 256)
BREAK_SIZE = (320, 320)
BREAK_PIVOT = (160, 160)
BREAK_MOUNTS = [(86, 126), (160, 104), (232, 126), (160, 211)]
BREAK_DURATIONS = [.055, .060, .070, .075, .080, .090, .100, .110, .130, .150, .185, .220]

# Hand-registered edges follow the nacelle housing and the narrower centre keel.
PORT = [(0, 0), (119, 0), (119, 83), (117, 90), (117, 119),
        (113, 131), (112, 255), (0, 255)]
KEEL_EDGE = [(120, 0), (120, 80), (123, 85), (130, 92), (134, 98),
             (133, 111), (128, 118), (122, 124), (122, 189)]

# End-on metal receiver with a beveled opening, drawn in the original ship palette.
RECEIVER = (
    "......dddddddddd",
    "....ddgggggggggg",
    "...dggmmmmmmmmmm",
    "..dgmhhhhhhhhhhh",
    ".dgmhmmmmmmmmmmm",
    "dgmhmmgggggggggg",
    "dgmhmgdddddddddd",
    "dgmhmgdccccccccc",
    "dgmhmgdcbbbbbbbb",
    "dgmhmgdcbbbbbbbb",
    "dgmhmgdccccccccc",
    "dgmhmgdddddddddd",
    "dgmhmmgggggggggg",
    ".dgmhmmmmmmmmmmm",
    "..dgmhhhhhhhhhhh",
    "...dggmmmmmmmmmm",
    "....ddgggggggggg",
    "......dddddddddd",
)
METAL = {'d': '#101729', 'g': '#374457', 'm': '#677689', 'h': '#bfccdc',
         'c': '#24c1c5', 'b': '#143b53'}


def cutout(path):
    raw = Image.open(path).convert('RGBA')
    pix = np.asarray(raw).copy()
    labels, count = label(pix[:, :, 3] >= 100)
    if not count:
        raise ValueError(path)
    sizes = np.bincount(labels.ravel())
    sizes[0] = 0
    main = np.isin(labels, np.flatnonzero(sizes >= max(4, sizes.max()*.0002)))
    pix[:, :, 3] = np.where(main, 255, 0)
    art = Image.fromarray(pix)
    return art.crop(art.getbbox())


def fit_sprite(src, size):
    scale = min(size[0]/src.width, size[1]/src.height)
    return src.resize((round(src.width*scale), round(src.height*scale)), NEAREST)


def center(board, sprite, x, y):
    board.paste(sprite, (round(x-sprite.width/2), round(y-sprite.height/2)), sprite)


def fx(name, f):
    s = SPEC[name]
    x,y = f % s['cols']*s['cw'], f//s['cols']*s['ch']
    return Image.open(ROOT / s['path']).convert('RGBA').crop((x,y,x+s['cw'],y+s['ch']))


def board(i, slug, name, action, desc):
    tone = '#6fe7ed'
    screen = Image.open(LEVEL / 'stage/space_loops_0923/stage9_loop.png').convert('RGBA').crop((90,30+i*250,570,542+i*250))
    ship = fit_sprite(cutout(ART / 'masters' / (slug+'.png')), (300,244))
    center(screen, ship, 240,145)
    maverick = cutout(ROOT/'assets/game/shared/cinematics/comic_1110/actual-space-maverick-base.webp')
    center(screen, fit_sprite(maverick,(40,48)), [247,150,257,311,118][i],458)
    if i==0:
        for row in range(3):
            for side in (-1,1):
                for spread in (-1,1):
                    center(screen, fx('forward_slug', (2+spread)*16+3),240+side*76+spread*(14+11*row),275+row*64)
    elif i==2:
        for col,dx in enumerate((-82,-43,43,82)):
            for row in range(3):
                center(screen,fx('forward_slug',32+row),240+dx,294+row*48+(col%2)*15)
    elif i==1:
        wave=fx('wave',44)
        wave=wave.crop(wave.getbbox())
        for x,y in ((105,324),(335,409)):
            center(screen,fit_sprite(wave,(164,90)),x,y)
    elif i==3:
        for j,(x,y) in enumerate(((105,286),(190,376),(295,309),(383,409))):
            center(screen,fx('bubble',16*(2+j%3)+4),x,y)
    else:
        for x,y in ((108,295),(257,379),(356,323)):
            center(screen,fit_sprite(fx('geyser',8),(67,102)),x,y)
    panel=Image.new('RGB',(1120,700),'#0b1923')
    draw=ImageDraw.Draw(panel)
    font=lambda px,face='bahnschrift.ttf':ImageFont.truetype('C:/Windows/Fonts/'+face,px)
    draw.text((40,26),'BULLETS OF FURY   /   FURY DIVISION',font=font(17,'consolab.ttf'),fill=tone)
    draw.text((39,55),name.upper(),font=font(46),fill='#f0f5ed')
    draw.text((810,73),'STAGE 09   /   WATER JET',font=font(16,'consola.ttf'),fill='#9cb6c0')
    panel.paste(screen.convert('RGB'),(40,135))
    draw.rectangle((39,134,520,647),outline='#426473')
    draw.text((570,139),'ATTACK STUDY   /   0'+str(i+1),font=font(15,'consolab.ttf'),fill=tone)
    center(panel,fit_sprite(cutout(ART/'masters'/(slug+'.png')),(426,286)),815,320)
    draw.text((570,481),action,font=font(28),fill='#f4f2dd')
    draw.multiline_text((570,527),'\n'.join(textwrap.wrap(desc,width=45)),font=font(19),fill='#bad0d5',spacing=6)
    draw.text((40,662),'MAVERICK   /   SPACE FIGHTER',font=font(14,'consola.ttf'),fill='#83a6ae')
    panel.save(ART/(slug+'.png'))


def masked(image, points):
    mask = Image.new('L', image.size)
    ImageDraw.Draw(mask).polygon(points, fill=255)
    result = image.copy()
    result.putalpha(ImageChops.multiply(image.getchannel('A'), mask))
    return result


def white_flash(image):
    flash = Image.new('RGBA', image.size, 'white')
    flash.putalpha(image.getchannel('A'))
    return flash


def reflect(points):
    return [(318-x, y) for x, y in points]


def assemble_parts(hull):
    port = masked(hull, PORT)
    starboard = masked(hull, reflect(PORT))
    keel = masked(hull, KEEL_EDGE + list(reversed(reflect(KEEL_EDGE))))
    pump = masked(hull, [(133, 186), (185, 186), (185, 255), (133, 255)])
    receiver = Image.new('RGBA', (len(RECEIVER[0]), len(RECEIVER)))
    for y, row in enumerate(RECEIVER):
        for x, color in enumerate(row):
            if color != '.':
                receiver.paste(METAL[color], (x, y, x+1, y+1))

    # Bolted nacelle connectors slide into the two independently finished sockets.
    plug = ImageOps.mirror(receiver.crop((0, 0, 8, 18)))
    port.alpha_composite(plug, (112, 96))
    starboard.alpha_composite(ImageOps.mirror(plug), (199, 96))
    keel.alpha_composite(receiver, (119, 96))
    keel.alpha_composite(ImageOps.mirror(receiver), (184, 96))

    # Reuse the ship's machined engine ring for the aft split and dry socket.
    collar = hull.crop((69, 184, 104, 197))
    keel.alpha_composite(collar, (142, 181))
    pump.alpha_composite(hull.crop((74, 199, 100, 207)), (146, 187))
    return [port, keel, starboard, pump]


def rotor_frame(part, center, phase):
    x, y = center
    bounds = (x-13, y-13, x+13, y+13)
    rotor = part.crop(bounds).rotate(phase*45, resample=NEAREST)
    mask = Image.new('L', rotor.size)
    ImageDraw.Draw(mask).ellipse((1, 1, 24, 24), fill=255)
    result = part.copy()
    result.paste(rotor, bounds[:2], mask)
    assert result.getchannel('A').tobytes() == part.getchannel('A').tobytes()
    return result


def fracture_parts(parts):
    # These splits follow the actual wing roots, fans, canisters and jet casing.
    port_wing = [(0, 0), (61, 0), (60, 49), (53, 69), (49, 89),
                 (58, 112), (62, 137), (0, 147)]
    port_head = [(61, 0), (128, 0), (128, 105), (102, 107),
                 (64, 106), (49, 89), (53, 69), (60, 49)]
    keel_crown = [(117, 0), (203, 0), (201, 68), (189, 79),
                  (166, 84), (149, 79), (133, 75), (117, 72)]
    pump_flange = [(128, 182), (193, 182), (188, 203), (163, 210), (135, 204)]
    keel_canister = [(179, 79), (202, 69), (207, 135), (180, 152), (171, 117)]
    pieces = [(port_wing, port_head), (keel_crown, keel_canister),
              (reflect(port_wing), reflect(port_head)), (pump_flange,)]
    results = []
    for part, outlines in zip(parts, pieces):
        remainder = part.copy()
        shards = []
        for outline in outlines:
            shard = masked(remainder, outline)
            remainder.putalpha(ImageChops.subtract(remainder.getchannel('A'), shard.getchannel('A')))
            shards.append(shard)
        shards.append(remainder)
        results.append(shards)
    return results


def bake_breaks(parts):
    hot = Image.open(ROOT/'assets/game/shared/final_effects_1021/explosion_chain_burst.webp').convert('RGBA')
    water = Image.open(OLD/'grenade_burst.png').convert('RGBA')
    shards = fracture_parts(parts)
    sheet = Image.new('RGBA', (BREAK_SIZE[0]*4, BREAK_SIZE[1]*len(BREAK_DURATIONS)))
    for i, (part, mount) in enumerate(zip(parts, BREAK_MOUNTS)):
        side = (-1, 0, 1, 0)[i]
        ox, oy = BREAK_PIVOT[0]-mount[0], BREAK_PIVOT[1]-mount[1]
        for frame in range(len(BREAK_DURATIONS)):
            cell = Image.new('RGBA', BREAK_SIZE)
            if frame == 0:
                cell.alpha_composite(white_flash(part), (ox, oy))
            elif frame <= 2:
                cell.alpha_composite(part, (ox+side*frame*5, oy+frame*(3 if i==3 else 1)))
            elif frame < 10:
                age = frame-2
                paths = [(-1, -2, -6), (1, 1, 8), (0, 3, 5)] if not side else [
                    (side*3, -1, -side*9), (side, -3, side*10), (side, 4, -side*4)]
                for shard, (vx, vy, turn) in zip(shards[i], paths):
                    bounds = shard.getbbox()
                    if bounds is None:
                        continue
                    piece = shard.crop(bounds)
                    pose = piece.rotate(turn*age, resample=NEAREST, expand=True)
                    x = ox+bounds[0]+(piece.width-pose.width)//2+side*8+vx*age
                    y = oy+bounds[1]+(piece.height-pose.height)//2+vy*age
                    cell.alpha_composite(pose, (x, y))
            if frame >= 2:
                f = frame-2
                size = (104, 142, 104, 72)[i]
                blast = hot.crop((f%8*256, f//8*256, f%8*256+256, f//8*256+256))
                blast = blast.resize((size, size), NEAREST)
                water_f = min(15, f*2)
                spray = water.crop((water_f%8*160, water_f//8*160, water_f%8*160+160, water_f//8*160+160))
                spray_size = (144, 164, 144, 96)[i]
                spray = spray.resize((spray_size, spray_size), NEAREST)
                centre = (BREAK_PIVOT[0]+side*10, BREAK_PIVOT[1]+(14 if i==3 else -14))
                cell.alpha_composite(spray, (centre[0]-spray_size//2, centre[1]-spray_size//2+18))
                cell.alpha_composite(blast, (centre[0]-size//2, centre[1]-size//2))
            bounds = cell.getbbox()
            assert bounds and bounds[0] > 0 and bounds[1] > 0
            assert bounds[2] < BREAK_SIZE[0] and bounds[3] < BREAK_SIZE[1]
            sheet.paste(cell, (i*BREAK_SIZE[0], frame*BREAK_SIZE[1]))
    sheet.save(OUT/'pressure-break.webp', lossless=True, exact=True)


def build_jet():
    sprite = fit_sprite(cutout(ART/'masters/01-twin-keel.png'), (302, 246))
    hull = Image.new('RGBA', HULL_SIZE)
    hull.alpha_composite(sprite, (160-sprite.width//2, 128-sprite.height//2))
    parts = assemble_parts(hull)
    w, h = HULL_SIZE
    sheet = Image.new('RGBA', (w*4, h*9))
    for i, part in enumerate(parts):
        for phase in range(8):
            frame = rotor_frame(part, (86, 66) if i==0 else (232, 66), phase) if i in (0, 2) else part
            sheet.paste(frame, (i*w, phase*h))
        sheet.paste(white_flash(part), (i*w, 8*h))
    sheet.save(OUT/'pressure-jet.webp', lossless=True, exact=True)
    bake_breaks(parts)
    def bank(name, file, size, pivot, frames):
        return dict(key='ts58_'+name, path=(OUT/file).relative_to(ROOT).as_posix(),
                    cw=size[0], ch=size[1], cols=4, frames=frames, pivot=pivot)

    spec = dict(hull=bank('jet_hull', 'pressure-jet.webp', HULL_SIZE, (160, 128), 36),
                rupture=bank('jet_break', 'pressure-break.webp', BREAK_SIZE, BREAK_PIVOT, 4*len(BREAK_DURATIONS)),
                mounts=BREAK_MOUNTS, bounds=[part.getbbox() for part in parts], durations=BREAK_DURATIONS)
    (ROOT/'assets/tidal_jet_art_1204.js').write_text(
        '"use strict";\n// Built by _BUILD_SOURCE/tidal_jet_1202/build.py.\n'
        'const TIDAL_JET_ART='+json.dumps(spec, separators=(',', ':'))+';\n',
        encoding='utf-8', newline='\n')


def build_relief():
    source=Image.open(ART/'masters/pressure-relief.png').convert('RGBA')
    # Preserve relative size and the common seat of all four authored sprays.
    sheet=Image.new('RGBA',(96*4,96))
    for i in range(4):
        cell=source.crop((round(source.width*i/4),0,round(source.width*(i+1)/4),source.height))
        alpha=cell.getchannel('A').point(lambda a:255 if a>=150 else 0)
        cell.putalpha(alpha)
        box=cell.getbbox()
        if box:
            cell=cell.crop(box)
            cell=cell.resize((max(1,round(cell.width*.135)),max(1,round(cell.height*.135))),NEAREST)
            sheet.paste(cell,(96*i+(96-cell.width)//2,86-cell.height))
    sheet.save(OUT/'pressure-relief.webp',lossless=True,exact=True)


if __name__=='__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--concepts', action='store_true', help='Also rebuild the five concept boards.')
    args = parser.parse_args()
    OUT.mkdir(exist_ok=True,parents=True)
    if args.concepts:
        for i,model in enumerate(MODELS):
            board(i,*model)
        build_relief()
    build_jet()
