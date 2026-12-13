// CH-7: the run time and the result text.
const test = require('node:test');
const assert = require('node:assert');
const { Logic, play, run } = require('./helpers.js');

test('time counts only while playing, across respawns, and stops at the end', () => {
  const s = Logic.createGame(play().level);
  run(s, 60);
  assert.equal(s.frames, 0, 'not on the title');
  Logic.step(s, { start: true });
  run(s, 120);
  assert.equal(s.frames, 120);
  Logic.step(s, { pause: true });
  run(s, 60);
  Logic.step(s, { pause: true });
  assert.equal(s.frames, 120, 'not while paused');
  s.goat.y = 9999;
  run(s, 1);
  assert.equal(s.lives, 2);
  assert.equal(s.frames, 121, 'kept across a respawn');
  for (const status of ['lost', 'won']) {
    s.status = status;
    run(s, 60);
    assert.equal(s.frames, 121, status);
  }
  Logic.step(s, { start: true });
  assert.equal(s.frames, 0);
});

test('the frame that ends the run is counted', () => {
  const s = play();
  s.lives = 1;
  s.goat.y = 9999;
  run(s, 30);
  assert.equal(s.status, 'lost');
  assert.equal(s.frames, 1);
});

test('time is minutes and seconds, seconds rounded down', () => {
  const at = (seconds) => Logic.formatTime(seconds * 60);
  assert.equal(at(0), '0:00');
  assert.equal(at(59), '0:59');
  assert.equal(at(59.99), '0:59');
  assert.equal(at(60), '1:00');
  assert.equal(at(605), '10:05');
});

test('the result text for a win and a loss', () => {
  assert.equal(Logic.resultText({ status: 'won', frames: 154 * 60, score: 12350 }),
    'Goat Run: I reached the summit! Time 2:34, score 12,350.');
  assert.equal(Logic.resultText({ status: 'lost', frames: 72 * 60, score: 3200 }),
    'Goat Run: out of lives. Time 1:12, score 3,200.');
});
