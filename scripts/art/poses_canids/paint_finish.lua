-- Native-grid finish for the painted canids. Hard alpha and a single warm
-- brown boundary pixel, while preserving the selected interior paint.
local pc = app.pixelColor
local src = app.params.input
local dest = app.params.output
local sprite = app.open(src)
local image = sprite.cels[1].image
local w, h = image.width, image.height
local out = Sprite(w, h, ColorMode.RGB)
local dst = out.cels[1].image
local ink = pc.rgba(42, 26, 20, 255)

local function solid(x, y)
  if x < 0 or y < 0 or x >= w or y >= h then return false end
  return pc.rgbaA(image:getPixel(x, y)) >= 128
end

for y = 0, h - 1 do
  for x = 0, w - 1 do
    local color = image:getPixel(x, y)
    if solid(x, y) then
      local boundary = not solid(x - 1, y) or not solid(x + 1, y)
                    or not solid(x, y - 1) or not solid(x, y + 1)
      if boundary then
        dst:drawPixel(x, y, ink)
      else
        dst:drawPixel(x, y, pc.rgba(pc.rgbaR(color), pc.rgbaG(color), pc.rgbaB(color), 255))
      end
    end
  end
end

out:saveAs(dest)
out:close()
sprite:close()
