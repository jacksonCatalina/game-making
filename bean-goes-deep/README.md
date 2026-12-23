# Bean Goes Deep

A one-thumb 3D ice fishing game for phones, played upright. Separate from the other game in this repo; it only borrows copies of its models, fish, sounds and vehicles.

**Play:** serve this folder with any web server (`python3 -m http.server`, GitHub Pages) and open `index.html`. There is no build step, and everything but the fonts is in the folder.

## How it plays
1. **Drill**: swirl your finger to cut a hole.
2. **Drop**: drag down and hold to let out rope; drag up and hold to come back. The flasher on the right shows where the fish are.
3. **Jig**: small drags wiggle the hot dog. Every species likes something different (the captain tells you, and so does the fish log). The bar under a fish fills as he gets interested.
4. **Hook**: ignore the nibbles. On the real bite, flick up or tap.
5. **Fight**: hold to reel, let go when he runs, lean the other way to tire him. Too tight snaps; too slack and he spits it.
6. **Land**: if the fish is bigger than the hole, tap until he comes through.

Beers buy gear and captains. "Crack one" makes fish bite faster and your hands worse. Old Walter lives at 287 feet.

Keyboard: arrows to move, space to drill, set the hook, reel and pull.

## Files
- `src/data.js`: all tuning numbers and all the jokes
- `src/main.js`: game rules, input, menus
- `src/world.js`: scene, Bean, captains, particles; `src/fish.js`: fish drawing; `src/audio.js`: sound
- `lib/`: three.js r159 (MIT) and copies of the other game's fish, truck, sled and props; `models/`, `audio/`: copies of its assets
