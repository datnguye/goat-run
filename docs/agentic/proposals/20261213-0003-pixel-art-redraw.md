# CH-3: Redraw the whole game as pixel art

Status: Shipped

## The problem

The admin asked to redraw every object as pixel art: "the goat hero, every enemy and the boss, projectiles, pickups, terrain and platforms, the background and the HUD text". Today `src/render.js` draws smooth vector shapes and system fonts.

The brief still holds: "All art drawn in code (goats, enemies, terrain): no image files from elsewhere", original art only, 60 fps on a laptop in Chrome, Safari and Firefox, one `index.html` with no network requests.

## Behaviour

The game plays exactly as before. Only what is on the canvas changes.

### Pixel rules

- The canvas stays 960×540. One art pixel is 3×3 canvas pixels, a 320×180 picture.
- Every mark is a `fillRect` on that grid: no paths, strokes, fills, gradients, `fillText`, `drawImage` or canvas scaling. Mirrored sprites are mirrored in the grid data.
- Positions and the camera are rounded to the grid for drawing only.
- Text and large items may use a bigger whole multiple of the art pixel, never a fraction.
- `imageSmoothingEnabled` is off and the canvas has `image-rendering: pixelated`.
- One named palette of at most 16 colours; every fill comes from it. The only transparency is the veil on the paused and lost screens, in the darkest palette colour.
- The canvas still scales to fit the window, keeping 16:9. At window sizes that are not a whole multiple, some art pixels may show one screen pixel wider than others; edges stay sharp.

### What is redrawn

Sizes are art pixels and starting points, close to what is on screen today. The mockup and build may tune them.

| Object | As pixel art | About |
|---|---|---|
| Goat | Horns, beard, red scarf; standing, two walk frames, jumping; both directions | 30×28 |
| Bramble beetle | Purple shell, thorns, two walk frames, both directions | 26×18 |
| Spitter thistle | Spiked head on a stem with leaves | 20×24 |
| Grumblecrag | Rock golem, calm and angry faces that differ in shape | 68×58 |
| Shots, seeds, rocks | Bolt with a trail, spiked seed, chunky rock with speed lines | 16×5, 9×9, 18×15 |
| Terrain | Grass-topped dirt, stone blocks, ledges, pits with spikes and striped warning edges, arena gate | tiles |
| Checkpoints | Flag, raised and colourful once reached | 16×34 |
| Background | Banded sunset sky, square-edged sun, two ranges of stepped snow peaks with the same parallax | full screen |
| HUD and screens | Solid panels, goat-head lives with a cross when lost, boss health bar, the summit rock pile | |
| Safe time | Dashed pixel frame round the goat, plus the words | |
| Text | Original 5×7 pixel font, capitals, with a dark drop shadow | |

**Pickups:** the game has none, so there are none to redraw. Adding one would change gameplay.

### What stays the same

- `logic.js`, `level.js` and `input.js`: rules, numbers, hitboxes and level layout.
- Each sprite sits where today's art does, with feet on the same line, so what you see still matches what hits you.
- Screen wording, controls and live region announcements.
- Goat, enemies, shots and pits differ by shape and outline, not colour alone. Text has strong contrast.
- Nothing new flashes or shakes. Walk frames follow the object's position, so they stop when it stops or the game pauses.

## How it is built

- New `src/sprites.js`: palette, sprite grids (strings, one character per pixel) and font. A classic script with the same `module.exports` guard, loaded before `render.js`.
- `src/render.js`: one helper draws a grid, merging same-colour runs in a row into one `fillRect`. It still never changes the state.
- `draw(context, state)` returns the list of strings it wrote. Pixel text no longer goes through `fillText`, so this is how tests read the words.
- README's file table gains `sprites.js`.

## Tests that will prove it

### Automated (`node --test`)

| Test | Proves |
|---|---|
| Source check | `render.js` and `sprites.js` contain no `arc`, `ellipse`, `bezierCurveTo` or `quadraticCurveTo` |
| Recording context | On every screen, including boss fight (calm and angry), safe time and both facing directions, the only drawing call is `fillRect` |
| Grid | Every rectangle has whole-number position and size in multiples of 3 |
| Palette | At most 16 colours; every fill is one of them |
| Sprite data | Rows of each grid have equal length and use only known palette keys |
| Font | Every character in every string drawn has a glyph |
| Smoothing | `imageSmoothingEnabled` is false after drawing; `style.css` sets `image-rendering: pixelated` |
| Frame cost | The busiest scene stays under 6,000 `fillRect` calls |

All existing tests keep passing. The one edit to them: `test/render.test.js` reads the words from `draw`'s return value instead of catching `fillText`. Its expected strings and its "state unchanged" checks stay. The offline test already covers the new file.

### By hand, before shipping

- In Chrome, Safari and Firefox: pixels are sharp, the console is clean and no network requests are made.
- 60 fps holds through the busiest section and the boss fight.
- Every object is recognisable, text is readable in a small window, and hits look fair against the art.
- A full play to a win and one to a loss.
- Art and font are original.

## Out of scope

- Any copy of an existing game's characters, art or font, and any image or font file.
- New gameplay: pickups, weapons, enemies, level or hitbox changes.
- New animation beyond walking and jumping (no particles, explosions or death animations).
- Sound, online scores, more levels, touch controls.
- Saving best score and settings (CH-2).
- Page styling around the canvas, apart from `image-rendering`.
