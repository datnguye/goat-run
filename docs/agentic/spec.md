# Goat Run: spec

The one spec of Goat Run and the source of truth for its scope: what it is for, what is in and out, and what it does. A change adds to it through its proposal; a behaviour not built yet is marked *(not built yet)*. The words are defined in [[ontology]].

An original one-level run-and-gun game for the browser. A ninja goat climbs a mountain and fights the rock golem Grumblecrag at the summit, with 3 lives; a first win takes about 2 to 5 minutes. It runs from a double-clicked `index.html`, with no install, build step, dependencies or network requests, and aims for 60 fps on a laptop in Chrome, Safari and Firefox. All art is drawn in code as pixel art: a 320×180 picture in a 16 colour palette, scaled to fit the window at 16:9. The hero, enemies, shots and pits differ by shape and outline, not colour alone. The game runs at the same speed at any screen refresh rate, and a long stall is not replayed.

## Scope

**What it is.** Goat Run: an original side-scrolling run-and-gun browser game where a ninja goat hero blasts through one level.

**The problem.** We want a small, fun, original arcade game to show what a Capra team can build from a brief: one level, playable in any modern browser, no install.

**Who it's for.** Anyone with a browser and a keyboard or a touch screen, for a 2 to 5 minute play.

**Outcomes**

- One complete level that can be won (reach and defeat the boss at the end) or lost (3 lives)
- Runs at 60 fps on a laptop in Chrome, Safari and Firefox
- Opens from a single `index.html` with no network requests

**In scope**

- A playable one-level goat run-and-gun game in the browser
- Original chiptune music and sound effects, synthesised in code, with a mute toggle
- On-screen touch controls, and a screen that fits phones, for mobile browsers

**Out of scope**

- Any copy of an existing game: no names, characters, art, music or levels taken from Contra or any other game
- Online scores, more than one level

**Constraints**

- Plain HTML, CSS and JavaScript with Canvas 2D; no build step and no dependencies
- All art drawn in code (goats, enemies, terrain): no image files from elsewhere
- Arrow keys or WASD to move and jump, Space or J to shoot (on screen and aloud: "throw"); a pause key
- The game logic (physics, collisions, scoring) is unit-tested with `node --test`

## Hero and controls

The hero has a goat's head on a human-shaped body, dressed as a ninja with a headband, and throws shurikens. It is drawn to be cute: a head more than half its height, big dark eyes with glints, a short muzzle with a smile, a blush, small horns, big soft ears and a small rounded body. It has its own picture for standing, running, jumping, dashing, throwing (on the ground or in the air) and being hurt, mirrored when it faces left. The hurt picture, with eyes squeezed shut, shows for half a second after a lost life, where the hero returns, and on the lost screen; it changes nothing in play.

| Action | Keys | What happens |
|---|---|---|
| Move | Left / Right or A / D | Runs, facing the way it moves |
| Jump | Up or W | Higher while held. A fresh press in mid-air jumps once more; landing gives it back |
| Dash | Shift or K | A short flat burst the way the hero faces, once until landing, with a short cooldown. No protection from harm. A jump ends it |
| Throw | Space or J | One shuriken flies straight ahead; held, about 5 a second. Ground and blocks stop it |
| Pause | P or Esc | Pauses and resumes |
| Start / restart | Enter | From the title, won and lost screens |
| Sound off / on | M | On every screen |

The double jump and dash are never required: the level can be won by running, single jumps and throwing.

- Keys go by their position on the keyboard (M also by the letter), and game keys do not scroll the page. Keys pressed with Ctrl, Alt or Command are left to the browser.
- The screens are title, playing, paused, won and lost. The title shows the name, the controls and the best score; the pause screen shows the controls. A best score of 0 is not shown.
- The game also pauses when the window loses focus or the tab is hidden, and forgets held keys.
- While playing, the top of the picture shows lives, score, active power-ups with their time left, the combo, and the boss's health in the arena.
- A canvas is silent to screen readers, so a live region says what happens: start, pause, resume, sound off and on, a lost life and the lives left, checkpoints, power-ups, raiders, the boss, and the result. The result comes with the best score when there is one; on load it speaks only to give a best score, or in touch mode how to start.

## Level and enemies

One level 15 screens long: ground broken by pits, stone blocks, ledges that can be jumped up through, and the boss arena at the end. The camera follows the hero and never scrolls back.

- **Lives:** 3. An enemy, seed, rock, shockwave, the boss or a pit costs one. The hero returns at the last checkpoint reached (the start, before the first) with 2 seconds of safe time.
- After a lost life, enemies go back to their places and defeated ones stay defeated. The score is kept.
- **Checkpoints:** four flags, one near halfway and the last before the arena. Reaching one shows "Checkpoint".
- **Power-ups:** two of each. **Triple star** (10 seconds) throws three shurikens: straight, up and down. **Shield** (6 seconds) stops all harm except a pit. Taking an active one restarts its time, and both can run together. Losing a life ends both, and those at or past the respawn point come back.

| Enemy | What it does | Hits to defeat |
|---|---|---|
| Bramble beetle | Walks back and forth; one stands still | 2 |
| Spitter thistle | Stays put and lobs seeds at a nearby hero | 3 |
| Scree hawk | Flies overhead, stops with wings up for half a second, then swoops in a V at where the hero was | 1 |

**Grumblecrag**, the boss, takes 70 hits. Entering the arena locks it. The golem hops and throws rocks. Below half health it cracks open: it roars for 1 second without attacking (it can still be hit), then hops and throws faster, each landing sends a shockwave left along the ground, and every third throw is three rocks with gaps between. Defeating it wins. It keeps its damage and its phase when a life is lost.

## Raids from both sides

Raiders are red beetles that charge in from the left or right edge of the screen, besides the enemies standing in the level.

