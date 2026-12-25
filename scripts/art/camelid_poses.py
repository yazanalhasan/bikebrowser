"""Remove residual ground stripes and align the llama to its slot direction."""
from PIL import Image, ImageDraw
NOTES = {
    'hus_llama_idle': 'Remove ground stripe and face right in camelid_poses.py.',
    'hus_llama_act': 'Face right in camelid_poses.py.',
    'hus_camel_act': 'Remove ground stripe in camelid_poses.py.'
}

def render(key, load):
    im = load(key)
    pen = ImageDraw.Draw(im)
    if key == 'hus_llama_idle':
        pen.rectangle((21,58,34,61),fill=(0,0,0,0))
    if key == 'hus_camel_act':
        pen.rectangle((7,54,16,57),fill=(0,0,0,0))
        pen.rectangle((23,54,26,57),fill=(0,0,0,0))
        pen.rectangle((33,54,35,57),fill=(0,0,0,0))
    if 'llama' in key:
        im = im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    return im.crop(im.getbbox())
