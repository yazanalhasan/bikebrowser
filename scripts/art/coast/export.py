"""Run from repository root. Optional path to existing Blender frames for finishing only."""
import os
import sys
import subprocess
import tempfile
from pathlib import Path

HERE=Path(__file__).resolve().parent
OUT=HERE.parents[2]/'public/game/swahili'
OUT.mkdir(parents=True,exist_ok=True)
BLENDER=os.getenv('BLENDER',r'C:\Program Files\Blender Foundation\Blender 5.1\blender.exe')
ASEPRITE=os.getenv('ASEPRITE',r'C:\Program Files\Aseprite\Aseprite.exe')
NAMES={0:'reef_boat',1:'reef_boat_lateen_sail',2:'reef_boat_hull_caulking',
       4:'reef_boat_reef_keel',8:'reef_boat_spice_cargo',15:'reef_boat_full'}

with tempfile.TemporaryDirectory() as temp:
    stage=Path(sys.argv[1] if len(sys.argv)>1 else temp).resolve()
    if len(sys.argv)==1:
        subprocess.run([BLENDER,'-b','-t','4','--factory-startup','--python-exit-code','1',
                        '-P',str(HERE/'boat.py'),'--',str(stage)],check=True,
                       env={**os.environ,'CUDA_VISIBLE_DEVICES':'-1'})
    for mask in range(16):
        src=stage/f'reef_boat_{mask:02}.png'
        name=NAMES.get(mask,f'reef_boat_{mask:02}')
        dest=OUT/(name+'.png')
        subprocess.run([ASEPRITE,'-b','--script-param','input='+str(src),
                        '--script-param','output='+str(dest),'--script',str(HERE/'finish.lua')],check=True)
        if not dest.exists():
            raise RuntimeError(dest)
