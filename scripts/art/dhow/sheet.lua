local root="public/game/arabian/"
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
add("coastal_dhow",148,4)
add("coastal_dhow_full",312,4)
for i,id in ipairs{"hegra","elephant_rock","jabal_ikmah","hejaz_railway"} do add(id,15+(i-1)*120,154) end
for i,id in ipairs{"trader","diver"} do add("arabian_guide_"..id,34+(i-1)*82,252) end
for i,id in ipairs{"sail_rigging","hull_reinforcement","navigation_light","cargo_hold"} do add(id,222+(i-1)*64,264) end
app.activeSprite=sheet
app.command.SpriteSize{ui=false,width=1440,height=1008,method="nearest"}
sheet:saveAs("docs/arabian-485-evidence/act1-3x.png")
sheet:close()
sheet=Sprite(640,576,ColorMode.RGB)
img=sheet.cels[1].image
img:clear(bg)
local ids={[0]="",[1]="_sail_rigging",[2]="_hull_reinforcement",[4]="_navigation_light",[8]="_cargo_hold",[15]="_full"}
for mask=0,15 do add("coastal_dhow"..(ids[mask] or string.format("_%02d",mask)),(mask%4)*160,math.floor(mask/4)*144) end
sheet:saveAs("docs/arabian-485-evidence/states.png")
sheet:close()
