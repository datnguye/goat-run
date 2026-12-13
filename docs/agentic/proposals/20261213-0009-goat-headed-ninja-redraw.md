# CH-9: Redraw the hero as a goat-headed ninja

Status: Shipped

## The problem

The admin's words:

> didn't you change the goat shape: only goat head, body in human but ninja

The brief still holds: an original design, all art drawn in code, no image files, no network requests, 60 fps in Chrome, Safari and Firefox.

## What is there now

Checked on 13 December 2026. CH-7 ([[20261213-0007-ninja-goat-shurikens-and-share]]) is merged and did draw a ninja: `src/sprites.js` builds `goatStand`, `goatWalk1`, `goatWalk2`, `goatJump`, `goatThrow` and `goatThrowAir` from a shared head, two torsos and leg sets, 26×32 art pixels. All 226 tests pass. The check that found no ninja ran before that merge.

So the parts exist, but the picture does not read well. Rendered at 10× size:

- The head takes 15 of the 32 rows and is wider than the body, so the hero looks like a mascot blob, not a person with a goat's head.
- The white, pointed muzzle reads as a mouse or a bird. The ear is a small nub beside the horn and there is no visible beard.
- There is no dash pose (it reuses the jump) and no hurt pose.

This change redraws the art and adds those two poses. It reuses the sprite assembly, mirroring, `stand()`, the throw timing and the CH-7 tests.

## Behaviour

### The figure

- **Head, goat only:** curled horns, a clearly separate ear, a long blunt muzzle with a nostril and mouth line, and a chin beard. A headband with trailing tails stays.
- **Body, human only:** upright on two legs, with a neck, shoulders wider than the waist, two arms ending in hands, and two feet in soft boots. No hooves, tail, fur body or four-legged stance.
- **Ninja clothing:** a dark wrapped jacket, a sash, fitted trousers bound at the shins, and wrist wraps. A light edge keeps it readable on the dark peaks and in the boss arena.
- **Proportions:** the head, horns included, is at most 14 rows. The body below it is at least 18.
- Original: no emblem, outfit, colour scheme or pose that points to a known character.
- Same 16-colour palette and [pixel rules](20261213-0003-pixel-art-redraw.md).

### Poses

| State | Picture |
|---|---|
| Idle | Upright, arms at the sides |
| Run | Two frames, arms and legs swinging in opposition |
| Jump and double jump | Knees tucked, arms out. The double jump keeps its dust puff |
| Dash | **New:** body leaning forward, arms swept back, one leg trailing. The speed streaks stay |
| Shoot (throw) | Front arm straight out at shuriken height, standing and in the air, for 8 frames as now |
| Hurt | **New:** head thrown back, eye shut, arms flung up |

All poses face right in the grid and mirror to face left. When more than one applies: hurt, then throw, then dash, then jump, then run or idle.

A lost life moves the goat to the checkpoint at once, so the hurt pose shows there for the first 30 frames (`TUNING.hurtFrames`) of the safe time, and on the lost screen. It is a picture only: controls, safe time and difficulty do not change. A hit that the shield takes shows nothing new.

The lives icon is redrawn to match the new head. The title and won screens use the idle pose.

### Size and hitbox

**Neither changes.** The hitbox stays 44×52 and the art stays at most 30×32 art pixels, so jumps, the level, the safe-time frame and the shield ring are unaffected. If a pose cannot be drawn within that, shrink the pose rather than growing the hitbox.

## How it is built

| File | Change |
|---|---|
| `src/sprites.js` | New head, torso and leg rows; `goatDash`, `goatHurt`; the `head` lives icon |
| `src/render.js` | Pose choice for dash and hurt; hurt pose on the lost screen |
| `src/logic.js` | `TUNING.hurtFrames` only |
| `test/ninja.test.js`, `test/pixel.test.js` | The tests below |

## Tests that will prove it

### Automated (`node --test`)

All existing tests keep passing.

| Test | Proves |
|---|---|
| Sizes | All eight poses are at most 30×32 art pixels, and the goat's hitbox is still 44×52 |
| One goat head | Every pose but hurt shares the same head rows, at most 14 of them |
| Distinct poses | Idle, both run frames, jump, dash, throw, air throw and hurt are all different grids |
| Dash pose | A dashing goat, on the ground or in the air, is not drawn with the jump pose |
| Hurt timing | Shows from the frame a life is lost through the 30th, not on the 31st, not at the start of a game, and wins over a throw |
| Throw | Still 8 frames; the front hand covers the row the shuriken leaves from |
| Mirroring | Every pose draws differently facing left |
| Screens | Dash, hurt and lost scenes added to the pixel tests: 3×3 grid, palette, `fillRect` only, under 6,000 calls, feet on the hitbox feet |

### By hand, before shipping

- At normal size, each pose reads as a goat's head on a human ninja body, against the sky, the peaks and the boss arena. Judge this from a screenshot or in play, as no test can.
- The lives icon matches the head.
- Play once in Chrome, Safari and Firefox from a double-clicked `index.html`: clean console, no network requests, 60 fps.

## Out of scope

- Shurikens, enemies from both sides and the shareable result (CH-7); full screen on mobile (CH-8).
- Any change to movement, physics, collisions, scoring, hitboxes or the level.
- A knock-back, stun or death animation, or any new pause when hurt.
- Redrawing enemies, the boss, terrain or the HUD beyond the lives icon.
- Image files, new colours, sound.
