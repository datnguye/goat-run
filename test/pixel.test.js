const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const Level = require('../src/level.js');
const Logic = require('../src/logic.js');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const Sprites = () => require('../src/sprites.js');
const Render = () => require('../src/render.js');

// Records every rectangle filled, and the name of any other method called on the context.
function record(state) {
  const rects = [], others = [];
  const ctx = new Proxy({ globalAlpha: 1, imageSmoothingEnabled: true }, {
    get: (t, k) => {
      if (k === 'fillRect') return (x, y, w, h) => rects.push({ x, y, w, h, fill: t.fillStyle, alpha: t.globalAlpha });
      return k in t ? t[k] : () => others.push(k);
    },
  });
  const words = Render().draw(ctx, state);
  return { rects, others, words, ctx };
}

function scene(status, change = () => {}) {
  const s = Logic.createGame(Level);
  s.status = status;
  change(s);
  return s;
}

// A crowded moment in the boss arena, with every kind of projectile going both ways.
function arena(s) {
  s.camera = Level.arena.x;
  s.boss.active = true;
  s.goat.x = Level.arena.x + 100;
  for (const vx of [700, -700]) s.shots.push({ x: Level.arena.x + 300, y: 380, vx });
  for (const vx of [200, -200]) {
    s.hazards.push({ kind: 'seed', x: Level.arena.x + 400, y: 250, vx, vy: 0, r: 10 });
    s.hazards.push({ kind: 'rock', x: Level.arena.x + 500, y: 200, vx, vy: 0, r: 20 });
  }
}

function scenes() {
  const list = {
    title: scene('title', (s) => { s.best = 9100; }),
    playing: scene('playing'),
    bossCalm: scene('playing', arena),
    bossAngry: scene('playing', (s) => { arena(s); s.boss.hp = 10; }),
    safeRight: scene('playing', (s) => { s.invuln = 60; }),
    safeLeft: scene('playing', (s) => { s.invuln = 60; s.goat.facing = -1; s.lives = 1; }),
    jumping: scene('playing', (s) => { s.goat.onGround = false; s.goat.y -= 90; }),
    paused: scene('paused', arena),
    dashing: scene('playing', (s) => { s.goat.dash = 5; s.goat.facing = -1; }),
    hurt: scene('playing', (s) => { s.invuln = Logic.TUNING.safe; s.lives = 2; }),
    newArt: scene('playing', (s) => {
      arena(s);
      s.boss.hp = 10;
      s.combo = 12;
      s.comboTime = 90;
      s.power = { spread: 300, shield: 200 };
      s.goat.dash = 5;
      s.puff = { x: Level.arena.x + 120, y: 380, t: 6 };
      s.flagShow = 30;
      s.checkpoint = 3;
      s.coins[0] = { x: Level.arena.x + 200, y: 300, w: 30, h: 30, taken: false };
      s.powerups = ['spread', 'shield'].map((kind, i) => ({ kind, x: Level.arena.x + 250 + i * 80, y: 300, w: 48, h: 42 }));
      s.enemies = ['patrol', 'warn', 'swoop'].map((mode, i) => ({
        kind: 'hawk', mode, hp: 1, dir: i - 1 || 1, x: Level.arena.x + 100 + i * 200, y: 314, w: 66, h: 36,
      }));
      for (const vy of [-180, 180]) s.shots.push({ x: Level.arena.x + 350, y: 350, vx: 700, vy });
      s.hazards.push({ kind: 'wave', x: Level.arena.x + 300, y: 428, vx: -320, vy: 0 });
    }),
    won: scene('won', (s) => { s.score = 12345; s.best = 67890; }),
    lost: scene('lost', (s) => { s.lives = 0; s.score = 6789; s.best = 67890; }),
  };
  // Every stretch of the level, so each pit, ledge, block, flag and enemy is drawn.
  for (let camera = 0; camera <= Level.arena.x; camera += 320) {
    list[`level at ${camera}`] = scene('playing', (s) => {
      s.camera = camera + 0.4;
      s.goat.x = camera + 384.7;
      s.checkpoint = 0;
    });
  }
  return Object.entries(list);
}

test('render.js and sprites.js draw no curves', () => {
  for (const f of ['src/render.js', 'src/sprites.js']) {
    assert.doesNotMatch(read(f), /\b(arc|arcTo|ellipse|bezierCurveTo|quadraticCurveTo)\b/, f);
  }
});

test('fillRect is the only drawing call on every screen', () => {
  for (const [name, state] of scenes()) {
    const { rects, others } = record(state);
    assert.ok(rects.length > 0, name);
    assert.deepEqual(others, [], name);
  }
});

test('every rectangle sits on the 3×3 art pixel grid', () => {
  for (const [name, state] of scenes()) {
    for (const r of record(state).rects) {
      assert.ok([r.x, r.y, r.w, r.h].every((n) => Number.isInteger(n) && n % 3 === 0), `${name}: ${JSON.stringify(r)}`);
      assert.ok(r.w > 0 && r.h > 0, `${name}: ${JSON.stringify(r)}`);
    }
  }
});

test('every fill comes from a palette of at most 16 colours', () => {
  const colours = Object.values(Sprites().PALETTE);
  assert.ok(colours.length <= 16);
  for (const [name, state] of scenes()) {
    for (const r of record(state).rects) assert.ok(colours.includes(r.fill), `${name}: ${r.fill}`);
  }
});

