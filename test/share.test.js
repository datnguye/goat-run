// CH-7: the Share result button, in a stand-in browser running the scripts index.html loads.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

function boot(clipboard) {
  const on = {};
  let next, state, selected = null, focused = null;
  const element = (id) => {
    const el = {
      id, textContent: '', hidden: id === 'share', classes: new Set(), listeners: {},
      getContext: () => ({ fillRect() {} }),
      addEventListener: (type, fn) => { el.listeners[type] = fn; },
      focus: () => { focused = id; },
      contains: (other) => other === el || (id === 'share' && ['result', 'copy'].includes(other?.id)),
    };
    el.classList = { add: (c) => el.classes.add(c), remove: (c) => el.classes.delete(c) };
    return el;
  };
  const els = Object.fromEntries(['game', 'live', 'share', 'result', 'copy', 'message', 'stage', 'touch', 'hint']
    .map((id) => [id, element(id)]));
  const buttons = [...read('index.html').matchAll(/<button[^>]*data-action="(\w+)"/g)]
    .map(([, action]) => ({ ...element(action), dataset: { action } }));
  els.touch.querySelectorAll = () => buttons;
  const window = vm.createContext({
    navigator: { clipboard },
    getSelection: () => ({ selectAllChildren: (el) => { selected = el.id; } }),
    addEventListener: (type, fn) => { on[type] = fn; },
    requestAnimationFrame: (fn) => { next = fn; },
    document: { getElementById: (id) => els[id], addEventListener() {} },
    localStorage: { getItem: () => null, setItem() {} },
  });
  window.window = window;
  for (const [, src] of read('index.html').matchAll(/<script src="([^"]+)"/g)) {
    vm.runInContext(read(src), window, { filename: src });
  }
  const { step } = window.GoatLogic;
  window.GoatLogic.step = (s, input) => { state = s; return step(s, input); };

  let now = 0;
  const frame = () => next((now += 1000 / 60));
  const key = (type, code, target = els.game) => {
    let prevented = false;
    on[type]({ code, key: code, target, preventDefault() { prevented = true; } });
    return prevented;
  };
  const press = (code, target) => {
    const prevented = key('keydown', code, target);
    frame(); frame();
    key('keyup', code, target);
    return prevented;
  };
  frame();
  const end = (status) => {
    press('Enter');
    Object.assign(state, { frames: 154 * 60, score: 12350 });
    if (status === 'lost') {
      state.lives = 1;
      state.goat.y = 9999;
    } else {
      state.boss.active = true;
      state.boss.hp = 1;
      state.shots.push({ x: state.boss.x - 5, y: state.boss.y + 60, vx: 700 });
    }
    frame(); frame();
    assert.equal(state.status, status);
  };
  const click = () => els.copy.listeners.click();
  const settle = () => new Promise((done) => setImmediate(done));
  return {
    els, end, press, click, settle, frame,
    state: () => state, selected: () => selected, focused: () => focused,
  };
}

const writer = (written) => ({ writeText: (t) => { written.push(t); return Promise.resolve(); } });

test('the share block shows only on the won and lost screens, with the result', () => {
  for (const status of ['won', 'lost']) {
    const game = boot(writer([]));
    assert.equal(game.els.share.hidden, true, 'title');
    game.press('Enter');
    assert.equal(game.els.share.hidden, true, 'playing');
    game.press('KeyP');
    assert.equal(game.els.share.hidden, true, 'paused');
    game.press('KeyP');
    const run = boot(writer([]));
    run.end(status);
    assert.equal(run.els.share.hidden, false);
    assert.match(run.els.result.textContent, status === 'won'
      ? /^Goat Run: I reached the summit! Time 2:34, score [\d,]+\.$/
      : /^Goat Run: out of lives\. Time 2:34, score 12,350\.$/);
    assert.match(run.els.live.textContent, /Time 2:34, score [\d,]+\./);
  }
});

test('the button copies exactly the text shown and says Copied', async () => {
  const written = [];
  const game = boot(writer(written));
  game.end('lost');
  game.click();
  await game.settle();
  assert.deepEqual(written, [game.els.result.textContent]);
  assert.equal(game.els.message.textContent, 'Copied.');
});

test('a missing or refusing clipboard selects the text and says so', async () => {
  const refuse = { writeText: () => Promise.reject(new Error('denied')) };
  const thrower = { writeText: () => { throw new Error('denied'); } };
  for (const clipboard of [undefined, refuse, thrower]) {
    const game = boot(clipboard);
    game.end('lost');
    game.click();
    await game.settle();
    assert.equal(game.selected(), 'result');
    assert.ok(game.els.result.classes.has('picked'));
    assert.equal(game.els.message.textContent, 'Copy failed. Select the text and copy it.');
  }
});

test('Enter and Space on the button or text are left to the browser and do not restart', () => {
  const game = boot(writer([]));
  game.end('lost');
  for (const target of [game.els.copy, game.els.result]) {
    for (const code of ['Enter', 'NumpadEnter', 'Space']) {
      assert.equal(game.press(code, target), false, code);
      assert.equal(game.state().status, 'lost', code);
    }
  }
});

test('a new game removes the block and message and gives focus back to the game', async () => {
  const game = boot(writer([]));
  game.end('lost');
  game.click();
  await game.settle();
  game.press('Enter');
  assert.equal(game.state().status, 'playing');
  assert.equal(game.els.share.hidden, true);
  assert.equal(game.els.message.textContent, '');
  assert.equal(game.focused(), 'game');
});

test('index.html holds real share elements the keyboard can reach', () => {
  const html = read('index.html');
  assert.match(html, /<div id="share"[^>]*hidden/);
  assert.match(html, /<p id="result"[^>]*tabindex="0"/);
  assert.match(html, /<button id="copy" type="button">Share result<\/button>/);
  assert.match(html, /<p id="message"[^>]*role="status"/);
  assert.match(read('style.css'), /\[hidden\][^{]*\{[^}]*display:\s*none/);
});
