const test = require('node:test');
const assert = require('node:assert');
const { play, run, place, feet } = require('./helpers.js');

const beetleAt = (x) => ({ kind: 'beetle', x, y: 440, range: 0 });
const seedOnGoat = (s) => s.hazards.push({ kind: 'seed', x: s.goat.x + 10, y: s.goat.y + 10, vx: 0, vy: 0, r: 10 });

test('touching an enemy costs one life', () => {
  const s = play({ enemies: [beetleAt(200)] });
  const events = run(s, 60, { right: true });
  assert.equal(s.lives, 2);
  assert.equal(events.filter((e) => e === 'lifeLost').length, 1);
});

test('an enemy shot costs one life', () => {
  const s = play();
  seedOnGoat(s);
  run(s, 1);
  assert.equal(s.lives, 2);
});

test('falling into a pit costs one life', () => {
  const s = play({ ground: [[0, 300], [420, 4000]] });
  place(s, 330, 440);
  run(s, 90);
  assert.equal(s.lives, 2);
  assert.equal(feet(s.goat), 440);
});

test('no harm for two seconds after losing a life, harm again after', () => {
  const s = play();
  seedOnGoat(s);
  run(s, 1);
  run(s, 100);
  seedOnGoat(s);
  run(s, 1);
  assert.equal(s.lives, 2);
  run(s, 30);
  s.hazards.length = 0;
  seedOnGoat(s);
  run(s, 1);
  assert.equal(s.lives, 1);
});

test('the goat returns at the last checkpoint and defeated enemies stay defeated', () => {
  const s = play({ checkpoints: [1000, 2000], enemies: [beetleAt(2600)] });
  s.enemies[0].hp = 0;
  s.score = 100;
  place(s, 1010, 440);
  run(s, 1);
  place(s, 1500, 440);
  run(s, 1);
  seedOnGoat(s);
  run(s, 1);
  assert.equal(s.goat.x, 1000);
  assert.ok(s.camera <= 1000 && s.camera + 960 > 1000, 'the goat is on screen');
  assert.equal(s.enemies[0].hp, 0);
  assert.equal(s.score, 100);
});

test('losing the third life loses the game', () => {
  const s = play();
  const events = [];
  for (let i = 0; i < 3; i++) {
    s.invuln = 0;
    seedOnGoat(s);
    events.push(...run(s, 1));
  }
  assert.equal(s.lives, 0);
  assert.equal(s.status, 'lost');
  assert.ok(events.includes('lost'));
});
