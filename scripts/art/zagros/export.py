"""Run from repository root. Optional path to existing Blender frames for finishing only."""
import os
import sys
import subprocess
import tempfile
from pathlib import Path

HERE=Path(__file__).resolve().parent
OUT=HERE.parents[2]/'public/game/zagros'
OUT.mkdir(parents=True,exist_ok=True)
BLENDER=os.getenv('BLENDER',r'C:\Program Files\Blender Foundation\Blender 5.1\blender.exe')
ASEPRITE=os.getenv('ASEPRITE',r'C:\Program Files\Aseprite\Aseprite.exe')
NAMES={0:'desert_car',1:'desert_car_cooling_system',2:'desert_car_sand_tires',
       4:'desert_car_water_tank',8:'desert_car_roof_rack',15:'desert_car_full'}

with tempfile.TemporaryDirectory() as temp:
    stage=Path(sys.argv[1] if len(sys.argv)>1 else temp).resolve()
    if len(sys.argv)==1:
        subprocess.run([BLENDER,'-b','-t','4','--factory-startup','--python-exit-code','1',
                        '-P',str(HERE/'car.py'),'--',str(stage)],check=True,
                       env={**os.environ,'CUDA_VISIBLE_DEVICES':'-1'})
    for mask in range(16):
        src=stage/f'desert_car_{mask:02}.png'
        name=NAMES.get(mask,f'desert_car_{mask:02}')
        dest=OUT/(name+'.png')
        subprocess.run([ASEPRITE,'-b','--script-param','input='+str(src),
                        '--script-param','output='+str(dest),'--script',str(HERE/'finish.lua')],check=True)
        if not dest.exists():
            raise RuntimeError(dest)
