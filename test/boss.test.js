const test = require('node:test');
const assert = require('node:assert');
const { play, run, place } = require('./helpers.js');

function arena() {
  const s = play({ checkpoints: [2980] });
  place(s, 3000, 440);
  run(s, 1);
  place(s, 3080, 440);
  const events = run(s, 1);
  return { s, events };
}

// Puts one goat shot just in front of the boss.
function shootBoss(s) {
  s.shots.push({ x: s.boss.x - 5, y: s.boss.y + s.boss.h - 30, vx: 700 });
  run(s, 1);
}

test('entering the arena wakes the boss and locks the screen', () => {
  const { s, events } = arena();
  assert.equal(s.boss.active, true);
  assert.ok(events.includes('bossArena'));
  s.invuln = 9999;
  run(s, 300, { left: true });
  assert.equal(s.camera, 3040);
  assert.equal(s.goat.x, 3040);
});

test('a hit lowers boss health', () => {
  const { s } = arena();
  shootBoss(s);
  assert.equal(s.boss.hp, s.boss.maxHp - 1);
});

test('boss damage survives a respawn', () => {
  const { s } = arena();
  shootBoss(s);
  s.hazards.push({ kind: 'rock', x: s.goat.x, y: s.goat.y, vx: 0, vy: 0, r: 20 });
  run(s, 1);
  assert.equal(s.lives, 2);
  assert.equal(s.goat.x, 2980);
  assert.equal(s.boss.active, false);
  assert.equal(s.boss.hp, s.boss.maxHp - 1);
});

test('the boss throws rocks more often below half health', () => {
  function rocks(hpShare) {
    const { s } = arena();
    s.boss.hp = Math.floor(s.boss.maxHp * hpShare);
    let n = 0;
    for (let i = 0; i < 600; i++) {
      s.invuln = 2;
      n += run(s, 1).filter((e) => e === 'throw').length;
    }
    return n;
  }
  assert.ok(rocks(0.4) > rocks(1));
});

test('zero boss health wins the game', () => {
  const { s } = arena();
  s.boss.hp = 1;
  shootBoss(s);
  assert.equal(s.status, 'won');
  assert.equal(s.score, 5000);
});
