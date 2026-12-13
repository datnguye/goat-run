const test = require('node:test');
const assert = require('node:assert');
const { createStore } = require('../src/storage.js');

function fakeStorage(entries = {}) {
  const data = new Map(Object.entries(entries));
  return {
    data,
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
  };
}
const storeOn = (storage) => createStore(() => storage);
const fail = () => { throw new Error('blocked'); };

test('the best score round-trips through goat-run.best-score', () => {
  const storage = fakeStorage();
  assert.equal(storeOn(storage).readBest(), 0);
  assert.equal(storeOn(storage).saveBest(7400), 7400);
  assert.deepEqual([...storage.data], [['goat-run.best-score', '7400']]);
  assert.equal(storeOn(storage).readBest(), 7400);
});

test('every key written starts with goat-run.', () => {
  const storage = fakeStorage();
  const store = storeOn(storage);
  store.write('some-setting', 'on');
  store.saveBest(100);
  assert.equal(store.read('some-setting'), 'on');
  assert.deepEqual([...storage.data.keys()], ['goat-run.some-setting', 'goat-run.best-score']);
});

test('a stored value that is not a whole number reads as 0 and is overwritten', () => {
  for (const bad of ['', 'abc', '-5', '1.5', '1e9', ' 7', '0x10', 'Infinity', '9007199254740993']) {
    const storage = fakeStorage({ 'goat-run.best-score': bad });
    assert.equal(storeOn(storage).readBest(), 0, JSON.stringify(bad));
    storeOn(storage).saveBest(100);
    assert.equal(storage.data.get('goat-run.best-score'), '100', JSON.stringify(bad));
  }
});

test('a lower score never overwrites a higher stored one', () => {
  const storage = fakeStorage({ 'goat-run.best-score': '9100' });
  assert.equal(storeOn(storage).saveBest(7400), 9100);
  assert.equal(storage.data.get('goat-run.best-score'), '9100');
});

test('a score of 0 writes nothing', () => {
  const storage = fakeStorage();
  storeOn(storage).saveBest(0);
  assert.equal(storage.data.size, 0);
});

test('nothing escapes when saving does not work', () => {
  const broken = {
    'no storage': () => undefined,
    'null storage': () => null,
    'throwing lookup': fail,
    'throwing read': () => ({ getItem: fail, setItem() {} }),
    'throwing write': () => ({ getItem: () => null, setItem: fail }),
  };
  for (const [name, getStorage] of Object.entries(broken)) {
    const store = createStore(getStorage);
    assert.equal(store.readBest(), 0, name);
    assert.equal(store.saveBest(500), 500, name);
    assert.doesNotThrow(() => store.write('x', 1), name);
  }
});

test('the default storage is safe where there is none', () => {
  const store = createStore();
  assert.equal(store.readBest(), 0);
  assert.equal(store.saveBest(500), 500);
});

test('mute round-trips through goat-run.muted', () => {
  const storage = fakeStorage();
  assert.equal(storeOn(storage).readMuted(), false);
  storeOn(storage).saveMuted(true);
  assert.deepEqual([...storage.data], [['goat-run.muted', '1']]);
  assert.equal(storeOn(storage).readMuted(), true);
  storeOn(storage).saveMuted(false);
  assert.equal(storage.data.get('goat-run.muted'), '0');
  assert.equal(storeOn(storage).readMuted(), false);
});

test('a bad mute value reads as not muted', () => {
  for (const bad of ['', 'true', 'yes', ' 1', '01', '2']) {
    assert.equal(storeOn(fakeStorage({ 'goat-run.muted': bad })).readMuted(), false, JSON.stringify(bad));
  }
});

test('nothing escapes when mute cannot be saved', () => {
  for (const getStorage of [() => undefined, fail, () => ({ getItem: fail, setItem: fail })]) {
    const store = createStore(getStorage);
    assert.equal(store.readMuted(), false);
    assert.doesNotThrow(() => store.saveMuted(true));
  }
});
