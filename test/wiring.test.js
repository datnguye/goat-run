// Runs the scripts index.html loads, with a stand-in browser.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { fakeAudio } = require('./helpers.js');
const { EFFECTS } = require('../src/music.js');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

// A stand-in element: remembers its listeners, styles and classes.
function element(more) {
  const on = {};
  const classes = new Set();
  return {
    on, classes, style: {}, attributes: {}, textContent: '', hidden: false,
    addEventListener: (type, fn) => { on[type] = fn; },
    setAttribute(name, value) { this.attributes[name] = value; },
    classList: {
      add: (c) => classes.add(c),
      remove: (c) => classes.delete(c),
      toggle: (c, yes) => (yes ? classes.add(c) : classes.delete(c)),
    },
    ...more,
  };
}

const ANDROID = 'Mozilla/5.0 (Linux; Android 14) Chrome/120.0 Mobile Safari/537.36';

// full: how the stand-in's full screen request behaves.
function boot(storage, AudioContext, {
  coarse = false, width = 844, height = 390, loaded,
  userAgent = ANDROID, maxTouchPoints = 5, full = 'ok', enabled = true,
} = {}) {
  const on = {};
  const texts = [];
  const size = { left: 0, top: 0, width, height };
  const live = element({ textContent: 'Goat Run. Press Enter to start.' });
  const context = { fillRect() {} };
  const canvas = element({ getContext: () => context, focus() {} });
  const buttons = Object.fromEntries([...read('index.html').matchAll(/<button[^>]*data-action="(\w+)"/g)]
    .map(([, action]) => [action, element({ dataset: { action } })]));
  const byId = {
    live,
    game: canvas,
    stage: element({ getBoundingClientRect: () => size }),
    touch: element({ hidden: true, querySelectorAll: () => Object.values(buttons) }),
    hint: element({ hidden: true }),
    share: element({ hidden: true, contains: (el) => [byId.share, byId.result, byId.copy].includes(el) }),
    result: element(),
    copy: element(),
    message: element(),
  };
  const root = element();
  const heard = {};
  const page = {
    documentElement: root, getElementById: (id) => byId[id], fullscreenElement: null,
    addEventListener: (type, fn) => { heard[type] = fn; },
  };
  let asked = 0;
  let entering = false;
  const webkit = full === 'webkit';
  const inFull = webkit ? 'webkitFullscreenElement' : 'fullscreenElement';
  const request = () => {
    asked++;
    if (full === 'throws') throw new Error('refused');
    if (full === 'rejects') return Promise.reject(new Error('refused'));
    page[inFull] = root;
    entering = true;
    return webkit ? undefined : Promise.resolve();
  };
  if (full !== 'none') root[webkit ? 'webkitRequestFullscreen' : 'requestFullscreen'] = request;
  page[webkit ? 'webkitFullscreenEnabled' : 'fullscreenEnabled'] = enabled;
  let next, state;
  const window = vm.createContext({
    AudioContext,
    matchMedia: (query) => ({ matches: coarse && query === '(pointer: coarse)' }),
    addEventListener: (type, fn) => { on[type] = fn; },
    requestAnimationFrame: (fn) => { next = fn; },
    navigator: { userAgent, maxTouchPoints },
    document: page,
    getSelection: () => ({ selectAllChildren() {} }),
  });
  window.window = window;
  Object.defineProperty(window, 'localStorage', { get: storage });
  for (const [, src] of read('index.html').matchAll(/<script src="([^"]+)"/g)) {
    vm.runInContext(read(src), window, { filename: src });
  }

  loaded?.(window);

  // Pixel text cannot be read back from the canvas, so keep the words draw returns.
  const { draw } = window.GoatRender;
  window.GoatRender.draw = (c, s) => { state = s; texts.push(...draw(c, s)); };

  let now = 0;
  const frame = () => {
    texts.length = 0;
    if (entering) { // as in a browser, a granted request is reported before the next frame
      entering = false;
      change();
    }
    next((now += 1000 / 60));
  };
  const key = (type, code, more) => on[type]({ code, preventDefault() {}, ...more });
  // Walks right, shooting, until the lives run out.
  const playToTheEnd = () => {
    key('keydown', 'Enter');
    frame(); frame();
    key('keyup', 'Enter');
    key('keydown', 'ArrowRight');
    key('keydown', 'Space');
    for (let i = 0; i < 6000 && !texts.includes('OUT OF LIVES'); i++) frame();
    assert.ok(texts.includes('OUT OF LIVES'));
  };
  frame();
  const press = (code, more) => {
    key('keydown', code, more);
    frame(); frame();
    key('keyup', code);
  };
  const pointer = (type, name, more) => {
    const [x, y, w, h] = name ? window.GoatTouch.layout(size.width, size.height)[name] : [-9, -9, 0, 0];
    on[type]?.({ pointerId: 1, pointerType: 'touch', button: 0, clientX: x + w / 2, clientY: y + h / 2, ...more });
  };
  const click = (el) => {
    el.on.click();
    frame(); frame();
  };
  const rotate = () => {
    [size.width, size.height] = [size.height, size.width];
    on.resize();
  };
  const change = () => heard[webkit ? 'webkitfullscreenchange' : 'fullscreenchange']?.();
  // The back gesture, swipe or Esc.
  const exit = () => {
    page[inFull] = null;
    change();
    frame(); frame();
  };
  // The browser bars go: the page is resized before the change is reported.
  const resize = (w, h) => {
    Object.assign(size, { width: w, height: h });
    on.resize();
  };
  return {
    exit, change, resize, hint: byId.hint, get asked() { return asked; },
    live, texts, playToTheEnd, frame, key, press, pointer, click, rotate, on, window,
    canvas, buttons, panel: byId.touch, root, share: byId.share, result: byId.result, copy: byId.copy,
    get state() { return state; },
  };
}

