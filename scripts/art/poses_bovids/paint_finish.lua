-- Aseprite final grid pass for card #727: hard alpha and exterior warm ink.
local pc = app.pixelColor
local src = app.params.input
local dest = app.params.output
local sprite = app.open(src)
local image = sprite.cels[1].image
local w, h = image.width, image.height
local source = image:clone()
local transparent = pc.rgba(0, 0, 0, 0)
local ink = pc.rgba(42, 26, 20, 255)
-- The halter rope (paint_bovids.py RED) is 1-2 px wide: inking its edge breaks it into beads.
local rope = pc.rgba(190, 38, 30, 255)

local function solid(x, y)
  if x < 0 or y < 0 or x >= w or y >= h then return false end
  return pc.rgbaA(source:getPixel(x, y)) >= 128
end

for y = 0, h - 1 do
  for x = 0, w - 1 do
    local c = source:getPixel(x, y)
    if pc.rgbaA(c) < 128 then
      image:drawPixel(x, y, transparent)
    elseif c ~= rope and (not solid(x - 1, y) or not solid(x + 1, y) or
           not solid(x, y - 1) or not solid(x, y + 1)) then
      image:drawPixel(x, y, ink)
    else
      image:drawPixel(x, y, pc.rgba(pc.rgbaR(c), pc.rgbaG(c), pc.rgbaB(c), 255))
    end
  end
end

sprite:saveAs(dest)
sprite:close()
