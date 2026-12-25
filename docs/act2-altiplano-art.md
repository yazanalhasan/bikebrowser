# Act 2 slice 1: Altiplano art, provenance and review log

Status of every asset below: **`reference`**. Nothing here is curated or owner-approved.

## How the art was made (and why it was not SDXL)

The brief asked for the local ComfyUI chain (sd_xl_base_1.0 + bbact1style_v2 + pixel-art-xl + sdxl_vae, GPU1 only).
On the build night that was **blocked**: torch saw 0 CUDA devices from a fresh process (GPU0 is lost; GPU1 could not be
opened from a new process) and the rules forbid GPU0, reboots and Spark. The block was recorded and not retried.
The fallback was the hosted `gpt-image-2` model, **text prompts only** (no image of any kind was sent, so no Act 1 art
left the machine), through `scripts/art/gpt_generate.py` (logs prompt, sha256, model, host and usage per call to a
`gen_log.jsonl`; the key is read from the environment and never printed or stored).
The Act 1 post-process then ran on every sheet (`scripts/art/altiplano_cut.py`): magenta key with a pink-fringe rule,
component pick, box downsample to Act 1 pixel scale, palette lock, a 1 px `#2a1a14` outline forced on every rim pixel,
and purple-tint cleanup; then `scripts/art/register_altiplano.py` copies, runs `scripts/art/ebike_gates.py --clean`
(`clean_sprite` and `measure`), and writes the manifest, `docs/act2-altiplano-art.provenance.json` and
`docs/act2-altiplano-art-gates.json`.
Re-doing the set with the local SDXL chain when a GPU is back is a straight swap of the `--stage` folder.

Ground tile: a blend of two renders (one rocky, one fine) at 30% rock contrast so the floor stays quieter than the props.
Salt patch: ragged-edged, bone-toned (not white) crust cut from a seamless salt tile. Backdrop: desaturated about 14%
and flattened 12% so it frames the scene without competing; the top 16 rows are cleaned to plain sky because the engine
mirrors the backdrop into the apron.

## Redone with the local SDXL chain (ground tile, salt patch, brine jar)

After the machine restart GPU1 was usable again (GPU0 was not used). These three slots were regenerated through
ComfyUI: sd_xl_base_1.0 + bbact1style_v2 + pixel-art-xl + sdxl_vae, text prompts only, 32 seeds each
(`scripts/art/comfy_altiplano.py`), then `scripts/art/register_altiplano_local.py`. Picks: ground 91004 (rocky,
45% contrast) over 91026 (quiet), salt 92103, jar 93024. The first salt wording (seeds 92000-92031) drew brick
walling and was dropped. ChatGPT review 4 (`altiplano-review-4-20261224.md`) approved the ground and asked for
changes to the other two: the salt now uses seed 92103 with stronger brown cracks, an outlined rim and a
384x224 footprint; the jar is solid pale glass (no holes) with a glint and a brine surface line. Both keep the
reference colour of the salt patch they replace, warmed a little.

## Gates (`ebike_gates --clean`)

Every sprite ends at 0 / 0 / 0 / 0 for `edge_purple, ring_purple, keyish, dark_violet`. The before-numbers are in
`docs/act2-altiplano-art-gates.json` (the worst raw sheets were the hall, 91 edge-purple, and the first pond, 171).

## Provenance table

Rows are model `gpt-image-2` (host `api.openai.com`) except the ground tile, salt patch and brine jar, which are local SDXL (next section). All are text prompt only, status `reference`. Full prompts and raw-sheet
sha256 are in the JSON. Columns: slot, size, kind, sha256 prefix, gates before clean, gates after clean.