const memory = (data) => ({
  getItem: (k) => (data.has(k) ? data.get(k) : null),
  setItem: (k, v) => data.set(k, String(v)),
});

test('a saved best score is shown and announced when the page loads', () => {
  const data = new Map([['goat-run.best-score', '7400']]);
  const game = boot(() => memory(data));
  assert.ok(game.texts.includes('Best score 7,400'));
  assert.equal(game.live.textContent, 'Goat Run. Best score 7,400. Press Enter to start.');
});

test('the end of a run saves the best score, and only that', () => {
  const data = new Map();
  const game = boot(() => memory(data));
  game.playToTheEnd();
  assert.deepEqual([...data.keys()], ['goat-run.best-score']);
  assert.ok(Number(data.get('goat-run.best-score')) > 0);
  assert.match(game.live.textContent, /^Game over\. .*Best score /);
});

test('a higher score saved by another tab is kept and shown', () => {
  const data = new Map();
  const game = boot(() => memory(data));
  data.set('goat-run.best-score', '99999');
  game.playToTheEnd();
  assert.equal(data.get('goat-run.best-score'), '99999');
  assert.ok(game.texts.includes('Best score 99,999'));
  assert.match(game.live.textContent, /Best score 99,999\./);
});

test('the game plays to an end when localStorage is missing or throws', () => {
  const fail = () => { throw new Error('blocked'); };
  for (const storage of [() => undefined, fail, () => ({ getItem: fail, setItem: fail })]) {
    const game = boot(storage);
    game.playToTheEnd();
    assert.ok(game.texts.some((t) => t.startsWith('Best score '))); // kept in memory
  }
});

test('no audio context before the first key, nor for a shortcut or Esc', () => {
  const { made, Context } = fakeAudio();
  const game = boot(() => memory(new Map()), Context);
  game.press('KeyR', { ctrlKey: true });
  game.press('Escape', { key: 'Escape' });
  assert.equal(made.contexts, 0);
  assert.ok(game.texts.includes('Any other key starts the music'));
  game.press('KeyQ');
  assert.equal(made.contexts, 1);
  assert.ok(made.oscillators.length > 0, 'the title theme');
  assert.ok(!game.texts.includes('Any other key starts the music'));
});

