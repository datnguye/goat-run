// CH-7: the ninja goat, shurikens and the new words on screen.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const Logic = require('../src/logic.js');
const Level = require('../src/level.js');
const Render = require('../src/render.js');
const { SPRITES } = require('../src/sprites.js');
const { EFFECTS } = require('../src/music.js');

function scene(change, status = 'playing') {
  const s = Logic.createGame(Level);
  s.status = status;
  s.enemies = [];
  change?.(s);
  return s;
}

function draw(state) {
  const rects = [];
  const ctx = { fillRect(x, y, w, h) { rects.push(JSON.stringify([x, y, w, h, this.fillStyle])); } };
  const words = Render.draw(ctx, state);
  return { rects, words };
}
const picture = (change) => draw(scene(change)).rects.join();

const POSES = ['goatStand', 'goatWalk1', 'goatWalk2', 'goatJump', 'goatDash', 'goatThrow', 'goatThrowAir', 'goatHurt'];

// Which hero grid a scene draws: the one whose removal changes the picture.
function poseOf(state) {
  const whole = draw(state).rects.join();
  return POSES.filter((name) => {
    const real = SPRITES[name];
    SPRITES[name] = ['.'];
    const without = draw(state).rects.join();
    SPRITES[name] = real;
    return without !== whole;
  }).join();
}

// A game in which a life has just been lost down a pit.
function hurt(lives = 3) {
  const s = scene((s) => { s.lives = lives; s.goat.y = 600; });
  return Logic.step(s, {});
}

test('the hero has eight poses within 30×32 art pixels, and the hitbox is still 44×52', () => {
  for (const name of POSES) {
    const rows = SPRITES[name];
    assert.ok(rows.length <= 32 && rows[0].length <= 30, name);
    assert.match(rows.at(-1), /[^.]/, `${name}: feet on the bottom row`);
  }
  const { w, h } = scene().goat;
  assert.deepEqual([w, h], [44, 52]);
  for (const name of ['star1', 'star2', 'raider1', 'raider2']) assert.ok(SPRITES[name], name);
  for (const name of ['bolt', 'boltUp', 'boltDown']) assert.equal(SPRITES[name], undefined, name);
});

test('the throw pose shows only for 8 frames after a throw, standing and in the air', () => {
  for (const air of [false, true]) {
    const stand = (cooldown) => picture((s) => {
      s.cooldown = cooldown;
      s.goat.onGround = !air;
    });
    const thrown = stand(Logic.TUNING.shotCooldown);
    assert.notEqual(thrown, stand(0), `air ${air}`);
    assert.equal(stand(Logic.TUNING.shotCooldown - 7), thrown, 'still on the eighth frame');
    assert.equal(stand(Logic.TUNING.shotCooldown - 8), stand(0), 'over on the ninth');
  }
});

// CH-16: the cute redraw. The head, horns included, is the top 18 rows.
const HEAD_ROWS = 18;
const head = (name) => SPRITES[name].slice(0, HEAD_ROWS);

test('every pose but hurt wears the same big goat head, the top 18 rows of the 32', () => {
  for (const name of POSES.filter((n) => n !== 'goatHurt')) {
    assert.equal(SPRITES[name].length, 32, name);
    assert.deepEqual(head(name), head('goatStand'), name);
  }
  assert.notDeepEqual(head('goatHurt'), head('goatStand'));
});

test('the body under the big head is small: the jacket starts below row 18', () => {
  // Row 19 is the collar, so the jacket's first navy row is the 20th and the body is 14 rows.
  const jacket = (name) => SPRITES[name].findIndex((r) => /[nu]/.test(r));
  assert.equal(jacket('goatStand'), HEAD_ROWS + 1);
});

// Where each 3×4 block of dark and glint, with a glint in it, starts on the head.
function eyes(rows) {
  const found = [];
  for (let y = 0; y + 4 <= rows.length; y++) {
    for (let x = 0; x + 3 <= rows[0].length; x++) {
      const block = rows.slice(y, y + 4).map((r) => r.slice(x, x + 3)).join('');
      if (/^[kw]+$/.test(block) && block.includes('w') && block.split('k').length > 8) found.push({ x, y });
    }
  }
  return found;
}

test('the head has two big dark eyes, at least 3 by 4, each with a white glint', () => {
  const found = eyes(head('goatStand'));
  assert.ok(found.length > 0, 'no big eye');
  const left = Math.min(...found.map((e) => e.x)), right = Math.max(...found.map((e) => e.x));
  assert.ok(right - left >= 6, 'two eyes apart');
});

test('the hurt pose squeezes both big eyes shut', () => {
  assert.equal(eyes(SPRITES.goatHurt).length, 0);
});

test('a blush sits on the face below the eyes', () => {
  const rows = head('goatStand');
  const bottom = Math.min(...eyes(rows).map((e) => e.y)) + 4;
  assert.ok(rows.slice(bottom).some((r) => /[sp]{2}/.test(r)));
});

test('the lives icon is at most 13×13, so the icons do not touch', () => {
  assert.ok(SPRITES.head.length <= 13 && SPRITES.head[0].length <= 13);
});

test('all eight poses are different pictures, and each mirrors to face left', () => {
  assert.equal(new Set(POSES.map((n) => SPRITES[n].join())).size, POSES.length);
  for (const name of POSES) {
    assert.notDeepEqual(SPRITES[name].map((r) => [...r].reverse().join('')), SPRITES[name], name);
  }
  const thrown = (facing) => scene((s) => { s.cooldown = 12; s.goat.facing = facing; s.goat.onGround = false; });
  assert.notEqual(draw(thrown(1)).rects.join(), draw(thrown(-1)).rects.join());
});

