-- Aseprite final pass for ComfyUI-painted small-animal sprites.
-- Preserve the selected pose and palette, force hard alpha, and ink every
-- silhouette edge with the Act 1 warm brown.
local pc = app.pixelColor
local src = app.params.input
local dest = app.params.output
local s = app.open(src)
local im = s.cels[1].image
local out = Sprite(im.width, im.height, ColorMode.RGB)
local layer = out.cels[1].image
local ink = pc.rgba(42, 26, 20, 255)

local function solid(x, y)
  if x < 0 or y < 0 or x >= im.width or y >= im.height then return false end
  return pc.rgbaA(im:getPixel(x, y)) >= 128
end

for y = 0, im.height - 1 do
  for x = 0, im.width - 1 do
    local c = im:getPixel(x, y)
    if solid(x, y) then
      local edge = not solid(x - 1, y) or not solid(x + 1, y) or
                   not solid(x, y - 1) or not solid(x, y + 1)
      if edge then
        layer:drawPixel(x, y, ink)
      else
        layer:drawPixel(x, y, pc.rgba(pc.rgbaR(c), pc.rgbaG(c), pc.rgbaB(c), 255))
      end
    end
  end
end

out:saveAs(dest)
out:close()
s:close()
