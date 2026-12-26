-- Run from the repository root in Aseprite. All drawings are on the native grid.
local root='public/game/swahili/'
local I='2a1a14'
local cream,sand,clay,red,wood,umber='fff0bf','f7c370','cf773d','b54331','945038','603633'
local lime,leaf,jade,pine='ced85d','77a644','368156','19554c'
local mint,aqua,sea,deep='acedd7','55c7bf','228b9b','13526c'
local S,A,W,H
local palette={}
local floor,sin,cos,abs=math.floor,math.sin,math.cos,math.abs
local function start(w,h)
  S=Sprite(w,h,ColorMode.RGB)
  A=S.cels[1].image
  W,H=w,h
end
local function p(x,y,c)
  if x>=0 and y>=0 and x<W and y<H then
    if not palette[c] then palette[c]=app.pixelColor.rgba(tonumber(c:sub(1,2),16),tonumber(c:sub(3,4),16),tonumber(c:sub(5),16),255) end
    A:drawPixel(x,y,palette[c])
  end
end
local function rect(x,y,w,h,c)
  for j=y,y+h-1 do for i=x,x+w-1 do p(i,j,c) end end
end
local function line(x,y,u,v,c,n)
  local len=math.max(1,abs(x-u),abs(y-v))
  for j=0,len do rect(floor(x+(u-x)*j/len+.5),floor(y+(v-y)*j/len+.5),n or 1,n or 1,c) end
end
local function oval(x,y,w,h,c)
  for j=-h,h do
    local r=floor(w*math.sqrt(1-(j/h)^2)+.5)
    rect(x-r,y+j,r*2+1,1,c)
  end
end
local function save(name)
  local b=A:clone()
  for y=1,H-2 do for x=1,W-2 do
    if b:getPixel(x,y)==0 and (b:getPixel(x-1,y)~=0 or b:getPixel(x+1,y)~=0 or b:getPixel(x,y-1)~=0 or b:getPixel(x,y+1)~=0) then p(x,y,I) end
  end end
  S:saveAs(root..name..'.png')
  S:close()
end
local function palm(x,y,h)
  for j=0,h do
    local u=x+floor(5*(j/h)^1.6+.5)
    rect(u,y-j,4,1,umber)
    rect(u+1,y-j,2,1,j%4==0 and wood or clay)
  end
  x=x+6;y=y-h
  for _,d in ipairs({-1,1}) do
    for i=1,3 do
      for a=0,16 do
        local u=x+d*floor(a*(1.2-i*.15))
        local v=y+floor(a*(i-2)*.67-6*sin(a/16*3.14))
        rect(u,v,2,3+(a%3),pine)
        rect(u,v,2,2,i==1 and leaf or jade)
        p(u,v,i==1 and lime or leaf)
      end
    end
  end
  oval(x,y+2,2,2,wood)
end
local function canopy(x,y,w)
  oval(x,y,w,6,pine)
  for i=-w+4,w-3,5 do
    local v=y-3+floor(2*sin(i))
    oval(x+i,v,5,4,jade)
    oval(x+i-1,v-2,4,3,leaf)
    rect(x+i-3,v-4,4,1,lime)
  end
end
local function mangrove(x,y)
  for i=-2,2 do
    line(x,y-18,x+i*5,y-7,umber,2)
    line(x+i*5,y-7,x+i*7,y,wood,2)
  end
  rect(x-2,y-25,5,14,umber)
  rect(x-1,y-25,2,11,clay)
  canopy(x-9,y-22,12);canopy(x+9,y-24,12);canopy(x,y-31,14)
end
local function house(x,y,w,h)
  rect(x,y-h,w,h,'d28955');rect(x,y-h,w-6,h,'ffe1a1')
  rect(x,y-h+3,w-6,2,sand);rect(x,y-h+5,2,h-6,cream)
  for i=1,3 do rect(x+w-5,y-h+i*7,3,3,wood) end
  for i=1,6 do rect(x+2+i*7%(w-10),y-4-i*3,3,1,sand) end
  rect(x+3,y-10,6,10,wood);oval(x+6,y-10,3,3,wood)
  for k=0,2 do rect(x+4+k*6,y-h+5,3,6,sea);rect(x+5+k*6,y-h+5,1,6,deep) end
  rect(x-2,y-h,w+4,3,umber)
  for i=0,6 do rect(x-2+i,y-h-i,w+4-2*i,1,i%2==0 and red or clay) end
