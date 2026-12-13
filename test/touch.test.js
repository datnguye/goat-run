const test = require('node:test');
const assert = require('node:assert');
const Input = require('../src/input.js');
const Touch = () => require('../src/touch.js');

const setup = () => {
  const input = Input.createInput();
  return { input, pointers: Touch().createPointers(input) };
};
const on = (actions) => Object.keys(actions).filter((a) => actions[a]).sort();

test('each button gives its action; movement, jump and shoot hold', () => {
  for (const name of ['left', 'right', 'jump', 'shoot']) {
    const { input, pointers } = setup();
    pointers.down(1, name);
    assert.deepEqual([on(input.read()), on(input.read())], [[name], [name]]);
    pointers.up(1);
    assert.deepEqual(on(input.read()), []);
  }
});

test('dash, pause, start and mute fire once per press', () => {
  for (const name of ['pause', 'start', 'mute']) {
    const { input } = setup();
    input.press('click', name);
    assert.equal(input.read()[name], true);
    assert.equal(input.read()[name], false, name);
  }
  // Dash is pressed by touching it, never by sliding onto it.
  const pressed = [];
  const pointers = Touch().createPointers({ press: (id, a) => pressed.push(a), release() {} });
  pointers.down(1, 'dash');
  pointers.move(1, 'dash');
  pointers.down(2, 'jump');
  pointers.move(2, 'dash');
  assert.deepEqual(pressed, ['dash', 'jump']);
});

test('three fingers run, jump and shoot together; lifting one leaves the others', () => {
  const { input, pointers } = setup();
  pointers.down(1, 'right');
  pointers.down(2, 'jump');
  pointers.down(3, 'shoot');
  assert.deepEqual(on(input.read()), ['jump', 'right', 'shoot']);
  assert.deepEqual([...pointers.held()].sort(), ['jump', 'right', 'shoot']);
  pointers.up(2);
  assert.deepEqual(on(input.read()), ['right', 'shoot']);
});

test('sliding swaps direction, sliding off and clear() release, a quick tap is not lost', () => {
  const { input, pointers } = setup();
  pointers.down(1, 'left');
  input.read();
  pointers.move(1, 'right');
  input.read(); // the swap frame may still report the tap
  assert.deepEqual(on(input.read()), ['right']);
  pointers.move(1, null);
  assert.deepEqual(on(input.read()), []);
  pointers.move(1, 'left'); // and back on without lifting
  assert.deepEqual(on(input.read()), ['left']);
  pointers.clear();
  assert.deepEqual(on(input.read()), []);
  pointers.move(1, 'right'); // a forgotten finger presses nothing
  assert.deepEqual(on(input.read()), []);
  pointers.down(2, 'jump');
  pointers.up(2);
  assert.deepEqual([on(input.read()), on(input.read())], [['jump'], []]);
  pointers.down(3, 'shoot');
  input.clear();
  assert.deepEqual(on(input.read()), []);
});

test('a finger that did not start on a button presses nothing', () => {
  const { input, pointers } = setup();
  pointers.down(1, null);
  pointers.move(1, 'right');
  assert.deepEqual(on(input.read()), []);
});

test('releasing a key or a finger does not release what the other still holds', () => {
  for (const lift of ['key', 'finger']) {
    const { input, pointers } = setup();
    input.keyDown('ArrowRight');
    pointers.down(1, 'right');
    if (lift === 'key') input.keyUp('ArrowRight');
    else pointers.up(1);
    input.read();
    assert.equal(input.read().right, true, lift);
  }
});

const SIZES = [[568, 320], [667, 375], [844, 390], [932, 430], [1024, 768], [320, 568], [390, 844]];
const GROUND = 147 / 180;
const apart = ([ax, ay, aw, ah], [bx, by, bw, bh]) => ax + aw <= bx || bx + bw <= ax || ay + ah <= by || by + bh <= ay;
const inside = ([x, y, w, h], W, H) => x >= 0 && y >= 0 && x + w <= W + 0.01 && y + h <= H + 0.01;

