# Goat Run

Goat Run: an original side-scrolling run-and-gun browser game where a mountain goat hero blasts through one level.

You are a goat-headed ninja (a goat's head on a human body), armed with shurikens. Climb the mountain, hop the pits, and topple Grumblecrag, the rock golem at the summit. You have 3 lives.

## Play

**Play online: <https://datnguye.github.io/goat-run/>** (no install, the goat is already stretching).

Or open `index.html` in Chrome, Safari or Firefox (double-clicking works). There is nothing to install or build, and it makes no network requests. Play with a keyboard or a touch screen.

| Action | Keys |
|---|---|
| Move | Left / Right or A / D |
| Jump (hold for higher); press again in mid-air for a second jump | Up or W |
| Dash (once until you land) | Shift or K |
| Throw (hold to repeat) | Space or J |
| Pause | P or Esc |
| Start / restart | Enter |
| Sound off / on | M |

The game also pauses when you switch tab or window.

### Touch

On a phone or tablet the buttons are there from the start; on a touch laptop they appear after the first touch. Hold ◀ ▶ (you can slide between them), Jump (longer for higher; tap again in mid-air for the second jump) and Throw, several at once. Tap Dash, Start / Pause / Resume and Sound. Tapping the picture also starts and resumes. Turning the phone pauses. Held upright, a line under the picture suggests rotating (except on the won and lost screens, where Share result takes its place); portrait still plays.

### Full screen

On Android, and other touch devices whose browser allows it, the tap that starts, plays again or resumes also asks for full screen. The game starts either way. Leaving full screen (back gesture, swipe or Esc) pauses, and Resume asks again. Keys never ask. iPhone (Safari offers none for a game page) and iPad (left off because we cannot test on a real one) keep fitting the visible area.

### On a phone

Phones generally cannot run a local `index.html` with its scripts. Serve the folder from a computer on the same network, then open `http://<that computer's address>:8000` on the phone:

```sh
python3 -m http.server
```

This lets anyone on that network read the folder, hidden files such as `.git` included, while it runs, so stop it with Ctrl+C when done. The game itself requests nothing beyond its own files.

## On the climb

- **Raiders** are red beetles that charge in from the left or the right, faster than you. A red mark on that edge warns half a second ahead. They hop pits and blocks; one shuriken defeats one, for 100.
- **Coins** score 50. Each coin or defeated enemy within 3 seconds of the last builds a combo: ×2 from the 5th, ×3 from the 10th, ×4 from the 15th. Losing a life ends it.
- **Power-ups:** Triple star (three shurikens: straight, up and down; 10 seconds) and shield (6 seconds; it does not save you from a pit).
- **Checkpoints:** four flags, one of them halfway.
- **Scree hawks** stop with their wings up before they swoop: move, jump or dash clear, or hit them with a shuriken.
- **Grumblecrag** cracks open below half health: jump its shockwaves and stand in the gaps between its rocks.

Music and sound effects are original, synthesised in code with the Web Audio API. They start with your first key press or tap, as browsers require (any key but Enter lets you hear the title theme). Coins, power-ups and checkpoint flags chime. Without Web Audio the game plays silently.

## Share your result

The won and game-over screens show your run time (pauses do not count) and score. **Share result** copies a short line, such as `Goat Run: I reached the summit! Time 2:34, score 12,350.`, to the clipboard; if copying is unavailable the line is selected for you to copy. Tap the button, or reach it with Tab. Nothing is uploaded, and no time is saved.

## What is saved

Only your best score and your mute choice, in your browser's localStorage under `goat-run.best-score` and `goat-run.muted`. No cookies, other storage or network. The best score shows on the title, won and lost screens; clearing the browser's site data resets it. If the browser blocks or cannot store it (some private windows, site data off, storage full), the game plays as usual and remembers both only until the page is closed.

## Test

With Node.js 18 or newer:

```sh
node --test
```

## Where things are

| File | Holds |
|---|---|
| `src/logic.js` | Physics, moves, collisions, scoring and combos, power-ups, enemies, raiders, the boss, lives, run time, the result text, game states, and the `TUNING` numbers |
| `src/level.js` | The level: ground, pits, ledges, enemies, hawks, raids, coins, power-ups, checkpoints, boss arena |
| `src/input.js` | Keys and touches to actions |
| `src/touch.js` | Which action each finger holds, where the picture, buttons, share block and rotate hint go, and who may be asked for full screen |
| `src/storage.js` | Everything that is saved: the only file that touches localStorage, under the `goat-run.` prefix |
| `src/music.js` | The themes, jingles and effects as note data, and the sequencer |
| `src/sound.js` | The only file that uses Web Audio |
| `src/sprites.js` | The pixel art: the palette, sprite grids and font |
| `src/render.js` | All drawing (`fillRect` only, on a 320×180 grid) and screen reader announcements |
| `src/main.js` | Frame loop and the Share result button |
| `index.html` | The page, and the tab icon: a 32×32 PNG of the hero's head as a data URI, made once from `src/sprites.js` (a later redraw does not change it) |
| `test/` | Unit tests, a bot that plays the level through, and a check that nothing uses the network or storage other than localStorage |

## Docs

- [Spec](docs/agentic/spec.md): what the game is for, its scope, what it does today, and where the notes are
- [Ontology](docs/agentic/ontology.md): the words, on screen and in code
- [Proposals](docs/agentic/proposals/): each change and why it was made
