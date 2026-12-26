-- Aseprite native pixels, run at repository root.
local root='public/game/capstone/modules/'
local ink,cream,gold,brass='2a1a14','fff1c8','ebc879','916338'
local navy,slate,silver='222332','646575','bcbccd'
local aqua,teal,green,red='87eee1','399e9b','bee365','f47854'
local s,img
local function start(w,h)
  s=Sprite(w,h,ColorMode.RGB)
  img=s.cels[1].image
end
local function save(id)
  s:saveAs(root..id..'.png');s:close()
end
local function paint(c)
  return app.pixelColor.rgba(tonumber(c:sub(1,2),16),tonumber(c:sub(3,4),16),tonumber(c:sub(5),16),255)
end
local function box(x,y,w,h,c)
  local color=paint(c)
  for j=y,y+h-1 do for i=x,x+w-1 do img:drawPixel(i,j,color) end end
end
local function rim(x,y,w,h,c)
  box(x+1,y,w-2,h,c);box(x,y+1,w,h-2,c)
end
local function dot(x,y,r,c)
  for j=-r,r do
    local a=math.floor(math.sqrt(r*r-j*j)+.45)
    box(x-a,y+j,2*a+1,1,c)
  end
end
local function line(x,y,u,v,c,n)
  local d=math.max(1,math.abs(x-u),math.abs(y-v))
  for i=0,d do box(math.floor(x+.5+(u-x)*i/d),math.floor(y+.5+(v-y)*i/d),n or 1,n or 1,c) end
end
local function icon(tie)
  start(24,24);rim(1,1,22,22,ink);rim(2,2,20,20,tie)
  rim(4,4,16,16,cream);rim(5,5,14,14,navy)
end
local function module(id) save('module_'..id) end
icon('6d28d9')
for i=0,5 do box(12-i,6+i,1+i*2,1,red) end
dot(12,12,5,red);box(7,9,2,5,red);dot(12,14,3,gold);box(11,11,2,5,cream)
module('slow_burner')
icon('6d28d9')
line(7,15,13,9,aqua,3);dot(14,9,4,aqua);box(14,5,5,4,navy)
box(13,7,3,3,navy);dot(8,15,2,cream);box(8,15,1,1,navy)
module('repair_crew')
icon('dc2626')
line(6,15,9,7,cream,2);line(9,7,13,15,gold,2);line(13,15,16,7,aqua,2)
box(6,15,3,3,cream);box(15,6,3,3,aqua)
module('fold_keeper')
icon('1e40af')
for i=0,6 do box(11-i,6+i,2*i+1,1,aqua) end
dot(11,13,4,aqua);box(9,12,2,3,cream);box(14,14,4,4,gold);box(15,14,2,2,cream)
module('salt_shield')
icon('d4a017')
box(6,6,3,12,gold);box(15,6,3,12,gold);box(6,6,12,2,cream)
box(9,11,5,2,aqua);line(11,9,13,11,aqua);line(11,14,13,12,aqua)
module('gate_pumps')
icon('059669')
box(10,6,3,11,red);box(6,8,2,5,red);box(7,11,5,2,red)
box(13,12,4,2,red);box(15,8,2,6,red);box(7,16,10,2,gold)
for _,x in ipairs{6,15} do box(x,7,2,2,cream) end
module('reef_partner')
icon('b91c1c')
for i=0,9 do local w=math.floor(4*math.sin(i*math.pi/9));box(16-i-w,6+i,w*2+1,1,green) end
line(6,17,14,9,teal,2);module('thin_air_leaf')
icon('b91c1c')
for i=0,7 do local a=i*math.pi/4;box(11+math.floor(.5+6*math.cos(a)),11+math.floor(.5+6*math.sin(a)),2,2,gold) end
rim(9,9,6,6,gold);box(10,10,3,3,cream);module('sun_pigment')

local function shield(x,y)
  for i=0,26 do
    local a=math.min(13,5+i*2,math.floor((27-i)*1.14))
    box(x-a,y+i,2*a+1,1,ink)
    if i>0 and i<26 then box(x-a+1,y+i,2*a-1,1,gold) end
    if i>2 and a>3 then box(x-a+3,y+i,2*a-5,1,navy) end
  end
  line(x-7,y+12,x-2,y+17,aqua,3);line(x-2,y+17,x+5,y+8,aqua,3)
end
start(32,32);shield(15,2);save('seal_badge')
start(6,6);rim(0,0,6,6,ink);rim(1,1,4,4,teal);box(2,1,2,2,aqua);save('population_alive')
start(6,6);rim(0,1,6,4,ink);box(1,2,4,2,silver);save('population_lost')
start(176,12);rim(0,0,176,12,ink);rim(1,1,174,10,silver);rim(2,2,172,8,slate)
box(8,5,160,2,ink)
for x=8,168,16 do
  dot(x,5,4,ink);dot(x,5,3,gold);dot(x,5,2,navy)
end
save('generation_strip')
start(10,10)
for i=0,4 do box(i,i*2,10-i*2,2,ink);if i<4 then box(i+1,i*2,8-i*2,2,red) end end
save('generation_marker')
start(88,12);rim(0,0,88,12,ink);rim(1,1,86,10,silver);rim(2,2,84,8,navy)
for i=0,9 do box(4+8*i,4,7,4,i<2 and red or i<5 and gold or teal) end
for i=0,3 do box(16+i,i,8-i*2,1,ink) end
save('diversity_meter')
-- Abstract nested containers with one repeated inner shape.
local function inner(x,y)
  rim(x,y,34,42,ink);rim(x+2,y+2,30,38,aqua);rim(x+4,y+4,26,34,navy)
  box(x+5,y+6,2,22,teal);box(x+3,y-3,28,8,ink);box(x+5,y-2,24,5,gold)
  for i=0,2 do dot(x+12+i*6,y+18+(i%2)*9,3,green) end
end
start(176,96)
inner(10,28)
box(51,45,23,6,gold)
for i=0,10 do box(67+i,37+i,1,22-i*2,gold) end
rim(85,9,75,78,ink);rim(87,11,71,74,silver);rim(90,14,65,68,slate);rim(94,18,57,60,navy)
for _,x in ipairs{90,154} do for _,y in ipairs{13,81} do dot(x,y,2,ink);box(x,y,1,1,cream) end end
inner(105,28);shield(153,59);save('containment_diagram')
