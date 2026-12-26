-- Run from the repository root in Aseprite. All drawings are on the native grid.
local root='public/game/turkish/'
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
local function spire(x,y,h,w)
  for i=1,h do
    local r=math.floor(w*(.22+.78*i/h))
    rect(x-r,y-h+i,r*2,1,wood)
    rect(x-r,y-h+i,r+math.floor(r/3),1,i%14==0 and sand or clay)
    rect(x-r,y-h+i,2,1,sand)
  end
  oval(x,y-h,w//2+2,4,umber);oval(x-1,y-h-2,w//2,3,wood)
end
local function tree(x,y,h)
  rect(x-1,y-h,3,h,wood)
  oval(x,y-h//2-6,h//6,h//2,pine)
  oval(x-1,y-h//2-9,h//7,h//2-3,jade)
  line(x-2,y-h+1,x-3,y-h//2,leaf,2)
end
local function balloon(x,y,w,c)
  line(x-w//2,y+5,x-3,y+w+5,wood)
  line(x+w//2,y+5,x+3,y+w+5,wood)
  oval(x,y,w,w+1,c);oval(x,y,w//2,w+1,cream);oval(x,y,w//4,w+1,c)
  rect(x-3,y+w+4,7,5,wood);rect(x-3,y+w+4,7,2,sand)
end
for _,night in ipairs{false,true} do
  start(480,270)
  math.randomseed(469)
  local colors=night and {'473674','74548a','b76a74','e78161','ffbb72'} or {'4e9ec9','76c6de','a4e1df','d4efd9','fff3c7'}
  for y=0,269 do rect(0,y,480,1,colors[math.min(5,y//30+1)]) end
  oval(352,56,24,24,night and sand or cream)
  for i=1,10 do
    local x,y=math.random(0,470),math.random(8,85)
    oval(x,y,26,3,night and 'e49685' or 'fff6de')
    oval(x+4,y-3,13,5,night and 'e49685' or 'fff6de')
  end
  for x=0,479 do
    local v=floor(102+12*sin(x/21)+6*sin(x/8))
    rect(x,v,1,160,night and '784555' or 'c78165')
    local u=floor(123+7*sin(x/30)+3*sin(x/15))
    rect(x,u,1,160,night and '975450' or 'e5aa6d')
    local r=floor(145+6*sin(x/48))
    rect(x,r,1,140,night and '52604e' or '90ab53')
    rect(x,r,1,6,night and '887548' or lime)
  end
  for x=-5,490,37 do
    if x<160 or x>320 then spire(x,161,math.random(40,96),math.random(17,30)) end
  end
  for _,x in ipairs{28,52,109,367,425,454} do tree(x,190,math.random(36,78)) end
  for y=149,269 do
    local offset=floor(45*cos((y-149)/20)*math.max(0,207-y)/58)
    local w=math.min(340,10+floor(((y-149)/4)^1.65))
    local x=240+offset
    rect(x-w-7,y,w*2+14,1,wood)
    rect(x-w-5,y,w*2+10,1,cream)
    rect(x-w,y,w*2,1,night and 'd99067' or 'edb877')
    for i=1,3 do rect(x+math.random(-w,w),y,math.random(2,6),1,night and clay or 'dca062') end
  end
  for _,x in ipairs{6,23,42,70,394,422,461} do
    local y=math.random(208,239)
    oval(x,y,23,11,pine);oval(x,y-5,19,10,leaf)
    for k=1,8 do oval(x+math.random(-14,14),y-math.random(1,11),2,2,k%2==0 and red or sand) end
  end
  balloon(41,20,13,red);balloon(134,16,8,sea);balloon(430,19,12,clay)
  save(night and 'turkish_valley_dusk' or 'turkish_valley_day')
end
local function base()
  start(88,88);oval(44,73,40,10,wood);oval(44,70,40,10,sand)
end
base()
spire(23,68,38,15);spire(42,70,56,17);spire(65,69,24,13)
balloon(66,16,9,red)
save('cappadocia')
base()
for i=0,3 do
  local x,y=37+i*3,32+i*12
  oval(x,y,26+i*3,10,'b0d9d1');oval(x,y-5,26+i*3,10,'ffffe1');oval(x,y-6,22+i*3,7,aqua);oval(x,y-7,18+i*3,5,mint)
end
save('pamukkale')
base()
for _,pt in ipairs{{22,68,29},{61,69,37},{40,72,48}} do
  local x,y,h=table.unpack(pt)
  rect(x-6,y-h,14,h,wood);rect(x-6,y-h,10,h,sand)
  rect(x-12,y-h-5,25,12,wood);rect(x-12,y-h-6,22,10,cream)
  rect(x-6,y-h+5,10,3,clay)
end
save('gobeklitepe')
base()
rect(10,35,68,35,clay)
for x=10,72,10 do rect(x,29,7,7,sand);rect(x,42,5,9,umber) end
rect(27,19,34,53,wood);rect(27,19,30,53,sand)
oval(42,48,10,12,umber);rect(32,48,21,25,umber)
rect(24,15,38,6,cream);rect(28,23,28,3,clay)
save('caravanserai')
for _,role in ipairs{'riddle','fable','poetry'} do
  start(56,72);rect(25,40,6,28,wood);rect(6,6,44,45,wood);rect(8,7,40,41,sand);rect(10,9,36,37,deep)
  if role=='riddle' then
    oval(27,21,9,7,sand);oval(27,21,5,4,deep);rect(17,22,10,9,deep)
    rect(25,26,5,6,sand);rect(25,35,5,5,cream)
  elseif role=='fable' then
    rect(14,19,28,18,wood)
    for x=15,40 do rect(x,floor(16+3*(1-abs(28-x)/13)),1,16,x<28 and cream or sand) end
    rect(27,20,2,16,clay);rect(34,17,3,9,red)
  else
    for i=0,16 do
      local w=floor(6*sin(i/16*3.14))
      rect(37-i-w,14+i,2*w+1,1,cream)
    end
    line(18,37,33,22,sand,2);rect(28,37,12,2,mint)
  end
  save('turkish_guide_'..role)
end
start(48,48)
rect(16,6,14,6,deep);oval(24,24,20,14,clay);oval(23,22,19,12,sand);oval(23,23,11,4,red)
save('fuel_tank')
start(48,48)
for i=0,15 do local a=i*math.pi/8;rect(21+floor(19*cos(a)),21+floor(19*sin(a)),6,6,'414056') end
oval(24,24,18,18,'252739');oval(24,24,12,12,'bbc6c9');oval(24,24,10,10,deep)
for i=0,7 do line(24,24,24+floor(10*cos(i*math.pi/4)),24+floor(10*sin(i*math.pi/4)),mint) end
oval(24,24,3,3,sand);save('knobby_tires')
start(48,48)
for j=0,32 do rect(6+j//4,7+j,36-j//2,1,deep);rect(9+j//4,7+j,30-j//2,1,aqua) end
line(12,21,22,10,cream,3);line(18,24,25,16,mint,2);rect(11,37,26,5,deep);save('windshield')
start(48,48)
rect(6,13,35,23,wood);rect(6,13,35,10,clay)
oval(39,24,5,11,umber);oval(39,24,3,7,sand);oval(39,24,2,4,wood)
for _,x in ipairs{10,27} do rect(x,11,5,27,cream);rect(x-1,21,7,7,deep);rect(x+1,23,3,3,aqua) end
save('tool_roll')
