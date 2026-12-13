# Touch layout

Design rules for on-screen controls (CH-6, see [[20261213-0006-mobile-touch-controls]]). Picture: `docs/mockup/CH-6-mobile-touch-controls.html`. The numbers live in `layout()` in `src/touch.js`, checked by `test/touch.test.js`.

- Landscape bottom buttons sit under the ground line (art row 147 of 180), 48 to 76 CSS px tall.
- Pause and Sound sit between the Lives and Score panels, 48 px tall. To clear them, touch mode draws the boss bar 4 art px lower, the title at y 48 (subtitle 75), "Summit reached!" at y 46, and the title and pause prompts near y 100.
- CH-5's power-up timers and combo sit under the Lives and Score panels, so they stay clear of Pause and Sound.
- In touch mode the end screens' lines sit lower (title at y 40, prompt at y 98), clear of Pause and Sound.
- The CH-7 share block is HTML, placed by `shareBox()` in `src/touch.js`: below Pause and Sound in portrait; in landscape on the picture under the prompt, left of the summit goat on the won screen.
- Draw the arrows as SVG or CSS shapes: the ◀ ▶ characters can show as emoji on phones.
- Portrait rotate hint (CH-8): "Rotate for a bigger picture", 14px with a small drawn phone, no box so it does not look like a button, centred in a 32px line 16px under Pause and Sound. It hides while the share block shows, which takes that space. Picture: `docs/mockup/CH-8-full-screen-on-mobile.html`.
