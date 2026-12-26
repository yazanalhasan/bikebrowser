# -*- coding: utf-8 -*-
"""Prompts for the husbandry animal sprites. Real-species traits only; invented-style breeds say so."""
STYLE_PREFIX = 'pixel art game sprite, 16-bit SNES style, '
_TAIL = (', exact side view, facing left, the whole animal small in the middle of the image with a lot of empty space all around it, '
         'plain flat medium grey background, dark brown outline, friendly kid-friendly look')
NEGATIVE = ('cropped, cut off, two animals, herd, group, background scenery, grass, ground, floor, shadow, person, human, rider, saddle, front view, rear view,  '
            'hand, text, letters, border, frame, purple, magenta, photo, realistic, blurry, watermark, blood, wound, injury, scary, angry, '
            'teeth showing, skeleton, meat, harness chains, cage, fence')

def act(base, move):
    return base + ', ' + move

SPECS = {
 'canids': {
  'dog_sled': {'target': 64, 'peel': 'narrow', 'idle': 'one husky-like sled-style dog, (silver grey and white fur:1.3) with a dark grey face mask, thick double coat, upright pointed ears, a bushy tail curled over its back, standing' + _TAIL,
               'action': 'one husky-like sled-style dog, (silver grey and white fur:1.3), dark grey face mask, upright pointed ears, bushy curled tail, trotting with one front paw lifted, happy' + _TAIL},
  'dog_wool': {'target': 56, 'idle': 'one fluffy white wool-coated medium dog with a thick woolly coat like a shorn-sheep cloud, floppy ears, short curled tail, standing' + _TAIL,
               'action': 'one fluffy white wool-coated medium dog, woolly coat, floppy ears, standing with the tail wagging and head turned, one paw lifted, happy' + _TAIL},
  'dog_mastiff': {'target': 76, 'idle': 'one large heavy mastiff-style dog, short tan coat, broad head with a dark muzzle, drooping ears, thick legs, standing calm' + _TAIL,
                  'action': 'one large heavy mastiff-style dog, short tan coat, dark muzzle, drooping ears, walking with one front paw lifted, calm' + _TAIL},
  'fox_silver': {'target': 52, 'peel': 'narrow', 'mirror': False, 'facing': 'right', 'idle': 'one silver fox, (black and silver-grey fur:1.4) frosted with white tips, not orange, white-tipped bushy tail, pointed ears, slender legs, standing curious' + _TAIL,
                 'action': 'one silver fox, (black and silver-grey fur:1.4) frosted with white tips, not orange, white-tipped bushy tail, pointed ears, playful pounce pose with front paws down and rump up' + _TAIL},
  'dog_swahili': {'target': 64, 'mirror': True, 'idle': 'one lean village working dog, short sandy tan coat, wedge-shaped head, upright ears, slender legs, tail curved up, standing alert' + _TAIL,
                  'action': 'one lean village working dog, short sandy tan coat, wedge-shaped head, upright ears, slender legs, trotting with one front paw lifted' + _TAIL},
 },
 'equids': {
  'horse_light': {'target': 88, 'idle': 'one light-built riding horse, slim body, long slender legs, glossy bay brown coat with a black mane and tail, no saddle, no bridle, standing' + _TAIL,
                  'action': 'one light-built horse, slim body, long slender legs, bay brown coat, black mane and tail, trotting with one front leg lifted, no saddle, no bridle' + _TAIL},
  'horse_draft': {'target': 100, 'idle': 'one heavy draft horse, very broad powerful body, thick strong legs with feathered white feet, chestnut coat with a pale flaxen mane and tail, no harness, no collar, standing calm' + _TAIL,
                  'action': 'one heavy draft horse, broad powerful body, thick legs with feathered white feet, chestnut coat, flaxen mane and tail, walking with one front leg lifted, no harness' + _TAIL},
  'horse_arabian': {'target': 92, 'idle': 'one Arabian horse, (exact side profile:1.4), full body with all four legs and the tail, compact body, dished concave face profile, large eyes, arched neck, high carried tail, light grey coat, slender legs, no saddle, no bridle, standing proud' + _TAIL,
                    'action': 'one Arabian horse, compact body, dished face, arched neck, tail carried high, light grey coat, trotting with one front leg lifted, no saddle, no bridle' + _TAIL},
 },
 'lab-organisms': {
  'fruit_fly': {'target': 28, 'idle': 'one big cute fruit fly, tan and golden-brown body with dark stripes, large round red eyes, clear see-through wings folded back over the body, six thin legs, a bench-sized friendly insect' + _TAIL.replace('exact side view, ', ''),
                'action': 'one big cute fruit fly, tan and golden-brown body, large round red eyes, clear see-through wings spread open, six thin legs, flying' + _TAIL.replace('exact side view, ', '')},
  'zebrafish': {'target': 44, 'idle': 'one small zebrafish, slim silver body with several bold horizontal dark blue stripes along its sides, forked tail fin with stripes, small fins, friendly' + _TAIL,
                'action': 'one small zebrafish, slim silver body with horizontal dark blue stripes, forked striped tail fin swishing, body curved gently, friendly' + _TAIL},
  'lab_mouse': {'target': 30, 'idle': 'one cute pet mouse, soft white fur, pink ears and nose, black eyes, a long thin pink tail, sitting on all fours' + _TAIL,
                'action': 'one cute pet mouse, soft white fur, pink ears and nose, black eyes, long thin tail, standing up on its hind legs sniffing' + _TAIL},
  'lab_rat': {'target': 38, 'idle': 'one cute pet rat, cream white body with a brown hood over its head and shoulders, pink ears, black eyes, a long scaly pink tail, sitting on all fours' + _TAIL,
              'action': 'one cute pet rat, cream white body with a brown hood, pink ears, black eyes, long pink tail, standing up on its hind legs sniffing' + _TAIL},
 },
 'elephant': {
  'elephant_asian': {'target': 112, 'idle': 'one calm Asian elephant, gray-brown skin, small rounded ears, domed head with two bumps on top, a trunk hanging down relaxed, no tusks or very small tusks, sturdy legs, standing gently' + _TAIL,
                     'action': 'one calm Asian elephant, gray-brown skin, small rounded ears, domed head, trunk raised up in a gentle curl in greeting, sturdy legs, standing gently, no tusks or very small tusks' + _TAIL},
 },
}