test('each state picks its pose: idle, run, jump, double jump, dash and throw', () => {
  const pose = (change) => poseOf(scene(change));
  assert.equal(pose(), 'goatStand');
  assert.match(pose((s) => { s.goat.vx = 220; }), /^goatWalk[12]$/);
  assert.equal(pose((s) => { s.goat.onGround = false; }), 'goatJump');
  assert.equal(pose((s) => { s.goat.onGround = false; s.goat.airJump = false; }), 'goatJump');
  for (const air of [false, true]) {
    const dash = (cooldown) => pose((s) => { Object.assign(s.goat, { dash: 5, onGround: !air }); s.cooldown = cooldown; });
    assert.equal(dash(0), 'goatDash', `air ${air}`);
    assert.equal(dash(12), air ? 'goatThrowAir' : 'goatThrow', `a throw wins over a dash, air ${air}`);
  }
  assert.equal(poseOf(scene(undefined, 'title')), 'goatStand');
  assert.equal(poseOf(scene(undefined, 'won')), 'goatStand');
});

test('the hurt pose shows from the frame a life is lost through the 30th, and beats a throw', () => {
  assert.equal(Logic.TUNING.hurtFrames, 30);
  assert.equal(poseOf(Logic.step(Logic.createGame(Level), { start: true })), 'goatStand', 'not at the start');
  const s = hurt();
  assert.equal(s.lives, 2);
  for (let frame = 1; frame <= 30; frame++) {
    assert.equal(poseOf(s), 'goatHurt', `frame ${frame}`);
    if (frame < 30) Logic.step(s, {});
  }
  Object.assign(s, { cooldown: 12 });
  s.goat.dash = 5;
  assert.equal(poseOf(s), 'goatHurt');
  s.goat.dash = 0;
  s.cooldown = 0;
  Logic.step(s, {});
  assert.equal(poseOf(s), 'goatStand', 'over on the 31st');
});

test('the hurt pose shows on the lost screen', () => {
  const s = hurt(1);
  assert.equal(s.status, 'lost');
  assert.equal(poseOf(s), 'goatHurt');
});

test('the throwing hand reaches forward on the row the shuriken leaves from', () => {
  const s = Logic.step(scene(), { shoot: true });
  const row = 32 - (s.goat.y + s.goat.h - s.shots[0].y) / 3;
  const reach = (name) => SPRITES[name][row].replace(/\.+$/, '').length;
  for (const name of ['goatThrow', 'goatThrowAir']) assert.ok(reach(name) >= 27, `${name}: ${reach(name)}`);
  assert.ok(reach('goatStand') <= 23); // at rest, only the arm at the side
});

test('a shuriken spins as it flies, and a throw mirrors', () => {
  const star = (x) => {
    const base = new Set(draw(scene()).rects);
    return draw(scene((s) => { s.shots = [{ x, y: 380, vx: 700 }]; })).rects
      .filter((r) => !base.has(r)).map((r) => JSON.parse(r)).map(([rx, ...rest]) => [rx - x, ...rest]);
  };
  assert.notDeepEqual(star(600), star(624));
  assert.deepEqual(star(600), star(648));
  const thrown = (facing) => picture((s) => { s.cooldown = 12; s.goat.facing = facing; });
  assert.notEqual(thrown(1), thrown(-1));
});

test('a raid blinks a mark on its edge, and the raider is drawn either way', () => {
  const mark = (side, warn) => picture((s) => { s.raids[0] = { at: 0, side, done: true, warn }; });
  assert.notEqual(mark(-1, 30), mark(-1, 0));
  assert.notEqual(mark(-1, 30), mark(1, 30));
  assert.equal(mark(1, 24), mark(1, 0), 'blinks off');
  const raider = (dir) => picture((s) => { s.raiders = [{ kind: 'raider', x: 600, y: 406, w: 52, h: 34, hp: 1, dir, vx: 0 }]; });
  assert.notEqual(raider(1), picture());
  assert.notEqual(raider(1), raider(-1));
});

test('no screen or announcement says shoot or spread shot', () => {
  const said = [];
  for (const status of ['title', 'playing', 'paused', 'won', 'lost']) {
    said.push(...draw(scene((s) => { s.power = { spread: 100 }; }, status)).words);
  }
  for (const event of ['powerup', 'raid', 'won', 'lost', 'loaded']) {
    said.push(Render.announce(event, scene((s) => { s.took = 'spread'; s.best = 1; s.raidSide = -1; })));
  }
  assert.ok(said.includes('Throw') && said.includes('TRIPLE STAR') && said.includes('Triple star.'));
  assert.doesNotMatch(said.join('\n'), /shoot|spread shot/i);
});

test('the live region names the side of a raid', () => {
  assert.equal(Render.announce('raid', scene((s) => { s.raidSide = -1; })), 'Enemy from the left.');
  assert.equal(Render.announce('raid', scene((s) => { s.raidSide = 1; })), 'Enemy from the right.');
});

test('both end screens show the time and the score', () => {
  for (const status of ['won', 'lost']) {
    const { words } = draw(scene((s) => { s.frames = 154 * 60; s.score = 12350; }, status));
    assert.ok(words.includes('Time 2:34') && words.includes('Score 12,350'), `${status}: ${words}`);
  }
});

test('the canvas label and README say throw', () => {
  const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  assert.match(read('index.html'), /throw with Space or J/);
  assert.match(read('README.md'), /Throw \(hold to repeat\)/);
  assert.doesNotMatch(read('index.html').replaceAll('data-action="shoot"', '') + read('README.md'), /shoot|spread shot/i);
});

test('the throw sound is a new short swish', () => {
  const { shoot } = EFFECTS;
  assert.ok(shoot.length > 1 || shoot[0].freq !== 900);
  assert.ok(Math.max(...shoot.map((t) => t.at + t.dur)) <= 0.5);
});
