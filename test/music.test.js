const test = require('node:test');
const assert = require('node:assert');
const Music = require('../src/music.js');
const { play, run, place } = require('./helpers.js');

const { THEMES, EFFECTS, createSequencer, themeFor, length, notes, WINDOW } = Music;

// Drives a sequencer from time `from` to `to`, a frame at a time.
function drive(next, theme, from, to, frame = () => 1 / 60) {
  const out = [];
  for (let t = from, i = 0; t < to; t += frame(i++)) {
    for (const n of next(theme, t)) {
      assert.ok(n.time >= t - 1e-9 && n.time < t + WINDOW + 1e-9, `${n.time} asked at ${t}`);
      out.push(n);
    }
  }
  return out;
}
// Every note of a theme looped from time 0, in order, up to `end`.
function expected(name, end) {
  const out = [];
  for (let k = 0; k * length(name) < end; k++) {
    for (const n of notes(name)) {
      if (k * length(name) + n.at < end) out.push({ time: k * length(name) + n.at, freq: n.freq });
    }
  }
  return out;
}
const simple = (list) => list
  .map((n) => `${n.time.toFixed(6)} ${n.freq.toFixed(2)}`).sort();

test('a theme loops with no gap, overlap, repeat or drift, whatever the frame spacing', () => {
  const uneven = (i) => [0.004, 0.11, 0.016, 0.19, 0.033][i % 5];
  for (const name of ['title', 'level', 'boss']) {
    const end = length(name) * 20;
    for (const frame of [undefined, uneven]) {
      const got = drive(createSequencer(), name, 0, end, frame).filter((n) => n.time < end - WINDOW);
      assert.deepEqual(simple(got), simple(expected(name, end - WINDOW)), name);
      for (let i = 1; i < got.length; i++) assert.ok(got[i].time >= got[i - 1].time - 1e-9, 'out of order');
    }
  }
});

test('a new theme starts at its beginning', () => {
  const next = createSequencer();
  drive(next, 'title', 0, 3);
  const first = next('level', 3)[0];
  assert.equal(first.time, 3);
  assert.equal(first.freq, notes('level')[0].freq);
});

test('pause returns nothing and resume carries on from the same place', () => {
  const next = createSequencer();
  const before = drive(next, 'level', 0, 4);
  assert.deepEqual(drive(next, null, 4, 30), []);
  const after = drive(next, 'level', 30, 34);
  // The same notes as an unbroken play, the second part 26 s later.
  const whole = expected('level', 8).map((n) => ({ ...n, time: n.time < 4 ? n.time : n.time + 26 }));
  const got = before.filter((n) => n.time < 4).concat(after).filter((n) => n.time < 33.9);
  assert.deepEqual(simple(got), simple(whole.filter((n) => n.time < 33.9)));
});

test('a long stall drops the missed notes instead of playing them all at once', () => {
  const next = createSequencer();
  drive(next, 'level', 0, 1);
  const burst = next('level', 500);
  assert.ok(burst.length <= 6, `${burst.length} notes`);
  for (const n of burst) assert.ok(n.time >= 500 - 1e-9 && n.time < 500 + WINDOW);
});

test('a jingle plays once and the title theme follows with no gap', () => {
  for (const name of ['win', 'lose']) {
    const got = drive(createSequencer(), name, 0, 8);
    const len = length(name);
    const want = notes(name).map((n) => ({ time: n.at, freq: n.freq }))
      .concat(expected('title', 8).map((n) => ({ ...n, time: n.time + len })));
    assert.deepEqual(simple(got.filter((n) => n.time < 7.7)), simple(want.filter((n) => n.time < 7.7)), name);
  }
});

test('each game state picks its music', () => {
  const s = play({ checkpoints: [1000] });
  assert.equal(themeFor({ ...s, status: 'title' }), 'title');
  assert.equal(themeFor(s), 'level');
  place(s, 3100, 440);
  run(s, 1);
  assert.equal(themeFor(s), 'boss');
  assert.equal(themeFor({ ...s, status: 'paused' }), null);
  assert.equal(themeFor({ ...s, status: 'won' }), 'win');
  assert.equal(themeFor({ ...s, status: 'lost' }), 'lose');
  s.invuln = 0;
  s.goat.y = 9999;
  run(s, 1);
  assert.equal(s.lives, 2);
  assert.equal(themeFor(s), 'level');
});

test('every theme, jingle and effect exists, within its length limit', () => {
  assert.deepEqual(Object.keys(THEMES).sort(), ['boss', 'level', 'lose', 'title', 'win']);
  assert.deepEqual(Object.keys(EFFECTS).sort(), ['hit', 'jump', 'lifeLost', 'pickup', 'shoot']);
  for (const [name, theme] of Object.entries(THEMES)) {
    const steps = theme.voices.map((v) => v.line.trim().split(/\s+/).length);
    assert.equal(new Set(steps).size, 1, `${name}: voices of ${steps} steps`);
    if (theme.loop) assert.ok(length(name) >= 10, `${name}: ${length(name)} s`);
    else assert.ok(length(name) <= 3, `${name}: ${length(name)} s`);
    for (const n of notes(name)) {
      assert.ok(Number.isFinite(n.freq) && n.freq > 20 && n.freq < 5000, name);
      assert.ok(n.dur > 0 && n.at + n.dur <= length(name) + 1e-9, name);
    }
  }
  assert.ok(THEMES.boss.step < THEMES.level.step, 'the boss theme is faster');
  for (const [name, tones] of Object.entries(EFFECTS)) {
    assert.ok(tones.length > 0, name);
    for (const t of tones) assert.ok(t.at + t.dur <= 0.5, name);
  }
});
