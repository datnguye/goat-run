const test = require('node:test');
const assert = require('node:assert');
const Level = require('../src/level.js');
const { play, run, feet } = require('./helpers.js');

function jumpReach() {
  const s = play();
  const x = s.goat.x;
  let height = 0;
  run(s, 1, { right: true, jump: true });
  while (!s.goat.onGround) {
    run(s, 1, { right: true, jump: true });
    height = Math.max(height, 440 - feet(s.goat));
  }
  return { height, length: s.goat.x - x };
}

const onGround = (x0, x1) => Level.ground.some(([a, b]) => x0 >= a && x1 <= b);
const pits = Level.ground.slice(1).map(([a], i) => [Level.ground[i][1], a]);
const spawnPoints = [Level.spawn.x, ...Level.checkpoints];

test('the level is about 15 screens with the boss arena at the end', () => {
  assert.ok(Level.width >= 14 * 960 && Level.width <= 16 * 960);
  assert.equal(Level.arena.x + Level.arena.w, Level.width);
  assert.ok(onGround(Level.arena.x, Level.width));
});

test('every pit is narrower than the longest jump', () => {
  assert.ok(pits.length >= 5);
  for (const [a, b] of pits) assert.ok(b - a < jumpReach().length - 20, `pit at ${a}`);
});

test('every ledge and block is within jump height', () => {
  const { height } = jumpReach();
  for (const l of Level.ledges) {
    const from = Level.ledges.filter((o) => o.y > l.y && o.x < l.x + l.w + 100 && o.x + o.w > l.x - 100);
    const below = Math.min(440, ...from.map((o) => o.y));
    assert.ok(below - l.y < height, `ledge at ${l.x}`);
  }
  for (const b of Level.blocks) assert.ok(440 - b.y < height, `block at ${b.x}`);
});

test('four checkpoints on solid ground, the last at the arena door', () => {
  assert.equal(Level.checkpoints.length, 4);
  for (const x of Level.checkpoints) assert.ok(onGround(x, x + 44), `checkpoint ${x}`);
  const door = Level.checkpoints[3];
  assert.ok(door < Level.arena.x && Level.arena.x - door <= 150);
});

test('no pit or enemy is close enough to a spawn point to strike during the safe time', () => {
  for (const x of spawnPoints) {
    for (const [a] of pits) assert.ok(a < x || a - x > 480, `pit ${a} near ${x}`);
    for (const e of Level.enemies) {
      const range = e.range || 0;
      assert.ok(e.x + range < x - 300 || e.x - range > x + 400, `enemy ${e.x} near ${x}`);
    }
  }
});

test('both enemy kinds stand on something solid and beetles stay on it', () => {
  assert.deepEqual([...new Set(Level.enemies.map((e) => e.kind))].sort(), ['beetle', 'thistle']);
  for (const e of Level.enemies) {
    const r = e.range || 0;
    const x0 = e.x - r, x1 = e.x + r + 52;
    const solid = e.y === 440
      ? onGround(x0, x1)
      : Level.ledges.some((l) => l.y === e.y && x0 >= l.x && x1 <= l.x + l.w);
    assert.ok(solid, `${e.kind} at ${e.x}`);
    if (e.y === 440) {
      assert.ok(!Level.blocks.some((b) => x0 < b.x + b.w && x1 > b.x), `${e.kind} at ${e.x} in a block`);
    }
  }
});

// Coins and power-ups as boxes, the sizes the game gives them.
const items = () => {
  const s = require('../src/logic.js').createGame(Level);
  return [...s.coins, ...s.powerups];
};
// The highest a goat's head gets above where it stands, with both jumps.
function doubleReach() {
  const s = play();
  let top = s.goat.y;
  const go = (n, input) => {
    for (let i = 0; i < n; i++) {
      run(s, 1, input);
      top = Math.min(top, s.goat.y);
    }
  };
  go(22, { jump: true });
  go(1, {});
  go(40, { jump: true });
  return 440 - top;
}

