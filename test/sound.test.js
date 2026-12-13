const test = require('node:test');
const assert = require('node:assert');
const { createSound } = require('../src/sound.js');
const { fakeAudio } = require('./helpers.js');

function setup() {
  const { made, Context } = fakeAudio();
  return { made, sound: createSound(() => new Context()) };
}

test('nothing is created before unlock', () => {
  const { made, sound } = setup();
  sound.setMuted(true);
  sound.play('jump');
  sound.follow('title');
  assert.equal(sound.started(), false);
  assert.equal(made.contexts, 0);
});

test('unlock makes one context, then effects and music are oscillators', () => {
  const { made, sound } = setup();
  sound.unlock();
  sound.unlock();
  assert.equal(made.contexts, 1);
  assert.equal(sound.started(), true);
  sound.play('pickup');
  assert.equal(made.oscillators.length, 2);
  sound.follow('title');
  assert.ok(made.oscillators.length > 2);
  for (const o of made.oscillators) assert.ok(o.end > o.at);
  sound.play('no such effect');
});

test('mute sets the master gain to 0, also when chosen before unlock', () => {
  const { made, sound } = setup();
  sound.setMuted(true);
  sound.unlock();
  const master = made.gains[0].gain;
  assert.equal(master.value, 0);
  sound.setMuted(false);
  assert.equal(master.value, 1);
  sound.setMuted(true);
  assert.equal(master.value, 0);
});

test('a change of music or a pause silences what was already scheduled', () => {
  const { made, sound } = setup();
  sound.unlock();
  sound.follow('win');
  const jingle = made.gains[1].gain; // master, then the music bus
  sound.follow('level');
  assert.equal(jingle.target, 0);
  const before = made.gains.length;
  sound.follow(null);
  sound.follow(null);
  assert.equal(made.gains.length, before);
});

test('a missing or throwing context lets nothing escape', () => {
  const fail = () => { throw new Error('no audio'); };
  const broken = [
    fail,
    () => undefined,
    () => ({ state: 'running', resume: fail, createGain: fail }),
    () => {
      const { Context } = fakeAudio();
      return Object.assign(new Context(), { createOscillator: fail });
    },
    undefined, // the default, where there is no Web Audio
  ];
  for (const get of broken) {
    const sound = createSound(get);
    assert.doesNotThrow(() => {
      sound.unlock();
      sound.setMuted(true);
      sound.play('jump');
      sound.follow('level');
      sound.follow(null);
      sound.started();
    });
  }
});
