// What CH-5 adds to the screens and the live region.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const Logic = require('../src/logic.js');
const Level = require('../src/level.js');
const Render = require('../src/render.js');

const words = (change, status = 'playing') => {
  const s = Logic.createGame(Level);
  s.status = status;
  change?.(s);
  return Render.draw({ fillRect() {} }, s);
};

test('the HUD shows the multiplier only above 1', () => {
  assert.ok(!words((s) => { s.combo = 4; s.comboTime = 100; }).some((w) => w.startsWith('COMBO')));
  assert.ok(words((s) => { s.combo = 5; s.comboTime = 100; }).includes('COMBO ×2'));
});

test('the HUD names each active power-up', () => {
  assert.ok(!words().some((w) => w === 'TRIPLE STAR' || w === 'SHIELD'));
  const shown = words((s) => { s.power = { spread: 300, shield: 100 }; });
  assert.ok(shown.includes('TRIPLE STAR') && shown.includes('SHIELD'));
});

test('"Checkpoint" shows briefly at a flag', () => {
  const s = Logic.createGame(Level);
  Logic.step(s, { start: true });
  s.goat.x = Level.checkpoints[1];
  s.camera = s.goat.x - 384;
  Logic.step(s, {});
  const shown = () => Render.draw({ fillRect() {} }, s).includes('Checkpoint');
  assert.equal(shown(), true);
  s.enemies = [];
  for (let i = 0; i < 90; i++) Logic.step(s, {});
  assert.equal(shown(), false);
});

test('title and pause list the dash and the second jump', () => {
  for (const status of ['title', 'paused']) {
    const shown = words(null, status);
    for (const w of ['Dash', 'Shift  or  K', '↑ or W, again in air']) assert.ok(shown.includes(w), `${status}: ${w}`);
  }
});

test('the canvas label and README name the new controls', () => {
  const root = path.join(__dirname, '..');
  const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
  assert.match(read('index.html'), /again in mid-air, dash with Shift or K/);
  assert.match(read('README.md'), /Shift or K/);
  assert.match(read('README.md'), /again in mid-air/);
});

test('the live region says the new events, and not coins or combo', () => {
  const s = Logic.createGame(Level);
  assert.equal(Render.announce('checkpoint', s), 'Checkpoint reached.');
  assert.equal(Render.announce('powerup', { ...s, took: 'spread' }), 'Triple star.');
  assert.equal(Render.announce('powerup', { ...s, took: 'shield' }), 'Shield up.');
  assert.equal(Render.announce('shieldDown', s), 'Shield down.');
  assert.equal(Render.announce('bossPhase', s), 'Grumblecrag cracks open. Phase two.');
  for (const e of ['coin', 'dash', 'airJump']) assert.equal(Render.announce(e, s), null);
});
