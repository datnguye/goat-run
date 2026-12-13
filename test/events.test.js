const test = require('node:test');
const assert = require('node:assert');
const { play, run, place } = require('./helpers.js');

const count = (events, name) => events.filter((e) => e === name).length;

test('jump is raised once per take-off', () => {
  const s = play();
  assert.equal(count(run(s, 120, { jump: true }), 'jump'), 1);
  run(s, 1);
  assert.equal(count(run(s, 5, { jump: true }), 'jump'), 1);
});

test('hit is raised when a shot damages an enemy, but not when it hits rock', () => {
  const beetle = play({ enemies: [{ kind: 'beetle', x: 300, y: 440, range: 0 }] });
  const events = run(beetle, 40, { shoot: true });
  assert.equal(count(events, 'hit'), 2); // a beetle takes two
  const rock = play({ blocks: [{ x: 300, y: 380, w: 60, h: 60 }] });
  assert.equal(count(run(rock, 60, { shoot: true }), 'hit'), 0);
});

test('hit is raised when a shot damages the boss', () => {
  const s = play();
  place(s, 3100, 440);
  s.invuln = 1000;
  const events = run(s, 90, { shoot: true });
  assert.ok(s.boss.hp < s.boss.maxHp);
  assert.equal(count(events, 'hit'), s.boss.maxHp - s.boss.hp);
});

test('checkpoint is raised once per flag, not again after a lost life', () => {
  const s = play({ checkpoints: [300, 600] });
  place(s, 310, 440);
  assert.equal(count(run(s, 5), 'checkpoint'), 1);
  s.goat.y = 9999;
  assert.equal(count(run(s, 5), 'checkpoint'), 0);
  place(s, 610, 440);
  assert.equal(count(run(s, 5), 'checkpoint'), 1);
});
