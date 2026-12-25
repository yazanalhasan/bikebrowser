"""Render bovids pose references with Blender only (no game-asset overwrite)."""
import argparse
import os
from pathlib import Path
import subprocess


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", required=True)
    args = parser.parse_args()
    here = Path(__file__).resolve().parent
    output = Path(args.output).resolve()
    output.mkdir(parents=True, exist_ok=True)
    blender = os.getenv(
        "BLENDER",
        r"C:\Program Files\Blender Foundation\Blender 5.1\blender.exe",
    )
    subprocess.run(
        [
            blender, "-b", "-t", "4", "--factory-startup",
            "--python-exit-code", "1", "-P", str(here / "rig.py"), "--",
            str(output), "herd", "hus_buffalo", "hus_zebu", "hus_cattle",
        ],
        check=True,
        env={**os.environ, "CUDA_VISIBLE_DEVICES": "-1"},
    )


if __name__ == "__main__":
    main()
