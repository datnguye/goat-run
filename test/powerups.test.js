// Spread shot, shield, and the halfway checkpoint's "Checkpoint" event.
const test = require('node:test');
const assert = require('node:assert');
const { play, run, place } = require('./helpers.js');

const at = (kind, x = 122, y = 414) => ({ kind, x, y });
const seedOnGoat = (s) => s.hazards.push({ kind: 'seed', x: s.goat.x + 10, y: s.goat.y + 10, vx: 0, vy: 0, r: 10 });

test('touching a power-up takes it', () => {
  const s = play({ powerups: [at('spread')] });
  assert.ok(run(s, 1).includes('powerup'));
  assert.equal(s.powerups[0].taken, true);
  assert.ok(s.power.spread > 0);
  assert.ok(!run(s, 1).includes('powerup'));
});

test('spread shot fires three bolts: straight, up and down', () => {
  const s = play();
  s.power.spread = 600;
  const events = run(s, 1, { shoot: true });
  assert.equal(events.filter((e) => e === 'shot').length, 1);
  assert.deepEqual(s.shots.map((b) => Math.sign(b.vy || 0)).sort(), [-1, 0, 1]);
});

test('angled bolts hit what is above and stop at solids', () => {
  const s = play({ enemies: [{ kind: 'thistle', x: 400, y: 340 }] });
  s.enemies[0].timer = 9999;
  s.power.spread = 600;
  run(s, 1, { shoot: true });
  run(s, 40);
  assert.equal(s.enemies[0].hp, 2, 'only the upward bolt reaches it');
  const low = play();
  low.power.spread = 600;
  run(low, 1, { shoot: true });
  run(low, 15);
  assert.equal(low.shots.length, 2, 'the downward bolt has hit the ground');
});

test('spread shot lasts 10 seconds; taking it again restarts it', () => {
  const s = play({ powerups: [at('spread'), at('spread', 900)] });
  run(s, 300);
  place(s, 878, 440);
  run(s, 1);
  run(s, 599);
  assert.ok(s.power.spread);
  run(s, 1);
  assert.equal(s.power.spread, undefined);
});

test('the shield lasts 6 seconds and says when it goes', () => {
  const s = play({ powerups: [at('shield')] });
  run(s, 1);
  assert.ok(!run(s, 359).includes('shieldDown'));
  assert.ok(s.power.shield);
  assert.deepEqual(run(s, 1), ['shieldDown']);
  assert.equal(s.power.shield, undefined);
});

test('the shield blocks enemies, shots, rocks, shockwaves and the boss', () => {
  const s = play({ enemies: [{ kind: 'beetle', x: 100, y: 440, range: 0 }] });
  s.power.shield = 360;
  seedOnGoat(s);
  s.hazards.push({ kind: 'rock', x: s.goat.x, y: s.goat.y, vx: 0, vy: 0, r: 20 });
  s.hazards.push({ kind: 'wave', x: s.goat.x, y: 428, vx: 0, vy: 0 });
  s.boss.active = true;
  s.boss.x = s.level.arena.x + 400;
  s.camera = s.level.arena.x;
  place(s, s.boss.x + 20, 440);
  run(s, 30);
  assert.equal(s.lives, 3);
});

test('the shield does not save the goat from a pit, and a lost life ends both', () => {
  const s = play({ ground: [[0, 300], [420, 4000]] });
  s.power = { shield: 360, spread: 600 };
  place(s, 330, 440);
  run(s, 90);
  assert.equal(s.lives, 2);
  assert.deepEqual(s.power, {});
});

test('after a respawn, power-ups behind stay taken and those ahead come back', () => {
  const s = play({ checkpoints: [1000], powerups: [at('spread', 600), at('shield', 1400)] });
  s.powerups.forEach((p) => { p.taken = true; });
  place(s, 1010, 440);
  run(s, 1);
  seedOnGoat(s);
  run(s, 1);
  assert.deepEqual(s.powerups.map((p) => p.taken), [true, false]);
});

test('a checkpoint is announced once, and the goat returns there', () => {
  const s = play({ checkpoints: [500] });
  const events = run(s, 180, { right: true });
  assert.equal(events.filter((e) => e === 'checkpoint').length, 1);
  seedOnGoat(s);
  assert.ok(!run(s, 1).includes('checkpoint'));
  assert.equal(s.goat.x, 500);
  assert.ok(!run(s, 30).includes('checkpoint'));
});