test('M toggles, saves, shows and announces', () => {
  const data = new Map();
  const { made, Context } = fakeAudio();
  const game = boot(() => memory(data), Context);
  game.press('KeyM', { key: 'm' });
  assert.equal(data.get('goat-run.muted'), '1');
  assert.equal(made.gains[0].gain.value, 0);
  assert.ok(game.texts.includes('Sound off'));
  assert.equal(game.live.textContent, 'Sound off.');
  game.press('KeyM', { key: 'm' });
  assert.equal(data.get('goat-run.muted'), '0');
  assert.equal(made.gains[0].gain.value, 1);
  assert.ok(game.texts.includes('Sound on'));
  assert.equal(game.live.textContent, 'Sound on.');
});

test('a saved mute applies on load', () => {
  const { made, Context } = fakeAudio();
  const game = boot(() => memory(new Map([['goat-run.muted', '1']])), Context);
  assert.ok(game.texts.includes('Sound off'));
  game.press('Enter');
  assert.equal(made.gains[0].gain.value, 0);
});

test('jumping and shooting play effects', () => {
  const { made, Context } = fakeAudio();
  const game = boot(() => memory(new Map()), Context);
  game.press('Enter');
  const heard = (name) => made.oscillators
    .some((o) => o.type === EFFECTS[name][0].wave && o.frequency.first === EFFECTS[name][0].freq);
  assert.ok(!heard('jump') && !heard('shoot'));
  game.press('Space');
  game.press('KeyW');
  assert.ok(heard('jump') && heard('shoot'));
});

test('the game runs to the end with no Web Audio at all', () => {
  const game = boot(() => memory(new Map()));
  game.press('KeyM', { key: 'm' });
  assert.ok(game.texts.includes('Sound off'));
  game.playToTheEnd();
});

const touchGame = (options) => boot(() => memory(new Map()), undefined, { coarse: true, ...options });

test('no controls on a desktop, until the first touch', () => {
  const game = boot(() => memory(new Map()));
  assert.ok(game.panel.hidden);
  assert.deepEqual(game.canvas.style, {});
  game.pointer('pointerdown', null, { pointerType: 'mouse' });
  game.click(game.canvas); // a mouse click does nothing, as before
  assert.equal(game.state.status, 'title');
  assert.ok(game.panel.hidden && game.texts.includes('Press Enter'));
  game.pointer('pointerdown', null);
  game.frame();
  assert.ok(!game.panel.hidden && game.root.classes.has('touch'));
  assert.ok(game.texts.includes('Tap to start'));
  assert.equal(game.live.textContent, 'Goat Run. Tap to start.');
});

test('a touch device shows the controls from the start, laid out', () => {
  const game = touchGame();
  assert.ok(!game.panel.hidden && game.texts.includes('Tap to start'));
  assert.equal(game.live.textContent, 'Goat Run. Tap to start.');
  assert.match(game.canvas.attributes['aria-label'], /tap/i);
  assert.equal(game.canvas.style.height, '390px');
  assert.ok(parseFloat(game.buttons.jump.style.width) >= 48);
  assert.doesNotMatch(read('index.html'), /<button[^>]*hidden/); // dash included
  assert.equal(game.buttons.pause.textContent, 'Start');
  assert.equal(game.buttons.mute.textContent, 'Sound on');
});

test('touch alone starts, moves, shoots, pauses and resumes', () => {
  const game = touchGame();
  game.click(game.buttons.pause);
  assert.equal(game.state.status, 'playing');
  assert.equal(game.buttons.pause.textContent, 'Pause');
  const from = game.state.goat.x;
  game.pointer('pointerdown', 'right');
  game.pointer('pointerdown', 'shoot', { pointerId: 2 });
  for (let i = 0; i < 10; i++) game.frame();
  assert.ok(game.state.goat.x > from && game.state.shots.length > 0);
  assert.ok(game.buttons.right.classes.has('down'));
  game.pointer('pointermove', 'left');
  game.frame(); game.frame();
  assert.equal(game.state.goat.facing, -1);
  game.pointer('pointercancel', null);
  game.pointer('pointerup', null, { pointerId: 2 });
  game.frame(); game.frame();
  assert.equal(game.state.goat.vx, 0);
  assert.ok(!game.buttons.right.classes.has('down') && !game.buttons.left.classes.has('down'));
  game.click(game.canvas); // the picture never pauses
  assert.equal(game.state.status, 'playing');
  game.click(game.buttons.pause);
  assert.equal(game.state.status, 'paused');
  assert.equal(game.buttons.pause.textContent, 'Resume');
  game.click(game.canvas);
  assert.equal(game.state.status, 'playing');
});

