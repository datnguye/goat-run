# CH-4: Chiptune soundtrack and sound effects, with a mute toggle

Status: Shipped

## The problem

The admin changed the brief: sound and music are now in scope. From this change:

> Original chiptune music and effects, composed and synthesised in code with the Web Audio API (oscillators and envelopes). No audio files, no samples, nothing copied from any existing game.

and from the brief, which still holds:

> We want a small, fun, original arcade game to show what a Capra team can build from a brief: one level, playable in any modern browser, no install.

> Runs at 60 fps on a laptop in Chrome, Safari and Firefox

> Opens from a single index.html with no network requests

This replaces the "no sound" line in the CH-1 and CH-3 proposals.

## Behaviour

### Music

| Game | Music |
|---|---|
| Title | Title theme, looping |
| Playing | Level theme, looping |
| Playing, boss arena | Boss theme, looping |
| Paused | Silent; resuming carries on where it stopped |
| Won / Lost | The win or lose jingle once, then the title theme |

- A theme starts from its beginning whenever the game changes to it, and loops with no gap.
- Losing a life in the arena sends the goat back to the checkpoint, so the level theme returns until the goat walks in again.
- Starting a new game cuts off a jingle that is still playing.
- Each loop is at least 10 seconds. The boss theme is faster or tenser than the level theme.

### Effects

| Effect | When |
|---|---|
| `jump` | The goat takes off |
| `shoot` | A shot is fired |
| `hit` | A shot damages an enemy or the boss (not when it hits rock or ground) |
| `pickup` | A checkpoint flag is raised. CH-5 plays this same sound for its coins and power-ups |
| `lifeLost` | A life is lost and lives remain |
| `win` | The boss is defeated (the win jingle) |
| `lose` | The last life is lost (the lose jingle, instead of `lifeLost`) |

Each effect is half a second or shorter; each jingle is three seconds or shorter. Effects play over the music.

### Starting the sound

Browsers allow audio only after the player does something. Nothing makes a sound until the first key press; browser shortcuts (with Ctrl, Alt or Command) do not count. A key the browser does not count (Esc) does no harm: the next key starts the audio.

If the first key is Enter, the game starts straight into the level theme. To let the player hear the title theme, the title screen shows "Any other key starts the music" until the audio has started (not shown when muted). No extra step is added before playing.

### Mute

- **M** toggles all sound, music and effects, on every screen. One toggle per press; holding it does nothing more.
- M is matched by the character `m` / `M` or by the key in the M position, so it works on AZERTY and on non-Latin layouts.
- Every screen shows a small hint in the bottom right corner: "M  Sound on" or "M  Sound off".
- The live region says "Sound off." or "Sound on."
- While muted the music keeps its place, silently, so unmuting joins it where it is.
- The choice is saved and applies on the next visit. When saving does not work (see [[20261213-0002-best-score-in-localstorage]]), the toggle still works until the page is closed.

| Key | Value |
|---|---|
| `goat-run.muted` | `1` muted, `0` not. Anything else, or nothing, reads as not muted |

The canvas label in `index.html`, and the controls and "What is saved" sections of the README, mention M and this key.

### When there is no audio

If the Web Audio API is missing or throws, the game plays silently with no console error. The hint and the M key behave as usual.

## How it is built

| File | Change |
|---|---|
| `src/music.js` (new) | The themes, jingles and effects as note data, and the sequencer. No browser calls |
| `src/sound.js` (new) | The only file that uses Web Audio: oscillators and gain envelopes, one master gain for mute |
| `src/logic.js` | Adds the events `jump`, `hit` and `checkpoint`. No rule changes |
| `src/input.js` | M maps to mute |
| `src/storage.js` | Reads and writes `muted` |
| `src/main.js` | Unlocks audio on a key press, passes events and the state to the sound module, loads and saves mute |
| `src/render.js` | The hint, the title line and the mute announcements |
| `index.html`, `README.md` | Script tags, canvas label, docs |

- Both new files are classic scripts that also export through `module.exports`, like the others.
- **The sequencer** is given the theme wanted and the current audio time, and returns the notes to schedule in the next short window (about 0.2 s), driven by the frame loop. It has no timer or clock of its own, so tests can drive it. After a long stall it drops the missed notes and carries on; it never plays them all at once.
- The theme wanted follows from the game state (status, and whether the boss is active), not from a list of events, so it cannot drift out of step.
- **The sound module** takes a function that returns an audio context, as `storage.js` does with storage, so tests pass a fake. It offers: unlock, set mute, play an effect by the names above, and follow the music once a frame. CH-5 calls the same "play an effect" with `pickup`.
- Sound is made with oscillators only: no noise buffers, `decodeAudioData` or `<audio>`.
- The music is written for this game, note by note, not transcribed or adapted from anything.
- **60 fps:** a frame schedules only the few notes falling due, and finished oscillators are released.

## Tests that will prove it

### Automated (`node --test`)

| Area | Proves |
|---|---|
| Sequencer | Notes come at the right times and in order; a theme loops with no gap, overlap or drift over many loops, whatever the frame spacing; no note is returned twice |
| Sequencer changes | A new theme starts at its beginning; pause returns nothing and resume carries on from the same place; a long stall gives no burst |
| Which music | Title, playing, boss active, after a life lost in the arena, paused, won and lost each pick the music in the table |
| Note data | Every theme and effect in the tables exists; voices in a theme are the same length; loop, jingle and effect lengths are within the limits above |
| Mute storage | `muted` round-trips through `goat-run.muted`; bad values read as not muted; no storage or a throwing one escapes nothing |
| Events | `jump` once per take-off; `hit` on an enemy or boss but not on a wall; `checkpoint` once per flag, not again after a lost life; the existing playthrough still wins |
| Sound module | With a fake context: nothing is created before unlock; mute sets the master gain to 0; a missing or throwing context escapes nothing |
| Wiring | No audio context before the first key; M toggles, saves, shows and announces; a saved mute applies on load; the game runs with no Web Audio at all |
| Screens | Every screen draws the hint in both states; the title line goes once audio has started |
| No files, no network | The `test/offline.test.js` guard also fails on `<audio`, `new Audio`, `decodeAudioData` and audio file names in `src/` or `index.html` |

### By hand, before shipping

In Chrome, Safari and Firefox, with `index.html` opened by double-click:

- No sound and no console warning before a key; sound after the first one.
- Each theme, jingle and effect is heard at the right moment, with no clipping or clicks, and effects are clear over the music.
- M silences and restores; the choice survives a reload.
- Switching tabs stops the game music, and returning gives no burst of notes.
- The boss fight holds 60 fps with sound on.
- Listen for any tune that sounds like one from an existing game; rewrite it if so.

## Out of scope

- Volume controls, separate music and effects switches, or a settings screen.
- Sounds not listed: enemy throws, boss hop, pause, menu clicks.
- Audio files, samples or recorded sound of any kind.
- Coins, power-ups, double jump, dash and the other gameplay in CH-5. CH-4 only plays `pickup` at checkpoints.
- Online scores, more than one level, mobile touch controls.
