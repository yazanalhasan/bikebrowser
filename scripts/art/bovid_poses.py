"""Maintain identity and planted hoof height across walking poses."""
from PIL import Image

NOTES = {
    'hus_zebu_idle': 'Scale the original zebu to herd proportions in bovid_poses.py.',
    'hus_zebu_act': 'Walking pose rearticulated from final idle coat and hump by bovid_poses.py. Earlier walking candidate superseded.',
    'hus_buffalo_act': 'Walking pose rearticulated from final idle horns and halter by bovid_poses.py. Earlier walking candidate superseded.',
    'hus_cattle_act': 'Match grazing shoulder height to the standing cow in bovid_poses.py.'
}

def stride(im, joints):
    out = im.copy()
    for x0, x1, y0, shift, lift in joints:
        out.paste((0,0,0,0),(x0,y0,x1,im.height))
    for x0, x1, y0, shift, lift in joints:
        leg = im.crop((x0,y0,x1,im.height))
        length = leg.getbbox()[3]
        for y in range(length-lift):
            t = y/max(1,length-lift-1)
            src = round(t*(length-1))
            offset = round(shift*t + (2 if lift else -1)*4*t*(1-t))
            strip = leg.crop((0,src,leg.width,src+1))
            out.alpha_composite(strip,(x0+offset,y0+y))
    return out.crop(out.getbbox())

def render(key, load):
    if key == 'hus_cattle_act':
        return load(key).resize((70,59), Image.Resampling.NEAREST)
    im = load(key.replace('_act','_idle'))
    if key.startswith('hus_zebu'):
        im = im.resize((49,43), Image.Resampling.NEAREST)
        if key.endswith('_idle'):
            return im.resize((65,57),Image.Resampling.NEAREST)
        return stride(im, [(2,9,32,-2,0),(9,16,34,4,0),(25,31,34,-4,0),(31,38,34,5,2)]).resize((65,57),Image.Resampling.NEAREST)
    return stride(im, [(7,17,41,-4,0),(19,29,44,4,0),(32,42,49,8,0),(45,55,46,6,4)])
