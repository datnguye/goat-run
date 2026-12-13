const test = require('node:test');
const assert = require('node:assert');
const { Logic, play, run, place } = require('./helpers.js');

// A boss on its last hit point, with a shot about to reach it.
function aboutToWin(over) {
  const s = play(over);
  s.boss.active = true;
  s.boss.hp = 1;
  s.camera = s.level.arena.x;
  place(s, s.level.arena.x + 40, 440);
  s.shots.push({ x: s.boss.x - 5, y: s.boss.y + 100, vx: 700 });
  return s;
}

test('a win raises the best score', () => {
  const s = aboutToWin();
  s.score = 400;
  run(s, 1);
  assert.equal(s.status, 'won');
  assert.equal(s.best, 400 + Logic.TUNING.score.boss);
});

test('a loss raises the best score', () => {
  const s = play();
  s.lives = 1;
  s.score = 1300;
  place(s, 100, 700);
  run(s, 1);
  assert.equal(s.status, 'lost');
  assert.equal(s.best, 1300);
});

test('the best score is not raised mid-run', () => {
  const s = play();
  s.score = 800;
  run(s, 5);
  place(s, 100, 700); // loses a life, but the run goes on
  run(s, 1);
  assert.equal(s.status, 'playing');
  assert.equal(s.best, 0);
});

test('a worse run does not lower the best score, and a new game keeps it', () => {
  const s = play();
  s.best = 9100;
  s.lives = 1;
  s.score = 200;
  place(s, 100, 700);
  run(s, 1);
  assert.equal(s.best, 9100);
  run(s, 1, { start: true });
  assert.equal(s.score, 0);
  assert.equal(s.best, 9100);
});

test('the best score includes points scored later in the winning step', () => {
  const s = aboutToWin({ enemies: [{ kind: 'beetle', x: 3300, y: 440, range: 0 }] });
  s.enemies[0].hp = 1;
  s.shots.push({ x: 3290, y: 420, vx: 700 }); // handled after the winning shot
  run(s, 1);
  assert.equal(s.status, 'won');
  assert.equal(s.best, Logic.TUNING.score.boss + Logic.TUNING.score.beetle);
});
