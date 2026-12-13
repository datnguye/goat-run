# Ninja goat with touch controls

How CH-7 ([[20261213-0007-ninja-goat-shurikens-and-share]]) and CH-6 ([[touch-layout]]) fit together, for anyone changing either.

- `#stage` is a `div` inside `<main>`, holding the canvas, the touch buttons and the share block. In touch mode it fills the safe area.
- The `shoot` action keeps its name; every visible or spoken word is "throw".
- In touch mode `src/main.js` places the share block with `shareBox()`, as the style sheet cannot tell where the picture is.
- The page is not selectable in touch mode, so the result text turns selection back on, and a long press on the share block keeps the browser's menu.
- A 568×320 phone leaves the share block 80px between the prompt and the buttons, so the failure message must stay beside Share. The stand-in tests cannot see wrapping: check it in a real browser.
- In portrait the share block takes the place of the CH-8 rotate hint, so the hint hides while the block shows ([[20261213-0008-full-screen-on-mobile]]).
- There are two stand-in browsers, in `test/wiring.test.js` and `test/share.test.js`: a new element id in `src/main.js` must be added to both.
