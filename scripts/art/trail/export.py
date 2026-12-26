"""Run from repository root. Optional path to existing Blender frames for finishing only."""
import os
import sys
import subprocess
import tempfile
from pathlib import Path

HERE=Path(__file__).resolve().parent
OUT=HERE.parents[2]/'public/game/turkish'
OUT.mkdir(parents=True,exist_ok=True)
BLENDER=os.getenv('BLENDER',r'C:\Program Files\Blender Foundation\Blender 5.1\blender.exe')
ASEPRITE=os.getenv('ASEPRITE',r'C:\Program Files\Aseprite\Aseprite.exe')
NAMES={0:'trail_motorcycle',1:'trail_motorcycle_fuel_tank',2:'trail_motorcycle_knobby_tires',
       4:'trail_motorcycle_windshield',8:'trail_motorcycle_tool_roll',15:'trail_motorcycle_full'}

with tempfile.TemporaryDirectory() as temp:
    stage=Path(sys.argv[1] if len(sys.argv)>1 else temp).resolve()
    if len(sys.argv)==1:
        subprocess.run([BLENDER,'-b','-t','4','--factory-startup','--python-exit-code','1',
                        '-P',str(HERE/'bike.py'),'--',str(stage)],check=True,
                       env={**os.environ,'CUDA_VISIBLE_DEVICES':'-1'})
    for mask in range(16):
        src=stage/f'trail_motorcycle_{mask:02}.png'
        name=NAMES.get(mask,f'trail_motorcycle_{mask:02}')
        dest=OUT/(name+'.png')
        subprocess.run([ASEPRITE,'-b','--script-param','input='+str(src),
                        '--script-param','output='+str(dest),'--script',str(HERE/'finish.lua')],check=True)
        if not dest.exists():
            raise RuntimeError(dest)
