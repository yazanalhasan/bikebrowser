-- 3x nearest-neighbour review sheet. The Act 1 props lead each row.
local sheet=Sprite(552,514,ColorMode.RGB)
local img=sheet.cels[1].image
img:clear(app.pixelColor.rgba(229,211,179,255))
local function put(file,x,y)
  local s=Sprite{fromFile=file}
  img:drawImage(s.cels[1].image,Point(x,y))
  s:close()
end
local dir="public/game/capstone/worlds/"
for i,id in ipairs({"ember_basin","saltglass","tidewarm","glass_moon"}) do
  local y=(i-1)*128+5
  put("public/assets/game/act1/props/"..(i%2==1 and "old_crate" or "toolbox")..".png",4,y+28)
  put(dir..id.."_card.png",80,y+32)
  put(dir..id.."_backdrop.png",164,y)
end
app.activeSprite=sheet
app.command.SpriteSize{ui=false,width=1656,height=1542,method="nearest"}
sheet:saveAs("docs/worlds-381-evidence/act1-3x.png")
sheet:close()
