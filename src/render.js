// Draws a game state and words its announcements. Never changes the state. All art is code.
// Everything is a fillRect on a 320×180 grid of art pixels, each 3×3 canvas pixels.
(function (root) {
  'use strict';

  const { PALETTE, SPRITES, FONT } = typeof module !== 'undefined' ? require('./sprites.js') : root.GoatSprites;
  const { TUNING, multiplier, formatTime } = typeof module !== 'undefined' ? require('./logic.js') : root.GoatLogic;
  const P = 3, W = 320, H = 180;
  const G = 147; // the ground line, 440 canvas pixels on the grid
  let c, words, touch;

  // Game pixels to art pixels.
  const art = (n) => Math.round(n / P);

  // All coordinates from here down are art pixels.
  function rect(x, y, w, h, key) {
    if (w <= 0 || h <= 0 || x >= W || y >= H || x + w <= 0 || y + h <= 0) return;
    c.fillStyle = PALETTE[key];
    c.fillRect(x * P, y * P, w * P, h * P);
  }

  // A grid with its top left at (x, y); a run of one colour in a row is one rectangle.
  function sprite(name, x, y, flip) {
    SPRITES[name].forEach((row, j) => {
      const line = flip ? [...row].reverse().join('') : row;
      for (let i = 0, n; i < line.length; i += n) {
        for (n = 1; line[i + n] === line[i]; n++);
        if (line[i] !== '.') rect(x + i, y + j, n, 1, line[i]);
      }
    });
  }
  // Centred on cx with its feet on the given line, so the art matches the hitbox.
  function stand(name, cx, feet, flip) {
    const rows = SPRITES[name];
    sprite(name, Math.round(cx - rows[0].length / 2), feet - rows.length, flip);
  }

  function glyphs(s, x, y, k, key) {
    [...s.toUpperCase()].forEach((ch, n) => {
      FONT[ch].split('/').forEach((row, j) => {
        for (let i = 0, m; i < row.length; i += m) {
          for (m = 1; row[i + m] === row[i]; m++);
          if (row[i] === '#') rect(x + (n * 6 + i) * k, y + j * k, m * k, k, key);
        }
      });
    });
  }
  // y is the middle of the line; k is a whole multiple of the art pixel. A dark drop shadow goes under.
  function text(s, x, y, k = 1, key = 'w', align = 'center') {
    words.push(s);
    const w = (s.length * 6 - 1) * k;
    const left = Math.round(align === 'center' ? x - w / 2 : align === 'right' ? x - w : x);
    const top = Math.round(y - 3.5 * k);
    const d = Math.max(1, Math.round(k / 2));
    glyphs(s, left + d, top + d, k, 'k');
    glyphs(s, left, top, k, key);
  }

  function panel(x, y, w, h) {
    rect(x, y + 1, w, h - 2, 'k'); rect(x + 1, y, w - 2, h, 'k');
    rect(x + 2, y + 1, w - 4, 1, 'u'); rect(x + 2, y + h - 2, w - 4, 1, 'u');
    rect(x + 1, y + 2, 1, h - 4, 'u'); rect(x + w - 2, y + 2, 1, h - 4, 'u');
  }

  function sky(cam) {
    // Flat bands, joined by thin stripes of the next colour.
    rect(0, 0, W, 48, 'n'); rect(0, 48, W, 30, 'v'); rect(0, 78, W, 24, 'p'); rect(0, 102, W, H - 102, 's');
    [[48, 'v', 'n'], [78, 'p', 'v'], [102, 's', 'p']].forEach(([y, below, above]) => {
      rect(0, y - 4, W, 1, below); rect(0, y - 2, W, 1, below); rect(0, y + 1, W, 1, above);
    });
    // Square-edged sun.
    rect(292, 50, 14, 22, 'y'); rect(288, 54, 22, 14, 'y'); rect(290, 52, 18, 18, 'y');
    rect(294, 54, 6, 3, 'w'); rect(292, 57, 3, 5, 'w');
    // Two ranges of peaks, the nearer one scrolling faster. Peaks alternate in height.
    [[0.1, 80, 'u', 113, 0], [0.25, 108, 'n', 87, 40]].forEach(([speed, top, key, span, off]) => {
      const shift = Math.round(cam * speed + off), first = Math.floor(shift / span) - 1;
      for (let i = first; i < first + Math.ceil(W / span) + 3; i++) {
        const mid = i * span - shift + Math.round(span / 2), tip = top - (Math.abs(i) % 2 ? 20 : 0);
        for (let y = tip, n = 0; y < G; y += 3, n++) rect(mid - 3 - n * 4, y, 6 + n * 8, 3, key);
        // Snow cap with a ragged lower edge.
        for (let n = 0; n < 4; n++) rect(mid - 3 - n * 4, tip + n * 3, 6 + n * 8, 3, 'l');
        [-13, -3, 8].forEach((dx, n) => rect(mid + dx, tip + 12, 5, n === 1 ? 5 : 3, 'l'));
        rect(mid - 3, tip, 3, 6, 'w');
      }
    });
  }

  // Calls fn for x0, x0 + step, ... below end, skipping what is left or right of the screen.
  // n counts from x0, so a pattern stays put as the camera moves.
  function repeat(x0, end, step, fn) {
    for (let n = Math.max(0, Math.floor((-20 - x0) / step)); x0 + n * step < Math.min(end, W); n++) {
      fn(x0 + n * step, n);
    }
  }
  function ground(x0, x1) {
    const w = x1 - x0;
    rect(x0, G, w, H - G, 'o');
    rect(x0, G, w, 1, 'k'); rect(x0, G + 1, w, 3, 'g'); rect(x0, G + 4, w, 1, 'e'); rect(x0, G + 5, w, 1, 'k');
    repeat(x0 + 2, x1 - 3, 9, (x) => rect(x, G + 4, 2, 2, 'e'));
    repeat(x0 + 8, x1 - 10, 25, (x, n) => {
      const y = G + (n % 2 ? 20 : 12);
      rect(x + 1, y, 7, 1, 't'); rect(x, y + 1, 9, 3, 'd'); rect(x + 1, y + 4, 7, 1, 'k');
      rect(x + 15, y + (n % 2 ? -9 : 9), 3, 2, 'd');
    });
    rect(x0, G, 1, H - G, 'k'); rect(x1 - 1, G, 1, H - G, 'k');
  }
  function pit(x0, x1) {
    rect(x0, G, x1 - x0, H - G, 'k');
    const n = Math.max(1, Math.floor((x1 - x0) / 7)), w = (x1 - x0) / n;
    for (let i = 0; i < n; i++) {
      const mid = x0 + Math.floor(i * w + w / 2);
      [1, 1, 3, 3, 5, 5].forEach((s, j) => rect(mid - (s >> 1), H - 12 + j * 2, s, 2, j < 2 ? 'w' : 'l'));
    }
    // Striped warning edges.
    [x0 - 10, x1].forEach((e) => {
      rect(e, G, 10, 6, 'y');
      for (let j = 1; j < 5; j++) {
        for (let i = 0; i < 10; i++) if ((i + j) % 5 < 2) rect(e + i, G + j, 1, 1, 'k');
      }
      rect(e, G, 10, 1, 'k'); rect(e, G + 5, 10, 1, 'k');
    });
  }
  function block(x, y, w, h) {
    rect(x, y, w, h, 'k'); rect(x + 1, y + 1, w - 2, h - 2, 'm'); rect(x + 1, y + 1, w - 2, 3, 'l');
    for (let j = y + 9, n = 0; j < y + h - 1; j += 8, n++) {
      rect(x + 1, j, w - 2, 1, 'u');
      for (let i = x + (n % 2 ? 7 : 14); i < x + w - 2; i += 14) rect(i, j - 5, 1, 5, 'u');
    }
  }
  function ledge(x, y, w) {
    rect(x, y, w, 7, 'k'); rect(x + 1, y + 1, w - 2, 2, 'g'); rect(x + 1, y + 3, w - 2, 1, 'e');
    rect(x + 1, y + 4, w - 2, 2, 'o');
    for (let i = x + 6; i < x + w - 4; i += 12) { rect(i, y + 3, 2, 2, 'e'); rect(i + 6, y + 5, 2, 1, 'd'); }
  }
  function gate(x) {
    rect(x, 50, 13, G - 50, 'k'); rect(x + 1, 51, 11, G - 51, 'u'); rect(x + 1, 51, 3, G - 51, 'm');
    for (let y = 62; y < G; y += 16) { rect(x + 1, y, 11, 2, 'k'); rect(x + 5, y + 6, 2, 2, 'l'); }
    rect(x - 2, 46, 17, 5, 'k'); rect(x - 1, 47, 15, 3, 'l');
  }
  const flag = (x, up) => sprite(up ? 'flagUp' : 'flagDown', x - 2, G - 34);

  function safeFrame(cx, feet) {
    const x = cx - 18, y = feet - 32, w = 36, h = 34;
    for (let i = 0; i < w; i += 7) {
      rect(x + i, y, Math.min(4, w - i), 1, 'w'); rect(x + i, y + h - 1, Math.min(4, w - i), 1, 'w');
    }
    for (let j = 0; j < h; j += 7) {
      rect(x, y + j, 1, Math.min(4, h - j), 'w'); rect(x + w - 1, y + j, 1, Math.min(4, h - j), 'w');
    }
  }

  // The shield: a solid eight-sided ring with a stud at each point, unlike the dashed safe-time frame.
  function shieldRing(cx, mid) {
    const R = 22, k = 9;
    for (const [key, o] of [['k', 1], ['l', 0]]) {
      const a = R + o;
      rect(cx - k, mid - a, k * 2, 2, key); rect(cx - k, mid + a - 2, k * 2, 2, key);
      rect(cx - a, mid - k, 2, k * 2, key); rect(cx + a - 2, mid - k, 2, k * 2, key);
      for (let i = 0; i <= R - k - 2; i++) {
        for (const dx of [-1, 1]) for (const dy of [-1, 1]) rect(cx + dx * (k + i) - 1, mid + dy * (a - i) - 1, 2, 2, key);
      }
    }
    for (const [dx, dy] of [[0, -R], [0, R - 2], [-R, -1], [R - 2, -1]]) {
      rect(cx + dx - 2, mid + dy - 1, 5, 4, 'k'); rect(cx + dx - 1, mid + dy, 3, 2, 'w');
    }
  }
  function streaks(cx, feet, facing) {
    [[-24, 34, 'w'], [-19, 44, 't'], [-13, 28, 'w'], [-7, 40, 't']].forEach(([dy, len, key]) =>
      rect(facing > 0 ? cx - 17 - len : cx + 17, feet + dy, len, 2, key));
  }
  function puff(cx, feet) {
    [[-14, 2, 8, 4], [-9, 0, 9, 6], [2, 1, 10, 5], [10, 3, 7, 3], [-4, 7, 6, 3]].forEach(([x, y, w, h]) => {
      rect(cx + x - 1, feet + y, w + 2, h, 'u'); rect(cx + x, feet + y - 1, w, h, 'l');
      rect(cx + x + 1, feet + y - 1, w - 3, 2, 'w');
    });
  }

  // Centred on the hitbox. The grids face left.
  function hawk(e, cx, mid) {
    const name = e.mode === 'warn' ? 'hawkWarn' : e.mode === 'swoop' ? 'hawkDive'
      : Math.floor(e.x / 18) % 2 ? 'hawk2' : 'hawk1';
    sprite(name, cx - 13, mid - 7, e.dir > 0);
    if (e.mode !== 'warn') return;
    rect(cx - 3, mid - 22, 7, 13, 'k'); rect(cx - 1, mid - 20, 3, 6, 'y'); rect(cx - 1, mid - 13, 3, 2, 'y');
  }

  function wave(x) {
    sprite('wave', x - 10, G - 12);
    for (const [dy, w] of [[-9, 9], [-5, 14], [-2, 8]]) rect(x + 11, G + dy, w, 1, 'w');
  }

  const visible = (camera, x, w) => x + w > camera - 140 && x < camera + W * P + 140;

  // Speed lines trail behind a raider.
  function raider(r, cx, feet) {
    stand(Math.floor(r.x / 12) % 2 ? 'raider2' : 'raider1', cx, feet, r.dir > 0);
    [[-8, 9], [-5, 13], [-2, 7]].forEach(([dy, w]) => rect(r.dir > 0 ? cx - 15 - w : cx + 15, feet + dy, w, 1, 'w'));
  }

  // A blinking mark on the edge a raider will come from; its arrow points the way it will run.
  function warning(side) {
    const left = side < 0, x = left ? 3 : W - 25, y = G - 30;
    panel(x, y, 22, 24);
    rect(x + 2, y + 2, 18, 20, 'r');
    rect(x + 9, y + 4, 4, 10, 'y'); rect(x + 9, y + 16, 4, 4, 'y');
    for (let i = 0; i < 6; i++) rect(left ? x + 30 - i : x - 9 + i, y + 12 - i, 1, i * 2 + 1, 'y');
  }

  // Walk frames follow position, so they stop when the walker stops.
  function goatFrame(g) {
    if (!g.onGround) return 'goatJump';
    if (!g.vx) return 'goatStand';
    return Math.sin(g.x / 14) > 0 ? 'goatWalk1' : 'goatWalk2';
  }
  // A throw shows over a dash, and a dash over the jump, run and idle frames.
  function goatPose({ goat: g, cooldown }) {
    if (cooldown > TUNING.shotCooldown - TUNING.throwFrames) return g.onGround ? 'goatThrow' : 'goatThrowAir';
    return g.dash ? 'goatDash' : goatFrame(g);
  }

  function world(state) {
    const { level, camera, goat: g, boss } = state;
    const cam = art(camera);
    const sx = (x) => art(x) - cam;
    sky(cam);
    for (const [x0, x1] of level.ground) ground(sx(x0), sx(x1));
    // Pits go on after the ground, so their warning edges are not painted over.
    level.ground.slice(1).forEach(([x], i) => {
      const from = level.ground[i][1];
      if (visible(camera, from, x - from)) pit(sx(from), sx(x));
    });
    for (const b of level.blocks) {
      if (visible(camera, b.x, b.w)) block(sx(b.x), art(b.y), art(b.w), art(b.y + b.h) - art(b.y));
    }
    for (const l of level.ledges) {
      if (visible(camera, l.x, l.w)) ledge(sx(l.x), art(l.y), art(l.w));
    }
    level.checkpoints.forEach((x, i) => visible(camera, x, 50) && flag(sx(x), i <= state.checkpoint));
    if (boss.active) gate(sx(level.arena.x) - 2);
    for (const e of state.enemies) {
      if (e.hp <= 0 || !visible(camera, e.x, e.w)) continue;
      const cx = sx(e.x + e.w / 2), feet = art(e.y + e.h);
      // The beetle grid faces left.
      if (e.kind === 'hawk') hawk(e, cx, art(e.y + e.h / 2));
      else if (e.kind === 'beetle') stand(Math.floor(e.x / 12) % 2 ? 'beetle2' : 'beetle1', cx, feet, e.dir > 0);
      else stand('thistle', cx, feet);
    }
    for (const r of state.raiders) raider(r, sx(r.x + r.w / 2), art(r.y + r.h));
    if (boss.hp > 0 && visible(camera, boss.x, boss.w)) {
      const face = boss.hp < boss.maxHp / 2 ? 'golemCracked' : 'golemCalm';
      stand(face, sx(boss.x + boss.w / 2), art(boss.y + boss.h));
    }
    for (const coin of state.coins) {
      if (!coin.taken && visible(camera, coin.x, coin.w)) sprite('coin', sx(coin.x + coin.w / 2) - 5, art(coin.y + coin.h / 2) - 5);
    }
    for (const p of state.powerups) {
      if (p.taken || !visible(camera, p.x, p.w)) continue;
      const name = p.kind === 'spread' ? 'powerSpread' : 'powerShield';
      sprite(name, sx(p.x + p.w / 2) - 8, art(p.y + p.h / 2) - 7);
    }
    const lost = state.status === 'lost';
    // The last life can end down a pit, below the screen: the lost screen still shows the goat.
    const cx = sx(g.x + g.w / 2), feet = lost ? Math.min(art(g.y + g.h), H) : art(g.y + g.h);
    if (g.dash) streaks(cx, feet, g.facing);
    if (state.puff) puff(sx(state.puff.x), art(state.puff.y));
    const hurt = lost || state.invuln > TUNING.safe - TUNING.hurtFrames;
    stand(hurt ? 'goatHurt' : goatPose(state), cx, feet, g.facing < 0);
    if (state.power.shield) shieldRing(cx, feet - 15);
    if (state.flagShow) {
      const flagX = sx(level.checkpoints[state.checkpoint]) + 6;
      text('Checkpoint', Math.min(Math.max(flagX, 32), W - 32), G - 46, 1, 'y');
    }
    if (state.invuln > 0) {
      safeFrame(cx, feet);
      // Kept whole at both edges: the first spawn point is by the left one.
      text('Safe for 2 seconds', Math.min(Math.max(cx, 62), W - 62), feet - 40);
    }
    // Shurikens spin as they fly.
    for (const s of state.shots) sprite(Math.floor(s.x / 24) % 2 ? 'star2' : 'star1', sx(s.x) - 4, art(s.y) - 4);
    for (const h of state.hazards) {
      if (h.kind === 'wave') wave(sx(h.x));
      else if (h.kind === 'seed') sprite('seed', sx(h.x) - 4, art(h.y) - 4);
      else sprite('rock', sx(h.x) - (h.vx > 0 ? 10 : 7), art(h.y) - 7, h.vx > 0);
    }
    for (const r of state.raids) {
      if (r.warn > 0 && Math.floor((TUNING.raidWarn - r.warn) / 6) % 2 === 0) warning(r.side);
    }
  }

  const points = (n) => n.toLocaleString('en-US');

  // Each active power-up under the lives, the combo under the score, each with a draining bar.
  function timers(state) {
    Object.entries(state.power).forEach(([kind, left], i) => {
      const y = 26 + i * 25, spread = kind === 'spread';
      panel(4, y, 72, 23);
      text(spread ? 'TRIPLE STAR' : 'SHIELD', 8, y + 8, 1, 'w', 'left');
      rect(8, y + 14, 64, 5, 'k');
      rect(9, y + 15, Math.round((62 * left) / TUNING[`${kind}Frames`]), 3, spread ? 'r' : 'l');
    });
    const times = multiplier(state.combo);
    if (times === 1) return;
    panel(248, 26, 68, 23);
    text(`COMBO ×${times}`, 311, 34, 1, 'y', 'right');
    rect(253, 40, 58, 5, 'k');
    rect(254, 41, Math.round((56 * state.comboTime) / TUNING.comboFrames), 3, 'y');
  }

  function hud(state) {
    timers(state);
    panel(4, 4, 82, 19);
    text('LIVES', 9, 13, 1, 'w', 'left');
    for (let i = 0; i < 3; i++) {
      if (i < state.lives) sprite('head', 41 + i * 14, 7);
      else sprite('cross', 43 + i * 14, 9);
    }
    panel(234, 4, 82, 19);
    text(`SCORE ${points(state.score)}`, 311, 13, 1, 'w', 'right');
    const { boss } = state;
    if (boss.active) {
      const share = boss.hp / boss.maxHp, fill = Math.round(152 * share);
      const y = touch ? 30 : 26; // clear of the touch buttons
      panel(77, y, 166, 23);
      text(share < 0.5 ? 'GRUMBLECRAG · CRACKED' : 'GRUMBLECRAG', 160, y + 7);
      rect(83, y + 13, 154, 7, 'w'); rect(84, y + 14, 152, 5, 'k');
      rect(84, y + 14, fill, 5, 'r'); rect(84, y + 14, fill, 1, 's');
      rect(159, y + 12, 2, 9, 'w'); // the halfway mark
    }
  }

  function veil(alpha) {
    c.globalAlpha = alpha;
    rect(0, 0, W, H, 'k');
    c.globalAlpha = 1;
  }
  // The key table. Touch buttons are labelled, so it is not drawn for them.
  function controls(y) {
    if (touch) return;
    panel(50, y - 12, 220, 61);
    [['Move', '← →  or  A D'], ['Jump', '↑ or W, again in air'], ['Dash', 'Shift  or  K'], ['Throw', 'Space  or  J'],
      ['Pause', 'P  or  Esc']].forEach((r, i) => {
      text(r[0], 62, y - 3 + i * 11, 1, 'y', 'left');
      text(r[1], 124, y - 3 + i * 11, 1, 'w', 'left');
    });
  }

  function best(state, x, y) {
    if (state.best > 0) text(`Best score ${points(state.best)}`, x, y, 1, 'y');
  }

  const screens = {
    title(state) {
      sky(0); ground(0, W);
      stand('goatStand', 30, G); stand('beetle1', 266, G); stand('thistle', 298, G);
      // Lower in touch mode, clear of the buttons at the top.
      text('GOAT RUN', 160, touch ? 48 : 30, 5, 'y');
      text('Climb the mountain. Topple Grumblecrag.', 160, touch ? 75 : 55);
      if (!touch && !state.heard && !state.muted) {
        panel(64, 61, 192, 13);
        text('Any other key starts the music', 160, 67, 1, 'y');
      }
      controls(87);
      best(state, 160, 140);
      if (touch) {
        panel(72, 88, 176, 24);
        text('Tap to start', 160, 100, 2);
      } else {
        panel(84, 152, 152, 24);
        text('Press Enter', 160, 164, 2);
      }
    },
    playing(state) { world(state); hud(state); },
    paused(state) {
      world(state); hud(state); veil(0.7);
      text('PAUSED', 160, 46, 4, 'y');
      controls(80);
      if (touch) text('Tap Resume', 160, 96, 2);
      else text('Press P or Esc to resume', 160, 148);
    },
    won(state) {
      sky(300); ground(0, W);
      // The summit rock pile.
      [[222, G], [238, G], [253, G], [231, G - 10], [245, G - 10]].forEach(([x, y]) => stand('boulder', x, y));
      stand('goatStand', 238, G - 22, true);
      flag(292, true);
      ending(state, 'SUMMIT REACHED!', 'y', 152, 115, 'Press Enter to play again');
    },
    lost(state) {
      world(state); veil(0.82);
      ending(state, 'OUT OF LIVES', 's', 160, 160, 'Press Enter to try again');
    },
  };

  // The end screens leave the band below y 100 to the share block. In touch mode the lines sit
  // lower, clear of the buttons at the top.
  function ending(state, title, key, titleX, x, keys) {
    const [head, time, score, top, again] = touch ? [40, 59, 76, 89, 98] : [30, 53, 73, 86, 97];
    text(title, titleX, head, 3, key);
    text(`Time ${formatTime(state.frames)}`, x, time, 2);
    text(`Score ${points(state.score)}`, x, score, 2);
    best(state, x, top);
    text(touch ? 'Tap to play again' : keys, x, again);
  }

  // Bottom right on every screen, one width in both states.
  function hint(muted) {
    panel(238, 164, 78, 13);
    text('M', 242, 170, 1, 'y', 'left');
    text(muted ? 'Sound off' : 'Sound on', 258, 170, 1, muted ? 'l' : 'w', 'left');
  }

  // Returns the words it wrote: pixel text cannot be read back from the canvas.
  function draw(context, state) {
    c = context;
    words = [];
    touch = !!state.touch;
    c.imageSmoothingEnabled = false;
    screens[state.status](state);
    if (!touch) hint(state.muted); // the sound button names the state
    return words;
  }

  // What the live region says for a game event, or null to stay quiet.
  function announce(event, state) {
    const score = points(state.score);
    const top = state.best > 0 ? ` Best score ${points(state.best)}.` : '';
    const time = formatTime(state.frames);
    const again = (keys) => (state.touch ? 'Tap to play again.' : keys);
    const start = state.touch ? 'Tap to start.' : 'Press Enter to start.';
    const words = {
      // The page already says how to start with a key, so only news is announced then.
      loaded: top || state.touch ? `Goat Run.${top} ${start}` : null,
      started: 'Game started.',
      paused: 'Paused.',
      resumed: 'Resumed.',
      muted: 'Sound off.',
      unmuted: 'Sound on.',
      lifeLost: `Life lost. ${state.lives} ${state.lives === 1 ? 'life' : 'lives'} left.`,
      bossArena: 'Boss arena. Grumblecrag appears.',
      checkpoint: 'Checkpoint reached.',
      powerup: state.took === 'spread' ? 'Triple star.' : 'Shield up.',
      raid: `Enemy from the ${state.raidSide < 0 ? 'left' : 'right'}.`,
      shieldDown: 'Shield down.',
      bossPhase: 'Grumblecrag cracks open. Phase two.',
      won: `You won. Time ${time}, score ${score}.${top} ${again('Press Enter to play again.')}`,
      lost: `Game over. Time ${time}, score ${score}.${top} ${again('Press Enter to try again.')}`,
    };
    return words[event] || null;
  }

  const api = { draw, announce };
  if (typeof module !== 'undefined') module.exports = api;
  else root.GoatRender = api;
})(this);
