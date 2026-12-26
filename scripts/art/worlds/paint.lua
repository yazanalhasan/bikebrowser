-- Original landscapes drawn on two native grids. Run from the repository root.
local out = "public/game/capstone/worlds/"
local ink = "2a1a14"
local colors = {}
local function rgb(c)
  if not colors[c] then colors[c] = app.pixelColor.rgba(tonumber(c:sub(1,2),16),tonumber(c:sub(3,4),16),tonumber(c:sub(5,6),16),255) end
  return colors[c]
end
local floor,abs,max,min,sin=math.floor, math.abs, math.max, math.min, math.sin
local function round(x) return floor(x+.5) end
local function pick(a,f) return a[max(1,min(#a,1+floor(f*#a)))] end
local function range(a,b) return math.random(round(a),round(b)) end
local function landscape(world,card)
  local W,H=card and 80 or 384,card and 56 or 120
  local s=card and .46 or 1
  local X,Y=W//2,card and 34 or 72
  local spr=Sprite(W,H,ColorMode.RGB)
  local im=spr.cels[1].image
  local function px(x,y,c)
    x,y=round(x),round(y)
    if x>=0 and y>=0 and x<W and y<H then im:drawPixel(x,y,rgb(c)) end
  end
  local function bar(x,y,w,c) for i=0,round(w)-1 do px(x+i,y,c) end end
  local function line(x,y,u,v,c)
    local d=max(1,round(max(abs(u-x),abs(v-y))))
    for i=0,d do px(x+(u-x)*i/d,y+(v-y)*i/d,c) end
  end
  local function disk(x,y,r,c)
    for j=-round(r),round(r) do
      local w=floor(math.sqrt(max(0,r*r-j*j)))
      bar(x-w,y+j,w*2+1,c)
    end
  end
  local function sky(ramp)
    for y=0,Y do
      local f=y/Y
      bar(0,y,W,pick(ramp,f))
      for i=1,W//16 do bar(range(0,W),y,range(1,11),pick(ramp,f+range(-2,2)/Y)) end
    end
  end
  local function stars(n)
    for i=1,n do
      local x,y=range(1,W-2),range(1,Y*.65)
      if i%17==0 then bar(x-1,y,3,"82a8c0"); px(x,y-1,"82a8c0");px(x,y+1,"82a8c0") end
      px(x,y,i%3==0 and "fff5da" or "6591a9")
    end
  end
  local function ribbons(n,lo,hi,colors)
    for i=1,n do
      local x,y=range(-15,W),range(lo*s,hi*s)
      local c=colors[range(1,#colors)]
      bar(x,y,range(6*s,44*s),c)
      if i%3==0 then bar(x+6,y-1,range(3,12),c) end
    end
  end
  local function ridge(base,h,c,lit,phase)
    for x=0,W-1 do
      local a=x/s+phase
      local y=round(Y-s*(base+h*(.36+.28*sin(.064*a)+.17*sin(.14*a)+.08*sin(.45*a)+.09*math.random())))
      for j=y,Y do px(x,j,c) end
      if sin(.064*a)>0 then px(x,y,lit) end
    end
  end
  local function plane(p)
    for y=Y,H-1 do
      local f=(y-Y)/(H-Y)
      bar(0,y,W,pick(p,f))
      for i=1,W//10 do
        local x=range(0,W)
        bar(x,y,range(1,3+f*12),pick(p,f+range(-10,10)/60))
      end
    end
  end
  local function rock(x0,y0,w,h,p,ice)
    -- Asymmetric buttresses, broken strata and a lit western rim.
    local seed=range(0,20)
    for j=0,h do
      local f=j/h
      local width=w*(.09+.45*f+.46*f^4)
      if not ice then width=w*(.22+.12*f+.66*f^3+.05*sin(19*f)) end
      if ice then width=w*(.14+.32*f+.54*f^3) end
      local cx=x0+(ice and -1 or 1)*w*(.16-.26*f)
      if ice then cx=cx+sin(seed)*w*(1-f)*.38 end
      local l=round(cx-width*.85+range(-1,1)*s)
      local r=round(cx+width+range(-1,1)*s)
      local y=y0-h+j
      for x=l,r do
        local a=(x-l)/max(1,r-l)
        local v=a*.75+.16*sin(27*a+seed)+.1*f
        if ice then v=v+.06*math.random() else v=v+.09*sin(j*.91)+.12*math.random() end
        local c=pick(p,v)
        if x==l or j==0 then c=p[1] elseif x==r then c=p[#p] end
        px(x,y,c)
      end
      if j%6==3 then bar(l,y,max(1,width*.3),p[2]) end
    end
    for i=1,w do bar(range(x0-w,x0+w),y0+range(0,2),range(1,4),p[range(2,#p)]) end
  end
  local function shore(side,tip,width,height,p)
    for j=0,width do
      local x=side==1 and tip+j or tip-j
      local t=j/width
      local h=height*(t^.8+.08*sin(t*10)+.04*sin(t*35)+math.random()*.03)
      local b=Y+round((6+11*t)*s)
      local top=round(b-h)
      for y=top,b do
        local k=(y-top)/max(1,h)
        px(x,y,pick(p,k*.6+.16+sin(j*.23+k)*.13+math.random()*.09))
      end
      px(x,top,p[1]); px(x,b,p[#p])
      if j%2==0 then bar(x,b+range(1,4),range(1,4),p[3]) end
    end
  end
  if world=="ember_basin" then
    sky({"9193a2","a9a0a5","c8aca4","d9b8a0","edc39d","ffce9d","ffe6b2"})
    local x=X+round(37*s)
    disk(x,round(32*s),round(17*s),"ffdbb4")
    disk(x,round(32*s),round(14*s),"fff2c5")
    ribbons(W//6,33,63,{"efb28c","ffcf9b","e4ae96"})
    ridge(4,21,"c57c66","edac7a",47)
    ridge(0,14,"a75e50","d98661",80)
    plane({"f6b670","e8894a","cf7043","bf5c38","a25233","8c4a32"})
    local p={"ffcb89","e8894a","ca6543","a8664a","8c4a32","5a2e22"}
    rock(X-round(39*s),Y+1,round(29*s),round(34*s),p)
    rock(X-round(13*s),Y+2,round(15*s),round(22*s),p)
    for i=1,W//4 do
      local u,v=range(1,W),range(Y+4,H-1)
      local w=range(1,2+(v-Y)*.085)
      bar(u,v,w+1,"813828");bar(u,v-1,w,"f49b5e")
    end
    shore(1,X+round(47*s),W//2,round(56*s),{"fa9861","b3563c","8c4a32","66312b","47232a"})
  elseif world=="saltglass" then
    sky({"884761","af5550","d46845","e68645","f2a65a","ffbb67","ffdc8b"})
    local x,y=X+round(13*s),round(31*s)
    disk(x,y,round(26*s),"ffc059"); disk(x,y,round(23*s),"ff7a2f")
    disk(x,y,round(19*s),"ff9633"); disk(x-1,y-2,round(16*s),"ffdf75")
    ribbons(W//9,42,64,{"ffbe69","ffe28c"})
    ridge(3,14,"bf7750","ffd598",100)
    ridge(0,7,"8a6a5a","b88772",12)
    plane({"fff8de","f4efe6","eae3d7","e7d3bd"})
    -- Crust splits into foreshortened polygons, wider in the foreground.
    local y=Y+round(2*s)
    for row=1,6 do
      local w=round((8+row*8)*s)
      local h=round((1+row*2.2)*s)
      local prev=-w
      while prev<W do
        local u=prev+range(.7*w,1.3*w)
        local a=y+round(.6*h)
        local b=y+h
        line(prev,y,u,y,"bfb7a8")
        line(prev,y+1,u,y+1,"fffaf0")
        local bend=round(w*.16)
        line(u,y,u+bend,a,"9c7766")
        line(u+bend,a,u-bend,b,"bfb7a8")
        line(u+bend-1,a,u-bend-1,b,"fffaf0")
        prev=u
      end
      y=y+h
    end
    local p={"fff9e3","f4efe6","ded4c6","cfa887","b77856","8a6a5a"}
    rock(X-round(49*s),Y+round(11*s),round(15*s),round(20*s),p,true)
    rock(X+round(69*s),Y+round(6*s),round(10*s),round(12*s),p,true)
    if not card then rock(44,99,35,49,p,true);rock(332,93,28,38,p,true) end
  elseif world=="tidewarm" then
    sky({"171e44","2b2e5c","483765","73406f","b8608a","e17d86","ffa36d","f6c453"})
    stars(W//4)
    disk(X,Y-round(7*s),round(25*s),"f6c453")
    disk(X,Y-round(7*s),round(22*s),"fff0a4")
    ribbons(W//9,41,68,{"ce6282","ea8284","ffa46d"})
    ridge(1,9,"8c516e","f2947c",71)
    plane({"f6c453","c07488","735a91","3c5481","2b2e5c"})
    for j=0,H-Y-1 do
      local x=X+round(s*20*sin(j/(12*s)))
      local width=round(16*s+j*.27)
      bar(x-width+range(-4,4),Y+j,2*width,pick({"fff4aa","ffc066","e98081","b8608a"},j/(H-Y)))
      for i=1,6 do bar(x+range(-width*2,width*2),Y+j,range(2,9),i%2==0 and "ffe799" or "764978") end
    end
    shore(-1,X-round(28*s),W//2,round(59*s),{"df838b","855276","6b4a5a","463359","2b2e5c"})
    shore(1,X+round(38*s),W//2,round(72*s),{"ffc86a","9a5477","633774","392757","171e44"})
  else
    sky({"0e1226","131b37","1b3454","274865","3e6c8a","7fa8bd"})
    stars(W//2)
    local x,y=X+round(32*s),round(31*s)
    disk(x,y,round(21*s),"7fa8bd")
    disk(x,y,round(19*s),"cfe6ee")
    disk(x+round(6*s),y+round(2*s),round(16*s),"42748b")
    for n=-32,32 do
      if n<-20 or n>20 or n%3~=0 then px(x+n*s,y+(8-n*.35)*s,"8ee2e1") end
    end
    ridge(2,14,"5591af","cfe6ee",30)
    plane({"cfe6ee","97c7db","7fa8bd","5487a3","3e6c8a"})
    local p={"effaff","cfe6ee","97cdda","5998b5","3e6c8a","12324a"}
    for _,a in ipairs({{-68,18,38},{-45,20,54},{-23,15,24},{59,14,26},{74,22,42}}) do
      rock(X+round(a[1]*s),Y+round(6*s),round(a[2]*s),round(a[3]*s),p,true)
    end
    if not card then rock(24,91,55,82,p,true);rock(335,94,48,61,p,true) end
    for _,a in ipairs({-1,1}) do
      local x,y=X+round(a*9*s),Y+round(9*s)
      for i=1,9 do
        local u,v=x+round(a*(i%2==1 and 14 or -5)*s),y+round(range(2,7)*s)
        line(x,y,u,v,"12324a");line(x,y+1,u,v+1,"b8e4eb")
        if i%3==0 then line(x,y,x-a*12*s,y+2,"3e6c8a") end
        x,y=u,v
      end
    end
  end
  for x=0,W-1 do px(x,0,ink);px(x,H-1,ink) end
  for y=0,H-1 do px(0,y,ink);px(W-1,y,ink) end
  spr:saveAs(out..world..(card and "_card" or "_backdrop")..".png")
  spr:close()
end
for i,world in ipairs({"ember_basin","saltglass","tidewarm","glass_moon"}) do
  for _,card in ipairs({true,false}) do
    math.randomseed(38100+i)
    landscape(world,card)
  end
end
