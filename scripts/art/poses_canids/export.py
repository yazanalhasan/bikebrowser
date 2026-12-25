"""Render and finish the paired animal poses on the CPU."""
import os
from pathlib import Path
import subprocess
import tempfile

here = Path(__file__).resolve().parent
blender = os.getenv("BLENDER", r"C:\Program Files\Blender Foundation\Blender 5.1\blender.exe")
aseprite = os.getenv("ASEPRITE", r"C:\Program Files\Aseprite\Aseprite.exe")
target = here.parents[2] / "public/game/husbandry/canids"
with tempfile.TemporaryDirectory() as stage:
    subprocess.run([blender, "-b", "-t", "4", "--factory-startup", "--python-exit-code", "1",
                    "-P", str(here / "rig.py"), "--", stage, "dogs", *"dog_mastiff dog_sled dog_wool dog_swahili".split()],
                   check=True, env={**os.environ, "CUDA_VISIBLE_DEVICES": "-1"})
    for frame in sorted(Path(stage).glob("*.png")):
        subprocess.run([aseprite, "-b", "--script-param", "input=" + str(frame),
                        "--script-param", "output=" + str(target / frame.name),
                        "--script", str(here / "finish.lua")], check=True)
