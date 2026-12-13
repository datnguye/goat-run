// CH-7: raiders that charge in from the left and the right.
const test = require('node:test');
const assert = require('node:assert');
const { Logic, play, run, place, feet } = require('./helpers.js');
const Level = require('../src/level.js');

const { TUNING } = Logic;
const LEFT = -1, RIGHT = 1;
const ground = (over = {}) => ({ raids: [{ at: 1000, side: RIGHT }], ...over });

// Starts a run with the goat on the trigger and the camera where walking there puts it.
function trigger(over, x = 1000) {
  const s = play(over);
  place(s, x, 440);
  s.camera = x - TUNING.cameraLead;
  const events = run(s, 1);
  return { s, events };
}

// Runs until the raider of a triggered raid is there.
function spawned(over, x) {
  const { s } = trigger(over, x);
  run(s, TUNING.raidWarn);
  assert.equal(s.raiders.length, 1);
  return s;
}

test('a raid warns first, once, and names its side', () => {
  for (const side of [LEFT, RIGHT]) {
    const { s, events } = trigger({ raids: [{ at: 1000, side }] });
    assert.deepEqual(events.filter((e) => e === 'raid'), ['raid']);
    assert.equal(s.raidSide, side);
    assert.equal(s.raiders.length, 0);
    assert.ok(s.raids[0].warn > 0);
    run(s, TUNING.raidWarn - 1);
    assert.equal(s.raiders.length, 0, 'not before half a second');
    const later = run(s, 300);
    assert.ok(!later.includes('raid'), 'each raid happens once');
  }
  assert.equal(TUNING.raidWarn, 30);
});

test('a raider enters from its side, off screen and at least 200 px from the goat, charging across', () => {
  for (const side of [LEFT, RIGHT]) {
    const s = spawned({ raids: [{ at: 1000, side }] });
    const [r] = s.raiders;
    if (side === LEFT) assert.ok(r.x + r.w <= s.camera + 6 && r.x + r.w <= s.goat.x - 200);
    else assert.ok(r.x >= s.camera + TUNING.viewW - 6 && r.x >= s.goat.x + s.goat.w + 200);
    assert.equal(r.dir, -side);
    assert.equal(feet(r), 440);
    const x = r.x;
    s.invuln = 1000;
    run(s, 60);
    assert.ok(Math.abs(r.x - (x - side * TUNING.raiderSpeed)) < 1e-6);
  }
  assert.ok(TUNING.raiderSpeed > TUNING.run);
});

test('with the goat at the screen edge a raider still starts 200 px away', () => {
  const { s } = trigger({ raids: [{ at: 1000, side: LEFT }] });
  s.goat.x = s.camera;
  run(s, TUNING.raidWarn);
  assert.ok(s.raiders[0].x + s.raiders[0].w <= s.goat.x - 200 + 6);
});

test('a raider starts on solid ground, further out if the edge is over a pit or a block', () => {
  const over = { raids: [{ at: 1000, side: RIGHT }], ground: [[0, 1560], [1700, 4000]] };
  const s = spawned(over);
  assert.ok(s.raiders[0].x >= 1700);
  const blocked = spawned({ raids: [{ at: 1000, side: RIGHT }], blocks: [{ x: 1560, y: 380, w: 100, h: 60 }] });
  assert.ok(blocked.raiders[0].x >= 1660);
});

test('a raider hops a pit and a block and runs on', () => {
  const pit = spawned(ground({ ground: [[0, 1200], [1340, 4000]] }));
  const block = spawned(ground({ blocks: [{ x: 1250, y: 380, w: 160, h: 60 }] }));
  for (const s of [pit, block]) {
    s.invuln = 1000;
    s.goat.y -= 200;
    const [r] = s.raiders;
    let lowest = 0;
    for (let i = 0; i < 150 && r.x > 1000; i++) {
      run(s, 1);
      lowest = Math.max(lowest, feet(r));
      s.goat.y = 0;
      s.goat.vy = 0;
    }
    assert.ok(r.x <= 1000, `stopped at ${r.x}`);
    assert.ok(lowest <= 440, 'never fell');
  }
});

test('one shuriken defeats a raider for 100 points, counted in the combo', () => {
  const s = spawned(ground());
  const events = run(s, 40, { shoot: true });
  assert.equal(events.filter((e) => e === 'hit').length, 1);
  assert.equal(s.raiders.length, 0);
  assert.equal(s.score, 100);
  assert.equal(s.combo, 1);
});

