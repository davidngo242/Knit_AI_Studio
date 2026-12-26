# Technical notes for beginners and technicians

Source of the "Technical" tab in the Guide popup (English). Keep in step with `ky-thuat.md`; the Vietnamese file is the reference.

## How to read this {#doc}

Each point carries a label saying how far to trust it:

- [[xuong]] Seen on the workshop machine or in photos of it, or a checked calculation.
- [[hang]] From maker documents or research, not yet tried in the workshop. Check before real production.
- [[tam]] A figure set by this project for trial runs. The operator can confirm or change it.
- [[nghi]] Unclear or contradictory. Do not rely on it.

## Machines and gauge {#may}

- Weft knitting: each needle works on its own; a row is formed by yarn carried as the carriage sweeps the needle bed. A flat machine has two facing needle beds in a V shape. [[hang]]
- The carriage drives needles to knit, tuck, transfer or miss. Yarn carriers run on rails, brought in and out by Yarn In / Yarn Out commands. [[hang]]
- Racking is the back bed shifting sideways against the front bed, used for transfers and cables. [[hang]]
- Gauges used in the workshop: **7G** (thick yarn, large colour areas) and **12G** (fine yarn, keeps small lettering). There is no 14G. [[xuong]]
- Needle pitch = 25.4 / gauge: 7G ≈ 3.63 mm, 12G ≈ 2.12 mm. [[xuong]]

### Workshop machines {#may-xuong}

| Machine | What is known | Label |
|---|---|---|
| WEI HUAN WSG122SV | Weihuan controller, 2 knitting systems, 8 yarn rails (left/right). Runs `.SEQ` chains linking several `.000` files. | [[xuong]] |
| JINHAO (Jomda) GD-H122S | 48 inch bed, 16 yarn carriers, racking up to 2 inch (maker figures, not confirmed for the WSG122SV). | [[hang]] |
| 48 inch bed (122 cm) | Derived needle count: 7G = 336, 12G = 576. Not counted on the machine. | [[tam]] |

- **Usable needle range:** the machine only knits within a band of needles (for example the Weihuan PAT DEVELOPMENT table shows needles 85 to 394, that is 310). When the machine profile declares a usable range, KnitAI checks pattern width against it; none is declared yet, so KnitAI checks against the bed count (7G = 336, 12G = 576). The 85–394 range is read as the area of the pattern being declared; the operator has not been asked. [[tam]]
- Needles = width (inch) × gauge. Real size = stitches / stitches per cm.

## Stitch structures and the back {#kieu-det}

| Structure | Key point |
|---|---|
| Plain | All stitches on one bed. The base for the others. |
| Rib | Two beds, front and back wales alternating, very stretchy. Cables use transfers and racking. |
| Jacquard | 2–4 colours in a row. Colours not knitted on the face run along the back. |
| Intarsia | Separate colour areas, one carrier each, no floats on the back. |
| Bag intarsia | Face has ground and motif, back is solid with colours reversed. |

### Back styles (the "Back style" field in Studio) {#mat-sau}

Jacquard handles the back in four ways, each with its own float limit:

- **Floats:** unused colours run straight across the back. Uses the standard float limit.
- **Birdseye** and **ladder:** the back has stitches that hold the yarn, so the limit differs from floats. For now the float limit is used, waiting for the operator. [[tam]]
- **Solid bag:** the back is solid so there are no floats to check. KnitAI turns the float check off.

A wrong back style gives wrong float warnings, so choose the one the workshop will actually knit.

## Floats {#float}

A float is yarn running across the back past needles that do not use it. Too long and the fabric stretches less and snags. [[hang]]

- Limits KnitAI uses now: 7G about 3–5 stitches, 12G about 5–7 stitches. [[tam]]
- In length: 5 stitches at 7G ≈ 18 mm, 7 stitches at 12G ≈ 15 mm, so the two limits are nearly the same length of yarn. If the workshop agrees, the limit could be set in mm. [[tam]]
- Fixes: add a tuck stitch in the middle, add one stitch of the same colour, or change the back style.

### Not the same as carrier travel {#carrier}