test('a second finger presses Pause while the first holds a button', () => {
  const game = touchGame();
  game.click(game.canvas);
  const { pause } = game.buttons;
  pause.click = () => pause.on.click();
  game.pointer('pointerdown', 'right');
  game.pointer('pointerup', 'pause', { pointerId: 2, isPrimary: false, target: pause });
  game.frame(); game.frame();
  assert.equal(game.state.status, 'paused');
});

test('tapping the picture starts, and the sound button mutes', () => {
  const data = new Map();
  const { made, Context } = fakeAudio();
  const game = boot(() => memory(data), Context, { coarse: true });
  game.pointer('pointerdown', null);
  assert.equal(made.contexts, 0); // iOS does not count the touch starting
  game.pointer('pointerup', null);
  assert.equal(made.contexts, 1);
  game.click(game.canvas);
  assert.equal(game.state.status, 'playing');
  game.click(game.buttons.mute);
  assert.equal(data.get('goat-run.muted'), '1');
  assert.equal(game.buttons.mute.textContent, 'Sound off');
});

test('rotating the phone pauses and releases every button', () => {
  const game = touchGame();
  game.click(game.canvas);
  game.pointer('pointerdown', 'right');
  game.frame();
  game.rotate();
  game.frame();
  assert.equal(game.state.status, 'paused');
  assert.equal(game.live.textContent, 'Paused.');
  assert.ok(!game.buttons.right.classes.has('down'));
  game.click(game.canvas);
  game.pointer('pointermove', 'right');
  game.frame(); game.frame();
  assert.equal(game.state.goat.vx, 0);
});

test('the first touch only shows the controls: it presses no unseen button', () => {
  const game = boot(() => memory(new Map()));
  game.press('Enter');
  game.pointer('pointerdown', 'right');
  game.frame(); game.frame();
  assert.ok(!game.panel.hidden);
  assert.equal(game.state.goat.vx, 0);
});

test('Enter and Space on a focused Pause or Sound button are left to the button', () => {
  const game = touchGame();
  for (const target of [game.buttons.pause, game.buttons.mute]) {
    for (const code of ['Enter', 'Space']) {
      let prevented = false;
      game.key('keydown', code, { target, preventDefault: () => { prevented = true; } });
      game.frame(); game.frame();
      assert.ok(!prevented, code);
      assert.equal(game.state.status, 'title');
    }
  }
});

// Boots the game, starts a run and hands back the live state main.js steps.
function started(Context, options) {
  let state, window;
  const game = boot(() => memory(new Map()), Context, { ...options, loaded: (w) => { window = w; } });
  const { step } = window.GoatLogic;
  window.GoatLogic.step = (s, input) => { state = s; return step(s, input); };
  game.press('Enter');
  return { game, state };
}

const count = (made, name) => made.oscillators
  .filter((o) => o.type === EFFECTS[name][0].wave && o.frequency.first === EFFECTS[name][0].freq).length;

test('taking a coin or a power-up plays the pickup sound', () => {
  const { made, Context } = fakeAudio();
  const { game, state } = started(Context);
  const onGoat = () => ({ x: state.goat.x, y: state.goat.y, w: 30, h: 30, taken: false });
  const before = count(made, 'pickup');
  state.coins.push(onGoat());
  game.frame(); game.frame();
  assert.equal(count(made, 'pickup'), before + 1);
  state.powerups.push({ kind: 'shield', ...onGoat() });
  game.frame(); game.frame();
  assert.equal(count(made, 'pickup'), before + 2);
});

