-- Run from the repository root in Aseprite. All drawings are on the native grid.
local root='public/game/arabian/'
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
    local u=x+floor(6*sin(j/h*2.1))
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
local function cliff(x,y,w,h,lit,shade)
  for i=0,h do
    local t=math.floor(i*0.09+3*math.sin(i/6))
    local m=math.floor(w*(.7+.3*i/h))
    rect(x-m+t,y+i,2*m,1,shade)
    rect(x-m+t,y+i,m,1,lit)
    if i%9<2 then rect(x-m+t,y+i,m+4,1,shade) end
  end
end
for _,night in ipairs{false,true} do
  start(480,270)
  math.randomseed(485)
  for y=0,269 do
    local c=night and {'443767','775487','c67470','ffb265','ffda89'} or {'458bc3','61badd','8adbdc','bee6d5','ffda89'}
    rect(0,y,480,1,c[math.min(5,1+y//22)])
  end
  oval(304,75,24,24,night and sand or cream)
  for i=1,32 do
    local x,y=math.random(1,470),math.random(0,58)
    if night then p(x,y,cream) elseif i%5==0 then oval(x,y,32,3,cream);oval(x+4,y-3,15,4,cream) end
  end
  for x=-12,510,32 do
    local y=math.random(70,105)
    cliff(x,y,32,125-y,night and 'a55152' or 'eb9960',night and '703e54' or 'c76a46')
  end
  for y=120,269 do
    rect(0,y,480,1,night and (y<155 and '665983' or '333e6a') or (y<160 and aqua or sea))
    for j=1,10 do
      local x=math.random(0,479)
      rect(x,y,math.random(2,12),1,abs(x-304)<(270-y)/4 and sand or (night and '9b7390' or (j%2==0 and mint or deep)))
    end
  end
  for _,x in ipairs{0,380} do
    oval(x+50,145,78,16,clay);oval(x+50,141,78,14,sand)
    for i=1,3 do palm(x+i*23,143,math.random(35,69)) end
    for i=1,3 do mangrove(x+i*23,162) end
  end
  for i=0,10 do
    local x=i*14
    if i%3==0 then rect(x,229,7,37,umber);rect(x,230,3,32,wood) end
    rect(x,218,14,22,umber);rect(x,218,13,15,clay);rect(x,218,13,3,sand)
  end
  for _,x in ipairs{12,132} do
    rect(x,201,8,34,wood);rect(x-1,204,10,5,cream);rect(x,200,8,2,sand)
  end
  for x=375,495,28 do mangrove(x,251+math.random(-9,9)) end
  save(night and 'arabian_harbor_dusk' or 'arabian_harbor_day')
end
local function base()
  start(88,88);oval(44,73,40,10,wood);oval(44,70,40,10,sand)
end
base()
cliff(43,10,32,60,clay,wood)
rect(22,32,44,40,'f6b570')
for i=0,3 do
  rect(21+i*4,28-i*4,46-i*8,4,sand);rect(21+i*4,31-i*4,46-i*8,1,wood)
end
for _,x in ipairs{24,32,52,60} do rect(x,34,4,36,cream);rect(x-1,36,6,2,wood) end
rect(39,50,10,22,umber);rect(36,47,16,3,wood)
save('hegra')
base()
for y=0,55 do
  local x=math.floor(9*math.sin(y/16))
  rect(9+x,15+y,65-x,1,wood)
  rect(9+x,15+y,56-x,1,y%10<2 and 'e38d55' or clay)
end
for y=0,42 do
  local r=math.floor(math.min(13,math.sqrt(y)*3))
  if y<27 then for x=52-r,52+r do A:drawPixel(x,36+y,0) end else rect(52-r,36+y,r*2+1,1,sand) end
end
oval(48,19,23,9,clay);line(28,15,59,15,sand,2)
save('elephant_rock')
base()
cliff(19,19,17,49,clay,wood);cliff(61,9,18,60,clay,umber)
line(39,70,41,46,cream,3);line(41,46,35,38,cream,2)
rect(42,48,22,10,deep);rect(50,58,4,14,wood);line(46,52,59,52,mint,2)
save('jabal_ikmah')
base()
for y=60,76,4 do line(6,y,80,y,umber,2) end
for x=10,80,9 do rect(x,59,3,19,wood) end
rect(13,32,53,24,deep);rect(47,16,26,40,jade);rect(43,13,34,5,red)
rect(53,21,13,13,mint);rect(18,18,8,16,umber);rect(14,15,16,5,umber)
rect(8,49,68,6,red);rect(10,36,6,9,sand)
for _,x in ipairs{22,42,63} do oval(x,56,9,9,I);oval(x,56,7,7,clay);oval(x,56,3,3,sand) end
line(22,55,62,55,cream,2);save('hejaz_railway')
local function chest(x,y)
  rect(x,y,34,24,wood);rect(x,y,34,8,red);rect(x+1,y,32,2,sand)
  for i=4,29,22 do rect(x+i,y,4,24,sand) end
  rect(x+14,y+6,7,7,cream)
end
for _,role in ipairs{'trader','diver'} do
  start(56,72);rect(25,40,6,28,wood);rect(6,6,44,45,wood);rect(8,7,40,41,sand);rect(10,9,36,37,deep)
  if role=='trader' then
    rect(14,22,28,14,clay);rect(14,22,28,6,sand)
    for x=16,36,8 do rect(x,22,4,14,cream) end
    for x=18,36,8 do oval(x,22,4,4,red);oval(x,22,2,2,sand) end
    line(14,36,41,36,mint,2)
  else
    for x=0,6 do line(28,40,14+x*5,26+abs(x-3),aqua,2) end
    oval(28,23,9,9,mint);oval(26,21,6,6,cream);oval(24,19,2,2,'ffffff')
  end
  save('arabian_guide_'..role)
end
start(48,48);chest(7,12);save('cargo_hold')
start(48,48)
for i=0,2 do rect(6,9+i*10,36,9,wood);rect(6,9+i*10,36,4,clay) end
for x=11,31,19 do rect(x,6,7,36,deep);rect(x,6,3,36,aqua);oval(x+3,11,2,2,sand);oval(x+3,36,2,2,sand) end
save('hull_reinforcement')
start(48,48)
rect(12,13,24,25,sand);rect(16,14,16,21,cream);rect(22,8,4,32,clay)
oval(24,10,5,6,red)
for _,y in ipairs{10,36} do rect(8,y,32,6,deep);rect(8,y,32,2,aqua) end
save('navigation_light')
start(48,48)
line(9,5,9,42,wood,3);line(9,5,40,38,umber,2)
for i=0,29 do rect(12,i+6,i+1,1,i%20<7 and red or cream) end
rect(6,38,36,4,wood);save('sail_rigging')