The Hengqiang manual has its own intarsia rule: when a carrier must travel between two areas of one colour, under 30 is left as is, 30–80 gets an edge tuck automatically, over 80 is an error (unit unclear). This is not the same as floats on the back. [[hang]] KnitAI does not check this rule yet.

## Yarn and density {#soi}

- Gauge decides the yarn: too thick for the gauge jams the carriage and breaks yarn. [[hang]]
- Fabric tightness is set by loop length. [[hang]]
- Change yarn or gauge: real size scales with stitch size, while stitch and row counts scale the other way. [[xuong]]
- Real density (stitches and rows per 10 cm) per yarn and shrinkage after washing: **no confirmed swatch measurement yet** (the first survey on 10/12 noted about 3 stitches/cm on the 7G machine and 6–7 on 12G, without saying wales or courses, before or after shrinkage, so the preset is unchanged). 7G and 12G swatches need knitting. [[tam]]
- When shrinking a photo to the stitch grid, KnitAI keeps edges, reduces colours and **turns dithering off**, because single-pixel grain forces constant yarn changes.

## Files and code table {#file}

- `.dat`: KnitPaint design file (old style). `.000`: machine program file, its header reads "SHIMA SEIKI KNICAD". A `.SEQ` chain links the `.000` files of one order (body, sleeve…). [[xuong]]
- KnitAI exports BMP and `.dat` (one file per piece) to open in KnitPaint. The workshop's KnitPaint has opened a test `.dat` correctly (12/12); files exported from the app have not been through Auto Process or knitted. KnitAI **does not compile `.000` itself**. [[tam]]
- Exported BMP is uncompressed, 8-bit with a palette, 1 pixel = 1 stitch, codes start at 1 (code 0 is empty), 256 distinct RGB colours and no codes from 100 up. It was loaded successfully into **SDS-ONE Paint → KnitPaint A-51 (SES122S)** on 09/12 (choose **Type Intarsia** on Send to keep the codes); **HQ-PDS and Raynen have not been tried**, and a CAD may still read a colour code as a stitch command, so load one sample before production. [[tam]]
- KnitPaint stitch codes 0–255: checked against KnitPaint Help and 12 real 12G `.DAT` files from the workshop (07/12). The machine type chosen in KnitPaint is confirmed as **SES122S** (SES 2 cam, Gauge 12, Bed Length 120, version A-51); 7G data and a new `.DAT`/`.000` pair drawn by an operator are still missing, so advanced codes and option columns are untested on the machine. [[tam]]
- Hengqiang assigns carriers by colour code when none is given: 231→1, 233→3, 235→5, 237→7, 241→9, 243→11, 245→13, 247→15; 211→1, 213→3, 215→5. Only true if the machine board is really Hengqiang. The Weihuan board has no such table. [[hang]]
- Package file names: `<7G|12G>-<job code>-<job name>`, for example `12G-A1-TAYTREN`. [[xuong]]

## From design to machine {#quy-trinh}

Workshop flow: KnitPaint drawing → KnitPaint (Auto, Execute, simulation, Knitting Assist) → one `.000` per piece → `.SEQ` joining pieces → load into the Weihuan machine. The `.000` and `.SEQ` part is seen in machine photos; the loading port (USB, network, disk) is not confirmed by a photo. [[xuong]] Taking an 8-bit BMP (codes from 1) through SDS-ONE Paint → Send to KnitPaint (Intarsia) → Save `.DAT` was tried on 09/12; KnitPaint also opened a `.DAT` written by KnitAI (12/12); exporting `.000` and knitting on the real machine are untried. [[tam]]

For the faults KnitAI checks itself and how to handle them, see "What the software checks".

Stray clusters of 1–2 stitches are cleared by the "Remove stray dots" slider at the Motif step. Carrier travel that is too long (intarsia) and thin lettering broken by noise filtering: KnitAI does not check these yet.

Mechanical points to watch:

- The positive racking direction (back bed to the left or right) is not settled per machine; check when testing. [[nghi]]
- Very long patterns may overflow controller memory. The Weihuan board's limit is unknown. [[hang]]
- Reverse carriage direction between consecutive passes of the same carrier so the yarn is not pulled into a long float. [[hang]]

