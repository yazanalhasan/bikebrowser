"""CPU pixel finishing, after key removal. Coordinates are in the selected cuts."""
from PIL import Image, ImageDraw
from shutil import copyfile

# Foreleg root, width, planted foot row, dark edge, shadow, coat and highlight
LEGS = {
    'dog_mastiff': (27, 47, 9, 66, ['#331918','#65351e','#a76734','#ce9152']),
    'dog_sled': (18, 46, 6, 63, ['#26272b','#686d74','#cbd0d6','#faf9f5']),
    'dog_swahili': (17, 41, 5, 57, ['#421f16','#915328','#bf7536','#f6bc73']),
    'dog_wool': (20, 39, 6, 51, ['#442623','#90634c','#ece0da','#fffaf2'])
}

def finish(src, dst, key, frame):
    im = Image.open(src).convert('RGBA')
    note = ''
    if key == 'dog_swahili':
        im = im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        note += '. Mirrored to face left.'
    if frame == 'action' and key in LEGS:
        x,y,w,b,colors = LEGS[key]
        edge,shadow,fur,light = colors
        pen = ImageDraw.Draw(im)
        pen.rectangle((x-w-4,y,x+w+4,b),fill=(0,0,0,0))
        # Far foreleg bears weight, near leg bends ahead of it.
        pen.polygon([(x,y),(x+w-1,y),(x+w-1,b-2),(x+w-3,b),(x-4,b),(x-4,b-3),(x,b-5)],edge)
        pen.polygon([(x+1,y),(x+w-2,y),(x+w-2,b-2),(x+w-3,b-1),(x-3,b-1),(x-3,b-3),(x+1,b-4)],shadow)
        pen.line((x-2,b-2,x,b-2),fur)
        pen.line((x+2,y+2,x+2,b-4),fur)
        mid=(x-5,y+6)
        paw=(max(3,x-w-5),b-7)
        for col,width in [(edge,w+1),(fur,w-1)]:
            pen.line([(x-1,y-2),mid,paw],fill=col,width=width,joint='curve')
        px,py=paw
        pen.ellipse((px-3,py-1,px+3,py+3),fill=fur,outline=edge)
        pen.line((px-1,py,px+1,py),light)
        pen.line((x-3,y-1,x-6,y+4),light)
        note += '. Forepaw and planted leg drawn in scripts/art/canid_stride.py.'
    if note:
        import numpy as np
        from scipy.ndimage import label
        from ebike_gates import clean_sprite
        a = np.array(im)
        blobs, _ = label(a[:,:,3] > 0, np.ones((3,3)))
        a[blobs != np.argmax(np.bincount(blobs.ravel())[1:])+1] = 0
        im = Image.fromarray(clean_sprite(a)[0])
        im.crop(im.getbbox()).save(dst)
    else:
        copyfile(src,dst)
    return note
