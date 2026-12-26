"""Final pixel poses applied to the registered cuts before the art gates."""
from PIL import Image, ImageDraw
NOTES = {
    'hus_goat_idle': 'Mirror the standing goat to face right using sheep_goat_poses.py.',
    'hus_goat_act': 'Mirror the moving goat to face right using sheep_goat_poses.py.',
    'hus_sheep_act': 'Recompose from the registered idle fleece and face with a lowered neck in sheep_goat_poses.py. The original action candidate is superseded.'
}

def render(key, load):
    if 'goat' in key:
        return load(key).transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    idle = load('hus_sheep_idle')
    # Keep the weight-bearing legs in place. Rotate the dark face toward the turf.
    out = Image.new('RGBA', (56, 44))
    out.alpha_composite(idle.crop((0, 0, 37, 44)))
    pen = ImageDraw.Draw(out)
    pen.rectangle((32,0,36,4), fill=(0,0,0,0))
    ink, cream, shade = '#402127', '#fff2da', '#e3b680'
    pen.polygon([(32,5),(38,5),(43,8),(46,14),(48,23),(46,30),(40,32),(36,33),(33,29)], ink)
    pen.polygon([(32,6),(38,6),(42,9),(45,14),(47,23),(45,29),(39,31),(36,32),(33,28)], shade)
    pen.polygon([(31,6),(37,6),(41,9),(44,14),(45,21),(40,25),(36,26),(33,21)], cream)
    for x,y in [(36,8),(41,14),(34,17),(38,23),(39,21),(43,18),(38,10)]:
        pen.line((x,y,x+1,y+1),fill='#f4d3a6')
    head = idle.crop((34,0,54,18))
    ImageDraw.Draw(head).polygon([(0,0),(6,0),(2,5),(0,7)],fill=(0,0,0,0))
    ImageDraw.Draw(head).polygon([(0,9),(5,16),(10,17),(0,17)],fill=(0,0,0,0))
    head = head.rotate(-64,expand=True,resample=Image.Resampling.NEAREST)
    head = head.crop(head.getbbox())
    out.alpha_composite(head,(56-head.width,43-head.height))
    return out.crop(out.getbbox())
