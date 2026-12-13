const test = require('node:test');
const assert = require('node:assert');
const { play, run } = require('./helpers.js');

function kill(kind) {
  const s = play({ enemies: [{ kind, x: 420, y: 440, range: 0 }] });
  s.enemies[0].timer = 9999;
  run(s, 90, { shoot: true });
  assert.equal(s.enemies[0].hp, 0);
  return s;
}

test('a beetle scores 100, once', () => assert.equal(kill('beetle').score, 100));
test('a thistle scores 200, once', () => assert.equal(kill('thistle').score, 200));

test('a new game resets score, lives and enemies', () => {
  const s = kill('beetle');
  s.status = 'lost';
  s.lives = 0;
  run(s, 1, { start: true });
  assert.equal(s.status, 'playing');
  assert.equal(s.score, 0);
  assert.equal(s.lives, 3);
  assert.ok(s.enemies[0].hp > 0);
});
