-- Hand finish for the pounce fox face (card #431), run once on the padded seed-4007 cut:
--   Aseprite -b --script-param file=public/game/husbandry/canids/fox_silver_action.png --script scripts/art/fox_pounce_face.lua
-- Eyes, ear linings and frost use the idle fox's greys; the ragged ear-tip strays are cleared.
local pc = app.pixelColor
local sprite = app.open(app.params.file)
local image = Image(sprite.width, sprite.height, ColorMode.RGB)
image:drawSprite(sprite, 1)

local C = {
  e = pc.rgba(20, 17, 19, 255),     -- pupil and lid
  w = pc.rgba(223, 225, 232, 255),  -- frost and glint
  l = pc.rgba(157, 161, 168, 255),  -- soft frost
  i = pc.rgba(42, 26, 20, 255),     -- outline ink
  x = pc.rgba(0, 0, 0, 0),
}

local function stamp(left, top, rows)
  for dy, row in ipairs(rows) do
    for dx = 1, #row do
      local c = C[row:sub(dx, dx)]
      if c then image:drawPixel(left + dx - 1, top + dy - 1, c) end
    end
  end
end

stamp(16, 11, { "xx", ".x" })          -- left ear stray
stamp(30, 12, { "x" })                 -- right ear stray
stamp(14, 13, { "l.", "wl", "wl", ".l" })  -- left ear lining
stamp(25, 14, { ".l", "lw", "wl", "l." })  -- right ear lining
stamp(14, 21, { "lww.", "...." })      -- brows
stamp(21, 21, { ".wwl" })
stamp(14, 23, { "eee", "ewe", ".ee" }) -- eyes
stamp(21, 23, { "eee", "ewe", "ee." })
stamp(12, 27, { "lwwl" })              -- cheek frost
stamp(21, 27, { ".lwwl", "..lw." })

local out = Sprite(image.width, image.height, ColorMode.RGB)
out.cels[1].image:drawImage(image, Point(0, 0))
out:saveCopyAs(app.params.file)
out:close()
sprite:close()
