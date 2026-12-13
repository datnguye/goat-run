# CH-8: Full screen on mobile when the game starts

Status: Shipped

## The problem

The brief says: "We want a small, fun, original arcade game to show what a Capra team can build from a brief: one level, playable in any modern browser, no install." This change: "On phones the game only fits the visible page, so browser bars take space from the picture and buttons; [CH-6](20261213-0006-mobile-touch-controls.md) left full screen out of scope."

## Behaviour

Rules, level, art, sound and the sizes of the controls do not change. The brief needs no edit. Platform facts are in [[fullscreen]].

### Who gets full screen

| Device | Full screen |
|---|---|
| Android phones and tablets, and other touch devices whose browser allows it | Yes |
| iPad | No (admin's decision: nobody can test a real iPad, and we do not ship what we cannot verify) |
| iPhone and iPod | No (Safari has none for a game page) |
| Desktop without touch | No |

Without full screen the game fits the visible area as it does today: no extra button, message or error.

### Going in

- In touch mode, a tap that starts, plays again or resumes (the Start/Resume button or the game picture) also asks for full screen, if the page is not already in it.
- The game starts or resumes at once either way. A refusal is ignored silently.
- Pause, Sound, the move and action buttons, and every key never ask.
- The whole page goes full screen, so the buttons come with the picture. The layout refits to the new size.

### Coming out

- Leaving full screen (back gesture, swipe, Esc) pauses a running game and releases every button. On the title, won and lost screens nothing else happens.
- Resume asks for full screen again.
- The game adds no exit button: the system's own gesture and notice do that.
- Going into full screen does not pause.

### Rotate hint

- In touch mode in portrait, on every touch device (iPad and iPhone included), a small line says "Rotate for a bigger picture".
- It sits below the picture, clear of it and of every button, and does not take taps.
- On the won and lost screens it hides while the share block ([[20261213-0007-ninja-goat-shurikens-and-share]]) shows, and comes back on play again (admin's decision).
- It goes away in landscape. No orientation is forced or locked.
- Rotating still pauses, as in CH-6.

### Desktop

Keyboard play looks and works as before. A touch laptop is in touch mode after its first touch, as today, so its Start and Resume taps (or clicks) can go full screen.

## How it is built

- New pure helper in `src/touch.js`: may this device ask? No for `iPad`, `iPhone` or `iPod` in the user agent, and for `Macintosh` with `maxTouchPoints > 1` (how iPadOS names itself); no if the page has no full screen request or `fullscreenEnabled` is false.
- `src/main.js`: the request is made inside the click that starts or resumes (browsers require a user action), on `document.documentElement`, with the `webkit` name as a fallback; a thrown error or rejected promise is caught. `fullscreenchange` (and `webkitfullscreenchange`) calls the existing `leave()` when no element is full screen.
- `layout()` also returns the hint's place in portrait; `hit()` ignores it. `index.html` and `style.css` add the hint.
- README says which devices go full screen. No new files, network requests or dependencies; `logic.js` and `level.js` are untouched.

## Tests that will prove it

### Automated (`node --test`)

The stand-in browser in `test/wiring.test.js` gains a full screen API and a user agent.

| Test | Proves |
|---|---|
| Who asks | Android: yes. iPhone, iPod, iPad (both user agent forms), no API, or `fullscreenEnabled` false: no. A desktop Mac without touch: no |
| Start and resume | Start by button and by picture, play again, and Resume each ask once; not when already full screen |
| Never asks | Pause, Sound, move and action buttons, keys, and any tap on iPad or iPhone |
| Game starts anyway | A request that throws, rejects or is missing still leaves the game playing, with no unhandled rejection |
| Leaving | Exit while playing pauses, announces "Paused." and releases held buttons; entering does not pause; exit on title, won or lost changes nothing |
| Hint | Shown in touch portrait only, and not beside the share block; at 320×568, 390×844 and 768×1024 it is on screen and clear of the picture and every button; a tap on it presses nothing |
| Offline | The existing check still passes |

All existing tests keep passing.

### By hand, before shipping

- Android Chrome, both orientations: Start goes full screen; the back gesture pauses; Resume goes full screen again; play to a win and a loss without falling out of full screen.
- iPhone Safari, if one is at hand: looks and plays as before, plus the hint in portrait.
- Laptop in Chrome, Safari and Firefox: keyboard play unchanged.

iPad has no hand test: the automated test is its proof that nothing asks.

## Out of scope

- Full screen on iPad (decided by the admin) and on iPhone.
- Installable app, service worker, home screen icon.
- Forced or locked orientation.
- A full screen or exit button, or a setting to turn full screen off.
- Full screen for desktop keyboard play.
- Keeping the screen awake.
