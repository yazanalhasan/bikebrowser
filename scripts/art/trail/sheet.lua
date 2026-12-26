local root="public/game/turkish/"
local sheet=Sprite(480,336,ColorMode.RGB)
local img=sheet.cels[1].image
local bg=app.pixelColor.rgba(157,218,210,255)
img:clear(bg)
local function add(name,x,y,dir)
  local s=Sprite{fromFile=(dir or root)..name..".png"}
  img:drawImage(s.cels[1].image,Point(x,y))
  s:close()
end
local props="public/assets/game/act1/props/"
add("old_crate",38,12,props)
add("toolbox",46,84,props)
add("trail_motorcycle",148,4)
add("trail_motorcycle_full",312,4)
for i,id in ipairs{"cappadocia","pamukkale","gobeklitepe","caravanserai"} do add(id,15+(i-1)*120,154) end
for i,id in ipairs{"riddle","fable","poetry"} do add("turkish_guide_"..id,8+(i-1)*70,252) end
for i,id in ipairs{"fuel_tank","knobby_tires","windshield","tool_roll"} do add(id,222+(i-1)*64,264) end
app.activeSprite=sheet
app.command.SpriteSize{ui=false,width=1440,height=1008,method="nearest"}
sheet:saveAs("docs/turkish-469-evidence/act1-3x.png")
sheet:close()
sheet=Sprite(640,576,ColorMode.RGB)
img=sheet.cels[1].image
img:clear(bg)
local ids={[0]="",[1]="_fuel_tank",[2]="_knobby_tires",[4]="_windshield",[8]="_tool_roll",[15]="_full"}
for mask=0,15 do add("trail_motorcycle"..(ids[mask] or string.format("_%02d",mask)),(mask%4)*160,math.floor(mask/4)*144) end
sheet:saveAs("docs/turkish-469-evidence/states.png")
sheet:close()
