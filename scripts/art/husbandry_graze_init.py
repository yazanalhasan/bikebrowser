"""Compose a head-lowered grazing pose from a picked idle raw (our own generated art), used as the img2img init.

    python scripts/art/husbandry_graze_init.py <stage>    # writes <stage>/{llama,alpaca}_graze_init.png
"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ndi
S = sys.argv[1].rstrip('/\\') + '/'   # stage with the picked idle raws
OUT = S

def mask_poly(size, pts):
    m=Image.new('L',size,0); ImageDraw.Draw(m).polygon(pts,fill=255); return np.array(m)>0

def make(name, seed, head_poly, cut_poly, neck_base, neck_ctrl, neck_end, w0, w1, head_pivot, head_rot, head_at, body_col_pt, shift=0):
    im=Image.open(S+'%s_idle_%d_raw.png'%(name,seed)).convert('RGB')
    a=np.array(im).astype(int)
    if shift:   # move the animal left first, so the lowered head has room in front (no clipping)
        bg0=tuple(int(v) for v in np.median(np.concatenate([a[0],a[-1],a[:,0],a[:,-1]]),axis=0))
        moved=Image.new('RGB',im.size,bg0); moved.paste(im,(shift,0)); im=moved; a=np.array(im).astype(int)
        sh=lambda p:(p[0]+shift,p[1])
        head_poly=[sh(p) for p in head_poly]; cut_poly=[sh(p) for p in cut_poly]
        neck_base,neck_ctrl,neck_end,head_pivot,head_at,body_col_pt=map(sh,(neck_base,neck_ctrl,neck_end,head_pivot,head_at,body_col_pt))
    border=np.concatenate([a[0],a[-1],a[:,0],a[:,-1]]); bg=tuple(int(v) for v in np.median(border,axis=0))
    fg=np.abs(a-bg).sum(axis=2)>45
    grey=(a.max(axis=2)-a.min(axis=2))<20
    fg&=~grey
    fg=ndi.binary_fill_holes(ndi.binary_closing(fg,iterations=2))
    fg=ndi.binary_opening(fg,iterations=3)
    rgba=np.dstack([a,np.where(fg,255,0)]).astype(np.uint8)
    head=rgba.copy(); head[~mask_poly(im.size,head_poly),3]=0
    body=rgba.copy(); body[mask_poly(im.size,cut_poly),3]=0
    canvas=Image.new('RGBA',im.size,bg+(255,))
    # neck: thick tapered bezier filled with the animal's own fleece texture
    tex=im.crop((body_col_pt[0]-40,body_col_pt[1]-40,body_col_pt[0]+40,body_col_pt[1]+40))
    tiled=Image.new('RGB',im.size)
    for x in range(0,1024,80):
        for y in range(0,1024,80): tiled.paste(tex,(x,y))
    nm=Image.new('L',im.size,0); d=ImageDraw.Draw(nm)
    for i in range(61):
        t=i/60
        x=(1-t)**2*neck_base[0]+2*(1-t)*t*neck_ctrl[0]+t*t*neck_end[0]
        y=(1-t)**2*neck_base[1]+2*(1-t)*t*neck_ctrl[1]+t*t*neck_end[1]
        r=(w0+(w1-w0)*t)/2
        d.ellipse((x-r,y-r,x+r,y+r),fill=255)
    nmask=np.array(nm)>0
    ring=ndi.binary_dilation(nmask,iterations=8)&~nmask
    c=np.array(canvas); c[ring]=(70,32,22,255); canvas=Image.fromarray(c,'RGBA')
    canvas.paste(tiled.convert('RGBA'),(0,0),nm)
    bl=Image.fromarray(body,'RGBA'); canvas.alpha_composite(bl)
    # re-lay the neck over the chest so the joint reads as one shape
    canvas.paste(tiled.convert('RGBA'),(0,0),nm)
    h=Image.fromarray(head,'RGBA').rotate(head_rot,resample=Image.NEAREST,center=head_pivot)
    layer=Image.new('RGBA',im.size,(0,0,0,0))
    layer.paste(h,(head_at[0]-head_pivot[0],head_at[1]-head_pivot[1]),h)
    canvas.alpha_composite(layer)
    canvas.convert('RGB').save(OUT+name+'_graze_init.png')

# llama faces left
make('llama',9,[(285,160),(455,160),(462,300),(420,335),(360,325),(285,330)],
     [(285,160),(470,160),(470,420),(455,440),(380,455),(340,420),(285,330)],
     (445,500),(300,430),(315,625),125,70,(400,300),62,(325,625),(590,500))
# alpaca faces right
make('alpaca',8,[(540,60),(860,60),(860,350),(740,375),(620,370),(540,300)],
     [(530,60),(880,60),(880,360),(770,420),(752,505),(560,505),(535,330),(520,300)],
     (640,600),(890,500),(875,790),175,105,(660,320),-28,(895,805),(400,620), shift=-110)
