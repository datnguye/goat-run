# 20261213-0019. A goat hero favicon

- Status: Draft
- Author: Theo (Architect)
- Spec sections touched: Tab icon (new); one new ontology row, Tab icon

## Problem

The admin asked for a favicon, and `index.html` has none. It is to be "an original goat-hero icon drawn in code and embedded in index.html (e.g. a data URI), with no image file from elsewhere and no network request", matching the hero's look, "including the cuter redraw if that lands first".

## Verified facts

Checked on 13 December 2026, on the branch for CH-19.

- `index.html` has no `<link rel="icon">`.
- The cuter redraws (CH-16, CH-18) are not on this branch yet. The hero here is the `HEAD` grid in `src/sprites.js`, 28 × 14, with headband tails on the left. CH-18's head, on its own branch, is 30 × 20.
- `test/offline.test.js`, "every file index.html references exists", treats every `href` as a file path, so a `data:` URI fails it as it stands.
- `node --test`: 247 tests pass.
- Not checked: whether each browser shows the icon on a page opened from a double-clicked file. The hand checks below cover it.

## Proposal

The browser tab shows the **tab icon**: the ninja goat's head, facing right, with its headband.

- **Source:** the standing pose's head in the sprite grids on main when this is built. If CH-18's redraw has landed, use it; if not, CH-16's if that has; if neither, the current one. The Designer's mockup and the build use the same source.
- **Drawing:** a 32 × 32 PNG, transparent background, the 16 colour palette, one image pixel per art pixel, no smoothing. The head is centred. The body is left out, and headband tails may be cropped so the face is as large as it can be.
- **Embedding:** one line in the `<head>` of `index.html`: `<link rel="icon" type="image/png" href="data:image/png;base64,...">`. No image file is added.
- **Why PNG, not SVG:** every target browser takes a PNG icon, and SVG icon support in Safari has been uneven.
- **Making it:** the base64 text is produced once from the sprite grid and `PALETTE` with a few lines of Node (`node:zlib` is enough to write a PNG), run by hand and not committed. No build step, no dependency, and nothing runs in the game to set the icon.

**A later redraw does not change the icon.** It is a copy, not a live view of the sprite. If CH-18 lands after this change, the tab keeps the old face until a follow-up change makes the icon again. This was decided at the Plan gate: no test ties the icon to the sprite.

### Where it is built

| File | Change |
|---|---|
| `index.html` | The `<link rel="icon">` line |
| `test/offline.test.js` | The file-reference test skips `data:` URIs; the new test below |

## Spec change

A new section in [[spec]], before "Storage":

> ## Tab icon
>
> The browser tab shows the ninja goat's head, drawn in code and embedded in `index.html`, so it needs no file and no request. It is a copy of the hero as drawn when the icon was made: a later redraw of the hero does not change it until the icon is made again. *(not built yet)*

In [[ontology]], a new row:

> | Tab icon | `rel="icon"` | The picture of the hero's head on the browser tab |

## Tests

### Unit (`test/offline.test.js`)

| Test | Proves |
|---|---|
| The icon is embedded | `index.html` has exactly one `<link rel="icon">`, and its `href` is a `data:image/png;base64,` URI whose decoded bytes start with the PNG signature. So no file and no URL |
| Referenced files exist (changed) | `data:` URIs are skipped; every other `src` and `href` still names a file |

No test compares the icon with the sprite grids. All other tests keep passing.

### End to end, by hand

From a double-clicked `index.html` in Chrome, Safari and Firefox: the tab shows the goat head, readable on a light and a dark tab bar; clean console; no network requests. A browser that shows no icon for a local file is reported as such, and then checked with the folder served locally.

### How the mockup shows it

`docs/mockup/CH-19-favicon.html`, drawn in code: the icon large, then at 16 × 16 and 32 × 32 in a light and a dark tab, beside the standing hero it is taken from. It says which hero drawing was used.

## Out of scope

- Any change to the hero, the sprites, the renderer or the game.
- Home-screen icons (`apple-touch-icon`), a web app manifest, `.ico` or SVG variants.
- An animated or changing icon.
- Keeping the icon in step with later redraws; that is a follow-up change.

## Open questions

None.
