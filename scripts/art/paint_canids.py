"""Paint the four husbandry dogs in the Act 1 style.

The checked-in pre-render sprite is the img2img colour/proportion source.  The
Blender render is used only as a Canny/ControlNet pose reference.  ComfyUI must
already be running on port 8190.
"""
from __future__ import annotations

import argparse
import hashlib
import io
import json
import subprocess
from pathlib import Path

from PIL import Image

import comfy_backdrop as cb
import comfy_husbandry as husbandry
from husbandry_specs import NEGATIVE, SPECS, STYLE_PREFIX


ROOT = Path(__file__).resolve().parents[2]
CANIDS = ROOT / "public/game/husbandry/canids"
KEYS = ("dog_mastiff", "dog_sled", "dog_wool", "dog_swahili")
SEEDS = {
    "dog_mastiff_idle": 728101,
    "dog_mastiff_action": 728102,
    "dog_sled_idle": 728201,
    "dog_sled_action": 728202,
    "dog_wool_idle": 728301,
    "dog_wool_action": 728302,
    "dog_swahili_idle": 728401,
    "dog_swahili_action": 728402,
}


def finalize(stage: Path) -> None:
    """Write truthful per-file provenance for the selected final paint."""
    parent_text = subprocess.run(
        ["git", "show", "58db04c1~1:docs/husbandry-canids-art.provenance.json"],
        cwd=ROOT, check=True, capture_output=True, text=True, encoding="utf-8").stdout
    parent = json.loads(parent_text)
    logs = {}
    for line in (stage / "paint_log.jsonl").read_text(encoding="utf-8").splitlines():
        item = json.loads(line)
        logs[item["key"]] = item
    selected_paint = {f"{key}_{frame}" for key in ("dog_mastiff", "dog_wool", "dog_swahili")
                      for frame in ("idle", "action")}
    out = []
    for entry in parent:
        key = entry["key"]
        path = ROOT / entry["file"]
        with Image.open(path) as image:
            entry["size"] = list(image.size)
        entry["sha256"] = sha256(path)
        entry["date"] = "2026-12-25"
        if key in selected_paint:
            log = logs[key]
            for field in ("seed", "prompt", "negative_prompt", "model", "vae", "loras",
                          "sampler", "scheduler", "steps", "cfg", "denoise", "controlnet"):
                entry[field] = log[field]
            entry["raw_sha256"] = sha256(stage / f"{key}_raw.png")
            entry["init_image"] = log["source"]
            entry["pose_reference_sha256"] = log["pose_sha256"]
            entry["gpu_index"] = 0
            entry["source"] = ("scripts/art/paint_canids.py (ComfyUI, SDXL base + "
                               "bbact1style_v2 + pixel-art-xl + ControlNet union)")
            entry["post"] = ("Pre-render colour/proportion source with Blender pose reference; "
                             "grey key and 8x nearest cut; Krita PNG cleanup; Aseprite hard alpha "
                             "and warm #2a1a14 native-grid boundary.")
        elif key.startswith("dog_sled_"):
            entry["post"] = (entry["post"] + " Selected from 58db04c1~1 because its stride reads "
                             "more clearly than the controlled repaint; Krita PNG cleanup; "
                             "Aseprite hard alpha and warm #2a1a14 native-grid boundary.")
        out.append(entry)
    provenance = ROOT / "docs/husbandry-canids-art.provenance.json"
    provenance.write_text(json.dumps(out, indent=2) + "\n", encoding="utf-8")

    by_key = {entry["key"]: entry for entry in out}
    manifest_path = ROOT / "docs/act1-art-manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    for asset in manifest["entries"]:
        if not asset.get("target_repo_path", "").startswith("public/game/husbandry/canids/"):
            continue
        entry = by_key[asset["slot"]]
        asset["origin"] = "generated"
        asset["size"] = entry["size"]
        asset["sha256"] = entry["sha256"]
        asset["source"] = entry["source"]
        asset["qa"] = {
            "score": 4,
            "notes": ("Card #728: compared at native size and 3x beside Act 1 dog_brown and "
                      "bighorn_sheep; phone evidence is 390x844; transparent trimmed PNG; "
                      "reference status pending owner curation."),
        }
        asset["provenance"] = {
            "tool": entry["source"], "workflow": "scripts/art/paint_canids.py",
            "post": entry["post"], "date": entry["date"],
            "model": entry.get("model"), "seed": entry.get("seed"),
            "prompt": entry.get("prompt"),
        }
        asset["provenance"] = {k: v for k, v in asset["provenance"].items() if v is not None}
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")

    rows = []
    for entry in out:
        rows.append(f"| `{entry['key']}` | {entry['size'][0]}x{entry['size'][1]} | "
                    f"`{entry['sha256'][:16]}` | {entry.get('seed', '-')} |")
    markdown = "# Canids artwork (card #728)\n\n"
    markdown += ("The four dog pairs were painted from the `58db04c1~1` pre-render cuts. "
                 "Blender supplied pose/facing reference only; ComfyUI used SDXL base, "
                 "`bbact1style_v2`, `pixel-art-xl`, and ControlNet union. Krita normalized "
                 "the selected PNGs (with non-fatal Fontconfig warnings), and Aseprite applied "
                 "hard alpha plus the warm native-grid boundary. The sled pair retains the parent "
                 "paint because its raised-paw action read more clearly than the controlled repaint. "
                 "The existing silver fox is the finish target.\n\n")
    markdown += "| key | size | sha256 | seed |\n|---|---:|---|---:|\n" + "\n".join(rows) + "\n\n"
    markdown += ("## Rebuild\n\n```powershell\n"
                 "python scripts/art/paint_canids.py --stage <stage> --pose-dir <blender-reference-dir>\n"
                 "python scripts/art/fix_canids_455.py block\n"
                 "python scripts/art/fix_canids_455.py legs\n"
                 "python scripts/art/fix_canids_455.py specks\n"
                 "node scripts/generate-act1-art-registry.mjs\n"
                 "python scripts/art/husbandry_evidence.py --group canids --ref dog_brown bighorn_sheep --ground dogpark_grass\n"
                 "```\n")
    (ROOT / "docs/husbandry-canids-art.md").write_text(markdown, encoding="utf-8")


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def gpu_fault_check() -> None:
    """Stop immediately on a new NVIDIA driver or WHEA/PCIe event."""
    command = (
        "$events=Get-WinEvent -FilterHashtable @{LogName='System';"
        "StartTime=(Get-Date).AddMinutes(-10)} -ErrorAction SilentlyContinue | "
        "Where-Object {$_.ProviderName -match 'nvlddmkm|WHEA' -or "
        "$_.Message -match 'PCIe|PCI Express'}; "
        "$events | Select-Object -First 1 TimeCreated,ProviderName,Id,Message | ConvertTo-Json -Compress"
    )
    result = subprocess.run(["powershell", "-NoProfile", "-Command", command],
                            capture_output=True, text=True, timeout=60)
    if result.stdout.strip():
        raise SystemExit("GPU/PCIe fault event detected; stopping GPU0 work: " + result.stdout[:600])


