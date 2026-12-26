"""Redraw fox_silver_action as a pounce (card #431): flat-colour play-bow rough -> img2img + lineart ControlNet.

    COMFY_URL=http://127.0.0.1:<port> python scripts/art/pounce_fox.py --stage <dir> [--seeds 4001 4002 ...]

Writes <stage>/fox_pounce_<seed>{_raw,}.png and pounce_log.jsonl. The picked cut is then trimmed/padded by
scripts/art/pad_canids.lua (Aseprite).
"""
import argparse
import json
import os
import random
import sys
from pathlib import Path

from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import comfy_husbandry as husbandry
from husbandry_specs import NEGATIVE, STYLE_PREFIX

cb = husbandry.cb
PROMPT = (STYLE_PREFIX + "one silver fox, (black and silver-grey fur:1.4) frosted with white tips, not orange, "
          "(playful pounce play-bow pose:1.4), chest down near the ground, both front legs stretched flat forward, "
          "rump raised high in the air, hind legs standing, (white-tipped bushy tail raised up:1.2), pointed ears, "
          "head low facing left, exact side view, detailed frosted fur clusters, white chest and muzzle, plain flat medium grey background, dark brown outline, friendly")


def rough(path: Path) -> None:
    """1024px pose rough, facing left, in the idle fox's palette."""
    im = Image.new("RGB", (1024, 1024), (200, 200, 200))
    d = ImageDraw.Draw(im)
    ink, dark, mid, light, white = (38, 30, 30), (60, 61, 68), (99, 100, 107), (157, 161, 168), (223, 225, 232)

    def poly(points, fill):
        d.polygon(points, fill=fill, outline=ink, width=9)

    # tail up and back
    poly([(690, 470), (720, 360), (790, 260), (870, 230), (905, 290), (860, 390), (790, 470), (730, 530)], dark)
    poly([(810, 255), (870, 230), (905, 290), (880, 345), (850, 290)], white)
    # far legs
    poly([(640, 600), (690, 600), (700, 700), (680, 780), (620, 780), (650, 730)], dark)
    poly([(360, 690), (400, 740), (220, 755), (190, 730), (260, 710)], dark)
    # body: chest low at the left, rump high at the right
    poly([(330, 620), (420, 560), (540, 470), (660, 420), (740, 460), (760, 540), (720, 620),
          (620, 610), (500, 680), (420, 750), (330, 740)], mid)
    # hind leg
    poly([(660, 540), (750, 540), (770, 650), (730, 720), (750, 780), (660, 780), (690, 700), (640, 630)], mid)
    # front leg stretched flat
    poly([(340, 700), (440, 710), (380, 780), (170, 785), (150, 750), (300, 735)], light)
    # chest and head (head scaled up about the chin so the face survives the 52px cut)
    def head(points):
        return [(330 + (x - 330) * 1.25, 650 + (y - 650) * 1.25) for x, y in points]

    poly([(300, 640), (390, 640), (410, 735), (330, 745)], white)
    poly(head([(250, 500), (262, 385), (325, 480)]), dark)
    poly(head([(350, 475), (425, 380), (420, 515)]), dark)
    poly(head([(230, 500), (330, 460), (420, 510), (440, 600), (380, 660), (270, 650), (170, 640), (150, 610),
               (230, 570)]), mid)
    poly(head([(150, 610), (260, 590), (340, 620), (320, 660), (200, 650)]), white)
    # volume: dark saddle along the back, pale frost under it, as on the idle fox
    d.line([(340, 600), (430, 570), (540, 485), (660, 435), (735, 470)], fill=dark, width=36)
    d.line([(450, 640), (560, 560), (680, 510)], fill=light, width=30)
    fur(im, random.Random(431))
    d.ellipse((88, 566, 134, 606), fill=ink)
    for x in (222, 318):
        d.ellipse((x, 504, x + 46, 548), fill=ink)
        d.ellipse((x + 6, 510, x + 22, 526), fill=(255, 255, 255))
    im.save(path)


def fur(im: Image.Image, rng: random.Random) -> None:
    """Short strokes in the idle fox's greys so img2img keeps its frosted, high-contrast clusters."""
    d = ImageDraw.Draw(im)
    greys = {(60, 61, 68): [(20, 17, 19), (47, 48, 55), (99, 100, 107)],
             (99, 100, 107): [(47, 48, 55), (71, 70, 75), (129, 131, 140), (157, 161, 168)]}
    px = im.copy().load()
    for _ in range(2600):
        x, y = rng.randrange(140, 920), rng.randrange(220, 790)
        base = px[x, y]
        if base not in greys:
            continue
        shades = greys[base]
        tone = shades[-1] if (y < 540 and rng.random() < 0.4) else rng.choice(shades)
        d.line((x, y, x + rng.randrange(10, 30), y + rng.randrange(-14, 10)), fill=tone, width=9)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--stage", required=True, type=Path)
    ap.add_argument("--seeds", nargs="+", type=int, default=[4001, 4002, 4003, 4004, 4005, 4006])
    ap.add_argument("--denoise", type=float, default=0.55)
    args = ap.parse_args()
    args.stage.mkdir(parents=True, exist_ok=True)
    cb.check_gpus()
    rough_path = args.stage / "fox_pounce_rough.png"
    rough(rough_path)
    name = husbandry.upload(str(rough_path))
    for seed in args.seeds:
        g = cb.workflow(PROMPT, 1024, 1024, seed, negative=NEGATIVE + ", sitting, standing upright",
                        style_weight=0.6, pixel_weight=1.0)
        g["11"] = {"class_type": "LoadImage", "inputs": {"image": name}}
        g["12"] = {"class_type": "VAEEncode", "inputs": {"pixels": ["11", 0], "vae": ["2", 0]}}
        g["14"] = {"class_type": "Canny", "inputs": {"image": ["11", 0], "low_threshold": 0.15,
                                                     "high_threshold": 0.45}}
        g["15"] = {"class_type": "ControlNetLoader",
                   "inputs": {"control_net_name": "controlnet-union-sdxl-1.0-promax.safetensors"}}
        g["16"] = {"class_type": "SetUnionControlNetType",
                   "inputs": {"control_net": ["15", 0], "type": "canny/lineart/anime_lineart/mlsd"}}
        g["17"] = {"class_type": "ControlNetApplyAdvanced",
                   "inputs": {"positive": ["5", 0], "negative": ["6", 0], "control_net": ["16", 0],
                              "image": ["14", 0], "strength": 0.55, "start_percent": 0.0,
                              "end_percent": 0.65, "vae": ["2", 0]}}
        g["8"]["inputs"].update({"latent_image": ["12", 0], "denoise": args.denoise,
                                 "positive": ["17", 0], "negative": ["17", 1]})
        raw, seconds = husbandry.run(g)
        raw_path = args.stage / f"fox_pounce_{seed}_raw.png"
        raw_path.write_bytes(raw)
        size = husbandry.cut(str(raw_path), str(args.stage / f"fox_pounce_{seed}.png"), target=52, peel=False)
        entry = {"key": "fox_silver_action", "seed": seed, "prompt": PROMPT, "negative_prompt": NEGATIVE,
                 "denoise": args.denoise, "size": size, "seconds": seconds}
        with (args.stage / "pounce_log.jsonl").open("a", encoding="utf-8") as fh:
            fh.write(json.dumps(entry) + "\n")
        print(seed, size, seconds, flush=True)


if __name__ == "__main__":
    main()
