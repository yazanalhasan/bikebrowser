-- Aseprite batch. Resolve 2x renders to opaque pixels, reduce colour bands,
-- ink the outer contour and keep a common wheel baseline.
local pc=app.pixelColor
local src=app.params.input
local dest=app.params.output
local scale=tonumber(app.params.scale or "1")
local s=app.open(src)
local im=s.cels[1].image
local w,h=math.floor(im.width*scale/2),math.floor(im.height*scale/2)
local grid={}

-- A restrained ordered dither on painted midtones, leaving the glazing and chrome clean.
local function band(c) return math.min(255,math.floor(c/12+0.5)*12) end
for y=0,h-1 do
  for x=0,w-1 do
    local a,r,g,b=0,0,0,0
    for j=0,1 do for i=0,1 do
      local c=im:getPixel(math.floor((2*x+i+.5)/scale),math.floor((2*y+j+.5)/scale))
      local v=pc.rgbaA(c)
      a=a+v
      r=r+v*pc.rgbaR(c)
      g=g+v*pc.rgbaG(c)
      b=b+v*pc.rgbaB(c)
    end end
    if a>=490 then
      local shade=0
      if r-g>30*a and g-b>18*a and r<255*a then
        shade=({-5,3,6,-2})[1+(x%2)+2*(y%2)]
      end
      local red,green,blue=band(r/a+shade),band(g/a+shade),band(b/a+shade)
      -- Neutral tire and bumper shadows, cyan-biased glass highlights.
      if blue>green then
        if red>=green or green-red<12 then
          blue=green
        else
          green=math.max(green,math.floor(.7*blue+.3*red))
        end
      end
      grid[y*w+x]=pc.rgba(red,green,blue,255)
    end
  end
end
local x0,y0,x1,y1=1,1,w-2,h-2
local out=Sprite(x1-x0+3,y1-y0+3,ColorMode.RGB)
local layer=out.cels[1].image
for y=y0-1,y1+1 do for x=x0-1,x1+1 do
  local i=y*w+x
  local color=grid[i]
  if not color and (grid[i+1] or grid[i-1] or grid[i+w] or grid[i-w]) then
    color=pc.rgba(42,26,20,255)
  end
  if color then layer:drawPixel(x-x0+1,y-y0+1,color) end
end end
print(dest,out.width,out.height)
out:saveAs(dest)
out:close()
s:close()
