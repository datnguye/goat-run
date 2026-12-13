# CH-5: Livelier gameplay

Status: Shipped

## The problem

The admin wants the run to be more fun while it stays one original level, beatable, keyboard-only and pixel art. The scope, in their words:

- A double jump and a dash.
- Collectible coins, with a combo multiplier on the score.
- Two power-ups: a spread-shot boost and a short shield.
- A checkpoint halfway through the level.
- A second enemy type with its own pattern.
- A second phase for the boss.
- Keep every existing test passing and add node --test tests for each new rule.

The brief still holds: 2 to 5 minute play, one level won or lost on 3 lives, 60 fps in Chrome, Safari and Firefox, one `index.html` with no network requests, all art original and drawn in code.

## Behaviour

Numbers are starting values in `TUNING`. The build may tune them; the rules stay. Timers count game frames, so they stop on pause.

### Double jump

- A fresh jump press in mid-air jumps once more (speed 600, a little weaker than the ground jump's 680).
- One per airtime, given back on landing. It is also there after walking off an edge.
- Holding jump does not use it, and does not bounce. Releasing early shortens it, like the first jump.

### Dash

- Shift or K. A fresh press only; holding does not repeat.
- A flat burst the way the goat faces: speed 700 for 10 frames, about 115 px, with no falling.
- Walls stop it. It can be used on the ground or in the air, once per airtime, with a 45 frame cooldown.
- A jump press during a dash ends the dash and jumps, if a jump is available.
- It gives no protection from harm. Shooting still works.

### Coins and combo

- Coins float along the level, mostly in rows and arcs. Touching one scores 50.
- A coin or a defeated enemy adds one to the combo and restarts its 3 second window. The combo ends when the window runs out or a life is lost.
- The multiplier is ×1 for the 1st to 4th item, ×2 from the 5th, ×3 from the 10th and ×4 from the 15th. It applies to that coin or enemy.
- The boss's 5,000 is a fixed bonus: never multiplied.
- Collected coins stay collected after a respawn. A new game brings them all back.
- A few rows of coins are placed so that a double jump or dash earns them.

### Power-ups

Two of each are placed in the level. Touching one takes it.

| Power-up | Lasts | Does |
|---|---|---|
| Spread shot | 10 s | Each shot is three bolts: straight, angled up and angled down. Each does the usual damage. |
| Shield | 6 s | Enemies, shots, rocks, shockwaves and the boss cannot hurt. A pit still costs a life. |

- Taking one that is already active restarts its time. Both can be active together.
- Losing a life ends both. Power-ups behind the respawn point stay taken; those ahead of it come back.
- No spread shot is placed close enough to the arena to still be active there when the player keeps moving.
- The shield looks different in shape from the dashed safe-time frame.

### Halfway checkpoint

- A fourth flag near the middle, at x=7520. The other three stay, giving `[4500, 7520, 9000, 13360]`. The list stays sorted because the respawn rule relies on the order.
- Reaching any checkpoint now shows "Checkpoint" briefly and says it in the live region.
- The beetle at 7750 moves to about 8050 (range 80), so nothing reaches the new spawn point during the safe time.

Why 7520 and not exactly 7200: at 7200 a pit and two enemies are too close to respawn beside, and keeping it there would mean reshaping that stretch.

### New enemy: scree hawk

An original rock-coloured bird, different in outline from the beetle and thistle.

- **Patrol:** flies back and forth above the standing goat's head, at a height a jump shot can hit.
- **Warn:** when the goat is in range and its timer is up (every 2.5 s), it stops for half a second in a wings-raised pose.
- **Swoop:** it dives in a V toward where the goat was at the start of the swoop, reaching ground-shot height, then climbs back and patrols. The goat can move, jump or dash clear.
- One hit defeats it. Score 300, and it counts for the combo. A defeated hawk stays defeated.
- A respawn puts survivors back at their start.
- About six, none within reach of a spawn point. It is taught alone first, before it appears with other enemies.
- It has its own `fliers` list in the level, since it stands on nothing.

### Boss phase two

Below half health Grumblecrag cracks open. It already hops and throws faster there; phase two adds:

- **Roar:** for 1 second it stops hopping and throwing. It can still be hit. The live region says "Grumblecrag cracks open. Phase two."
- **Shockwave:** each landing from a hop sends a low wave along the ground to the left. Jump over it.
- **Volley:** every third throw is three rocks spread apart, with a gap to stand in.
- A new cracked look, different in shape, not colour alone. The health bar stays.
- Damage and phase survive a respawn. The roar happens once per run.

### Beatable

The new moves help, but none is required: the level can still be won by running, single jumping and shooting. The win should still take 2 to 5 minutes.

### On screen and announced

- HUD: the multiplier with a draining window bar while the combo is above ×1, and each active power-up's name with a time bar.
- Title and pause controls add "Dash: Shift or K" and say that jump again in mid-air. The canvas label and README say the same.
- The live region also says: "Checkpoint reached.", "Spread shot.", "Shield up.", "Shield down." and the phase two line. Coins and combo are not announced, to avoid chatter.
- New art (coins, power-ups, hawk, shockwave, cracked golem, dash and air-jump poses if any) follows the [pixel rules](20261213-0003-pixel-art-redraw.md) and the same 16 colour palette, which is full. No new flashing or shaking.

## How it is built

| File | Change |
|---|---|
| `src/logic.js` | All the new rules and numbers. New events (`airJump`, `dash`, `coin`, `powerup`, `shieldDown`, `checkpoint`, `bossPhase`), which the sound change can also use |
| `src/level.js` | `coins`, `powerups`, `fliers`, the fourth checkpoint, the moved beetle |
| `src/input.js` | `dash` on ShiftLeft, ShiftRight and KeyK, once per press |
| `src/sprites.js`, `src/render.js` | The new art, HUD, controls and announcements |
| `index.html`, `README.md` | Controls wording |

- `coins`, `powerups` and `fliers` are optional in a level, so the small test levels keep working.
- Fliers join `state.enemies` after the ground enemies.
- The logic stays deterministic: no clock, no randomness.
- Shots gain a vertical speed (0 if absent), and their hit path covers it.

## Tests that will prove it

### Two existing assertions change on purpose

The new scope replaces the rules they check (confirmed with the product owner):

1. `test/movement.test.js`, "the goat jumps only from the ground, and only on a fresh press": one mid-air jump is allowed and a third is not. The rest stays, including that holding jump does not bounce.
2. `test/level.test.js`, "three checkpoints…": four checkpoints, and the arena door is `checkpoints[3]`.

Every other existing test passes unedited, including the bot that wins the whole level and the replay check. If the bot cannot win, the level or numbers are tuned, not the test.

### New, in `node --test`

| Area | Proves |
|---|---|
| Double jump | Rises again on a fresh press; only once; restored on landing; works after walking off an edge; holding does not trigger it; early release cuts it |
| Dash | Distance and direction; no falling; stops at walls; once per airtime; cooldown; holding does not repeat; jump cancels it; harm still applies |
| Keys | Shift and K map to dash, once per press |
| Coins | Collected once, scores 50; stays collected after a respawn; back on a new game |
| Combo | Multiplier at the 5th, 10th and 15th item, capped at ×4; applies to coins and enemies; ends on timeout and on a lost life; boss bonus unmultiplied; timer stops on pause |
| Spread shot | Three bolts; angled ones hit and stop at solids; ends after its time and on a lost life |
| Shield | Blocks enemy, shot, shockwave and boss; not a pit; ends after its time and on a lost life |
| Power-up respawn | Taken ones behind the respawn point stay taken; ones ahead return |
| Checkpoint | Halfway point is within 10% of the middle; respawn there; event raised once |
| Hawk | Patrols, warns, swoops toward the goat, returns; one hit, 300; reset on respawn; defeated stays defeated; hurts on contact |
| Phase two | Starts below half health, once; roar pauses attacks; landing sends a wave that hits a grounded goat and misses a jumping one; every third throw is a volley; survives a respawn |
| Level | Coins and power-ups are reachable and not inside solids; no hawk or pit threatens a spawn point; hawks patrol at a height a jump shot hits |
| Screens | HUD shows multiplier and power-ups only when active; controls list dash; new announcements; new scenes pass the pixel, palette, font and frame cost checks |

### By hand, before shipping

- Play to a win and a loss in Chrome, Safari and Firefox at 60 fps, with a clean console and no network requests. Time a first win.
- Dash and double jump feel responsive with both arrows and WASD, including with Space or J held.
- The hawk's warning, the shockwave and the volley are readable and fair.
- Holding or tapping Shift raises no browser or system prompt that gets in the way; K always works.

## Out of scope

- Sound and music, including for the new events (CH-4).
- A second level, online scores, touch or gamepad controls, key remapping.
- Aiming, crouching, wall jumps, damage from dashing, stomping.
- Other power-ups, extra lives, health, a shop, or coins that unlock anything.
- Saving anything beyond the best score, such as coin counts or checkpoints.
- Copying any existing game's characters, art, patterns or levels.
