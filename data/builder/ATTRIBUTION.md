# Bike Builder attributions

Phase 1 ships facts with citations, CC BY 4.0 rows, and MIT measurements. It does not ship Bike Book (CC BY-SA), Bike Index ODbL data, Reference Source records, BikePartPicker data, scraped geometry, or manufacturer PDFs.

## Pedal Brief, CC BY 4.0

Road and gravel groupset speeds, chainring sizes, and cassette ranges used on some seed parts.

Pedal Brief (pedalbrief.com), “Road and gravel groupsets 2026, as Shimano, SRAM and Campagnolo state them”, https://pedalbrief.com/data/road-gravel-groupsets-2026, CC BY 4.0. Sources checked 20 Oct 2026.

Changes: rows were turned into individual parts. Tooth counts and speed counts were kept. Model codes that the row did not state were left blank or marked draft. No prices were present in the source.

License: https://creativecommons.org/licenses/by/4.0/

## boothinator/derailleur-analysis, MIT

Pull-ratio figures in `src/builder/standards.js` are measurements from https://github.com/boothinator/derailleur-analysis

Copyright (c) 2024 Joshua Booth

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## isaacrowntree/bike-part-planner, MIT

The native / needs-adapter / incompatible adapter model, and the idea that a verdict is block, warn, or pass, follows https://github.com/isaacrowntree/bike-part-planner

The BikeBrowser engine is original code, not a verbatim copy. The MIT notice is included because the pattern is used.

Copyright (c) 2026 Isaac Rowntree

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

## Throttles and accessories

A throttle fits a controller when three things match: the signal (hall or potentiometer), the plug, and whether it is a plain analog grip or a bus device (UART or CAN). Thumb and twist are the shape in the hand, not a separate electrical family. Pack voltage is not the throttle test. The controller feeds the grip about 5 V.

Displays need both the data protocol and the plug. Pedal sensors need the kind (magnet disc or torque), the magnet count when they are a disc, and the plug. Brake cutoffs need normally-open or normally-closed, plus the plug. Speed sensors and lights need their type or voltage, plus the plug.

These records are draft teaching parts. They are not copied from a manual PDF.

## E-bike fitment

Mid-drive shell and voltage notes (BBS02 68/73 mm BSA, separate 36 V and 48 V models, BBSHD 100 mm, UART versus CAN) are cited to Bafang's site: https://www.bafang-e.com/

BBS02B 48 V 750 W controller maximum current 25 A, bottom bracket 68-73 mm, and the BBS02B 48V 750W controller code come from Bafang BBS Series Drive System user manual BF-UM-S-M615-1-EN-PRINT. A blank voltage, current, or shell does not pass.

H400B RM G020.500 rear hub facts (48 V, 500 W, OLD 138 mm) come from https://www.bafang-e.com/en/oem-area/components/component/motor/rm-g020250350500ddc

## Manufacturer facts

Shimano freehub bodies and spacer notes: https://productinfo.shimano.com/en/compatibility/C-731

Shimano compatibility charts (cited, not re-hosted): https://productinfo.shimano.com/pdfs/product/archive/2025-2026_Compatibility_v037_en.pdf

RD-M3100-SGS and RD-M370-SGS numbers were copied from the product specification tables on bike.shimano.com on 2026-11-27.

Checked 2026-12-26:
- Razor MX650 product page and SX500/MX500/MX650 owner manual: 36 V three 12 V SLA, 36V/650W motor, 3x12V/12Ah, 16/14 in tires, dual disc, twist-grip.
- Razor chain part W15128190012 listed by a vendor as #25.
- Surron Light Bee X page: 60V/40Ah, 8000 W max, 70/100-19 and 3.00-18, 7.8 in fork travel. Sur-Ron parts shop: 203 mm rotors.
- KTM MY22 SX technical data and 2022 125 SX owner manual: 124.8 cc, 1:40, 520 chain, 13:51, 21/19, 260/220 mm, WP XACT 48, Neken 28/22, NGK BR9ECMVX.
- Electric Velocity: KR5V updated 15 mm shaft, #35, does not fit MY1020.
- DETFAB Rev 2 mount: MX500/MX650/SX500/RSF; KR5V SX/RSF only.

Unpublished tray, shaft, current, axle, hub-width, and pinout numbers stay blank.

SRAM XD/XDR, AXS, hydraulic brakes, capacity, and Full Mount / UDH pages are cited on the rules and the parts that use them.

## Not bundled

Reference Source (https://referencesource.org/bike-drivetrain-groupset-compatibility/) was used only as a reminder of which questions to ask. None of its records are copied into this repo.