def canvas(path: Path, *, render: bool) -> Image.Image:
    """Put a transparent sprite/render on the same neutral SDXL canvas."""
    source = Image.open(path).convert("RGBA")
    if render:
        width = 1024
    else:
        # Native sprites were sampled from a 1024 image on an 8 px grid.
        width = min(760, source.width * 8)
    height = max(1, round(source.height * width / source.width))
    source = source.resize((width, height), Image.Resampling.NEAREST)
    if height > 900:
        height = 900
        width = max(1, round(source.width * height / source.height))
        source = source.resize((width, height), Image.Resampling.NEAREST)
    out = Image.new("RGBA", (1024, 1024), (142, 142, 142, 255))
    out.alpha_composite(source, ((1024 - width) // 2, (1024 - height) // 2))
    return out.convert("RGB")


def graph(prompt: str, seed: int, init_name: str, control_name: str) -> dict:
    g = cb.workflow(prompt, 1024, 1024, seed, steps=30, cfg=7.0,
                    negative=NEGATIVE, style_weight=0.6, pixel_weight=1.0)
    g["11"] = {"class_type": "LoadImage", "inputs": {"image": init_name}}
    g["12"] = {"class_type": "VAEEncode", "inputs": {"pixels": ["11", 0], "vae": ["2", 0]}}
    g["13"] = {"class_type": "LoadImage", "inputs": {"image": control_name}}
    g["14"] = {"class_type": "Canny", "inputs": {"image": ["13", 0], "low_threshold": 0.22,
                                                       "high_threshold": 0.55}}
    g["15"] = {"class_type": "ControlNetLoader",
                 "inputs": {"control_net_name": "controlnet-union-sdxl-1.0-promax.safetensors"}}
    g["16"] = {"class_type": "SetUnionControlNetType",
                 "inputs": {"control_net": ["15", 0], "type": "canny/lineart/anime_lineart/mlsd"}}
    g["17"] = {"class_type": "ControlNetApplyAdvanced",
                 "inputs": {"positive": ["5", 0], "negative": ["6", 0],
                            "control_net": ["16", 0], "image": ["14", 0],
                            "strength": 0.48, "start_percent": 0.0, "end_percent": 0.72,
                            "vae": ["2", 0]}}
    g["8"]["inputs"].update({"latent_image": ["12", 0], "denoise": 0.48,
                              "positive": ["17", 0], "negative": ["17", 1]})
    g["10"]["inputs"]["filename_prefix"] = "canids_paint"
    return g


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--stage", required=True, type=Path)
    parser.add_argument("--pose-dir", type=Path)
    parser.add_argument("--only", choices=KEYS)
    parser.add_argument("--finalize", action="store_true")
    args = parser.parse_args()
    if args.finalize:
        finalize(args.stage)
        return
    if not args.pose_dir:
        parser.error("--pose-dir is required unless --finalize is used")
    args.stage.mkdir(parents=True, exist_ok=True)
    cb.COMFY = "http://127.0.0.1:8190"
    husbandry.cb.COMFY = cb.COMFY
    cards = cb.check_gpus()
    spec = SPECS["canids"]

    for key in KEYS:
        if args.only and key != args.only:
            continue
        for frame in ("idle", "action"):
            name = f"{key}_{frame}"
            source = CANIDS / f"{name}.png"
            pose = args.pose_dir / f"{name}.png"
            init_path = args.stage / f"{name}_init.png"
            control_path = args.stage / f"{name}_control.png"
            canvas(source, render=False).save(init_path)
            canvas(pose, render=True).save(control_path)
            init_name = husbandry.upload(init_path)
            control_name = husbandry.upload(control_path)
            prompt = (STYLE_PREFIX + spec[key][frame] +
                      ", compact hand-painted Act 1 game palette, crisp clusters, no gradients, "
                      "warm dark-brown one-pixel outline, preserve the exact silhouette and stride from the pose reference")
            raw, seconds = husbandry.run(graph(prompt, SEEDS[name], init_name, control_name))
            gpu_fault_check()
            raw_path = args.stage / f"{name}_raw.png"
            raw_path.write_bytes(raw)
            out_path = args.stage / f"{name}.png"
            size = husbandry.cut(raw_path, out_path, mirror=False,
                                  target=spec[key]["target"], peel=spec[key].get("peel", True))
            entry = {
                "key": name, "source": str(source.relative_to(ROOT)).replace("\\", "/"),
                "source_sha256": sha256(source), "pose_reference": str(pose),
                "pose_sha256": sha256(pose), "seed": SEEDS[name], "prompt": prompt,
                "negative_prompt": NEGATIVE, "model": cb.CKPT, "vae": cb.VAE,
                "loras": [{"name": cb.STYLE_LORA, "weight": 0.6},
                          {"name": cb.PIXEL_LORA, "weight": 1.0}],
                "controlnet": {"name": "controlnet-union-sdxl-1.0-promax.safetensors",
                               "type": "canny/lineart/anime_lineart/mlsd", "strength": 0.48,
                               "start": 0.0, "end": 0.72},
                "sampler": "dpmpp_2m", "scheduler": "karras", "steps": 30, "cfg": 7.0,
                "denoise": 0.48, "seconds": seconds, "cut_size": size,
                "gpus_at_start": cards,
            }
            with (args.stage / "paint_log.jsonl").open("a", encoding="utf-8") as log:
                log.write(json.dumps(entry) + "\n")
            print(name, size, seconds, flush=True)


if __name__ == "__main__":
    main()
