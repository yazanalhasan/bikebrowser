"""Run from repository root. Optional path to existing Blender frames for finishing only."""
import os
import sys
import subprocess
import tempfile
from pathlib import Path

HERE=Path(__file__).resolve().parent
OUT=HERE.parents[2]/'public/game/arabian'
OUT.mkdir(parents=True,exist_ok=True)
BLENDER=os.getenv('BLENDER',r'C:\Program Files\Blender Foundation\Blender 5.1\blender.exe')
ASEPRITE=os.getenv('ASEPRITE',r'C:\Program Files\Aseprite\Aseprite.exe')
NAMES={0:'coastal_dhow',1:'coastal_dhow_sail_rigging',2:'coastal_dhow_hull_reinforcement',
       4:'coastal_dhow_navigation_light',8:'coastal_dhow_cargo_hold',15:'coastal_dhow_full'}

with tempfile.TemporaryDirectory() as temp:
    stage=Path(sys.argv[1] if len(sys.argv)>1 else temp).resolve()
    if len(sys.argv)==1:
        subprocess.run([BLENDER,'-b','-t','4','--factory-startup','--python-exit-code','1',
                        '-P',str(HERE/'boat.py'),'--',str(stage)],check=True,
                       env={**os.environ,'CUDA_VISIBLE_DEVICES':'-1'})
    for mask in range(16):
        src=stage/f'coastal_dhow_{mask:02}.png'
        name=NAMES.get(mask,f'coastal_dhow_{mask:02}')
        dest=OUT/(name+'.png')
        subprocess.run([ASEPRITE,'-b','--script-param','input='+str(src),
                        '--script-param','output='+str(dest),'--script',str(HERE/'finish.lua')],check=True)
        if not dest.exists():
            raise RuntimeError(dest)
