"""Paint Blender bovid pose references with the Act 1 ComfyUI stack.

The Blender PNG is used only as Canny/line-art ControlNet guidance. Outputs and
an exact generation log stay in the requested staging directory for curation.
"""
import argparse
import io
import json
import mimetypes
import os
from pathlib import Path
import time
import urllib.request
import uuid

import comfy_backdrop as cb

STYLE = "bbact1style_v2.safetensors"
CONTROL = "controlnet-union-sdxl-1.0-promax.safetensors"
PROMPTS = {
    "hus_cattle_idle": "one brown and cream dairy cow standing calmly in exact side view facing right, small horns, pink muzzle, hanging tail tuft, irregular painted coat patches and short fur texture, no hump",
    "hus_cattle_act": "one brown and cream dairy cow grazing in exact side view facing right, neck bent down and muzzle touching a tiny green grass patch, small horns, irregular painted coat patches and short fur texture, no hump",
    "hus_zebu_idle": "one red brown Brahman zebu cow standing calmly in exact side view facing right, rounded shoulder hump, drooping ears, loose dewlap, small horns, layered russet short fur texture and warm highlights",
    "hus_zebu_act": "one red brown Brahman zebu cow walking in exact side view facing right with one foreleg lifted, rounded shoulder hump, drooping ears, loose dewlap, small horns, layered russet short fur texture and warm highlights",
    "hus_buffalo_idle": "one bulky dark charcoal water buffalo standing calmly in exact side view facing right, swept back crescent horns, textured sparse dark hair, red rope halter correctly wrapped around muzzle and behind head with loose lead hanging",
    "hus_buffalo_act": "one bulky dark charcoal water buffalo walking in exact side view facing right with one foreleg lifted, swept back crescent horns, textured sparse dark hair, red rope halter correctly wrapped around muzzle and behind head with loose lead hanging",
}
TAIL = ", hand-painted pixel art game sprite, Act 1 adventure game style, 16-bit SNES era, crisp clusters, warm brown one pixel outline, three-quarter top-down light, full body centered, plain flat medium gray background, no ground shadow"
NEG = "photograph, realistic 3d render, smooth plastic, faceted low poly, blurry, antialiasing, text, watermark, scenery, barn, fence, person, herd, multiple animals, cropped, cut off, front view, nose ring, chain"


def upload(path):
    boundary = "----bovids" + uuid.uuid4().hex
    name = path.name
    data = path.read_bytes()
    body = io.BytesIO()
    body.write((f"--{boundary}\r\nContent-Disposition: form-data; name=\"image\"; filename=\"{name}\"\r\nContent-Type: {mimetypes.guess_type(name)[0] or 'image/png'}\r\n\r\n").encode())
    body.write(data)
    body.write((f"\r\n--{boundary}\r\nContent-Disposition: form-data; name=\"overwrite\"\r\n\r\ntrue\r\n--{boundary}--\r\n").encode())
    request = urllib.request.Request(cb.COMFY + "/upload/image", data=body.getvalue(), headers={"Content-Type": f"multipart/form-data; boundary={boundary}"})
    with urllib.request.urlopen(request, timeout=120) as response:
        return json.loads(response.read())["name"]


def graph(image_name, prompt, seed):
    cb.STYLE_LORA = STYLE
    g = cb.workflow(prompt + TAIL, 768, 512, seed, steps=30, cfg=7.0, negative=NEG, style_weight=0.72, pixel_weight=0.9)
    g["10"]["inputs"]["filename_prefix"] = "bovids_paint"
    g["11"] = {"class_type": "LoadImage", "inputs": {"image": image_name}}
    g["12"] = {"class_type": "ImageScale", "inputs": {"image": ["11", 0], "upscale_method": "nearest-exact", "width": 768, "height": 512, "crop": "disabled"}}
    g["13"] = {"class_type": "Canny", "inputs": {"image": ["12", 0], "low_threshold": 0.28, "high_threshold": 0.62}}
    g["14"] = {"class_type": "ControlNetLoader", "inputs": {"control_net_name": CONTROL}}
    g["15"] = {"class_type": "SetUnionControlNetType", "inputs": {"control_net": ["14", 0], "type": "canny/lineart/anime_lineart/mlsd"}}
    g["16"] = {"class_type": "ControlNetApplyAdvanced", "inputs": {"positive": ["5", 0], "negative": ["6", 0], "control_net": ["15", 0], "image": ["13", 0], "strength": 0.78, "start_percent": 0.0, "end_percent": 0.82}}
    g["8"]["inputs"]["positive"] = ["16", 0]
    g["8"]["inputs"]["negative"] = ["16", 1]
    return g


def generate(ref, stage, seed):
    key = ref.stem
    image_name = upload(ref)
    started = time.time()
    pid = cb.post("/prompt", {"prompt": graph(image_name, PROMPTS[key], seed)})["prompt_id"]
    while True:
        history = cb.get(f"/history/{pid}")
        if pid in history:
            break
        if time.time() - started > 900:
            raise SystemExit(f"{key}: no result after 15 minutes")
        time.sleep(2)
    images = [item for node in history[pid]["outputs"].values() for item in node.get("images", [])]
    if not images:
        raise SystemExit(f"{key}: graph produced no image")
    output = stage / f"{key}_raw.png"
    output.write_bytes(cb.fetch_image(images[0]))
    record = {
        "key": key, "file": output.name, "seed": seed,
        "prompt": PROMPTS[key] + TAIL, "negative_prompt": NEG,
        "model": cb.CKPT, "vae": cb.VAE,
        "loras": [{"name": STYLE, "weight": 0.72}, {"name": cb.PIXEL_LORA, "weight": 0.9}],
        "controlnet": {"name": CONTROL, "type": "canny/lineart/anime_lineart/mlsd", "strength": 0.78, "end_percent": 0.82, "reference": str(ref)},
        "sampler": "dpmpp_2m", "scheduler": "karras", "steps": 30, "cfg": 7.0,
        "resolution": "768x512", "seconds": round(time.time() - started, 1), "gpu_index": 1,
        "date": time.strftime("%Y-%m-%d"),
    }
    with (stage / "gen_log.jsonl").open("a", encoding="utf-8") as log:
        log.write(json.dumps(record) + "\n")
    print(key, output, record["seconds"])


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--refs", required=True)
    parser.add_argument("--stage", required=True)
    args = parser.parse_args()
    refs = Path(args.refs)
    stage = Path(args.stage)
    stage.mkdir(parents=True, exist_ok=True)
    for index, ref in enumerate(sorted(refs.glob("hus_*.png"))):
        generate(ref, stage, 72701 + index)


if __name__ == "__main__":
    main()
