-- Names Book chrome (card #400): the book frame and five category glyphs.
--
--   Aseprite.exe -b --script-param out=public/assets/game/ui/codex --script scripts/art/names_book_ui.lua
--
-- Hard alpha only, one-pixel warm-brown outline. The page draws them at whole
-- multiples with image-rendering: pixelated.

local out = app.params["out"]

local function rgb(hex)
  return app.pixelColor.rgba(tonumber(hex:sub(1, 2), 16), tonumber(hex:sub(3, 4), 16),
    tonumber(hex:sub(5, 6), 16), 255)
end

local OUTLINE = rgb("3b2212")
local INK = {
  r = rgb("b4472e"), o = rgb("d9822b"), y = rgb("f0c05a"), g = rgb("5f8a3a"),
  G = rgb("86ac4e"), b = rgb("8a5a32"), t = rgb("c99560"), s = rgb("9aa3a8"),
  S = rgb("d5dadd"), w = rgb("fbf0cf"), u = rgb("4f86a6"),
}

-- 14x14 drawings; the outline pass needs the one-pixel margin around them.
local GLYPHS = {
  place = {
    "..............", "....rrrrrr....", "...rrrrrrrr...", "..rrrwwwwrrr..", "..rrwwwwwwrr..",
    "..rrwwwwwwrr..", "..rrrwwwwrrr..", "...rrrrrrrr...", "....rrrrrr....", ".....rrrr.....",
    "......rr......", "..............", "...tttttttt...", "..............",
  },
  plant = {
    "..............", "......gg......", ".....gGGg.....", ".....gGGg..gg.", ".gg..gGGg.gGg.",
    "gGg..gGGg.gGg.", "gGg..gGGg.gGg.", "gGGgggGGgggGg.", ".gGGGgGGgGGGg.", "..ggggGGgggg..",
    ".....gGGg.....", ".....gGGg.....", "...tttttttt...", "..bbbbbbbbbb..",
  },
  animal = {
    "..............", "....bb..bb....", "...bbbb.bbb...", "...bbbb.bbb...", ".bb.bb...bb.bb",
    "bbbb......bbbb", "bbbb..bb..bbbb", ".bb..bbbb..bb.", "....bbbbbb....", "...bbbbbbbb...",
    "..bbbbbbbbbb..", "..bbbbbbbbbb..", "...bbb..bbb...", "..............",
  },
  food = {
    "..............", "....S....S....", "...S....S.....", "....S....S....", "..............",
    "..yyyyyyyyyy..", ".yyooyyyyooyy.", "uuuuuuuuuuuuuu", "uuwuuwuuwuuwuu", ".uuuuuuuuuuuu.",
    "..uuuuuuuuuu..", "...uuuuuuuu...", "....tttttt....", "..............",
  },
  tool = {
    "..............", "..sssssss.....", ".sSSSSSSSs....", ".sSSSSSSSSs...", ".sss.bt..ss...",
    ".....bt.......", ".....bt.......", ".....bt.......", ".....bt.......", ".....bt.......",
    ".....bt.......", ".....bt.......", ".....bb.......", "..............",
  },
  book = {
    "..............", "..............", ".rrrrr..rrrrr.", "rwwwwwrrwwwwwr", "rwbbbwrrwbbbwr",
    "rwwwwwrrwwwwwr", "rwbbbwrrwbbbwr", "rwwwwwrrwwwwwr", "rwbbbwrrwbbbwr", "rwwwwwrrwwwwwr",
    "rrrrrwrrwrrrrr", ".rrrrrrrrrrrr.", "......yy......", "......y.......",
  },
}

local function save(img, name)
  local sprite = Sprite(img.width, img.height, ColorMode.RGB)
  sprite.cels[1].image = img
  sprite:saveCopyAs(out .. "/" .. name .. ".png")
  sprite:close()
end

for name, rows in pairs(GLYPHS) do
  local img = Image(16, 16, ColorMode.RGB)
  for y, row in ipairs(rows) do
    assert(#row == 14, name .. " row " .. y .. " is " .. #row)
    for x = 1, 14 do
      local ink = INK[row:sub(x, x)]
      if ink then img:drawPixel(x, y, ink) end
    end
  end
  local edge = {}
  for y = 0, 15 do
    for x = 0, 15 do
      if app.pixelColor.rgbaA(img:getPixel(x, y)) == 0 then
        for _, d in ipairs({ { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } }) do
          local nx, ny = x + d[1], y + d[2]
          if nx >= 0 and nx < 16 and ny >= 0 and ny < 16
            and app.pixelColor.rgbaA(img:getPixel(nx, ny)) > 0 then
            edge[#edge + 1] = { x, y }
            break
          end
        end
      end
    end
  end
  for _, p in ipairs(edge) do img:drawPixel(p[1], p[2], OUTLINE) end
  save(img, name)
end

-- Book frame, a 24x24 nine-slice with 8px slices: outline, leather cover with
-- brass corners, inner outline, then the first pixel of the page.
local SIZE = 24
local rings = {
  [0] = OUTLINE, rgb("a8683a"), rgb("8a4f28"), rgb("8a4f28"), rgb("8a4f28"),
  rgb("6b3a1c"), OUTLINE, rgb("fbf0cf"),
}
local frame = Image(SIZE, SIZE, ColorMode.RGB)
for y = 0, SIZE - 1 do
  for x = 0, SIZE - 1 do
    local dx, dy = math.min(x, SIZE - 1 - x), math.min(y, SIZE - 1 - y)
    local ring = math.min(dx, dy, 7)
    local colour = rings[ring]
    if dx < 6 and dy < 6 and dx + dy < 7 then
      colour = (dx == 0 or dy == 0 or dx + dy == 6 or dx == 5 or dy == 5) and OUTLINE or rgb("f0c05a")
    end
    if dx + dy >= 2 then frame:drawPixel(x, y, colour) end
    if dx + dy == 2 then frame:drawPixel(x, y, OUTLINE) end
  end
end
save(frame, "book_frame")