test('the second jump plays the jump sound', () => {
  const { made, Context } = fakeAudio();
  const { game } = started(Context);
  game.press('KeyW');
  const first = count(made, 'jump');
  assert.equal(first, 1);
  game.frame(); // the game sees the key let go
  game.press('KeyW');
  assert.equal(count(made, 'jump'), 2);
});

// CH-5's moves, driven by the on-screen buttons alone.
function touchRun(Context) {
  const run = started(Context, { coarse: true });
  run.frames = (n) => { for (let i = 0; i < n; i++) run.game.frame(); };
  run.frames(5);
  return run;
}

test('tapping Jump again in mid-air double jumps, once', () => {
  const { made, Context } = fakeAudio();
  const { game, state, frames } = touchRun(Context);
  const tapJump = () => {
    game.pointer('pointerdown', 'jump');
    frames(2);
    game.pointer('pointerup', null);
    frames(6);
  };
  tapJump();
  assert.ok(!state.goat.onGround && state.goat.airJump);
  tapJump();
  assert.ok(!state.goat.airJump && state.goat.vy < 0, 'rising again');
  assert.equal(count(made, 'jump'), 2);
  tapJump();
  assert.equal(count(made, 'jump'), 2, 'no third jump');
});

test('holding Jump does not spend the second jump', () => {
  const { game, state, frames } = touchRun();
  game.pointer('pointerdown', 'jump');
  frames(30);
  assert.ok(!state.goat.onGround && state.goat.airJump);
});

test('the Dash button dashes once per tap, with another finger still running', () => {
  const { game, state, frames } = touchRun();
  game.pointer('pointerdown', 'right');
  frames(2);
  game.pointer('pointerdown', 'dash', { pointerId: 2 });
  frames(2);
  assert.ok(state.goat.dash > 0 && state.goat.vx > 220);
  assert.ok(game.buttons.dash.classes.has('down'));
  frames(60); // held past the cooldown: no second dash
  assert.equal(state.goat.dash, 0);
  assert.equal(state.goat.dashWait, 0);
  assert.equal(state.goat.vx, 220);
  game.pointer('pointerup', null, { pointerId: 2 });
  game.pointer('pointerdown', 'dash', { pointerId: 2 });
  frames(2);
  assert.ok(state.goat.dash > 0);
});

// CH-8: full screen on the tap that starts or resumes.
const IPAD = 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) Safari/604.1';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Safari/604.1';

test('Start by button or picture, Resume and play again each ask for full screen once', () => {
  for (const first of ['pause button', 'picture']) {
    const game = touchGame();
    const start = () => game.click(first === 'picture' ? game.canvas : game.buttons.pause);
    start();
    assert.equal(game.asked, 1, first);
    assert.equal(game.state.status, 'playing');
    game.click(game.buttons.pause); // Pause
    game.exit();
    start();
    assert.equal(game.asked, 2, `${first}: resume`);
    assert.equal(game.state.status, 'playing');
    game.exit();
    game.state.status = 'lost';
    start();
    assert.equal(game.asked, 3, `${first}: play again`);
  }
});

test('no second request when already in full screen', () => {
  const game = touchGame();
  game.click(game.canvas);
  game.click(game.buttons.pause);
  game.click(game.buttons.pause);
  assert.equal(game.state.status, 'playing');
  assert.equal(game.asked, 1);
});

test('Pause, Sound, the move and action buttons and keys never ask', () => {
  const game = touchGame();
  game.press('Enter');
  for (const name of ['left', 'right', 'jump', 'shoot', 'dash']) {
    game.pointer('pointerdown', name);
    game.frame();
    game.pointer('pointerup', null);
  }
  game.click(game.buttons.mute);
  game.click(game.canvas); // playing: the picture does nothing
  game.press('KeyP');
  assert.equal(game.state.status, 'paused');
  game.press('KeyP');
  game.click(game.buttons.pause); // Pause
  assert.equal(game.state.status, 'paused');
  // Enter or Space on the focused Resume button is a key too.
  for (const code of ['Enter', 'Space']) {
    game.key('keydown', code, { target: game.buttons.pause });
    game.click(game.buttons.pause);
  }
  assert.equal(game.asked, 0);
  assert.equal(game.state.status, 'paused');
  game.pointer('pointerdown', 'pause');
  game.click(game.buttons.pause); // a real tap on Resume
  assert.equal(game.asked, 1);
});

