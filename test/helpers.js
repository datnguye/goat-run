const Logic = require('../src/logic.js');

// A small flat level; each test overrides only what it needs.
function makeLevel(over = {}) {
  return {
    width: 4000,
    spawn: { x: 100, y: 440 },
    ground: [[0, 4000]],
    blocks: [],
    ledges: [],
    enemies: [],
    checkpoints: [],
    arena: { x: 3040, w: 960 },
    ...over,
  };
}

function play(over) {
  const state = Logic.createGame(makeLevel(over));
  Logic.step(state, { start: true });
  return state;
}

// Steps n frames with the same input; collects the events raised.
function run(state, n, input = {}) {
  const events = [];
  for (let i = 0; i < n; i++) {
    Logic.step(state, input);
    events.push(...state.events);
  }
  return events;
}

function place(state, x, feet) {
  state.goat.x = x;
  state.goat.y = feet - state.goat.h;
  state.goat.vy = 0;
}

const feet = (body) => body.y + body.h;

// A stand-in Web Audio context that records what was made.
function fakeAudio() {
  const made = { contexts: 0, oscillators: [], gains: [], context: null };
  const param = () => ({
    value: 1,
    setValueAtTime(v) { this.first ??= v; }, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {},
    setTargetAtTime(v) { this.target = v; },
  });
  const node = (more) => ({ connect() {}, disconnect() {}, ...more });
  class Context {
    constructor() {
      made.contexts++;
      made.context = this;
      Object.assign(this, { state: 'suspended', currentTime: 0, destination: {} });
    }
    resume() { this.state = 'running'; return Promise.resolve(); }
    createGain() {
      const g = node({ gain: param() });
      made.gains.push(g);
      return g;
    }
    createOscillator() {
      const o = node({ frequency: param(), start(t) { this.at = t; }, stop(t) { this.end = t; } });
      made.oscillators.push(o);
      return o;
    }
  }
  return { made, Context };
}

module.exports = { Logic, makeLevel, play, run, place, feet, fakeAudio };
