# CH-2: Save best score and settings in localStorage only

Status: Shipped

## The problem

From this change:

> The game keeps what it saves (the best score and the player's settings) in localStorage only, under one "goat-run." key prefix, and nothing else: no cookies, sessionStorage, IndexedDB, Cache API or network. If localStorage is missing or throws (private mode, quota), the game still runs and just doesn't save. A node --test test must fail if any other storage API or a network call appears in src/ or index.html.

And from the brief, which still holds:

> Opens from a single index.html with no network requests

The admin has decided the scope: save only the best score, show it on the title, won and lost screens, and put it behind one small storage module that any future setting would use. The game has no settings today, and this change adds none.

This replaces the CH-1 note that left local high scores out.

## Behaviour

### The best score

- The best score is the highest final score of any run that ended, won or lost.
- It is updated when a run ends. A run abandoned by closing or reloading the tab does not count.
- Only a higher score replaces it. Before writing, the stored value is read again, so a second open tab cannot lower it.
- It survives a new game, and a page reload when the browser allows saving.

### Where it shows

| Screen | Shows |
|---|---|
| Title | "Best score 7,400", between the controls and "Press Enter" |
| Won / Lost | "Best score 7,400" below the final score, already including the run that just ended |
| Playing / Paused | Nothing new |

While the best score is 0 (nothing saved, or no points yet), no best score line is shown.

The canvas is silent to screen readers, so the live region says it too:

- On load, when there is a best score: "Goat Run. Best score 7,400. Press Enter to start."
- On the end of a run: "You won. Final score 7,400. Best score 9,100. Press Enter to play again." and the same pattern for "Game over". The best score part is left out when it is 0.

### What is saved

| Key | Value |
|---|---|
| `goat-run.best-score` | A whole number as text, such as `7400` |

Nothing else is written anywhere. A stored value that is not a whole number of 0 or more (empty, `abc`, `-5`, `1.5`, `1e9`, too large to be exact) is read as 0 and is overwritten by the next run that scores.

### When saving does not work

localStorage can be absent, can throw just by being looked up (blocked site data), can throw on read, or can throw on write (private mode, quota). In every case:

- The game starts and plays as usual, with no message and no console error.
- The best score is still kept in memory and shown until the page is closed. It is just not saved.

## How it is built

| File | Change |
|---|---|
| `src/storage.js` (new) | The only file that touches localStorage. Adds the `goat-run.` prefix, catches every error, reads and writes the best score |
| `src/logic.js` | `state.best`: starts at 0, is raised to the score when a run ends, and is carried into a new game |
| `src/main.js` | Loads the best score into the state at start; saves it on `won` and `lost` |
| `src/render.js` | The best score lines and announcements above |
| `index.html` | A script tag for `src/storage.js`, before `src/main.js` |
| `README.md` | The new file, and what the game saves |

- `storage.js` follows the other files: a classic script that also exports through `module.exports`. It takes a function that returns the storage object (by default the browser's), so tests pass fakes, and the lookup itself happens inside the error handling.
- It offers a plain read and write by short name, which add the prefix. The best score is built on those, and a future setting would be too.
- `logic.js` stays free of the browser. It raises `state.best` after the whole step, not inside the boss-defeat code, so any points scored later in the winning step are included.
- CH-3 redraws the whole game. Whichever change is built second keeps the best score lines, in the drawing style then on main.

## Tests that will prove it

### Automated (`node --test`)

| Area | Proves |
|---|---|
| Storage | The best score round-trips through `goat-run.best-score`; every key written starts with `goat-run.`; bad stored values read as 0; a lower score never overwrites a higher stored one |
| Storage failures | No storage, a throwing lookup, a throwing read and a throwing write: nothing escapes, and a read gives 0 |
| Best score rules | Raised on a win and on a loss; not raised mid-run; not lowered by a worse run; kept across a new game; includes all points from the winning step |
| Screens | Title, won and lost draw "Best score N" when it is above 0 and no such line when it is 0; playing and paused never do |
| Announcements | The won and lost wording with and without a best score |
| Only localStorage | See below |

**The guard test** extends `test/offline.test.js`. It reads `index.html` and every file under `src/`, including subfolders, and fails on:

- Other storage: `cookie` (any use), `sessionStorage`, `indexedDB`, `openDatabase`, the Cache API (`caches.`, `CacheStorage`), `serviceWorker`, `navigator.storage`, and file writing (`showSaveFilePicker`, `createWritable`).
- Network: what it bans today (remote URLs, `fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`, `EventSource`, `@import`, module imports), plus `import(`, `importScripts`, `WebTransport`, `RTCPeerConnection`, `new Image`, `<img`, `<iframe` and `<form`.
- `localStorage` anywhere but `src/storage.js`, so that no key can skip the prefix.

The test also runs its patterns against sample lines, one per banned item, so a broken pattern cannot pass silently. It keeps checking `style.css` for remote URLs, as today.

It is a text search: it catches these names being written, including in a comment, but not code that builds a name from pieces to hide it. That is left to review.

### By hand, before shipping

In Chrome, Safari and Firefox, with `index.html` opened by double-click:

- Finish a run, reload: the best score is on the title screen. If a browser does not keep it for a local file, note which; the game must still run.
- The browser's storage inspector shows only `goat-run.best-score`, and no cookies, session storage, databases or caches from the game. The network panel shows only local files.
- With site data blocked, and in a private window: the game starts, plays to an end and shows a clean console.

## Out of scope

- Any setting, or a settings screen.
- A list of high scores, names, online scores, or sharing between browsers or devices.
- A button to reset the best score (clearing the browser's site data does it).
- Saving a run in progress.
- A "new best" banner, or the best score during play or on the pause screen.
- Redrawing the screens (CH-3).
- Other changes to gameplay or scoring.
