# CH-7: Ninja goat, shurikens, enemies from both sides, shareable result

Status: Shipped

## The problem

The admin's words:

> I need goat shape = goat head and body as human in ninja mascot, throw saruken instead of gun shot. oppenent appears both side (from left and from right). Share result with time duration and score

The brief still holds: one original level, won or lost on 3 lives, 2 to 5 minutes, 60 fps in Chrome, Safari and Firefox, one `index.html`, no network requests, no dependencies, all art drawn in code, no online scores. Where it says "shoot", the goat now throws a shuriken, with the same keys.

This builds on [CH-5](20261213-0005-livelier-gameplay.md) (power-ups, dash, combos, hawk) and CH-6 (touch controls). On 13 December 2026 this branch holds neither. The build works on what it finds: the CH-5 and CH-6 items below apply when that code is there, and they are not rebuilt here.

## Behaviour

Numbers are starting values in `TUNING`. The build may tune them; the rules stay.

### The ninja goat

- A goat's head (horns, ears, long muzzle, beard) on an upright, human-shaped body with two arms, hands, two legs and feet.
- Dressed as a ninja: a fitted suit, a sash, and a headband with trailing tails.
- An original design. No forehead plate with an emblem, and no outfit, colour scheme, weapon or pose that points to a known ninja character or mascot.
- Poses: standing, two walking frames, in the air (also for double jump and dash), and throwing (standing and in the air). It mirrors to face left.
- It reads clearly against every background, including the dark peaks and the boss arena.
- The lives icon, title screen and won screen show the new hero.
- **The hitbox does not change** (44×52), so jumps, the level and difficulty stay. The art is at most 30×32 art pixels, so it fits the safe-time frame and shield ring.
- [Pixel rules](20261213-0003-pixel-art-redraw.md) and the 16 colour palette apply.

### Shurikens

- They replace the bolt. The rules are unchanged: speed, fire rate, hold to repeat, damage, height, straight flight.
- The shuriken is a small star that spins in flight.
- The goat shows the throwing pose for about 8 frames after each throw.
- The `shoot` effect becomes a short swish made with oscillators (see [[sound]]).
- Spread shot becomes **Triple star**: three shurikens (straight, up, down), with a new icon. The HUD says "TRIPLE STAR" and the live region "Triple star."
- Every visible or spoken "shoot" becomes "throw": title and pause controls, the touch button, the canvas label and the README.
- Internal names (`shoot` action, `shot` event, `spread` kind) stay.

### Enemies from both sides

The enemies already in the level stay. Added to them are **raiders**: beetles that charge in from a screen edge, left or right.

