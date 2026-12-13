// Game rules: physics, collisions, scoring, lives and states. No DOM, canvas, clock or randomness.
(function (root) {
  'use strict';

  const STEP = 1 / 60;
  // Every tunable number. Speeds are px/s, gravity px/s², timers are frames (60 a second).
  const TUNING = {
    viewW: 960, viewH: 540, cameraLead: 384, arenaPan: 16,
    gravity: 1800, run: 220, jump: 680, jumpCut: 220,
    lives: 3, safe: 120, hurtFrames: 30, // the hurt picture, at the start of the safe time
    airJump: 600, dashSpeed: 700, dashFrames: 10, dashCooldown: 45,
    shotCooldown: 12, shotSpeed: 700, throwFrames: 8,
    raidWarn: 30, raidGap: 200, raiderSpeed: 300, raiderHop: 560,
    comboFrames: 180, comboTiers: [5, 10, 15], // items for ×2, ×3, ×4
    spreadFrames: 600, shieldFrames: 360, spreadVy: 180,
    checkpointFrames: 90, puffFrames: 12,
    hawkSpeed: 90, hawkFirst: 60, hawkEvery: 150, hawkRange: 300, hawkWarn: 30, hawkDive: 40, hawkDip: 78,
    beetleSpeed: 70,
    thistleEvery: 120, thistleFirst: 60, thistleRange: 600, seedFlight: 1.1, seedGravity: 900,
    bossHp: 70, bossHop: 600, rockFlight: 1.0,
    bossHopEvery: [110, 70], bossThrowEvery: [100, 60], // [calm, below half health]
    roarFrames: 60, waveSpeed: 320, volleyEvery: 3, volleySpread: 200,
    score: { coin: 50, beetle: 100, thistle: 200, hawk: 300, raider: 100, boss: 5000 },
  };
  const SIZE = {
    goat: [44, 52], beetle: [52, 34], raider: [52, 34], thistle: [44, 70], hawk: [66, 36], boss: [150, 170],
    coin: [30, 30], powerup: [48, 42], wave: [48, 24],
  };
  const HP = { beetle: 2, thistle: 3, hawk: 1 };

  const overlaps = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const solids = (level) => level.ground
    .map(([x0, x1]) => ({ x: x0, y: level.spawn.y, w: x1 - x0, h: 400 }))
    .concat(level.blocks);

  function newGoat(x, feet) {
    const [w, h] = SIZE.goat;
    return {
      x, y: feet - h, w, h, vx: 0, vy: 0, facing: 1, onGround: true,
      airJump: true, dash: 0, dashReady: true, dashWait: 0,
    };
  }

  function newEnemy(e) {
    const [w, h] = SIZE[e.kind];
    const range = e.range || 0;
    const enemy = {
      kind: e.kind, x: e.x, y: e.y - h, w, h, hp: HP[e.kind], dir: -1,
      spawnX: e.x, min: e.x - range, max: e.x + range, timer: TUNING.thistleFirst,
    };
    // A hawk's y is where it patrols; it also has a mode: patrol, warn or swoop.
    if (e.kind === 'hawk') Object.assign(enemy, { homeY: enemy.y, mode: 'patrol', timer: 0, wait: TUNING.hawkFirst });
    return enemy;
  }

  // A box of one of the SIZEs, centred on a point.
  function item(size, x, y) {
    const [w, h] = SIZE[size];
    return { x: x - w / 2, y: y - h / 2, w, h, taken: false };
  }

  function newBoss(level, hp) {
    const [w, h] = SIZE.boss;
    return {
      x: level.arena.x + level.arena.w - w - 80, y: level.spawn.y - h, w, h, vx: 0, vy: 0,
      hp, maxHp: TUNING.bossHp, active: false, onGround: true, hops: 0, roar: 0, throws: 0,
      hopTimer: TUNING.bossHopEvery[0], throwTimer: TUNING.bossThrowEvery[0],
    };
  }

  function createGame(level) {
    return {
      level, status: 'title', events: [], lives: TUNING.lives, score: 0, best: 0, frames: 0,
      // warn counts down from the trigger to the raider's arrival.
      raids: (level.raids || []).map((r) => ({ ...r, done: false, warn: 0 })), raiders: [], raidSide: 0,
      goat: newGoat(level.spawn.x, level.spawn.y),
      camera: 0, checkpoint: -1, invuln: 0, cooldown: 0, jumpHeld: false,
      shots: [], hazards: [], enemies: level.enemies.concat(level.fliers || []).map(newEnemy),
      boss: newBoss(level, TUNING.bossHp),
      coins: (level.coins || []).map(([x, y]) => item('coin', x, y)),
      powerups: (level.powerups || []).map((p) => ({ kind: p.kind, ...item('powerup', p.x, p.y) })),
      // power holds the frames left of each active power-up, in the order taken.
      combo: 0, comboTime: 0, power: {}, took: null, phaseTwo: false, flagShow: 0, puff: null,
    };
  }

  function pause(state) {
    if (state.status !== 'playing') return;
    state.status = 'paused';
    state.events.push('paused');
  }

  // Turns elapsed seconds into whole steps; a long stall is capped, not replayed.
  function advance(acc, elapsed) {
    acc += Math.min(elapsed, 0.1);
    let steps = 0;
    while (acc >= STEP - 0.001) {
      acc -= STEP;
      steps++;
    }
    return { steps, acc };
  }

  function step(state, input) {
    state.events = [];
    const { status } = state;
    if (input.start && (status === 'title' || status === 'won' || status === 'lost')) {
      if (status !== 'title') Object.assign(state, createGame(state.level), { best: state.best });
      state.status = 'playing';
      state.events.push('started');
    } else if (input.pause && status === 'paused') {
      state.status = 'playing';
      state.events.push('resumed');
    } else if (input.pause && status === 'playing') {
      pause(state);
    } else if (status === 'playing') {
      update(state, input);
      // After the whole step, so every point of a run that just ended counts.
      if (state.status !== 'playing') state.best = Math.max(state.best, state.score);
    }
    return state;
  }

  function tick(state) {
    if (state.invuln > 0) state.invuln--;
    if (state.comboTime > 0 && --state.comboTime === 0) state.combo = 0;
    for (const kind of Object.keys(state.power)) {
      if (--state.power[kind] > 0) continue;
      delete state.power[kind];
      if (kind === 'shield') state.events.push('shieldDown');
    }
    if (state.flagShow > 0) state.flagShow--;
    if (state.puff && --state.puff.t === 0) state.puff = null;
  }

  function update(state, input) {
    state.frames++;
    tick(state);
    moveGoat(state, input);
    collect(state);
    shoot(state, input);
    enterArena(state);
    reachCheckpoints(state);
    moveEnemies(state);
    moveRaiders(state);
    raid(state);
    moveBoss(state);
    moveShots(state);
    if (state.status === 'playing') harm(state);
  }

  // Moves a body one step, resolving solids on each axis. Ledges only catch a falling body from above.
  function moveBody(body, level, ledges) {
    const walls = solids(level);
    body.x += body.vx * STEP;
    for (const s of walls) {
      if (overlaps(body, s)) body.x = body.vx > 0 ? s.x - body.w : s.x + s.w;
    }
    const wasFeet = body.y + body.h;
    body.vy += TUNING.gravity * STEP;
    body.y += body.vy * STEP;
    body.onGround = false;
    for (const s of walls) {
      if (!overlaps(body, s)) continue;
      if (body.vy > 0) {
        body.y = s.y - body.h;
        body.onGround = true;
      } else {
        body.y = s.y + s.h;
      }
      body.vy = 0;
    }
    if (body.vy <= 0) return;
    for (const l of ledges) {
      const feet = body.y + body.h;
      if (wasFeet <= l.y && feet >= l.y && body.x < l.x + l.w && body.x + body.w > l.x) {
        body.y = l.y - body.h;
        body.vy = 0;
        body.onGround = true;
      }
    }
  }

  function moveGoat(state, input) {
    const { goat, level } = state;
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (dir && !goat.dash) goat.facing = dir;

    if (goat.dashWait > 0) goat.dashWait--;
    const jumping = input.jump && !state.jumpHeld && (goat.onGround || goat.airJump);
    // Pressed together with a jump, the jump wins and the dash is not spent.
    if (input.dash && !jumping && !goat.dash && goat.dashReady && !goat.dashWait) {
      goat.dash = TUNING.dashFrames;
      goat.dashWait = TUNING.dashCooldown;
      goat.dashReady = false;
      state.events.push('dash');
    }
    if (jumping) {
      if (goat.onGround) {
        goat.vy = -TUNING.jump;
        state.events.push('jump');
      } else {
        goat.vy = -TUNING.airJump;
        goat.airJump = false;
        state.puff = { x: goat.x + goat.w / 2, y: goat.y + goat.h, t: TUNING.puffFrames };
        state.events.push('airJump');
      }
      goat.dash = 0;
    }
    if (!input.jump && goat.vy < -TUNING.jumpCut) goat.vy = -TUNING.jumpCut;
    state.jumpHeld = !!input.jump;

    goat.vx = goat.dash ? goat.facing * TUNING.dashSpeed : dir * TUNING.run;
    const { y } = goat;
    moveBody(goat, level, level.ledges);
    if (goat.dash) {
      // Flat: no falling, though running off an edge still leaves the ground.
      goat.onGround = goat.onGround && goat.y === y;
      goat.y = y;
      goat.vy = 0;
      goat.dash--;
    }
    if (goat.onGround) {
      goat.airJump = true;
      goat.dashReady = true;
    }

    const left = state.boss.active ? level.arena.x : state.camera;
    goat.x = clamp(goat.x, left, level.width - goat.w);
    if (state.boss.active) {
      state.camera = Math.min(level.arena.x, state.camera + TUNING.arenaPan);
    } else {
      const ahead = Math.min(goat.x - TUNING.cameraLead, level.width - TUNING.viewW);
      state.camera = Math.max(state.camera, ahead);
    }
  }

  const multiplier = (combo) => 1 + TUNING.comboTiers.filter((n) => combo >= n).length;

  // A coin or a defeated enemy: one more in the combo, worth that much more.
  function reward(state, points) {
    state.combo++;
    state.comboTime = TUNING.comboFrames;
    state.score += points * multiplier(state.combo);
  }

  function collect(state) {
    const { goat } = state;
    for (const coin of state.coins) {
      if (coin.taken || !overlaps(goat, coin)) continue;
      coin.taken = true;
      reward(state, TUNING.score.coin);
      state.events.push('coin');
    }
    for (const p of state.powerups) {
      if (p.taken || !overlaps(goat, p)) continue;
      p.taken = true;
      state.power[p.kind] = TUNING[`${p.kind}Frames`];
      state.took = p.kind;
      state.events.push('powerup');
    }
  }

  function shoot(state, input) {
    if (state.cooldown > 0) state.cooldown--;
    if (!input.shoot || state.cooldown > 0) return;
    const g = state.goat;
    for (const vy of state.power.spread ? [0, -TUNING.spreadVy, TUNING.spreadVy] : [0]) {
      state.shots.push({ x: g.facing > 0 ? g.x + g.w : g.x, y: g.y + g.h - 30, vx: g.facing * TUNING.shotSpeed, vy });
    }
    state.cooldown = TUNING.shotCooldown;
    state.events.push('shot');
  }

  function enterArena(state) {
    const { boss, level } = state;
    if (boss.active || state.goat.x < level.arena.x + 20) return;
    boss.active = true;
    clearRaids(state);
    state.events.push('bossArena');
  }

  function clearRaids(state) {
    state.raiders = [];
    for (const r of state.raids) r.warn = 0;
  }

  // The nearest x, going outwards from the given one, where a raider stands on clear ground.
  function footing(level, x, side) {
    const [w] = SIZE.raider;
    const spots = level.ground.map(([a, b]) => {
      let at = side < 0 ? Math.min(x, b - w) : Math.max(x, a);
      // Step out past any block in the way.
      for (const k of side < 0 ? [...level.blocks].reverse() : level.blocks) {
        if (at < k.x + k.w && at + w > k.x) at = side < 0 ? k.x - w : k.x + k.w;
      }
      return at >= a && at + w <= b ? at : null;
    }).filter((at) => at !== null);
    if (!spots.length) return null;
    return side < 0 ? Math.max(...spots) : Math.min(...spots);
  }

  // Just off screen on its side, and never close to the goat.
  function spawnRaider(state, side) {
    const { goat, level } = state;
    const [w, h] = SIZE.raider;
    const from = side < 0
      ? Math.min(state.camera - w, goat.x - TUNING.raidGap - w)
      : Math.max(state.camera + TUNING.viewW, goat.x + goat.w + TUNING.raidGap);
    const x = footing(level, from, side);
    if (x === null) return;
    state.raiders.push({
      kind: 'raider', x, y: level.spawn.y - h, w, h, vx: -side * TUNING.raiderSpeed, vy: 0,
      dir: -side, hp: 1, onGround: true,
    });
  }

  function raid(state) {
    if (state.boss.active) return;
    for (const r of state.raids) {
      if (!r.done && state.goat.x >= r.at) {
        r.done = true;
        // A goat put far past a trigger (never by running) does not set it off.
        if (state.goat.x > r.at + 100) continue;
        r.warn = TUNING.raidWarn;
        state.raidSide = r.side;
        state.events.push('raid');
      } else if (r.warn > 0 && --r.warn === 0) {
        spawnRaider(state, r.side);
      }
    }
  }

  // A pit just ahead, or a block too tall to run into.
  function mustHop(r, level) {
    const front = r.dir > 0 ? r.x + r.w : r.x;
    const next = front + r.dir * TUNING.raiderSpeed * STEP;
    const floor = solids(level).some((s) => next >= s.x && next <= s.x + s.w && s.y >= r.y + r.h);
    const ahead = { x: r.dir > 0 ? front : front - 60, y: r.y, w: 60, h: r.h - 1 };
    return !floor || level.blocks.some((b) => overlaps(ahead, b));
  }

  function moveRaiders(state) {
    const { level, camera } = state;
    state.raiders = state.raiders.filter((r) => {
      if (r.onGround && mustHop(r, level)) r.vy = -TUNING.raiderHop;
      moveBody(r, level, []);
      const past = r.dir > 0 ? r.x > camera + TUNING.viewW : r.x + r.w < camera;
      return !past && r.y <= TUNING.viewH;
    });
  }

  function reachCheckpoints(state) {
    const before = state.checkpoint;
    state.level.checkpoints.forEach((x, i) => {
      if (i <= state.checkpoint || state.goat.x < x) return;
      state.checkpoint = i;
    });
    if (state.checkpoint === before) return;
    state.flagShow = TUNING.checkpointFrames;
    state.events.push('checkpoint');
  }

  const onScreen = (state, o) => o.x + o.w > state.camera - 60 && o.x < state.camera + TUNING.viewW + 60;

  // A thrown object that lands on the target after `flight` seconds.
  function lob(kind, from, to, flight, gravity, r) {
    return {
      kind, r, x: from.x, y: from.y, gravity,
      vx: (to.x - from.x) / flight,
      vy: (to.y - from.y) / flight - (gravity * flight) / 2,
    };
  }

  const middle = (b) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });

  function moveEnemies(state) {
    for (const e of state.enemies) {
      if (e.hp <= 0 || !onScreen(state, e)) continue;
      if (e.kind === 'hawk') {
        moveHawk(state, e);
      } else if (e.kind === 'beetle') {
        if (e.max === e.min) continue;
        e.x = clamp(e.x + e.dir * TUNING.beetleSpeed * STEP, e.min, e.max);
        if (e.x === e.min || e.x === e.max) e.dir = -e.dir;
      } else if (--e.timer <= 0) {
        e.timer = TUNING.thistleEvery;
        if (Math.abs(state.goat.x - e.x) > TUNING.thistleRange) continue;
        const head = { x: e.x + e.w / 2, y: e.y + 12 };
        state.hazards.push(lob('seed', head, middle(state.goat), TUNING.seedFlight, TUNING.seedGravity, 10));
      }
    }
  }

  // Patrols, stops to warn, then dives in a V through where the goat was and patrols again.
  function moveHawk(state, e) {
    if (e.wait > 0) e.wait--;
    const toGoat = middle(state.goat).x - middle(e).x;
    if (e.mode === 'patrol') {
      // A swoop can leave it outside its patrol; then it flies back in.
      if (e.x <= e.min) e.dir = 1;
      else if (e.x >= e.max) e.dir = -1;
      e.x += e.dir * TUNING.hawkSpeed * STEP;
      if (!e.wait && Math.abs(toGoat) <= TUNING.hawkRange) {
        e.mode = 'warn';
        e.timer = TUNING.hawkWarn;
        e.wait = TUNING.hawkEvery;
        e.dir = toGoat < 0 ? -1 : 1;
      }
    } else if (e.mode === 'warn') {
      if (--e.timer > 0) return;
      e.mode = 'swoop';
      e.from = e.x;
      e.reach = toGoat;
      e.dir = toGoat < 0 ? -1 : 1;
    } else {
      const t = ++e.timer / TUNING.hawkDive; // 0 to 2, lowest at 1
      e.x = e.from + e.reach * t;
      e.y = e.homeY + TUNING.hawkDip * (1 - Math.abs(t - 1));
      if (e.timer >= TUNING.hawkDive * 2) e.mode = 'patrol';
    }
  }

  function moveBoss(state) {
    const { boss, level, goat } = state;
    if (!boss.active || boss.hp <= 0) return;
    const angry = boss.hp < boss.maxHp / 2 ? 1 : 0;
    if (angry && !state.phaseTwo) {
      state.phaseTwo = true;
      boss.roar = TUNING.roarFrames;
      state.events.push('bossPhase');
    }
    const roaring = boss.roar > 0;
    if (roaring) boss.roar--;
    // It keeps to the right of the arena, so there is always room to stand on the left.
    const lo = level.arena.x + 360;
    const hi = level.arena.x + level.arena.w - boss.w - 20;
    if (!roaring && boss.onGround && --boss.hopTimer <= 0) {
      boss.hopTimer = TUNING.bossHopEvery[angry];
      const target = boss.hops++ % 2 ? hi : lo;
      const airtime = (2 * TUNING.bossHop) / TUNING.gravity;
      boss.vx = clamp((target - boss.x) / airtime, -300, 300);
      boss.vy = -TUNING.bossHop;
    }
    const airborne = !boss.onGround;
    moveBody(boss, level, []);
    boss.x = clamp(boss.x, lo, hi);
    if (boss.onGround) boss.vx = 0;
    if (roaring) return;
    if (airborne && boss.onGround && state.phaseTwo) {
      const y = level.spawn.y - SIZE.wave[1] / 2;
      state.hazards.push({ kind: 'wave', x: boss.x, y, vx: -TUNING.waveSpeed, vy: 0 });
    }
    if (--boss.throwTimer <= 0) {
      boss.throwTimer = TUNING.bossThrowEvery[angry];
      const hand = { x: boss.x, y: boss.y + 30 };
      const volley = state.phaseTwo && ++boss.throws % TUNING.volleyEvery === 0;
      for (const off of volley ? [-TUNING.volleySpread, 0, TUNING.volleySpread] : [0]) {
        const to = { x: middle(goat).x + off, y: middle(goat).y };
        state.hazards.push(lob('rock', hand, to, TUNING.rockFlight, TUNING.seedGravity, 20));
      }
      state.events.push('throw');
    }
  }

  // A hazard's box, shrunk by k. Seeds and rocks are round, the wave is not.
  function box(h, k = 1) {
    const [w, height] = h.kind === 'wave' ? SIZE.wave : [h.r * 2, h.r * 2];
    return { x: h.x - (w * k) / 2, y: h.y - (height * k) / 2, w: w * k, h: height * k };
  }

  function moveShots(state) {
    const walls = solids(state.level);
    const { boss } = state;
    state.shots = state.shots.filter((shot) => {
      const from = { x: shot.x, y: shot.y };
      shot.x += shot.vx * STEP;
      shot.y += (shot.vy || 0) * STEP;
      // The box covers the whole path this step, so nothing is skipped over.
      const path = {
        x: Math.min(from.x, shot.x) - 8, y: Math.min(from.y, shot.y) - 4,
        w: Math.abs(shot.x - from.x) + 16, h: Math.abs(shot.y - from.y) + 8,
      };
      if (walls.some((s) => overlaps(path, s))) return false;
      const enemy = state.enemies.concat(state.raiders).find((e) => e.hp > 0 && overlaps(path, e));
      if (enemy) {
        state.events.push('hit');
        if (--enemy.hp === 0) reward(state, TUNING.score[enemy.kind]);
        return false;
      }
      if (boss.active && boss.hp > 0 && overlaps(path, boss)) {
        state.events.push('hit');
        if (--boss.hp === 0) win(state);
        return false;
      }
      return shot.x > state.camera - 20 && shot.x < state.camera + TUNING.viewW + 20;
    });
    state.raiders = state.raiders.filter((r) => r.hp > 0);

    state.hazards = state.hazards.filter((h) => {
      h.vy += (h.gravity || 0) * STEP;
      h.x += h.vx * STEP;
      h.y += h.vy * STEP;
      // A wave is gone once it has left the screen.
      if (h.kind === 'wave' && h.x < state.camera - 60) return false;
      const path = box(h);
      return h.y < TUNING.viewH + 40 && !walls.some((s) => overlaps(path, s));
    });
  }

  function win(state) {
    state.score += TUNING.score.boss;
    state.status = 'won';
    state.hazards = [];
    state.events.push('won');
  }

  function harm(state) {
    const { goat, boss } = state;
    if (goat.y > TUNING.viewH) return loseLife(state);
    if (state.invuln > 0 || state.power.shield) return;
    // Hazards are a little kinder than their box.
    const hit = state.hazards.some((h) => overlaps(goat, box(h, 0.8)))
      || state.enemies.some((e) => e.hp > 0 && overlaps(goat, e))
      || state.raiders.some((r) => overlaps(goat, r))
      || (boss.active && overlaps(goat, boss));
    if (hit) loseLife(state);
  }

  function loseLife(state) {
    const { level, boss } = state;
    state.lives--;
    Object.assign(state, { combo: 0, comboTime: 0, power: {}, flagShow: 0, puff: null });
    if (state.lives <= 0) {
      state.status = 'lost';
      state.events.push('lost');
      return;
    }
    const x = state.checkpoint < 0 ? level.spawn.x : level.checkpoints[state.checkpoint];
    state.goat = newGoat(x, level.spawn.y);
    state.camera = clamp(x - TUNING.cameraLead, 0, level.width - TUNING.viewW);
    state.invuln = TUNING.safe;
    state.shots = [];
    state.hazards = [];
    clearRaids(state);
    for (const r of state.raids) if (r.at > x) r.done = false;
    for (const e of state.enemies) {
      Object.assign(e, { x: e.spawnX, dir: -1, timer: TUNING.thistleFirst });
      if (e.kind === 'hawk') Object.assign(e, { y: e.homeY, mode: 'patrol', timer: 0, wait: TUNING.hawkFirst });
    }
    // Power-ups ahead of the respawn point come back.
    for (const p of state.powerups) if (p.x + p.w / 2 >= x) p.taken = false;
    state.boss = newBoss(level, boss.hp);
    state.events.push('lifeLost');
  }

  // Frames as minutes and seconds, seconds rounded down.
  function formatTime(frames) {
    const s = Math.floor(frames * STEP + 1e-9);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  // What the player shares at the end of a run.
  function resultText({ status, frames, score }) {
    const how = status === 'won' ? 'I reached the summit!' : 'out of lives.';
    return `Goat Run: ${how} Time ${formatTime(frames)}, score ${score.toLocaleString('en-US')}.`;
  }

  const api = { TUNING, createGame, step, pause, advance, multiplier, formatTime, resultText };
  if (typeof module !== 'undefined') module.exports = api;
  else root.GoatLogic = api;
})(this);