- Twelve raids, six from each side, are set off by how far the hero has come. Each happens once.
- A blinking mark on that edge warns half a second ahead, and the live region says "Enemy from the left." or "Enemy from the right."
- A raider starts on solid ground just off screen, never close to the hero, runs faster than the hero without turning back, and hops pits and blocks.
- Touching one costs a life. One shuriken defeats it. It is gone once it leaves the far side of the screen or falls.
- Losing a life removes all raiders, and raids ahead of the respawn point arm again. The boss arena has none.

## Scoring and result screen

| For | Points |
|---|---|
| Coin | 50 |
| Bramble beetle, raider | 100 |
| Spitter thistle | 200 |
| Scree hawk | 300 |
| Grumblecrag | 5,000, never multiplied |

- **Combo:** each coin or defeated enemy within 3 seconds of the last adds to it. It multiplies that item's points by 2 from the 5th, 3 from the 10th and 4 from the 15th. It ends when the time runs out or a life is lost.
- Collected coins stay collected after a lost life. A new game brings everything back.
- **Run time** counts only while playing: pauses do not count and a lost life does not reset it.
- The won screen ("Summit reached!") and the lost screen ("Out of lives") show the time, the score and the best score.
- **Share result**, on those two screens only, copies `Goat Run: I reached the summit! Time 2:34, score 12,350.` or `Goat Run: out of lives. Time 1:12, score 3,200.` and says "Copied." If copying fails, the text is selected with "Copy failed. Select the text and copy it." Nothing is uploaded. Tab reaches the button and the text, and Enter or Space there does not start a new game. A new game removes both and gives focus back to the game.

## Sound and music

Original chiptune music and effects, synthesised in code with the Web Audio API; no audio files.

- Music: a title theme, a level theme and a boss theme, looping. A theme starts from its beginning whenever the game changes to it, and a new game cuts off a jingle. Loops are at least 10 seconds, jingles at most 3 and effects at most half a second. Won and lost play a short jingle, then the title theme. Pausing silences the music, and resuming carries on.
- Effects: jump (also the second jump), throw, hit on an enemy or the boss, pickup (coin, power-up, checkpoint) and life lost. Dash, raid warnings, shield running out and the boss's phase two have none.
- Sound starts with the first key press or tap, as browsers require. Until then the title screen, with keys and not muted, says "Any other key starts the music".
- M or the Sound button mutes everything, and the choice is remembered. Muted music keeps its place. With keys, a corner of the picture shows "Sound on" or "Sound off".
- Without Web Audio the game plays silently, with no error.

## Touch and full screen

The buttons show from the start on a device whose main pointer is touch, and otherwise from the first touch. The keyboard keeps working.

| Button | How it works |
|---|---|
| ◀ ▶ | Held; a thumb can slide from one to the other |
| Jump, Throw | Held, as with the keys; several fingers work at once |
| Dash | One per tap |
| Start / Pause / Resume | One button, named for what it does now |
| Sound on / off | Names the current state |

- Tapping the picture also starts and resumes; it never pauses.
- Enter or Space on a focused Pause or Sound button presses that button.
- A finger lifted, cancelled or slid off every button releases its action, so no button stays stuck.
- Nothing on screen sits under Pause and Sound: in touch mode the boss bar and screen text move clear of them. Share result sits below them upright, and on the picture under the prompt on its side.
- The picture keeps 16:9 inside the safe area. Upright, the buttons sit below it. On its side, the move and action buttons sit below the ground line and Pause and Sound at the top. Buttons are at least 48×48 CSS pixels on screens from 320×568 and 568×320.
- Screens and announcements say what to tap instead of which key to press, and the key table is not drawn.
- Touching the game does not scroll, zoom, select text or open a menu, except on the result text, which can be selected.
- Turning the device pauses. Held upright, "Rotate for a bigger picture" shows where there is room, and gives way to Share result on the won and lost screens.
- **Full screen:** in touch mode a tap that starts, plays again or resumes also asks for it, where the browser allows. iPad, iPhone and iPod are never asked. The game starts whatever the answer. Leaving full screen pauses a running game. Entering it does not pause, even when it turns a near-square screen. Keys never ask.

## Tab icon

The browser tab shows the ninja goat's head, drawn in code and embedded in `index.html`, so it needs no file and no request. It is a copy of the hero as drawn when the icon was made: a later redraw of the hero does not change it until the icon is made again.

## Storage

Only two things are saved, in the browser's localStorage. No cookies, other storage or network.

| Key | Value |
|---|---|
| `goat-run.best-score` | The highest score of any finished run, as a whole number; anything else reads as 0 |
| `goat-run.muted` | `1` muted, `0` not; anything else reads as not muted |

- The best score is updated when a run is won or lost, and only a higher one replaces it, even with a second tab open. A run left unfinished does not count.
- If storage is missing, blocked or full, the game plays as usual and remembers both until the page is closed.

## Where to read more

`docs/` is an Obsidian vault: open that folder in Obsidian.

- [[ontology]]: the words, in the UI and in code
- [[vision]]: ideas outside this scope
- `agentic/decisions/`: why, one record each, starting with [[0001-built-by-a-capra-team|built by a Capra team]]
- `agentic/proposals/`: changes proposed and shipped, each with a Status
- `agentic/practices/`: the [[code]] and [[ui|UI]] checklists every review walks
- `mockup/`: the approved look

For whoever changes the game (`agentic/notes/`):

- [[sound]]: how a game event gets its sound
- [[raids]]: what constrains where raids can go
- [[touch-layout]]: design rules for the on-screen controls and share block
- [[merging-ninja-goat-with-touch]]: how the ninja goat and share block fit with touch mode
- [[fullscreen]]: what browsers allow for full screen