## What the software checks {#kiem}

One rule set is shared by Studio, 3D garment and Export. The server builds the file about to be exported and then checks it.

- **Red:** must fix. **Yellow:** fix, or enter who accepts it and why (printed on the sheet; sign again if the pattern changes). **Info:** for information.

### Red items {#kiem-do}

| Item | Meaning | Fix |
|---|---|---|
| Grid width vs machine | Piece is wider than the needle bed | Fewer needles or another gauge |
| Colours per row | A row exceeds the machine's colour maximum | Reduce colours in that row |
| Stitch code | A cell has a control code, or a code under 100 missing from the table | Change to a valid code |
| Yarn carrier | A colour has no carrier | Check the yarn table |

### Yellow items {#kiem-vang}

| Item | Meaning | Fix |
|---|---|---|
| Long float | A colour runs further than the limit at the back | Insert tuck stitches |
| Yarn showing on the face | Another colour passes in front of code 2 needles on a rib row | Remove multicolour motifs from rib rows |
| Adjacent tucks, wrong bed | May hole the fabric, or placed on the wrong bed (code 1 needles use 11, code 2 use 12) | Place the tucks again |
| Neckline cuts the picture | The picture lies in the cut-away neck | Move it down |
| Decreasing too fast | The edge decreases again within 4 rows | Spread the decreases |
| Rib repeat | Needle count does not divide for 2×2 or 2×1 rib | Add or remove needles |
| Empty gap, long carrier travel | A yarn has to travel too far | Bring the areas closer |
| 2xx codes outside the table | Meaning is defined by the workshop's KnitPaint | Operator checks during Auto Process |
| Back not drawn, differs from saved | The .DAT file does not contain the chosen back style, or the recalculated grid differs from the saved one | Operator builds it in KnitPaint, or save again |

The decrease-rhythm and rib-repeat limits come from maker documents and research and have not been knitted in the workshop. [[hang]]

## The operator package {#goi}

| File | Use |
|---|---|
| `.DAT` | KnitPaint drawing of one piece. One drawing row per colour, carrier number in column R3 |
| `.BMP` | Colour layer only, 1 pixel = 1 stitch |
| `-mockup.png` | Picture for the customer |
| `-phieu-thong-so.pdf` | Printable sheet, figures read back from the .DAT file |
| `-luoi.json` | Grid and palette, to load again |

- One `.DAT` file per piece. A garment is several pieces.
- Default carriers: ground colour uses carrier 5, then 4, 3, 2.
- The operator still sets the Option Line and the back (if not floats) and runs Auto Process in KnitPaint. [[tam]]

## Limits in use {#nguong}

| Quantity | Value | Label |
|---|---|---|
| Maximum float (default) | 7G: 4 stitches, 12G: 6 stitches; adjustable within 3–5 and 5–7 | [[tam]] |
| Maximum colours per row | 2–4 (default 3) | [[tam]] |
| Smallest noise cluster | machine profile 1–6 stitches (7G = 3, 12G = 2); the "Remove stray dots" slider in Studio runs 0–8, 0 = off | [[tam]] |
| Colours after reduction | engine 2–8; the "Yarn colours" slider in Studio goes up to 4 | [[tam]] |
| Needle bed count 7G / 12G | 336 / 576 | [[tam]] |
| Weihuan needle range | 85–394 (310 needles) on machine photos; reading not checked with the operator, not declared in the machine profile | [[tam]] |
| Intarsia carrier travel (Hengqiang) | under 30 / 30–80 / over 80 | [[hang]] |
| Stitches and rows per cm | provisional 7G 2.8 × 4.0; 12G 4.7 × 6.7 (the 10/12 survey noted 3 stitches/cm at 7G and 6–7 at 12G, wales/courses and shrinkage unknown; no swatch measured) | [[tam]] |

Provisional figures await the workshop survey. Once confirmed, the administrator edits `presets/machines.json` on the server (the app has no screen for machine profiles yet).