test('coins and power-ups are reachable and not inside solids', () => {
  const reach = doubleReach();
  const solid = [...Level.ground.map(([a, b]) => ({ x: a, y: 440, w: b - a, h: 400 })), ...Level.blocks];
  const supports = [...solid, ...Level.ledges];
  assert.ok(Level.coins.length >= 40);
  for (const i of items()) {
    const where = `at ${i.x},${i.y}`;
    assert.ok(!solid.some((b) => i.x < b.x + b.w && i.x + i.w > b.x && i.y < b.y + b.h && i.y + i.h > b.y), where);
    assert.ok(supports.some((b) => i.x < b.x + b.w + 100 && i.x + i.w > b.x - 100
      && i.y + i.h > b.y - reach && i.y < b.y), where);
  }
});

test('some coin rows need more than a single jump', () => {
  const top = 440 - jumpReach().height - 52; // the head at the top of one jump from the ground
  const high = items().filter((i) => i.y + i.h < top && !Level.ledges.concat(Level.blocks)
    .some((b) => i.x < b.x + b.w + 150 && i.x + i.w > b.x - 150));
  assert.ok(high.length >= 8);
});

test('two of each power-up, and no spread shot lasts into the arena', () => {
  const { TUNING } = require('../src/logic.js');
  assert.deepEqual(Level.powerups.map((p) => p.kind).sort(), ['shield', 'shield', 'spread', 'spread']);
  for (const p of Level.powerups.filter((p) => p.kind === 'spread')) {
    assert.ok(Level.arena.x - p.x > (TUNING.spreadFrames / 60) * TUNING.run, `spread at ${p.x}`);
  }
});

test('the middle checkpoint is within 10% of halfway, and the list is sorted', () => {
  assert.ok(Math.abs(Level.checkpoints[1] - Level.width / 2) < Level.width * 0.1);
  assert.deepEqual(Level.checkpoints, [...Level.checkpoints].sort((a, b) => a - b));
});

test('about six hawks, at a height a jump shot hits', () => {
  assert.ok(Level.fliers.length >= 5 && Level.fliers.length <= 7);
  const { height } = jumpReach();
  for (const f of Level.fliers) {
    assert.equal(f.kind, 'hawk');
    assert.ok(f.y < 440 - 52, 'above a standing goat');
    assert.ok(f.y > 440 - 30 - height, 'a jump shot reaches it');
  }
});

test('no hawk strikes a goat waiting at a spawn point', () => {
  const Logic = require('../src/logic.js');
  for (const x of spawnPoints) {
    const s = Logic.createGame({ ...Level, enemies: [] });
    Logic.step(s, { start: true });
    s.goat.x = x;
    s.camera = Math.max(0, x - Logic.TUNING.cameraLead);
    for (let i = 0; i < 900; i++) Logic.step(s, {});
    assert.equal(s.lives, 3, `spawn ${x}`);
    assert.ok(s.enemies.every((e) => e.mode === 'patrol'), `spawn ${x}`);
  }
});

test('the first hawk is met alone', () => {
  const x = Math.min(...Level.fliers.map((f) => f.x));
  for (const e of Level.enemies) assert.ok(Math.abs(e.x - x) > 450, `enemy at ${e.x}`);
});

test('no coin or power-up sits on top of a thistle', () => {
  const s = require('../src/logic.js').createGame(Level);
  for (const t of s.enemies.filter((e) => e.kind === 'thistle')) {
    for (const i of items()) {
      assert.ok(!(i.x < t.x + t.w && i.x + i.w > t.x && i.y < t.y + t.h && i.y + i.h > t.y), `${i.x},${i.y}`);
    }
  }
});

test('no hawk patrols over a block, where it would strike a goat standing on it', () => {
  for (const f of Level.fliers) {
    for (const b of Level.blocks) {
      assert.ok(f.x + f.range + 66 <= b.x || f.x - f.range >= b.x + b.w, `hawk ${f.x} over block ${b.x}`);
    }
  }
});
