-- #1085. Native-grid finish for the 56x36 grazing cut only.
local sprite=app.open(app.params.input)
local image=sprite.cels[1].image
assert(image.width==56 and image.height==36)
local colors={}
for key,hex in pairs{
  X=0x2a1a14, d=0x4a231d, b=0x683526, r=0x844b31, c=0xa3623b,
  a=0xb57447, l=0xc3875a, t=0xb09072, h=0xe3ccb0
} do
  colors[key]=app.pixelColor.rgba(hex>>16,(hex>>8)&255,hex&255,255)
end
-- Sweep the two horns back, leaving sky between their shaded inner arcs.
-- Paint the ear, brow, cheek and light muzzle as continuous planes.
local rows={
  [4]='      XX',
  [5]='       dtX',
  [6]='XX      dhtX',
  [7]=' dbtX    dhtX',
  [8]='  dhtX    dhtX',
  [9]='   dhtX    dtX',
  [10]='c   dhtX   dtbX',
  [11]='rd   dtX   dtbX',
  [12]='cbX  dtbX  dtbX',
  [13]='acrX dtbX  dtbX',
  [14]='ccaaddtbXddtbbX',
  [15]='rcccrdbbrccrbdX',
  [16]='bXdddbrcaaacrbX',
  [17]='rXlaccraallacrbX',
  [18]='rbdrbbbcaaalacbX',
  [19]='rbXddrcacrcclacbX',
  [20]='crbrccaalhXdalcrX',
  [21]='ccbrcalcrXXralcrX',
  [22]='dcbrcaaccrbralcrX',
  [23]=' XbrccccrbbralcX',
  [24]='  XbrcrrbbcralcX',
  [25]='   XbrrbbcralcX',
  [26]='    XbbbrcalacX',
  [27]='     XbrcallrX',
  [28]='     dbdalalcX',
  [29]='    XrrdclbXX',
  [30]='    XrbdraXX',
  [31]='   XrbdXbbX',
  [32]='   XbdX XX',
  [33]='   XdX',
  [34]='   XX',
  [35]=''
}
for y=4,35 do
  assert(#rows[y]<=17)
  for x=39,55 do
    if x>=40 or y<33 then
      image:drawPixel(x,y,colors[rows[y]:sub(x-38,x-38)] or 0)
    end
  end
end
sprite:saveAs(app.params.output)
sprite:close()
