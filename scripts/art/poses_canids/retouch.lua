-- Native pixel cleanup for the selected Blender-guided cuts (#1076).
-- Run once after paint_finish.lua, before hashing the four exported files.
local root='public/game/husbandry/canids/'
local ink=app.pixelColor.rgba(42,26,20,255)
local function edit(name,w,h,fn)
  local file='dog_'..name..'.png'
  local s=Sprite{fromFile=(app.params.input or root)..'/'..file}
  assert(s.width==w and s.height==h, 'Unexpected cut: '..file)
  local im=s.cels[1].image
  local function clear(y,a,b)
    for x=a,b do im:drawPixel(x,y,0) end
  end
  fn(im,clear)
  s:saveAs(root..file)
  s:close()
end

edit('swahili_action',64,59,function(im,clear)
  for i,x in ipairs{13,13,12,12,12,12,12,12,12,12,12,12,12,13,13} do
    local y=i+20
    clear(y,8,x-1)
    im:drawPixel(x,y,ink)
    for j=x+1,14 do im:drawPixel(j,y,im:getPixel(15,y)) end
  end
  for x=27,48 do
    im:drawPixel(x,28,im:getPixel(x,26))
    im:drawPixel(x,29,im:getPixel(x,27))
  end
end)

edit('sled_action',54,64,function(im,clear)
  local p={['#']=ink,s=im:getPixel(21,53),m=im:getPixel(22,44),
           l=im:getPixel(20,53),w=im:getPixel(13,50)}
  -- Far elbow, sloping wrist and toes in shadow behind the near leg.
  for i,row in ipairs{
    {20,'ssm#'},{20,'sssm#'},{19,'#sssm#'},{19,'#mssm#'},
    {19,'#msss#'},{18,'#msss#'},{18,'#msss#'},{18,'#lms#'},
    {18,'#lms#'},{17,'#lms#'},{17,'#lms#'},{17,'#mss#'},
    {16,'#mss#'},{15,'#llms#'},{13,'##lllms#'},{12,'#wlmlss#'},
    {12,'#llmlss#'},{13,'######'}
  } do
    local y=i+45
    clear(y,math.min(row[1],y>=59 and 14 or 20),25)
    for j=1,#row[2] do im:drawPixel(row[1]+j-1,y,p[row[2]:sub(j,j)]) end
  end
  for y=46,50 do im:drawPixel(y<48 and 19 or 18,y,ink) end
  for x=6,8 do im:drawPixel(x,59,ink) end
  for y=60,61 do clear(y,6,8) end
end)

-- Remove the keying fringe. Keep the original coat shading inside each span.
local function coat(im,clear,y0,left,right)
  local fur=im:getPixel(32,24)
  for i,a in ipairs(left) do
    local y=y0+i-1
    local b=right[i]
    clear(y,0,a-1)
    clear(y,b+1,im.width-1)
    for x=a+1,b-1 do
      local c=im:getPixel(x,y)
      if c==0 or c==ink then im:drawPixel(x,y,fur) end
    end
    im:drawPixel(a,y,ink)
    im:drawPixel(b,y,ink)
  end
end

edit('wool_action',56,52,function(im,clear)
  im:drawPixel(48,19,ink)
  im:drawPixel(48,20,im:getPixel(47,20))
  coat(im,clear,21,{10,10,9,9,10,10,9,9,9,9,10},
                   {52,52,52,53,53,53,52,52,53,53,52})
  for y=32,45 do
    clear(y,24,41)
    if y<36 then
      local edge=({40,38,35,31})[y-31]
      for x=24,edge do im:drawPixel(x,y,im:getPixel(x,31)) end
      for x=({39,36,32,24})[y-31],edge do im:drawPixel(x,y,ink) end
    else
      im:drawPixel(24,y,ink)
    end
    local b=({52,52,52,51,51,50,51,51,52,52,53,53,53,53})[y-31]
    clear(y,b+1,55)
    im:drawPixel(b,y,ink)
  end
  for y=36,42 do
    for x=21,23 do
      if im:getPixel(x,y)==ink or im:getPixel(x,y)==0 then
        im:drawPixel(x,y,im:getPixel(20,y))
      end
    end
  end
  for y=38,39 do im:drawPixel(42,y,ink) end
  for y=46,48 do clear(y,40,46) end
  for x=45,47 do im:drawPixel(x,48,ink) end
  clear(44,6,7)
  clear(32,9,9)
  im:drawPixel(32,31,im:getPixel(32,30))
  im:drawPixel(39,31,im:getPixel(38,31))
  im:drawPixel(41,31,im:getPixel(38,31))
  for x=39,42 do im:drawPixel(x,32,ink) end
  for y=38,40 do im:drawPixel(43,y,im:getPixel(44,y)) end
  im:drawPixel(43,41,ink)
  im:drawPixel(8,44,ink)
  clear(47,26,26)
end)

edit('wool_idle',56,46,function(im,clear)
  local light=im:getPixel(33,24)
  local shade=im:getPixel(32,32)
  for i,row in ipairs{'   ### ','  #LLL#',' #SLLL#','#SSLL# ','#SSL#  ','SSS#   ','SS#    '} do
    for x=1,7 do
      im:drawPixel(48+x,12+i,({['#']=ink,L=light,S=shade})[row:sub(x,x)] or 0)
    end
  end
  im:drawPixel(48,18,shade)
  im:drawPixel(49,19,shade)
  im:drawPixel(48,19,shade)
  coat(im,clear,20,{10,10,10,11,11,11,12,13,14,15,15},
                   {51,51,52,52,52,51,51,50,50,50,49})
  for y=31,40 do
    local edge=({49,49,48,48,48,48,48,49,49,49})[y-30]
    clear(y,edge+1,55)
    im:drawPixel(edge,y,ink)
  end
  clear(34,15,17)
  im:drawPixel(48,31,ink)
  im:drawPixel(17,34,ink)
  for y=32,33 do im:drawPixel(48,y,ink) end
  for y=35,38 do clear(y,25,28) end
  im:drawPixel(25,34,ink)
  im:drawPixel(26,34,ink)
end)
