const test = require('node:test');
const assert = require('node:assert');
const { Logic, makeLevel, play, run } = require('./helpers.js');

test('the title waits for Enter', () => {
  const s = Logic.createGame(makeLevel());
  run(s, 30, { right: true });
  assert.equal(s.status, 'title');
  assert.equal(s.goat.x, 100);
  run(s, 1, { start: true });
  assert.equal(s.status, 'playing');
});

test('nothing moves while paused, and pause resumes', () => {
  const s = play({ enemies: [{ kind: 'beetle', x: 600, y: 440, range: 100 }] });
  run(s, 1, { pause: true });
  assert.equal(s.status, 'paused');
  const before = JSON.stringify({ ...s, events: [] });
  run(s, 60, { right: true, shoot: true, jump: true, start: true });
  assert.equal(JSON.stringify({ ...s, events: [] }), before);
  assert.deepEqual(run(s, 1, { pause: true }), ['resumed']);
  assert.equal(s.status, 'playing');
});

test('pause() only pauses a game in play', () => {
  const s = Logic.createGame(makeLevel());
  Logic.pause(s);
  assert.equal(s.status, 'title');
  run(s, 1, { start: true });
  Logic.pause(s);
  assert.equal(s.status, 'paused');
});

test('Enter after winning starts a fresh game', () => {
  const s = play();
  s.status = 'won';
  s.score = 900;
  run(s, 1, { start: true });
  assert.equal(s.status, 'playing');
  assert.equal(s.score, 0);
});

test('the loop runs fixed 1/60 s steps at any refresh rate and caps a stall', () => {
  const count = (hz) => {
    let acc = 0, steps = 0;
    for (let i = 0; i < hz; i++) {
      const r = Logic.advance(acc, 1 / hz);
      acc = r.acc;
      steps += r.steps;
    }
    return steps;
  };
  assert.ok(Math.abs(count(60) - 60) <= 1);
  assert.ok(Math.abs(count(120) - 60) <= 1);
  assert.equal(Logic.advance(0, 5).steps, 6);
});
