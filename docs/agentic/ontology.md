# Goat Run: ontology

One word per idea. Use the Term in the UI and the docs, the Identifier in code. What each does is in [[spec]].

| Term | Identifier in code | Meaning |
|---|---|---|
| Ninja goat | `goat` | The hero: a cute goat's head, big for its small human-shaped body |
| Hurt | `goatHurt`, `hurtFrames` | The picture of the hero just after a lost life and on the lost screen |
| Shuriken | `shots` | The spinning star the hero throws |
| Throw | `shoot` (action), `shot` (event) | Send a shuriken. Say "throw", never "shoot", on screen and aloud |
| Jump | `jump` | Leave the ground; higher while held |
| Double jump | `airJump` | The one extra jump in mid-air |
| Dash | `dash` | A short flat burst forward |
| Pause, Resume | `pause`, `resumed` | Stop the game and carry on |
| Start | `start`, `started` | Begin a run from the title, won or lost screen |
| Run | `status`, `createGame` | One game from start to won or lost |
| Life | `lives` | One of 3 tries |
| Safe time | `invuln` | The 2 seconds after a respawn when nothing but a pit harms |
| Checkpoint | `checkpoints`, `checkpoint` | A flag where the hero returns after a lost life |
| Level | `level` | The one mountain climb |
| Pit | gaps in `ground` | A drop that costs a life |
| Block | `blocks` | A solid stone step |
| Ledge | `ledges` | A thin platform that can be jumped up through |
| Bramble beetle | `beetle` | The walking enemy |
| Spitter thistle | `thistle` | The enemy that stays put and lobs seeds |
| Seed | `seed` | What a thistle lobs |
| Scree hawk | `hawk`, `fliers` | The flying enemy |
| Swoop | `swoop` | A hawk's dive at the hero |
| Raider | `raider`, `raiders` | A red beetle that charges in from a screen edge |
| Raid | `raids`, `raid` | A point in the level that sends one raider from one side |
| Warning mark | `warning`, `warn` | The blinking mark on the edge a raider will come from |
| Grumblecrag | `boss` | The rock golem at the summit |
| Boss arena | `arena`, `bossArena` | The locked last screen |
| Rock | `rock` | What Grumblecrag throws |
| Volley | `volleyEvery`, `volleySpread` | Three rocks thrown at once, with gaps |
| Shockwave | `wave` | The low wave along the ground after a hop in phase two |
| Phase two | `phaseTwo`, `bossPhase` | The boss below half health |
| Coin | `coins` | A pickup worth points |
| Combo | `combo`, `multiplier` | Coins and defeats close together, which multiply points |
| Power-up | `powerups`, `power` | A pickup with a timed boost |
| Triple star | `spread` | The power-up that throws three shurikens |
| Shield | `shield` | The power-up that stops all harm except a pit |
| Score | `score` | Points this run |
| Best score | `best`, `best-score` | The highest score saved in this browser |
| Run time | `frames`, `formatTime` | Time spent playing in this run |
| Share result | `share`, `resultText` | Copying a line with the time and score |
| HUD | `hud` | Lives, score, timers and boss health over the picture |
| Tab icon | `rel="icon"` | The picture of the hero's head on the browser tab |
| Summit reached! | `won` | The screen after winning |
| Out of lives | `lost` | The screen after the last life |
| Event | `events` | What happened in one step, for sound and announcements |
| Theme | `THEMES`, `themeFor` | A piece of music, looping or a jingle |
| Jingle | `win`, `lose` | The short tune when a run ends |
| Effect | `EFFECTS`, `EFFECT` | A short sound for an event |
| Sound on / off | `mute`, `muted` | All music and effects, on or off |
| Touch mode | `state.touch` | Playing with on-screen buttons |
| Rotate hint | `hint` | "Rotate for a bigger picture", held upright |
| Full screen | `goFull`, `mayFullscreen` | The page filling a phone or tablet screen |
