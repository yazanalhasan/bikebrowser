-- Canid finish (card #431), run with Aseprite -b. Params: input, output, and optionally
--   despeckle=1  merge lone interior fur pixels into their neighbourhood
--   outline=1    one-pixel warm brown boundary (same ink as paint_finish.lua)
--   declump=1    drop dangling ink strokes that touch no painted fur
-- Always writes the trimmed sprite with 1 px clear at the left, top and right. The bottom row stays on
-- the sprite, so the ground anchor does not move.
local pc = app.pixelColor
local p = app.params
local sprite = app.open(p.input)
local source = Image(sprite.width, sprite.height, ColorMode.RGB)
source:drawSprite(sprite, 1)
local w, h = source.width, source.height
local ink = pc.rgba(42, 26, 20, 255)

local function solid(img, x, y)
  return x >= 0 and y >= 0 and x < w and y < h and pc.rgbaA(img:getPixel(x, y)) >= 128
end

local function lum(c)
  return 0.299 * pc.rgbaR(c) + 0.587 * pc.rgbaG(c) + 0.114 * pc.rgbaB(c)
end

local function boundary(img, x, y)
  return not solid(img, x - 1, y) or not solid(img, x + 1, y)
      or not solid(img, x, y - 1) or not solid(img, x, y + 1)
end

local image = source:clone()

if p.despeckle then
  for y = 0, h - 1 do
    for x = 0, w - 1 do
      if solid(source, x, y) and not boundary(source, x, y) then
        local own = lum(source:getPixel(x, y))
        local around, alike = {}, 0
        for dy = -1, 1 do
          for dx = -1, 1 do
            if (dx ~= 0 or dy ~= 0) and solid(source, x + dx, y + dy) then
              local c = source:getPixel(x + dx, y + dy)
              around[#around + 1] = c
              if math.abs(lum(c) - own) < 18 then alike = alike + 1 end
            end
          end
        end
        -- keep eye glints and pupils; only mid tones are fur noise
        if alike <= 1 and own > 40 and own < 225 then
          table.sort(around, function(a, b) return lum(a) < lum(b) end)
          image:drawPixel(x, y, around[math.ceil(#around / 2)])
        end
      end
    end
  end
end

if p.declump then
  -- ink pixels further than one step (8-way) from any paint are loose strokes, not outline
  local loose = {}
  for y = 0, h - 1 do
    for x = 0, w - 1 do
      if solid(image, x, y) and image:getPixel(x, y) == ink then
        local touches = false
        for dy = -1, 1 do
          for dx = -1, 1 do
            if solid(image, x + dx, y + dy) and image:getPixel(x + dx, y + dy) ~= ink then touches = true end
          end
        end
        if not touches then loose[#loose + 1] = { x, y } end
      end
    end
  end
  for _, at in ipairs(loose) do image:drawPixel(at[1], at[2], pc.rgba(0, 0, 0, 0)) end
end

if p.outline then
  local inked = image:clone()
  for y = 0, h - 1 do
    for x = 0, w - 1 do
      if solid(image, x, y) and boundary(image, x, y) then inked:drawPixel(x, y, ink) end
    end
  end
  image = inked
end

local x0, y0, x1, y1 = w, h, -1, -1
for y = 0, h - 1 do
  for x = 0, w - 1 do
    if solid(image, x, y) then
      x0, y0 = math.min(x0, x), math.min(y0, y)
      x1, y1 = math.max(x1, x), math.max(y1, y)
    end
  end
end

local out = Sprite(x1 - x0 + 3, y1 - y0 + 2, ColorMode.RGB)
local dst = out.cels[1].image
for y = y0, y1 do
  for x = x0, x1 do
    if solid(image, x, y) then dst:drawPixel(x - x0 + 1, y - y0 + 1, image:getPixel(x, y)) end
  end
end
out:saveCopyAs(p.output)
out:close()
sprite:close()
