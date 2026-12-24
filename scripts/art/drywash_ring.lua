-- Copy the 3-px edge ring from tile 0 into every earth variant.
--
--   Aseprite.exe -b --script-param dir=<stage>/cut --script scripts/art/drywash_ring.lua
--
-- Bridge-test brief 4.1.2 and 4.5: "author the edge ring once in
-- Aseprite, copy it into each variant ... a Lua script that copies the
-- 3-px edge ring from tile 0 to every variant, then flags flipX_ok."
--
-- drywash_ground_finish.py has already merged each variant into the
-- border of tile 0 along a least-difference seam, so for most pixels
-- this copy changes nothing. It is here because it is the guarantee:
-- whatever the seam did, after this step the outer three pixels of
-- every earth tile ARE tile 0's, exactly, and the count of pixels it
-- had to change is written down so a drifting seam shows up as a
-- number.
--
-- flipX_ok is false for every tile, and that is a finding, not an
-- omission. The ring's top row continues its bottom row at the same
-- x. Flip a tile and its top row is mirrored while the row above it
-- is not, so the cracks no longer meet. With soft noise nobody could
-- see that; with crisp cracks it is a visible line.

local dir = app.params["dir"]
local RING = 3
local SIZE = 64

-- Two families, each with its own ring: the earth tiles take theirs
-- from drywash_plain_1, the mud tiles from drywash_mud_1.
local families = {
  { base = "drywash_plain_1", names = {} },
  { base = "drywash_mud_1", names = {} },
}
for i = 2, 12 do table.insert(families[1].names, "drywash_plain_" .. i) end
for i = 1, 4 do table.insert(families[1].names, "drywash_pebbles_" .. i) end
for i = 1, 2 do table.insert(families[1].names, "drywash_cracks_" .. i) end
for i = 2, 6 do table.insert(families[2].names, "drywash_mud_" .. i) end

local function open(name)
  local sprite = app.open(dir .. "/" .. name .. ".png")
  if not sprite then error("cannot open " .. name) end
  return sprite
end

local lines = {}
for _, family in ipairs(families) do
  local base = open(family.base)
  local ring = Image(base.cels[1].image)
  if ring.width ~= SIZE or ring.height ~= SIZE then
    error(family.base .. " is not 64x64")
  end
  for _, name in ipairs(family.names) do
    local sprite = open(name)
    local cel = sprite.cels[1]
    local img = Image(cel.image)
    local changed = 0
    for y = 0, SIZE - 1 do
      for x = 0, SIZE - 1 do
        local depth = math.min(x, y, SIZE - 1 - x, SIZE - 1 - y)
        if depth < RING then
          local want = ring:getPixel(x, y)
          if img:getPixel(x, y) ~= want then
            img:drawPixel(x, y, want)
            changed = changed + 1
          end
        end
      end
    end
    cel.image = img
    sprite:saveAs(dir .. "/" .. name .. ".png")
    sprite:close()
    lines[#lines + 1] = '    "' .. name .. '": { "ring_from": "' .. family.base
      .. '", "ring_pixels_changed": ' .. changed .. ', "flipX_ok": false }'
  end
  base:close()
end

local f = io.open(dir .. "/ring_report.json", "w")
f:write('{\n  "ring_px": ' .. RING .. ',\n  "flipX_ok": false,\n  "tiles": {\n'
  .. table.concat(lines, ",\n") .. "\n  }\n}\n")
f:close()
