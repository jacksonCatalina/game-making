---
name: game-character
description: Make a painted, rigged 3D game character start to finish - from photos or a style picture to a posed, talking person in a Three.js game. Use when adding or fixing a person for Brews and Bluegills 2 or any similar game.
---
# Game character, start to finish

Tools are in `tools/`. Copy them to a scratch folder and work there; `pack.py` and `guard.py` hold the output folder (`sequel/game/people/`), change it for another game. `ex.py` and `rig.py` need a Python with `bpy`; the rest need numpy, scipy, Pillow. `pv.js` needs Playwright.

## Steps
1. **Picture.** One full-body A-pose picture, 3:4, 2k, white background, flat light. Give the style picture for the look and the person's photo for the facts. Ask for: long hair behind the shoulders, a clear jaw and neck, empty open hands, no props, nothing hanging from the hat. A bad picture can't be rescued later; redo it (pictures are cheap, models are not).
2. **Model.** Picture-to-3D at full detail. Do NOT set a low face limit: 20,000 faces gave lumpy chins that hours of clean-up never fixed. Every outfit gets its own model. Never paint an outfit on another body or graft a head.
3. **Extract and rig.** `ex.py x.glb x.npz -90` (the model faces sideways), then `rig.py x sx= sy= ny=` (shoulder x, shoulder height, head joint height; the head joint belongs at the jaw crease, not mid-face). Check "weights missing 0.0".
4. **Paint sheet.** `sheet.py render x x_sh.png` makes 8 views. Repaint that sheet with a picture model using the sheet, the style picture and the photo. Ask for flat light, no shadows, same outlines.
5. **Bake.** `bake.py`, then `fin.py x -` (skin tone, neck, face pictures for blink/talk/yell/glad/sad/sick, pack). Put eye and mouth spots in `lm.json` (640 px coordinates of `x_f.jpg`; `fc.py` shows it). `fa.sh x` redoes only the quick part.
6. **Look at it.** `nk.sh`, `two.sh` (whole heads), `bd.sh` (standing, waving, sitting, cheering, running, drinking), `cast.sh` (everybody). Look at chin, neck, hairline, behind the ears, armpits, hands on a can, seat.
7. **Lock it.** Copy the approved files to `lock/`. From then on every fix goes through `guard.py name y0 y1 halfwidth`: it compares with the locked copy and throws the change out if anything outside the allowed band moved.

## What goes wrong, and the real cause
- **Small dark lines on the neck or under the jaw**: neck triangles wearing the face picture. `pack.py` takes them out of the face group. Use the `pick=x,y` option of `pv.js` to see which triangle and which picture a flaw comes from before fixing anything.
- **Grey forehead, red cheeks, one side darker**: light painted into the picture. `tone.py` evens it, left and right, and keeps a little blush. The game's lights do the shading.
- **Dirty or stubbly chin on women**: hair and shadow colours painted on the skin. `chin.py` `SKIN` table: neck column and jaw underside become one skin tone. Limit it to outward-facing neck skin or it paints collars and hair.
- **Jagged beard edge**: draw the edge as a smooth curve by angle (`LINE` table), end it at the front of the earlobe.
- **Damaged eyebrow**: mirror the good one.
- **Dark blotches after blurring**: never blur seams; paint them the lighter colour next to them.
- **Shoulders cave in overhead**: helper joints at shoulder and elbow, part of the turn goes to the collarbone.
- **Little spike under the lip**: a ledge the picture stretches over; smooth the shape there and lift the lip edge a few pixels.

## Rules
- One person at a time until right, then one pass over everyone.
- Never keep a change that looks worse. Compare old and new side by side, at the same angle.
- Judge from game distance and close up, at 3 or more angles.
- Subtle expressions; big face changes look odd.

## Faster path (what worked for 13 people in one morning)
1. `dl.py name=<job>` fetches the model, `mk1.sh name` does extract, rig, bake and the 8-view sheet; `rb.sh name` re-runs a bake that timed out.
2. Look at the sheet FIRST. If the paint is clean, keep it: copy `<n>_sh.png` to `<n>_sh2.png` and run `fin.py <n> -`. Repaint only sheets with glare or smudges. `FACES=1` skips the skin pass, so bare hands can come out darker than the face; use the full run for anyone with bare hands.
3. `hc.py out.jpg names` gives head crops with a grid for the eye and mouth spots in `lm.json`.
4. Animals: `bst.py` packs a four-legged model into `.bst`, `beasts.js` moves it, `bvv.js` shows it.
5. Shoulders: `people.js` levels both shoulder joints when a person loads and lifts the collarbone with the arm. New people need nothing extra.
6. Computer busy? Bakes starve before anything else. Raise their priority and use long time limits, in the background.
