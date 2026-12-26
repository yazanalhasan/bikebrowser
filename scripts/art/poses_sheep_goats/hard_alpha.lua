-- Final Aseprite pass for card #726: preserve the authored palette and grid,
-- while making every retained pixel fully opaque and every other pixel clear.
local pc = app.pixelColor
local source = app.open(app.params.input)
local src = source.cels[1].image
local output = Sprite(src.width, src.height, ColorMode.RGB)
local dest = output.cels[1].image

for y = 0, src.height - 1 do
  for x = 0, src.width - 1 do
    local value = src:getPixel(x, y)
    if pc.rgbaA(value) >= 128 then
      dest:drawPixel(x, y, pc.rgba(pc.rgbaR(value), pc.rgbaG(value), pc.rgbaB(value), 255))
    end
  end
end

output:saveAs(app.params.output)
output:close()
source:close()
