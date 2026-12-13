# 20261213-0016. A cuter ninja goat

- Status: Draft
- Author: Theo (Architect)
- Spec sections touched: Hero and controls; the Ninja goat and Hurt rows of the ontology

## Problem

The admin's words:

> Goat hero is not cute

The hero stays an original goat-headed ninja in the game's pixel art, drawn in code.

## Verified facts

Checked on 13 December 2026, on the branch for CH-16.

- `src/sprites.js` builds eight poses, each 28×32 art pixels. Seven share a 14 row head (`HEAD`); `HURT` is drawn whole. The lives icon is the `head` grid.
- A render of those grids at 8× shows what reads as stern rather than cute: the eye is a narrow yellow slit with a one pixel pupil under a dark brow; the muzzle is long and blunt with a straight mouth line about half the head wide; large curled horns and trailing tails crowd the face.
- `test/ninja.test.js` holds the head to at most 14 rows. CH-9 ([[20261213-0009-goat-headed-ninja-redraw]]) set that so the hero reads as a person with a goat's head.
- A shuriken leaves from row 22 of the 32 (counted from the top, from 0), found by stepping a throw in `src/logic.js`.
- `node --test`: 247 tests pass.

## Proposal

The ninja goat is redrawn in a chibi style: a big head on a small body. These choices say what "cute" means here. They are ours, not the admin's words, and the mockup is where the admin judges them.

| Part | Now | New |
|---|---|---|
| Head | 14 rows | 17 or 18 rows, horns included |
| Eye | 4 wide slit, yellow | Big, round and dark: at least 3 wide by 4 tall, with a white glint |
| Brow and headband | Dark brow on the eye | No brow. The headband sits above the eye and never covers it |
| Muzzle | Long, straight mouth line | Short and rounded, with a small nose and a small smile |
| Cheek | None | A blush below the eye |
| Horns | Large curls | Small rounded horns |
| Ears | Small, behind the head | Big and soft, pink inside |
| Body | 18 rows | 14 rows: short limbs, rounded mitten hands and boots |
| Outline | Sharp points | Stepped, rounded corners |

It keeps: a goat's head on an upright human-shaped body; the dark ninja jacket, sash, wraps, soft boots and headband tails (shorter if they crowd the face); the light edge that keeps it readable on the peaks and in the arena.

**Poses.** All eight stay, with the same rules for which one shows, the same timing and mirroring. Seven share the new head. The hurt pose keeps its own head, with eyes squeezed shut and a small open mouth, so that a lost life looks sorry rather than harsh. The throwing hand still reaches forward on the row the shuriken leaves from, so the shorter arm is drawn below the head.

**Lives icon.** The `head` grid is redrawn to match, at most 13×13 so the icons do not touch.

**Size and play.** Neither the 44×52 hitbox nor the 30×32 art limit changes. Movement, collisions, the level, the safe-time frame, the shield ring and difficulty are untouched.

**Original.** No emblem, outfit, colour scheme, face or pose that points to a known character. Same 16 colour palette and pixel rules; no image files.

No new terms.

### Where it is built

| File | Change |
|---|---|
| `src/sprites.js` | New head, body and leg rows, `HURT` and `head` |
| `test/ninja.test.js` | The head size rule and the tests below |

`src/render.js` and `src/logic.js` need no change.

## Spec change

In [[spec]], "Hero and controls", the first paragraph becomes:

> The hero has a goat's head on a human-shaped body, dressed as a ninja with a headband, and throws shurikens. It is drawn to be cute: a head more than half its height, a big dark eye with a glint, a short muzzle with a smile, a blush, small horns, big soft ears and a small rounded body. It has its own picture for standing, running, jumping, dashing, throwing (on the ground or in the air) and being hurt, mirrored when it faces left. The hurt picture, with eyes squeezed shut, shows for half a second after a lost life, where the hero returns, and on the lost screen; it changes nothing in play.

It is marked *(not built yet)* until the change ships.

In [[ontology]], the meanings become:

- Ninja goat: "The hero: a cute goat's head, big for its small human-shaped body"
- Hurt: unchanged.

## Tests

### Unit (`test/ninja.test.js`)

All existing tests keep passing, except that the one head rule changes from "at most 14 rows" to the first row below.

| Test | Proves |
|---|---|
| Big head | Every pose but hurt is 32 rows and shares its first 17 rows. The 18th row may be shared too. |
| Small body | The head is no more than 18 rows, so at least 14 rows are left for the body |
| Big eye | The shared head holds a block 3 wide by 4 tall made only of the dark `k` and white `w`, with at least one `w` |
| Blush | A blush pixel (`s` or `p`) sits on the face below the eye |
| Lives icon | `head` is at most 13×13 |

The existing tests already cover: the eight poses stay within 30×32 with feet on the bottom row, the hitbox is 44×52, all poses differ and mirror, pose choice and hurt timing, the throwing hand on the shuriken's row, and the 3×3 grid, palette and draw-call limits.

### End to end, by hand

No test can say "cute". In the browser, from a double-clicked `index.html`, at normal size:

- The title, playing, won and lost screens show the new hero; its eye and smile are readable without zooming.
- Run, jump, dash, throw and lose a life: each pose still reads as a goat-headed ninja, facing both ways, against the sky, the peaks and the boss arena.
- The lives icon matches the hero.
- Clean console, no network requests, 60 fps in Chrome, Safari and Firefox.

### How the mockup shows it

`docs/mockup/CH-16-cuter-goat-ninja.html`, drawn in code with the game's renderer and palette: the hero now and new side by side, large and at game size; all eight poses, with a face-left switch; the lives icon now and new; game scenes on sky, peaks and arena; the title, won and lost screens.

## Out of scope

- Enemies, raiders, Grumblecrag, terrain, pickups, the HUD apart from the lives icon, and the font.
- Hitboxes, physics, collisions, scoring, the level and difficulty.
- New animations (blinking, idle bounce, tail wag), new poses, sound.
- New colours, image files.
- A choice of hero or a switch back to the old look.

## Open questions

None that block. Whether the look is cute enough is the admin's call on the mockup.