end
local function sail(x,y,w,h)
  for j=1,h do
    local span=floor(w*j/h)
    rect(x,y+j,span,1,j<h*.63 and cream or j<h*.8 and aqua or sea)
    p(x+span,y+j,umber)
  end
  rect(x-1,y,2,h+5,wood)
  line(x-2,y-1,x+w+1,y+h,clay,2)
end
local function box(x,y)
  rect(x,y,24,17,umber);rect(x+1,y+1,22,14,clay)
  rect(x+1,y+1,15,13,sand);rect(x+1,y+6,21,1,wood)
  for i=4,19,13 do rect(x+i,y,3,16,deep);rect(x+i,y+1,1,13,aqua) end
  rect(x+8,y+5,8,6,red);rect(x+9,y+6,6,1,'ee7950')
end
for _,high in ipairs({false,true}) do
  start(480,270)
  math.randomseed(493)
  for y=0,115 do
    local c=({'4eaabe','6bc2ce','93d7d7','b6e5d8','ffedc3'})[1+floor(y/24)]
    rect(0,y,W,1,c)
  end
  oval(313,61,26,26,'ffdd94');oval(313,61,21,21,'fff1bb')
  for _,x in ipairs({15,109,250,380}) do
    local y=math.random(27,76)
    local radii={}
    for i=1,9 do
      local r=math.random(6,16)
      radii[i]=r
      oval(x+i*7,y-r//3+2,r,r//2,'f5e0be')
    end
    for i,r in ipairs(radii) do
      oval(x+i*7,y-r//3,r,r//2,'fff4d8')
    end

  end
  for x=0,479 do
    local v=math.floor(99+6*sin(x*.027)+4*sin(x*.08)+math.random(0,2))
    rect(x,v,1,116-v,'629b8d')
    rect(x,v+5,1,116-v,'42867d')
  end
  for y=116,H-1 do
    local c=({'98e2cd','64d4c4','3bb9b5','2aa7af','228b9b','1a768c'})[1+floor((y-116)/26)]
    rect(0,y,W,1,c)
    for j=1,19 do
      local x=math.random(0,W)
      rect(x,y,math.random(2,15),1,j%4==0 and mint or aqua)
    end
    if y<169 then rect(311+math.random(-21,15),y,math.random(4,25),1,'fff1b4') end
  end
  for _,d in ipairs({-1,1}) do
    for y=122,269 do
      local v=y-122
      local u=floor(66+30*sin(v*.055)+13*sin(v*.12)+.38*v)
      local e=high and 0 or 29
      for x=0,u+e+4 do
        local i=d<0 and x or W-1-x
        local c=x>u+e and mint or x>=u and 'd6ab77' or x>=u-12 and 'ffe19c' or x>=u-18 and sand or '8eaf53'
        p(i,y,c)
      end
    end
  end
  for _,x in ipairs({14,44,77,400,439,469}) do canopy(x,120,25) end
  for _,x in ipairs({28,61,420,450}) do palm(x,137,math.random(45,85)) end
  for _,x in ipairs({12,40,68,413,442,470}) do mangrove(x,156) end
  for _,x in ipairs({18,50,420,463}) do palm(x,257,math.random(58,79)) end
  for _,x in ipairs({28,55,85,390,427,458}) do mangrove(x,268) end
  for i=1,8 do
    local x=math.random(120,226);local y=math.random(34,73)
    line(x,y,x+3,y+2,deep);line(x+3,y+2,x+7,y-1,deep)
  end
  S:saveAs(root..(high and 'swahili_creek_high' or 'swahili_creek_low')..'.png')
  S:close()
end

start(112,88)
oval(55,71,52,12,wood);oval(55,69,52,11,sand);oval(55,67,48,10,leaf)
oval(60,70,27,5,jade)
oval(55,70,20,3,pine)
for j=0,44 do
  local w=6+floor(10*(j/44)^4)
  rect(52-w,27+j,2*w,1,umber)
  rect(53-w,27+j,w,1,wood);rect(55-w,27+j,2,1,clay)
end
for i=-2,2 do line(51,43,51+i*17,17+abs(i)*4,wood,5) end
canopy(21,28,15);canopy(43,17,19);canopy(65,18,18);canopy(84,30,18)
for _,t in ipairs({{27,76},{39,78},{64,79},{83,73}}) do
  line(51,53,t[1],t[2]-6,umber,3)
  line(51,53,t[1],t[2]-6,wood,2)
end
for x=17,95,13 do rect(x,73,2,4,leaf);rect(x-2,72,2,3,lime) end
save('saadani_park')
start(112,88)
oval(55,64,52,18,deep);oval(55,62,52,18,aqua)
for y=51,77,6 do rect(36+y%8,y,27,1,mint) end
for _,t in ipairs({{26,62},{84,66}}) do
  local x,y=t[1],t[2]
  oval(x,y,17,3,sea)
  mangrove(x,y)
  rect(x-14,y+1,7,1,mint);rect(x+3,y+2,9,1,mint)
end
for x=44,54,5 do line(x,60,x+4,64,cream,2);line(x+4,64,x,68,cream,2) end
save('wami_river')
start(112,88)
oval(55,70,52,13,deep);oval(55,68,52,12,aqua)
palm(80,61,39);house(15,62,27,31);house(43,62,31,39)
for i=0,3 do
  local x=12+i*23
  rect(x-3,73,12,2,sea);rect(x,60,4,14,umber);rect(x,65,1,7,clay)
  rect(x-2,74,5,1,mint)
end
rect(8,58,86,6,wood);rect(8,58,86,2,sand)
for x=9,88,8 do rect(x,58,1,5,umber);rect(x+1,58,6,1,cream) end
rect(8,63,86,1,umber)
sail(75,40,24,27);rect(68,71,34,4,wood);rect(70,75,27,2,red)
save('zanzibar_port')

-- Objects stand for the guides. No portraits or writing.
for _,role in ipairs({'fisher','storyteller','guardian'}) do
  start(56,72)
  rect(24,38,8,30,umber);rect(25,51,3,17,clay)
  rect(6,6,44,45,wood);rect(8,7,40,41,sand);rect(10,9,36,37,deep)
  rect(6,6,43,1,cream);rect(6,7,1,41,clay)
  rect(49,7,1,43,umber);rect(7,49,42,2,umber)
  rect(10,9,36,2,'102e48');rect(10,11,2,34,'102e48')
  rect(12,45,34,1,sea);rect(25,51,6,3,wood)
  for _,x in ipairs({8,46}) do for _,y in ipairs({8,46}) do rect(x,y,2,2,cream) end end
  if role=='fisher' then
    oval(25,26,10,6,mint);oval(24,24,8,3,cream)
    for k=0,6 do rect(33+k,26-k,1,1+2*k,aqua) end
    rect(19,24,2,2,I); line(17,38,36,38,aqua)
  elseif role=='storyteller' then
    rect(14,20,28,18,wood)
    for x=15,40 do
      local v=floor(16+3*(1-abs(28-x)/13))
      rect(x,v,1,16,x<28 and cream or sand)
    end
    rect(27,20,2,16,clay)
    rect(34,17,3,9,red)
  else
    oval(28,26,13,13,sand);oval(28,26,10,10,sea)
    line(18,26,38,26,mint);line(28,16,28,36,mint)
    line(22,32,33,20,cream,3);line(29,25,34,19,red,3)
  end
  save('swahili_guide_'..role)
end
start(48,48);sail(10,4,31,33);line(6,42,40,42,wood,2);save('lateen_sail')
start(48,48)
for j=0,2 do
  rect(5,11+j*10,38,9,wood);rect(5,11+j*10,38,5,clay)
  if j<2 then rect(5,19+j*10,38,4,cream) end
end
line(17,30,30,8,umber,6);line(18,30,31,8,sand,3);rect(27,4,12,8,deep);rect(27,5,12,3,aqua);save('hull_caulking')
start(48,48)
-- Show the submerged blade against a curved hull in profile.
for j=0,18 do
  local l=14+j//2
  local r=34-j//5
  rect(l,22+j,r-l+1,1,deep)
  rect(l+1,22+j,r-l-3,1,j<4 and sea or aqua)
  if j>3 then rect(l+1,22+j,2,1,mint) end
end
line(23,40,34,40,deep,2);line(24,40,32,40,sand)
for x=3,44 do
  local bend=floor(6*((x-23)/21)^2)
  local top=12-bend
  rect(x,top,1,math.min(11,2+(x-3)*2,2+(44-x)*2),umber)
  rect(x,top,1,2,sand)
  if x>5 and x<42 then rect(x,top+3,1,3,clay) end
  if x>7 and x<40 then rect(x,top+7,1,2,wood) end
end
line(4,25,13,25,aqua);line(35,25,43,25,aqua)
save('reef_keel')
start(48,48);box(5,12);box(18,23);oval(30,19,8,4,red);oval(28,18,4,2,'ff9864');save('spice_cargo')