test('a second finger on Resume asks too', () => {
  const game = touchGame();
  const { pause } = game.buttons;
  pause.click = () => pause.on.click();
  game.pointer('pointerdown', 'right');
  game.pointer('pointerup', 'pause', { pointerId: 2, isPrimary: false, target: pause });
  assert.equal(game.asked, 1);
});

test('nothing asks on iPad, iPhone or iPod, or where the browser does not allow it', () => {
  const cases = {
    iPad: { userAgent: IPAD },
    'iPadOS as a Mac': { userAgent: MAC, maxTouchPoints: 5 },
    iPhone: { userAgent: IPHONE },
    iPod: { userAgent: IPHONE.replace('iPhone;', 'iPod touch;') },
    'no API': { full: 'none' },
    'not enabled': { enabled: false },
  };
  for (const [name, options] of Object.entries(cases)) {
    const game = touchGame(options);
    game.click(game.canvas);
    assert.equal(game.state.status, 'playing', name);
    game.click(game.buttons.pause);
    game.click(game.buttons.pause);
    assert.equal(game.state.status, 'playing', name);
    assert.equal(game.asked, 0, name);
  }
});

test('a desktop without touch never asks', () => {
  const game = boot(() => memory(new Map()), undefined, { userAgent: MAC, maxTouchPoints: 0 });
  game.press('Enter');
  game.pointer('pointerdown', null, { pointerType: 'mouse' });
  game.click(game.canvas);
  assert.equal(game.asked, 0);
  assert.ok(game.panel.hidden);
});

test('the webkit names work too', () => {
  const game = touchGame({ full: 'webkit' });
  game.click(game.canvas);
  assert.equal(game.asked, 1);
  game.exit();
  assert.equal(game.state.status, 'paused');
});

test('the game starts even when the request throws or rejects', async () => {
  const unhandled = [];
  const note = (e) => unhandled.push(e);
  process.on('unhandledRejection', note);
  for (const full of ['throws', 'rejects']) {
    const game = touchGame({ full });
    game.click(game.canvas);
    assert.equal(game.asked, 1, full);
    assert.equal(game.state.status, 'playing', full);
  }
  await new Promise((done) => setImmediate(done));
  process.off('unhandledRejection', note);
  assert.deepEqual(unhandled, []);
});

test('leaving full screen pauses, announces it and releases held buttons', () => {
  const game = touchGame();
  game.click(game.canvas);
  game.pointer('pointerdown', 'right');
  game.frame();
  game.exit();
  assert.equal(game.state.status, 'paused');
  assert.equal(game.live.textContent, 'Paused.');
  assert.ok(!game.buttons.right.classes.has('down'));
  game.click(game.canvas);
  game.frame();
  assert.equal(game.state.goat.vx, 0);
});

test('entering full screen does not pause, even when it changes the shape of the page', () => {
  // A near-square unfolded phone: wider than tall only while the browser bars show.
  const game = touchGame({ width: 680, height: 650 });
  game.canvas.on.click();
  game.resize(680, 720); // resized before the change is reported
  game.frame(); game.frame();
  assert.equal(game.state.status, 'playing');
  game.rotate(); // turning it still pauses
  game.frame(); game.frame();
  assert.equal(game.state.status, 'paused');
});

test('leaving full screen on the title, won and lost screens changes nothing', () => {
  for (const status of ['title', 'won', 'lost']) {
    const game = touchGame();
    game.state.status = status;
    const said = game.live.textContent;
    game.exit();
    assert.equal(game.state.status, status);
    assert.equal(game.live.textContent, said);
  }
});

