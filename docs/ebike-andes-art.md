# Andes e-bike upgrade icons (card #271): provenance

Icons for the four Andes e-bike upgrades (ruling #368: all four go into the existing bench): suspension, cargo rack, altitude battery, spoke reinforcement, each as the plain icon (available), `_installed` (green check badge) and `_locked` (dimmed, padlock badge) = 12 files, 32x32 like the Build 2 HUD icons. All status **reference**, **authored** in Pillow with the Build 2 icon method (no model, no GPU, no paid call). No text, no people. Machine-readable copy: the .provenance.json beside this file.

| key | origin | size | max | anchor | sha256 |
|---|---|---|---|---|---|
| `upgrade_suspension` | authored | 32x32 | 32 | icon | `e5d523dc28b52fee36e5f0c8152fc19ab8150d64b4df4d2e5dc6d9b8d0adf502` |
| `upgrade_suspension_installed` | authored | 32x32 | 32 | icon | `db44e182f2ef372b537ba8a24768cbfedaa4789ccad6ed06de830800de9780b2` |
| `upgrade_suspension_locked` | authored | 32x32 | 32 | icon | `2eb4c784bdec6aeeeb35e06dca5bd253b8586dcaf1c15d4b1f1814273669794a` |
| `upgrade_cargo_rack` | authored | 32x32 | 32 | icon | `e1c52f65b0883025cd6fa5a3cd6ddd82ded4ed10258de03e9ba89bf7fe4a0868` |
| `upgrade_cargo_rack_installed` | authored | 32x32 | 32 | icon | `c18ff2f3728bee3059af7ec05e0b560f7d0bf6a7bb408a20f53f6e4e8055cf09` |
| `upgrade_cargo_rack_locked` | authored | 32x32 | 32 | icon | `e29c788a9c31f9f739ef89d25d0bb3d29abf5d2a91a3aa43e6bc5a1f411c912a` |
| `upgrade_altitude_battery` | authored | 32x32 | 32 | icon | `c1de2a83791c882b8705b15593e76f78045f36f23523139ecc5e7a7f946d1223` |
| `upgrade_altitude_battery_installed` | authored | 32x32 | 32 | icon | `3a6d5615305427acd21680fca6bc5a4e632e082981a903705c82557f7d595383` |
| `upgrade_altitude_battery_locked` | authored | 32x32 | 32 | icon | `93c6902189c2e8f1f54570442f90faa6323036bce663876243c342a1600c48f6` |
| `upgrade_spoke_reinforcement` | authored | 32x32 | 32 | icon | `dde6ccdaa7e2ca74a3951357cae0383d3021c016756c9a3f409c2d2c2ce8bf47` |
| `upgrade_spoke_reinforcement_installed` | authored | 32x32 | 32 | icon | `deeaebd6f638d69bb05d32fc8e0ea22757e344194b7ef12da2f41775a752473c` |
| `upgrade_spoke_reinforcement_locked` | authored | 32x32 | 32 | icon | `b5e0cdbf826d15420e91f9b7ec632df2c5b33c67c3f72177ae50438f8d3ff245` |

## Generated recipes

## Reproduce

```
python scripts/art/author_andes_upgrades.py
python scripts/art/register_art_set.py --config docs/ebike-andes-art.picks.json --stage <dir> --finish
node scripts/generate-act1-art-registry.mjs
```
