-- Aseprite batch. Resolve 2x renders to opaque pixels, reduce colour bands,
-- ink the outer contour and trim each pose to its ground anchor.
local pc=app.pixelColor
local src=app.params.input
local dest=app.params.output
local scale=tonumber(app.params.scale or "1")
local s=app.open(src)
local im=s.cels[1].image
local w,h=math.floor(im.width*scale/2),math.floor(im.height*scale/2)
local grid={}
local x0,y0,x1,y1=w,h,0,0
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
      local red,green,blue=band(r/a),band(g/a),band(b/a)
      -- Keep metal shadows neutral and avoid violet edge pixels.
      if blue>green and green<=red then
        local gray=math.floor((red+green+blue)/3)
        red,green,blue=gray,gray,gray
      end
      grid[y*w+x]=pc.rgba(red,green,blue,255)
      x0=math.min(x0,x) y0=math.min(y0,y)
      x1=math.max(x1,x) y1=math.max(y1,y)
    end
  end
end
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
-- Brake cutaways (#1043). Keep contact edges crisp at native resolution.
local function stripe(x,y,w,h,r,g,b)
  for v=y,y+h-1 do for u=x,x+w-1 do
    if pc.rgbaA(layer:getPixel(u,v))>0 then layer:drawPixel(u,v,pc.rgba(r,g,b,255)) end
  end end
end
if dest:match("rig_brakes%.png$") then
  assert(out.width==72 and out.height==86)
  for j=0,4 do
    stripe(33-j,26+4*j,3,2,82,94,102)
    stripe(36+j,26+4*j,3,2,82,94,102)
  end
  for _,x in ipairs{7,52} do
    stripe(x,55,11,2,255,139,80)
    stripe(x,63,11,2,180,48,35)
    for i=0,1 do stripe(x+3+4*i,58,2,4,204,54,31) end
  end
  for _,x in ipairs{24,46} do
    stripe(x,52,2,15,226,239,233)
    stripe(x,54,2,2,255,248,202)
  end
elseif dest:match("rig_tire_brake%.png$") then
  assert(out.width==85 and out.height==78)
  for j=0,9 do
    stripe(2+j,66+j,3,1,159,83,33)
    stripe(10+j,66+j,3,1,159,83,33)
  end
  stripe(56,31,6,2,255,157,87)
  for i=0,2 do stripe(59,35+i*3,3,1,179,56,34) end
end
print(dest,out.width,out.height)
out:saveAs(dest)
out:close()
s:close()
