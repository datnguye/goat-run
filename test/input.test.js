const test = require('node:test');
const assert = require('node:assert');
const Input = require('../src/input.js');

test('arrows, WASD, Space, J, P, Esc and Enter map to actions', () => {
  const map = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', KeyW: 'jump',
    Space: 'shoot', KeyJ: 'shoot', KeyP: 'pause', Escape: 'pause', Enter: 'start',
  };
  for (const [code, action] of Object.entries(map)) {
    const i = Input.createInput();
    assert.equal(i.keyDown(code), true);
    assert.equal(i.read()[action], true, code);
  }
  assert.equal(Input.createInput().keyDown('KeyQ'), false);
});

test('held keys repeat, pause and start fire once per press, quick taps are kept', () => {
  const i = Input.createInput();
  i.keyDown('KeyD');
  i.keyDown('KeyP');
  i.keyDown('KeyW');
  i.keyUp('KeyW');
  assert.deepEqual([i.read().right, i.read().right], [true, true]);
  i.keyUp('KeyD');
  i.keyDown('KeyP', true);
  assert.equal(i.read().pause, false);
  const tap = Input.createInput();
  tap.keyDown('KeyW');
  tap.keyUp('KeyW');
  assert.equal(tap.read().jump, true);
  assert.equal(tap.read().jump, false);
});

test('clear() forgets held keys', () => {
  const i = Input.createInput();
  i.keyDown('ArrowRight');
  i.clear();
  assert.equal(i.read().right, false);
});

test('M mutes by character or by position, once per press', () => {
  for (const [code, key] of [['KeyM', 'm'], ['KeyM', 'M'], ['Semicolon', 'm'], ['KeyM', 'ь']]) {
    const i = Input.createInput();
    assert.equal(i.keyDown(code, false, key), true, code + key);
    assert.equal(i.read().mute, true, code + key);
    i.keyDown(code, true, key);
    assert.equal(i.read().mute, false, 'held');
    assert.deepEqual(Object.keys(i.read()).filter((a) => a === 'undefined'), []);
  }
});
