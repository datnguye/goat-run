# CH-6: Support mobile browsers with touch controls

Status: Shipped

## The problem

The brief says: "one level, playable in any modern browser, no install". Phones have modern browsers, but the game needs a keyboard, and "mobile touch controls" is out of scope. The admin asked to change the brief so Goat Run supports mobile too: on-screen controls for move, jump, shoot, pause and any other current action such as dash and mute, a game that scales to fit phone screens, keyboard play on desktop unchanged, and still one `index.html` with no network requests and no dependencies.

## Change to the brief

Made in the build, in `docs/brief.md`:

| Section | Change |
|---|---|
| Who it's for | "Anyone with a browser and a keyboard or a touch screen, for a 2 to 5 minute play." |
| In scope | Add "On-screen touch controls, and a screen that fits phones, for mobile browsers" |
| Out of scope | Remove only "mobile touch controls" from its line; leave the rest of the line as found |

## Behaviour

Rules, level and numbers do not change.

### When the controls show

- From the start on a device whose main pointer is touch (`pointer: coarse`), and otherwise from the first touch on the page (touch laptops).
- On a desktop with no touch, the page looks and plays as it does today.
- The keyboard keeps working in both cases.

### Buttons

| Button | Action | How it works |
|---|---|---|
| ◀ ▶ | Move | Held. A thumb can slide from one to the other without lifting |
| Jump | Jump | Held for a higher jump; tap again in the air to double jump |
| Shoot | Shoot | Held to repeat |
| Dash | Dash | One per tap |
| Start / Pause / Resume | Start, pause | One button, named for what it does now |
| Sound on / off | Mute | One per tap; names the current state |

- Several fingers work at once: run, jump and shoot together.
- A finger lifted, cancelled by the system, or slid off every button releases its action. No button stays stuck.
- Tapping the game picture also starts (title, won and lost screens) or resumes (paused). It never pauses.
- **Dash and mute** come from CH-5 and CH-4, both now merged, so both buttons are always there.

### Fitting the screen

- The picture keeps 16:9 and is as large as the safe area allows (notches and home bar excluded), using the visible height as browser bars come and go. It stays pixel-sharp.
- **Portrait:** picture at the top, buttons below it, none on the picture.
- **Landscape:** move at bottom left; jump, dash and shoot at bottom right. A bottom button may overlap the picture only below the ground line, so it never hides a goat on the ground, an enemy or the HUD.
- Pause and mute sit at the top, between the lives and score panels, above the boss health bar. In portrait they sit below the picture.
- Buttons are at least 48×48 CSS pixels and do not overlap each other. This holds from 320×568 portrait and 568×320 landscape upwards.
- Rotating the phone pauses the game and releases all buttons.
- Touching the game does not scroll, zoom, select text or open a long-press menu.

### Wording

In touch mode the screens and announcements say what to tap instead of which key to press: "Tap to start", "Tap to play again", "Tap Resume". The key table on the title and pause screens, and CH-4's "M" hint, are not drawn: the buttons are labelled.

## How it is built

- New `src/touch.js`, a classic script like the others, with two parts that need no DOM: pointers to actions (`down`, `move`, `up`), and `layout(width, height)` returning the rectangles of the picture and buttons.
- `src/input.js`: `press(id, action)` and `release(id)`, used by keys and touch alike, so tap-once actions and `clear()` behave the same for both. An action stays held while any key or finger holds it.
- `index.html`: real `<button>` elements with accessible names; the viewport adds `viewport-fit=cover`; the canvas label mentions touch.
- `style.css`: button style in the game's palette, `touch-action: none`, no selection or callout. No image files.
- `src/main.js` wires pointer events and sets a `state.touch` flag that `render.js` reads for the wording. `logic.js` and `level.js` are untouched.
- Pause, mute and start act on `click`, so they also work with a screen reader. If sound is present, audio is unlocked on touch release (`pointerup` or `click`), as iOS does not accept a touch `pointerdown`.
- README gains the touch controls, how to open the game on a phone, and `touch.js` in its file table.

## Tests that will prove it

### Automated (`node --test`)

| Test | Proves |
|---|---|
| Actions | Each button gives its action; movement, jump and shoot hold; dash, pause, start and mute fire once per press |
| Multi-touch | Three pointers give run, jump and shoot together; lifting one leaves the others |
| Release | `up`, cancel, sliding off and `clear()` release; sliding ◀ to ▶ swaps direction; a quick tap is not lost |
| Key and finger | Releasing one of them does not release an action the other still holds |
| Layout | At 568×320, 667×375, 844×390, 932×430, 1024×768, 320×568 and 390×844: picture is 16:9 and on screen, every button is on screen, at least 48×48 and clear of the others, and follows the portrait and landscape rules |
| Wording | In touch mode no screen or announcement names a key; without it, the words are today's |
| Wiring | With a stand-in browser: controls appear on a touch device or first touch and not otherwise; touch alone can start, move, shoot, pause and resume; rotating pauses |
| Offline | The existing check covers `touch.js` and the page: no network |

All existing tests keep passing; stand-in browsers in the tests may gain the new elements.

### By hand, before shipping

The automated tests cannot check real devices.

- On an iPhone (Safari) and an Android phone (Chrome), both orientations: play to a win and to a loss by touch only.
- Thumbs reach the buttons, run + jump + shoot works, and nothing scrolls, zooms or selects.
- Play feels smooth; sound starts after a tap, if present.
- On a laptop in Chrome, Safari and Firefox: keyboard play looks and works as before.

Phones generally cannot run a local `index.html` with its scripts. To test, serve the folder from a computer on the same network (for example `python3 -m http.server`) and open its address on the phone. The game itself still makes no requests beyond loading its own files.

## Out of scope

- Hosting or publishing the game so phones can reach it.
- Installable app, service worker, home screen icon, forced orientation or full screen.
- Tilt, swipe gestures, gamepads, vibration.
- Remapping, resizing or moving buttons.
- Changes to rules, level, difficulty or art of the game world.
- Building dash or mute themselves (CH-5, CH-4).
- A frame rate target for phones: the brief's 60 fps stays a laptop target.