test('the rotate hint shows in touch portrait only, iPhone and iPad included', () => {
  for (const userAgent of [ANDROID, IPHONE, IPAD]) {
    const game = touchGame({ userAgent, width: 390, height: 844 });
    assert.equal(game.hint.hidden, false);
    assert.ok(parseFloat(game.hint.style.top) > parseFloat(game.canvas.style.height));
    game.rotate();
    assert.equal(game.hint.hidden, true);
  }
  assert.ok(boot(() => memory(new Map()), undefined, { width: 390, height: 844 }).panel.hidden);
  const html = read('index.html');
  assert.match(html.slice(html.indexOf('id="touch"'), html.indexOf('id="live"')),
    /id="hint"[^>]*hidden>[\s\S]*Rotate for a bigger picture/);
  assert.match(read('style.css'), /#hint\[hidden\]\s*{\s*display:\s*none/);
  assert.match(read('style.css'), /#hint\s*{[^}]*pointer-events:\s*none/);
});

test('the touch button that throws a shuriken is labelled Throw', () => {
  assert.match(read('index.html'), /<button type="button" data-action="shoot">Throw<\/button>/);
});

// A touch run that has just been lost, with the live state.
function touchLoss(options) {
  const { game, state } = started(undefined, { coarse: true, ...options });
  Object.assign(state, { lives: 1, frames: 154 * 60 });
  state.goat.y = 9999;
  game.frame(); game.frame();
  assert.equal(state.status, 'lost');
  return { game, state };
}

test('in touch mode the share block is placed on the picture, and again when the phone turns', () => {
  const { game, state } = touchLoss();
  assert.ok(!game.share.hidden);
  assert.match(game.result.textContent, /Time 2:34/);
  assert.match(game.live.textContent, /^Game over\. Time 2:34, .*Tap to play again\.$/);
  const box = () => [game.share.style.left, game.share.style.top, game.share.style.width];
  const px = (x, y) => box().map(parseFloat).slice(0, 2).every((n, i) => Math.abs(n - [x, y][i]) < 1);
  const landscape = game.window.GoatTouch.shareBox(844, 390, false);
  assert.ok(px(...landscape), `${box()}`);
  game.rotate();
  game.frame();
  assert.ok(px(...game.window.GoatTouch.shareBox(390, 844, false)), `${box()}`);
  assert.equal(state.status, 'lost');
});

test('tapping the share block starts no game, and a long press on it keeps its menu', () => {
  const { game, state } = touchLoss();
  for (const target of [game.result, game.copy]) {
    game.pointer('pointerdown', null, { target });
    game.pointer('pointerup', null, { target });
    game.frame(); game.frame();
    assert.equal(state.status, 'lost');
    let blocked = false;
    game.on.contextmenu({ target, preventDefault: () => { blocked = true; } });
    assert.ok(!blocked);
  }
  let blocked = false;
  game.on.contextmenu({ target: game.canvas, preventDefault: () => { blocked = true; } });
  assert.ok(blocked);
});

// CH-8 meets CH-7: held upright, the share block takes the hint's place.
test('the rotate hint hides while the share block shows, and comes back on play again', () => {
  const { game, state } = touchLoss({ width: 320, height: 568 });
  assert.ok(!game.share.hidden);
  assert.equal(game.hint.hidden, true);
  game.rotate();
  game.rotate(); // placing everything again does not bring it back
  game.frame();
  assert.equal(game.hint.hidden, true);
  game.click(game.canvas);
  assert.equal(state.status, 'playing');
  assert.ok(game.share.hidden);
  assert.equal(game.hint.hidden, false);
});

test('the share block asks for no full screen', () => {
  const { game, state } = touchLoss();
  const before = game.asked;
  for (const target of [game.result, game.copy]) {
    game.pointer('pointerdown', null, { target });
    game.pointer('pointerup', null, { target });
  }
  game.click(game.copy);
  assert.equal(state.status, 'lost');
  assert.equal(game.asked, before);
});