- The level holds a `raids` list: where the goat triggers it, and which side. About 12, half from each side.
- A trigger raises a warning mark on that edge for half a second. Then the raider appears just off screen and charges across, without turning back.
- It never appears within 200 px of the goat, and it starts on solid ground.
- It runs at 300, faster than the goat, so one from behind catches up.
- It hops at a pit edge or a block, far enough to clear any pit in the level.
- One shuriken defeats it. Score 100, and it counts for the combo. It hurts on contact; safe time and shield protect as usual.
- It is gone once it has left the screen on the far side, or fallen.
- Each raid happens once. Losing a life removes all raiders, and raids ahead of the respawn point arm again.
- No trigger is within 400 px after a spawn point. There are none in the boss arena, and entering it removes raiders.
- The first raid from each side is on open ground with no other enemy on screen ahead of the goat. Enemies behind it have been passed; the existing enemies stay where they are (the admin's decision).
- The live region says "Enemy from the left." or "Enemy from the right."

### Run time

- The time counts game frames while playing, from start to the win or last life lost. Pauses do not count; respawns do not reset it. A new game starts at 0:00.
- Shown as minutes and seconds (`2:34`), seconds rounded down.
- The won and game-over screens show "Time 2:34" with the score, and their announcements include both.
- No time is saved, and there is no best time.

### Share result

"Share" means copying text (the product owner's reading; the admin did not define it).

- The won and game-over screens show a **Share result** button and the result as selectable text. Neither appears on other screens.
- The text is one of:
  - `Goat Run: I reached the summit! Time 2:34, score 12,350.`
  - `Goat Run: out of lives. Time 1:12, score 3,200.`
- The button copies exactly that text and then says "Copied." on screen and to screen readers.
- If copying is unavailable or refused, the text is selected and the message is "Copy failed. Select the text and copy it."
- Both are real HTML elements, placed so they hide neither the time, the score nor any control, on desktop and on phones.
- The keyboard reaches the button with Tab. While the button or text has focus, Enter and Space act on it and do not start a new game.
- Tapping or clicking them does not start a new game, and the text stays selectable in touch mode.
- A new game removes them and the message, and gives focus back to the game.

## How it is built

| File | Change |
|---|---|
| `src/logic.js` | Raids and raiders, the frame count, `resultText(state)` and time formatting. New event `raid` |
| `src/level.js` | The `raids` list (optional, so test levels keep working) |
| `src/sprites.js` | The hero poses, lives icon, shuriken, Triple star icon; bolt art removed |
| `src/render.js` | Hero and throw pose, spinning shuriken, warning mark, raiders (beetle art), time, wording, announcements |
| `src/music.js` | The new `shoot` notes |
| `src/main.js`, `index.html`, `style.css` | Share button, text and message; copy with `navigator.clipboard`; focus rules |
| `src/input.js` or CH-6's `src/touch.js` | Touch button label "Throw" |
| `README.md` | Controls, enemies, sharing |

The logic stays deterministic: no clock, no randomness.

## Tests that will prove it

### Automated (`node --test`)

Existing tests keep passing. Only assertions about the old wording, bolt art or end-screen announcements change. The bot that wins the level and the replay check pass unedited; if the bot cannot win, tune the raids.

| Area | Proves |
|---|---|
| Raids | Trigger once; warning comes first; enters from the given side, off screen and at least 200 px away; charges the right way; hops a pit and a block; one hit, 100, combo; contact hurts; removed off screen, on a lost life and at the arena; re-armed only ahead of the respawn point |
| Level | Raids from both sides; none within 400 px after a spawn point or in the arena; every raider in the real level reaches the goat's side of its trigger without falling |
| Shurikens | Existing shot tests pass as they are: same speed, rate, damage and path; three with Triple star |
| Time | Counts only while playing; not while paused or on the title; kept across a respawn; stops at win and loss; reset on a new game; `0:00`, `0:59`, `1:00`, `10:05` |
| Result text | Win and loss wording, time and formatted score |
| Screens | New poses draw, mirrored too, and pass pixel, palette, size and frame cost checks; throw pose only just after a throw; time on both end screens; no "shoot" or "spread shot" in any screen word or announcement |
| Sound | `shoot` is new, half a second or shorter |
| Share | With a stand-in browser: shown only on won and lost; copies the exact text; missing or rejecting clipboard selects the text and shows the failure message, with no uncaught error; Enter and Space on the button do not restart |
| Offline | The existing check passes: no network |

### By hand, before shipping

- Win and lose in Chrome, Safari and Firefox from a double-clicked `index.html`: 60 fps, clean console, no network requests.
- Share copies and pastes correctly in each. Try it with keyboard only.
- On a phone with touch controls: throw, share, and select the text.
- The hero reads as a goat-headed ninja and resembles no existing character.
- Raiders from behind are noticed in time and feel fair. A win still takes 2 to 5 minutes.

## Out of scope

- Uploading, online scores, leaderboards, social networks, the system share sheet, links or images of the result.
- Best time or saved run history.
- Aiming, melee, limited ammunition, wall jumps or other ninja moves.
- New enemy types, changes to the boss, endless or random spawning.
- A second level, a new name for the game, new music.
- Any character, art or move copied from an existing game, film or comic.
