"""Bake the original fire-geyser frames with one opaque wall-side root."""

from pathlib import Path
import sys

from PIL import Image


SOURCE = 'assets/game/shared/effects/fx_0918/efx_geyser_fire.png'
OUTPUT = 'assets/game/levels/stage_02/effects/side_vent_fire_1203.png'
FRAMES = 8
CELL_LENGTH = 218
CELL_WIDTH = 108


def bake(source, output):
    with Image.open(source) as image:
        image = image.convert('RGBA')
        width = image.width // FRAMES
        assert width==107 and image.size==(856,236)
        atlas = Image.new('RGBA',(CELL_LENGTH*FRAMES,CELL_WIDTH*2))
        for frame in range(FRAMES):
            fire = image.crop((frame*width,0,(frame+1)*width,CELL_LENGTH))
            assert fire.getpixel((width//2,CELL_LENGTH-1))[3]==255
            for side, direction in enumerate((Image.Transpose.ROTATE_270,Image.Transpose.ROTATE_90)):
                atlas.alpha_composite(fire.transpose(direction),(frame*CELL_LENGTH,side*CELL_WIDTH))
        output.parent.mkdir(parents=True,exist_ok=True)
        atlas.save(output,optimize=True)


if __name__=='__main__':
    root = Path(__file__).resolve().parents[1] if len(sys.argv)==1 else Path(sys.argv[1]).resolve()
    bake(root/SOURCE,root/OUTPUT)
