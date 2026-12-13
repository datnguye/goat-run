// Coins and the combo multiplier.
const test = require('node:test');
const assert = require('node:assert');
const { Logic, play, run, place } = require('./helpers.js');

const goatCoin = [122, 414]; // on the goat at the spawn point
const row = (n) => Array.from({ length: n }, () => goatCoin);
const seedOnGoat = (s) => s.hazards.push({ kind: 'seed', x: s.goat.x + 10, y: s.goat.y + 10, vx: 0, vy: 0, r: 10 });

test('a coin is collected once and scores 50', () => {
  const s = play({ coins: [goatCoin] });
  assert.deepEqual(run(s, 30).filter((e) => e === 'coin'), ['coin']);
  assert.equal(s.score, 50);
  assert.equal(s.coins[0].taken, true);
});

test('collected coins stay collected after a respawn and come back in a new game', () => {
  const s = play({ coins: [goatCoin] });
  run(s, 1);
  seedOnGoat(s);
  run(s, 1);
  run(s, 1);
  assert.equal(s.lives, 2);
  assert.equal(s.score, 50);
  s.status = 'lost';
  run(s, 1, { start: true });
  assert.equal(s.coins[0].taken, false);
});

test('the multiplier rises at the 5th, 10th and 15th item and stops at 4', () => {
  assert.deepEqual([1, 4, 5, 9, 10, 14, 15, 40].map(Logic.multiplier), [1, 1, 2, 2, 3, 3, 4, 4]);
  const s = play({ coins: row(16) });
  run(s, 1);
  assert.equal(s.combo, 16);
  assert.equal(s.score, 50 * (4 * 1 + 5 * 2 + 5 * 3 + 2 * 4));
});

test('a defeated enemy adds to the combo and is multiplied', () => {
  const s = play({ enemies: [{ kind: 'beetle', x: 420, y: 440, range: 0 }] });
  s.combo = 4;
  s.comboTime = 180;
  s.enemies[0].hp = 1;
  run(s, 40, { shoot: true });
  assert.equal(s.combo, 5);
  assert.equal(s.score, 200);
});

test('the combo ends 3 seconds after the last item, and pause stops the clock', () => {
  const s = play({ coins: [goatCoin] });
  run(s, 1);
  run(s, 1, { pause: true });
  run(s, 600);
  run(s, 1, { pause: true });
  run(s, 179);
  assert.equal(s.combo, 1);
  run(s, 1);
  assert.equal(s.combo, 0);
});

test('a lost life ends the combo', () => {
  const s = play({ coins: row(6) });
  run(s, 1);
  seedOnGoat(s);
  run(s, 1);
  assert.equal(s.combo, 0);
  assert.equal(s.comboTime, 0);
});

test('the boss bonus is never multiplied', () => {
  const s = play();
  s.combo = 20;
  s.comboTime = 180;
  s.boss.active = true;
  s.boss.hp = 1;
  s.camera = s.level.arena.x;
  place(s, s.level.arena.x + 40, 440);
  s.shots.push({ x: s.boss.x - 5, y: s.boss.y + 100, vx: 700 });
  run(s, 1);
  assert.equal(s.status, 'won');
  assert.equal(s.score, 5000);
});
