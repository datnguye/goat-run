const test = require('node:test');
const assert = require('node:assert');
const Render = require('../src/render.js');
const Level = require('../src/level.js');
const Logic = require('../src/logic.js');

const fakeContext = () => ({ fillRect() {} });

test('every screen draws its text and leaves the state unchanged', () => {
  const expected = {
    title: 'Press Enter', playing: 'LIVES', paused: 'PAUSED',
    won: 'SUMMIT REACHED!', lost: 'OUT OF LIVES',
  };
  for (const [status, text] of Object.entries(expected)) {
    const s = Logic.createGame(Level);
    s.status = status;
    s.boss.active = true;
    s.invuln = 60;
    s.shots.push({ x: 100, y: 400, vx: 700 });
    s.hazards.push({ kind: 'seed', x: 200, y: 300, vx: 0, vy: 0, r: 10 });
    s.hazards.push({ kind: 'rock', x: 300, y: 300, vx: -1, vy: 0, r: 20 });
    const before = JSON.stringify(s);
    const texts = Render.draw(fakeContext(), s);
    assert.ok(texts.includes(text), `${status}: ${texts}`);
    assert.equal(JSON.stringify(s), before);
  }
});

test('the safe time is spelled out beside the goat', () => {
  const s = Logic.createGame(Level);
  s.status = 'playing';
  const drawn = () => Render.draw(fakeContext(), s).includes('Safe for 2 seconds');
  assert.equal(drawn(), false);
  s.invuln = 60;
  assert.equal(drawn(), true);
});

test('announcements match the screen changes', () => {
  const s = Logic.createGame(Level);
  s.score = 7400;
  s.lives = 2;
  assert.equal(Render.announce('lifeLost', s), 'Life lost. 2 lives left.');
  assert.equal(Render.announce('won', s), 'You won. Time 0:00, score 7,400. Press Enter to play again.');
  assert.equal(Render.announce('lost', s), 'Game over. Time 0:00, score 7,400. Press Enter to try again.');
  assert.equal(Render.announce('paused', s), 'Paused.');
  assert.equal(Render.announce('bossArena', s), 'Boss arena. Grumblecrag appears.');
  assert.equal(Render.announce('shot', s), null);
});

test('title, won and lost show the best score above 0; playing and paused never do', () => {
  const shows = { title: true, won: true, lost: true, playing: false, paused: false };
  for (const [status, shown] of Object.entries(shows)) {
    for (const best of [0, 9100]) {
      const s = Logic.createGame(Level);
      s.status = status;
      s.best = best;
      const texts = Render.draw(fakeContext(), s);
      const lines = texts.filter((t) => t.startsWith('Best score'));
      assert.deepEqual(lines, shown && best ? ['Best score 9,100'] : [], `${status} ${best}`);
    }
  }
});

test('the best score is announced on load and at the end of a run', () => {
  const s = Logic.createGame(Level);
  assert.equal(Render.announce('loaded', s), null);
  s.score = 7400;
  s.best = 9100;
  assert.equal(Render.announce('loaded', s), 'Goat Run. Best score 9,100. Press Enter to start.');
  assert.equal(Render.announce('won', s),
    'You won. Time 0:00, score 7,400. Best score 9,100. Press Enter to play again.');
  assert.equal(Render.announce('lost', s),
    'Game over. Time 0:00, score 7,400. Best score 9,100. Press Enter to try again.');
});

test('every screen draws the sound hint, on and off', () => {
  for (const status of ['title', 'playing', 'paused', 'won', 'lost']) {
    for (const muted of [false, true]) {
      const s = Logic.createGame(Level);
      Object.assign(s, { status, muted });
      const texts = Render.draw(fakeContext(), s);
      assert.ok(texts.includes('M'), status);
      assert.ok(texts.includes(muted ? 'Sound off' : 'Sound on'), `${status} ${muted}`);
    }
  }
});

test('the title invites a key until the audio has started, unless muted', () => {
  const line = (more) => Render.draw(fakeContext(), Object.assign(Logic.createGame(Level), more))
    .includes('Any other key starts the music');
  assert.equal(line({}), true);
  assert.equal(line({ heard: true }), false);
  assert.equal(line({ muted: true }), false);
});

test('mute is announced', () => {
  const s = Logic.createGame(Level);
  assert.equal(Render.announce('muted', s), 'Sound off.');
  assert.equal(Render.announce('unmuted', s), 'Sound on.');
});

const KEY_NAMES = /Press|Enter|Space|Esc\b|←|↑|Any other key|^M$|\bor\b/;

test('in touch mode no screen or announcement names a key', () => {
  const said = [];
  for (const status of ['title', 'playing', 'paused', 'won', 'lost']) {
    const s = Object.assign(Logic.createGame(Level), { status, touch: true, best: 9100 });
    said.push(...Render.draw(fakeContext(), s));
  }
  const s = Object.assign(Logic.createGame(Level), { touch: true });
  for (const e of ['loaded', 'started', 'paused', 'resumed', 'muted', 'unmuted', 'lifeLost', 'bossArena',
    'checkpoint', 'powerup', 'shieldDown', 'bossPhase', 'won', 'lost']) {
    said.push(Render.announce(e, s));
  }
  for (const line of said) assert.doesNotMatch(line, KEY_NAMES, line);
  for (const line of ['Tap to start', 'Tap Resume', 'Tap to play again']) assert.ok(said.includes(line), line);
  assert.ok(!said.includes('Sound on'), 'the button says it');
  assert.equal(Render.announce('loaded', s), 'Goat Run. Tap to start.');
  assert.equal(Render.announce('won', s), 'You won. Time 0:00, score 0. Tap to play again.');
});
