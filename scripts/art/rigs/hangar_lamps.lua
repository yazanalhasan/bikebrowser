-- Restore the three hangar lamps after the surface pass (#616, #1232).
-- The room is a 480x270 grid exported at 4x. Keep all other pixels intact.
local file = app.params.file or 'public/game/rigs/workshop_airplane.png'
local room = app.open(file)
assert(room.width == 1920 and room.height == 1080 and room.colorMode == ColorMode.RGB)
local image = room.cels[1].image
local function color(rgb)
  return app.pixelColor.rgba(rgb >> 16, (rgb >> 8) & 255, rgb & 255, 255)
end
local edge, shadow, brass = color(0x38292a), color(0x824422), color(0xb46330)
local copper, glint = color(0xd78440), color(0xe69e50)
local glow, glass = color(0xffd77c), color(0xfff5da)
for _, x in ipairs{80,240,400} do
  local function bar(y, a, b, paint)
    for py=y*4,y*4+3 do
      for px=(x+a)*4,(x+b)*4+3 do image:drawPixel(px,py,paint) end
    end
  end
  bar(10,-20,20,edge)
  for y=11,19 do
    local w=20+((y-10)*4)//5
    bar(y,-w,w,edge)
    bar(y,1-w,w-1,shadow)
    bar(y,2-w,w-5,brass)
    bar(y,3-w,6,copper)
    bar(y,4-w,7-w,glint)
  end
  bar(19,-26,26,shadow)
  bar(20,-28,28,edge)
  bar(21,-25,25,edge)
  bar(21,-24,24,glow)
  bar(22,-24,24,edge)
  bar(22,-23,23,glow)
  bar(22,-21,21,glass)
  bar(23,-22,22,glow)
end
room:saveAs(file)
room:close()
