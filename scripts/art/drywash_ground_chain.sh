#!/usr/bin/env bash
# The Dry Wash ground, from staged paintings to the packed atlas.
#
#   scripts/art/drywash_ground_chain.sh <stage dir>
#
# Generation is separate (comfy_drywash_ground.py) because it needs the
# GPU and the hardware gate. Everything after it is here, in order, so
# the atlas in the repo can be rebuilt from the staging folder:
#
#   1. nearest-neighbour downscale, grade, quantise, seam-match, strips
#   2. Aseprite: copy tile 0's 3-px ring into every earth tile
#   3. key and cut the sprite sheets, lay pebbles on the pebbles tiles
#   4. TexturePacker with the brief's flags (i9 only, never CI)
set -euo pipefail
STAGE="$1"
HERE="$(cd "$(dirname "$0")" && pwd)"
REPO="$(cd "$HERE/../.." && pwd)"
ASEPRITE="/c/Program Files/Aseprite/Aseprite.exe"
PACKER="/c/Program Files/CodeAndWeb/TexturePacker/bin/TexturePacker"

rm -rf "$STAGE/cut" "$STAGE/sprites" "$STAGE/pack"
python "$HERE/drywash_ground_finish.py" --stage "$STAGE"
"$ASEPRITE" -b --script-param dir="$STAGE/cut" --script "$HERE/drywash_ring.lua"
(cd "$HERE" && python drywash_sprites_finish.py --stage "$STAGE")

mkdir -p "$STAGE/pack"
cp "$STAGE"/cut/drywash_*.png "$STAGE/pack/"
rm -f "$STAGE"/pack/*_base.png
cp "$STAGE"/sprites/dw_*.png "$STAGE/pack/"
"$PACKER" --format json --texture-format png \
  --sheet "$REPO/public/assets/game/atlases/drywash.png" \
  --data "$REPO/public/assets/game/atlases/drywash.json" \
  --padding 2 --extrude 1 --trim-mode Trim --disable-rotation \
  --trim-sprite-names --max-size 1024 "$STAGE/pack"
python "$HERE/drywash_ground_manifest.py" --stage "$STAGE"