| slot | size | kind | sha256 | before | after |
|---|---|---|---|---|---|
| `altiplano_adobe_hall` | 336x132 | world_prop | `314f9a8cd064` | {"edge_purple":0,"ring_purple":0,"keyish":0,"dark_violet":0} | {"edge_purple":0,"ring_purple":0,"keyish":0,"dark_violet":0} |
| `altiplano_stone_wall` | 108x60 | world_prop | `594046406545` | {"edge_purple":11,"ring_purple":0,"keyish":0,"dark_violet":0} | {"edge_purple":0,"ring_purple":0,"keyish":0,"dark_violet":0} |
| `altiplano_coop_gate` | 166x122 | world_prop | `87d0f550e579` | {"edge_purple":68,"ring_purple":0,"keyish":0,"dark_violet":0} | {"edge_purple":0,"ring_purple":0,"keyish":0,"dark_violet":0} |
| `altiplano_solar_post` | 43x78 | world_prop | `b40f4aacda6f` | {"edge_purple":7,"ring_purple":0,"keyish":0,"dark_violet":0} | {"edge_purple":0,"ring_purple":0,"keyish":0,"dark_violet":0} |
| `altiplano_counter` | 108x71 | world_prop | `ddbb66806f59` | {"edge_purple":3,"ring_purple":0,"keyish":0,"dark_violet":0} | {"edge_purple":0,"ring_purple":0,"keyish":0,"dark_violet":0} |
| `altiplano_terrace` | 168x85 | world_prop | `ab5c9dced678` | {"edge_purple":0,"ring_purple":0,"keyish":0,"dark_violet":0} | {"edge_purple":0,"ring_purple":0,"keyish":0,"dark_violet":0} |
| `altiplano_quinoa` | 38x70 | world_prop | `e8a3fdf90e75` | {"edge_purple":8,"ring_purple":0,"keyish":0,"dark_violet":0} | {"edge_purple":0,"ring_purple":0,"keyish":0,"dark_violet":0} |
| `altiplano_cairn` | 45x31 | world_prop | `80bed6f9f2c3` | {"edge_purple":0,"ring_purple":0,"keyish":0,"dark_violet":0} | {"edge_purple":0,"ring_purple":0,"keyish":0,"dark_violet":0} |
| `altiplano_stone_wall_b` | 110x36 | world_prop | `a68534b9a947` | {"edge_purple":1,"ring_purple":0,"keyish":0,"dark_violet":0} | {"edge_purple":0,"ring_purple":0,"keyish":0,"dark_violet":0} |
| `altiplano_stone_wall_c` | 110x43 | world_prop | `2c688c388d12` | {"edge_purple":2,"ring_purple":0,"keyish":0,"dark_violet":0} | {"edge_purple":0,"ring_purple":0,"keyish":0,"dark_violet":0} |
| `altiplano_ichu_b` | 44x26 | world_prop | `44e6c059be03` | {"edge_purple":9,"ring_purple":0,"keyish":0,"dark_violet":0} | {"edge_purple":0,"ring_purple":0,"keyish":0,"dark_violet":0} |
| `altiplano_ichu_c` | 44x48 | world_prop | `169c6312ee29` | {"edge_purple":10,"ring_purple":0,"keyish":0,"dark_violet":0} | {"edge_purple":0,"ring_purple":0,"keyish":0,"dark_violet":0} |
| `altiplano_ichu` | 30x42 | world_prop | `9fe8cf4e59a6` | {"edge_purple":0,"ring_purple":0,"keyish":0,"dark_violet":0} | {"edge_purple":0,"ring_purple":0,"keyish":0,"dark_violet":0} |
| `altiplano_pond_a` | 146x120 | world_prop | `62ff64877e39` | {"edge_purple":0,"ring_purple":0,"keyish":0,"dark_violet":0} | {"edge_purple":0,"ring_purple":0,"keyish":0,"dark_violet":0} |
| `altiplano_pond_b` | 146x120 | world_prop | `ff1d123ce571` | {"edge_purple":0,"ring_purple":0,"keyish":0,"dark_violet":0} | {"edge_purple":0,"ring_purple":0,"keyish":0,"dark_violet":0} |
| `altiplano_pond_c` | 146x120 | world_prop | `98cda3809013` | {"edge_purple":15,"ring_purple":0,"keyish":0,"dark_violet":0} | {"edge_purple":0,"ring_purple":0,"keyish":0,"dark_violet":0} |
| `altiplano_channel` | 108x97 | world_prop | `dfeac96adbce` | {"edge_purple":0,"ring_purple":0,"keyish":0,"dark_violet":0} | {"edge_purple":0,"ring_purple":0,"keyish":0,"dark_violet":0} |
| `altiplano_brine_jar` | 22x34 | item_icon | `067902fa2d50` | {"edge_purple":0,"ring_purple":0,"keyish":0,"dark_violet":0} | {"edge_purple":0,"ring_purple":0,"keyish":0,"dark_violet":0} |
| `altiplano_silver_ore` | 32x30 | item_icon | `524ec9f664f5` | {"edge_purple":2,"ring_purple":0,"keyish":0,"dark_violet":0} | {"edge_purple":0,"ring_purple":0,"keyish":0,"dark_violet":0} |
| `altiplano_quinoa_sack` | 38x36 | item_icon | `42342884e82a` | {"edge_purple":0,"ring_purple":0,"keyish":0,"dark_violet":0} | {"edge_purple":0,"ring_purple":0,"keyish":0,"dark_violet":0} |
| `altiplano_guide_post` | 59x82 | world_prop | `22cd506332b7` | {"edge_purple":4,"ring_purple":0,"keyish":0,"dark_violet":0} | {"edge_purple":0,"ring_purple":0,"keyish":0,"dark_violet":0} |
| `altiplano_courtesy_board` | 62x82 | world_prop | `e75929f582cb` | {"edge_purple":7,"ring_purple":0,"keyish":0,"dark_violet":0} | {"edge_purple":0,"ring_purple":0,"keyish":0,"dark_violet":0} |
| `altiplano_scale` | 62x58 | world_prop | `0c02390de749` | {"edge_purple":2,"ring_purple":0,"keyish":0,"dark_violet":0} | {"edge_purple":0,"ring_purple":0,"keyish":0,"dark_violet":0} |
| `altiplano_records_window` | 70x66 | world_prop | `7476dd8ac1b6` | {"edge_purple":0,"ring_purple":0,"keyish":0,"dark_violet":0} | {"edge_purple":0,"ring_purple":0,"keyish":0,"dark_violet":0} |
| `altiplano_route_board` | 62x82 | world_prop | `e42c8f729eaf` | {"edge_purple":2,"ring_purple":0,"keyish":0,"dark_violet":0} | {"edge_purple":0,"ring_purple":0,"keyish":0,"dark_violet":0} |
| `altiplano_rope_h` | 166x60 | world_prop | `b3472bc31a19` | {"edge_purple":87,"ring_purple":0,"keyish":0,"dark_violet":0} | {"edge_purple":0,"ring_purple":0,"keyish":0,"dark_violet":0} |
| `altiplano_rope_v` | 26x98 | world_prop | `7762ef7589bc` | {"edge_purple":21,"ring_purple":0,"keyish":0,"dark_violet":0} | {"edge_purple":0,"ring_purple":0,"keyish":0,"dark_violet":0} |
| `altiplano_badge` | 61x62 | map_icon | `91fa2f80a40b` | {"edge_purple":0,"ring_purple":0,"keyish":0,"dark_violet":0} | {"edge_purple":0,"ring_purple":0,"keyish":0,"dark_violet":0} |
| `altiplano_ground` | 256x256 | scene_ground | `f4a923c71b41` | - | - |
| `altiplano_salt_patch` | 384x224 | world_prop | `a690039d5478` | - | - |
| `altiplano_backdrop` | 1100x250 | scene_ground | `4530273c5675` | - | - |

