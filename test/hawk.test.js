// The scree hawk.
const test = require('node:test');
const assert = require('node:assert');
const { play, run, place, feet } = require('./helpers.js');

const hawk = (x = 500, range = 80) => ({ kind: 'hawk', x, y: 350, range });
const game = (over) => play({ fliers: [hawk()], ...over });
function until(s, mode, input) {
  for (let i = 0; i < 400 && s.enemies[0].mode !== mode; i++) run(s, 1, input);
  assert.equal(s.enemies[0].mode, mode);
}

test('a hawk patrols back and forth above a standing goat', () => {
  const s = game({ fliers: [hawk(900)] });
  place(s, 500, 440);
  const xs = [];
  for (let i = 0; i < 300; i++) {
    run(s, 1);
    xs.push(s.enemies[0].x);
    assert.ok(feet(s.enemies[0]) < s.goat.y);
  }
  assert.ok(Math.min(...xs) <= 822 && Math.max(...xs) >= 978);
  assert.ok(Math.min(...xs) >= 818 && Math.max(...xs) <= 982);
});

test('it stops to warn, then dives toward the goat and climbs back', () => {
  const s = game();
  place(s, 300, 440);
  until(s, 'warn');
  const x = s.enemies[0].x;
  run(s, 29);
  assert.equal(s.enemies[0].x, x);
  until(s, 'swoop');
  s.invuln = 9999;
  let low = 0, nearest = Infinity;
  for (let i = 0; i < 80; i++) {
    run(s, 1);
    const e = s.enemies[0];
    if (feet(e) > low) [low, nearest] = [feet(e), Math.abs(e.x + e.w / 2 - 322)];
  }
  assert.ok(low >= 420 && low < 440, `ground shot height, ${low}`);
  assert.ok(nearest < 20, `at the goat, ${nearest}`);
  assert.equal(s.enemies[0].mode, 'patrol');
  assert.equal(feet(s.enemies[0]), 350);
});

test('a swoop hurts a goat that stays, and moving clear escapes it', () => {
  const stays = game();
  place(stays, 300, 440);
  until(stays, 'swoop');
  run(stays, 80);
  assert.equal(stays.lives, 2);

  const moves = game();
  place(moves, 300, 440);
  until(moves, 'swoop');
  run(moves, 80, { left: true });
  assert.equal(moves.lives, 3);
});

test('one hit defeats it, for 300 and a combo step, also from a jump shot', () => {
  const s = game({ fliers: [hawk(500, 0)] });
  run(s, 8, { jump: true }); // shoot on the way up, at the hawk's height
  run(s, 40, { jump: true, shoot: true });
  assert.equal(s.enemies[0].hp, 0);
  assert.equal(s.score, 300);
  assert.equal(s.combo, 1);
});

test('a respawn sends survivors home; defeated hawks stay defeated', () => {
  const s = game({ fliers: [hawk(), hawk(800)] });
  s.enemies[1].hp = 0;
  place(s, 300, 440);
  for (let i = 0; i < 400 && s.lives === 3; i++) run(s, 1);
  assert.equal(s.lives, 2);
  const [a, b] = s.enemies;
  assert.deepEqual([a.x, feet(a), a.mode], [500, 350, 'patrol']);
  assert.equal(b.hp, 0);
});

test('fliers come after the ground enemies', () => {
  const s = game({ enemies: [{ kind: 'beetle', x: 900, y: 440 }] });
  assert.deepEqual(s.enemies.map((e) => e.kind), ['beetle', 'hawk']);
});
