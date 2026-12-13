# Sound: how to play one

From [[20261213-0004-chiptune-soundtrack-and-effects]].

- Effects are data in `src/music.js` (`EFFECTS`). `src/main.js` maps game events to them in `EFFECT`: to give a new event a sound, add one line there.
- Coins, power-ups and checkpoint flags play `pickup`; the mid-air jump plays `jump`. The other CH-5 events (`dash`, `shieldDown`, `bossPhase`) are silent.
- Win and lose are jingles, not effects. The music picks them from the game state (`themeFor`), so no event plays them.