test('layout: picture and buttons fit every phone size', () => {
  for (const [W, H] of SIZES) {
    const { pic, hint, ...buttons } = Touch().layout(W, H);
    const where = `${W}x${H}`;
    assert.ok(Math.abs(pic[2] / pic[3] - 16 / 9) < 0.01, where);
    assert.ok(inside(pic, W, H), where);
    assert.ok(pic[2] >= W - 0.01 || pic[3] >= H - 0.01, `${where}: as large as fits`);
    assert.deepEqual(Object.keys(buttons).sort(), ['dash', 'jump', 'left', 'mute', 'pause', 'right', 'shoot']);
    const all = Object.entries(buttons);
    all.forEach(([name, r], i) => {
      assert.ok(inside(r, W, H) && r[2] >= 48 && r[3] >= 48, `${where} ${name} ${r}`);
      for (const [other, s] of all.slice(i + 1)) assert.ok(apart(r, s), `${where} ${name}/${other}`);
    });
  }
});

test('layout: portrait keeps every button below the picture', () => {
  for (const [W, H] of SIZES.filter(([w, h]) => h > w)) {
    const { pic, hint, ...buttons } = Touch().layout(W, H);
    assert.equal(pic[1], 0);
    for (const [name, r] of Object.entries(buttons)) assert.ok(r[1] >= pic[3], `${W}x${H} ${name}`);
  }
});

test('layout: landscape keeps buttons off the goat and the HUD', () => {
  for (const [W, H] of SIZES.filter(([w, h]) => w > h)) {
    const { pic: [px, py, pw, ph], ...buttons } = Touch().layout(W, H);
    const k = pw / 320, where = `${W}x${H}`;
    const art = (x, y, w, h) => [px + x * k, py + y * k, w * k, h * k];
    const { left, right, jump, shoot, dash, pause, mute } = buttons;
    for (const r of [left, right, jump, shoot, dash]) assert.ok(r[1] >= py + ph * GROUND, `${where} ${r}`);
    assert.ok(left[0] < W / 4 && right[0] < W / 2 && shoot[0] > jump[0] && jump[0] > W / 2, where);
    // The lives and score panels and the boss bar, in art pixels.
    // Then CH-5's two power-up timers and the combo.
    for (const hud of [art(4, 4, 82, 19), art(234, 4, 82, 19), art(77, 30, 166, 23), art(4, 26, 72, 48), art(248, 26, 68, 23)]) {
      for (const r of [pause, mute]) assert.ok(apart(r, hud), `${where} ${r}`);
    }
  }
});

test('hit finds the button under a point', () => {
  const { hit, layout } = Touch();
  const rects = layout(844, 390);
  const [x, y, w, h] = rects.jump;
  assert.equal(hit(rects, x + w / 2, y + h / 2), 'jump');
  assert.equal(hit(rects, 422, 200), null); // the picture is not a button
});

test('layout: the rotate hint is on screen and clear of everything, in portrait only', () => {
  const { layout, hit } = Touch();
  for (const [W, H] of [[320, 568], [390, 844], [768, 1024], [360, 640]]) {
    const rects = layout(W, H);
    const { hint, ...others } = rects;
    assert.ok(inside(hint, W, H), `${W}x${H}`);
    for (const [name, r] of Object.entries(others)) assert.ok(apart(hint, r), `${W}x${H} ${name}`);
    assert.equal(hit(rects, hint[0] + hint[2] / 2, hint[1] + hint[3] / 2), null);
  }
  for (const [W, H] of SIZES.filter(([w, h]) => w > h)) assert.equal(layout(W, H).hint, undefined);
  assert.equal(layout(320, 440).hint, undefined, 'no room above Dash');
});

test('the share block sits clear of the picture\'s text and of every button', () => {
  // Its height when the text, the button and the failure message each take their own lines.
  // The rotate hint is left out: it hides while this block shows.
  for (const [W, H] of SIZES) {
    const { pic: [px, py, pw, ph], hint, ...buttons } = Touch().layout(W, H);
    for (const won of [true, false]) {
      const [x, y, w] = Touch().shareBox(W, H, won);
      const box = [x, y, w, H > W ? 122 : 76], where = `${W}x${H} ${won} ${box}`;
      assert.ok(inside(box, W, H), where);
      for (const [name, r] of Object.entries(buttons)) assert.ok(apart(box, r), `${where} ${name}`);
      if (H > W) continue;
      // On the picture, under the prompt at art row 98, and left of the won screen's goat.
      assert.ok(y >= py + ph * 102 / 180 && x >= px && x + w <= px + pw, where);
      if (won) assert.ok(x + w <= px + pw * 222 / 320, where);
    }
  }
});
