// The boss's second phase.
const test = require('node:test');
const assert = require('node:assert');
const { play, run, place } = require('./helpers.js');

function arena(hp) {
  const s = play();
  s.camera = s.level.arena.x;
  place(s, s.level.arena.x + 40, 440);
  run(s, 1);
  if (hp !== undefined) s.boss.hp = hp;
  return s;
}
// Runs n frames with the goat unharmed; returns what was thrown or sent, frame by frame.
function watch(s, n) {
  const frames = [];
  for (let i = 0; i < n; i++) {
    s.invuln = 2;
    const before = new Set(s.hazards);
    const events = run(s, 1);
    frames.push({ events, added: s.hazards.filter((h) => !before.has(h)), onGround: s.boss.onGround });
  }
  return frames;
}

test('phase two starts below half health, once', () => {
  const s = arena(35);
  assert.ok(!run(s, 5).includes('bossPhase'));
  s.boss.hp = 34;
  assert.deepEqual(run(s, 5).filter((e) => e === 'bossPhase'), ['bossPhase']);
});

test('the roar stops hopping and throwing for a second, and it can be hit', () => {
  const s = arena(34);
  run(s, 1);
  const { x, y } = s.boss;
  const frames = watch(s, 59);
  assert.ok(frames.every((f) => f.added.length === 0));
  assert.deepEqual([s.boss.x, s.boss.y], [x, y]);
  s.shots.push({ x: s.boss.x - 5, y: s.boss.y + 100, vx: 700 });
  s.invuln = 2;
  run(s, 1);
  assert.equal(s.boss.hp, 33);
});

test('each landing sends a wave left along the ground, only in phase two', () => {
  const waves = (hp) => {
    const frames = watch(arena(hp), 600);
    const landings = frames.filter((f, i) => i > 60 && f.onGround && !frames[i - 1].onGround);
    return { landings, sent: frames.flatMap((f) => f.added).filter((h) => h.kind === 'wave') };
  };
  assert.equal(waves(70).sent.length, 0);
  const { landings, sent } = waves(30);
  assert.ok(sent.length >= 3);
  assert.equal(sent.length, landings.length);
  assert.ok(sent.every((h) => h.vx < 0));
});

test('a wave hits a standing goat and misses a jumping one', () => {
  const wave = (s) => s.hazards.push({ kind: 'wave', x: s.goat.x + 150, y: 428, vx: -320, vy: 0 });
  const stands = play();
  place(stands, 1000, 440);
  wave(stands);
  run(stands, 40);
  assert.equal(stands.lives, 2);
  const jumps = play();
  place(jumps, 1000, 440);
  wave(jumps);
  run(jumps, 10);
  run(jumps, 30, { jump: true });
  assert.equal(jumps.lives, 3);
});

test('every third throw is a volley of three rocks with a gap', () => {
  const s = arena(30);
  const rocks = watch(s, 600).map((f) => f.added.filter((h) => h.kind === 'rock')).filter((r) => r.length);
  assert.ok(rocks.length >= 6);
  assert.deepEqual(rocks.slice(0, 6).map((r) => r.length), [1, 1, 3, 1, 1, 3]);
  const [a, b, c] = rocks[2].map((h) => h.x + h.vx);
  assert.ok(Math.abs(b - a) >= 150 && Math.abs(c - b) >= 150, 'they land apart');
});

test('damage and phase survive a respawn, and the roar does not repeat', () => {
  const s = play({ checkpoints: [2980] });
  place(s, 3000, 440);
  run(s, 1);
  place(s, 3080, 440);
  run(s, 1);
  s.boss.hp = 20;
  run(s, 1);
  s.hazards.push({ kind: 'rock', x: s.goat.x, y: s.goat.y, vx: 0, vy: 0, r: 20 });
  run(s, 1);
  assert.equal(s.lives, 2);
  place(s, 3080, 440);
  assert.ok(!run(s, 10).includes('bossPhase'));
  assert.equal(s.boss.hp, 20);
  assert.equal(s.phaseTwo, true);
});
