local root="public/game/chinese/"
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
add("highland_plane",148,4)
add("highland_plane_full",312,4)
for i,id in ipairs{"manyuan_village","rice_terraces","tea_mountains"} do add(id,36+(i-1)*160,154) end
for i,id in ipairs{"village","tea","guide"} do add("chinese_marker_"..id,8+(i-1)*70,252) end
for i,id in ipairs{"monsoon_radar","bamboo_frame_repair","cargo_bay","short_runway_gear"} do add(id,222+(i-1)*64,264) end
app.activeSprite=sheet
app.command.SpriteSize{ui=false,width=1440,height=1008,method="nearest"}
sheet:saveAs("docs/chinese-501-evidence/act1-3x.png")
sheet:close()
sheet=Sprite(640,576,ColorMode.RGB)
img=sheet.cels[1].image
img:clear(bg)
local ids={[0]="",[1]="_monsoon_radar",[2]="_bamboo_frame_repair",[4]="_cargo_bay",[8]="_short_runway_gear",[15]="_full"}
for mask=0,15 do add("highland_plane"..(ids[mask] or string.format("_%02d",mask)),(mask%4)*160,math.floor(mask/4)*144) end
sheet:saveAs("docs/chinese-501-evidence/states.png")
sheet:close()
