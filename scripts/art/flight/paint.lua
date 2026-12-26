-- Run from the repository root in Aseprite. All drawings are on the native grid.
local root='public/game/chinese/'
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
local function bush(x,y,w)
  oval(x,y,w,w//2,pine)
  oval(x-1,y-2,w-1,w//2-1,jade)
  oval(x-2,y-4,w-3,w//3,leaf)
  rect(x-w+3,y-6,4,2,lime)
end
local function house(x,y,w)
  for i=-1,1 do rect(x+i*w//3,y-13,3,15,umber) end
  rect(x-w//2,y-25,w,18,wood);rect(x-w//2,y-24,w-4,14,sand)
  for i=-1,1 do rect(x+i*7-2,y-22,4,7,deep) end
  for i=0,13 do
    local r=w//4+i
    rect(x-r,y-38+i,2*r,1,i%4==0 and umber or red)
    rect(x-r,y-38+i,r,1,i%4==0 and wood or clay)
  end
  rect(x-w//4,y-39,w//2,2,cream)
end
for _,night in ipairs{false,true} do
  start(480,270)
  math.randomseed(501)
  local sky=night and {'33335e','635483','925a87','ce8092','fdaf8f'} or {'529dd0','6fbcd9','90d9dd','bceae0','fff3cd'}
  for y=0,269 do rect(0,y,480,1,sky[math.min(5,y//25+1)]) end
  oval(221,38,21,21,night and cream or 'ffeda0')
  for i=1,15 do
    local x,y=math.random(15,465),math.random(10,85)
    local c=night and 'c4829a' or 'fff9de'
    oval(x,y,29,3,c);oval(x-4,y-4,15,5,c)
  end
  for x=0,479 do
    for i=1,3 do
      local y=floor(73+28*i+19*sin(x/29+i)+8*cos(x/11+i))
      local colors=night and {'695376','4a496d','213854'} or {'72b1ac','448f88','206966'}
      rect(x,y,1,200,colors[i])
    end
    local v=math.abs(x-239)
    for i=0,8 do
      local y=floor(196+i*17-(math.sqrt(v*v+1200)-34)*.31+6*cos(x/28+i*.55)+3*sin(x/18))
      rect(x,y,1,110,night and '264956' or '447e50')
      rect(x,y,1,8,night and '836890' or aqua)
      rect(x,y,1,2,night and 'c4829a' or mint)
      rect(x,y+7,1,5,night and '859449' or lime)
    end
  end
  for i=1,96 do
    local x=math.random(0,479)
    local y=math.random(209,262)
    if math.abs(x-240)>120 then rect(x,y,6,1,cream) end
  end
  for _,x in ipairs{48,95,387,430} do house(x,158+math.random(0,14),33) end
  for i=0,4 do
    for x=0,480,15 do
      local y=math.floor(245+i*13-44*cos(x/78)+6*sin(x/29))
      if y<290 then bush(x,y,13) end
    end
  end
  save(night and 'chinese_valley_dusk' or 'chinese_valley_day')
end
local function base()
  start(88,88);oval(44,73,40,10,wood);oval(44,70,40,10,leaf)
end
base()
bush(24,48,16);bush(61,47,17)
oval(55,57,22,9,jade);house(55,56,29);house(27,73,30)
bush(62,71,12)
save('manyuan_village')
base()
for i=0,4 do
  local x,y=39+i*2,23+i*11
  oval(x,y,23+i*3,11,pine);oval(x,y-3,23+i*3,10,lime)
  oval(x,y-4,20+i*3,7,sea);oval(x,y-5,18+i*3,5,mint)
  for u=-8,8,8 do line(x+u,y-6,x+u-2,y-10,jade,2) end
end
save('rice_terraces')
base()
for i=0,42 do
  rect(31-i//2,19+i,i+1,1,pine);rect(56-i//2,27+i,i+1,1,jade)
end
for i=0,2 do for j=0,3 do bush(16+j*17+i*2,50+i*10,10) end end
save('tea_mountains')
local function sprig(x,y)
  line(x,y,x+4,y-20,sand,2)
  for i=0,9 do
    rect(x-i,y-6-i,i+1,3,lime)
    rect(x+3,y-10-i,i+1,3,leaf)
  end
end
for _,role in ipairs{'village','tea','guide'} do
  start(56,72);rect(25,40,6,28,wood);rect(6,6,44,45,wood);rect(8,7,40,41,sand);rect(10,9,36,37,deep)
  if role=='village' then
    rect(18,24,20,15,sand);rect(25,30,6,9,wood)
    for i=0,12 do rect(28-i,13+i,2*i+1,1,clay) end
    rect(14,25,29,2,cream)
  elseif role=='tea' then sprig(26,39)
  else
    oval(28,27,13,13,cream);oval(28,27,10,10,sea)
    line(21,34,33,20,sand,3);line(28,27,33,20,red,3)
  end
  save('chinese_marker_'..role)
end
start(48,48)
oval(24,24,20,20,deep);oval(24,24,17,17,leaf);oval(24,24,15,15,pine)
oval(24,24,10,10,jade);oval(24,24,8,8,pine)
line(24,24,34,13,lime,2);oval(19,17,3,3,cream);oval(32,29,2,2,sand)
save('monsoon_radar')
start(48,48)
for _,x in ipairs{10,28} do
  rect(x,5,9,38,wood);rect(x+1,5,6,38,sand)
  for y=11,39,12 do rect(x,y,9,3,clay) end
end
for _,y in ipairs{11,30} do rect(5,y,38,7,wood);rect(5,y,38,4,cream)
  for _,x in ipairs{10,28} do line(x,y-2,x+6,y+6,sea,3) end
end
save('bamboo_frame_repair')
start(48,48)
rect(4,10,40,29,umber);rect(6,12,36,24,red);rect(6,12,36,8,clay)
for _,x in ipairs{10,33} do rect(x,10,4,28,cream) end
rect(20,19,8,7,sand);save('cargo_bay')
start(48,48)
line(11,5,23,28,deep,5);line(32,6,23,27,red,5)
oval(24,30,14,14,'243349');oval(24,30,8,8,sand);oval(24,30,4,4,red)
save('short_runway_gear')
