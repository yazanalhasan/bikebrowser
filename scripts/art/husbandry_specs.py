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
  'fox_silver': {'target': 52, 'peel': 'narrow', 'mirror': False, 'idle': 'one silver fox, (black and silver-grey fur:1.4) frosted with white tips, not orange, white-tipped bushy tail, pointed ears, slender legs, standing curious' + _TAIL,
                 'action': 'one silver fox, (black and silver-grey fur:1.4) frosted with white tips, not orange, white-tipped bushy tail, pointed ears, playful pounce pose with front paws down and rump up' + _TAIL},
  'dog_swahili': {'target': 64, 'mirror': True, 'idle': 'one lean village working dog, short sandy tan coat, wedge-shaped head, upright ears, slender legs, tail curved up, standing alert' + _TAIL,
                  'action': 'one lean village working dog, short sandy tan coat, wedge-shaped head, upright ears, slender legs, trotting with one front paw lifted' + _TAIL},
 },
 'equids': {
  'horse_light': {'holes': True, 'target': 88, 'idle': 'side view of one slim bay horse standing still and square with all four hooves flat on the ground, facing left, long slender legs, glossy bay brown coat, black mane and tail, bare back' + _TAIL,
                  'action': 'one light-built horse cantering fast to the left, both front legs lifted high and bent, mane and tail flying, slim body, bay brown coat, black mane and tail, no saddle, no bridle' + _TAIL},
  'horse_draft': {'holes': True, 'target': 100, 'idle': 'one heavy draft horse, very broad powerful body, thick strong legs with feathered white feet, chestnut coat with a pale flaxen mane and tail, no harness, no collar, standing calm' + _TAIL,
                  'action': 'one heavy draft horse, broad powerful body, thick legs with feathered white feet, chestnut coat, flaxen mane and tail, walking with one front leg lifted, no harness' + _TAIL},
  'horse_arabian': {'peel': False, 'tol': 9, 'target': 92, 'idle': 'side view of one Arabian horse standing, facing left, (pure white snow coat:1.3), flowing white mane, (tail raised high like a plume:1.4), dished concave face profile, small muzzle, large dark eyes, arched neck, slender legs, dark hooves, no saddle, no bridle' + _TAIL,
                    'action': 'side view of one Arabian horse trotting to the left with one front leg lifted high, (pure white snow coat:1.3), flowing white mane, tail raised high like a plume, dished face, arched neck, dark hooves, no saddle, no bridle' + _TAIL},
 },
 'lab-organisms': {
  'fruit_fly': {'target': 28, 'idle': 'one big cute fruit fly, tan and golden-brown body with dark stripes, large round red eyes, clear see-through wings folded back over the body, six thin legs, a bench-sized friendly insect' + _TAIL.replace('exact side view, ', ''),
                'action': 'one big cute fruit fly, tan and golden-brown body, large round red eyes, clear see-through wings spread open, six thin legs, flying' + _TAIL.replace('exact side view, ', '')},
  'zebrafish': {'stripes': True, 'target': 44, 'negative': 'vertical stripes, vertical bars, ', 'idle': 'side view of one zebrafish (Danio rerio) swimming to the left, slim silver-gold body painted with (long horizontal navy blue lines running from the gills to the tail:1.6), like pinstripes, forked tail fin, friendly' + _TAIL,
                'action': 'side view of one zebrafish swimming to the left with its tail swishing, slim silver-gold body with (long horizontal navy blue lines running from head to tail:1.6), forked tail fin, friendly' + _TAIL},
  'lab_mouse': {'action_txt': True, 'target': 30, 'idle': 'side view of one cute pet mouse facing left, standing on all four paws, body horizontal, soft white fur, round pink ears, pink nose, black eye, a very long thin pink tail stretched out behind' + _TAIL,
                'action': 'one cute pet mouse, soft white fur, pink ears and nose, black eyes, long thin tail, standing up on its hind legs sniffing' + _TAIL},
  'lab_rat': {'action_txt': True, 'target': 38, 'idle': 'one cute pet rat, cream white body with a brown hood over its head and shoulders, pink ears, black eyes, a long scaly pink tail, sitting on all fours' + _TAIL,
              'action': 'one cute pet rat, cream white body with a brown hood, pink ears, black eyes, long pink tail, standing up on its hind legs sniffing' + _TAIL},
 },
 'elephant': {
  'elephant_asian': {'action_txt': True, 'tol': 9, 'peel': False, 'target': 128, 'idle': 'side view of one calm Asian elephant walking gently to the left, (profile:1.4), long body, head on the left, one small rounded ear, domed head, trunk hanging down relaxed, no tusks, thin tail on the right, four sturdy legs, gray-brown skin' + _TAIL,
                     'action': 'side view of one calm happy Asian elephant facing left, (profile:1.4), trunk raised up high in a gentle curl in greeting, one small rounded ear, domed head, no tusks, thin tail, sturdy legs, gray-brown skin' + _TAIL},
 },
}
