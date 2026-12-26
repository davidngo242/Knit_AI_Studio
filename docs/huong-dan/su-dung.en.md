# KnitAI Studio user guide

Source of the "How to use" tab in the Guide popup (English). Keep in step with `su-dung.md`; screenshots are shared.

## What KnitAI does {#bat-dau}

You pick a garment, place a picture, change colours, see the garment being worn, then download one package for the machine operator. You do not need to know how to draw a stitch grid.

![The items in the side bar](bat-dau.jpg)

1. **Pattern library:** the workshop's saved patterns.
2. **Studio:** edit each knitted piece on the stitch grid.
3. **3D garment:** build a garment on a mannequin.
4. **Export to workshop:** last check, then download the package for the operator.
5. **Settings:** connect AI, size table, mannequin measurements, folder and machine.
6. **Guide:** opens this popup at the section for the current screen.

## Your first garment in 5 minutes {#ao-dau-tien}

Open **3D garment** and choose **Step by step**.

1. **Pick a garment:** click a sample garment, or **Build from scratch** to choose neckline, wearer and size.
2. **Pick a picture:** a built-in one, one you describe in words, or one taken from a photo.
3. **Change colours:** click a colour set, or change the garment, picture and collar colours one by one.
4. **Try it on:** turn the garment, drag the picture into place, then click **Save**. Saved garments are in the Pattern library.

## Pattern library {#thu-vien}

Find an old pattern, keep editing it, or start a new one from it.

![The Pattern library screen](thu-vien.jpg)

1. **Search:** by pattern name, customer or tag. Next to it are the source and gauge filters.
2. **New pattern:** click, then choose **Draw new** (four steps, from a photo, an old pattern, a description, or a plain piece), **From a pattern that knitted OK** (the safest way) or **Import a .DAT file** (brings in an old KnitPaint file; the original is left as it was).
3. **Motif library:** pictures cut from old files or added from photos.

Each card has **Open**, **Remix** and delete. Delete always asks first.

## New pattern {#tao-mau}

Four steps: garment and gauge, pieces and measurements, where the motif comes from, load the motif.

![Step 1 of New pattern](tao-mau.jpg)

1. **What are we doing today:** choose a job or product type, then the body gauge.
2. **Continue:** go to the next step. With the defaults you only need to click continue.

At step 3, **Plain / draw it myself** skips step 4 and opens Studio on a plain piece. With the other choices, the last step offers three grids: more detail, or easier to knit.

## 3D garment (Detailed) {#ao-3d}

Place motifs directly on the worn garment. The computer works out the stitch grid of every piece.

![The 3D garment screen](ao-3d.jpg)

1. **Step by step / Detailed:** two ways of working on the same garment.
2. **Front, Side, Back:** quick turns. You can also drag on empty space to rotate.
3. **Pick a piece:** front, back, sleeve, collar (plus hem band and cuff rib when knitted separately).
4. **Four tabs:** Sweater style (colour, neckline, hem band, cuff rib, size), Motifs, Knit structure, Wearer.
5. **Export garment:** one package, one file per piece, ribs included.

**Hem band and cuff rib** are set separately: **Knitted on**, **Separate** (adds a rib piece) or **No rib**. With no rib, 2 cm of extra fabric is knitted at the lower edge to turn in and sew, because a plain edge curls; 2 cm is a provisional figure. The garment length stays the same in all three.

To edit single stitches, use the button that opens the garment in Studio, at the top of the screen.

## Studio {#studio}

Edit each knitted piece on a picture of the fabric. Work through the five steps at the top: Motif, Layout, Knit structure, Check, Export.

![The Studio screen](studio.jpg)

1. **Next:** go to the next step. The current step is highlighted.
2. **Tools:** draw, fill, pick colour, drag fabric, ruler, undo. Each step shows only what it needs. **More** opens the shelf of stitch patterns and motifs.
3. **Views:** yarn texture, colour grid, stitch layer, floats, or side by side.
4. **Garment pieces:** click to switch piece.
5. **Yarn cones:** click to choose the drawing colour, hover to see the colour code. Picking a colour from the fabric selects that cone.
6. **Step panel:** Layout has the **Add to the fabric** shelf, Knit structure has the **Knitting sheet**, Check lists what to fix.

Change measurements or size on the **Knitting sheet**: click a number on the piece drawing, type the new value, then **Recalculate piece**.

**Ruler** (key R): switch it on to see the width and height of the piece at once.

- Click a motif to see its size and its distance to the edges.
- Drag to measure anywhere else; the ruler snaps to edges and stays straight.

**Real measurements** (Ruler panel): once knitted, lay the piece flat, measure along the two lines in the picture and type the two numbers. Choose before or after washing, then **Save real measurement**. The app shows the difference in % and remembers it by gauge and knit type.

- **Ruler: real:** changes only the figures on the ruler; the design stays as it is.
- **Recalculate from real size:** changes needles and rows so the piece knits to the size you asked for.

**Seam allowance** (Knitting sheet, or 3D garment › Knit structure): fabric on each edge that sits inside the seam; the computer adds it to the piece. New garments start at 0.5 cm per edge, a provisional figure. **Width comp.** and **Length comp.** knit a percentage larger than measured, to allow for shrinkage.

**Basic** mode is enough for beginners. **Expert** mode shows the number grid and lets you edit single stitches with KnitPaint codes.

## Export to workshop {#xuat-xuong}

The last step before sending to the operator.

![The Export screen](xuat-xuong.jpg)

1. **Check:** passed items are folded into one line, click to see them. Items to fix are shown large with a fix button. Lines marked ⓘ are worth reading.
2. **Spec sheet:** size, needles and rows, density, machine and yarn table. Type the stock yarn codes here.
3. **Preview:** knitted fabric or colour grid, with real size.
4. **Machine, job code, yarn type:** the job code becomes part of the file name.
5. **Create .zip package:** downloads the .DAT drawing, the .BMP colour layer, a picture for the customer, a printable sheet and the grid file.

| Level | Meaning | What to do |
|---|---|---|
| Red | Cannot be knitted or the file cannot be written | Must fix; the package button is locked |
| Yellow | Risky | Fix it, or enter who accepts it and why |
| Info | Good to know | Read and decide |

## Settings {#cai-dat}

![The Folder and machine screen](cai-dat.jpg)

1. **Four tabs:** Connect AI, Workshop size table, Mannequin measurements, Folder and machine.
2. **Mannequin measurements:** edit the S–XL body figures used for "Standard" in 3D garment. This only changes the mannequin, not the knitted pieces.
3. **Library folder:** where patterns are stored: local disk, network drive or Google Drive.
4. **Density from a swatch:** enter the counts and washed measurements to calculate density.

Without any AI connected, the software still runs on its built-in rules, free of charge.

## Quick answers {#hoi-nhanh}

| You see | Do this |
|---|---|
| "Not connected to the KnitAI server" | Restart KnitAI Studio on the computer, then click **Retry** |
| The package button is greyed out | Read the line just above it: a Red item remains, or a Yellow one is unsigned |
| "Long float" | A colour runs too far across the back and may snag. Click **Auto-insert tuck stitches** |
| Sizes marked "(provisional)" | The workshop has not measured a swatch. Knit one and enter the density in Settings |
| A wrong edit | Studio has an **Undo** button |
