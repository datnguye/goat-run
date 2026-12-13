// Double jump and dash.
const test = require('node:test');
const assert = require('node:assert');
const Input = require('../src/input.js');
const { play, run, place, feet } = require('./helpers.js');

// One frame with jump released, then a fresh press.
function press(s, input = { jump: true }) {
  run(s, 1);
  return run(s, 1, input);
}

function highest(s, frames, input) {
  let top = feet(s.goat);
  for (let i = 0; i < frames; i++) {
    run(s, 1, input);
    top = Math.min(top, feet(s.goat));
  }
  return 440 - top;
}

test('a fresh press in mid-air jumps again, once per airtime', () => {
  const s = play();
  run(s, 20, { jump: true });
  const events = press(s);
  assert.ok(events.includes('airJump'));
  assert.ok(s.goat.vy < -500, `rising again, vy ${s.goat.vy}`);
  run(s, 10, { jump: true });
  const vy = s.goat.vy;
  assert.ok(!press(s).includes('airJump'), 'no third jump');
  assert.ok(s.goat.vy > vy);
});

test('landing gives the air jump back', () => {
  const s = play();
  run(s, 1, { jump: true });
  press(s);
  run(s, 120);
  assert.equal(s.goat.onGround, true);
  run(s, 1, { jump: true });
  assert.ok(press(s).includes('airJump'));
});

test('the air jump is there after walking off an edge', () => {
  const s = play({ ground: [[0, 300], [900, 4000]] });
  place(s, 290, 440);
  run(s, 6, { right: true });
  assert.equal(s.goat.onGround, false);
  assert.ok(run(s, 1, { jump: true }).includes('airJump'));
  assert.ok(s.goat.vy < -500);
});

test('holding jump does not use the air jump', () => {
  const s = play();
  const events = run(s, 120, { jump: true });
  assert.ok(!events.includes('airJump'));
  assert.equal(s.goat.onGround, true);
});

test('the air jump is a little weaker, and releasing early shortens it', () => {
  const twice = (hold) => {
    const s = play();
    run(s, 1, { jump: true });
    run(s, 60);
    run(s, 1, { jump: true }); // a ground jump again, then wait for the top
    run(s, 22, { jump: true });
    run(s, 1);
    const from = 440 - feet(s.goat);
    run(s, 1, { jump: true });
    return highest(s, 60, { jump: hold }) - from;
  };
  assert.ok(twice(true) > 80 && twice(true) < 115, `full ${twice(true)}`);
  assert.ok(twice(false) < twice(true) * 0.5, `short ${twice(false)}`);
});

test('a dash is a flat burst of about 115 px the way the goat faces', () => {
  for (const facing of [1, -1]) {
    const s = play();
    place(s, 1000, 440);
    s.goat.facing = facing;
    assert.ok(run(s, 1, { dash: true }).includes('dash'));
    run(s, 9);
    const moved = (s.goat.x - 1000) * facing;
    assert.ok(moved > 110 && moved < 120, `moved ${moved}`);
    run(s, 5);
    assert.equal((s.goat.x - 1000) * facing, moved, 'then it stops');
  }
});

test('a dash does not fall, even off an edge', () => {
  const s = play({ ground: [[0, 300], [900, 4000]] });
  place(s, 280, 440);
  run(s, 10, { dash: true });
  assert.equal(feet(s.goat), 440);
  assert.equal(s.goat.onGround, false);
  run(s, 3);
  assert.ok(feet(s.goat) > 440);
});

test('a wall stops a dash', () => {
  const s = play({ blocks: [{ x: 300, y: 340, w: 60, h: 100 }] });
  place(s, 230, 440);
  run(s, 10, { dash: true });
  assert.equal(s.goat.x + s.goat.w, 300);
});

test('one dash per airtime, given back on landing', () => {
  const s = play();
  run(s, 1, { jump: true });
  run(s, 1);
  s.goat.y -= 2000; // stay airborne past the cooldown
  assert.ok(run(s, 1, { dash: true }).includes('dash'));
  run(s, 46);
  assert.ok(!run(s, 1, { dash: true }).includes('dash'));
  run(s, 200);
  assert.equal(s.goat.onGround, true);
  assert.ok(run(s, 1, { dash: true }).includes('dash'));
});

test('a dash on the ground waits for a 45 frame cooldown', () => {
  const s = play();
  run(s, 1, { dash: true });
  run(s, 43);
  assert.ok(!run(s, 1, { dash: true }).includes('dash'));
  assert.ok(run(s, 1, { dash: true }).includes('dash'));
});

test('a jump press ends the dash and jumps, if a jump is left', () => {
  const s = play();
  run(s, 1, { dash: true });
  run(s, 2);
  run(s, 1, { jump: true });
  assert.ok(s.goat.vy < -600);
  const x = s.goat.x;
  run(s, 3, { jump: true });
  assert.equal(s.goat.x, x, 'the burst is over');

  // With no jump left the dash carries on.
  s.goat.airJump = false;
  s.goat.dashReady = true;
  s.goat.dashWait = 0;
  run(s, 1, { dash: true });
  press(s);
  assert.ok(s.goat.dash > 0);
  assert.equal(s.goat.vy, 0);
});

test('a dash gives no protection, and shooting still works', () => {
  const s = play({ enemies: [{ kind: 'beetle', x: 200, y: 440, range: 0 }] });
  assert.ok(run(s, 1, { dash: true, shoot: true }).includes('shot'));
  run(s, 9);
  assert.equal(s.lives, 2);
});

test('Shift and K dash, once per press', () => {
  for (const code of ['ShiftLeft', 'ShiftRight', 'KeyK']) {
    const i = Input.createInput();
    assert.equal(i.keyDown(code), true, code);
    assert.equal(i.read().dash, true, code);
    i.keyDown(code, true);
    assert.equal(i.read().dash, false, `${code} held`);
  }
});

test('dash and jump pressed together jump, and the dash is kept', () => {
  const s = play();
  const events = run(s, 1, { jump: true, dash: true });
  assert.ok(s.goat.vy < 0);
  assert.ok(!events.includes('dash'));
  assert.ok(run(s, 1, { jump: true, dash: true }).includes('dash'), 'still ready');
});
