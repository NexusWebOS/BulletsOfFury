"""Export the modular Tidal hull and its five gameplay concepts from lossless masters."""
import json
import textwrap
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont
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


def build_jet():
    sprite=fit_sprite(cutout(ART/'masters/01-twin-keel.png'),(302,246))
    hull=Image.new('RGBA',(320,256))
    center(hull,sprite,160,128)
    # Cut at the slip joints between each bolt-on engine and the central keel.
    parts=[(0,0,117,256),(117,0,203,188),(203,0,320,256),(117,188,203,256)]
    partsheet=Image.new('RGBA',(320*4,256*9))
    rotors=[(86,66),(232,66)]
    for phase in range(8):
        body=hull.copy()
        for cx,cy in rotors:
            disc=13
            rect=(cx-disc,cy-disc,cx+disc,cy+disc)
            patch=hull.crop(rect).rotate(phase*45,resample=NEAREST)
            mask=Image.new('L',patch.size)
            ImageDraw.Draw(mask).ellipse((1,1,disc*2-2,disc*2-2),fill=255)
            body.paste(patch,rect[:2],mask)
        for col,(left,top,right,bottom) in enumerate(parts):
            piece=body.crop((left,top,right,bottom))
            partsheet.paste(piece,(col*320+left,phase*256+top))
            if phase==0:
                white=Image.new('RGBA',piece.size,'white')
                white.putalpha(piece.getchannel('A'))
                partsheet.paste(white,(col*320+left,8*256+top))
    partsheet.save(OUT/'pressure-jet.webp',lossless=True,exact=True)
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
    OUT.mkdir(exist_ok=True,parents=True)
    for i,model in enumerate(MODELS):
        board(i,*model)
    build_jet()
