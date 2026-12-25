def build(key,act):
    from rig import oval,rod,cone,path
    fur,cream,shade,stripe='#e98939','#fff1d7','#b55b27','#843716'
    ink='#321e1a'
    # One tabby, with the pelvis tucked for sitting or lifted in stride.
    # Keep the seated head tucked into the shoulders.  The old z=28 placement
    # left a visible column of neck between the chest and jaw at game scale.
    x,z=(12,17) if act else (6,24)
    h,k=(-6,11) if act else (-5,8)
    path([(-7,1,k),(-12,2,k+1 if act else 3),(-16,1,k+5 if act else 3),(-17,1,k+10 if act else 6)],1.6,fur)
    rod((-17,1,k+10 if act else 6),(-16,1,k+11 if act else 7),1.45,stripe)
    oval((h,0,k),(6,5,7),fur)
    oval((0,0,12 if act else 15),(10.4 if act else 12,5,6.25),fur,4 if act else 66)
    oval((x-4,0,z-5),(5,4.8,6),fur,15)
    oval((x-2,-2,z-5),(3.8,3.3,5),cream,-14)
    for i in range(3):
        if act:
            oval((-5+i*4,-4,15),(.97,1.5,3.1),stripe,12)
        else:
            oval((-4+i,-4.2,14+i*3),(2.8,1.4,.83),stripe,-9)
    for side in (1,-1):
        d=side*2.6
        coat=shade if side>0 else fur
        knee=(h+2,d,6)
        ankle=(h-3 if act and side<0 else h+2,d,3)
        rear=(ankle[0]+(-2 if act and side<0 else 2),d,1.5)
        oval((h,d,k-1),(4,3,5.5),coat,-20)
        rod((h,d,k),knee,2.75,coat)
        rod(knee,ankle,1.65,coat)
        rod(ankle,rear,1.25,coat)
        oval(rear,(2.4,1.8,1.45),cream)
        elbow=(x-5,d,7 if act else 10)
        foot=(x+3 if act and side<0 else x-7 if act else x+side*2,d,1.5 if not act or side<0 else 3.2)
        rod((x-4,d,z-6),elbow,2,coat)
        rod(elbow,foot,1.45,coat)
        oval(foot,(2.25,1.65,1.43),cream)
    oval((x,0,z),(6.1,5.5,5.8),fur)
    for i in (-1,1):
        cone((x+i*3.5,0,z+3),(x+i*5,0,z+9),2.9,.45,stripe)
        cone((x+i*3.5,-1.3,z+3),(x+i*4.8,-.7,z+7.6),2,.15,'#ee986c')
    for i in range(3):
        oval((x-2+i*1.8,-3.65,z+3.7),(.62,1,1.6),stripe,-8)
    oval((x+3.7,-3.5,z-1.8),(3.45,2.3,2.55),cream)
    oval((x+6,-4.8,z-.86),(1.15,1,1),ink)
    oval((x+1.8,-5.1,z+.65),(1.62,1.18,2.05),ink)
    oval((x+2.2,-6.25,z+1.34),(.72,.45,.72),cream)
    for i in range(2):
        oval((x-4,-4,z-i*1.9),(2.1,1,.65),stripe,12)
