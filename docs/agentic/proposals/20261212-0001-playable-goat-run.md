# CH-1: A playable one-level goat run-and-gun game in the browser

Status: Shipped

## The problem

From the brief:

> We want a small, fun, original arcade game to show what a Capra team can build from a brief: one level, playable in any modern browser, no install.

It is for anyone with a browser and a keyboard, for a 2 to 5 minute play. It is done when:

- One complete level can be won (reach and defeat the boss at the end) or lost (3 lives).
- It runs at 60 fps on a laptop in Chrome, Safari and Firefox.
- It opens from a single `index.html` with no network requests.

## Behaviour

Numbers below are starting values. The build may tune them in one place; the rules they belong to stay.

### Screens

| State | Shows | Leaves on |
|---|---|---|
| Title | Name, controls, "Press Enter" | Enter → Playing |
| Playing | Level and HUD (lives, score, boss health in the arena) | P or Esc → Paused; boss defeated → Won; last life lost → Lost |
| Paused | "Paused" and controls; nothing moves | P or Esc → Playing |
| Won / Lost | Result and final score | Enter → a fresh game |

The game also pauses when the window loses focus or the tab is hidden, and forgets held keys.

### Controls

| Action | Keys |
|---|---|
| Move | Left / Right or A / D |
| Jump | Up or W |
| Shoot | Space or J (hold to repeat, 5 shots a second) |
| Pause | P or Esc |
| Start / restart | Enter |

Keys are read by physical position (`event.code`), and arrows and Space do not scroll the page.

### The goat

- Runs, jumps, and shoots horizontally in the direction it faces.
- Jumps only from the ground or a ledge. Releasing jump early gives a shorter hop.
- Has 3 lives. An enemy, enemy shot or pit costs one life.
- After losing a life it returns at the last checkpoint, safe from harm for 2 seconds. Score and defeated enemies are kept.

### The level

- One hand-built mountain level about 15 screens long: solid ground, pits, and ledges you can jump up through.
- The camera follows the goat forward and does not scroll back.
- Three checkpoints, the last at the boss arena door.
- Two enemy kinds, all original: a **bramble beetle** that walks back and forth, and a **spitter thistle** that stays put and lobs seeds.
- The boss, **Grumblecrag**, a rock golem, waits in a locked one-screen arena. It hops and throws rocks, faster below half health. It keeps its damage if the goat loses a life.
- Score: beetle 100, thistle 200, boss 5000.
- A first successful run should take 2 to 5 minutes.

### Look and accessibility

- All art is drawn in code on a 960×540 canvas, scaled to fit the window with its proportions kept.
- Goat, enemies, shots and pits differ by shape and outline, not colour alone. Text has strong contrast.
- Screen changes are also announced in a text live region, since a canvas is silent to screen readers.
- With "reduce motion" set, there is no screen shake or flashing.

## How it is built

Files, as approved at the plan gate:

| File | Holds |
|---|---|
| `index.html` | The one file you open: canvas, live region, script tags |
| `style.css` | Page layout and scaling |
| `src/logic.js` | Physics, collisions, scoring, lives, game states. No DOM or canvas |
| `src/level.js` | Level data: platforms, pits, spawns, checkpoints, arena |
| `src/input.js` | Keyboard to actions |
| `src/render.js` | Draws a game state; never changes it |
| `src/main.js` | Frame loop |

- Scripts are classic `<script>` tags, not ES modules, so double-clicking works over `file://`. Each wraps its code to avoid clashing globals. `logic.js` and `level.js` also export through `module.exports`, guarded by `typeof module !== 'undefined'`.
- `logic.js` is deterministic: the same state and inputs give the same result (no clock, no unseeded randomness). That is what makes it testable.
- The loop advances the logic in fixed 1/60 s steps, so the game runs at the same speed on 60 Hz and 120 Hz screens. A long stall is capped at 0.1 s rather than replayed.
- Only what is on screen is drawn and updated.

## Tests that will prove it

### Automated (`node --test`)

| Area | Proves |
|---|---|
| Movement | Running, gravity, jump from ground only, short hop on early release |
| Collisions | Landing on ground, stopping at walls, jumping up through ledges, shots hitting enemies once and then vanishing |
| Lives | Enemy, enemy shot and pit each cost one life; no harm during the safe 2 seconds; respawn at the last checkpoint; third loss gives Lost |
| Boss and winning | Arena locks on entry; hits lower boss health; damage survives a respawn; zero health gives Won |
| Scoring | Each enemy and the boss add their points once; score survives a respawn and resets on a new game |
| Game states | Start, pause (nothing moves), resume, restart |
| Level | Every pit is narrower than the longest jump, every required ledge is within jump height, checkpoints stand on solid ground, the boss arena is at the end |
| Determinism | The same inputs replayed give the same state |
| Offline | `index.html`, `style.css` and `src/` contain no remote URLs, network calls or module scripts, and every file they reference exists |

### By hand, before shipping

These cannot be proved by unit tests.

- Double-click `index.html` in Chrome, Safari and Firefox: it starts, the console is clean and the network panel shows only local files.
- On a laptop in each of the three, the frame rate holds 60 fps through the busiest section and the boss fight.
- Play to a win and to a loss. Time a first successful run against 2 to 5 minutes.
- Controls, pause on tab switch, window resizing and "reduce motion" behave as above.
- Art and names are original.

## Out of scope

From the brief:

- Any copy of an existing game: no names, characters, art, music or levels taken from Contra or any other game.
- Sound, online scores, more than one level, mobile touch controls.
- Image files from elsewhere, build steps and dependencies.

Also left out of this change, to keep it small:

- Aiming up or diagonally, crouching, power-ups and other weapons.
- Saved progress or local high scores.
- Gamepad support, difficulty settings and key remapping.
