# Draw a clean illustration

Use this for an editable drawing, crisp line art or a reference sheet made from separate views. Follow the author's style and output preferences, including textures or gradients that belong in the picture.

## Start with a reference

Set the subject, pose, expression, clothes, palette, light, framing, background and final dimensions. Follow the supplied design. If the author already has the picture to reconstruct, use it directly. If they want a drawing made straight in SVG, skip generation.

Otherwise generate a reference from the prompt and any supplied pictures. Aim for a clear silhouette, believable proportions, deliberate lines, a natural expression and distinct shadow shapes. Keep the originals untouched. Work from a copy.

## Draw the SVG by hand

1. Set the `viewBox` to fit the composition. Mark the outline, eye line, joints, feet and other landmarks before drawing details. Measure against the reference. Use enlarged crops and color samples as needed.
2. Draw the silhouette with smooth Bézier curves. Build features as editable paths in named groups such as `hair-back`, `face`, `eyes` and `collar`, ordered from far to near. Reuse a shape when it really repeats. Keep deliberate asymmetry.
3. Give the outline more weight than interior lines. Use tapered, filled shapes for lashes, hair tips and folds. Keep only the anchors the curves need. Remove doubled lines, stray marks and edges that barely touch.
4. Match the palette, combining near-identical colors. For each material start with a flat base and one shaped shadow. Add a deeper shadow, highlight or reflected light only where it explains the form. Keep the light direction consistent.

Draw the geometry yourself. Never substitute automatic tracing or a bitmap hidden in an SVG. The sheet canvas below links the finished views for layout. Keep each SVG drawing editable in its own file.

## Render and compare

Use a dedicated SVG renderer. Choose a free output name and run this command from the folder holding the drawing.

```sh
npx --yes --package=@resvg/resvg-js-cli resvg-js --shape-rendering 2 --fit-width 2048 figure.svg figure.png
```

Change the width to suit the destination. Leave the background unpainted for transparency. A renderer should reproduce the SVG exactly. Never ask a picture tool to redraw it or recreate it in a raster script.

Compare the PNG with the reference at thumbnail size for silhouette and balance, at reading size for likeness, color and light, and enlarged for missing parts, rough edges, overlaps and halos. Check transparency over light and dark backgrounds.

For a character, compare the face and expression, lid shapes, pupils and catchlights, hair volume and direction, hands and fingers, joint positions, perspective and foreshortening. Check where folds pull, straps attach and marks sit. Mirroring an eye can put the two reflections on opposite sides. Correct the SVG and render again.

Deliver the editable SVG and verified PNG unless the author requests another format. If a tool is unavailable, say which step remains and give the usable files. Never describe an unseen render as checked.

## Assemble a sheet

Start with a copy of the [white canvas](../../templates/comics/sheet.svg) named `sheet.svg` in the sheet's parts folder. Plan the slots before generating any views.

1. The default is 1800 × 1300, with three columns of 600. For two views, remove the back group and change both the width and the third `viewBox` number to 1200. For more views, copy a group, change its ID, label and `href`, move it right by 600 and widen the canvas. Type the title, labels and callouts in SVG. Keep labels out of generated art.
2. Match the slots to the subject. Use wider slots for places, separate rows for outfits and labeled insets for enlarged details. Set the sizes once. Keep comparable views at one scale. Record the eye line, shoulder height, hem and soles from the settled front view, or equivalent landmarks for a prop or place.
3. Keep the original pictures in `references/`, separate from the PNGs the canvas uses. Draw each view in a separate SVG beside `sheet.svg`. Use the same drawing scale and frame for all standing views, with enough width for the widest pose. Put the soles at the bottom edge without clipping the ink. Extra transparent padding below them lifts the figure off the line.
4. Render a transparent PNG per slot. For the default slots, use `--fit-height 1024` to keep fine lines clear. If a view would exceed 520 pixels wide, widen the slots or reduce all views together. Link the PNGs by relative filename in `href`. The canvas uses `xMidYMax meet` to center each picture on the baseline without stretching it.
5. Render the canvas with system fonts enabled so the labels appear. These commands build a two-view example from inside `ines_sheet/`. Use free output paths.

```sh
npx --yes --package=@resvg/resvg-js-cli resvg-js --shape-rendering 2 --fit-height 1024 front.svg front.png
npx --yes --package=@resvg/resvg-js-cli resvg-js --shape-rendering 2 --fit-height 1024 side.svg side.png
npx --yes --package=@resvg/resvg-js-cli resvg-js --shape-rendering 2 sheet.svg ../ines_sheet.png
```

Quote paths that contain spaces. Leave out `--no-system-font`. Open the finished sheet. Count the views and check names, scale, baseline, left and right, clothing and marks. A missing image can leave a blank slot even when the command succeeds. If fine edges look jagged, render the parts at the slot size. Keep the canvas with its linked PNGs.

For watercolor or another treatment that would lose its character in vectors, or at the author's preference, use separate cut-out PNGs on the same canvas. Preserve the painted edges. If you can't generate a needed reference, give one prompt per missing view and the labeled canvas. Without a renderer, deliver the drawing SVGs and canvas and list the PNGs still needed.
