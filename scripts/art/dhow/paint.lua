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
local light,peach,rust,brown='ffda95','eb9b5a','b55532','803c2b'
-- Sandstone strata follow the top and the weathered sides of each mass.
local function ridge(y,l,r)
  local side=math.max(2,math.floor((r-l)*.22+sin(y*.31)*2))
  local lip=y%11==3 or y%13==8
  rect(l,y,r-l+1,1,lip and rust or clay)
  rect(l,y,math.max(2,r-l-side),1,lip and clay or peach)
  rect(l,y,2,1,lip and peach or light)
  rect(r-side+1,y,side,1,lip and brown or rust)
  rect(r-1,y,2,1,brown)
  if r-l>12 then rect(l+3+y*17%(r-l-8),y,2+y%3,1,y%3==0 and light or clay) end
end
local function ground()
  oval(46,72,34,5,clay)
  for i=1,12 do rect(13+i*17%59,76+i%3,2+i%3,1,i%2==0 and light or peach) end
end
base();ground()
for y=8,70 do
  local w=math.floor(21+math.min(10,(y-8)*1.6)+sin(y*.3)*2)
  ridge(y,44-w,44+w)
end
-- Four pilasters and paired inward-descending half merlons.
rect(20,31,48,41,rust);rect(21,34,45,36,'f2a95f')
for i=0,4 do
  local top=13+4*i
  for _,x in ipairs{20+5*i,63-5*i} do
    rect(x,top-2,5,33-top,brown);rect(x,top,5,32-top,sand)
    rect(x,top,5,1,cream);rect(x+4,top+1,1,31-top,peach)
  end
end
rect(18,31,52,5,brown);rect(18,31,52,2,light);rect(19,33,50,1,clay)
for _,x in ipairs{23,31,52,60} do
  rect(x,37,6,33,clay);rect(x,38,4,32,sand);rect(x,38,2,32,light)
  rect(x-1,36,7,2,cream);rect(x-1,38,7,1,wood)
  rect(x-1,68,7,2,light)
end
rect(38,50,12,20,brown);rect(40,51,9,19,I)
rect(36,47,16,3,wood);rect(36,47,16,1,cream)
for j=0,4 do rect(43-j,42+j,2*j+2,1,clay) end
rect(19,70,50,2,sand);rect(17,72,54,2,light)
save('hegra')
base();ground()
-- Rounded wind-worn shoulder and a tapering column separated by a high arch.
for y=10,71 do
  local t=y-10
  local l=math.floor(32-24*math.sqrt(math.max(0,1-((y-36)/26)^2)))
  if y>36 then l=math.floor(8+4*sin((y-36)*.09)) end
  local r=math.floor(40+math.min(31,math.sqrt(t)*7)+sin(y*.28))
  if y<34 then
    ridge(y,l,r)
  else
    local a=math.min(12,math.floor(math.sqrt(y-34)*3))
    ridge(y,l,55-a)
    local bend=math.floor(4*sin((y-32)*.082))
    ridge(y,55+a+bend,75+bend+math.max(0,y-66))
  end
end
for y=18,48 do
  local x=math.floor(38+6*sin((y-18)*.13))
  rect(x,y,3,1,rust);p(x-1,y,light)
end
save('elephant_rock')
base();ground()
for y=9,70 do
  local x=math.floor(sin(y*.24)*2)
  ridge(y,37+x-math.min(4,y//10),math.min(80,62+y//2)+x)
  if y>19 then ridge(y,math.max(5,18-y//4)+x,27+x) end
end
-- Incised strokes suggest panels of carvings without inventing readable text.
for row=0,2 do
  for col=0,3 do
    local x,y=40+col*7,24+row*12+col%2
    local k=(col+row*3)%4
    for d=1,0,-1 do
      local c=d==1 and light or umber
      line(x,y+d,x,y+7+d,c)
      line(x,y+3+d,x+4,y+k+d,c)
      if k==1 then line(x+4,y+d,x+4,y+6+d,c)
      elseif k==2 then line(x,y+6+d,x+4,y+4+d,c)
      else line(x+1,y+3+d,x+4,y+7+d,c) end
    end
  end
end
save('jabal_ikmah')
base()
for y=60,76,4 do line(6,y,80,y,umber,2) end
for x=10,80,9 do rect(x,59,3,19,wood) end
rect(13,32,53,24,deep);rect(47,16,26,40,jade);rect(43,13,34,5,red)
rect(53,21,13,13,mint);rect(18,18,8,16,umber);rect(14,15,16,5,umber)
rect(8,49,68,6,red);rect(10,36,6,9,sand)
for _,x in ipairs{22,42,63} do oval(x,56,9,9,I);oval(x,56,7,7,clay);oval(x,56,3,3,sand) end
rect(13,32,34,2,aqua);rect(15,45,33,4,'112e46')
rect(43,13,34,2,peach);rect(47,18,26,2,pine);rect(48,20,2,26,leaf)
rect(53,21,13,2,deep);rect(59,22,2,12,wood);rect(66,21,2,25,pine)
rect(9,49,66,1,sand);rect(14,15,16,1,clay)
for x=22,42,10 do rect(x,34,2,11,sea);rect(x+2,34,1,11,deep) end
for _,x in ipairs{22,42,63} do
  for i=0,7 do line(x,56,x+floor(6*cos(i*.785)),56+floor(6*sin(i*.785)),wood) end
  oval(x,56,3,3,sand)
end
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