`tests/altiplano-art.test.mjs` re-checks every row: file present, sha256 equals the bytes, status `reference`, size within
the cap, trimmed, hard alpha, rim in the Act 1 outline colour, manifest and registry entries present, nothing orphaned.

## Outside review loop (ChatGPT `gpt-5.6-sol`, images attached)

Prompts and replies: `C:\dev\bikebrowser-handoff\art-reviews\altiplano-review-{1,2,3}-*`.

| Round | Verdict | Main points | What changed |
|---|---|---|---|
| 1 | FIX | busy ground, saturated backdrop, three cloned ponds, snow-white salt, barber-pole rope, candy-rope gate, planter-like terrace, flower-like quinoa, pink-band jar, polished ore, red-block signpost, fake text on board, loud shutters, treasure-map easel, cottage-like hall, small solar post, loud textile, generic badge, cloned wall, door too short | redrew about 20 sprites; ground contrast cut; backdrop desaturated; contact shadows added under props; ponds became three evaporation stages plus a sluice channel; rope and gate redone; hall enlarged |
| 2 | FIX | sprites mostly APPROVE; remaining: channel not connected, salt patch white, terrace is a planter, single wall module, jar band, cairn tidy, badge generic, hall/ponds missing on phone | new terrace (3 stacked steps), wall x3 and ichu x3 variants, jar and cairn and badge redrawn, salt patch smaller and darker, channel repositioned between the ponds |
| 3 | FIX (2 items) | scene matches Act 1 in palette, outline, density; open: full pond not joined to the channel; jar reads opaque | channel moved to meet the full pond's notch; jar left as is (translucent glass needs soft alpha, which the Act 1 hard-alpha rule forbids) |

Rounds are capped at three. The jar is the one documented open art item. Phone shows a follow camera (engine behaviour,
unchanged from Act 1), so the hall and ponds are off-screen at arrival on a 390 px viewport.

## Cultural accuracy notes

Altiplano is a broad region. The art stays functional and generic on purpose: adobe and stone, a plain striped blanket, a
sun-and-hand icon, no costumes, no faces, no text. The reviewer found nothing disrespectful. The Quechua phrases are in
`src/renderer/game/data/altiplano.js`, flagged `needsNativeReview`; see `docs/act2-altiplano-slice.md`.
