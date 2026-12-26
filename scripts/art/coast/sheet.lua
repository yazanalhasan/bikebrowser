local root="public/game/swahili/"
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
add("reef_boat",148,4)
add("reef_boat_full",312,4)
for i,id in ipairs{"saadani_park","wami_river","zanzibar_port"} do add(id,24+(i-1)*160,154) end
for i,id in ipairs{"fisher","storyteller","guardian"} do add("swahili_guide_"..id,8+(i-1)*72,252) end
for i,id in ipairs{"lateen_sail","hull_caulking","reef_keel","spice_cargo"} do add(id,222+(i-1)*64,264) end
app.activeSprite=sheet
app.command.SpriteSize{ui=false,width=1440,height=1008,method="nearest"}
sheet:saveAs("docs/swahili-493-evidence/act1-3x.png")
sheet:close()
sheet=Sprite(640,576,ColorMode.RGB)
img=sheet.cels[1].image
img:clear(bg)
local ids={[0]="",[1]="_lateen_sail",[2]="_hull_caulking",[4]="_reef_keel",[8]="_spice_cargo",[15]="_full"}
for mask=0,15 do add("reef_boat"..(ids[mask] or string.format("_%02d",mask)),(mask%4)*160,math.floor(mask/4)*144) end
sheet:saveAs("docs/swahili-493-evidence/states.png")
sheet:close()
