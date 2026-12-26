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

-- Optional ground=RRGGBB: key out the flat studio floor ComfyUI leaves under
-- the paws, drop the ink it leaves behind, and close the outline around the paws.
-- floor_y=N limits the key to rows >= N when the same grey also shades the body.
if app.params.ground then
  local g = tonumber(app.params.ground, 16)
  local floor = pc.rgba((g >> 16) & 255, (g >> 8) & 255, g & 255, 255)
  local clear = pc.rgba(0, 0, 0, 0)
  im = im:clone()
  local function body(x, y)
    return solid(x, y) and im:getPixel(x, y) ~= ink
  end
  local function touchesBody(x, y)
    for dy = -1, 1 do
      for dx = -1, 1 do
        if body(x + dx, y + dy) then return true end
      end
    end
    return false
  end
  local removed = {}
  local floorY = tonumber(app.params.floor_y or '0')
  for y = floorY, im.height - 1 do
    for x = 0, im.width - 1 do
      if im:getPixel(x, y) == floor then
        im:drawPixel(x, y, clear)
        removed[#removed + 1] = { x, y }
      end
    end
  end
  for y = floorY, im.height - 1 do
    for x = 0, im.width - 1 do
      if im:getPixel(x, y) == ink and not touchesBody(x, y) then im:drawPixel(x, y, clear) end
    end
  end
  for _, p in ipairs(removed) do
    local x, y = p[1], p[2]
    if body(x - 1, y) or body(x + 1, y) or body(x, y - 1) or body(x, y + 1) then
      im:drawPixel(x, y, ink)
    end
  end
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
