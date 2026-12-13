# Raids

From [[20261213-0007-ninja-goat-shurikens-and-share]]. Raiders are set off by the `raids` list in `src/level.js`.

- The first raid from each side has little room to move: no other enemy ahead on screen, and no pit or block on the raider's way in. Only one or two spots in the level fit, so moving an enemy, block or pit near x 2620 or 4200 means checking `test/raids.test.js`.
- A trigger passed by more than 100 px in one step is silently used up. Running never does that; only tests that place the goat far along do.
- Raiders live in `state.raiders`, apart from `state.enemies`: they are removed, not sent home.
