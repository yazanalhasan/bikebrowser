local pc=app.pixelColor
local sheet=Sprite(392,244,ColorMode.RGB)
local image=sheet.cels[1].image
image:clear(pc.rgba(35,53,70,255))
local function put(id,x,y,mode)
  local root=mode=="reference" and "public/assets/game/act1/ui/" or "public/game/capstone/modules/"
  local src=Sprite{fromFile=root..id..".png"}
  local im=src.cels[1].image:clone()
  src:close()
  if mode=="grey" then
    for px in im:pixels() do
      local c=px()
      local g=math.floor((pc.rgbaR(c)*3+pc.rgbaG(c)*6+pc.rgbaB(c))/10)
      px(pc.rgba(g,g,g,pc.rgbaA(c)))
    end
  end
  image:drawImage(im,Point(x,y))
end
for i,id in ipairs{"star","badge_check","badge_question"} do put(id,6+(i-1)*36,22,"reference") end
for i,id in ipairs{"slow_burner","repair_crew","fold_keeper","salt_shield","gate_pumps","reef_partner","thin_air_leaf","sun_pigment"} do
  put("module_"..id,118+(i-1)*34,10)
  put("module_"..id,118+(i-1)*34,45,"grey")
end
put("containment_diagram",4,90)
put("seal_badge",78,195)
put("generation_strip",200,106);put("generation_marker",230,94)
put("diversity_meter",244,169)
for i=0,14 do put(i<9 and "population_alive" or "population_lost",214+i*10,142) end
app.activeSprite=sheet
app.command.SpriteSize{ui=false,width=1176,height=732,method="nearest"}
sheet:saveAs("docs/modules-382-evidence/act1-3x.png")
sheet:close()
