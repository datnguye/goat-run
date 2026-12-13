const test = require('node:test');
const assert = require('node:assert');
const { play, run, place, feet } = require('./helpers.js');

test('the goat stops at walls', () => {
  const s = play({ blocks: [{ x: 300, y: 340, w: 60, h: 100 }] });
  run(s, 120, { right: true });
  assert.equal(s.goat.x + s.goat.w, 300);
});

test('the goat jumps up through a ledge and lands on it', () => {
  const s = play({ ledges: [{ x: 50, y: 340, w: 200 }] });
  run(s, 60, { jump: true });
  assert.equal(feet(s.goat), 340);
  assert.equal(s.goat.onGround, true);
});

test('a shot hits an enemy once and then vanishes', () => {
  const s = play({ enemies: [{ kind: 'thistle', x: 400, y: 440 }] });
  s.enemies[0].timer = 9999;
  const hp = s.enemies[0].hp;
  run(s, 1, { shoot: true });
  run(s, 40);
  assert.equal(s.enemies[0].hp, hp - 1);
  assert.equal(s.shots.length, 0);
});

test('holding shoot fires five shots a second in the direction faced', () => {
  const s = play();
  place(s, 500, 440);
  s.goat.facing = -1;
  let fired = 0;
  for (let i = 0; i < 60; i++) {
    run(s, 1, { shoot: true });
    fired += s.events.filter((e) => e === 'shot').length;
  }
  assert.equal(fired, 5);
  assert.ok(s.shots.every((b) => b.vx < 0));
});

test('shots stop at solid blocks', () => {
  const s = play({
    blocks: [{ x: 250, y: 380, w: 40, h: 60 }],
    enemies: [{ kind: 'thistle', x: 400, y: 440 }],
  });
  s.enemies[0].timer = 9999;
  const hp = s.enemies[0].hp;
  run(s, 1, { shoot: true });
  run(s, 40);
  assert.equal(s.enemies[0].hp, hp);
});