test('a raider hurts on contact; safe time and the shield protect', () => {
  const hurt = (change) => {
    const s = spawned(ground());
    change(s);
    s.raiders[0].x = s.goat.x;
    run(s, 1);
    return s.lives;
  };
  assert.equal(hurt(() => {}), TUNING.lives - 1);
  assert.equal(hurt((s) => { s.invuln = 10; }), TUNING.lives);
  assert.equal(hurt((s) => { s.power.shield = 10; }), TUNING.lives);
});

test('a raider is gone once past the far side of the screen, or fallen', () => {
  for (const side of [LEFT, RIGHT]) {
    const s = spawned({ raids: [{ at: 1000, side }] });
    s.invuln = 1000;
    run(s, 60 * 6);
    assert.equal(s.raiders.length, 0);
  }
  const s = spawned(ground());
  s.raiders[0].y = 900; // below the ground
  run(s, 1);
  assert.equal(s.raiders.length, 0);
});

test('a lost life removes raiders and arms again only the raids ahead of the respawn point', () => {
  const s = play({ checkpoints: [1500], raids: [{ at: 1000, side: LEFT }, { at: 2000, side: RIGHT }] });
  for (const x of [1000, 1500, 2000]) {
    place(s, x, 440);
    s.camera = x - TUNING.cameraLead;
    s.invuln = 1000;
    run(s, 1);
  }
  run(s, TUNING.raidWarn);
  assert.ok(s.raiders.length > 0);
  s.goat.y = 9999;
  run(s, 1);
  assert.equal(s.raiders.length, 0);
  assert.deepEqual(s.raids.map((r) => [r.done, r.warn]), [[true, 0], [false, 0]]);
});

test('entering the boss arena removes raiders and pending warnings', () => {
  const s = spawned({ raids: [{ at: 2900, side: LEFT }, { at: 3000, side: RIGHT }] }, 2900);
  place(s, 3000, 440);
  run(s, 1);
  assert.ok(s.raids[1].warn > 0);
  place(s, 3100, 440);
  run(s, 1);
  assert.equal(s.raiders.length, 0);
  assert.ok(s.raids.every((r) => r.warn === 0));
});

test('the level raids from both sides, about 12, none near a spawn point or in the arena', () => {
  const left = Level.raids.filter((r) => r.side === LEFT).length;
  assert.equal(left, Level.raids.length - left);
  assert.ok(Level.raids.length >= 10 && Level.raids.length <= 14);
  for (const { at } of Level.raids) {
    assert.ok(at < Level.arena.x, `${at}`);
    for (const x of [Level.spawn.x, ...Level.checkpoints]) assert.ok(at < x || at > x + 400, `${at} is after ${x}`);
  }
});

test('the first raid from each side has no other enemy ahead on screen and open ground on its way in', () => {
  for (const side of [LEFT, RIGHT]) {
    const { at } = Level.raids.find((r) => r.side === side);
    // From the edge the raider enters at to the goat.
    const from = side === LEFT ? at - TUNING.cameraLead : at;
    const to = side === LEFT ? at + 44 : at - TUNING.cameraLead + TUNING.viewW;
    assert.ok(Level.ground.some(([a, b]) => a <= from && b >= to), `${at}: ground`);
    assert.ok(!Level.blocks.some((b) => b.x < to && b.x + b.w > from), `${at}: open`);
    const edge = at - TUNING.cameraLead + TUNING.viewW;
    for (const e of [...Level.enemies, ...Level.fliers]) {
      const range = e.range || 0;
      assert.ok(e.x + range + 70 < at || e.x - range >= edge, `${at}: ${e.kind} at ${e.x}`);
    }
  }
});

test('every raider in the level reaches the goat side of its trigger without falling', () => {
  for (const [i, raid] of Level.raids.entries()) {
    const s = Logic.createGame(Level);
    Logic.step(s, { start: true });
    s.enemies = [];
    s.raids.forEach((r, j) => { r.done = j !== i; });
    place(s, raid.at, 440);
    s.camera = raid.at - TUNING.cameraLead;
    s.invuln = 10000;
    let reached = false;
    for (let n = 0; n < 240 && !reached; n++) {
      // The goat is held on the trigger, whatever is under it.
      place(s, raid.at, 440);
      run(s, 1);
      const [r] = s.raiders;
      if (!r) continue;
      assert.ok(feet(r) <= 440, `raid at ${raid.at} fell at ${r.x}`);
      reached = raid.side === LEFT ? r.x + r.w >= raid.at : r.x <= raid.at + 44;
    }
    assert.ok(reached, `raid at ${raid.at}`);
  }
});
