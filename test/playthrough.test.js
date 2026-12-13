const test = require('node:test');
const assert = require('node:assert');
const Logic = require('../src/logic.js');
const Level = require('../src/level.js');

// A player bot with the normal 3 lives. The logic is deterministic, so it tries each
// move on a copy of the game, keeps the best, plays a few frames of it and looks again.
const MOVES = [
  { right: true }, { right: true, jump: true }, {}, { jump: true }, { left: true }, { left: true, jump: true },
];
const HOME = Level.arena.x + 120;

const copy = (s) => ({ ...structuredClone({ ...s, level: null }), level: s.level });

function rate(state, move) {
  const s = copy(state);
  for (let i = 0; i < 45 && s.status === 'playing'; i++) Logic.step(s, { ...move, shoot: true });
  const hp = s.enemies.reduce((sum, e) => sum + e.hp, s.boss.hp);
  const where = s.boss.active ? 2000 - Math.abs(s.goat.x - HOME) + (s.goat.facing > 0 ? 300 : 0) : s.goat.x - s.camera;
  return (s.status === 'won' ? 1e9 : 0) + s.lives * 1e6 + s.camera + where - hp * 150;
}

function playthrough() {
  const s = Logic.createGame(Level);
  Logic.step(s, { start: true });
  let frames = 0, move;
  while (s.status === 'playing' && frames < 60 * 300) {
    if (frames % 6 === 0) {
      const ratings = MOVES.map((m) => rate(s, m));
      move = MOVES[ratings.indexOf(Math.max(...ratings))];
    }
    Logic.step(s, { ...move, shoot: true });
    frames++;
  }
  return { s, frames };
}

test('the whole level can be crossed and the boss beaten with three lives', () => {
  const { s, frames } = playthrough();
  assert.equal(s.status, 'won', `stopped at x=${Math.round(s.goat.x)}, boss hp ${s.boss.hp}, after ${frames} frames`);
});

test('the same inputs replayed give the same state', () => {
  const a = playthrough(), b = playthrough();
  assert.equal(a.frames, b.frames);
  assert.deepEqual(a.s, b.s);
});
