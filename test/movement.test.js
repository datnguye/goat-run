const test = require('node:test');
const assert = require('node:assert');
const { play, run, feet } = require('./helpers.js');

test('the goat runs both ways and faces where it runs', () => {
  const s = play();
  run(s, 30, { right: true });
  assert.ok(s.goat.x > 180);
  assert.equal(s.goat.facing, 1);
  const x = s.goat.x;
  run(s, 10, { left: true });
  assert.ok(s.goat.x < x);
  assert.equal(s.goat.facing, -1);
});

test('gravity brings a goat in the air down to the ground', () => {
  const s = play();
  s.goat.y = 100;
  run(s, 90);
  assert.equal(feet(s.goat), 440);
  assert.equal(s.goat.onGround, true);
});

function apex(state, holdFrames) {
  let top = feet(state.goat);
  for (let i = 0; i < 60; i++) {
    run(state, 1, { jump: i < holdFrames });
    top = Math.min(top, feet(state.goat));
  }
  return 440 - top;
}

test('releasing jump early gives a shorter hop', () => {
  const full = apex(play(), 60);
  const short = apex(play(), 3);
  assert.ok(full > 100, `full jump ${full}`);
  assert.ok(short < full * 0.7, `short hop ${short} of ${full}`);
});

test('the goat jumps from the ground and once in mid-air, only on a fresh press', () => {
  const s = play();
  run(s, 10, { jump: true });
  run(s, 1);
  run(s, 1, { jump: true });
  assert.ok(s.goat.vy < 0, 'one jump in mid-air');
  run(s, 10, { jump: true });
  run(s, 1);
  const vy = s.goat.vy;
  run(s, 1, { jump: true });
  assert.ok(s.goat.vy > vy, 'no third jump');
  run(s, 90, { jump: true });
  assert.equal(s.goat.onGround, true, 'holding jump does not bounce');
  assert.equal(feet(s.goat), 440);
});

test('the camera follows forward and never scrolls back', () => {
  const s = play();
  run(s, 200, { right: true });
  const cam = s.camera;
  assert.ok(cam > 0);
  run(s, 600, { left: true });
  assert.equal(s.camera, cam);
  assert.equal(s.goat.x, cam, 'the goat cannot leave the left edge');
});