test('the only transparency is the veil on the paused and lost screens', () => {
  for (const [name, state] of scenes()) {
    const { rects, ctx } = record(state);
    const faint = rects.filter((r) => r.alpha !== 1);
    assert.equal(faint.length, name === 'paused' || name === 'lost' ? 1 : 0, name);
    for (const r of faint) {
      assert.deepEqual([r.x, r.y, r.w, r.h, r.fill], [0, 0, 960, 540, Sprites().PALETTE.k], name);
    }
    assert.equal(ctx.globalAlpha, 1, name);
  }
});

test('sprite and font grids are rectangular and use only known keys', () => {
  const { SPRITES, FONT, PALETTE } = Sprites();
  for (const [name, rows] of Object.entries(SPRITES)) {
    for (const row of rows) {
      assert.equal(row.length, rows[0].length, name);
      for (const key of row) assert.ok(key === '.' || key in PALETTE, `${name}: ${key}`);
    }
  }
  for (const [ch, glyph] of Object.entries(FONT)) assert.match(glyph, /^[#.]{5}(\/[#.]{5}){6}$/, ch);
});

test('every character drawn has a glyph in the pixel font', () => {
  const { FONT } = Sprites();
  for (const [name, state] of scenes()) {
    for (const s of record(state).words) {
      for (const ch of s.toUpperCase()) assert.ok(FONT[ch], `${name}: no glyph for "${ch}" in "${s}"`);
    }
  }
});

test('smoothing is off and the canvas is shown pixelated', () => {
  assert.equal(record(scene('title')).ctx.imageSmoothingEnabled, false);
  assert.match(read('style.css'), /image-rendering:\s*pixelated/);
});

test('the busiest scene stays under 6,000 fillRect calls', () => {
  for (const [name, state] of scenes()) {
    const n = record(state).rects.length;
    assert.ok(n < 6000, `${name}: ${n}`);
  }
});

test('walk frames follow position, and facing mirrors the goat', () => {
  const drawn = (change) => JSON.stringify(record(scene('playing', change)).rects);
  const walk = (x, facing = 1) => (s) => { Object.assign(s.goat, { x, facing, vx: facing * 220 }); };
  assert.equal(drawn(walk(300)), drawn(walk(300)));
  assert.notEqual(drawn(walk(300)), drawn((s) => { s.goat.x = 300; }));
  assert.notEqual(drawn(walk(300)), drawn(walk(300, -1)));
  // The beetle's own rectangles, moved back by how far it has walked, so only its frame can differ.
  const beetle = (dx) => {
    const draw = (enemies) => record(scene('playing', (s) => { s.enemies = enemies; })).rects;
    const base = new Set(draw([]).map((r) => JSON.stringify(r)));
    const one = { ...Logic.createGame(Level).enemies[0], x: 600 + dx };
    return draw([one]).filter((r) => !base.has(JSON.stringify(r))).map((r) => ({ ...r, x: r.x - dx }));
  };
  assert.notDeepEqual(beetle(12), beetle(0));
  assert.deepEqual(beetle(24), beetle(0));
});

test('the goat and enemies stand with their art on the hitbox feet', () => {
  // What one thing adds to the picture is what is drawn with it but not without it.
  const lowest = (withIt, without) => {
    const base = new Set(record(without).rects.map((r) => JSON.stringify(r)));
    return Math.max(...record(withIt).rects.filter((r) => !base.has(JSON.stringify(r))).map((r) => r.y + r.h));
  };
  const empty = () => scene('playing', (s) => { s.enemies = []; s.goat.x = -900; });
  const goat = scene('playing', (s) => { s.enemies = []; });
  assert.equal(lowest(goat, empty()), 441); // 440 px, rounded to the grid
  for (const i of [0, 1]) {
    const one = empty();
    one.enemies = [{ ...Logic.createGame(Level).enemies[i], x: 500, y: 440 - [34, 70][i] }];
    assert.equal(lowest(one, empty()), 441, one.enemies[0].kind);
  }
});

test('the safe-time words end above the dashed frame', () => {
  for (const facing of [1, -1]) {
    const draw = (invuln) => record(scene('playing', (s) => { s.invuln = invuln; s.goat.facing = facing; })).rects;
    const base = new Set(draw(0).map((r) => JSON.stringify(r)));
    const added = draw(60).filter((r) => !base.has(JSON.stringify(r)));
    // The white frame is drawn first; the words start with their dark drop shadow.
    const start = added.findIndex((r) => r.fill === Sprites().PALETTE.k);
    const frame = added.slice(0, start), words = added.slice(start);
    assert.ok(frame.length > 0 && words.length > 0);
    assert.ok(Math.max(...words.map((r) => r.y + r.h)) <= Math.min(...frame.map((r) => r.y)));
  }
});

test('the safe-time words stay on screen at both edges', () => {
  for (const x of [0, Level.width - 44]) {
    const draw = (invuln) => record(scene('playing', (s) => {
      s.camera = x ? Level.arena.x : 0;
      s.goat.x = x;
      s.invuln = invuln;
    })).rects;
    const base = new Set(draw(0).map((r) => JSON.stringify(r)));
    for (const r of draw(60).filter((r) => !base.has(JSON.stringify(r)))) {
      assert.ok(r.x >= 0 && r.x + r.w <= 960, `${x}: ${JSON.stringify(r)}`);
    }
  }
});
